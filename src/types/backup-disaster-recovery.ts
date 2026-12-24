/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 41 — Data Backup, Disaster Recovery & Business Continuity Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type BackupScopeType =
  | 'FULL_PLATFORM'
  | 'DATABASE_AUTHORITATIVE'
  | 'FINANCIAL_LEDGER_SNAPSHOT'
  | 'DOCUMENTS_AND_COMPLIANCE'
  | 'CONFIGURATION_AND_RULES';

export type BackupTriggerType =
  | 'SCHEDULED_AUTOMATED'
  | 'MANUAL_ADMIN'
  | 'PRE_MIGRATION_SAFEGUARD'
  | 'PRE_RESTORE_SAFETY_SNAPSHOT';

/**
 * Explicitly distinguishes between a backup being created (COMPLETED_UNVERIFIED)
 * and a backup having passed cryptographic + structural verification (VERIFIED_HEALTHY).
 */
export type BackupStatus =
  | 'PENDING'
  | 'IN_PROGRESS'
  | 'COMPLETED_UNVERIFIED'
  | 'VERIFIED_HEALTHY'
  | 'VERIFICATION_FAILED'
  | 'FAILED'
  | 'EXPIRED_RETENTION';

export type BackupEncryptionAlgorithm = 'AES-256-GCM';

export type BackupDomainSection =
  | 'IDENTITY_ACCESS'
  | 'AGRICULTURE_PRODUCTION'
  | 'QUALITY_WAREHOUSE_INVENTORY'
  | 'MARKETPLACE_ORDERS_LOGISTICS'
  | 'FINANCIAL_PAYMENTS_SETTLEMENTS'
  | 'DOCUMENTS_COMPLIANCE_SUPPORT'
  | 'CONFIGURATION_INTEGRATIONS_WORKFLOWS'
  | 'AUDIT_SECURITY_METADATA';

export interface BackupSectionManifest {
  section: BackupDomainSection;
  storesIncluded: string[];
  tableCount: number;
  recordCount: number;
  byteSize: number;
  sha256Checksum: string;
}

export interface BackupDocumentBlobManifestEntry {
  documentId: string;
  title: string;
  category: string;
  fileName: string;
  mimeType: string;
  byteSize: number;
  sha256Checksum: string;
  hasBlobPayload: boolean;
}

export interface BackupFinancialAnchorSummary {
  totalOrders: number;
  totalPaymentTransactions: number;
  totalSettlementObligations: number;
  totalFinancialLedgerEntries: number;
  ledgerTotalDebits: number;
  ledgerTotalCredits: number;
  isLedgerBalanced: boolean;
  totalInventoryLedgerEntries: number;
  auditJournalLength: number;
  auditHeadBlockHash: string;
}

export interface BackupVerificationReport {
  verificationId: string;
  backupId: string;
  verifiedAt: string;
  verifiedByUserId: string;
  artifactExists: boolean;
  decryptionSucceeded: boolean;
  manifestChecksumValid: boolean;
  sectionChecksumsValid: boolean;
  auditChainIntegrityValid: boolean;
  financialLedgerBalanced: boolean;
  documentBlobConsistencyValid: boolean;
  missingDocumentBlobIds: string[];
  corruptedSections: string[];
  overallValid: boolean;
  summaryMessage: string;
}

export interface BackupRecord {
  backupId: string;
  backupCode: string;
  scope: BackupScopeType;
  triggerType: BackupTriggerType;
  status: BackupStatus;
  description: string;
  schemaVersion: string;
  storageProvider: 'ENCRYPTED_OBJECT_VAULT';
  storageLocationUri: string;
  encryptionAlgorithm: BackupEncryptionAlgorithm;
  keyReferenceId: string;
  ivHex: string;
  authTagHex: string;
  uncompressedByteSize: number;
  encryptedByteSize: number;
  manifestSha256: string;
  ciphertextSha256: string;
  sectionsIncluded: BackupSectionManifest[];
  excludedDerivedStores: string[];
  documentBlobManifest: BackupDocumentBlobManifestEntry[];
  financialAnchor: BackupFinancialAnchorSummary;
  totalRecords: number;
  totalDocumentBlobs: number;
  retentionDays: number;
  isProposedDefaultRetention: boolean;
  expiresAt: string;
  isProtectedFromDeletion: boolean;
  lastVerificationReport?: BackupVerificationReport;
  lastIsolatedRestoreTestId?: string;
  lastIsolatedRestoreTestPassed?: boolean;
  initiatedByUserId: string;
  correlationId: string;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  sanitizedErrorSummary?: string;
  failureReason?: string;
  secretsRedacted?: boolean;
}

export interface BackupRetentionPolicyConfig {
  policyId: string;
  scope: BackupScopeType;
  cronSchedule: string;
  frequencyLabel: string;
  retentionDays: number;
  minValidBackupsToKeep: number;
  approvalStatus: 'PROPOSED_DEFAULT_PENDING_APPROVAL' | 'BUSINESS_APPROVED';
  autoVerifyAfterCreation: boolean;
  autoRunIsolatedRestoreDrill: boolean;
  updatedAt: string;
  updatedByUserId: string;
}

export interface RestoreTestChecklist {
  backupReadableAndDecrypted: boolean;
  schemaCompatibilityVerified: boolean;
  recordCountsMatched: boolean;
  relationalConstraintsValid: boolean;
  documentBlobsConsistent: boolean;
  auditHashChainVerified: boolean;
  financialDoubleEntryBalanced: boolean;
  paymentAndSettlementReferencesIntact: boolean;
  orderAndInventoryLineageIntact: boolean;
  rbacAndAuthReadinessVerified: boolean;
  postRestoreReconciliationZeroNewDiscrepancies: boolean;
}

export interface RestoreTestExecutionRecord {
  restoreTestId: string;
  backupId: string;
  backupCode: string;
  environment: 'ISOLATED_SANDBOX_REPOSITORY';
  status: 'PASSED' | 'FAILED';
  initiatedByUserId: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  checks: RestoreTestChecklist;
  restoredRecordCount: number;
  restoredBlobCount: number;
  discrepanciesFound: string[];
  summaryMessage: string;
}

export type DisasterScenarioCode =
  | 'ACCIDENTAL_DELETION_OR_CORRUPTION'
  | 'DATABASE_SERVICE_FAILURE'
  | 'FAILED_DEPLOYMENT_OR_MIGRATION'
  | 'LOST_OR_DAMAGED_DOCUMENTS'
  | 'COMPROMISED_CREDENTIALS'
  | 'HOSTING_OR_STORAGE_PROVIDER_FAILURE'
  | 'APPLICATION_CONFIGURATION_ERROR'
  | 'INTERRUPTED_BACKGROUND_PROCESSING';

export interface ProductionRecoveryExecutionRecord {
  recoveryId: string;
  backupId: string;
  backupCode: string;
  incidentCategory: DisasterScenarioCode;
  incidentSummary: string;
  initiatedByUserId: string;
  approvedByUserId: string;
  approvalRequestId?: string;
  confirmationPhraseVerified: boolean;
  preRestoreSafetyBackupId: string;
  status: 'COMPLETED' | 'ABORTED_VALIDATION_FAILURE' | 'ROLLED_BACK';
  restoredRecordsCount: number;
  postRestoreReconciliationPassed: boolean;
  postRestoreAuditChainValid: boolean;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  summaryMessage: string;
}

export interface DisasterRecoveryRunbook {
  scenarioCode: DisasterScenarioCode;
  title: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  authorizedInitiatorRoles: string[];
  assessmentSteps: string[];
  recoveryPointSelectionRule: string;
  isolatedRestoreSteps: string[];
  consistencyVerificationSteps: string[];
  serviceRestorationSteps: string[];
  prohibitedAutomaticActions: string[];
}

export interface RecoveryObjectiveProfile {
  tierCode:
    | 'TIER_1_FINANCIAL_AND_LEDGER'
    | 'TIER_2_CORE_OPERATIONAL_WORKFLOWS'
    | 'TIER_3_ANALYTICS_AND_REPORTING';
  tierName: string;
  approvalState: 'PROPOSED_OPTION_REQUIRES_EXECUTIVE_APPROVAL' | 'APPROVED';
  proposedRpoMinutes: number;
  proposedRtoMinutes: number;
  demonstratedRestoreTestRtoMs?: number;
  pitrCapabilityStatus: 'SNAPSHOT_BASED_ONLY_WAL_ARCHIVE_REQUIRED_FOR_PITR';
  pitrExplanation: string;
  decisionFactorsRequired: string[];
}

export interface DeploymentConfigProtectionManifest {
  requiredEnvVars: Array<{
    envVarName: string;
    purpose: string;
    category: 'DATABASE' | 'ENCRYPTION_SIGNING' | 'INTEGRATION_SECRET' | 'STORAGE_CONFIG';
    isConfiguredInRuntime: boolean;
  }>;
  schemaVersion: string;
  migrationHistoryProtected: boolean;
  scheduledTasksCount: number;
  integrationEntriesCount: number;
  rawSecretsExcludedFromBackup: boolean;
}

export interface BackupDashboardSummary {
  totalBackups: number;
  verifiedHealthyCount: number;
  unverifiedCount: number;
  failedOrCorruptedCount: number;
  expiredCount: number;
  protectedCount: number;
  totalEncryptedBytes: number;
  latestVerifiedBackup?: BackupRecord;
  latestRestoreTest?: RestoreTestExecutionRecord;
  backups: BackupRecord[];
  retentionPolicies: BackupRetentionPolicyConfig[];
  restoreTests: RestoreTestExecutionRecord[];
  recoveryExecutions: ProductionRecoveryExecutionRecord[];
  runbooks: DisasterRecoveryRunbook[];
  recoveryObjectives: RecoveryObjectiveProfile[];
  deploymentProtection: DeploymentConfigProtectionManifest;
}
