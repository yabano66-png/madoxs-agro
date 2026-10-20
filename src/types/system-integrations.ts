/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 39 — System Integrations, External Services & API Management Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { ConfigurationScope } from './system-configuration.ts';

export type IntegrationCategory =
  | 'PAYMENT_GATEWAY'
  | 'EMAIL_DELIVERY'
  | 'SMS_MESSAGING'
  | 'IDENTITY_VERIFICATION'
  | 'DOCUMENT_STORAGE'
  | 'GEOSPATIAL_ROUTING'
  | 'LOGISTICS_PARTNER'
  | 'MARKET_DATA'
  | 'ANALYTICS_REPORTING';

export type IntegrationOperationalStatus =
  | 'ACTIVE'
  | 'SANDBOX_ACTIVE'
  | 'DEGRADED'
  | 'DISABLED'
  | 'AWAITING_CREDENTIALS'
  | 'AUTHENTICATION_ISSUE'
  | 'UNAVAILABLE';

export type IntegrationImplementationState =
  | 'IMPLEMENTED_TESTED'
  | 'HERMETIC_SANDBOX'
  | 'PREPARED_AWAITING_CREDENTIALS';

export type IntegrationErrorCategory =
  | 'NONE'
  | 'NETWORK_TIMEOUT'
  | 'RATE_LIMITED'
  | 'AUTHENTICATION_ERROR'
  | 'VALIDATION_ERROR'
  | 'UPSTREAM_5XX'
  | 'WEBHOOK_SIGNATURE_INVALID'
  | 'WEBHOOK_REPLAY_DETECTED'
  | 'SSRF_BLOCKED'
  | 'PROVIDER_DISABLED'
  | 'CREDENTIALS_MISSING';

export interface SecretEnvReference {
  envVarName: string;
  purpose: string;
  isRequiredInProduction: boolean;
  /** True only when a non-placeholder secret is present in environment or vault */
  isConfigured: boolean;
  /** Safe status label — NEVER contains the actual secret value */
  statusLabel: 'CONFIGURED' | 'USING_SANDBOX_FALLBACK' | 'MISSING';
  lastRotatedAt?: string;
  rotatedByUserId?: string;
  rotationVersion: number;
}

export interface IntegrationRetryPolicy {
  timeoutMs: number;
  maxRetries: number;
  baseBackoffMs: number;
  maxBackoffMs: number;
  retryOnTimeout: boolean;
  retryOnRateLimit: boolean;
  retryOn5xx: boolean;
}

export interface IntegrationHealthMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  timeoutCount: number;
  rateLimitCount: number;
  retryAttemptsCount: number;
  webhookReceivedCount: number;
  webhookProcessedCount: number;
  webhookDuplicateCount: number;
  webhookFailedCount: number;
  lastSuccessAt?: string;
  lastFailureAt?: string;
  lastCheckedAt?: string;
  lastLatencyMs?: number;
  lastSanitizedError?: string;
  lastErrorCategory?: IntegrationErrorCategory;
  consecutiveFailures: number;
  lastAlertSentAt?: string;
}

export interface IntegrationRegistryEntry {
  integrationCode: string;
  providerName: string;
  displayName: string;
  category: IntegrationCategory;
  purpose: string;
  implementationState: IntegrationImplementationState;
  operationalStatus: IntegrationOperationalStatus;
  environment: 'SANDBOX' | 'PRODUCTION';
  isEnabled: boolean;
  isDefaultForCategory: boolean;
  /** Linked Payment ProviderConfig code if this integration is a payment provider */
  linkedPaymentProviderCode?: string;
  /** Base endpoint URL (validated against SSRF & allowlisted domains) */
  baseUrl: string;
  allowedDomains: string[];
  webhookEndpointPath?: string;
  supportsWebhooks: boolean;
  supportsWebhookSignatureVerification: boolean;
  supportsReplayProtection: boolean;
  supportsConnectivityTest: boolean;
  retryPolicy: IntegrationRetryPolicy;
  /** Non-secret operational settings configurable by MADOX_ADMIN */
  nonSecretSettings: Record<string, string | number | boolean>;
  /** References to environment variables — NEVER raw secret values */
  secretReferences: SecretEnvReference[];
  healthMetrics: IntegrationHealthMetrics;
  /** Documentation of external requirements or approvals needed for production activation */
  externalRequirementsNote: string;
  version: number;
  updatedByUserId: string;
  updatedAt: string;
}

export interface IntegrationCallLog {
  callId: string;
  integrationCode: string;
  providerName: string;
  category: IntegrationCategory;
  operation: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  endpointUrl: string;
  correlationId: string;
  idempotencyKey?: string;
  isFinancialOperation: boolean;
  attemptCount: number;
  durationMs: number;
  statusCode?: number;
  outcome: 'SUCCESS' | 'FAILURE' | 'TIMED_OUT' | 'RATE_LIMITED' | 'BLOCKED';
  errorCategory: IntegrationErrorCategory;
  sanitizedErrorSummary?: string;
  sanitizedRequestMeta?: Record<string, unknown>;
  sanitizedResponseMeta?: Record<string, unknown>;
  actorUserId?: string;
  organizationId?: string;
  timestamp: string;
}

export interface IntegrationConnectivityTestResult {
  integrationCode: string;
  providerName: string;
  testedAt: string;
  correlationId: string;
  reachable: boolean;
  credentialsConfigured: boolean;
  missingRequiredSecrets: string[];
  environment: 'SANDBOX' | 'PRODUCTION';
  mode: 'LIVE_ENDPOINT_PROBE' | 'HERMETIC_SANDBOX_VERIFICATION' | 'BLOCKED_MISSING_CREDENTIALS' | 'BLOCKED_DISABLED';
  latencyMs: number;
  status: IntegrationOperationalStatus;
  diagnosticSummary: string;
}

export interface OutboundApiRequestOptions {
  integrationCode: string;
  operation: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  pathOrUrl: string;
  headers?: Record<string, string>;
  body?: Record<string, unknown> | string;
  correlationId?: string;
  idempotencyKey?: string;
  isFinancialOperation?: boolean;
  timeoutMsOverride?: number;
  organizationId?: string;
  projectId?: string;
  operationalContextId?: string;
  actorUserId?: string;
  /** Optional executor hook for hermetic/mock transport or custom adapter execution */
  transportExecutor?: (ctx: {
    url: string;
    method: string;
    headers: Record<string, string>;
    body?: Record<string, unknown> | string;
    timeoutMs: number;
    attempt: number;
  }) => Promise<{
    statusCode: number;
    data?: unknown;
    headers?: Record<string, string>;
  }>;
}

export interface OutboundApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  correlationId: string;
  idempotencyKey?: string;
  attemptCount: number;
  durationMs: number;
  fromIdempotencyCache: boolean;
  data?: T;
  errorCategory: IntegrationErrorCategory;
  sanitizedError?: string;
}

export interface IntegrationChangeHistoryEntry {
  changeId: string;
  integrationCode: string;
  action: 'ACTIVATE' | 'DEACTIVATE' | 'UPDATE_SETTINGS' | 'ROTATE_SECRET_REF' | 'CONNECTIVITY_TEST';
  previousState?: Record<string, unknown>;
  newState?: Record<string, unknown>;
  changeReason: string;
  changedByUserId: string;
  changedAt: string;
  scope?: ConfigurationScope;
}

export interface IntegrationHealthDashboardSummary {
  totalIntegrations: number;
  activeCount: number;
  sandboxActiveCount: number;
  degradedOrUnavailableCount: number;
  awaitingCredentialsCount: number;
  disabledCount: number;
  totalOutboundCalls: number;
  outboundSuccessRatePct: number;
  totalTimeouts: number;
  totalRateLimits: number;
  totalWebhooksReceived: number;
  totalWebhooksFailed: number;
  integrations: IntegrationRegistryEntry[];
  recentCallLogs: IntegrationCallLog[];
  recentWebhooks: Array<{
    webhookId: string;
    provider: string;
    eventId: string;
    eventType: string;
    signatureVerified: boolean;
    processedStatus: string;
    processingError?: string;
    receivedAt: string;
    processedAt?: string;
  }>;
  changeHistory: IntegrationChangeHistoryEntry[];
}
