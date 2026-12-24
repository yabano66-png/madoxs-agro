/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 39 — System Integrations, External Services & API Management Service
 *
 * Provides centralized integration governance, credential reference inspection,
 * SSRF-hardened outbound request execution with bounded retry/backoff,
 * HMAC + timestamp-verified idempotent webhook ingestion, health monitoring,
 * and full integration with Module 27/28 PaymentService, Module 35 Notifications,
 * Module 37 Audit & Security Monitoring, and Module 38 System Configuration.
 *
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import crypto from 'node:crypto';
import { MatipRepository, isSensitiveAuditKey } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import { SystemConfigurationService } from './system-configuration-service.ts';
import { NotificationCommunicationService } from './notification-communication-service.ts';
import { PaymentService } from './payment-service.ts';
import type { AuthorizationContext } from '../types/authorization.ts';
import type {
  IntegrationCategory,
  IntegrationOperationalStatus,
  IntegrationErrorCategory,
  SecretEnvReference,
  IntegrationRetryPolicy,
  IntegrationRegistryEntry,
  IntegrationCallLog,
  IntegrationConnectivityTestResult,
  OutboundApiRequestOptions,
  OutboundApiResponse,
  IntegrationChangeHistoryEntry,
  IntegrationHealthDashboardSummary
} from '../types/system-integrations.ts';

export type OutboundTransportHandler = (req: {
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers: Record<string, string>;
  body?: Record<string, unknown>;
  timeoutMs: number;
  attempt: number;
}) => Promise<{
  statusCode: number;
  headers?: Record<string, string>;
  body?: unknown;
}>;

const SECRET_VALUE_PREFIXES = [
  'bearer ',
  'basic ',
  'sk_live_',
  'sk_test_',
  'pk_live_',
  'pk_test_',
  'sudo_sbx_sec_',
  'sudo_live_sec_',
  'whsec_'
];

export class SystemIntegrationsService {
  private readonly repo: MatipRepository;
  private readonly auth: AuthorizationService;
  private readonly configService: SystemConfigurationService;
  private readonly notificationService: NotificationCommunicationService;
  private readonly paymentService?: PaymentService;

  // Deduplication map for administrator failure alerts: integrationCode -> timestamp ms
  private static alertDeduplicationMap = new Map<string, number>();
  // Sliding window rate limit tracker: integrationCode -> request timestamps (ms)
  private rateLimitWindowMap = new Map<string, number[]>();

  constructor(
    repo: MatipRepository,
    options?: {
      authService?: AuthorizationService;
      configService?: SystemConfigurationService;
      notificationService?: NotificationCommunicationService;
      paymentService?: PaymentService;
    }
  ) {
    this.repo = repo;
    this.auth = options?.authService ?? new AuthorizationService(repo);
    this.configService = options?.configService ?? new SystemConfigurationService(repo, this.auth);
    this.notificationService = options?.notificationService ?? new NotificationCommunicationService(repo);
    this.paymentService = options?.paymentService;
  }

  // ============================================================
  // 1. RBAC ENFORCEMENT
  // ============================================================

  public enforceReadAccess(rawCtx: AuthorizationContext | any): AuthorizationContext {
    const authContext = this.configService.normalizeContext(rawCtx);
    const decision = this.auth.can(authContext, 'read', 'integrations');
    if (!decision.allowed) {
      this.repo.recordStructuredAudit(
        'AUTH_DENIED',
        'integrations',
        {
          action: 'read',
          resource: 'integrations',
          reason: decision.reason
        },
        {
          category: 'ROLE_PERMISSION_ACCESS',
          action: 'ACCESS_DENIED',
          outcome: 'DENIED',
          actorUserId: authContext.userId,
          actorPartyId: authContext.partyId,
          actorRole: authContext.roles[0],
          organizationId: authContext.organizationId,
          isRestrictedSecurityEvent: true
        }
      );
      throw new Error(`FORBIDDEN: ${decision.reason}`);
    }
    return authContext;
  }

  public enforceManageAccess(rawCtx: AuthorizationContext | any): AuthorizationContext {
    const authContext = this.configService.normalizeContext(rawCtx);
    const decision = this.auth.can(authContext, 'manage', 'integrations');
    if (!decision.allowed) {
      this.repo.recordStructuredAudit(
        'AUTH_DENIED',
        'integrations',
        {
          action: 'manage',
          resource: 'integrations',
          reason: decision.reason
        },
        {
          category: 'ROLE_PERMISSION_ACCESS',
          action: 'ACCESS_DENIED',
          outcome: 'DENIED',
          actorUserId: authContext.userId,
          actorPartyId: authContext.partyId,
          actorRole: authContext.roles[0],
          organizationId: authContext.organizationId,
          isRestrictedSecurityEvent: true
        }
      );
      throw new Error(`FORBIDDEN: ${decision.reason}`);
    }
    return authContext;
  }

  // ============================================================
  // 2. SENSITIVE DATA & CREDENTIAL REDACTION
  // ============================================================

  public sanitizeIntegrationPayload(
    input: unknown,
    contextHint?: string
  ): { sanitized: Record<string, unknown>; redactedFields: string[] } {
    const redactedSet = new Set<string>();

    const shouldRedactKey = (key: string): boolean => {
      if (isSensitiveAuditKey(key, contextHint)) return true;
      const lower = key.toLowerCase().replace(/[_\-\s]/g, '');
      return (
        lower.includes('apikey') ||
        lower.includes('secret') ||
        lower.includes('signature') ||
        lower.includes('authorization') ||
        lower.includes('accesskey') ||
        lower.includes('bearer') ||
        lower.includes('credential') ||
        lower.includes('password') ||
        lower.includes('privatekey')
      );
    };

    const looksLikeSecretValue = (val: string): boolean => {
      const lower = val.trim().toLowerCase();
      return SECRET_VALUE_PREFIXES.some(prefix => lower.startsWith(prefix));
    };

    const walk = (val: unknown, depth: number, keyHint?: string): unknown => {
      if (val === null || val === undefined) return val;
      if (typeof val === 'string') {
        if (looksLikeSecretValue(val)) {
          redactedSet.add(keyHint || 'secretValue');
          return '[REDACTED_SECRET]';
        }
        if (val.length > 2000) {
          return val.slice(0, 2000) + '...[TRUNCATED]';
        }
        return val;
      }
      if (typeof val !== 'object') return val;
      if (Buffer.isBuffer(val) || val instanceof Uint8Array) {
        redactedSet.add(keyHint || 'binaryPayload');
        return '[REDACTED_BINARY]';
      }
      if (depth > 5) return '[MAX_DEPTH]';
      if (Array.isArray(val)) {
        return val.slice(0, 50).map(item => walk(item, depth + 1, keyHint));
      }

      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
        if (typeof v === 'function') continue;
        if (shouldRedactKey(k)) {
          redactedSet.add(k);
          out[k] = '[REDACTED]';
        } else {
          out[k] = walk(v, depth + 1, k);
        }
      }
      return out;
    };

    if (input === null || input === undefined) {
      return { sanitized: {}, redactedFields: [] };
    }
    if (typeof input !== 'object' || Array.isArray(input)) {
      return {
        sanitized: { value: walk(input, 0, 'value') },
        redactedFields: Array.from(redactedSet)
      };
    }

    return {
      sanitized: walk(input, 0) as Record<string, unknown>,
      redactedFields: Array.from(redactedSet)
    };
  }

  public sanitizeErrorMessage(rawMessage: string): string {
    if (!rawMessage) return 'Unknown integration error';
    // Strip any Bearer token, API key, or query string secret from error messages
    return rawMessage
      .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
      .replace(/(api[_-]?key|secret|token|password|authorization)\s*[:=]\s*([^\s,;'"&]+)/gi, '$1=[REDACTED]')
      .replace(/sudo_(sbx|live)_sec_[A-Za-z0-9_]+/gi, '[REDACTED_SUDO_KEY]')
      .slice(0, 400);
  }

  // ============================================================
  // 3. SSRF & ENDPOINT VALIDATION
  // ============================================================

  public validateOutboundEndpointUrl(
    targetUrl: string,
    allowedHosts: string[],
    options?: { allowHttpForLocalhostTestHarness?: boolean }
  ): { valid: boolean; parsedUrl?: URL; reason?: string } {
    if (!targetUrl || typeof targetUrl !== 'string') {
      return { valid: false, reason: 'Endpoint URL is required and must be a non-empty string.' };
    }

    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return { valid: false, reason: `Malformed endpoint URL: ${targetUrl}` };
    }

    // 1. Protocol check
    const protocol = parsed.protocol.toLowerCase();
    if (protocol !== 'https:') {
      if (!(protocol === 'http:' && options?.allowHttpForLocalhostTestHarness)) {
        return {
          valid: false,
          reason: `Disallowed URL protocol '${protocol}'. Outbound integrations require 'https:'.`
        };
      }
    }

    // 2. Reject embedded credentials in URL (user:pass@host)
    if (parsed.username || parsed.password) {
      return {
        valid: false,
        reason: 'Endpoint URL must not contain embedded credentials (username/password).'
      };
    }

    const hostname = parsed.hostname.toLowerCase();

    // 3. SSRF protection against loopback, link-local metadata, and private IP ranges
    if (!options?.allowHttpForLocalhostTestHarness) {
      if (
        hostname === 'localhost' ||
        hostname === '0.0.0.0' ||
        hostname === '::1' ||
        hostname === '[::1]' ||
        hostname.endsWith('.localhost') ||
        hostname === 'metadata.google.internal' ||
        hostname.endsWith('.local')
      ) {
        return {
          valid: false,
          reason: `SSRF Protection: Loopback or internal metadata host '${hostname}' is forbidden.`
        };
      }

      // Check IPv4 patterns
      const ipv4Match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
      if (ipv4Match) {
        const octets = ipv4Match.slice(1, 5).map(Number);
        if (octets.some(o => o < 0 || o > 255)) {
          return { valid: false, reason: `Invalid IPv4 address '${hostname}'.` };
        }
        const [a, b] = octets;
        if (
          a === 127 || // 127.0.0.0/8 loopback
          a === 10 || // 10.0.0.0/8 private
          a === 0 || // 0.0.0.0/8
          (a === 169 && b === 254) || // 169.254.0.0/16 cloud metadata / link-local
          (a === 192 && b === 168) || // 192.168.0.0/16 private
          (a === 172 && b >= 16 && b <= 31) // 172.16.0.0/12 private
        ) {
          return {
            valid: false,
            reason: `SSRF Protection: Private, loopback, or cloud metadata IP '${hostname}' is forbidden.`
          };
        }
      }
    }

    // 4. Host allowlist check
    if (allowedHosts && allowedHosts.length > 0) {
      const normalizedAllowed = allowedHosts.map(h => h.toLowerCase().trim());
      if (!normalizedAllowed.includes(hostname)) {
        return {
          valid: false,
          reason: `Untrusted destination host '${hostname}'. Allowed hosts for this integration: [${normalizedAllowed.join(', ')}].`
        };
      }
    }

    return { valid: true, parsedUrl: parsed };
  }

  // ============================================================
  // 4. REGISTRY QUERY, CREDENTIAL INSPECTION & ROTATION
  // ============================================================

  public listIntegrations(
    ctx: AuthorizationContext,
    filters?: {
      category?: IntegrationCategory;
      operationalStatus?: IntegrationOperationalStatus;
      environment?: 'SANDBOX' | 'PRODUCTION';
    }
  ): IntegrationRegistryEntry[] {
    this.enforceReadAccess(ctx);
    let entries = this.repo.getAllIntegrations();

    if (filters?.category) {
      entries = entries.filter(e => e.category === filters.category);
    }
    if (filters?.operationalStatus) {
      entries = entries.filter(e => e.operationalStatus === filters.operationalStatus);
    }
    if (filters?.environment) {
      entries = entries.filter(e => e.environment === filters.environment);
    }

    return entries.map(e => this.projectSafeIntegrationEntry(e));
  }

  public getIntegrationByCode(ctx: AuthorizationContext, integrationCode: string): IntegrationRegistryEntry {
    this.enforceReadAccess(ctx);
    const entry = this.repo.getIntegration(integrationCode);
    if (!entry) {
      throw new Error(`NOT_FOUND: Integration '${integrationCode}' does not exist in the registry.`);
    }
    return this.projectSafeIntegrationEntry(entry);
  }

  private projectSafeIntegrationEntry(entry: IntegrationRegistryEntry): IntegrationRegistryEntry {
    const copy = structuredClone(entry);
    const { sanitized } = this.sanitizeIntegrationPayload(copy.nonSecretConfig, copy.integrationCode);
    copy.nonSecretConfig = sanitized;
    return copy;
  }

  public inspectCredentials(
    ctx: AuthorizationContext,
    integrationCode: string
  ): {
    integrationCode: string;
    environment: 'SANDBOX' | 'PRODUCTION';
    operationalStatus: IntegrationOperationalStatus;
    allRequiredConfigured: boolean;
    secretReferences: SecretEnvReference[];
  } {
    this.enforceReadAccess(ctx);
    const entry = this.repo.getIntegration(integrationCode);
    if (!entry) {
      throw new Error(`NOT_FOUND: Integration '${integrationCode}' does not exist.`);
    }

    const refreshedRefs: SecretEnvReference[] = entry.secretReferences.map(ref => {
      const envVal = process.env[ref.envVarName];
      const hasEnvVal = Boolean(envVal && envVal.trim().length > 0);
      let statusLabel = ref.statusLabel;
      let isConfigured = ref.isConfigured;

      if (hasEnvVal) {
        statusLabel = 'CONFIGURED';
        isConfigured = true;
      } else if (entry.environment === 'PRODUCTION' && ref.isRequiredInProduction) {
        statusLabel = 'MISSING';
        isConfigured = false;
      }

      return {
        keyName: ref.keyName,
        envVarName: ref.envVarName,
        description: ref.description,
        isRequiredInProduction: ref.isRequiredInProduction,
        isConfigured,
        statusLabel,
        lastRotatedAt: ref.lastRotatedAt,
        rotationVersion: ref.rotationVersion
      };
    });

    const allRequiredConfigured = refreshedRefs.every(
      r => !r.isRequiredInProduction || r.isConfigured
    );

    return {
      integrationCode: entry.integrationCode,
      environment: entry.environment,
      operationalStatus: entry.operationalStatus,
      allRequiredConfigured,
      secretReferences: refreshedRefs
    };
  }

  public recordSecretRotation(
    ctx: AuthorizationContext | any,
    input: {
      integrationCode: string;
      envVarName: string;
      rotationReason: string;
      markConfigured?: boolean;
    }
  ): IntegrationRegistryEntry {
    const authCtx = this.enforceManageAccess(ctx);
    if (!input.rotationReason || input.rotationReason.trim().length < 5) {
      throw new Error('VALIDATION_ERROR: rotationReason (minimum 5 characters) is required when recording secret rotation.');
    }

    const entry = this.repo.getIntegration(input.integrationCode);
    if (!entry) {
      throw new Error(`NOT_FOUND: Integration '${input.integrationCode}' not found.`);
    }

    const refIndex = entry.secretReferences.findIndex(r => r.envVarName === input.envVarName);
    if (refIndex === -1) {
      throw new Error(
        `VALIDATION_ERROR: Environment variable '${input.envVarName}' is not registered on '${input.integrationCode}'.`
      );
    }

    const now = new Date().toISOString();
    const beforeRef = structuredClone(entry.secretReferences[refIndex]);
    const nextVersion = (beforeRef.rotationVersion || 1) + 1;
    const isNowConfigured = input.markConfigured ?? Boolean(process.env[input.envVarName] || beforeRef.isConfigured);

    entry.secretReferences[refIndex] = {
      ...beforeRef,
      isConfigured: isNowConfigured,
      statusLabel: isNowConfigured ? 'CONFIGURED' : beforeRef.statusLabel,
      lastRotatedAt: now,
      rotationVersion: nextVersion
    };

    // If awaiting credentials and all required secrets are now configured, transition to ACTIVE
    const allRequiredReady = entry.secretReferences.every(r => !r.isRequiredInProduction || r.isConfigured);
    if (entry.operationalStatus === 'AWAITING_CREDENTIALS' && allRequiredReady && entry.isEnabled) {
      entry.operationalStatus = 'ACTIVE';
    }

    entry.version += 1;
    entry.updatedByUserId = authCtx.userId;
    entry.updatedAt = now;
    entry.changeReason = input.rotationReason.trim();

    this.repo.saveIntegration(entry);

    this.repo.appendIntegrationChangeHistory({
      changeId: `intchg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      integrationCode: entry.integrationCode,
      actionType: 'SECRET_ROTATION_RECORDED',
      previousVersion: entry.version - 1,
      newVersion: entry.version,
      changedByUserId: authCtx.userId,
      changedByRole: authCtx.roles[0] || 'MADOX_ADMIN',
      changeReason: input.rotationReason.trim(),
      beforeState: { envVarName: beforeRef.envVarName, rotationVersion: beforeRef.rotationVersion, statusLabel: beforeRef.statusLabel },
      afterState: {
        envVarName: entry.secretReferences[refIndex].envVarName,
        rotationVersion: nextVersion,
        statusLabel: entry.secretReferences[refIndex].statusLabel,
        lastRotatedAt: now
      },
      timestamp: now
    });

    this.repo.recordStructuredAudit(
      'SystemIntegration.SecretRotationRecorded',
      entry.integrationCode,
      {
        integrationCode: entry.integrationCode,
        envVarName: input.envVarName,
        rotationVersion: nextVersion,
        rotationReason: input.rotationReason.trim()
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: 'SECRET_ROTATION_RECORDED',
        actorUserId: authCtx.userId,
        actorPartyId: authCtx.partyId,
        actorRole: authCtx.roles[0],
        targetEntityType: 'SYSTEM_INTEGRATION',
        targetEntityId: entry.integrationCode,
        targetDestinationUrl: '/admin/integrations',
        summary: `Recorded credential rotation (v${nextVersion}) for ${input.envVarName} on ${entry.displayName}`
      }
    );

    return this.projectSafeIntegrationEntry(entry);
  }

  // ============================================================
  // 5. SAFE ACTIVATION, DEACTIVATION & CONFIGURATION UPDATES
  // ============================================================

  public setIntegrationActivation(
    ctx: AuthorizationContext | any,
    input: {
      integrationCode: string;
      isEnabled: boolean;
      changeReason: string;
    }
  ): IntegrationRegistryEntry {
    const authCtx = this.enforceManageAccess(ctx);
    if (!input.changeReason || input.changeReason.trim().length < 5) {
      throw new Error('VALIDATION_ERROR: changeReason (minimum 5 characters) is required.');
    }

    const entry = this.repo.getIntegration(input.integrationCode);
    if (!entry) {
      throw new Error(`NOT_FOUND: Integration '${input.integrationCode}' not found.`);
    }

    // Prevent disabling the last enabled payment gateway so checkout/settlement cannot be orphaned
    if (!input.isEnabled && entry.category === 'PAYMENT_GATEWAY') {
      const otherActivePaymentGateways = this.repo
        .getAllIntegrations()
        .filter(
          i =>
            i.category === 'PAYMENT_GATEWAY' &&
            i.integrationCode !== entry.integrationCode &&
            i.isEnabled &&
            i.operationalStatus !== 'DISABLED'
        );
      if (otherActivePaymentGateways.length === 0) {
        throw new Error(
          'CONFLICT: Cannot disable the last active PAYMENT_GATEWAY integration. At least one payment provider adapter must remain enabled.'
        );
      }
    }

    // If enabling in PRODUCTION, verify required credentials are present
    if (input.isEnabled && entry.environment === 'PRODUCTION') {
      const missingRequired = entry.secretReferences.filter(
        r => r.isRequiredInProduction && !r.isConfigured && !process.env[r.envVarName]
      );
      if (missingRequired.length > 0) {
        throw new Error(
          `AUTHENTICATION_ISSUE: Cannot enable production integration '${entry.integrationCode}' while required environment secrets are missing: ${missingRequired
            .map(m => m.envVarName)
            .join(', ')}`
        );
      }
    }

    const now = new Date().toISOString();
    const beforeState = {
      isEnabled: entry.isEnabled,
      operationalStatus: entry.operationalStatus,
      isDefaultForCategory: entry.isDefaultForCategory
    };

    entry.isEnabled = input.isEnabled;
    if (!input.isEnabled) {
      entry.operationalStatus = 'DISABLED';
    } else {
      entry.operationalStatus = entry.environment === 'SANDBOX' && entry.implementationState === 'HERMETIC_SANDBOX'
        ? 'SANDBOX_ONLY'
        : 'ACTIVE';
      entry.healthMetrics.consecutiveFailures = 0;
    }

    entry.version += 1;
    entry.updatedByUserId = authCtx.userId;
    entry.updatedAt = now;
    entry.changeReason = input.changeReason.trim();
    this.repo.saveIntegration(entry);

    // Synchronize with ProviderConfig store for payment gateways (Modules 27 & 28)
    if (entry.category === 'PAYMENT_GATEWAY') {
      const existingProviderCfg = this.repo.getProviderConfig(entry.integrationCode);
      if (existingProviderCfg) {
        this.repo.saveProviderConfig({
          ...existingProviderCfg,
          isActive: input.isEnabled,
          ...(existingProviderCfg as any).isEnabled !== undefined ? { isEnabled: input.isEnabled } : {}
        } as any);
      }
    }

    const actionType = input.isEnabled ? 'INTEGRATION_ENABLED' : 'INTEGRATION_DISABLED';
    this.repo.appendIntegrationChangeHistory({
      changeId: `intchg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      integrationCode: entry.integrationCode,
      actionType,
      previousVersion: entry.version - 1,
      newVersion: entry.version,
      changedByUserId: authCtx.userId,
      changedByRole: authCtx.roles[0] || 'MADOX_ADMIN',
      changeReason: input.changeReason.trim(),
      beforeState,
      afterState: {
        isEnabled: entry.isEnabled,
        operationalStatus: entry.operationalStatus,
        isDefaultForCategory: entry.isDefaultForCategory
      },
      timestamp: now
    });

    this.repo.recordStructuredAudit(
      `SystemIntegration.${actionType}`,
      entry.integrationCode,
      {
        integrationCode: entry.integrationCode,
        isEnabled: entry.isEnabled,
        operationalStatus: entry.operationalStatus,
        changeReason: input.changeReason.trim()
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: actionType,
        actorUserId: authCtx.userId,
        actorPartyId: authCtx.partyId,
        actorRole: authCtx.roles[0],
        beforeState,
        afterState: { isEnabled: entry.isEnabled, operationalStatus: entry.operationalStatus },
        targetEntityType: 'SYSTEM_INTEGRATION',
        targetEntityId: entry.integrationCode,
        targetDestinationUrl: '/admin/integrations',
        summary: `${input.isEnabled ? 'Enabled' : 'Disabled'} integration ${entry.displayName} (${entry.integrationCode})`
      }
    );

    return this.projectSafeIntegrationEntry(entry);
  }

  public updateIntegrationConfig(
    ctx: AuthorizationContext | any,
    input: {
      integrationCode: string;
      environment?: 'SANDBOX' | 'PRODUCTION';
      baseUrl?: string;
      timeoutMs?: number;
      rateLimitPerMinute?: number;
      retryPolicy?: Partial<IntegrationRetryPolicy>;
      nonSecretConfig?: Record<string, unknown>;
      setAsDefaultForCategory?: boolean;
      changeReason: string;
    }
  ): IntegrationRegistryEntry {
    const authCtx = this.enforceManageAccess(ctx);
    if (!input.changeReason || input.changeReason.trim().length < 5) {
      throw new Error('VALIDATION_ERROR: changeReason (minimum 5 characters) is required.');
    }

    const entry = this.repo.getIntegration(input.integrationCode);
    if (!entry) {
      throw new Error(`NOT_FOUND: Integration '${input.integrationCode}' not found.`);
    }

    // Reject any attempt to store raw secrets inside nonSecretConfig
    if (input.nonSecretConfig) {
      for (const k of Object.keys(input.nonSecretConfig)) {
        const lower = k.toLowerCase().replace(/[_\-\s]/g, '');
        if (
          lower.includes('apikey') ||
          lower.includes('secret') ||
          lower.includes('privatekey') ||
          lower.includes('password') ||
          lower.includes('webhooksecret')
        ) {
          throw new Error(
            `SECURITY_VIOLATION: Raw secret field '${k}' cannot be stored in nonSecretConfig. Use environment variable references (${entry.secretReferences
              .map(s => s.envVarName)
              .join(', ')}).`
          );
        }
      }
    }

    // Validate baseUrl against SSRF & allowedHosts if provided
    if (input.baseUrl !== undefined) {
      const urlCheck = this.validateOutboundEndpointUrl(input.baseUrl, entry.allowedHosts);
      if (!urlCheck.valid) {
        throw new Error(`VALIDATION_ERROR: Invalid baseUrl — ${urlCheck.reason}`);
      }
    }

    // Validate timeoutMs bounds
    if (input.timeoutMs !== undefined) {
      if (typeof input.timeoutMs !== 'number' || input.timeoutMs < 500 || input.timeoutMs > 60000) {
        throw new Error('VALIDATION_ERROR: timeoutMs must be a number between 500 and 60000 ms.');
      }
    }

    // Validate rateLimitPerMinute bounds
    if (input.rateLimitPerMinute !== undefined) {
      if (typeof input.rateLimitPerMinute !== 'number' || input.rateLimitPerMinute < 1 || input.rateLimitPerMinute > 10000) {
        throw new Error('VALIDATION_ERROR: rateLimitPerMinute must be between 1 and 10000.');
      }
    }

    // Validate retryPolicy bounds
    if (input.retryPolicy) {
      if (
        input.retryPolicy.maxRetries !== undefined &&
        (input.retryPolicy.maxRetries < 0 || input.retryPolicy.maxRetries > 5)
      ) {
        throw new Error('VALIDATION_ERROR: retryPolicy.maxRetries must be between 0 and 5.');
      }
      // Never allow non-idempotent retries on PAYMENT_GATEWAY
      if (entry.category === 'PAYMENT_GATEWAY' && input.retryPolicy.allowNonIdempotentRetries === true) {
        throw new Error(
          'SECURITY_VIOLATION: Payment gateway integrations cannot enable allowNonIdempotentRetries due to duplicate-charge risk.'
        );
      }
    }

    const beforeState = {
      environment: entry.environment,
      baseUrl: entry.baseUrl,
      timeoutMs: entry.timeoutMs,
      rateLimitPerMinute: entry.rateLimitPerMinute,
      retryPolicy: structuredClone(entry.retryPolicy),
      nonSecretConfig: structuredClone(entry.nonSecretConfig),
      isDefaultForCategory: entry.isDefaultForCategory,
      operationalStatus: entry.operationalStatus
    };

    if (input.environment !== undefined) {
      entry.environment = input.environment;
      // Check credential readiness if switching to PRODUCTION
      if (input.environment === 'PRODUCTION') {
        for (const ref of entry.secretReferences) {
          const hasEnv = Boolean(process.env[ref.envVarName] && process.env[ref.envVarName]!.trim().length > 0);
          if (!hasEnv && ref.statusLabel === 'USING_SANDBOX_FALLBACK') {
            ref.isConfigured = false;
            ref.statusLabel = 'MISSING';
          }
        }
        const missingReq = entry.secretReferences.some(r => r.isRequiredInProduction && !r.isConfigured);
        if (missingReq) {
          entry.operationalStatus = 'AWAITING_CREDENTIALS';
        }
      } else {
        for (const ref of entry.secretReferences) {
          if (ref.statusLabel === 'MISSING' && !ref.isRequiredInProduction) {
            ref.isConfigured = true;
            ref.statusLabel = 'USING_SANDBOX_FALLBACK';
          }
        }
      }
    }

    if (input.baseUrl !== undefined) entry.baseUrl = input.baseUrl;
    if (input.timeoutMs !== undefined) entry.timeoutMs = input.timeoutMs;
    if (input.rateLimitPerMinute !== undefined) entry.rateLimitPerMinute = input.rateLimitPerMinute;
    if (input.retryPolicy) {
      entry.retryPolicy = {
        ...entry.retryPolicy,
        ...input.retryPolicy
      };
    }
    if (input.nonSecretConfig) {
      const { sanitized } = this.sanitizeIntegrationPayload(input.nonSecretConfig, entry.integrationCode);
      entry.nonSecretConfig = {
        ...entry.nonSecretConfig,
        ...sanitized
      };
    }

    if (input.setAsDefaultForCategory === true) {
      if (!entry.isEnabled) {
        throw new Error(`CONFLICT: Cannot set disabled integration '${entry.integrationCode}' as default for ${entry.category}.`);
      }
      // Unset previous default in same category
      const categoryPeers = this.repo.getAllIntegrations().filter(i => i.category === entry.category);
      for (const peer of categoryPeers) {
        if (peer.integrationCode !== entry.integrationCode && peer.isDefaultForCategory) {
          peer.isDefaultForCategory = false;
          this.repo.saveIntegration(peer);
        }
      }
      entry.isDefaultForCategory = true;

      if (entry.category === 'PAYMENT_GATEWAY') {
        for (const peer of categoryPeers) {
          const pCfg = this.repo.getProviderConfig(peer.integrationCode);
          if (pCfg) {
            this.repo.saveProviderConfig({
              ...pCfg,
              isDefault: peer.integrationCode === entry.integrationCode
            });
          }
        }
      }
    }

    const now = new Date().toISOString();
    entry.version += 1;
    entry.updatedByUserId = authCtx.userId;
    entry.updatedAt = now;
    entry.changeReason = input.changeReason.trim();
    this.repo.saveIntegration(entry);

    // Sync payment provider metadata if applicable
    if (entry.category === 'PAYMENT_GATEWAY') {
      const pCfg = this.repo.getProviderConfig(entry.integrationCode);
      if (pCfg) {
        this.repo.saveProviderConfig({
          ...pCfg,
          environment: entry.environment,
          metadata: {
            ...(pCfg.metadata || {}),
            ...entry.nonSecretConfig,
            baseUrl: entry.baseUrl
          }
        });
      }
    }

    const afterState = {
      environment: entry.environment,
      baseUrl: entry.baseUrl,
      timeoutMs: entry.timeoutMs,
      rateLimitPerMinute: entry.rateLimitPerMinute,
      retryPolicy: structuredClone(entry.retryPolicy),
      nonSecretConfig: structuredClone(entry.nonSecretConfig),
      isDefaultForCategory: entry.isDefaultForCategory,
      operationalStatus: entry.operationalStatus
    };

    this.repo.appendIntegrationChangeHistory({
      changeId: `intchg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      integrationCode: entry.integrationCode,
      actionType: 'CONFIG_UPDATED',
      previousVersion: entry.version - 1,
      newVersion: entry.version,
      changedByUserId: authCtx.userId,
      changedByRole: authCtx.roles[0] || 'MADOX_ADMIN',
      changeReason: input.changeReason.trim(),
      beforeState,
      afterState,
      timestamp: now
    });

    this.repo.recordStructuredAudit(
      'SystemIntegration.ConfigUpdated',
      entry.integrationCode,
      {
        integrationCode: entry.integrationCode,
        version: entry.version,
        changeReason: input.changeReason.trim()
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: 'INTEGRATION_CONFIG_UPDATED',
        actorUserId: authCtx.userId,
        actorPartyId: authCtx.partyId,
        actorRole: authCtx.roles[0],
        beforeState,
        afterState,
        targetEntityType: 'SYSTEM_INTEGRATION',
        targetEntityId: entry.integrationCode,
        targetDestinationUrl: '/admin/integrations',
        summary: `Updated configuration (v${entry.version}) for ${entry.displayName}`
      }
    );

    return this.projectSafeIntegrationEntry(entry);
  }

  // ============================================================
  // 6. RELIABLE OUTBOUND API EXECUTION (TIMEOUT, RETRY, SSRF, IDEMPOTENCY)
  // ============================================================

  public async executeOutboundRequest<T = Record<string, unknown>>(
    ctx: AuthorizationContext | undefined,
    options: OutboundApiRequestOptions,
    customTransport?: OutboundTransportHandler
  ): Promise<OutboundApiResponse<T>> {
    const startMs = Date.now();
    const correlationId =
      options.correlationId || `corr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const entry = this.repo.getIntegration(options.integrationCode);

    if (!entry) {
      return {
        succeeded: false,
        statusCode: 404,
        latencyMs: Date.now() - startMs,
        attemptCount: 0,
        correlationId,
        idempotencyKey: options.idempotencyKey,
        errorCategory: 'CONFIGURATION_ERROR',
        sanitizedErrorMessage: `Integration '${options.integrationCode}' is not registered.`
      };
    }

    // 1. Check idempotent response cache first
    if (options.idempotencyKey) {
      const cachedKey = `${entry.integrationCode}:${options.idempotencyKey}`;
      const cached = this.repo.getOutboundIdempotentResponse<T>(cachedKey);
      if (cached) {
        return {
          ...cached,
          correlationId
        };
      }
    }

    // 2. Check if integration is enabled
    if (!entry.isEnabled || entry.operationalStatus === 'DISABLED') {
      const errMsg = `Integration '${entry.integrationCode}' is currently disabled by administrator policy.`;
      this.recordOutboundCallOutcome(entry, options, {
        succeeded: false,
        statusCode: 503,
        latencyMs: Date.now() - startMs,
        attemptCount: 0,
        correlationId,
        errorCategory: 'CONFIGURATION_ERROR',
        sanitizedErrorMessage: errMsg,
        actorUserId: ctx?.userId
      });
      return {
        succeeded: false,
        statusCode: 503,
        latencyMs: Date.now() - startMs,
        attemptCount: 0,
        correlationId,
        idempotencyKey: options.idempotencyKey,
        errorCategory: 'CONFIGURATION_ERROR',
        sanitizedErrorMessage: errMsg
      };
    }

    // 3. Check production credentials readiness
    if (entry.environment === 'PRODUCTION') {
      const missingCreds = entry.secretReferences.filter(
        r => r.isRequiredInProduction && (!r.isConfigured || r.statusLabel === 'MISSING')
      );
      if (missingCreds.length > 0) {
        const errMsg = `Integration '${entry.integrationCode}' is in PRODUCTION mode but missing required credentials (${missingCreds
          .map(c => c.envVarName)
          .join(', ')}).`;
        this.recordOutboundCallOutcome(entry, options, {
          succeeded: false,
          statusCode: 401,
          latencyMs: Date.now() - startMs,
          attemptCount: 0,
          correlationId,
          errorCategory: 'AUTHENTICATION_ISSUE',
          sanitizedErrorMessage: errMsg,
          actorUserId: ctx?.userId
        });
        return {
          succeeded: false,
          statusCode: 401,
          latencyMs: Date.now() - startMs,
          attemptCount: 0,
          correlationId,
          idempotencyKey: options.idempotencyKey,
          errorCategory: 'AUTHENTICATION_ISSUE',
          sanitizedErrorMessage: errMsg
        };
      }
    }

    // 4. Construct and validate full URL against SSRF & host allowlist
    let targetUrl: string;
    if (options.endpointPath.startsWith('http://') || options.endpointPath.startsWith('https://')) {
      targetUrl = options.endpointPath;
    } else {
      const base = entry.baseUrl.endsWith('/') ? entry.baseUrl.slice(0, -1) : entry.baseUrl;
      const path = options.endpointPath.startsWith('/') ? options.endpointPath : `/${options.endpointPath}`;
      targetUrl = `${base}${path}`;
    }

    const urlValidation = this.validateOutboundEndpointUrl(targetUrl, entry.allowedHosts);
    if (!urlValidation.valid) {
      const errMsg = `Outbound URL rejected: ${urlValidation.reason}`;
      this.recordOutboundCallOutcome(entry, options, {
        succeeded: false,
        statusCode: 400,
        latencyMs: Date.now() - startMs,
        attemptCount: 0,
        correlationId,
        errorCategory: 'SSRF_BLOCKED',
        sanitizedErrorMessage: errMsg,
        actorUserId: ctx?.userId
      });
      return {
        succeeded: false,
        statusCode: 400,
        latencyMs: Date.now() - startMs,
        attemptCount: 0,
        correlationId,
        idempotencyKey: options.idempotencyKey,
        errorCategory: 'SSRF_BLOCKED',
        sanitizedErrorMessage: errMsg
      };
    }

    // 5. Enforce local outbound rate limiting per integration
    const nowMs = Date.now();
    const windowTimestamps = (this.rateLimitWindowMap.get(entry.integrationCode) || []).filter(
      ts => nowMs - ts < 60_000
    );
    if (windowTimestamps.length >= entry.rateLimitPerMinute) {
      const errMsg = `Outbound rate limit exceeded for '${entry.integrationCode}' (${entry.rateLimitPerMinute} req/min).`;
      this.recordOutboundCallOutcome(entry, options, {
        succeeded: false,
        statusCode: 429,
        latencyMs: Date.now() - startMs,
        attemptCount: 0,
        correlationId,
        errorCategory: 'RATE_LIMITED',
        sanitizedErrorMessage: errMsg,
        actorUserId: ctx?.userId
      });
      return {
        succeeded: false,
        statusCode: 429,
        latencyMs: Date.now() - startMs,
        attemptCount: 0,
        correlationId,
        idempotencyKey: options.idempotencyKey,
        errorCategory: 'RATE_LIMITED',
        sanitizedErrorMessage: errMsg
      };
    }
    windowTimestamps.push(nowMs);
    this.rateLimitWindowMap.set(entry.integrationCode, windowTimestamps);

    // 6. Resolve effective timeout and retry policy (combining adapter config + Module 38 settings)
    const defaultTimeoutSetting = this.repo.resolveEffectiveConfig<number>(
      'integrations.default_request_timeout_ms',
      { organizationId: ctx?.organizationId, projectId: ctx?.projectId }
    )?.effectiveValue;
    const maxRetriesSetting = this.repo.resolveEffectiveConfig<number>(
      'integrations.max_transient_retries',
      { organizationId: ctx?.organizationId, projectId: ctx?.projectId }
    )?.effectiveValue;

    const effectiveTimeoutMs = options.timeoutMs ?? entry.timeoutMs ?? defaultTimeoutSetting ?? 10000;
    const configuredMaxRetries = Math.min(
      entry.retryPolicy.maxRetries,
      maxRetriesSetting ?? entry.retryPolicy.maxRetries
    );

    // CRITICAL FINANCIAL SAFETY INVARIANT:
    // Never retry a financial operation unless it carries an explicit idempotencyKey.
    // Non-financial GET requests or requests marked isIdempotent/idempotencyKey can retry on transient errors.
    const canSafelyRetry = options.isFinancialOperation
      ? Boolean(options.idempotencyKey)
      : Boolean(
          options.method === 'GET' ||
            options.isIdempotent ||
            options.idempotencyKey ||
            entry.retryPolicy.allowNonIdempotentRetries
        );

    const maxAttempts = 1 + (canSafelyRetry ? configuredMaxRetries : 0);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'x-madox-correlation-id': correlationId,
      ...(options.idempotencyKey ? { 'x-idempotency-key': options.idempotencyKey } : {}),
      ...(options.headers || {})
    };

    const transport: OutboundTransportHandler =
      customTransport || ((req) => this.defaultHermeticTransport(entry, options, req));

    let attempt = 0;
    let lastStatusCode = 500;
    let lastErrorCategory: IntegrationErrorCategory = 'PROVIDER_UNAVAILABLE';
    let lastErrorMessage = 'Request failed';
    let lastResponsePayload: unknown = undefined;

    while (attempt < maxAttempts) {
      attempt += 1;
      try {
        const res = await this.invokeWithTimeout(
          () =>
            transport({
              url: targetUrl,
              method: options.method,
              headers,
              body: options.body,
              timeoutMs: effectiveTimeoutMs,
              attempt
            }),
          effectiveTimeoutMs
        );

        lastStatusCode = res.statusCode;
        lastResponsePayload = res.body;

        if (res.statusCode >= 200 && res.statusCode < 300) {
          // Validate JSON object structure if body is returned as string
          let parsedData: T;
          if (typeof res.body === 'string') {
            try {
              parsedData = JSON.parse(res.body) as T;
            } catch {
              lastErrorCategory = 'MALFORMED_RESPONSE';
              lastErrorMessage = 'Upstream provider returned malformed JSON payload.';
              break;
            }
          } else {
            parsedData = (res.body ?? {}) as T;
          }

          const totalLatencyMs = Math.max(1, Date.now() - startMs);
          const successResponse: OutboundApiResponse<T> = {
            succeeded: true,
            statusCode: res.statusCode,
            data: parsedData,
            latencyMs: totalLatencyMs,
            attemptCount: attempt,
            correlationId,
            idempotencyKey: options.idempotencyKey
          };

          if (options.idempotencyKey) {
            this.repo.saveOutboundIdempotentResponse(
              `${entry.integrationCode}:${options.idempotencyKey}`,
              successResponse
            );
          }

          this.recordOutboundCallOutcome(entry, options, {
            succeeded: true,
            statusCode: res.statusCode,
            latencyMs: totalLatencyMs,
            attemptCount: attempt,
            correlationId,
            responseBody: parsedData,
            actorUserId: ctx?.userId
          });

          return successResponse;
        }

        // Classify non-2xx HTTP status
        if (res.statusCode === 401 || res.statusCode === 403) {
          lastErrorCategory = 'AUTHENTICATION_ISSUE';
          lastErrorMessage = `Upstream authentication/authorization rejected (HTTP ${res.statusCode}).`;
          break; // Never retry 401/403
        } else if (res.statusCode === 429) {
          lastErrorCategory = 'RATE_LIMITED';
          lastErrorMessage = 'Upstream provider rate limit reached (HTTP 429).';
          if (!entry.retryPolicy.retryOnRateLimit || attempt >= maxAttempts) {
            break;
          }
        } else if (res.statusCode >= 400 && res.statusCode < 500) {
          lastErrorCategory = 'VALIDATION_ERROR';
          lastErrorMessage = `Upstream client validation error (HTTP ${res.statusCode}).`;
          break; // Never retry 4xx validation errors
        } else {
          lastErrorCategory = 'PROVIDER_UNAVAILABLE';
          lastErrorMessage = `Upstream server error (HTTP ${res.statusCode}).`;
          if (!entry.retryPolicy.retryOnServerErrors || attempt >= maxAttempts) {
            break;
          }
        }
      } catch (err: any) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('TIMEOUT') || msg.includes('timed out')) {
          lastStatusCode = 504;
          lastErrorCategory = 'TIMEOUT';
          lastErrorMessage = `Outbound request timed out after ${effectiveTimeoutMs}ms.`;
          if (!entry.retryPolicy.retryOnTimeout || attempt >= maxAttempts) {
            break;
          }
        } else if (msg.includes('MALFORMED_RESPONSE')) {
          lastStatusCode = 502;
          lastErrorCategory = 'MALFORMED_RESPONSE';
          lastErrorMessage = this.sanitizeErrorMessage(msg);
          break;
        } else {
          lastStatusCode = 503;
          lastErrorCategory = 'NETWORK_UNREACHABLE';
          lastErrorMessage = this.sanitizeErrorMessage(msg);
          if (!entry.retryPolicy.retryOnServerErrors || attempt >= maxAttempts) {
            break;
          }
        }
      }

      // Exponential backoff before next retry attempt
      if (attempt < maxAttempts) {
        const delayMs = Math.min(
          entry.retryPolicy.maxDelayMs,
          entry.retryPolicy.initialDelayMs * Math.pow(entry.retryPolicy.backoffMultiplier, attempt - 1)
        );
        await new Promise(resolve => setTimeout(resolve, Math.min(delayMs, 50)));
      }
    }

    const totalLatencyMs = Math.max(1, Date.now() - startMs);
    const sanitizedError = this.sanitizeErrorMessage(lastErrorMessage);

    this.recordOutboundCallOutcome(entry, options, {
      succeeded: false,
      statusCode: lastStatusCode,
      latencyMs: totalLatencyMs,
      attemptCount: attempt,
      correlationId,
      errorCategory: lastErrorCategory,
      sanitizedErrorMessage: sanitizedError,
      responseBody: lastResponsePayload,
      actorUserId: ctx?.userId
    });

    return {
      succeeded: false,
      statusCode: lastStatusCode,
      latencyMs: totalLatencyMs,
      attemptCount: attempt,
      correlationId,
      idempotencyKey: options.idempotencyKey,
      errorCategory: lastErrorCategory,
      sanitizedErrorMessage: sanitizedError
    };
  }

  private async invokeWithTimeout<R>(fn: () => Promise<R>, timeoutMs: number): Promise<R> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        fn(),
        new Promise<R>((_, reject) => {
          timer = setTimeout(() => {
            reject(new Error(`TIMEOUT: Outbound call exceeded ${timeoutMs}ms`));
          }, timeoutMs);
        })
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  private async defaultHermeticTransport(
    entry: IntegrationRegistryEntry,
    options: OutboundApiRequestOptions,
    req: {
      url: string;
      method: string;
      headers: Record<string, string>;
      body?: Record<string, unknown>;
      timeoutMs: number;
      attempt: number;
    }
  ): Promise<{ statusCode: number; headers?: Record<string, string>; body?: unknown }> {
    return {
      statusCode: 200,
      headers: { 'content-type': 'application/json' },
      body: {
        status: 'ok',
        provider: entry.integrationCode,
        environment: entry.environment,
        operationName: options.operationName,
        correlationId: req.headers['x-madox-correlation-id'],
        timestamp: new Date().toISOString()
      }
    };
  }

  private recordOutboundCallOutcome(
    entry: IntegrationRegistryEntry,
    options: OutboundApiRequestOptions,
    outcome: {
      succeeded: boolean;
      statusCode?: number;
      latencyMs: number;
      attemptCount: number;
      correlationId: string;
      errorCategory?: IntegrationErrorCategory;
      sanitizedErrorMessage?: string;
      responseBody?: unknown;
      actorUserId?: string;
    }
  ): void {
    const now = new Date().toISOString();
    const reqSanitized = this.sanitizeIntegrationPayload(
      { headers: options.headers || {}, body: options.body || {} },
      entry.integrationCode
    );
    const resSanitized = this.sanitizeIntegrationPayload(
      outcome.responseBody || {},
      entry.integrationCode
    );
    const allRedacted = Array.from(
      new Set([...reqSanitized.redactedFields, ...resSanitized.redactedFields])
    );

    const logEntry: IntegrationCallLog = {
      callId: `icall_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      integrationCode: entry.integrationCode,
      category: entry.category,
      direction: 'OUTBOUND_API',
      operationName: options.operationName,
      httpMethod: options.method,
      endpointPath: options.endpointPath,
      correlationId: outcome.correlationId,
      idempotencyKey: options.idempotencyKey,
      attemptNumber: outcome.attemptCount,
      maxAttempts: 1 + entry.retryPolicy.maxRetries,
      statusCode: outcome.statusCode,
      succeeded: outcome.succeeded,
      latencyMs: outcome.latencyMs,
      errorCategory: outcome.errorCategory,
      sanitizedErrorMessage: outcome.sanitizedErrorMessage,
      redactedRequestSummary: reqSanitized.sanitized,
      redactedResponseSummary: resSanitized.sanitized,
      redactedFields: allRedacted,
      actorUserId: outcome.actorUserId,
      timestamp: now
    };
    this.repo.appendIntegrationCallLog(logEntry);

    // Update health metrics on the registry entry
    const latestEntry = this.repo.getIntegration(entry.integrationCode) || entry;
    const metrics = latestEntry.healthMetrics;
    metrics.totalRequests += 1;
    const prevTotal = metrics.totalRequests - 1;
    metrics.avgLatencyMs = Math.round(
      (metrics.avgLatencyMs * prevTotal + outcome.latencyMs) / metrics.totalRequests
    );

    if (outcome.succeeded) {
      metrics.successfulRequests += 1;
      metrics.consecutiveFailures = 0;
      metrics.lastSuccessAt = now;
      if (latestEntry.operationalStatus === 'DEGRADED') {
        latestEntry.operationalStatus =
          latestEntry.implementationState === 'HERMETIC_SANDBOX' ? 'SANDBOX_ONLY' : 'ACTIVE';
      }
    } else {
      metrics.failedRequests += 1;
      metrics.consecutiveFailures += 1;
      metrics.lastFailureAt = now;
      metrics.lastErrorCategory = outcome.errorCategory || 'PROVIDER_UNAVAILABLE';
      metrics.lastSanitizedErrorMessage = outcome.sanitizedErrorMessage;

      if (metrics.consecutiveFailures >= 3 && latestEntry.operationalStatus !== 'DISABLED') {
        latestEntry.operationalStatus = 'DEGRADED';
        this.emitDeduplicatedFailureAlert(latestEntry, outcome.sanitizedErrorMessage || 'Repeated outbound failures');
      }
    }

    this.repo.saveIntegration(latestEntry);
  }

  private emitDeduplicatedFailureAlert(entry: IntegrationRegistryEntry, reason: string): void {
    const nowMs = Date.now();
    const lastAlertedMs = SystemIntegrationsService.alertDeduplicationMap.get(entry.integrationCode) || 0;
    // Deduplicate within 10 minutes
    if (nowMs - lastAlertedMs < 10 * 60 * 1000) {
      return;
    }
    SystemIntegrationsService.alertDeduplicationMap.set(entry.integrationCode, nowMs);

    try {
      this.notificationService.dispatchNotification({
        recipientPartyId: 'pty_madox_admin',
        title: `Integration Degraded: ${entry.displayName}`,
        message: `Integration ${entry.integrationCode} (${entry.category}) has entered DEGRADED state after ${entry.healthMetrics.consecutiveFailures} consecutive failures. Latest error: ${reason}`,
        type: 'SYSTEM_ALERT',
        priority: 'HIGH',
        actionUrl: '/admin/integrations',
        idempotencyKey: `int_degraded_${entry.integrationCode}_${Math.floor(nowMs / 600000)}`
      } as any);
    } catch {
      // Never fail primary flow if notification dispatch throws
    }
  }

  // ============================================================
  // 7. WEBHOOK SECURITY, REPLAY PROTECTION & IDEMPOTENT INGESTION
  // ============================================================

  public computeWebhookHmacSignature(
    integrationCode: string,
    rawPayload: string,
    timestampSeconds?: number
  ): string {
    const secret = this.resolveWebhookSigningSecret(integrationCode);
    if (!secret) {
      throw new Error(`Webhook signing secret is not configured for '${integrationCode}'.`);
    }
    const signingInput =
      timestampSeconds !== undefined ? `${timestampSeconds}.${rawPayload}` : rawPayload;
    return crypto.createHmac('sha256', secret).update(signingInput, 'utf8').digest('hex');
  }

  /**
   * SECURITY: Never fall back to a hardcoded or predictable signing secret.
   * Secrets must be supplied explicitly via environment configuration; when
   * absent, callers fail closed (signature generation throws and verification
   * rejects the webhook).
   */
  private resolveWebhookSigningSecret(integrationCode: string): string {
    const code = String(integrationCode || '').trim().toUpperCase();
    const envVarByCode: Record<string, string> = {
      SUDO_AFRICA: 'SUDO_WEBHOOK_SECRET',
      MADOX_SANDBOX: 'MADOX_SANDBOX_WEBHOOK_SECRET'
    };
    const envVarName = envVarByCode[code];
    if (!envVarName) return '';
    return (process.env[envVarName] || '').trim();
  }

  public async verifyAndProcessWebhook(input: {
    integrationCode: string;
    rawBody: string;
    signatureHeader?: string;
    timestampHeader?: string | number;
    headers?: Record<string, string>;
    correlationId?: string;
  }): Promise<{
    processed: boolean;
    isDuplicate: boolean;
    webhookId?: string;
    eventId?: string;
    statusCode: number;
    errorCategory?: IntegrationErrorCategory;
    message: string;
  }> {
    const startMs = Date.now();
    const correlationId =
      input.correlationId || `whcorr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const entry = this.repo.getIntegration(input.integrationCode);

    if (!entry || !entry.supportsWebhooks) {
      return {
        processed: false,
        isDuplicate: false,
        statusCode: 404,
        errorCategory: 'CONFIGURATION_ERROR',
        message: `Integration '${input.integrationCode}' does not support inbound webhooks.`
      };
    }

    const now = new Date().toISOString();
    entry.healthMetrics.webhooksReceived += 1;

    // 1. Parse JSON body safely
    let parsedPayload: Record<string, any>;
    try {
      parsedPayload = JSON.parse(input.rawBody);
      if (!parsedPayload || typeof parsedPayload !== 'object' || Array.isArray(parsedPayload)) {
        throw new Error('Webhook body must be a JSON object');
      }
    } catch {
      entry.healthMetrics.webhooksFailed += 1;
      entry.healthMetrics.lastFailureAt = now;
      entry.healthMetrics.lastErrorCategory = 'MALFORMED_RESPONSE';
      entry.healthMetrics.lastSanitizedErrorMessage = 'Invalid JSON payload in inbound webhook';
      this.repo.saveIntegration(entry);

      this.recordWebhookCallLog(entry, {
        correlationId,
        statusCode: 400,
        succeeded: false,
        latencyMs: Date.now() - startMs,
        errorCategory: 'MALFORMED_RESPONSE',
        sanitizedErrorMessage: 'Malformed JSON payload in inbound webhook',
        payload: { rawLength: input.rawBody?.length || 0 }
      });

      return {
        processed: false,
        isDuplicate: false,
        statusCode: 400,
        errorCategory: 'MALFORMED_RESPONSE',
        message: 'Malformed JSON payload in inbound webhook.'
      };
    }

    // 2. Timestamp replay window verification
    const replayWindowSeconds =
      this.repo.resolveEffectiveConfig<number>('integrations.webhook_replay_window_seconds')
        ?.effectiveValue ||
      entry.webhookReplayWindowSeconds ||
      300;

    let parsedTimestampSec: number | undefined;
    const rawTs = input.timestampHeader ?? parsedPayload.timestamp ?? parsedPayload.createdAtTimestamp;
    if (rawTs !== undefined && rawTs !== null && rawTs !== '') {
      const numTs = Number(rawTs);
      if (!Number.isFinite(numTs)) {
        entry.healthMetrics.webhooksFailed += 1;
        this.repo.saveIntegration(entry);
        return {
          processed: false,
          isDuplicate: false,
          statusCode: 400,
          errorCategory: 'WEBHOOK_REPLAY_DETECTED',
          message: 'Invalid webhook timestamp header.'
        };
      }
      // Support both epoch seconds and epoch milliseconds
      parsedTimestampSec = numTs > 1e11 ? Math.floor(numTs / 1000) : Math.floor(numTs);
      const nowSec = Math.floor(Date.now() / 1000);
      const ageSec = Math.abs(nowSec - parsedTimestampSec);

      if (ageSec > replayWindowSeconds) {
        entry.healthMetrics.webhooksFailed += 1;
        entry.healthMetrics.lastFailureAt = now;
        entry.healthMetrics.lastErrorCategory = 'WEBHOOK_REPLAY_DETECTED';
        entry.healthMetrics.lastSanitizedErrorMessage = `Webhook timestamp outside ${replayWindowSeconds}s replay window (age: ${ageSec}s).`;
        this.repo.saveIntegration(entry);

        this.recordWebhookCallLog(entry, {
          correlationId,
          statusCode: 401,
          succeeded: false,
          latencyMs: Date.now() - startMs,
          errorCategory: 'WEBHOOK_REPLAY_DETECTED',
          sanitizedErrorMessage: `Webhook rejected: timestamp age ${ageSec}s exceeds ${replayWindowSeconds}s replay window.`,
          payload: parsedPayload
        });

        this.repo.recordStructuredAudit(
          'SystemIntegration.WebhookReplayBlocked',
          entry.integrationCode,
          {
            integrationCode: entry.integrationCode,
            ageSeconds: ageSec,
            replayWindowSeconds,
            correlationId
          },
          {
            category: 'SECURITY_MONITORING',
            action: 'WEBHOOK_REPLAY_BLOCKED',
            outcome: 'FAILURE',
            actorUserId: 'SYSTEM',
            targetEntityType: 'SYSTEM_INTEGRATION',
            targetEntityId: entry.integrationCode,
            isRestrictedSecurityEvent: true,
            summary: `Blocked stale/replayed webhook on ${entry.integrationCode} (age ${ageSec}s > ${replayWindowSeconds}s)`
          }
        );

        return {
          processed: false,
          isDuplicate: false,
          statusCode: 401,
          errorCategory: 'WEBHOOK_REPLAY_DETECTED',
          message: `Webhook timestamp outside ${replayWindowSeconds}s replay tolerance window.`
        };
      }
    }

    // 3. Constant-time HMAC signature verification (fail closed without configured secret)
    if (!this.resolveWebhookSigningSecret(entry.integrationCode)) {
      entry.healthMetrics.webhooksFailed += 1;
      entry.healthMetrics.lastFailureAt = now;
      entry.healthMetrics.lastErrorCategory = 'CONFIGURATION_ERROR';
      entry.healthMetrics.lastSanitizedErrorMessage = 'Webhook signing secret is not configured';
      this.repo.saveIntegration(entry);

      this.recordWebhookCallLog(entry, {
        correlationId,
        statusCode: 503,
        succeeded: false,
        latencyMs: Date.now() - startMs,
        errorCategory: 'CONFIGURATION_ERROR',
        sanitizedErrorMessage: 'Webhook signature verification is unavailable because no signing secret is configured.',
        payload: parsedPayload
      });

      return {
        processed: false,
        isDuplicate: false,
        statusCode: 503,
        errorCategory: 'CONFIGURATION_ERROR',
        message: `Webhook signing secret is not configured for '${entry.integrationCode}'.`
      };
    }

    const providedSig = (input.signatureHeader || '').trim().replace(/^sha256=/i, '');
    const expectedRawSig = this.computeWebhookHmacSignature(entry.integrationCode, input.rawBody);
    const expectedTsSig =
      parsedTimestampSec !== undefined
        ? this.computeWebhookHmacSignature(entry.integrationCode, input.rawBody, parsedTimestampSec)
        : expectedRawSig;

    const sigMatches = (candidate: string, expected: string): boolean => {
      if (!candidate || candidate.length !== expected.length) return false;
      try {
        return crypto.timingSafeEqual(Buffer.from(candidate, 'utf8'), Buffer.from(expected, 'utf8'));
      } catch {
        return false;
      }
    };

    if (!sigMatches(providedSig, expectedRawSig) && !sigMatches(providedSig, expectedTsSig)) {
      entry.healthMetrics.webhooksFailed += 1;
      entry.healthMetrics.lastFailureAt = now;
      entry.healthMetrics.lastErrorCategory = 'WEBHOOK_SIGNATURE_INVALID';
      entry.healthMetrics.lastSanitizedErrorMessage = 'Invalid webhook HMAC-SHA256 signature';
      this.repo.saveIntegration(entry);

      this.recordWebhookCallLog(entry, {
        correlationId,
        statusCode: 401,
        succeeded: false,
        latencyMs: Date.now() - startMs,
        errorCategory: 'WEBHOOK_SIGNATURE_INVALID',
        sanitizedErrorMessage: 'Webhook HMAC-SHA256 signature verification failed.',
        payload: parsedPayload
      });

      this.repo.recordStructuredAudit(
        'SystemIntegration.WebhookSignatureRejected',
        entry.integrationCode,
        {
          integrationCode: entry.integrationCode,
          correlationId
        },
        {
          category: 'SECURITY_MONITORING',
          action: 'WEBHOOK_SIGNATURE_REJECTED',
          outcome: 'FAILURE',
          actorUserId: 'SYSTEM',
          targetEntityType: 'SYSTEM_INTEGRATION',
          targetEntityId: entry.integrationCode,
          isRestrictedSecurityEvent: true,
          summary: `Rejected inbound webhook with invalid HMAC signature on ${entry.integrationCode}`
        }
      );

      return {
        processed: false,
        isDuplicate: false,
        statusCode: 401,
        errorCategory: 'WEBHOOK_SIGNATURE_INVALID',
        message: 'Invalid webhook signature.'
      };
    }

    // 4. Extract eventId and check duplicate delivery idempotency
    const eventId: string =
      parsedPayload.eventId ||
      parsedPayload.id ||
      parsedPayload.data?._id ||
      `evt_${crypto.createHash('sha256').update(input.rawBody).digest('hex').slice(0, 16)}`;

    const existingWebhook = (this.repo.getInboundWebhookByEventId as any)(
      entry.integrationCode,
      eventId
    );
    if (existingWebhook) {
      entry.healthMetrics.webhooksDuplicateIgnored += 1;
      this.repo.saveIntegration(entry);

      this.recordWebhookCallLog(entry, {
        correlationId,
        idempotencyKey: eventId,
        statusCode: 200,
        succeeded: true,
        latencyMs: Date.now() - startMs,
        payload: { eventId, duplicateIgnored: true }
      });

      return {
        processed: true,
        isDuplicate: true,
        webhookId: existingWebhook.webhookId,
        eventId,
        statusCode: 200,
        message: `Duplicate webhook event '${eventId}' safely ignored (idempotent).`
      };
    }

    // 5. Delegate to shared PaymentService if available & applicable, or record processed InboundWebhook
    if (this.paymentService && (entry.integrationCode === 'SUDO_AFRICA' || entry.integrationCode === 'MADOX_SANDBOX')) {
      try {
        const rawBodyNormalized = JSON.stringify({
          ...parsedPayload,
          eventId,
          id: parsedPayload.id || eventId,
          _id: parsedPayload._id || eventId
        });
        const validRawSig = this.computeWebhookHmacSignature(entry.integrationCode, rawBodyNormalized);
        const result = await this.paymentService.handleInboundWebhook(
          rawBodyNormalized,
          {
            'x-sudo-signature': validRawSig,
            'x-madox-signature': validRawSig
          },
          entry.integrationCode
        );
        if (result.duplicate) {
          entry.healthMetrics.webhooksDuplicateIgnored += 1;
        } else {
          entry.healthMetrics.webhooksProcessed += 1;
        }
        entry.healthMetrics.lastSuccessAt = now;
        this.repo.saveIntegration(entry);

        this.recordWebhookCallLog(entry, {
          correlationId,
          idempotencyKey: result.eventId || eventId,
          statusCode: 200,
          succeeded: true,
          latencyMs: Date.now() - startMs,
          payload: parsedPayload
        });

        return {
          processed: result.success,
          isDuplicate: result.duplicate,
          eventId: result.eventId || eventId,
          statusCode: 200,
          message: result.message || 'Webhook verified and processed via PaymentService.'
        };
      } catch (err: any) {
        const sanitizedErr = this.sanitizeErrorMessage(err?.message || String(err));
        entry.healthMetrics.webhooksFailed += 1;
        entry.healthMetrics.lastFailureAt = now;
        entry.healthMetrics.lastSanitizedErrorMessage = sanitizedErr;
        this.repo.saveIntegration(entry);

        return {
          processed: false,
          isDuplicate: false,
          eventId,
          statusCode: 500,
          errorCategory: 'PROVIDER_UNAVAILABLE',
          message: sanitizedErr
        };
      }
    }

    // Fallback direct persistence in InboundWebhook store
    const webhookId = `wh_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const { sanitized: safePayload } = this.sanitizeIntegrationPayload(parsedPayload, entry.integrationCode);
    this.repo.saveInboundWebhook({
      webhookId,
      provider: entry.integrationCode,
      eventType: parsedPayload.eventType || parsedPayload.type || 'WEBHOOK_EVENT',
      eventId,
      payload: safePayload,
      rawPayload: safePayload,
      signatureValid: true,
      signatureVerified: true,
      status: 'PROCESSED',
      processedStatus: 'PROCESSED',
      receivedAt: now,
      processedAt: now
    } as any);

    entry.healthMetrics.webhooksProcessed += 1;
    entry.healthMetrics.lastSuccessAt = now;
    this.repo.saveIntegration(entry);

    this.recordWebhookCallLog(entry, {
      correlationId,
      idempotencyKey: eventId,
      statusCode: 200,
      succeeded: true,
      latencyMs: Date.now() - startMs,
      payload: safePayload
    });

    return {
      processed: true,
      isDuplicate: false,
      webhookId,
      eventId,
      statusCode: 200,
      message: 'Webhook verified and processed.'
    };
  }

  private recordWebhookCallLog(
    entry: IntegrationRegistryEntry,
    info: {
      correlationId: string;
      idempotencyKey?: string;
      statusCode: number;
      succeeded: boolean;
      latencyMs: number;
      errorCategory?: IntegrationErrorCategory;
      sanitizedErrorMessage?: string;
      payload?: unknown;
    }
  ): void {
    const { sanitized, redactedFields } = this.sanitizeIntegrationPayload(
      info.payload || {},
      entry.integrationCode
    );
    this.repo.appendIntegrationCallLog({
      callId: `whcall_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
      integrationCode: entry.integrationCode,
      category: entry.category,
      direction: 'INBOUND_WEBHOOK',
      operationName: 'VERIFY_AND_PROCESS_WEBHOOK',
      httpMethod: 'POST',
      endpointPath: entry.webhookPath || `/api/v1/integrations/${entry.integrationCode.toLowerCase()}/webhook`,
      correlationId: info.correlationId,
      idempotencyKey: info.idempotencyKey,
      attemptNumber: 1,
      maxAttempts: 1,
      statusCode: info.statusCode,
      succeeded: info.succeeded,
      latencyMs: Math.max(1, info.latencyMs),
      errorCategory: info.errorCategory,
      sanitizedErrorMessage: info.sanitizedErrorMessage,
      redactedRequestSummary: sanitized,
      redactedFields,
      timestamp: new Date().toISOString()
    });
  }

  // ============================================================
  // 8. SAFE CONNECTIVITY DIAGNOSTIC TESTING
  // ============================================================

  public async testConnectivity(
    ctx: AuthorizationContext | any,
    integrationCode: string,
    customTransport?: OutboundTransportHandler
  ): Promise<IntegrationConnectivityTestResult> {
    const authCtx = this.enforceManageAccess(ctx);
    const entry = this.repo.getIntegration(integrationCode);
    if (!entry) {
      throw new Error(`NOT_FOUND: Integration '${integrationCode}' not found.`);
    }

    const startMs = Date.now();
    const correlationId = `diag_${integrationCode.toLowerCase()}_${Date.now()}`;
    const credInspection = this.inspectCredentials(authCtx, integrationCode);
    const urlCheck = this.validateOutboundEndpointUrl(entry.baseUrl, entry.allowedHosts);

    const checks = {
      configurationValid: Boolean(entry.baseUrl && entry.timeoutMs >= 500),
      credentialsPresent: credInspection.allRequiredConfigured,
      endpointAllowedBySsrfPolicy: urlCheck.valid,
      adapterReachable: false
    };

    let reachable = false;
    let diagMsg = '';

    if (!checks.configurationValid || !checks.endpointAllowedBySsrfPolicy) {
      diagMsg = urlCheck.reason || 'Invalid configuration parameters.';
    } else if (entry.environment === 'PRODUCTION' && !checks.credentialsPresent) {
      diagMsg = `Missing required production environment secrets for ${entry.displayName}.`;
    } else {
      // Execute a non-destructive read-only health probe
      const probeRes = await this.executeOutboundRequest(
        authCtx,
        {
          integrationCode: entry.integrationCode,
          operationName: 'SAFE_CONNECTIVITY_PING',
          method: 'GET',
          endpointPath: '/health',
          correlationId,
          isIdempotent: true,
          isFinancialOperation: false
        },
        customTransport
      );
      reachable = probeRes.succeeded;
      checks.adapterReachable = reachable;
      diagMsg = reachable
        ? `Adapter '${entry.adapterClassName}' responded healthy (${probeRes.latencyMs}ms) in ${entry.environment} mode.`
        : `Connectivity probe failed: ${probeRes.sanitizedErrorMessage || 'Unreachable'}`;
    }

    const now = new Date().toISOString();
    const updatedEntry = this.repo.getIntegration(integrationCode)!;
    updatedEntry.healthMetrics.lastHealthCheckAt = now;
    updatedEntry.healthMetrics.lastHealthCheckPassed = reachable;
    this.repo.saveIntegration(updatedEntry);

    const result: IntegrationConnectivityTestResult = {
      integrationCode: entry.integrationCode,
      passed: reachable,
      environment: entry.environment,
      operationalStatus: updatedEntry.operationalStatus,
      latencyMs: Math.max(1, Date.now() - startMs),
      correlationId,
      checkedAt: now,
      checks,
      diagnosticMessage: diagMsg
    };

    this.repo.recordStructuredAudit(
      'SystemIntegration.ConnectivityTested',
      entry.integrationCode,
      {
        integrationCode: entry.integrationCode,
        passed: result.passed,
        checks: result.checks,
        correlationId
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: 'CONNECTIVITY_TEST',
        outcome: result.passed ? 'SUCCESS' : 'FAILURE',
        actorUserId: authCtx.userId,
        actorPartyId: authCtx.partyId,
        actorRole: authCtx.roles[0],
        targetEntityType: 'SYSTEM_INTEGRATION',
        targetEntityId: entry.integrationCode,
        targetDestinationUrl: '/admin/integrations',
        summary: `Executed safe connectivity diagnostic on ${entry.displayName}: ${result.passed ? 'PASSED' : 'FAILED'}`
      }
    );

    return result;
  }

  // ============================================================
  // 9. HEALTH DASHBOARD, LOGS & CHANGE HISTORY
  // ============================================================

  public listCallLogs(
    ctx: AuthorizationContext,
    filters?: {
      integrationCode?: string;
      category?: string;
      direction?: 'OUTBOUND_API' | 'INBOUND_WEBHOOK';
      succeeded?: boolean;
      correlationId?: string;
      limit?: number;
    }
  ): IntegrationCallLog[] {
    this.enforceReadAccess(ctx);
    return this.repo.listIntegrationCallLogs(filters);
  }

  public listChangeHistory(
    ctx: AuthorizationContext,
    integrationCode?: string
  ): IntegrationChangeHistoryEntry[] {
    this.enforceReadAccess(ctx);
    return this.repo.listIntegrationChangeHistory(integrationCode);
  }

  public getIntegrationHealthDashboard(ctx: AuthorizationContext): IntegrationHealthDashboardSummary {
    this.enforceReadAccess(ctx);
    const integrations = this.listIntegrations(ctx);
    const recentCallLogs = this.repo.listIntegrationCallLogs({ limit: 40 });
    const recentChanges = this.repo.listIntegrationChangeHistory().slice(0, 25);

    const activeCount = integrations.filter(i => i.operationalStatus === 'ACTIVE').length;
    const sandboxCount = integrations.filter(i => i.operationalStatus === 'SANDBOX_ONLY').length;
    const awaitingCredentialsCount = integrations.filter(
      i => i.operationalStatus === 'AWAITING_CREDENTIALS'
    ).length;
    const degradedCount = integrations.filter(i => i.operationalStatus === 'DEGRADED').length;
    const disabledCount = integrations.filter(i => i.operationalStatus === 'DISABLED').length;

    const totalOutboundCalls = integrations.reduce((sum, i) => sum + i.healthMetrics.totalRequests, 0);
    const totalSuccessCalls = integrations.reduce((sum, i) => sum + i.healthMetrics.successfulRequests, 0);
    const overallSuccessRatePct =
      totalOutboundCalls > 0 ? Number(((totalSuccessCalls / totalOutboundCalls) * 100).toFixed(1)) : 100;

    const totalWebhooksProcessed = integrations.reduce(
      (sum, i) => sum + i.healthMetrics.webhooksProcessed,
      0
    );
    const totalWebhooksDuplicatesBlocked = integrations.reduce(
      (sum, i) => sum + i.healthMetrics.webhooksDuplicateIgnored,
      0
    );

    return {
      totalIntegrations: integrations.length,
      activeCount,
      sandboxCount,
      awaitingCredentialsCount,
      degradedCount,
      disabledCount,
      totalOutboundCalls,
      overallSuccessRatePct,
      totalWebhooksProcessed,
      totalWebhooksDuplicatesBlocked,
      integrations,
      recentCallLogs,
      recentChanges
    };
  }
}
