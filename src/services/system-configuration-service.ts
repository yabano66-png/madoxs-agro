/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 38 — System Configuration, Business Rules & Platform Settings Service
 *
 * Implements the 4-tier configuration hierarchy:
 *   PLATFORM_DEFAULT (1) -> ORGANIZATION (2) -> PROJECT (3) -> OPERATIONAL_CONTEXT (4)
 *
 * Unifies platform settings, operational thresholds, versioned fee/commission rules,
 * approval workflow rules, and controlled feature flags without duplicating stores
 * or exposing secrets/credentials.
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthorizationContext } from '../types/authorization.ts';
import type {
  ConfigurationScope,
  ConfigurationCategory,
  ConfigurationSettingDefinition,
  ConfigurationScopedValue,
  ConfigurationVersionRecord,
  EffectiveConfigurationResolution,
  ConfigurationPreviewResult,
  FeatureFlagCode,
  FeatureFlagRecord,
  UpsertConfigurationInput,
  ApprovalWorkflowRule,
  SecuritySignalRuleConfig,
  AuditRetentionPolicy
} from '../types/entities.ts';
import type { FeeRule, CommissionRule } from '../types/settlement-finance.ts';

const FORBIDDEN_SECRET_PATTERNS = [
  /password/i,
  /secret/i,
  /private[_\-]?key/i,
  /api[_\-]?key/i,
  /webhook[_\-]?secret/i,
  /signing[_\-]?key/i,
  /encryption[_\-]?key/i,
  /jwt[_\-]?secret/i,
  /database[_\-]?url/i,
  /connection[_\-]?string/i,
  /access[_\-]?token/i,
  /refresh[_\-]?token/i,
  /client[_\-]?secret/i
];

export interface BusinessRulesRegistryOverview {
  feeRules: FeeRule[];
  commissionRules: CommissionRule[];
  approvalRules: ApprovalWorkflowRule[];
  securityRules: SecuritySignalRuleConfig[];
  retentionPolicies: AuditRetentionPolicy[];
  hierarchicalBusinessSettings: EffectiveConfigurationResolution[];
}

export class SystemConfigurationService {
  private readonly repo: MatipRepository;
  private readonly auth: AuthorizationService;

  constructor(repo: MatipRepository, auth?: AuthorizationService) {
    this.repo = repo;
    this.auth = auth || new AuthorizationService(repo);
  }

  // ============================================================
  // 1. SECRET & CREDENTIAL EXCLUSION GUARDRAILS
  // ============================================================

  public isForbiddenSecretKey(key: string): boolean {
    return FORBIDDEN_SECRET_PATTERNS.some(rx => rx.test(key));
  }

  private assertNotSecretKeyOrPayload(key: string, value: unknown): void {
    if (this.isForbiddenSecretKey(key)) {
      throw new Error(
        `SECURITY_GUARDRAIL_VIOLATION: Setting key '${key}' matches a protected secret/credential pattern. Secrets, API keys, signing keys, and database credentials must never be managed via System Configuration.`
      );
    }
    if (typeof value === 'string' && /^(sk_live_|pk_live_|whsec_|postgres:\/\/|mongodb:\/\/)/i.test(value.trim())) {
      throw new Error(
        `SECURITY_GUARDRAIL_VIOLATION: Configuration value for '${key}' appears to contain a raw credential or connection string.`
      );
    }
  }

  // ============================================================
  // 2. RBAC & MULTI-TENANT SCOPE AUTHORIZATION
  // ============================================================

  public normalizeContext(ctx: AuthorizationContext | any): AuthorizationContext {
    if (!ctx) {
      throw new Error('UNAUTHORIZED: Authentication context is required.');
    }
    const userId = ctx.userId || ctx.user?.userId;
    const partyId = ctx.partyId || ctx.party?.partyId || ctx.user?.partyId;
    const roles = Array.isArray(ctx.roles) ? ctx.roles : ctx.party?.roles || [];
    const organizationId =
      ctx.organizationId || ctx.organization?.organizationId || ctx.user?.organizationId;
    const projectId = ctx.projectId || ctx.project?.projectId;

    if (!userId || !Array.isArray(roles) || roles.length === 0) {
      throw new Error('UNAUTHORIZED: Valid authenticated user and role context required.');
    }

    return {
      userId,
      partyId: partyId || userId,
      roles,
      organizationId,
      projectId
    };
  }

  private enforceReadAccess(
    rawContext: AuthorizationContext | any,
    targetScope?: ConfigurationScope,
    targetOrganizationId?: string
  ): AuthorizationContext {
    const authContext = this.normalizeContext(rawContext);
    const decision = this.auth.can(authContext, 'read', 'settings', {
      targetOrganizationId: targetOrganizationId || authContext.organizationId
    });
    if (!decision.allowed) {
      this.repo.recordStructuredAudit(
        'AUTH_DENIED',
        'settings',
        {
          action: 'read',
          resource: 'settings',
          targetScope,
          targetOrganizationId,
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

    const isGlobalReader =
      authContext.roles.includes('MADOX_ADMIN') || authContext.roles.includes('FINANCIER');

    if (
      !isGlobalReader &&
      targetOrganizationId &&
      authContext.organizationId &&
      targetOrganizationId !== authContext.organizationId
    ) {
      this.repo.recordStructuredAudit(
        'AUTH_DENIED',
        `settings:${targetOrganizationId}`,
        {
          action: 'read',
          resource: 'settings',
          targetOrganizationId,
          actorOrganizationId: authContext.organizationId,
          reason: 'Cross-organization configuration access denied'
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
      throw new Error(
        `FORBIDDEN: Organization-scoped role cannot inspect configuration overrides belonging to another organization (${targetOrganizationId}).`
      );
    }

    return authContext;
  }

  private enforceWriteAccess(
    rawContext: AuthorizationContext | any,
    def: ConfigurationSettingDefinition,
    scope: ConfigurationScope,
    organizationId?: string,
    projectId?: string
  ): AuthorizationContext {
    const authContext = this.normalizeContext(rawContext);
    const isSuperAdmin = authContext.roles.includes('MADOX_ADMIN');
    const isFinancier = authContext.roles.includes('FINANCIER');

    // Platform defaults and SECURITY settings require MADOX_ADMIN (or FINANCIER for BUSINESS_RULES)
    if (scope === 'PLATFORM_DEFAULT') {
      if (isSuperAdmin) return authContext;
      if (isFinancier && def.category === 'BUSINESS_RULES' && !def.isProtectedPlatformRule) {
        return authContext;
      }
      this.repo.recordStructuredAudit(
        'AUTH_DENIED',
        def.key,
        {
          action: 'update',
          resource: 'settings',
          key: def.key,
          scope,
          reason: 'Only MADOX_ADMIN can modify PLATFORM_DEFAULT configuration settings'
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
      throw new Error(
        `FORBIDDEN: Only MADOX_ADMIN can modify PLATFORM_DEFAULT configuration settings (${def.key}).`
      );
    }

    if (def.category === 'SECURITY') {
      if (!isSuperAdmin) {
        throw new Error(`FORBIDDEN: Security configuration settings can only be modified by MADOX_ADMIN.`);
      }
      return authContext;
    }

    if (isSuperAdmin) return authContext;
    if (isFinancier && def.category === 'BUSINESS_RULES') return authContext;

    // Organization / Project scoped roles (PROGRAMME_MANAGER, COOPERATIVE, NGO_MANAGER)
    const targetOrgId =
      organizationId ||
      (projectId ? this.repo.getProject(projectId)?.organizationId : undefined) ||
      authContext.organizationId;

    const decision = this.auth.can(authContext, 'update', 'settings', {
      targetOrganizationId: targetOrgId,
      targetProjectId: projectId
    });

    if (!decision.allowed) {
      this.repo.recordStructuredAudit(
        'AUTH_DENIED',
        def.key,
        {
          action: 'update',
          resource: 'settings',
          key: def.key,
          scope,
          targetOrgId,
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

    if (!authContext.organizationId || (targetOrgId && targetOrgId !== authContext.organizationId)) {
      this.repo.recordStructuredAudit(
        'AUTH_DENIED',
        def.key,
        {
          action: 'update',
          resource: 'settings',
          key: def.key,
          scope,
          targetOrgId,
          actorOrganizationId: authContext.organizationId,
          reason: 'Cross-tenant configuration modification attempt denied'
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
      throw new Error(
        `FORBIDDEN: Cannot modify configuration overrides outside your assigned organization (${authContext.organizationId}).`
      );
    }

    return authContext;
  }

  // ============================================================
  // 3. SERVER-SIDE CONFIGURATION VALIDATION
  // ============================================================

  public validateConfigurationInput(
    input: UpsertConfigurationInput
  ): { valid: boolean; errors: string[]; definition?: ConfigurationSettingDefinition } {
    const errors: string[] = [];

    if (!input.key || typeof input.key !== 'string') {
      errors.push('Configuration key is required.');
      return { valid: false, errors };
    }

    try {
      this.assertNotSecretKeyOrPayload(input.key, input.value);
    } catch (err: any) {
      errors.push(err.message);
      return { valid: false, errors };
    }

    const def = this.repo.getConfigDefinition(input.key);
    if (!def) {
      errors.push(`Unknown configuration setting key '${input.key}'.`);
      return { valid: false, errors };
    }

    if (!input.changeReason || input.changeReason.trim().length < 5) {
      errors.push('A meaningful changeReason (at least 5 characters) is required for audit traceability.');
    }

    // Protected Platform Rule check
    if (def.isProtectedPlatformRule && input.scope !== 'PLATFORM_DEFAULT') {
      errors.push(
        `PROTECTED_PLATFORM_RULE: Setting '${def.key}' is a protected platform-wide rule and cannot be overridden at ${input.scope} scope.`
      );
    }

    // Allowed Scope check
    if (!def.allowedScopes.includes(input.scope)) {
      errors.push(
        `SCOPE_NOT_ALLOWED: Setting '${def.key}' only permits scopes [${def.allowedScopes.join(', ')}]; received '${input.scope}'.`
      );
    }

    // Scope target identifier validation
    if (input.scope === 'ORGANIZATION' && !input.organizationId) {
      errors.push(`organizationId is required when scope is 'ORGANIZATION'.`);
    }
    if (input.scope === 'PROJECT' && !input.projectId) {
      errors.push(`projectId is required when scope is 'PROJECT'.`);
    }
    if (input.scope === 'OPERATIONAL_CONTEXT' && !input.operationalContextId) {
      errors.push(`operationalContextId is required when scope is 'OPERATIONAL_CONTEXT'.`);
    }

    // Value Type & Range Validation
    const val = input.value;
    switch (def.valueType) {
      case 'NUMBER': {
        if (typeof val !== 'number' || !Number.isFinite(val)) {
          errors.push(`Value for '${def.key}' must be a finite number.`);
        } else {
          if (def.validation.min !== undefined && val < def.validation.min) {
            errors.push(
              `Value ${val} for '${def.key}' is below minimum allowed threshold (${def.validation.min}${def.validation.unit ? ' ' + def.validation.unit : ''}).`
            );
          }
          if (def.validation.max !== undefined && val > def.validation.max) {
            errors.push(
              `Value ${val} for '${def.key}' exceeds maximum allowed ceiling (${def.validation.max}${def.validation.unit ? ' ' + def.validation.unit : ''}).`
            );
          }
        }
        break;
      }
      case 'BOOLEAN': {
        if (typeof val !== 'boolean') {
          errors.push(`Value for '${def.key}' must be a boolean (true or false).`);
        }
        break;
      }
      case 'ENUM': {
        if (typeof val !== 'string' || !def.validation.allowedValues?.includes(val)) {
          errors.push(
            `Value '${String(val)}' for '${def.key}' must be one of [${(def.validation.allowedValues || []).join(', ')}].`
          );
        }
        break;
      }
      case 'STRING': {
        if (typeof val !== 'string' || val.trim().length === 0) {
          errors.push(`Value for '${def.key}' must be a non-empty string.`);
        } else {
          if (def.validation.maxLength && val.length > def.validation.maxLength) {
            errors.push(`Value for '${def.key}' exceeds maxLength (${def.validation.maxLength}).`);
          }
          if (def.validation.regexPattern && !new RegExp(def.validation.regexPattern).test(val)) {
            errors.push(`Value for '${def.key}' does not match required pattern ${def.validation.regexPattern}.`);
          }
        }
        break;
      }
      case 'STRING_ARRAY': {
        if (!Array.isArray(val) || !val.every(item => typeof item === 'string')) {
          errors.push(`Value for '${def.key}' must be an array of strings.`);
        }
        break;
      }
    }

    if (input.effectiveFrom && input.effectiveTo && input.effectiveFrom > input.effectiveTo) {
      errors.push(`effectiveFrom (${input.effectiveFrom}) cannot be later than effectiveTo (${input.effectiveTo}).`);
    }

    return {
      valid: errors.length === 0,
      errors,
      definition: def
    };
  }

  // ============================================================
  // 4. EFFECTIVE CONFIGURATION RESOLUTION & PREVIEW
  // ============================================================

  public listSettingDefinitions(
    authContext: AuthorizationContext,
    category?: ConfigurationCategory
  ): ConfigurationSettingDefinition[] {
    this.enforceReadAccess(authContext);
    return this.repo
      .getAllConfigDefinitions()
      .filter(d => !category || d.category === category);
  }

  public resolveEffectiveConfiguration<T = unknown>(
    authContext: AuthorizationContext,
    key: string,
    context?: {
      organizationId?: string;
      projectId?: string;
      operationalContextId?: string;
      asOfDate?: string;
    }
  ): EffectiveConfigurationResolution<T> {
    this.assertNotSecretKeyOrPayload(key, undefined);
    this.enforceReadAccess(authContext, undefined, context?.organizationId);

    const resolved = this.repo.resolveEffectiveConfig<T>(key, context);
    if (!resolved) {
      throw new Error(`Configuration setting '${key}' not found.`);
    }
    return resolved;
  }

  public listEffectiveConfigurations(
    rawContext: AuthorizationContext | any,
    filters?: {
      category?: ConfigurationCategory;
      organizationId?: string;
      projectId?: string;
      operationalContextId?: string;
      asOfDate?: string;
      onlyOverridden?: boolean;
    }
  ): EffectiveConfigurationResolution[] {
    const authContext = this.normalizeContext(rawContext);
    const effectiveOrgId =
      filters?.organizationId ||
      (!authContext.roles.includes('MADOX_ADMIN') && !authContext.roles.includes('FINANCIER')
        ? authContext.organizationId
        : undefined);

    this.enforceReadAccess(authContext, undefined, effectiveOrgId);

    const defs = this.repo
      .getAllConfigDefinitions()
      .filter(d => !filters?.category || d.category === filters.category);

    const results = defs
      .map(d =>
        this.repo.resolveEffectiveConfig(d.key, {
          organizationId: effectiveOrgId,
          projectId: filters?.projectId,
          operationalContextId: filters?.operationalContextId,
          asOfDate: filters?.asOfDate
        })!
      )
      .filter(Boolean);

    if (filters?.onlyOverridden) {
      return results.filter(r => r.isOverridden);
    }
    return results;
  }

  public previewConfigurationChange(
    rawContext: AuthorizationContext | any,
    input: UpsertConfigurationInput
  ): ConfigurationPreviewResult {
    const authContext = this.enforceReadAccess(rawContext, input.scope, input.organizationId);
    const validation = this.validateConfigurationInput(input);
    const def = validation.definition || this.repo.getConfigDefinition(input.key);

    if (!def) {
      return {
        key: input.key,
        targetScope: input.scope,
        organizationId: input.organizationId,
        projectId: input.projectId,
        operationalContextId: input.operationalContextId,
        currentEffectiveValue: undefined,
        currentSourceScope: 'PLATFORM_DEFAULT',
        proposedEffectiveValue: input.value,
        proposedSourceScope: input.scope,
        willChangeEffectiveOutcome: false,
        isConsequential: false,
        requiresApproval: false,
        impactSummary: `Unknown configuration key '${input.key}'.`,
        affectedConsumerServices: [],
        validationPassed: false,
        validationErrors: validation.errors
      };
    }

    const currentResolution = this.repo.resolveEffectiveConfig(input.key, {
      organizationId: input.organizationId,
      projectId: input.projectId,
      operationalContextId: input.operationalContextId
    })!;

    const scopeRank: Record<ConfigurationScope, number> = {
      PLATFORM_DEFAULT: 1,
      ORGANIZATION: 2,
      PROJECT: 3,
      OPERATIONAL_CONTEXT: 4
    };

    // Determine whether the proposed change at input.scope will win over currentSourceScope
    const currentRank = scopeRank[currentResolution.effectiveSourceScope];
    const proposedRank = scopeRank[input.scope];
    const proposedWins = validation.valid && proposedRank >= currentRank;

    const proposedEffectiveValue = proposedWins
      ? input.value
      : currentResolution.effectiveValue;
    const proposedSourceScope = proposedWins
      ? input.scope
      : currentResolution.effectiveSourceScope;

    const willChangeEffectiveOutcome =
      JSON.stringify(proposedEffectiveValue) !== JSON.stringify(currentResolution.effectiveValue);

    return {
      key: def.key,
      targetScope: input.scope,
      organizationId: input.organizationId,
      projectId: input.projectId,
      operationalContextId: input.operationalContextId,
      currentEffectiveValue: currentResolution.effectiveValue,
      currentSourceScope: currentResolution.effectiveSourceScope,
      proposedEffectiveValue,
      proposedSourceScope,
      willChangeEffectiveOutcome,
      isConsequential: def.isConsequential,
      requiresApproval: Boolean(def.requiresApprovalOnChange),
      impactSummary: proposedWins
        ? `${def.impactExplanation} Effective value for this context will change from ${JSON.stringify(currentResolution.effectiveValue)} (${currentResolution.effectiveSourceScope}) to ${JSON.stringify(input.value)} (${input.scope}).`
        : `Note: A higher-priority override at ${currentResolution.effectiveSourceScope} (${JSON.stringify(currentResolution.effectiveValue)}) currently takes precedence over ${input.scope}.`,
      affectedConsumerServices: [...def.consumerServices],
      validationPassed: validation.valid,
      validationErrors: validation.errors
    };
  }

  // ============================================================
  // 5. VERSIONED UPSERT, BATCH UPDATE & SAFE ROLLBACK
  // ============================================================

  private buildConfigId(
    key: string,
    scope: ConfigurationScope,
    organizationId?: string,
    projectId?: string,
    operationalContextId?: string
  ): string {
    const cleanKey = key.replace(/\./g, '_');
    if (scope === 'PLATFORM_DEFAULT') return `cfg_plat_${cleanKey}`;
    if (scope === 'ORGANIZATION') return `cfg_org_${organizationId}_${cleanKey}`;
    if (scope === 'PROJECT') return `cfg_proj_${projectId}_${cleanKey}`;
    return `cfg_ctx_${operationalContextId}_${cleanKey}`;
  }

  public upsertConfigurationValue(
    rawContext: AuthorizationContext | any,
    input: UpsertConfigurationInput
  ): {
    scopedValue: ConfigurationScopedValue;
    versionRecord: ConfigurationVersionRecord;
    effectiveResolution: EffectiveConfigurationResolution;
  } {
    const authContext = this.normalizeContext(rawContext);
    const validation = this.validateConfigurationInput(input);
    if (!validation.valid || !validation.definition) {
      throw new Error(`VALIDATION_FAILED: ${validation.errors.join(' | ')}`);
    }

    const def = validation.definition;
    const effectiveOrgId =
      input.organizationId ||
      (input.projectId ? this.repo.getProject(input.projectId)?.organizationId : undefined) ||
      (input.scope !== 'PLATFORM_DEFAULT' ? authContext.organizationId : undefined);

    this.enforceWriteAccess(authContext, def, input.scope, effectiveOrgId, input.projectId);

    const configId = this.buildConfigId(
      input.key,
      input.scope,
      effectiveOrgId,
      input.projectId,
      input.operationalContextId
    );

    const existing = this.repo.getConfigScopedValueById(configId);
    if (
      input.expectedVersion !== undefined &&
      existing &&
      existing.version !== input.expectedVersion
    ) {
      throw new Error(
        `CONCURRENCY_CONFLICT: Configuration '${input.key}' (${input.scope}) is at version v${existing.version}, but expectedVersion v${input.expectedVersion} was supplied. Refresh before saving.`
      );
    }

    // SECURITY: Enforce requiresApprovalOnChange with independent dual control.
    this.assertConfigurationChangeApproved(authContext, def, input, configId, existing);

    const now = new Date().toISOString();
    const effectiveFrom = input.effectiveFrom || now;
    const nextVersion = existing ? existing.version + 1 : 1;

    // If existing had an open effectiveTo and the new update starts at effectiveFrom, preserve history
    const updatedScoped: ConfigurationScopedValue = {
      configId,
      key: def.key,
      category: def.category,
      scope: input.scope,
      organizationId: input.scope === 'ORGANIZATION' || input.scope === 'PROJECT' ? effectiveOrgId : undefined,
      projectId: input.scope === 'PROJECT' ? input.projectId : undefined,
      operationalContextId: input.scope === 'OPERATIONAL_CONTEXT' ? input.operationalContextId : undefined,
      value: structuredClone(input.value),
      version: nextVersion,
      effectiveFrom,
      effectiveTo: input.effectiveTo,
      isActive: true,
      approvalStatus: 'APPLIED',
      changeReason: input.changeReason.trim(),
      updatedByUserId: authContext.userId,
      updatedAt: now,
      createdAt: existing ? existing.createdAt : now
    };

    this.repo.saveConfigScopedValue(updatedScoped, {
      actorUserId: authContext.userId,
      actorPartyId: authContext.partyId,
      actorRole: authContext.roles[0],
      organizationId: effectiveOrgId,
      projectId: input.projectId
    });

    const versionRecord: ConfigurationVersionRecord = {
      versionId: `cfgver_${configId}_v${nextVersion}`,
      configId,
      key: def.key,
      category: def.category,
      scope: input.scope,
      organizationId: updatedScoped.organizationId,
      projectId: updatedScoped.projectId,
      operationalContextId: updatedScoped.operationalContextId,
      versionNumber: nextVersion,
      previousValue: existing ? structuredClone(existing.value) : undefined,
      newValue: structuredClone(input.value),
      effectiveFrom,
      effectiveTo: input.effectiveTo,
      changeReason: input.changeReason.trim(),
      changedByUserId: authContext.userId,
      changedAt: now,
      approvalStatus: 'APPLIED'
    };

    this.repo.appendConfigVersionRecord(versionRecord);

    const effectiveResolution = this.repo.resolveEffectiveConfig(def.key, {
      organizationId: effectiveOrgId,
      projectId: input.projectId,
      operationalContextId: input.operationalContextId
    })!;

    return {
      scopedValue: updatedScoped,
      versionRecord,
      effectiveResolution
    };
  }

  /**
   * Atomic / All-or-Nothing Batch Configuration Update:
   * Pre-validates every item (schema, value bounds, scope rules, RBAC, and optimistic concurrency)
   * before committing any mutation.
   */
  public batchUpdateConfiguration(
    rawContext: AuthorizationContext | any,
    inputs: UpsertConfigurationInput[]
  ): Array<{
    scopedValue: ConfigurationScopedValue;
    versionRecord: ConfigurationVersionRecord;
    effectiveResolution: EffectiveConfigurationResolution;
  }> {
    const authContext = this.normalizeContext(rawContext);
    if (!Array.isArray(inputs) || inputs.length === 0) {
      throw new Error('Batch update requires at least one configuration item.');
    }

    // Phase 1: Pre-validate all items without mutating repository state
    for (let i = 0; i < inputs.length; i++) {
      const item = inputs[i];
      const validation = this.validateConfigurationInput(item);
      if (!validation.valid || !validation.definition) {
        throw new Error(`BATCH_VALIDATION_FAILED at index ${i} (${item.key}): ${validation.errors.join(' | ')}`);
      }
      const def = validation.definition;
      const effectiveOrgId =
        item.organizationId ||
        (item.projectId ? this.repo.getProject(item.projectId)?.organizationId : undefined) ||
        (item.scope !== 'PLATFORM_DEFAULT' ? authContext.organizationId : undefined);

      this.enforceWriteAccess(authContext, def, item.scope, effectiveOrgId, item.projectId);

      const configId = this.buildConfigId(
        item.key,
        item.scope,
        effectiveOrgId,
        item.projectId,
        item.operationalContextId
      );
      const existing = this.repo.getConfigScopedValueById(configId);
      if (
        item.expectedVersion !== undefined &&
        existing &&
        existing.version !== item.expectedVersion
      ) {
        throw new Error(
          `CONCURRENCY_CONFLICT at index ${i} (${item.key}): current version is v${existing.version}, expected v${item.expectedVersion}.`
        );
      }
      this.assertConfigurationChangeApproved(authContext, def, item, configId, existing);
    }

    // Phase 2: All items passed validation & authorization -> apply updates
    return inputs.map(item => this.upsertConfigurationValue(authContext, item));
  }

  /**
   * A value change to a setting with requiresApprovalOnChange=true is never applied
   * without an APPROVED ApprovalRequest bound to this exact scoped configuration
   * value, approved by someone other than the requester and applied by the requester.
   */
  private assertConfigurationChangeApproved(
    authContext: AuthorizationContext,
    def: ConfigurationSettingDefinition,
    input: UpsertConfigurationInput,
    configId: string,
    existing: ConfigurationScopedValue | undefined
  ): void {
    if (!def.requiresApprovalOnChange) return;
    const unchanged = !!existing && JSON.stringify(existing.value) === JSON.stringify(input.value);
    if (unchanged) return;

    const approvalRequestId = input.approvalRequestId?.trim();
    if (!approvalRequestId) {
      throw new Error(
        `APPROVAL_REQUIRED: Configuration '${def.key}' (${input.scope}) requires independent approval before it can be applied. Submit an ApprovalRequest with linkedEntityTable 'ConfigScopedValue' and linkedEntityId '${configId}', then retry with approvalRequestId.`
      );
    }
    const approvalRequest = this.repo.getApprovalRequest(approvalRequestId);
    if (!approvalRequest) {
      throw new Error(`APPROVAL_REQUIRED: Approval request '${approvalRequestId}' was not found.`);
    }
    if (
      approvalRequest.linkedEntityTable !== 'ConfigScopedValue' ||
      approvalRequest.linkedEntityId !== configId
    ) {
      throw new Error(
        `APPROVAL_REQUIRED: Approval request '${approvalRequestId}' is not bound to configuration '${def.key}' (${input.scope}).`
      );
    }
    if (approvalRequest.status !== 'APPROVED' || !approvalRequest.decidedByPartyId) {
      throw new Error(
        `APPROVAL_REQUIRED: Approval request '${approvalRequestId}' must be APPROVED before the configuration change can be applied.`
      );
    }
    if (approvalRequest.requestingPartyId === approvalRequest.decidedByPartyId) {
      throw new Error('APPROVAL_REQUIRED: Self-approval detected on configuration change request; independent approval is required.');
    }
    if (approvalRequest.decidedByPartyId === authContext.partyId) {
      throw new Error('APPROVAL_REQUIRED: The approver of a configuration change cannot also apply it.');
    }
    if (approvalRequest.requestingPartyId !== authContext.partyId) {
      throw new Error('APPROVAL_REQUIRED: Only the requester of the configuration change may apply it.');
    }
  }

  public getVersionHistory(
    rawContext: AuthorizationContext | any,
    filters?: {
      key?: string;
      scope?: ConfigurationScope;
      organizationId?: string;
      projectId?: string;
    }
  ): ConfigurationVersionRecord[] {
    const authContext = this.enforceReadAccess(rawContext, filters?.scope, filters?.organizationId);
    const all = this.repo.getConfigVersionHistory(filters);

    if (authContext.roles.includes('MADOX_ADMIN') || authContext.roles.includes('FINANCIER')) {
      return all;
    }

    // Scoped users see PLATFORM_DEFAULT history plus their own organization's override history
    return all.filter(
      v => v.scope === 'PLATFORM_DEFAULT' || v.organizationId === authContext.organizationId
    );
  }

  /**
   * Safe Forward-Versioned Configuration Rollback:
   * Restores the value from a previous version record by creating a new version (vN+1)
   * after checking RBAC and validating the restored value against current rules.
   */
  public rollbackConfigurationVersion(
    rawContext: AuthorizationContext | any,
    params: {
      versionId: string;
      changeReason: string;
      approvalRequestId?: string;
    }
  ): {
    scopedValue: ConfigurationScopedValue;
    versionRecord: ConfigurationVersionRecord;
    effectiveResolution: EffectiveConfigurationResolution;
  } {
    const authContext = this.normalizeContext(rawContext);
    const history = this.repo.getConfigVersionHistory();
    const targetVersion = history.find(v => v.versionId === params.versionId);
    if (!targetVersion) {
      throw new Error(`Configuration version '${params.versionId}' not found.`);
    }

    const rollbackReason = params.changeReason?.trim()
      ? `Rollback to v${targetVersion.versionNumber}: ${params.changeReason.trim()}`
      : `Rollback to v${targetVersion.versionNumber} (${targetVersion.versionId})`;

    const result = this.upsertConfigurationValue(authContext, {
      key: targetVersion.key,
      scope: targetVersion.scope,
      organizationId: targetVersion.organizationId,
      projectId: targetVersion.projectId,
      operationalContextId: targetVersion.operationalContextId,
      value: structuredClone(targetVersion.newValue),
      changeReason: rollbackReason,
      approvalRequestId: params.approvalRequestId
    });

    // Annotate the newly created version record with rollback metadata
    const annotatedRecord: ConfigurationVersionRecord = {
      ...result.versionRecord,
      isRollback: true,
      rolledBackFromVersion: targetVersion.versionNumber
    };
    this.repo.appendConfigVersionRecord(annotatedRecord);

    this.repo.recordStructuredAudit(
      'ConfigurationRollback',
      result.scopedValue.configId,
      {
        key: targetVersion.key,
        scope: targetVersion.scope,
        restoredFromVersion: targetVersion.versionNumber,
        newVersion: result.scopedValue.version,
        restoredValue: targetVersion.newValue,
        changeReason: rollbackReason
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: 'UPDATE',
        actorUserId: authContext.userId,
        actorPartyId: authContext.partyId,
        actorRole: authContext.roles[0],
        organizationId: targetVersion.organizationId,
        projectId: targetVersion.projectId,
        summary: `Rolled back configuration '${targetVersion.key}' (${targetVersion.scope}) to v${targetVersion.versionNumber} as new v${result.scopedValue.version}`
      }
    );

    return {
      ...result,
      versionRecord: annotatedRecord
    };
  }

  // ============================================================
  // 6. AUTHORITATIVE BUSINESS RULES MANAGEMENT (PHASE 4 & 5)
  // ============================================================

  public getBusinessRulesRegistry(
    rawContext: AuthorizationContext | any,
    organizationId?: string
  ): BusinessRulesRegistryOverview {
    const authContext = this.enforceReadAccess(rawContext, undefined, organizationId);

    const isGlobal =
      authContext.roles.includes('MADOX_ADMIN') || authContext.roles.includes('FINANCIER');
    const orgFilter = organizationId || (!isGlobal ? authContext.organizationId : undefined);

    const feeRules = this.repo
      .getAllFeeRules()
      .filter(r => isGlobal || !r.organizationId || r.organizationId === orgFilter)
      .sort((a, b) => b.version - a.version);

    const commissionRules = this.repo
      .getAllCommissionRules()
      .filter(r => isGlobal || !r.organizationId || r.organizationId === orgFilter)
      .sort((a, b) => b.version - a.version);

    const approvalRules = this.repo
      .getAllApprovalRules()
      .filter(r => isGlobal || !r.organizationId || r.organizationId === orgFilter);

    const securityRules = isGlobal ? this.repo.getAllSecurityRules() : [];
    const retentionPolicies = isGlobal ? this.repo.getAllAuditRetentionPolicies() : [];

    const hierarchicalBusinessSettings = this.listEffectiveConfigurations(authContext, {
      category: 'BUSINESS_RULES',
      organizationId: orgFilter
    });

    return {
      feeRules,
      commissionRules,
      approvalRules,
      securityRules,
      retentionPolicies,
      hierarchicalBusinessSettings
    };
  }

  /**
   * Creates a new versioned FeeRule or updates an existing FeeRule by closing the old version's
   * effectiveTo window and creating version N+1 so historical settlements preserve their exact rate.
   */
  public upsertVersionedFeeRule(
    rawContext: AuthorizationContext | any,
    input: {
      previousRuleId?: string;
      ruleCode?: string;
      name: string;
      description?: string;
      transactionType?: FeeRule['transactionType'];
      feeType?: FeeRule['feeType'] | string;
      calculationMethod?: string;
      rateValue?: number;
      percentageRate?: number;
      fixedAmount?: number;
      currency?: string;
      minFee?: number;
      maxFee?: number;
      scope: FeeRule['scope'];
      organizationId?: string;
      projectId?: string;
      operationalContextId?: string;
      commodityCode?: string;
      effectiveFrom?: string;
      effectiveTo?: string;
      changeReason: string;
    }
  ): FeeRule {
    const authContext = this.normalizeContext(rawContext);
    const decision = this.auth.can(authContext, 'update', 'business_rules', {
      targetOrganizationId: input.organizationId || authContext.organizationId
    });
    if (!decision.allowed) {
      throw new Error(`FORBIDDEN: ${decision.reason}`);
    }

    if (!input.changeReason || input.changeReason.trim().length < 5) {
      throw new Error('VALIDATION_FAILED: changeReason is required when creating or updating a FeeRule.');
    }

    const resolvedPctRate = input.percentageRate ?? input.rateValue ?? 0;
    const resolvedFixedAmount = input.fixedAmount ?? 0;
    if (typeof resolvedPctRate !== 'number' || resolvedPctRate < 0 || resolvedPctRate > 10000000) {
      throw new Error('VALIDATION_FAILED: rateValue / percentageRate must be a non-negative number.');
    }

    const now = new Date().toISOString();
    const effectiveFrom = input.effectiveFrom || now;
    let nextVersion = 1;
    let resolvedRuleCode =
      input.ruleCode ||
      `FR-${input.scope.substring(0, 3)}-${input.name
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .substring(0, 16)}`;

    if (input.previousRuleId) {
      const prev = this.repo.getFeeRule(input.previousRuleId);
      if (prev) {
        nextVersion = prev.version + 1;
        resolvedRuleCode = prev.ruleCode || resolvedRuleCode;
        // Close previous version's effectiveTo window 1ms before the new version's effectiveFrom
        // so historical transactions evaluated at earlier timestamps still match prev!
        const closedEffectiveTo =
          prev.effectiveFrom < effectiveFrom
            ? new Date(new Date(effectiveFrom).getTime() - 1).toISOString()
            : effectiveFrom;
        this.repo.saveFeeRule({
          ...prev,
          effectiveTo: closedEffectiveTo,
          updatedAt: now
        });
      }
    }

    const normalizedFeeType: FeeRule['feeType'] =
      input.feeType === 'FIXED' || input.feeType === 'COMBINED' || input.feeType === 'PERCENTAGE'
        ? input.feeType
        : input.calculationMethod === 'FLAT'
          ? 'FIXED'
          : 'PERCENTAGE';

    const newRule: FeeRule & Record<string, any> = {
      ruleId: `fee_rule_${Date.now()}_v${nextVersion}`,
      ruleCode: resolvedRuleCode,
      name: input.name.trim(),
      description: input.description || input.changeReason.trim(),
      scope: input.scope,
      organizationId: input.organizationId,
      projectId: input.projectId,
      operationalContextId: input.operationalContextId,
      transactionType: input.transactionType || 'MARKETPLACE_ORDER',
      feeType: normalizedFeeType,
      percentageRate: resolvedPctRate,
      fixedAmount: resolvedFixedAmount,
      rateValue: resolvedPctRate,
      calculationMethod: input.calculationMethod || normalizedFeeType,
      commodityCode: input.commodityCode,
      minFee: input.minFee,
      maxFee: input.maxFee,
      currency: input.currency || 'NGN',
      isActive: true,
      effectiveFrom,
      effectiveTo: input.effectiveTo,
      version: nextVersion,
      createdBy: authContext.userId,
      createdAt: now,
      updatedAt: now
    };

    this.repo.saveFeeRule(newRule);
    this.repo.recordStructuredAudit(
      'BusinessRule.FeeRule',
      newRule.ruleId,
      {
        ruleId: newRule.ruleId,
        ruleCode: newRule.ruleCode,
        previousRuleId: input.previousRuleId,
        name: newRule.name,
        transactionType: newRule.transactionType,
        feeType: newRule.feeType,
        percentageRate: newRule.percentageRate,
        fixedAmount: newRule.fixedAmount,
        scope: newRule.scope,
        version: newRule.version,
        effectiveFrom: newRule.effectiveFrom,
        changeReason: input.changeReason
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: input.previousRuleId ? 'UPDATE' : 'CREATE',
        actorUserId: authContext.userId,
        actorPartyId: authContext.partyId,
        actorRole: authContext.roles[0],
        organizationId: input.organizationId,
        projectId: input.projectId,
        summary: `FeeRule '${newRule.name}' (${newRule.ruleCode}) published at v${newRule.version} (rate=${newRule.percentageRate}%): ${input.changeReason}`
      }
    );

    return newRule;
  }

  public updateApprovalWorkflowRuleThreshold(
    rawContext: AuthorizationContext | any,
    input: {
      ruleId: string;
      minAmountThreshold?: number;
      minQuantityThresholdKg?: number;
      slaHours?: number;
      isActive?: boolean;
      changeReason: string;
    }
  ): ApprovalWorkflowRule {
    const authContext = this.normalizeContext(rawContext);
    const decision = this.auth.can(authContext, 'update', 'business_rules');
    if (!decision.allowed) {
      throw new Error(`FORBIDDEN: ${decision.reason}`);
    }
    if (!input.changeReason || input.changeReason.trim().length < 5) {
      throw new Error('VALIDATION_FAILED: changeReason is required.');
    }

    const existing = this.repo
      .getAllApprovalRules()
      .find(r => r.ruleId === input.ruleId || r.requestType === input.ruleId);
    if (!existing) {
      throw new Error(`ApprovalWorkflowRule '${input.ruleId}' not found.`);
    }

    const updated: ApprovalWorkflowRule & Record<string, any> = {
      ...existing,
      minAmountThreshold:
        input.minAmountThreshold !== undefined
          ? input.minAmountThreshold
          : (existing as any).minAmountThreshold,
      minQuantityThresholdKg:
        input.minQuantityThresholdKg !== undefined
          ? input.minQuantityThresholdKg
          : (existing as any).minQuantityThresholdKg,
      slaHours: input.slaHours !== undefined ? input.slaHours : (existing as any).slaHours,
      isActive: input.isActive !== undefined ? input.isActive : (existing as any).isActive,
      updatedAt: new Date().toISOString()
    };

    this.repo.saveApprovalRule(updated);
    this.repo.recordStructuredAudit(
      'BusinessRule.ApprovalWorkflowRule',
      updated.ruleId,
      {
        ruleId: updated.ruleId,
        requestType: updated.requestType,
        minAmountThreshold: updated.minAmountThreshold,
        minQuantityThresholdKg: updated.minQuantityThresholdKg,
        slaHours: updated.slaHours,
        isActive: updated.isActive,
        changeReason: input.changeReason
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: 'UPDATE',
        actorUserId: authContext.userId,
        actorPartyId: authContext.partyId,
        actorRole: authContext.roles[0],
        summary: `Updated ApprovalWorkflowRule '${updated.ruleId}' (${updated.requestType}): ${input.changeReason}`
      }
    );
    return updated;
  }

  // ============================================================
  // 7. CONTROLLED FEATURE FLAGS MANAGEMENT (PHASE 6)
  // ============================================================

  public listFeatureFlags(rawContext: AuthorizationContext | any): FeatureFlagRecord[] {
    this.enforceReadAccess(rawContext);
    return this.repo.getAllFeatureFlags();
  }

  public evaluateFeatureFlag(
    flagCode: FeatureFlagCode,
    context?: { organizationId?: string; projectId?: string }
  ): boolean {
    return this.repo.isFeatureFlagEnabled(flagCode, context);
  }

  public updateFeatureFlag(
    rawContext: AuthorizationContext | any,
    input: {
      flagCode: FeatureFlagCode;
      globalEnabled?: boolean;
      enabledOrganizationIds?: string[];
      enabledProjectIds?: string[];
      disabledOrganizationIds?: string[];
      rolloutPercentage?: number;
      expectedVersion?: number;
      changeReason: string;
    }
  ): FeatureFlagRecord {
    const authContext = this.normalizeContext(rawContext);
    if (!authContext.roles.includes('MADOX_ADMIN')) {
      this.repo.recordStructuredAudit(
        'AUTH_DENIED',
        input.flagCode,
        {
          action: 'update',
          resource: 'feature_flags',
          flagCode: input.flagCode,
          reason: 'Only MADOX_ADMIN can modify platform feature flags'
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
      throw new Error('FORBIDDEN: Only MADOX_ADMIN can modify feature flags.');
    }

    if (!input.changeReason || input.changeReason.trim().length < 5) {
      throw new Error('VALIDATION_FAILED: A changeReason (at least 5 characters) is required to update a feature flag.');
    }

    const existing = this.repo.getFeatureFlag(input.flagCode);
    if (!existing) {
      throw new Error(`Feature flag '${input.flagCode}' not found.`);
    }

    if (input.expectedVersion !== undefined && existing.version !== input.expectedVersion) {
      throw new Error(
        `CONCURRENCY_CONFLICT: Feature flag '${input.flagCode}' is at version v${existing.version}, expected v${input.expectedVersion}.`
      );
    }

    if (
      input.rolloutPercentage !== undefined &&
      (input.rolloutPercentage < 0 || input.rolloutPercentage > 100)
    ) {
      throw new Error('VALIDATION_FAILED: rolloutPercentage must be between 0 and 100.');
    }

    const updated: FeatureFlagRecord = {
      ...existing,
      globalEnabled: input.globalEnabled !== undefined ? input.globalEnabled : existing.globalEnabled,
      enabledOrganizationIds:
        input.enabledOrganizationIds !== undefined
          ? [...input.enabledOrganizationIds]
          : existing.enabledOrganizationIds,
      enabledProjectIds:
        input.enabledProjectIds !== undefined
          ? [...input.enabledProjectIds]
          : existing.enabledProjectIds,
      disabledOrganizationIds:
        input.disabledOrganizationIds !== undefined
          ? [...input.disabledOrganizationIds]
          : existing.disabledOrganizationIds,
      rolloutPercentage:
        input.rolloutPercentage !== undefined ? input.rolloutPercentage : existing.rolloutPercentage,
      version: existing.version + 1,
      updatedByUserId: authContext.userId,
      updatedAt: new Date().toISOString(),
      changeReason: input.changeReason.trim()
    };

    return this.repo.saveFeatureFlag(updated, {
      actorUserId: authContext.userId,
      actorPartyId: authContext.partyId,
      actorRole: authContext.roles[0]
    });
  }
}
