/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 37 — Audit Trail, System Activity & Security Monitoring Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { RoleCode } from './entities.ts';

/**
 * Standardized Audit Event Categories across Modules 1–37
 */
export type AuditEventCategory =
  | 'AUTHENTICATION_SESSION'
  | 'USER_ACCOUNT_PROFILE'
  | 'ROLE_PERMISSION_ACCESS'
  | 'ORGANIZATION_PROJECT'
  | 'AGRICULTURE_PRODUCTION'
  | 'HARVEST_COMMODITY_LOT'
  | 'MARKETPLACE_VENDOR_BUYER'
  | 'PROCUREMENT_WAREHOUSE'
  | 'INVENTORY_ADJUSTMENT'
  | 'QUALITY_GRADING'
  | 'ORDER_LOGISTICS_DELIVERY'
  | 'PAYMENT_SETTLEMENT_FINANCE'
  | 'FINANCING_GRANTS'
  | 'DOCUMENT_COMPLIANCE_APPROVAL'
  | 'CUSTOMER_CARE_SUPPORT'
  | 'REPORTING_EXPORT'
  | 'COMMUNICATION_NOTIFICATION'
  | 'SECURITY_MONITORING_ALERT'
  | 'SYSTEM_CONFIGURATION';

export type AuditActionOutcome = 'SUCCESS' | 'FAILURE' | 'DENIED';

export type AuditActorType = 'USER' | 'SYSTEM' | 'INTEGRATION';

export type AuditSortBy =
  | 'NEWEST'
  | 'OLDEST'
  | 'SEQUENCE_DESC'
  | 'SEQUENCE_ASC'
  | 'CATEGORY';

/**
 * Structured, tamper-evident Audit Trail Event stored in the hash-chained journal.
 * Maintains backward-compatible fields (`sequenceIndex`, `recordType`, `recordId`, `entityId`, `hash`)
 * while providing comprehensive structured metadata for Module 37.
 */
export interface AuditTrailEvent {
  eventId: string;
  sequenceIndex: number;
  eventType: string;
  recordType: string;
  recordId: string;
  /** Alias for backward compatibility with existing admin views */
  entityId: string;
  category: AuditEventCategory;
  timestamp: string;

  // Actor context
  actorUserId: string;
  actorPartyId?: string;
  actorName?: string;
  actorRole?: RoleCode | string;
  actorType: AuditActorType;

  // Organizational & Project boundary context
  organizationId?: string;
  projectId?: string;

  // Affected record context
  targetEntityType: string;
  targetEntityId: string;
  targetReferenceCode?: string;
  targetDestinationUrl?: string;

  // Action & Outcome
  action: string;
  outcome: AuditActionOutcome;

  // Correlation & Idempotency
  requestId?: string;
  correlationId?: string;
  idempotencyKey?: string;
  sourceContext: string;

  // Safe change description & redacted snapshots
  summary: string;
  beforeState?: Record<string, unknown>;
  afterState?: Record<string, unknown>;
  changedFields?: string[];
  payload: Record<string, unknown>;
  redactedFields: string[];

  // Visibility classification
  isRestrictedSecurityEvent: boolean;

  // Cryptographic hash-chain fields
  payloadHash: string;
  previousHash: string;
  blockHash: string;
  /** Alias of blockHash for backward compatibility */
  hash: string;
}

/**
 * Options for recording a structured audit event
 */
export interface RecordAuditOptions {
  eventId?: string;
  eventType?: string;
  category?: AuditEventCategory;
  timestamp?: string;
  actorUserId?: string;
  actorPartyId?: string;
  actorName?: string;
  actorRole?: RoleCode | string;
  actorType?: AuditActorType;
  organizationId?: string;
  projectId?: string;
  targetEntityType?: string;
  targetEntityId?: string;
  targetReferenceCode?: string;
  targetDestinationUrl?: string;
  action?: string;
  outcome?: AuditActionOutcome;
  requestId?: string;
  correlationId?: string;
  idempotencyKey?: string;
  sourceContext?: string;
  summary?: string;
  beforeState?: unknown;
  afterState?: unknown;
  isRestrictedSecurityEvent?: boolean;
  skipSecurityEvaluation?: boolean;
}

/**
 * Query filters for the Audit Log Viewer & API
 */
export interface AuditQueryFilters {
  q?: string;
  category?: AuditEventCategory | 'ALL';
  categories?: AuditEventCategory[];
  eventType?: string;
  actorUserId?: string;
  actorPartyId?: string;
  actorType?: AuditActorType | 'ALL';
  targetEntityType?: string;
  targetEntityId?: string;
  organizationId?: string;
  projectId?: string;
  outcome?: AuditActionOutcome | 'ALL';
  onlySecurityEvents?: boolean;
  startDate?: string;
  endDate?: string;
  sortBy?: AuditSortBy;
  page?: number;
  pageSize?: number;
}

export interface AuditTrailQueryResult {
  events: Array<AuditTrailEvent & { canNavigateToTarget: boolean }>;
  pagination: {
    page: number;
    pageSize: number;
    totalEvents: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
  facets: {
    categories: Array<{ category: AuditEventCategory; label: string; count: number }>;
    outcomes: Array<{ outcome: AuditActionOutcome; count: number }>;
    actorTypes: Array<{ actorType: AuditActorType; count: number }>;
  };
  integrityStatus: AuditIntegrityVerificationResult;
}

export interface AuditIntegrityVerificationResult {
  valid: boolean;
  mechanism: 'SHA256_HASH_CHAIN_APPEND_ONLY_IN_MEMORY';
  guaranteeDescription: string;
  totalBlocks: number;
  verifiedBlocks: number;
  genesisHash: string;
  headBlockHash: string;
  brokenAtSequence?: number;
  failureReason?: string;
  verifiedAt: string;
}

// ============================================================
// PHASE 5, 6 & 7: SECURITY EVENT MONITORING & ALERT MANAGEMENT
// ============================================================

export type SecuritySignalRuleCode =
  | 'REPEATED_FAILED_LOGINS'
  | 'REPEATED_UNAUTHORIZED_ACCESS'
  | 'PRIVILEGE_ESCALATION_OR_ROLE_CHANGE'
  | 'RESTRICTED_RECORD_ACCESS_ATTEMPTS'
  | 'UNUSUAL_EXPORT_ACTIVITY'
  | 'REPEATED_INVALID_SESSION_TOKEN'
  | 'SECURITY_CONFIG_CHANGE'
  | 'UNEXPECTED_ADMIN_ACTION';

export type SecurityAlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type SecurityAlertStatus =
  | 'OPEN'
  | 'UNDER_REVIEW'
  | 'RESOLVED'
  | 'FALSE_POSITIVE';

export interface SecuritySignalRuleConfig {
  ruleCode: SecuritySignalRuleCode;
  name: string;
  description: string;
  enabled: boolean;
  severity: SecurityAlertSeverity;
  thresholdCount: number;
  windowMinutes: number;
  deduplicationWindowMinutes: number;
  notifyAdminsInApp: boolean;
  updatedAt: string;
  updatedByUserId?: string;
}

export interface SecurityInvestigationNote {
  noteId: string;
  alertId: string;
  authorUserId: string;
  authorPartyId?: string;
  authorName: string;
  authorRole: string;
  noteText: string;
  createdAt: string;
}

export interface SecurityAlertStatusTransition {
  transitionId: string;
  alertId: string;
  fromStatus: SecurityAlertStatus | 'NEW';
  toStatus: SecurityAlertStatus;
  changedByUserId: string;
  changedByName: string;
  reason: string;
  timestamp: string;
}

export interface SecurityAlert {
  alertId: string;
  alertNumber: string;
  ruleCode: SecuritySignalRuleCode;
  title: string;
  severity: SecurityAlertSeverity;
  status: SecurityAlertStatus;
  classification: 'SIGNAL_REQUIRING_REVIEW' | 'CONFIRMED_SECURITY_INCIDENT' | 'DISMISSED_FALSE_POSITIVE';

  // Context
  subjectActorUserId?: string;
  subjectActorPartyId?: string;
  subjectIdentifier?: string;
  organizationId?: string;
  projectId?: string;
  targetEntityType?: string;
  targetEntityId?: string;

  // Explainability & Aggregation
  reasonSummary: string;
  deduplicationKey: string;
  occurrenceCount: number;
  thresholdConfigured: number;
  windowMinutesConfigured: number;
  supportingEventIds: string[];
  firstObservedAt: string;
  lastObservedAt: string;

  // Investigation & Resolution
  assignedReviewerUserId?: string;
  assignedReviewerPartyId?: string;
  assignedReviewerName?: string;
  assignedAt?: string;
  resolutionSummary?: string;
  falsePositiveReason?: string;
  confirmedIncident?: boolean;
  resolvedByUserId?: string;
  resolvedAt?: string;

  // Immutable Investigation Trail
  investigationNotes: SecurityInvestigationNote[];
  statusHistory: SecurityAlertStatusTransition[];

  createdAt: string;
  updatedAt: string;
}

export interface SecurityDashboardMetrics {
  generatedAt: string;
  windowHours: number;

  // Recorded Audit Event Indicators (factual counts from journal)
  recordedEventIndicators: {
    totalAuditEvents: number;
    failedAuthenticationAttempts: number;
    unauthorizedAccessEvents: number;
    permissionAndRoleChanges: number;
    securitySensitiveChanges: number;
    sensitiveExportEvents: number;
    recentAdministrativeActions: number;
    invalidSessionOrTokenEvents: number;
    auditProcessingFailures: number;
  };

  // Alert Lifecycle Breakdown (distinguishing signals vs confirmed incidents vs false positives)
  alertIndicators: {
    totalAlerts: number;
    openAlerts: number;
    underReviewAlerts: number;
    resolvedConfirmedIncidents: number;
    resolvedNonIncidentReviews: number;
    falsePositiveAlerts: number;
    bySeverity: Record<SecurityAlertSeverity, number>;
  };

  // Cryptographic Journal Integrity
  journalIntegrity: AuditIntegrityVerificationResult;

  // Recent items for dashboard tables
  activeAlerts: SecurityAlert[];
  recentSecurityEvents: AuditTrailEvent[];
  recentAdminActions: AuditTrailEvent[];
  detectionRules: SecuritySignalRuleConfig[];

  // Explicit architectural capabilities & limitations (Phase 5 & 6 requirement)
  monitoringCapabilitiesAndLimitations: {
    implementedCapabilities: string[];
    documentedLimitations: string[];
  };
}

// ============================================================
// PHASE 9: RETENTION, PRIVACY & AUTHORIZED EXPORTS
// ============================================================

export interface AuditRetentionPolicy {
  policyId: string;
  category: AuditEventCategory;
  categoryLabel: string;
  retentionDays: number;
  minRequiredDays: number;
  legalHoldActive: boolean;
  archiveBeforePurge: boolean;
  preserveOperationalEvidence: boolean;
  complianceNote: string;
  updatedByUserId: string;
  updatedAt: string;
}

export interface AuditExportRequest {
  format: 'CSV' | 'JSON';
  filters?: AuditQueryFilters;
  reason?: string;
}

export interface AuditExportResult {
  exportId: string;
  format: 'CSV' | 'JSON';
  filename: string;
  mimeType: string;
  recordCount: number;
  redactedFieldCount: number;
  generatedAt: string;
  exportedByUserId: string;
  content: string;
  auditEventId: string;
}
