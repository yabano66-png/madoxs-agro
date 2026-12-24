/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 3 — Unified In-Memory Repository & Cryptographic Audit Journal
 * Supports the full 131-entity domain model.
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Party, Person, Organization, OrganizationMember, Project, GeographicScope, ProjectMember,
  ProjectParticipant, Participant, Farm, FarmVerificationRecord, CropCycle, AgronomicActivity,
  HarvestEvent, FieldOfficer, FieldAssignment, FieldTask, FieldVisit, FieldSubmission, FieldAssessment,
  CommodityMaster, CommodityVariety, InspectionRecord, CommodityLot,
  LotLineageEntry, Warehouse, StorageBin, InventoryLedgerEntry,
  WarehouseReceipt, MarketplaceListing, TradeContract, PriceFeedSnapshot,
  ProcurementTicket, Transporter, Vehicle, Driver, Waybill, ProofOfDelivery,
  Order, OrderItem, OrderFulfillment, OrderTimelineEvent, PaymentIntent, Wallet, WalletLedgerEntry,
  PaymentTransaction, PaymentRefund, InboundWebhook, PaymentReconciliationRecord, ProviderConfig,
  FinancialTransaction, DocumentRecord, DocumentAttachment, SupportTicket,
  TicketMessage, WorkflowDefinition, WorkflowInstance, IntelligenceInsight,
  FinancingReadinessProfile,
  WarehouseReceivingRecord, InventoryReservation, InventoryHold, StockTransfer,
  WarehouseDispatch, StockAdjustment, CycleCount, NotificationRecord, InventoryPosition,
  QualityStandard, QualityInspection, InspectionSample, QualityMeasurement, QualityOverride,
  LogisticsRequest, Shipment, ShipmentItem, TrackingEvent, DeliveryException, LogisticsRoute, RouteStop,
  CarrierPerformanceMetrics, LogisticsDashboardData,
  ComplianceRequirement, ComplianceAssessment, ApprovalRequest, ApprovalWorkflowRule, ApprovalRequestType,
  ScheduledReportConfig, ReportExecutionRecord,
  NotificationDeliveryLog, CommunicationTemplate, UserCommunicationPreferences, PlatformAnnouncement,
  RecentSearchEntry, RecentRecordVisit,
  AuditTrailEvent, RecordAuditOptions, AuditEventCategory, AuditActionOutcome, AuditActorType,
  AuditIntegrityVerificationResult, SecurityAlert, SecuritySignalRuleConfig, SecuritySignalRuleCode,
  AuditRetentionPolicy,
  ConfigurationScope, ConfigurationCategory, ConfigurationValueType, ConfigurationSettingDefinition,
  ConfigurationScopedValue, ConfigurationVersionRecord, EffectiveConfigurationResolution,
  FeatureFlagCode, FeatureFlagRecord,
  IntegrationRegistryEntry, IntegrationCallLog, IntegrationChangeHistoryEntry, OutboundApiResponse,
  BackgroundJobRecord, BackgroundJobStatus, BackgroundJobType, ScheduledTaskCode,
  ScheduledTaskDefinition, ScheduledTaskExecutionRecord, WorkflowAutomationRule,
  BackupScopeType, BackupTriggerType, BackupStatus, BackupDomainSection,
  BackupSectionManifest, BackupDocumentBlobManifestEntry, BackupFinancialAnchorSummary,
  BackupVerificationReport, BackupRecord, BackupRetentionPolicyConfig,
  RestoreTestExecutionRecord, DisasterScenarioCode, ProductionRecoveryExecutionRecord,
  DisasterRecoveryRunbook, RecoveryObjectiveProfile
} from '../types/entities.ts';
import type {
  UserAccount, OtpRecord, PasswordResetRecord, SessionToken, OrganizationInvitation, StaffAssignment
} from '../types/auth-profile-dashboard.ts';
import type { AuthSlideImage, SlideCategory } from '../types/slideshow.ts';
import { getStaffRoleDetails } from '../types/auth-profile-dashboard.ts';
import type {
  FeeRule, CommissionRule, SettlementObligation, FinancialLedgerEntry,
  FinancialDiscrepancy, FinancialSummaryReport, WithdrawalRequest, WalletTransferRecord
} from '../types/settlement-finance.ts';
import type { FinancialAdjustment } from '../types/finance-panel.ts';
import type {
  FundingProvider,
  FinancingOpportunity,
  FinancingApplication,
  FundingDecision,
  FinancingDisbursement
} from '../types/financing.ts';
import type {
  TicketFilterOptions,
  TicketStatus,
  TicketPriority,
  TicketCategory,
  SupportTeam,
  RelatedEntityType,
  TicketAttachment,
  TicketStatusTransition,
  TicketEscalationRecord
} from '../types/customer-care.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';


// ============================================================
// AUDIT JOURNAL & SENSITIVE DATA REDACTION
// ============================================================

export type AuditJournalEntry = AuditTrailEvent;

const SENSITIVE_KEY_PATTERNS = new Set([
  'password',
  'passwordhash',
  'newpassword',
  'currentpassword',
  'confirmpassword',
  'salt',
  'token',
  'sessiontoken',
  'sessionid',
  'resettoken',
  'invitationtoken',
  'pendinginvitationtoken',
  'otp',
  'otpcode',
  'devotpcode',
  'secret',
  'webhooksecret',
  'apikey',
  'privatekey',
  'authorization',
  'pin',
  'transactionpin',
  'transactionpinhash',
  'transactionpinsalt',
  'pinhash',
  'pinsalt',
  'currentpin',
  'newpin',
  'confirmpin',
  'oldpin',
  'cvv',
  'cardnumber',
  'pan',
  'bvn',
  'nin',
  'filebuffer',
  'rawbody',
  'binarydata'
]);

export function isSensitiveAuditKey(key: string, parentContext?: string): boolean {
  const lower = key.toLowerCase().replace(/[_\-\s]/g, '');
  if (SENSITIVE_KEY_PATTERNS.has(lower)) return true;
  if (
    lower.includes('password') ||
    lower.includes('secret') ||
    lower.includes('privatekey') ||
    lower.includes('apikey') ||
    lower.includes('sessiontoken') ||
    lower.includes('resettoken') ||
    lower.includes('invitationtoken')
  ) {
    return true;
  }
  if (lower === 'code' && parentContext && /otp|auth|verify|reset/i.test(parentContext)) {
    return true;
  }
  return false;
}

export function sanitizeForAudit(
  input: unknown,
  contextHint?: string
): { sanitized: Record<string, unknown>; redactedFields: string[] } {
  const redactedSet = new Set<string>();

  const walk = (val: unknown, depth: number, keyHint?: string): unknown => {
    if (val === null || val === undefined) return val;
    if (typeof val === 'string') {
      if (val.startsWith('data:') && val.length > 256) {
        redactedSet.add(keyHint || 'dataUrl');
        return '[REDACTED_BINARY_PAYLOAD]';
      }
      if (val.length > 2000) {
        return val.slice(0, 2000) + '...[TRUNCATED]';
      }
      return val;
    }
    if (typeof val !== 'object') return val;
    if (Buffer.isBuffer(val) || val instanceof Uint8Array) {
      redactedSet.add(keyHint || 'binaryBuffer');
      return '[REDACTED_BINARY]';
    }
    if (depth > 5) return '[MAX_DEPTH]';

    if (Array.isArray(val)) {
      return val.slice(0, 50).map(item => walk(item, depth + 1, keyHint));
    }

    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (typeof v === 'function') continue;
      if (isSensitiveAuditKey(k, contextHint)) {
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
    return { sanitized: { value: walk(input, 0) }, redactedFields: Array.from(redactedSet) };
  }

  const sanitized = walk(input, 0) as Record<string, unknown>;
  return {
    sanitized,
    redactedFields: Array.from(redactedSet)
  };
}


// ============================================================
// UNIFIED MATIP REPOSITORY
// ============================================================

export class MatipRepository {
  // ── IDENTITY & AUTH ────────────────────────────────────────
  private parties = new Map<string, Party>();
  private persons = new Map<string, Person>();
  private organizations = new Map<string, Organization>();
  private orgMembers = new Map<string, OrganizationMember>();
  private projects = new Map<string, Project>();
  private geographicScopes = new Map<string, GeographicScope>();
  private projectParticipants = new Map<string, ProjectParticipant>();
  private projectMembers = new Map<string, ProjectMember>();
  private participants = new Map<string, Participant>();

  // ── AUTH ───────────────────────────────────────────────────
  private users = new Map<string, UserAccount>();
  private userByEmail = new Map<string, string>();
  private userByPhone = new Map<string, string>();
  private userByGoogleId = new Map<string, string>();
  private otps = new Map<string, OtpRecord>();
  private resetTokens = new Map<string, PasswordResetRecord>();
  private sessions = new Map<string, SessionToken>();
  private invitations = new Map<string, OrganizationInvitation>();
  private invitationByToken = new Map<string, string>();

  // ── AGRICULTURE ────────────────────────────────────────────
  private farms = new Map<string, Farm>();
  private farmVerifications = new Map<string, FarmVerificationRecord>();
  private fields = new Map<string, Field>();
  private cropCycles = new Map<string, CropCycle>();
  private agronomicActivities = new Map<string, AgronomicActivity>();
  private harvestEvents = new Map<string, HarvestEvent>();
  private fieldOfficers = new Map<string, FieldOfficer>();
  private fieldAssignments = new Map<string, FieldAssignment>();
  private fieldTasks = new Map<string, FieldTask>();
  private fieldVisits = new Map<string, FieldVisit>();
  private fieldSubmissions = new Map<string, FieldSubmission>();
  private fieldAssessments = new Map<string, FieldAssessment>();
  private fieldObservations = new Map<string, FieldObservation>();
  private fieldMeasurements = new Map<string, FieldMeasurement>();
  // ── COMMODITY ENGINE ───────────────────────────────────────
  private commodityMaster = new Map<string, CommodityMaster>();
  private commodityVarieties = new Map<string, CommodityVariety>();
  private inspectionRecords = new Map<string, InspectionRecord>();
  private commodityLots = new Map<string, CommodityLot>();
  private lotLineage: LotLineageEntry[] = [];
  // ── QUALITY CONTROL & GRADING (MODULE 24) ─────────────────
  private qualityStandards = new Map<string, QualityStandard>();
  private qualityInspections = new Map<string, QualityInspection>();
  private inspectionSamples = new Map<string, InspectionSample>();
  private qualityMeasurements = new Map<string, QualityMeasurement>();
  private qualityOverrides = new Map<string, QualityOverride>();

  // ── WAREHOUSE & INVENTORY ──────────────────────────────────
  private warehouses = new Map<string, Warehouse>();
  private storageBins = new Map<string, StorageBin>();
  private inventoryLedger: InventoryLedgerEntry[] = [];
  private warehouseReceipts = new Map<string, WarehouseReceipt>();
  // Module 22 — operational records (events). Quantities still live ONLY in inventoryLedger.
  private warehouseReceivings = new Map<string, WarehouseReceivingRecord>();
  private receivingIdempotency = new Map<string, string>(); // idempotencyKey -> receivingId
  private inventoryReservations = new Map<string, InventoryReservation>();
  private inventoryHolds = new Map<string, InventoryHold>();
  private stockTransfers = new Map<string, StockTransfer>();
  private warehouseDispatches = new Map<string, WarehouseDispatch>();
  private stockAdjustments = new Map<string, StockAdjustment>();
  private cycleCounts = new Map<string, CycleCount>();
  private notifications: NotificationRecord[] = [];

  // ── MARKETPLACE & TRADE ────────────────────────────────────
  private marketplaceListings = new Map<string, MarketplaceListing>();
  private tradeContracts = new Map<string, TradeContract>();
  private priceFeedSnapshots: PriceFeedSnapshot[] = [];

  // ── PROCUREMENT ────────────────────────────────────────────
  private procurementTickets = new Map<string, ProcurementTicket>();

  // ── LOGISTICS ──────────────────────────────────────────────
  private transporters = new Map<string, Transporter>();
  private vehicles = new Map<string, Vehicle>();
  private drivers = new Map<string, Driver>();
  private waybills = new Map<string, Waybill>();
  private proofsOfDelivery = new Map<string, ProofOfDelivery>();
  private logisticsRequests = new Map<string, LogisticsRequest>();
  private shipments = new Map<string, Shipment>();
  private shipmentItems = new Map<string, ShipmentItem[]>();
  private trackingEvents = new Map<string, TrackingEvent[]>();
  private deliveryExceptions = new Map<string, DeliveryException[]>();
  private logisticsRoutes = new Map<string, LogisticsRoute>();

  // ── ORDERS ─────────────────────────────────────────────────
  private orders = new Map<string, Order>();
  private orderItems = new Map<string, OrderItem[]>();
  private orderFulfillments = new Map<string, OrderFulfillment[]>();
  private orderTimeline = new Map<string, OrderTimelineEvent[]>();

  // ── PAYMENTS & FINANCE (MODULE 27) ─────────────────────────
  private paymentIntents = new Map<string, PaymentIntent>();
  private paymentTransactions = new Map<string, PaymentTransaction>();
  private paymentRefunds = new Map<string, PaymentRefund>();
  private inboundWebhooks = new Map<string, InboundWebhook>();
  private paymentReconciliations = new Map<string, PaymentReconciliationRecord>();
  private providerConfigs = new Map<string, ProviderConfig>();
  private wallets = new Map<string, Wallet>();
  private walletByAccountNumber = new Map<string, string>(); // accountNumber -> walletId
  private accountNumberOwner = new Map<string, string>(); // accountNumber -> partyId (uniqueness index)
  private walletLedger: WalletLedgerEntry[] = [];
  private walletTransfers = new Map<string, WalletTransferRecord>();
  private financialTransactions = new Map<string, FinancialTransaction>();

  // ── MODULE 29: FEES, COMMISSIONS, SETTLEMENT & RECONCILIATION ──
  private feeRules = new Map<string, FeeRule>();
  private commissionRules = new Map<string, CommissionRule>();
  private settlementObligations = new Map<string, SettlementObligation>();
  private financialLedgerEntries: FinancialLedgerEntry[] = [];
  private financialDiscrepancies = new Map<string, FinancialDiscrepancy>();
  private financialAdjustments = new Map<string, FinancialAdjustment>();
  private withdrawalRequests = new Map<string, WithdrawalRequest>();

  // ── MODULE 31: FINANCING, GRANTS & CAPITAL ACCESS ─────────
  private fundingProviders = new Map<string, FundingProvider>();
  private financingOpportunities = new Map<string, FinancingOpportunity>();
  private financingApplications = new Map<string, FinancingApplication>();
  private fundingDecisions = new Map<string, FundingDecision>();
  private financingDisbursements = new Map<string, FinancingDisbursement>();

  // ── DOCUMENTS & SUPPORT ────────────────────────────────────
  private documentRecords = new Map<string, DocumentRecord>();
  private documentAttachments = new Map<string, DocumentAttachment>();
  private supportTickets = new Map<string, SupportTicket>();
  private ticketMessages = new Map<string, TicketMessage[]>();

  // ── MODULE 33: DOCUMENTS, COMPLIANCE & APPROVALS ──────────
  private complianceRequirements = new Map<string, ComplianceRequirement>();
  private complianceAssessments = new Map<string, ComplianceAssessment>();
  private approvalRequests = new Map<string, ApprovalRequest>();
  private approvalRules = new Map<string, ApprovalWorkflowRule>();
  private documentBlobs = new Map<string, Buffer>();

  // ── MODULE 34: REPORTING, ANALYTICS & INTELLIGENCE ────────
  private scheduledReports = new Map<string, ScheduledReportConfig>();
  private reportExecutions = new Map<string, ReportExecutionRecord>();

  // ── MODULE 35: NOTIFICATIONS, MESSAGING & COMMUNICATIONS ──
  private notificationDeliveryLogs = new Map<string, NotificationDeliveryLog>();
  private communicationTemplates = new Map<string, CommunicationTemplate>();
  private userCommunicationPreferences = new Map<string, UserCommunicationPreferences>();
  private platformAnnouncements = new Map<string, PlatformAnnouncement>();

  // ── MODULE 36: SEARCH, DISCOVERY & GLOBAL NAVIGATION ──────
  private recentSearches = new Map<string, RecentSearchEntry[]>();
  private recentRecordVisits = new Map<string, RecentRecordVisit[]>();

  // ── WORKFLOW ───────────────────────────────────────────────
  private workflowDefinitions = new Map<string, WorkflowDefinition>();
  private workflowInstances = new Map<string, WorkflowInstance>();

  // ── INTELLIGENCE ───────────────────────────────────────────
  private insights = new Map<string, IntelligenceInsight[]>();
  private friProfiles = new Map<string, FinancingReadinessProfile>();

  // ── AUDIT JOURNAL & MODULE 37 SECURITY MONITORING ─────────
  private auditJournal: AuditJournalEntry[] = [];
  private lastBlockHash = '0'.repeat(64);
  private auditIdempotencyMap = new Map<string, AuditJournalEntry>();
  private auditByEventId = new Map<string, AuditJournalEntry>();
  private auditListeners: Array<(event: AuditTrailEvent) => void> = [];
  private securityAlerts = new Map<string, SecurityAlert>();
  private securityRules = new Map<SecuritySignalRuleCode, SecuritySignalRuleConfig>();
  private auditRetentionPolicies = new Map<AuditEventCategory, AuditRetentionPolicy>();
  private auditProcessingFailures = 0;

  // ── MODULE 38: SYSTEM CONFIGURATION, BUSINESS RULES & PLATFORM SETTINGS ──
  private configDefinitions = new Map<string, ConfigurationSettingDefinition>();
  private configScopedValues = new Map<string, ConfigurationScopedValue>();
  private configVersionHistory: ConfigurationVersionRecord[] = [];
  private featureFlags = new Map<FeatureFlagCode, FeatureFlagRecord>();

  // ── MODULE 39: SYSTEM INTEGRATIONS, EXTERNAL SERVICES & API MANAGEMENT ──
  private integrationRegistry = new Map<string, IntegrationRegistryEntry>();
  private integrationCallLogs: IntegrationCallLog[] = [];
  private integrationChangeHistory: IntegrationChangeHistoryEntry[] = [];
  private outboundIdempotencyCache = new Map<string, OutboundApiResponse<any>>();

  // ── MODULE 40: BACKGROUND JOBS, SCHEDULED TASKS & WORKFLOW AUTOMATION ──
  private backgroundJobs = new Map<string, BackgroundJobRecord>();
  private backgroundJobByIdempotency = new Map<string, string>();
  private scheduledTasks = new Map<ScheduledTaskCode, ScheduledTaskDefinition>();
  private scheduledTaskExecutions: ScheduledTaskExecutionRecord[] = [];
  private workflowAutomationRules = new Map<string, WorkflowAutomationRule>();

  // ── MODULE 41: DATA BACKUP, DISASTER RECOVERY & BUSINESS CONTINUITY ──
  private backupRecords = new Map<string, BackupRecord>();
  private backupArchives = new Map<string, Buffer>();
  private backupRetentionPolicies = new Map<BackupScopeType, BackupRetentionPolicyConfig>();
  private restoreTestExecutions: RestoreTestExecutionRecord[] = [];
  private productionRecoveryExecutions: ProductionRecoveryExecutionRecord[] = [];
  private disasterRecoveryRunbooks = new Map<DisasterScenarioCode, DisasterRecoveryRunbook>();
  private recoveryObjectiveProfiles = new Map<string, RecoveryObjectiveProfile>();

  // ── MODULE: AUTH & SHOWCASE SLIDESHOW ──
  private authSlides = new Map<string, AuthSlideImage>();

  constructor(options?: { skipSeed?: boolean }) {
    if (!options?.skipSeed) {
      this.seedAuditAndSecurityMaster();
      this.seedSystemConfigurationMaster();
      this.seedCommodityMaster();
      this.seedDefaultQualityStandards();
      this.seedLogisticsMaster();
      this.seedOrdersMaster();
      this.seedPaymentsMaster();
      this.seedSystemIntegrationsMaster();
      this.seedFinanceMaster();
      this.seedFinancingMaster();
      this.seedCustomerCareMaster();
      this.seedComplianceAndApprovalsMaster();
      this.seedReportingAndAnalyticsMaster();
      this.seedNotificationsAndCommunicationsMaster();
      this.seedBackgroundJobsAndWorkflowsMaster();
      this.seedBackupAndDisasterRecoveryMaster();
      this.seedSlideshowMaster();
    }
  }

  // ============================================================
  // AUDIT JOURNAL & TAMPER-EVIDENT HASH CHAIN (MODULE 37)
  // ============================================================

  public registerAuditListener(listener: (event: AuditTrailEvent) => void): void {
    this.auditListeners.push(listener);
  }

  public getAuditProcessingFailures(): number {
    return this.auditProcessingFailures;
  }

  public recordAudit(
    recordType: string,
    recordId: string,
    payload: unknown,
    options?: RecordAuditOptions
  ): string {
    const entry = this.recordStructuredAudit(recordType, recordId, payload, options);
    return entry.blockHash;
  }

  public recordStructuredAudit(
    recordType: string,
    recordId: string,
    payload: unknown,
    options?: RecordAuditOptions
  ): AuditTrailEvent {
    // Protected platform invariant (security.enforce_immutable_audit_chain): refuse to operate
    // with a tampered/disabled audit-chain configuration.
    const immutableAuditEnforced = this.getEffectiveConfigValue<boolean>(
      'security.enforce_immutable_audit_chain',
      undefined,
      true
    );
    if (immutableAuditEnforced === false) {
      throw new Error(
        'SECURITY_INVARIANT_VIOLATION: security.enforce_immutable_audit_chain cannot be disabled.'
      );
    }
    try {
      const rawObj = (payload && typeof payload === 'object' && !Array.isArray(payload))
        ? (payload as Record<string, unknown>)
        : {};

      const idempotencyKey =
        options?.idempotencyKey ||
        (typeof rawObj.idempotencyKey === 'string' ? rawObj.idempotencyKey : undefined);

      if (idempotencyKey && this.auditIdempotencyMap.has(idempotencyKey)) {
        return structuredClone(this.auditIdempotencyMap.get(idempotencyKey)!);
      }

      // 1. Redact sensitive fields from payload, beforeState, and afterState
      const { sanitized: sanitizedPayload, redactedFields: payloadRedacted } = sanitizeForAudit(
        payload,
        recordType
      );
      const beforeResult = options?.beforeState !== undefined
        ? sanitizeForAudit(options.beforeState, recordType)
        : undefined;
      const afterResult = options?.afterState !== undefined
        ? sanitizeForAudit(options.afterState, recordType)
        : undefined;

      const allRedactedFields = Array.from(
        new Set([
          ...payloadRedacted,
          ...(beforeResult?.redactedFields || []),
          ...(afterResult?.redactedFields || [])
        ])
      );

      // 2. Compute changed fields if beforeState and afterState are both provided
      let changedFields: string[] | undefined;
      if (beforeResult?.sanitized && afterResult?.sanitized) {
        const keys = new Set([
          ...Object.keys(beforeResult.sanitized),
          ...Object.keys(afterResult.sanitized)
        ]);
        changedFields = [];
        for (const k of keys) {
          if (JSON.stringify(beforeResult.sanitized[k]) !== JSON.stringify(afterResult.sanitized[k])) {
            changedFields.push(k);
          }
        }
      }

      // 3. Classify & infer structured fields
      const classified = this.classifyAuditMetadata(recordType, recordId, sanitizedPayload, options);
      const sequenceIndex = this.auditJournal.length;
      const timestamp = options?.timestamp || new Date().toISOString();
      const eventId = options?.eventId || `aud_${sequenceIndex + 1}_${crypto.randomBytes(4).toString('hex')}`;

      // 4. Compute cryptographic SHA-256 payloadHash and chained blockHash
      const payloadStr = JSON.stringify(sanitizedPayload);
      const payloadHash = crypto.createHash('sha256').update(payloadStr).digest('hex');
      const blockPayload = `${sequenceIndex}:${recordType}:${recordId}:${payloadHash}:${this.lastBlockHash}`;
      const blockHash = crypto.createHash('sha256').update(blockPayload).digest('hex');

      const entry: AuditTrailEvent = {
        eventId,
        sequenceIndex,
        eventType: classified.eventType,
        recordType,
        recordId,
        entityId: classified.targetEntityId,
        category: classified.category,
        timestamp,
        actorUserId: classified.actorUserId,
        actorPartyId: classified.actorPartyId,
        actorName: classified.actorName,
        actorRole: classified.actorRole,
        actorType: classified.actorType,
        organizationId: classified.organizationId,
        projectId: classified.projectId,
        targetEntityType: classified.targetEntityType,
        targetEntityId: classified.targetEntityId,
        targetReferenceCode: classified.targetReferenceCode,
        targetDestinationUrl: classified.targetDestinationUrl,
        action: classified.action,
        outcome: classified.outcome,
        requestId: options?.requestId || (typeof sanitizedPayload.requestId === 'string' ? sanitizedPayload.requestId : undefined),
        correlationId: options?.correlationId || (typeof sanitizedPayload.correlationId === 'string' ? sanitizedPayload.correlationId : undefined),
        idempotencyKey,
        sourceContext: classified.sourceContext,
        summary: classified.summary,
        beforeState: beforeResult?.sanitized,
        afterState: afterResult?.sanitized,
        changedFields,
        payload: sanitizedPayload,
        redactedFields: allRedactedFields,
        isRestrictedSecurityEvent: classified.isRestrictedSecurityEvent,
        payloadHash,
        previousHash: this.lastBlockHash,
        blockHash,
        hash: blockHash
      };

      this.auditJournal.push(entry);
      this.auditByEventId.set(eventId, entry);
      if (idempotencyKey) {
        this.auditIdempotencyMap.set(idempotencyKey, entry);
      }
      this.lastBlockHash = blockHash;

      // 5. Notify registered security monitoring listeners
      if (!options?.skipSecurityEvaluation && this.auditListeners.length > 0) {
        for (const listener of this.auditListeners) {
          try {
            listener(entry);
          } catch {
            this.auditProcessingFailures += 1;
          }
        }
      }

      return structuredClone(entry);
    } catch (err) {
      this.auditProcessingFailures += 1;
      throw err;
    }
  }

  private classifyAuditMetadata(
    recordType: string,
    recordId: string,
    p: Record<string, unknown>,
    options?: RecordAuditOptions
  ): {
    eventType: string;
    category: AuditEventCategory;
    actorUserId: string;
    actorPartyId?: string;
    actorName?: string;
    actorRole?: string;
    actorType: AuditActorType;
    organizationId?: string;
    projectId?: string;
    targetEntityType: string;
    targetEntityId: string;
    targetReferenceCode?: string;
    targetDestinationUrl?: string;
    action: string;
    outcome: AuditActionOutcome;
    sourceContext: string;
    summary: string;
    isRestrictedSecurityEvent: boolean;
  } {
    const rtUpper = recordType.toUpperCase();
    let category: AuditEventCategory = options?.category || 'SYSTEM_CONFIGURATION';
    let eventType = options?.eventType || recordType;
    let action = options?.action || (typeof p.action === 'string' ? p.action : 'RECORD_CHANGE');
    let outcome: AuditActionOutcome = options?.outcome || 'SUCCESS';
    let targetEntityType = options?.targetEntityType || recordType.split('.')[0].toUpperCase();
    let targetEntityId = options?.targetEntityId || recordId;
    let targetDestinationUrl = options?.targetDestinationUrl;
    let sourceContext = options?.sourceContext || 'PLATFORM_SERVICE';
    let isRestrictedSecurityEvent = options?.isRestrictedSecurityEvent ?? false;

    // Infer actor fields
    let actorUserId =
      options?.actorUserId ||
      (typeof p.actorUserId === 'string' ? p.actorUserId : undefined) ||
      (typeof p.performedBy === 'string' ? p.performedBy : undefined) ||
      (typeof p.changedBy === 'string' ? p.changedBy : undefined) ||
      (typeof p.createdByUserId === 'string' ? p.createdByUserId : undefined) ||
      (typeof p.recordedByUserId === 'string' ? p.recordedByUserId : undefined) ||
      (typeof p.requesterUserId === 'string' ? p.requesterUserId : undefined) ||
      (typeof p.userId === 'string' && !recordType.startsWith('User') ? p.userId : undefined) ||
      'SYSTEM';

    let actorPartyId =
      options?.actorPartyId ||
      (typeof p.actorPartyId === 'string' ? p.actorPartyId : undefined) ||
      (typeof p.createdByPartyId === 'string' ? p.createdByPartyId : undefined) ||
      (typeof p.capturedByPartyId === 'string' ? p.capturedByPartyId : undefined) ||
      (typeof p.requestedByPartyId === 'string' ? p.requestedByPartyId : undefined) ||
      (typeof p.partyId === 'string' ? p.partyId : undefined);

    // Special handling for AUTH_DENIED and User.* events where recordId is the actorUserId
    if (recordType === 'AUTH_DENIED') {
      category = 'ROLE_PERMISSION_ACCESS';
      eventType = 'AUTH_DENIED';
      action = 'ACCESS_DENIED';
      outcome = 'DENIED';
      actorUserId = options?.actorUserId || recordId || '__unknown__';
      targetEntityType = String(p.resource || 'RESOURCE').toUpperCase();
      targetEntityId = String(
        p.targetPartyId || p.targetOrganizationId || p.targetProjectId || p.resource || recordId
      );
      sourceContext = 'AUTHORIZATION_ENGINE';
      isRestrictedSecurityEvent = true;
    } else if (
      rtUpper.startsWith('USER.LOGIN') ||
      rtUpper.startsWith('USER.LOGGED') ||
      rtUpper.startsWith('USER.ACCOUNTLOCKED') ||
      rtUpper.startsWith('USER.PASSWORD') ||
      rtUpper.startsWith('USER.REVOKED') ||
      rtUpper.startsWith('OTP.') ||
      rtUpper.startsWith('SESSION.') ||
      rtUpper.startsWith('PASSWORDRECOVERY.') ||
      rtUpper.startsWith('SECURITY.')
    ) {
      category = 'AUTHENTICATION_SESSION';
      sourceContext = 'AUTH_SERVICE';
      if (recordType.startsWith('User.') || recordType.startsWith('Session.') || recordType.startsWith('Security.') || recordType.startsWith('PasswordRecovery.')) {
        if (!options?.actorUserId && recordId && !recordId.startsWith('otp_')) {
          actorUserId = recordId;
        }
      } else if (typeof p.userId === 'string') {
        actorUserId = p.userId;
      }
      if (/FAILURE|FAILED|LOCKED|EXPIRED|IDLETIMEOUT|INVALID/i.test(recordType)) {
        outcome = options?.outcome || 'FAILURE';
        action = recordType.includes('LoginFailure')
          ? 'LOGIN_FAILURE'
          : recordType.includes('Invalid')
            ? 'INVALID_SESSION_TOKEN'
            : 'AUTH_FAILURE';
        isRestrictedSecurityEvent = true;
      } else if (recordType === 'User.LoggedIn') {
        action = 'LOGIN';
      } else if (recordType === 'User.LoggedOut') {
        action = 'LOGOUT';
      } else if (recordType.includes('Password')) {
        action = 'PASSWORD_CHANGE';
        isRestrictedSecurityEvent = true;
      }
      targetEntityType = 'USER_ACCOUNT';
      targetDestinationUrl = '/admin/users';
    } else if (
      rtUpper.startsWith('USER') ||
      rtUpper === 'PARTY' ||
      rtUpper === 'PERSON' ||
      rtUpper.startsWith('PROFILE.')
    ) {
      if (p.action === 'UPDATE_ROLES' || options?.action === 'ROLE_CHANGE') {
        category = 'ROLE_PERMISSION_ACCESS';
        eventType = options?.eventType || 'Role.Updated';
        action = 'ROLE_CHANGE';
        sourceContext = 'ADMIN_SERVICE';
        isRestrictedSecurityEvent = true;
      } else {
        category = 'USER_ACCOUNT_PROFILE';
        sourceContext = 'IDENTITY_PROFILE_SERVICE';
        if (recordType === 'User.Registered') {
          actorUserId = recordId;
          action = 'REGISTER_ACCOUNT';
        } else if (recordType === 'User.StatusChanged') {
          action = 'ACCOUNT_STATUS_CHANGE';
          isRestrictedSecurityEvent = true;
        }
      }
      targetDestinationUrl = '/admin/users';
    } else if (
      rtUpper.includes('ORGANIZATION') ||
      rtUpper.includes('ORGMEMBER') ||
      rtUpper.includes('INVITATION') ||
      rtUpper.includes('PROJECT') ||
      rtUpper.includes('GEOSCOPE')
    ) {
      category = 'ORGANIZATION_PROJECT';
      sourceContext = 'ORGANIZATION_PROJECT_SERVICE';
      targetDestinationUrl = rtUpper.includes('PROJECT') ? '/projects' : '/organization';
    } else if (
      rtUpper.includes('PARTICIPANT') ||
      rtUpper.includes('FARM') ||
      rtUpper.includes('FIELD') ||
      rtUpper.includes('CROPCYCLE') ||
      rtUpper.includes('AGRONOMIC')
    ) {
      category = 'AGRICULTURE_PRODUCTION';
      sourceContext = 'AGRICULTURE_PRODUCTION_SERVICE';
      targetDestinationUrl = rtUpper.includes('FARM')
        ? '/farms'
        : rtUpper.includes('FIELD')
          ? '/field-operations'
          : rtUpper.includes('PARTICIPANT')
            ? '/participants'
            : '/production';
    } else if (rtUpper.includes('HARVEST') || rtUpper.includes('COMMODITY') || rtUpper.includes('LOT')) {
      category = 'HARVEST_COMMODITY_LOT';
      sourceContext = 'HARVEST_LOT_SERVICE';
      targetDestinationUrl = '/commodities';
    } else if (
      rtUpper.includes('MARKETPLACE') ||
      rtUpper.includes('LISTING') ||
      rtUpper.includes('CONTRACT') ||
      rtUpper.includes('VENDOR') ||
      rtUpper.includes('BUYER') ||
      rtUpper.includes('PRICEFEED')
    ) {
      category = 'MARKETPLACE_VENDOR_BUYER';
      sourceContext = 'MARKETPLACE_SERVICE';
      targetDestinationUrl = '/marketplace';
    } else if (
      rtUpper.includes('PROCUREMENT') ||
      rtUpper.includes('QUOTATION') ||
      rtUpper.includes('AWARD') ||
      rtUpper.includes('WAREHOUSE') ||
      rtUpper.includes('STORAGEBIN') ||
      rtUpper.includes('RECEIVING')
    ) {
      category = 'PROCUREMENT_WAREHOUSE';
      sourceContext = 'PROCUREMENT_WAREHOUSE_SERVICE';
      targetDestinationUrl = rtUpper.includes('WAREHOUSE') ? '/warehouses' : '/procurement';
    } else if (
      rtUpper.includes('INVENTORY') ||
      rtUpper.includes('STOCK') ||
      rtUpper.includes('CYCLECOUNT') ||
      rtUpper.includes('DISPATCH')
    ) {
      category = 'INVENTORY_ADJUSTMENT';
      sourceContext = 'INVENTORY_LEDGER_SERVICE';
      targetDestinationUrl = '/inventory';
    } else if (rtUpper.includes('QUALITY') || rtUpper.includes('INSPECTION') || rtUpper.includes('GRADING')) {
      category = 'QUALITY_GRADING';
      sourceContext = 'QUALITY_CONTROL_SERVICE';
      targetDestinationUrl = '/quality';
    } else if (
      rtUpper.includes('ORDER') ||
      rtUpper.includes('SHIPMENT') ||
      rtUpper.includes('LOGISTICS') ||
      rtUpper.includes('WAYBILL') ||
      rtUpper.includes('DELIVERY') ||
      rtUpper.includes('TRANSPORTER') ||
      rtUpper.includes('VEHICLE') ||
      rtUpper.includes('DRIVER') ||
      rtUpper.includes('TRACKING')
    ) {
      category = 'ORDER_LOGISTICS_DELIVERY';
      sourceContext = rtUpper.includes('ORDER') ? 'ORDER_SERVICE' : 'LOGISTICS_SERVICE';
      targetDestinationUrl = rtUpper.includes('ORDER') ? '/orders' : '/logistics';
    } else if (
      rtUpper.includes('PAYMENT') ||
      rtUpper.includes('WALLET') ||
      rtUpper.includes('SETTLEMENT') ||
      rtUpper.includes('RECONCILIATION') ||
      rtUpper.includes('FINANCE') ||
      rtUpper.includes('FINANCIAL') ||
      rtUpper.includes('FEE') ||
      rtUpper.includes('COMMISSION') ||
      rtUpper.includes('WEBHOOK')
    ) {
      category = 'PAYMENT_SETTLEMENT_FINANCE';
      sourceContext = 'FINANCE_TREASURY_SERVICE';
      targetDestinationUrl = rtUpper.includes('PAYMENT')
        ? '/payments'
        : rtUpper.includes('SETTLEMENT')
          ? '/settlements'
          : '/finance';
    } else if (
      rtUpper.includes('FINANCING') ||
      rtUpper.includes('FUNDING') ||
      rtUpper.includes('DISBURSEMENT') ||
      rtUpper.includes('FRI')
    ) {
      category = 'FINANCING_GRANTS';
      sourceContext = 'FINANCING_SERVICE';
      targetDestinationUrl = '/financing';
    } else if (
      rtUpper.includes('DOCUMENT') ||
      rtUpper.includes('COMPLIANCE') ||
      rtUpper.includes('APPROVAL') ||
      rtUpper.includes('WORKFLOW')
    ) {
      category = 'DOCUMENT_COMPLIANCE_APPROVAL';
      sourceContext = 'COMPLIANCE_APPROVAL_SERVICE';
      targetDestinationUrl = '/approvals';
    } else if (rtUpper.includes('SUPPORT') || rtUpper.includes('TICKET')) {
      category = 'CUSTOMER_CARE_SUPPORT';
      sourceContext = 'CUSTOMER_CARE_SERVICE';
      targetDestinationUrl = '/support';
    } else if (rtUpper.includes('REPORT') || rtUpper.includes('ANALYTICS') || rtUpper.includes('EXPORT') || rtUpper.includes('INSIGHT')) {
      category = 'REPORTING_EXPORT';
      sourceContext = 'REPORTING_ANALYTICS_SERVICE';
      if (rtUpper.includes('EXPORT')) action = 'EXPORT';
      targetDestinationUrl = '/analytics';
    } else if (
      rtUpper.includes('NOTIFICATION') ||
      rtUpper.includes('COMMUNICATION') ||
      rtUpper.includes('ANNOUNCEMENT') ||
      rtUpper.includes('TEMPLATE')
    ) {
      category = 'COMMUNICATION_NOTIFICATION';
      sourceContext = 'NOTIFICATION_COMMUNICATION_SERVICE';
      targetDestinationUrl = '/notifications';
    } else if (rtUpper.includes('SECURITYALERT') || rtUpper.includes('SECURITYRULE') || rtUpper.includes('SECURITY.')) {
      category = 'SECURITY_MONITORING_ALERT';
      sourceContext = 'SECURITY_MONITORING_SERVICE';
      isRestrictedSecurityEvent = true;
      targetDestinationUrl = '/admin/security';
    } else if (rtUpper.includes('RETENTION') || rtUpper.includes('CONFIG') || rtUpper.includes('AUDIT')) {
      category = 'SYSTEM_CONFIGURATION';
      sourceContext = 'SYSTEM_ADMIN_SERVICE';
      isRestrictedSecurityEvent = true;
      targetDestinationUrl = '/admin/audit';
    } else if (rtUpper.includes('BACKGROUNDJOB') || rtUpper.includes('SCHEDULEDTASK')) {
      category = 'SYSTEM_ADMIN_CONFIGURATION';
      sourceContext = 'BACKGROUND_JOBS_WORKFLOW_SERVICE';
      targetDestinationUrl = '/admin/jobs';
    }

    if (options?.category) category = options.category;
    if (options?.action) action = options.action;
    if (options?.outcome) outcome = options.outcome;
    if (options?.sourceContext) sourceContext = options.sourceContext;
    if (options?.isRestrictedSecurityEvent !== undefined) {
      isRestrictedSecurityEvent = options.isRestrictedSecurityEvent;
    }

    // Resolve actor user/party details if available in repository
    const userObj = actorUserId && actorUserId !== 'SYSTEM' && actorUserId !== '__unknown__'
      ? this.users.get(actorUserId)
      : undefined;
    if (userObj && !actorPartyId) {
      actorPartyId = userObj.partyId;
    }
    const partyObj = actorPartyId ? this.parties.get(actorPartyId) : undefined;
    const actorName =
      options?.actorName ||
      (userObj ? `${userObj.firstName} ${userObj.lastName}`.trim() : undefined) ||
      partyObj?.legalName ||
      (actorUserId === 'SYSTEM' ? 'MATIP Automated System Process' : actorUserId);

    const actorRole =
      options?.actorRole ||
      (Array.isArray(p.roles) && p.roles.length > 0 ? String(p.roles[0]) : undefined) ||
      (typeof p.role === 'string' ? p.role : undefined) ||
      (partyObj?.roles?.[0] ? String(partyObj.roles[0]) : undefined);

    const actorType: AuditActorType =
      options?.actorType ||
      (actorUserId === 'SYSTEM'
        ? 'SYSTEM'
        : rtUpper.includes('WEBHOOK') || rtUpper.includes('PROVIDER')
          ? 'INTEGRATION'
          : 'USER');

    // Infer organizationId and projectId from options, payload, or actor
    let organizationId =
      options?.organizationId ||
      (typeof p.targetOrganizationId === 'string' ? p.targetOrganizationId : undefined) ||
      (typeof p.organizationId === 'string' ? p.organizationId : undefined) ||
      (typeof p.primaryOrganizationId === 'string' ? p.primaryOrganizationId : undefined) ||
      (userObj as any)?.organizationId;

    if (!organizationId && recordType === 'Organization') {
      organizationId = recordId;
    }

    let projectId =
      options?.projectId ||
      (typeof p.targetProjectId === 'string' ? p.targetProjectId : undefined) ||
      (typeof p.projectId === 'string' ? p.projectId : undefined);

    if (!projectId && recordType === 'Project') {
      projectId = recordId;
      if (!organizationId && typeof p.organizationId === 'string') {
        organizationId = p.organizationId;
      }
    }

    const targetReferenceCode =
      options?.targetReferenceCode ||
      (typeof p.orderNumber === 'string' ? p.orderNumber : undefined) ||
      (typeof p.ticketNumber === 'string' ? p.ticketNumber : undefined) ||
      (typeof p.ticketSerial === 'string' ? p.ticketSerial : undefined) ||
      (typeof p.lotCode === 'string' ? p.lotCode : undefined) ||
      (typeof p.shipmentNumber === 'string' ? p.shipmentNumber : undefined) ||
      (typeof p.alertNumber === 'string' ? p.alertNumber : undefined);

    // Construct a clear, safe summary
    let summary = options?.summary || '';
    if (!summary) {
      if (recordType === 'AUTH_DENIED') {
        summary = `Unauthorized access attempt (${p.action || 'access'}) on '${p.resource || 'resource'}' denied: ${p.reason || 'Insufficient permissions'}`;
      } else if (recordType === 'User.LoginFailure') {
        summary = `Authentication failure for '${p.email || recordId}': ${p.reason || 'Invalid credentials'}`;
      } else if (recordType === 'User.LoggedIn') {
        summary = `User '${p.email || actorName}' authenticated and established an active session`;
      } else if (recordType === 'User.LoggedOut') {
        summary = `User '${actorName}' signed out and terminated session`;
      } else if (p.action === 'UPDATE_ROLES') {
        summary = `Roles updated for party '${recordId}' to [${Array.isArray(p.newRoles) ? p.newRoles.join(', ') : ''}] by ${actorUserId}`;
      } else if (typeof p.status === 'string' || typeof p.orderStatus === 'string' || typeof p.ticketStatus === 'string') {
        const st = p.status || p.orderStatus || p.ticketStatus;
        summary = `${recordType} (${targetReferenceCode || recordId}) recorded with status '${st}'`;
      } else {
        summary = `${recordType} action '${action}' recorded on target '${targetReferenceCode || recordId}' (${outcome})`;
      }
    }

    return {
      eventType,
      category,
      actorUserId,
      actorPartyId,
      actorName,
      actorRole,
      actorType,
      organizationId,
      projectId,
      targetEntityType,
      targetEntityId,
      targetReferenceCode,
      targetDestinationUrl,
      action,
      outcome,
      sourceContext,
      summary,
      isRestrictedSecurityEvent
    };
  }

  public getAuditJournalLength(): number {
    return this.auditJournal.length;
  }

  public getAuditEventById(eventId: string): AuditTrailEvent | undefined {
    const found = this.auditByEventId.get(eventId);
    return found ? structuredClone(found) : undefined;
  }

  /** Read-only query over the hash-chained audit journal (returns defensive clones). */
  public getAuditEntries(filter: { recordTypePrefix?: string; recordId?: string } = {}): AuditJournalEntry[] {
    return this.auditJournal
      .filter(
        e =>
          (!filter.recordTypePrefix || e.recordType.startsWith(filter.recordTypePrefix)) &&
          (!filter.recordId || e.recordId === filter.recordId)
      )
      .map(e => structuredClone(e));
  }

  public verifyAuditJournalDetailed(): AuditIntegrityVerificationResult {
    const genesisHash = '0'.repeat(64);
    let prevHash = genesisHash;
    let verifiedBlocks = 0;

    for (let i = 0; i < this.auditJournal.length; i++) {
      const block = this.auditJournal[i];
      if (block.sequenceIndex !== i) {
        return {
          valid: false,
          mechanism: 'SHA256_HASH_CHAIN_APPEND_ONLY_IN_MEMORY',
          guaranteeDescription:
            'SHA-256 cryptographic hash chain linking each event payload and predecessor block hash in the append-only in-memory repository journal.',
          totalBlocks: this.auditJournal.length,
          verifiedBlocks,
          genesisHash,
          headBlockHash: this.lastBlockHash,
          brokenAtSequence: i,
          failureReason: `Sequence index mismatch at position ${i}: found ${block.sequenceIndex}`,
          verifiedAt: new Date().toISOString()
        };
      }

      if (block.previousHash !== prevHash) {
        return {
          valid: false,
          mechanism: 'SHA256_HASH_CHAIN_APPEND_ONLY_IN_MEMORY',
          guaranteeDescription:
            'SHA-256 cryptographic hash chain linking each event payload and predecessor block hash in the append-only in-memory repository journal.',
          totalBlocks: this.auditJournal.length,
          verifiedBlocks,
          genesisHash,
          headBlockHash: this.lastBlockHash,
          brokenAtSequence: i,
          failureReason: `Previous hash link broken at sequence ${i}`,
          verifiedAt: new Date().toISOString()
        };
      }

      const recomputedPayloadHash = crypto
        .createHash('sha256')
        .update(JSON.stringify(block.payload))
        .digest('hex');
      if (block.payloadHash !== recomputedPayloadHash) {
        return {
          valid: false,
          mechanism: 'SHA256_HASH_CHAIN_APPEND_ONLY_IN_MEMORY',
          guaranteeDescription:
            'SHA-256 cryptographic hash chain linking each event payload and predecessor block hash in the append-only in-memory repository journal.',
          totalBlocks: this.auditJournal.length,
          verifiedBlocks,
          genesisHash,
          headBlockHash: this.lastBlockHash,
          brokenAtSequence: i,
          failureReason: `Payload hash mismatch at sequence ${i} (payload was modified after recording)`,
          verifiedAt: new Date().toISOString()
        };
      }

      const blockPayload = `${block.sequenceIndex}:${block.recordType}:${block.recordId}:${block.payloadHash}:${prevHash}`;
      const expectedHash = crypto.createHash('sha256').update(blockPayload).digest('hex');

      if (block.blockHash !== expectedHash) {
        return {
          valid: false,
          mechanism: 'SHA256_HASH_CHAIN_APPEND_ONLY_IN_MEMORY',
          guaranteeDescription:
            'SHA-256 cryptographic hash chain linking each event payload and predecessor block hash in the append-only in-memory repository journal.',
          totalBlocks: this.auditJournal.length,
          verifiedBlocks,
          genesisHash,
          headBlockHash: this.lastBlockHash,
          brokenAtSequence: i,
          failureReason: `Block hash mismatch at sequence ${i}`,
          verifiedAt: new Date().toISOString()
        };
      }

      prevHash = expectedHash;
      verifiedBlocks += 1;
    }

    if (prevHash !== this.lastBlockHash) {
      return {
        valid: false,
        mechanism: 'SHA256_HASH_CHAIN_APPEND_ONLY_IN_MEMORY',
        guaranteeDescription:
          'SHA-256 cryptographic hash chain linking each event payload and predecessor block hash in the append-only in-memory repository journal.',
        totalBlocks: this.auditJournal.length,
        verifiedBlocks,
        genesisHash,
        headBlockHash: this.lastBlockHash,
        brokenAtSequence: this.auditJournal.length - 1,
        failureReason: 'Head block hash does not match terminal chain hash (possible truncation)',
        verifiedAt: new Date().toISOString()
      };
    }

    return {
      valid: true,
      mechanism: 'SHA256_HASH_CHAIN_APPEND_ONLY_IN_MEMORY',
      guaranteeDescription:
        'SHA-256 cryptographic hash chain linking each event payload and predecessor block hash in the append-only in-memory repository journal. Protects against ordinary application-level mutation; production persistence requires write-once external log shipping.',
      totalBlocks: this.auditJournal.length,
      verifiedBlocks,
      genesisHash,
      headBlockHash: this.lastBlockHash,
      verifiedAt: new Date().toISOString()
    };
  }

  public verifyAuditJournalIntegrity(): boolean {
    return this.verifyAuditJournalDetailed().valid;
  }

  public getAuditJournal(): AuditJournalEntry[] {
    return this.auditJournal.map(e => structuredClone(e));
  }

  // ── MODULE 37: SECURITY ALERTS, RULES & RETENTION POLICIES ──

  public saveSecurityAlert(alert: SecurityAlert, skipAudit = false): SecurityAlert {
    this.securityAlerts.set(alert.alertId, structuredClone(alert));
    if (!skipAudit) {
      this.recordAudit('SecurityAlert', alert.alertId, alert, {
        category: 'SECURITY_MONITORING_ALERT',
        isRestrictedSecurityEvent: true,
        skipSecurityEvaluation: true
      });
    }
    return structuredClone(alert);
  }

  public getSecurityAlert(alertId: string): SecurityAlert | undefined {
    const a = this.securityAlerts.get(alertId);
    return a ? structuredClone(a) : undefined;
  }

  public getAllSecurityAlerts(): SecurityAlert[] {
    return Array.from(this.securityAlerts.values()).map(a => structuredClone(a));
  }

  public saveSecurityRule(rule: SecuritySignalRuleConfig, skipAudit = false): SecuritySignalRuleConfig {
    this.securityRules.set(rule.ruleCode, structuredClone(rule));
    if (!skipAudit) {
      this.recordAudit('SecurityRule', rule.ruleCode, rule, {
        category: 'SYSTEM_CONFIGURATION',
        action: 'SECURITY_CONFIG_CHANGE',
        isRestrictedSecurityEvent: true
      });
    }
    return structuredClone(rule);
  }

  public getSecurityRule(ruleCode: SecuritySignalRuleCode): SecuritySignalRuleConfig | undefined {
    const r = this.securityRules.get(ruleCode);
    return r ? structuredClone(r) : undefined;
  }

  public getAllSecurityRules(): SecuritySignalRuleConfig[] {
    return Array.from(this.securityRules.values()).map(r => structuredClone(r));
  }

  public saveAuditRetentionPolicy(policy: AuditRetentionPolicy, skipAudit = false): AuditRetentionPolicy {
    this.auditRetentionPolicies.set(policy.category, structuredClone(policy));
    if (!skipAudit) {
      this.recordAudit('AuditRetentionPolicy', policy.policyId, policy, {
        category: 'SYSTEM_CONFIGURATION',
        action: 'RETENTION_POLICY_UPDATED',
        isRestrictedSecurityEvent: true
      });
    }
    return structuredClone(policy);
  }

  public getAuditRetentionPolicy(category: AuditEventCategory): AuditRetentionPolicy | undefined {
    const p = this.auditRetentionPolicies.get(category);
    return p ? structuredClone(p) : undefined;
  }

  public getAllAuditRetentionPolicies(): AuditRetentionPolicy[] {
    return Array.from(this.auditRetentionPolicies.values()).map(p => structuredClone(p));
  }


  private runtimePersistencePath: string | null = null;

  private vendorSubscriptionPolicy: {
    tierName?: string;
    monthlyFeeNgn: number;
    annualFeeNgn: number;
    annualDiscountPercent: number;
    platformMarkupPercent: number;
    freePromotionEnabled: boolean;
    freePromotionEndDate: string;
    freePromotionDaysLeft: number;
    maxProductsPerVendor: number;
    updatedAt: string;
    updatedByUserId?: string;
  } = {
    tierName: 'Standard Vendor Listing',
    monthlyFeeNgn: 1000,
    annualFeeNgn: 8400,
    annualDiscountPercent: 30,
    platformMarkupPercent: 5,
    freePromotionEnabled: true,
    freePromotionEndDate: '1/13/2027',
    freePromotionDaysLeft: 88,
    maxProductsPerVendor: 100,
    updatedAt: new Date().toISOString(),
    updatedByUserId: 'SYSTEM'
  };

  private organizationSubscriptionPolicy: {
    tierName: string;
    monthlyFeeNgn: number;
    annualFeeNgn: number;
    annualDiscountPercent: number;
    platformMarkupPercent: number;
    freePromotionEnabled: boolean;
    freePromotionEndDate: string;
    freePromotionDaysLeft: number;
    maxEnrolledFarmers: number;
    maxStaffSeats: number;
    updatedAt: string;
    updatedByUserId?: string;
  } = {
    tierName: 'Enterprise Agribusiness & Outgrower',
    monthlyFeeNgn: 15000,
    annualFeeNgn: 126000,
    annualDiscountPercent: 30,
    platformMarkupPercent: 3,
    freePromotionEnabled: false,
    freePromotionEndDate: '12/31/2026',
    freePromotionDaysLeft: 120,
    maxEnrolledFarmers: 500,
    maxStaffSeats: 10,
    updatedAt: new Date().toISOString(),
    updatedByUserId: 'SYSTEM'
  };

  public getAllEnrolledFarmers(): any[] {
    const storeMap = (this as any).vendorEnrolledFarmers as Map<string, any> | undefined;
    return storeMap ? Array.from(storeMap.values()) : [];
  }

  public getVendorSubscriptionPolicy() {
    return structuredClone(this.vendorSubscriptionPolicy);
  }

  public updateVendorSubscriptionPolicy(
    updates: Partial<{
      monthlyFeeNgn: number;
      annualFeeNgn: number;
      annualDiscountPercent: number;
      platformMarkupPercent: number;
      freePromotionEnabled: boolean;
      freePromotionEndDate: string;
      freePromotionDaysLeft: number;
      maxProductsPerVendor: number;
    }>,
    actorUserId = 'SYSTEM'
  ) {
    const beforeState = structuredClone(this.vendorSubscriptionPolicy);
    const next = { ...this.vendorSubscriptionPolicy };

    if (updates.monthlyFeeNgn !== undefined) {
      const val = Number(updates.monthlyFeeNgn);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error('Monthly subscription fee must be a non-negative number.');
      }
      next.monthlyFeeNgn = Math.round(val);
    }

    if (updates.annualDiscountPercent !== undefined) {
      const val = Number(updates.annualDiscountPercent);
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        throw new Error('Annual discount percentage must be between 0 and 100.');
      }
      next.annualDiscountPercent = Number(val.toFixed(2));
    }

    if (updates.annualFeeNgn !== undefined) {
      const val = Number(updates.annualFeeNgn);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error('Annual subscription fee must be a non-negative number.');
      }
      next.annualFeeNgn = Math.round(val);
    } else if (updates.monthlyFeeNgn !== undefined || updates.annualDiscountPercent !== undefined) {
      next.annualFeeNgn = Math.round(next.monthlyFeeNgn * 12 * (1 - next.annualDiscountPercent / 100));
    }

    if (updates.platformMarkupPercent !== undefined) {
      const val = Number(updates.platformMarkupPercent);
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        throw new Error('Platform markup percentage must be between 0 and 100.');
      }
      next.platformMarkupPercent = Number(val.toFixed(2));
    }

    if (updates.freePromotionEnabled !== undefined) {
      next.freePromotionEnabled = Boolean(updates.freePromotionEnabled);
    }

    if (updates.freePromotionEndDate !== undefined && String(updates.freePromotionEndDate).trim()) {
      next.freePromotionEndDate = String(updates.freePromotionEndDate).trim();
    }

    if (updates.freePromotionDaysLeft !== undefined) {
      const val = Number(updates.freePromotionDaysLeft);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error('Promotion days remaining must be a non-negative number.');
      }
      next.freePromotionDaysLeft = Math.round(val);
    }

    if (updates.maxProductsPerVendor !== undefined) {
      const val = Number(updates.maxProductsPerVendor);
      if (!Number.isFinite(val) || val < 1) {
        throw new Error('Maximum products per vendor must be at least 1.');
      }
      next.maxProductsPerVendor = Math.round(val);
    }

    next.updatedAt = new Date().toISOString();
    next.updatedByUserId = actorUserId;
    this.vendorSubscriptionPolicy = next;

    this.recordAudit('VendorSubscriptionPolicy.Updated', 'vendor_subscription_policy', next, {
      actorUserId,
      beforeState,
      afterState: next,
      category: 'SYSTEM_CONFIGURATION',
      action: 'UPDATE_VENDOR_SUBSCRIPTION_POLICY',
      summary: `Super Admin (${actorUserId}) updated Vendor Subscription Policy: Monthly=₦${next.monthlyFeeNgn}, Annual=₦${next.annualFeeNgn}, Markup=${next.platformMarkupPercent}%, FreePromo=${next.freePromotionEnabled} (${next.freePromotionEndDate})`
    });

    this.flushRuntimePersistence();
    return structuredClone(this.vendorSubscriptionPolicy);
  }

  public getOrganizationSubscriptionPolicy() {
    return structuredClone(this.organizationSubscriptionPolicy);
  }

  public updateOrganizationSubscriptionPolicy(
    updates: Partial<{
      tierName: string;
      monthlyFeeNgn: number;
      annualFeeNgn: number;
      annualDiscountPercent: number;
      platformMarkupPercent: number;
      freePromotionEnabled: boolean;
      freePromotionEndDate: string;
      freePromotionDaysLeft: number;
      maxEnrolledFarmers: number;
      maxStaffSeats: number;
    }>,
    actorUserId = 'SYSTEM'
  ) {
    const beforeState = structuredClone(this.organizationSubscriptionPolicy);
    const next = { ...this.organizationSubscriptionPolicy };

    if (updates.tierName !== undefined && String(updates.tierName).trim()) {
      next.tierName = String(updates.tierName).trim();
    }

    if (updates.monthlyFeeNgn !== undefined) {
      const val = Number(updates.monthlyFeeNgn);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error('Monthly subscription fee must be a non-negative number.');
      }
      next.monthlyFeeNgn = Math.round(val);
    }

    if (updates.annualDiscountPercent !== undefined) {
      const val = Number(updates.annualDiscountPercent);
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        throw new Error('Annual discount percentage must be between 0 and 100.');
      }
      next.annualDiscountPercent = Number(val.toFixed(2));
    }

    if (updates.annualFeeNgn !== undefined) {
      const val = Number(updates.annualFeeNgn);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error('Annual subscription fee must be a non-negative number.');
      }
      next.annualFeeNgn = Math.round(val);
    } else if (updates.monthlyFeeNgn !== undefined || updates.annualDiscountPercent !== undefined) {
      next.annualFeeNgn = Math.round(next.monthlyFeeNgn * 12 * (1 - next.annualDiscountPercent / 100));
    }

    if (updates.platformMarkupPercent !== undefined) {
      const val = Number(updates.platformMarkupPercent);
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        throw new Error('Platform markup percentage must be between 0 and 100.');
      }
      next.platformMarkupPercent = Number(val.toFixed(2));
    }

    if (updates.freePromotionEnabled !== undefined) {
      next.freePromotionEnabled = Boolean(updates.freePromotionEnabled);
    }

    if (updates.freePromotionEndDate !== undefined && String(updates.freePromotionEndDate).trim()) {
      next.freePromotionEndDate = String(updates.freePromotionEndDate).trim();
    }

    if (updates.freePromotionDaysLeft !== undefined) {
      const val = Number(updates.freePromotionDaysLeft);
      if (!Number.isFinite(val) || val < 0) {
        throw new Error('Promotion days remaining must be a non-negative number.');
      }
      next.freePromotionDaysLeft = Math.round(val);
    }

    if (updates.maxEnrolledFarmers !== undefined) {
      const val = Number(updates.maxEnrolledFarmers);
      if (!Number.isFinite(val) || val < 1) {
        throw new Error('Maximum enrolled farmers must be at least 1.');
      }
      next.maxEnrolledFarmers = Math.round(val);
    }

    if (updates.maxStaffSeats !== undefined) {
      const val = Number(updates.maxStaffSeats);
      if (!Number.isFinite(val) || val < 1) {
        throw new Error('Maximum staff seats must be at least 1.');
      }
      next.maxStaffSeats = Math.round(val);
    }

    next.updatedAt = new Date().toISOString();
    next.updatedByUserId = actorUserId;
    this.organizationSubscriptionPolicy = next;

    this.recordAudit('OrganizationSubscriptionPolicy.Updated', 'org_subscription_policy', next, {
      actorUserId,
      beforeState,
      afterState: next,
      category: 'SYSTEM_CONFIGURATION',
      action: 'UPDATE_ORGANIZATION_SUBSCRIPTION_POLICY',
      summary: `Super Admin (${actorUserId}) updated Organization Subscription Policy: Tier=${next.tierName}, Monthly=₦${next.monthlyFeeNgn}, Annual=₦${next.annualFeeNgn}, FarmersLimit=${next.maxEnrolledFarmers}, StaffSeats=${next.maxStaffSeats}, FreePromo=${next.freePromotionEnabled}`
    });

    this.flushRuntimePersistence();
    return structuredClone(this.organizationSubscriptionPolicy);
  }

  /**
   * Enables automatic runtime file persistence for user accounts, parties,
   * organizations, sessions, and orders so users remain logged in across refreshes and restarts.
   */
  public enableRuntimePersistence(filePath?: string): void {
    const resolvedPath = filePath || path.join(process.cwd(), 'data', 'runtime-auth-state.json');
    this.runtimePersistencePath = resolvedPath;

    try {
      if (fs.existsSync(resolvedPath)) {
        const raw = fs.readFileSync(resolvedPath, 'utf-8');
        const parsed = JSON.parse(raw || '{}');

        if (Array.isArray(parsed.parties)) {
          for (const p of parsed.parties) {
            if (p && p.partyId) this.parties.set(p.partyId, p);
          }
        }
        if (Array.isArray(parsed.persons)) {
          for (const p of parsed.persons) {
            if (p && p.personId) this.persons.set(p.personId, p);
          }
        }
        if (Array.isArray(parsed.participants)) {
          for (const p of parsed.participants) {
            if (p && p.participantId) this.participants.set(p.participantId, p);
          }
        }
        if (Array.isArray(parsed.organizations)) {
          for (const o of parsed.organizations) {
            if (o && o.organizationId) this.organizations.set(o.organizationId, o);
          }
        }
        if (Array.isArray(parsed.orgMembers)) {
          for (const m of parsed.orgMembers) {
            if (m && m.membershipId) this.orgMembers.set(m.membershipId, m);
          }
        }
        if (Array.isArray(parsed.users)) {
          for (const u of parsed.users) {
            if (u && u.userId) {
              if (u.accountStatus === 'UNVERIFIED') {
                u.accountStatus = 'ACTIVE';
              }
              if (!u.onboardingCompleted) {
                u.onboardingCompleted = true;
                u.onboardingStep = 'COMPLETED';
              }
              if (u.walletAccountNumber && /^\d{10}$/.test(u.walletAccountNumber) && u.partyId) {
                const owner = this.accountNumberOwner.get(u.walletAccountNumber);
                const partyExisting = this.findAccountNumberForParty(u.partyId);
                if (partyExisting) {
                  u.walletAccountNumber = partyExisting;
                } else if (!owner || owner === u.partyId) {
                  this.accountNumberOwner.set(u.walletAccountNumber, u.partyId);
                } else {
                  u.walletAccountNumber = undefined;
                }
              }
              if (!u.walletAccountNumber || !/^\d{10}$/.test(u.walletAccountNumber)) {
                u.walletAccountNumber = this.generateUniqueWalletAccountNumber(u.partyId || u.userId);
              }
              this.users.set(u.userId, u);
              if (u.email) this.userByEmail.set(u.email.toLowerCase(), u.userId);
              if (u.phoneNumber) this.userByPhone.set(u.phoneNumber, u.userId);
              if (u.googleId) this.userByGoogleId.set(u.googleId, u.userId);
            }
          }
        }
        if (Array.isArray(parsed.sessions)) {
          for (const s of parsed.sessions) {
            if (s && s.token) this.sessions.set(s.token, s);
          }
        }
        if (Array.isArray(parsed.orders)) {
          for (const ord of parsed.orders) {
            if (ord && ord.orderId) this.orders.set(ord.orderId, ord);
          }
        }
        if (Array.isArray(parsed.wallets)) {
          for (const w of parsed.wallets) {
            if (w && w.walletId) {
              this.ensureWalletAccountNumber(w);
              this.wallets.set(w.walletId, w);
            }
          }
        }
        if (Array.isArray(parsed.walletLedger)) {
          this.walletLedger = parsed.walletLedger;
        }
        if (Array.isArray(parsed.walletTransfers)) {
          for (const tr of parsed.walletTransfers) {
            if (tr && tr.transferId) {
              this.walletTransfers.set(tr.transferId, tr);
            }
          }
        }
        if (Array.isArray(parsed.marketplaceListings)) {
          for (const l of parsed.marketplaceListings) {
            if (l && l.listingId) this.marketplaceListings.set(l.listingId, l);
          }
        }
        if (Array.isArray(parsed.farms)) {
          for (const f of parsed.farms) {
            if (f && f.farmId) this.farms.set(f.farmId, f);
          }
        }
        if (Array.isArray(parsed.farmVerifications)) {
          for (const fv of parsed.farmVerifications) {
            if (fv && fv.verificationId) this.farmVerifications.set(fv.verificationId, fv);
          }
        }
        if (Array.isArray(parsed.commodityLots)) {
          for (const lot of parsed.commodityLots) {
            if (lot && lot.lotId) this.commodityLots.set(lot.lotId, lot);
          }
        }
        if (Array.isArray(parsed.supportTickets)) {
          for (const t of parsed.supportTickets) {
            if (t && t.ticketId) this.supportTickets.set(t.ticketId, t);
          }
        }
        if (Array.isArray(parsed.vendorEnrolledFarmers)) {
          if (!(this as any).vendorEnrolledFarmers) (this as any).vendorEnrolledFarmers = new Map<string, any>();
          for (const ef of parsed.vendorEnrolledFarmers) {
            if (ef && ef.enrollmentId) (this as any).vendorEnrolledFarmers.set(ef.enrollmentId, ef);
          }
        }
        if (parsed.vendorSubscriptionPolicy && typeof parsed.vendorSubscriptionPolicy === 'object') {
          this.vendorSubscriptionPolicy = {
            ...this.vendorSubscriptionPolicy,
            ...parsed.vendorSubscriptionPolicy
          };
        }
      }
    } catch {
      // Ignore corrupt or missing persistence file on initial load
    }

    this.flushRuntimePersistence();
  }

  public flushRuntimePersistence(): void {
    if (!this.runtimePersistencePath) return;
    try {
      const dir = path.dirname(this.runtimePersistencePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const snapshot = {
        updatedAt: new Date().toISOString(),
        parties: Array.from(this.parties.values()),
        persons: Array.from(this.persons.values()),
        participants: Array.from(this.participants.values()),
        organizations: Array.from(this.organizations.values()),
        orgMembers: Array.from(this.orgMembers.values()),
        users: Array.from(this.users.values()),
        sessions: Array.from(this.sessions.values()),
        orders: Array.from(this.orders.values()),
        wallets: Array.from(this.wallets.values()),
        walletLedger: this.walletLedger,
        walletTransfers: Array.from(this.walletTransfers.values()),
        marketplaceListings: Array.from(this.marketplaceListings.values()),
        farms: Array.from(this.farms.values()),
        farmVerifications: Array.from(this.farmVerifications.values()),
        commodityLots: Array.from(this.commodityLots.values()),
        supportTickets: Array.from(this.supportTickets.values()),
        vendorEnrolledFarmers: (this as any).vendorEnrolledFarmers ? Array.from((this as any).vendorEnrolledFarmers.values()) : [],
        vendorSubscriptionPolicy: this.vendorSubscriptionPolicy
      };
      fs.writeFileSync(this.runtimePersistencePath, JSON.stringify(snapshot, null, 2), 'utf-8');
    } catch {
      // Non-fatal if disk write fails
    }
  }

  // ============================================================
  // IDENTITY & PARTIES
  // ============================================================

  public saveParty(party: Party): Party {
    this.parties.set(party.partyId, party);
    this.recordAudit('Party', party.partyId, party);
    this.flushRuntimePersistence();
    return party;
  }
  public getParty(partyId: string): Party | undefined { return this.parties.get(partyId); }
  public getAllParties(): Party[] { return Array.from(this.parties.values()); }

  public savePerson(person: Person): Person {
    this.persons.set(person.personId, person);
    this.recordAudit('Person', person.personId, person);
    this.flushRuntimePersistence();
    return person;
  }
  public getPerson(personId: string): Person | undefined { return this.persons.get(personId); }
  public getPersonByPartyId(partyId: string): Person | undefined {
    return Array.from(this.persons.values()).find(p => p.partyId === partyId);
  }

  public saveOrganization(org: Organization): Organization {
    this.organizations.set(org.organizationId, org);
    this.recordAudit('Organization', org.organizationId, org);
    this.flushRuntimePersistence();
    return org;
  }
  public getOrganization(orgId: string): Organization | undefined { return this.organizations.get(orgId); }
  public listOrganizations(): Organization[] { return Array.from(this.organizations.values()); }
  public getAllOrganizations(): Organization[] { return Array.from(this.organizations.values()); }

  public saveOrgMember(member: OrganizationMember): OrganizationMember {
    this.orgMembers.set(member.membershipId, member);
    this.recordAudit('OrganizationMember', member.membershipId, member);
    this.flushRuntimePersistence();
    return member;
  }
  public getOrgMembers(orgId: string): OrganizationMember[] {
    return Array.from(this.orgMembers.values()).filter(m => m.organizationId === orgId);
  }
  public getAllOrgMembers(): OrganizationMember[] {
    return Array.from(this.orgMembers.values());
  }
  public getMembershipsForUser(userId: string): OrganizationMember[] {
    const user = this.users.get(userId);
    const personId = user?.personId || user?.partyId || userId;
    return Array.from(this.orgMembers.values()).filter(
      m => m.personId === personId || m.personId === userId || (user && m.personId === user.partyId)
    );
  }

  public saveProject(project: Project): Project {
    this.projects.set(project.projectId, project);
    this.recordAudit('Project', project.projectId, project);
    return project;
  }
  public getProject(projectId: string): Project | undefined { return this.projects.get(projectId); }
  public getAllProjects(): Project[] { return Array.from(this.projects.values()); }

  public saveGeographicScope(scope: GeographicScope): GeographicScope {
    this.geographicScopes.set(scope.scopeId, scope);
    return scope;
  }
  public getGeographicScope(scopeId: string): GeographicScope | undefined { return this.geographicScopes.get(scopeId); }

  public saveProjectParticipant(pp: ProjectParticipant): ProjectParticipant {
    this.projectParticipants.set(pp.enrollmentId, pp);
    return pp;
  }
  public getProjectParticipants(projectId: string): ProjectParticipant[] {
    return Array.from(this.projectParticipants.values()).filter(p => p.projectId === projectId);
  }

  public saveProjectMember(pm: ProjectMember): ProjectMember {
    this.projectMembers.set(pm.projectMembershipId, pm);
    this.recordAudit('ProjectMember', pm.projectMembershipId, pm);
    return pm;
  }
  public getProjectMember(projectMembershipId: string): ProjectMember | undefined {
    return this.projectMembers.get(projectMembershipId);
  }
  public getProjectMembers(projectId: string): ProjectMember[] {
    return Array.from(this.projectMembers.values()).filter(m => m.projectId === projectId);
  }
  public getUserProjectMemberships(personId: string): ProjectMember[] {
    return Array.from(this.projectMembers.values()).filter(m => m.personId === personId);
  }

  public saveParticipant(p: Participant): Participant {
    this.participants.set(p.participantId, p);
    this.recordAudit('Participant', p.participantId, p);
    this.flushRuntimePersistence();
    return p;
  }
  public getParticipant(participantId: string): Participant | undefined {
    return this.participants.get(participantId);
  }
  public getParticipantByPartyId(partyId: string): Participant | undefined {
    return Array.from(this.participants.values()).find(p => p.partyId === partyId);
  }
  public saveInvitation(inv: OrganizationInvitation): OrganizationInvitation {
    this.invitations.set(inv.invitationId, inv);
    this.invitationByToken.set(inv.invitationToken, inv.invitationId);
    this.recordAudit('OrganizationInvitation', inv.invitationId, inv);
    return inv;
  }
  public getInvitation(id: string): OrganizationInvitation | undefined { return this.invitations.get(id); }
  public getInvitationByToken(token: string): OrganizationInvitation | undefined {
    const id = this.invitationByToken.get(token);
    return id ? this.invitations.get(id) : undefined;
  }
  public updateInvitation(inv: OrganizationInvitation): OrganizationInvitation {
    return this.saveInvitation(inv);
  }

  // Transaction rollback cleanup helpers
  public deleteUser(userId: string): void {
    const user = this.users.get(userId);
    if (user) {
      this.userByEmail.delete(user.email.toLowerCase());
      this.userByPhone.delete(user.phoneNumber);
      if (user.googleId) this.userByGoogleId.delete(user.googleId);
      this.users.delete(userId);
      this.flushRuntimePersistence();
    }
  }
  public deleteParty(partyId: string): void { this.parties.delete(partyId); this.flushRuntimePersistence(); }
  public deletePerson(personId: string): void { this.persons.delete(personId); this.flushRuntimePersistence(); }
  public deleteParticipant(participantId: string): void { this.participants.delete(participantId); this.flushRuntimePersistence(); }

  // ============================================================
  // AUTH
  // ============================================================

  public saveUser(user: UserAccount): UserAccount {
    if (user.partyId) {
      const partyWallet = this.getWalletByPartyId(user.partyId);
      if (partyWallet?.accountNumber) {
        user.walletAccountNumber = partyWallet.accountNumber;
      } else if (!user.walletAccountNumber || this.accountNumberOwner.get(user.walletAccountNumber) !== user.partyId) {
        user.walletAccountNumber = this.generateUniqueWalletAccountNumber(user.partyId);
      }
    }
    this.users.set(user.userId, user);
    this.userByEmail.set(user.email.toLowerCase(), user.userId);
    this.userByPhone.set(user.phoneNumber, user.userId);
    if (user.googleId) {
      const existingGoogleUser = this.userByGoogleId.get(user.googleId);
      if (existingGoogleUser && existingGoogleUser !== user.userId) {
        throw new Error('This Google identity is already linked to another account.');
      }
      this.userByGoogleId.set(user.googleId, user.userId);
    }
    this.recordAudit('UserAccount', user.userId, {
      ...user,
      passwordHash: '[REDACTED]',
      salt: '[REDACTED]',
      transactionPinHash: user.transactionPinHash ? '[REDACTED]' : undefined,
      transactionPinSalt: user.transactionPinSalt ? '[REDACTED]' : undefined
    });
    this.flushRuntimePersistence();
    return user;
  }
  public getUser(userId: string): UserAccount | undefined { return this.users.get(userId); }
  public getUserByEmail(email: string): UserAccount | undefined {
    const id = this.userByEmail.get(email.toLowerCase());
    return id ? this.users.get(id) : undefined;
  }
  public getUserByPhone(phone: string): UserAccount | undefined {
    const id = this.userByPhone.get(phone);
    return id ? this.users.get(id) : undefined;
  }
  public getUserByGoogleId(googleId: string): UserAccount | undefined {
    const id = this.userByGoogleId.get(googleId);
    return id ? this.users.get(id) : undefined;
  }
  public getAllUsers(): UserAccount[] { return [...this.users.values()]; }
  public updateUser(user: UserAccount): UserAccount { return this.saveUser(user); }
  public getUserCount(): number { return this.users.size; }

  public saveOtp(otp: OtpRecord): OtpRecord {
    this.otps.set(otp.otpId, otp);
    return otp;
  }
  public getOtp(otpId: string): OtpRecord | undefined { return this.otps.get(otpId); }
  /**
   * Returns the most recent OTP for a user regardless of verified status.
   * This ensures resend cooldown persists even after a successful OTP verification.
   */
  public getLatestOtpForUser(userId: string): OtpRecord | undefined {
    return Array.from(this.otps.values())
      .filter(o => o.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  }
  public getActiveOtpForUser(userId: string): OtpRecord | undefined {
    return Array.from(this.otps.values())
      .filter(o => o.userId === userId && !o.verified && o.attemptsRemaining > 0 && new Date(o.expiresAt).getTime() > Date.now())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  }
  public updateOtp(otp: OtpRecord): OtpRecord { this.otps.set(otp.otpId, otp); return otp; }

  public saveResetToken(token: PasswordResetRecord): PasswordResetRecord {
    this.resetTokens.set(token.resetToken, token);
    return token;
  }
  public getResetToken(token: string): PasswordResetRecord | undefined { return this.resetTokens.get(token); }
  public updateResetToken(token: PasswordResetRecord): PasswordResetRecord {
    this.resetTokens.set(token.resetToken, token);
    return token;
  }

  // Backward-compat aliases used by auth-service
  public savePasswordReset(record: PasswordResetRecord): PasswordResetRecord { return this.saveResetToken(record); }
  public getPasswordReset(token: string): PasswordResetRecord | undefined { return this.getResetToken(token); }
  public updatePasswordReset(record: PasswordResetRecord): PasswordResetRecord { return this.updateResetToken(record); }

  // ============================================================
  // STAFF ASSIGNMENTS & RBAC (SUPER ADMIN)
  // ============================================================

  public assignStaffRole(
    userId: string,
    role: RoleCode,
    assignedByUserId: string,
    options?: { department?: string; permissions?: string[]; notes?: string }
  ): UserAccount {
    const user = this.getUser(userId);
    if (!user) throw new Error(`User with ID '${userId}' not found.`);

    const now = new Date().toISOString();
    const staffId = user.staffAssignment?.staffId || `STF-${role.substring(0, 2)}-${Math.floor(1000 + Math.random() * 9000)}`;

    const details = getStaffRoleDetails(role, staffId, options?.department);
    if (!details) {
      throw new Error(`Invalid staff role: '${role}'. Must be one of the 6 approved staff roles.`);
    }

    const previousRole = user.staffAssignment?.role;
    user.staffAssignment = {
      staffId,
      role,
      roleTitle: details.title,
      status: 'ACTIVE',
      department: options?.department || details.department,
      assignedByUserId,
      assignedAt: user.staffAssignment?.assignedAt || now,
      updatedAt: now,
      permissions: options?.permissions,
      notes: options?.notes
    };
    user.updatedAt = now;

    // Synchronize Party roles: ensure the assigned staff role is present and previous staff roles are removed
    const party = this.getParty(user.partyId);
    if (party) {
      const staffRoleSet = new Set(['FIELD_OFFICER', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'QUALITY_INSPECTOR', 'TRANSPORTER', 'FINANCIER', 'CUSTOMER_CARE']);
      const currentRoles = (party.roles || []).filter(r => !staffRoleSet.has(r));
      party.roles = Array.from(new Set([...currentRoles, role]));
      party.updatedAt = now;
      this.saveParty(party);
    }

    this.saveUser(user);
    this.recordAudit('Staff.RoleAssigned', user.userId, {
      userId: user.userId,
      email: user.email,
      staffId,
      role,
      roleTitle: details.title,
      previousRole,
      assignedByUserId,
      status: 'ACTIVE'
    });
    return user;
  }

  public updateStaffStatus(userId: string, status: 'ACTIVE' | 'INACTIVE', actorUserId: string): UserAccount {
    const user = this.getUser(userId);
    if (!user) throw new Error(`User with ID '${userId}' not found.`);
    if (!user.staffAssignment) throw new Error(`User '${userId}' has no staff assignment to update.`);

    const now = new Date().toISOString();
    user.staffAssignment.status = status;
    user.staffAssignment.updatedAt = now;
    user.updatedAt = now;

    const party = this.getParty(user.partyId);
    if (party) {
      const staffRole = user.staffAssignment.role;
      if (status === 'INACTIVE') {
        // Strip staff role from party.roles immediately revoking backend access
        party.roles = (party.roles || []).filter(r => r !== staffRole && r !== 'WAREHOUSE_OPERATOR');
      } else if (status === 'ACTIVE') {
        // Re-grant staff role to party.roles
        party.roles = Array.from(new Set([...(party.roles || []), staffRole]));
      }
      party.updatedAt = now;
      this.saveParty(party);
    }

    this.saveUser(user);
    this.recordAudit('Staff.StatusUpdated', user.userId, {
      userId: user.userId,
      email: user.email,
      staffId: user.staffAssignment.staffId,
      role: user.staffAssignment.role,
      status,
      actorUserId
    });
    return user;
  }

  public removeStaffRole(userId: string, actorUserId: string): UserAccount {
    const user = this.getUser(userId);
    if (!user) throw new Error(`User with ID '${userId}' not found.`);
    const prevAssignment = user.staffAssignment;

    delete user.staffAssignment;
    user.updatedAt = new Date().toISOString();

    const party = this.getParty(user.partyId);
    if (party && prevAssignment) {
      const staffRoleSet = new Set(['FIELD_OFFICER', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'QUALITY_INSPECTOR', 'TRANSPORTER', 'FINANCIER', 'CUSTOMER_CARE']);
      party.roles = (party.roles || []).filter(r => !staffRoleSet.has(r));
      party.updatedAt = new Date().toISOString();
      this.saveParty(party);
    }

    this.saveUser(user);
    this.recordAudit('Staff.RoleRemoved', user.userId, {
      userId: user.userId,
      email: user.email,
      prevAssignment,
      actorUserId
    });
    return user;
  }

  public getStaffAssignment(userId: string): StaffAssignment | undefined {
    return this.getUser(userId)?.staffAssignment;
  }

  public listStaffMembers(): Array<{ user: UserAccount; assignment: StaffAssignment }> {
    const list: Array<{ user: UserAccount; assignment: StaffAssignment }> = [];
    for (const u of this.users.values()) {
      if (u.staffAssignment) {
        list.push({ user: u, assignment: u.staffAssignment });
      }
    }
    return list;
  }

  public createSession(session: SessionToken): SessionToken {
    return this.saveSession(session);
  }

  public saveSession(session: SessionToken): SessionToken {
    this.sessions.set(session.token, session);
    this.flushRuntimePersistence();
    return session;
  }
  public getSession(token: string): SessionToken | undefined { return this.sessions.get(token); }
  public updateSession(session: SessionToken): SessionToken {
    this.sessions.set(session.token, session);
    this.flushRuntimePersistence();
    return session;
  }
  public deleteSession(token: string): void {
    this.sessions.delete(token);
    this.flushRuntimePersistence();
  }
  public deleteAllSessionsForUser(userId: string): void {
    for (const [key, session] of this.sessions.entries()) {
      if (session.userId === userId) this.sessions.delete(key);
    }
    this.flushRuntimePersistence();
  }
  public getSessionsForUser(userId: string): SessionToken[] {
    return Array.from(this.sessions.values()).filter(s => s.userId === userId && !s.isRevoked);
  }
  public deleteOtherSessionsForUser(userId: string, currentToken: string): number {
    let count = 0;
    for (const [key, session] of this.sessions.entries()) {
      if (session.userId === userId && key !== currentToken) {
        this.sessions.delete(key);
        count++;
      }
    }
    this.flushRuntimePersistence();
    return count;
  }

  // ============================================================
  // AGRICULTURE
  // ============================================================

  public saveFarm(farm: Farm): Farm {
    this.farms.set(farm.farmId, farm);
    this.recordAudit('Farm', farm.farmId, { action: 'SAVED', farm });
    this.flushRuntimePersistence();
    return farm;
  }
  public getFarm(farmId: string): Farm | undefined { return this.farms.get(farmId); }
  public getFarmsByParticipant(participantId: string): Farm[] {
    return Array.from(this.farms.values()).filter(f => f.participantId === participantId);
  }
  public getFarmsForParticipant(participantId: string): Farm[] {
    return this.getFarmsByParticipant(participantId);
  }
  public getAllFarms(): Farm[] { return Array.from(this.farms.values()); }

  public saveFarmVerification(record: FarmVerificationRecord): FarmVerificationRecord {
    this.farmVerifications.set(record.verificationId, record);
    this.recordAudit('FarmVerification', record.verificationId, { action: 'SAVED', record });
    this.flushRuntimePersistence();
    return record;
  }
  public getFarmVerification(verificationId: string): FarmVerificationRecord | undefined {
    return this.farmVerifications.get(verificationId);
  }
  public getFarmVerificationByUser(userId: string): FarmVerificationRecord | undefined {
    return Array.from(this.farmVerifications.values()).find(fv => fv.userId === userId);
  }
  public listFarmVerifications(): FarmVerificationRecord[] {
    return Array.from(this.farmVerifications.values());
  }

  public saveField(field: Field): Field {
    this.fields.set(field.fieldId, field);
    return field;
  }
  public getField(id: string): Field | undefined { return this.fields.get(id); }
  public getFieldsForFarm(farmId: string): Field[] {
    return Array.from(this.fields.values()).filter(f => f.farmId === farmId);
  }

  public saveCropCycle(cycle: CropCycle): CropCycle {
    this.cropCycles.set(cycle.cropCycleId, cycle);
    return cycle;
  }
  public getCropCycle(id: string): CropCycle | undefined { return this.cropCycles.get(id); }
  public getCropCyclesForField(fieldId: string): CropCycle[] {
    return Array.from(this.cropCycles.values()).filter(c => c.fieldId === fieldId);
  }

  public saveAgronomicActivity(act: AgronomicActivity): AgronomicActivity {
    this.agronomicActivities.set(act.activityId, act);
    return act;
  }
  public getActivitiesForCycle(cycleId: string): AgronomicActivity[] {
    return Array.from(this.agronomicActivities.values()).filter(a => a.cropCycleId === cycleId);
  }

  public saveHarvestEvent(event: HarvestEvent): HarvestEvent {
    this.harvestEvents.set(event.harvestEventId, event);
    this.recordAudit('HarvestEvent', event.harvestEventId, event);
    return event;
  }
  public getHarvestEvent(id: string): HarvestEvent | undefined { return this.harvestEvents.get(id); }
  public getHarvestEventsForCycle(cycleId: string): HarvestEvent[] {
    return Array.from(this.harvestEvents.values()).filter(h => h.cropCycleId === cycleId);
  }
  public getAllHarvestEvents(): HarvestEvent[] {
    return Array.from(this.harvestEvents.values());
  }

  public saveParticipant(p: Participant): void { this.participants.set(p.participantId, p); }
  public getParticipant(id: string): Participant | undefined { return this.participants.get(id); }
  public getParticipantByPartyId(partyId: string): Participant | undefined {
    return Array.from(this.participants.values()).find(p => p.partyId === partyId);
  }
  public getAllParticipants(): Participant[] { return Array.from(this.participants.values()); }

  public saveProjectParticipant(pp: ProjectParticipant): void { this.projectParticipants.set(pp.enrollmentId, pp); }
  public getProjectParticipant(id: string): ProjectParticipant | undefined { return this.projectParticipants.get(id); }
  public getAllProjectParticipants(): ProjectParticipant[] { return Array.from(this.projectParticipants.values()); }

  public getAllPersons(): Person[] { return Array.from(this.persons.values()); }

  public saveFieldOfficer(officer: FieldOfficer): FieldOfficer {
    this.fieldOfficers.set(officer.officerId, officer);
    return officer;
  }
  public getFieldOfficer(id: string): FieldOfficer | undefined { return this.fieldOfficers.get(id); }
  public getFieldOfficerByUser(userId: string): FieldOfficer | undefined {
    return Array.from(this.fieldOfficers.values()).find(fo => fo.userId === userId || fo.officerId === userId || fo.officerId === `fo_${userId}`);
  }
  public getAllFieldOfficers(): FieldOfficer[] { return Array.from(this.fieldOfficers.values()); }

  public saveFieldAssignment(fa: FieldAssignment): void { this.fieldAssignments.set(fa.assignmentId, fa); }
  public getFieldAssignment(id: string): FieldAssignment | undefined { return this.fieldAssignments.get(id); }
  public getAllFieldAssignments(): FieldAssignment[] { return Array.from(this.fieldAssignments.values()); }
  public getAssignmentsForOfficer(officerId: string): FieldAssignment[] {
    return Array.from(this.fieldAssignments.values()).filter(a => a.officerId === officerId);
  }

  public saveFieldTask(ft: FieldTask): void { this.fieldTasks.set(ft.taskId, ft); }
  public getFieldTask(id: string): FieldTask | undefined { return this.fieldTasks.get(id); }
  public getAllFieldTasks(): FieldTask[] { return Array.from(this.fieldTasks.values()); }
  public getTasksForOfficer(officerId: string): FieldTask[] {
    return Array.from(this.fieldTasks.values()).filter(t => t.officerId === officerId);
  }

  public saveFieldVisit(fv: FieldVisit): void { this.fieldVisits.set(fv.visitId, fv); }
  public getFieldVisit(id: string): FieldVisit | undefined { return this.fieldVisits.get(id); }
  public getAllFieldVisits(): FieldVisit[] { return Array.from(this.fieldVisits.values()); }
  public getVisitsForOfficer(officerId: string): FieldVisit[] {
    return Array.from(this.fieldVisits.values()).filter(v => v.officerId === officerId);
  }

  public getAllCropCycles(): CropCycle[] { return Array.from(this.cropCycles.values()); }
  public getAllFields(): Field[] { return Array.from(this.fields.values()); }

  public saveFieldSubmission(fs: FieldSubmission): void { this.fieldSubmissions.set(fs.submissionId, fs); }
  public getFieldSubmission(id: string): FieldSubmission | undefined { return this.fieldSubmissions.get(id); }
  public getSubmissionsByOfficer(officerId: string): FieldSubmission[] {
    return Array.from(this.fieldSubmissions.values()).filter(s => s.officerId === officerId);
  }

  public saveFieldObservation(o: FieldObservation): void { this.fieldObservations.set(o.observationId, o); }
  public getFieldObservation(id: string): FieldObservation | undefined { return this.fieldObservations.get(id); }
  public getObservationsForVisit(visitId: string): FieldObservation[] {
    return Array.from(this.fieldObservations.values()).filter(o => o.visitId === visitId);
  }

  public saveFieldMeasurement(m: FieldMeasurement): void { this.fieldMeasurements.set(m.measurementId, m); }
  public getFieldMeasurement(id: string): FieldMeasurement | undefined { return this.fieldMeasurements.get(id); }
  public getMeasurementsForVisit(visitId: string): FieldMeasurement[] {
    return Array.from(this.fieldMeasurements.values()).filter(m => m.visitId === visitId);
  }

  public saveFieldAssessment(assessment: FieldAssessment): FieldAssessment {
    this.fieldAssessments.set(assessment.assessmentId, assessment);
    return assessment;
  }

  // ============================================================
  // COMMODITY ENGINE
  // ============================================================

  public saveCommodityMaster(commodity: CommodityMaster): CommodityMaster {
    this.commodityMaster.set(commodity.commodityCode, commodity);
    return commodity;
  }
  public getCommodityMaster(code: string): CommodityMaster | undefined {
    return this.commodityMaster.get(code);
  }
  public getAllCommodities(): CommodityMaster[] {
    return Array.from(this.commodityMaster.values());
  }
  public getAllCommodityMasters(): CommodityMaster[] {
    return Array.from(this.commodityMaster.values());
  }

  public saveCommodityVariety(variety: CommodityVariety): CommodityVariety {
    this.commodityVarieties.set(variety.varietyId, variety);
    return variety;
  }

  public saveInspectionRecord(record: InspectionRecord): InspectionRecord {
    this.inspectionRecords.set(record.inspectionId, record);
    this.recordAudit('InspectionRecord', record.inspectionId, record);
    return record;
  }
  public getInspectionRecord(id: string): InspectionRecord | undefined { return this.inspectionRecords.get(id); }

  public saveCommodityLot(lot: CommodityLot): CommodityLot {
    this.commodityLots.set(lot.lotId, lot);
    this.recordAudit('CommodityLot', lot.lotId, lot);
    this.flushRuntimePersistence();
    return lot;
  }
  public getCommodityLot(lotId: string): CommodityLot | undefined { return this.commodityLots.get(lotId); }
  public getAllCommodityLots(): CommodityLot[] { return Array.from(this.commodityLots.values()); }
  public updateCommodityLot(lot: CommodityLot): CommodityLot {
    this.commodityLots.set(lot.lotId, lot);
    this.recordAudit('CommodityLot.Update', lot.lotId, lot);
    this.flushRuntimePersistence();
    return lot;
  }

  public saveLotLineageEntry(entry: LotLineageEntry): LotLineageEntry {
    this.lotLineage.push(entry);
    return entry;
  }
  public getLotLineage(lotId: string): LotLineageEntry[] {
    return this.lotLineage.filter(l => l.parentLotId === lotId || l.childLotId === lotId);
  }

  // ============================================================
  // QUALITY CONTROL & GRADING (MODULE 24)
  // ============================================================

  public saveQualityStandard(std: QualityStandard): QualityStandard {
    this.qualityStandards.set(std.standardId, std);
    this.recordAudit('QualityStandard', std.standardId, { action: 'SAVED', standardCode: std.standardCode });
    return std;
  }
  public getQualityStandard(id: string): QualityStandard | undefined { return this.qualityStandards.get(id); }
  public getQualityStandardByCode(code: string): QualityStandard | undefined {
    return Array.from(this.qualityStandards.values()).find(s => s.standardCode === code);
  }
  public getQualityStandardForCommodity(commodityCode: string, organizationId?: string): QualityStandard | undefined {
    const list = Array.from(this.qualityStandards.values()).filter(s => s.commodityCode.toUpperCase() === commodityCode.toUpperCase() && s.isActive);
    if (organizationId) {
      const orgStd = list.find(s => s.organizationId === organizationId);
      if (orgStd) return orgStd;
    }
    // Return default/platform standard with highest version
    return list.sort((a, b) => b.version - a.version)[0];
  }
  public getAllQualityStandards(): QualityStandard[] { return Array.from(this.qualityStandards.values()); }

  public saveQualityInspection(insp: QualityInspection): QualityInspection {
    this.qualityInspections.set(insp.inspectionId, insp);
    this.recordAudit('QualityInspection', insp.inspectionId, {
      action: 'SAVED',
      lotId: insp.lotId,
      status: insp.status,
      grade: insp.finalGrade || insp.evaluation?.calculatedGrade
    });
    return insp;
  }
  public getQualityInspection(id: string): QualityInspection | undefined { return this.qualityInspections.get(id); }
  public getAllQualityInspections(): QualityInspection[] { return Array.from(this.qualityInspections.values()); }
  public getQualityInspectionsForLot(lotId: string): QualityInspection[] {
    return Array.from(this.qualityInspections.values()).filter(i => i.lotId === lotId);
  }
  public getQualityInspectionsForWarehouse(warehouseId: string): QualityInspection[] {
    return Array.from(this.qualityInspections.values()).filter(i => i.warehouseId === warehouseId);
  }

  public saveInspectionSample(sample: InspectionSample): InspectionSample {
    this.inspectionSamples.set(sample.sampleId, sample);
    return sample;
  }
  public getInspectionSamples(inspectionId: string): InspectionSample[] {
    return Array.from(this.inspectionSamples.values()).filter(s => s.inspectionId === inspectionId);
  }

  public saveQualityMeasurement(m: QualityMeasurement): QualityMeasurement {
    this.qualityMeasurements.set(m.measurementId, m);
    return m;
  }
  public getQualityMeasurements(inspectionId: string): QualityMeasurement[] {
    return Array.from(this.qualityMeasurements.values()).filter(m => m.inspectionId === inspectionId);
  }

  public saveQualityOverride(ov: QualityOverride): QualityOverride {
    this.qualityOverrides.set(ov.overrideId, ov);
    this.recordAudit('QualityOverride', ov.overrideId, ov);
    return ov;
  }
  public getQualityOverridesForInspection(inspectionId: string): QualityOverride[] {
    return Array.from(this.qualityOverrides.values()).filter(o => o.inspectionId === inspectionId);
  }

  // ============================================================
  // WAREHOUSE & INVENTORY (AUTHORITATIVE PHYSICAL INVENTORY)
  // ============================================================

  public saveWarehouse(wh: Warehouse): Warehouse {
    this.warehouses.set(wh.warehouseId, wh);
    this.recordAudit('Warehouse', wh.warehouseId, wh);
    return wh;
  }
  public getWarehouse(id: string): Warehouse | undefined { return this.warehouses.get(id); }
  public getAllWarehouses(): Warehouse[] { return Array.from(this.warehouses.values()); }

  public saveStorageBin(bin: StorageBin): StorageBin {
    this.storageBins.set(bin.binId, bin);
    return bin;
  }
  public getStorageBin(id: string): StorageBin | undefined { return this.storageBins.get(id); }
  public getStorageBinsForWarehouse(warehouseId: string): StorageBin[] {
    return Array.from(this.storageBins.values()).filter(b => b.warehouseId === warehouseId);
  }
  public getAllStorageBins(): StorageBin[] {
    return Array.from(this.storageBins.values());
  }

  /**
   * Records a physical inventory movement.
   * Enforces: running balance must not go negative.
   * Entries are frozen — the ledger is append-only and historical events cannot be edited.
   */
  public recordInventoryMovement(entry: InventoryLedgerEntry): InventoryLedgerEntry {
    this.assertNonNegative(entry);
    const frozen = Object.freeze({ ...entry });
    this.inventoryLedger.push(frozen);
    this.recordAudit('InventoryLedger', frozen.entryId, frozen);
    return frozen;
  }

  /**
   * Atomic batch write: every entry is validated before ANY entry is appended.
   * Used for multi-leg operations (dispatch of several lines, transfers) so a
   * failure can never leave source deducted but destination not credited.
   */
  public recordInventoryMovements(entries: InventoryLedgerEntry[]): InventoryLedgerEntry[] {
    for (const e of entries) this.assertNonNegative(e);
    return entries.map(e => this.recordInventoryMovement(e));
  }

  private assertNonNegative(entry: InventoryLedgerEntry): void {
    if (entry.runningBalanceKg < 0) {
      throw new Error(
        `INVENTORY VIOLATION: Movement would yield negative stock for lot ${entry.lotId} ` +
        `in warehouse ${entry.warehouseId}. Delta: ${entry.quantityDeltaKg} kg, ` +
        `Balance would be: ${entry.runningBalanceKg} kg.`
      );
    }
  }

  public getInventoryForLot(lotId: string): InventoryLedgerEntry[] {
    return this.inventoryLedger.filter(e => e.lotId === lotId);
  }

  public getInventoryLedgerEntries(filter: { warehouseId?: string; lotId?: string } = {}): InventoryLedgerEntry[] {
    return this.inventoryLedger.filter(e =>
      (!filter.warehouseId || e.warehouseId === filter.warehouseId) &&
      (!filter.lotId || e.lotId === filter.lotId)
    );
  }

  public getCurrentStockKg(warehouseId: string, lotId: string): number {
    const entries = this.inventoryLedger.filter(
      e => e.warehouseId === warehouseId && e.lotId === lotId
    );
    return entries.length > 0 ? entries[entries.length - 1].runningBalanceKg : 0;
  }

  public getInventoryPosition(warehouseId: string, lotId: string): InventoryPosition {
    return AutomaticCalculationEngine.deriveInventoryPosition(this.inventoryLedger, warehouseId, lotId);
  }

  public listInventoryPositions(warehouseId?: string): InventoryPosition[] {
    const keys = new Set<string>();
    const positions: InventoryPosition[] = [];
    for (const e of this.inventoryLedger) {
      if (!warehouseId || e.warehouseId === warehouseId) {
        const key = `${e.warehouseId}:::${e.lotId}`;
        if (!keys.has(key)) {
          keys.add(key);
          positions.push(AutomaticCalculationEngine.deriveInventoryPosition(this.inventoryLedger, e.warehouseId, e.lotId));
        }
      }
    }
    return positions;
  }

  public queryInventoryPositions(filter: {
    warehouseId?: string;
    commodityCode?: string;
    lotId?: string;
    ownerPartyId?: string;
  } = {}): InventoryPosition[] {
    let positions = this.listInventoryPositions(filter.warehouseId);
    if (filter.commodityCode) {
      positions = positions.filter(p => p.commodityCode === filter.commodityCode);
    }
    if (filter.lotId) {
      positions = positions.filter(p => p.lotId === filter.lotId);
    }
    if (filter.ownerPartyId) {
      positions = positions.filter(p => p.ownerPartyId === filter.ownerPartyId);
    }
    return positions;
  }

  public releaseExpiredReservations(asOfDate: string = new Date().toISOString()): {
    releasedCount: number;
    releasedReservations: InventoryReservation[];
    ledgerEntries: InventoryLedgerEntry[];
  } {
    const releasedReservations: InventoryReservation[] = [];
    const ledgerEntries: InventoryLedgerEntry[] = [];

    for (const res of this.inventoryReservations.values()) {
      if (res.status === 'ACTIVE' && res.expiresAt && res.expiresAt <= asOfDate) {
        res.status = 'EXPIRED';
        res.updatedAt = new Date().toISOString();
        this.inventoryReservations.set(res.reservationId, res);

        const currentPos = this.getInventoryPosition(res.warehouseId, res.lotId);
        const ledgerEntry: InventoryLedgerEntry = {
          entryId: `inv_exp_${res.reservationId.slice(-6)}_${Date.now().toString().slice(-4)}`,
          warehouseId: res.warehouseId,
          lotId: res.lotId,
          commodityCode: res.commodityCode,
          movementType: 'RESERVATION_RELEASE',
          quantityDeltaKg: 0,
          reservedDeltaKg: res.kind === 'RESERVATION' ? -res.quantityKg : 0,
          allocatedDeltaKg: res.kind === 'ALLOCATION' ? -res.quantityKg : 0,
          runningBalanceKg: currentPos.onHandKg,
          ownerPartyId: currentPos.ownerPartyId,
          referenceType: 'RESERVATION',
          referenceId: res.reservationId,
          reason: `Automatic expiration of ${res.kind} ${res.reservationId} (TTL reached: ${res.expiresAt})`,
          userId: 'SYSTEM_SCHEDULER',
          recordedAt: new Date().toISOString()
        };

        const savedEntry = this.recordInventoryMovement(ledgerEntry);
        this.recordAudit('InventoryReservation.Expired', res.reservationId, { res, ledgerEntry: savedEntry });
        releasedReservations.push(res);
        ledgerEntries.push(savedEntry);
      }
    }

    return {
      releasedCount: releasedReservations.length,
      releasedReservations,
      ledgerEntries
    };
  }

  public saveWarehouseReceipt(receipt: WarehouseReceipt): WarehouseReceipt {
    this.warehouseReceipts.set(receipt.receiptId, receipt);
    this.recordAudit('WarehouseReceipt', receipt.receiptId, receipt);
    return receipt;
  }
  public getWarehouseReceipt(id: string): WarehouseReceipt | undefined { return this.warehouseReceipts.get(id); }
  public getAllWarehouseReceipts(): WarehouseReceipt[] { return Array.from(this.warehouseReceipts.values()); }

  // ── Module 22: warehouse operational records ─────────────────

  public saveWarehouseReceiving(rec: WarehouseReceivingRecord): WarehouseReceivingRecord {
    const existing = this.receivingIdempotency.get(rec.idempotencyKey);
    if (existing && existing !== rec.receivingId) {
      throw new Error(`DUPLICATE RECEIVING: idempotency key already used by ${existing}.`);
    }
    this.receivingIdempotency.set(rec.idempotencyKey, rec.receivingId);
    this.warehouseReceivings.set(rec.receivingId, rec);
    this.recordAudit('WarehouseReceiving', rec.receivingId, rec);
    return rec;
  }
  public getWarehouseReceiving(id: string): WarehouseReceivingRecord | undefined { return this.warehouseReceivings.get(id); }
  public getReceivingIdByIdempotencyKey(key: string): string | undefined { return this.receivingIdempotency.get(key); }
  public listWarehouseReceivings(): WarehouseReceivingRecord[] { return Array.from(this.warehouseReceivings.values()); }

  public saveInventoryReservation(r: InventoryReservation): InventoryReservation {
    this.inventoryReservations.set(r.reservationId, r);
    this.recordAudit('InventoryReservation', r.reservationId, r);
    return r;
  }
  public getInventoryReservation(id: string): InventoryReservation | undefined { return this.inventoryReservations.get(id); }
  public listInventoryReservations(): InventoryReservation[] { return Array.from(this.inventoryReservations.values()); }

  public saveInventoryHold(h: InventoryHold): InventoryHold {
    this.inventoryHolds.set(h.holdId, h);
    this.recordAudit('InventoryHold', h.holdId, h);
    return h;
  }
  public getInventoryHold(id: string): InventoryHold | undefined { return this.inventoryHolds.get(id); }
  public listInventoryHolds(): InventoryHold[] { return Array.from(this.inventoryHolds.values()); }

  public saveStockTransfer(t: StockTransfer): StockTransfer {
    this.stockTransfers.set(t.transferId, t);
    this.recordAudit('StockTransfer', t.transferId, t);
    return t;
  }
  public getStockTransfer(id: string): StockTransfer | undefined { return this.stockTransfers.get(id); }
  public listStockTransfers(): StockTransfer[] { return Array.from(this.stockTransfers.values()); }

  public saveWarehouseDispatch(d: WarehouseDispatch): WarehouseDispatch {
    this.warehouseDispatches.set(d.dispatchId, d);
    this.recordAudit('WarehouseDispatch', d.dispatchId, d);
    return d;
  }
  public getWarehouseDispatch(id: string): WarehouseDispatch | undefined { return this.warehouseDispatches.get(id); }
  public listWarehouseDispatches(): WarehouseDispatch[] { return Array.from(this.warehouseDispatches.values()); }

  public saveStockAdjustment(a: StockAdjustment): StockAdjustment {
    this.stockAdjustments.set(a.adjustmentId, a);
    this.recordAudit('StockAdjustment', a.adjustmentId, a);
    return a;
  }
  public getStockAdjustment(id: string): StockAdjustment | undefined { return this.stockAdjustments.get(id); }
  public listStockAdjustments(): StockAdjustment[] { return Array.from(this.stockAdjustments.values()); }

  public saveCycleCount(c: CycleCount): CycleCount {
    this.cycleCounts.set(c.cycleCountId, c);
    this.recordAudit('CycleCount', c.cycleCountId, c);
    return c;
  }
  public getCycleCount(id: string): CycleCount | undefined { return this.cycleCounts.get(id); }
  public listCycleCounts(): CycleCount[] { return Array.from(this.cycleCounts.values()); }

  public saveNotification(n: NotificationRecord): NotificationRecord {
    const raw = n as any;
    const normalized: NotificationRecord = {
      ...raw,
      notificationId: n.notificationId || `notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      recipientPartyId: n.recipientPartyId || raw.partyId || 'pty_unknown',
      category: n.category || raw.eventType || 'OPERATIONAL_NOTICE',
      eventType: n.eventType || raw.eventType || n.category,
      priority: n.priority || raw.priority || 'NORMAL',
      title: n.title || 'Platform Notification',
      message: n.message || raw.body || '',
      entityTable: n.entityTable || raw.metadata?.entityType,
      entityId: n.entityId || raw.metadata?.entityId,
      isRead: Boolean(n.isRead),
      createdAt: n.createdAt || new Date().toISOString()
    };

    const existingIdx = this.notifications.findIndex(item => item.notificationId === normalized.notificationId);
    if (existingIdx >= 0) {
      this.notifications[existingIdx] = normalized;
    } else {
      this.notifications.push(normalized);
    }
    return normalized;
  }

  public getNotification(notificationId: string): NotificationRecord | undefined {
    return this.notifications.find(n => n.notificationId === notificationId);
  }

  public deleteNotification(notificationId: string): boolean {
    const idx = this.notifications.findIndex(n => n.notificationId === notificationId);
    if (idx >= 0) {
      this.notifications.splice(idx, 1);
      return true;
    }
    return false;
  }

  public updateNotification(n: NotificationRecord): NotificationRecord {
    return this.saveNotification(n);
  }

  public getNotificationsForParty(partyId: string): NotificationRecord[] {
    return this.notifications.filter(n => n.recipientPartyId === partyId || (n as any).partyId === partyId);
  }

  public listNotifications(partyId?: string): NotificationRecord[] {
    if (partyId) return this.getNotificationsForParty(partyId);
    return [...this.notifications];
  }

  public getAllNotifications(): NotificationRecord[] {
    return [...this.notifications];
  }

  // ── MODULE 35: DELIVERY LOGS, TEMPLATES, PREFERENCES & ANNOUNCEMENTS ──

  public saveNotificationDeliveryLog(log: NotificationDeliveryLog): NotificationDeliveryLog {
    this.notificationDeliveryLogs.set(log.deliveryId, { ...log });
    return { ...log };
  }

  public getNotificationDeliveryLog(deliveryId: string): NotificationDeliveryLog | undefined {
    const l = this.notificationDeliveryLogs.get(deliveryId);
    return l ? { ...l } : undefined;
  }

  public getDeliveryLogsForNotification(notificationId: string): NotificationDeliveryLog[] {
    return Array.from(this.notificationDeliveryLogs.values())
      .filter(l => l.notificationId === notificationId)
      .map(l => ({ ...l }));
  }

  public getAllNotificationDeliveryLogs(): NotificationDeliveryLog[] {
    return Array.from(this.notificationDeliveryLogs.values()).map(l => ({ ...l }));
  }

  public saveCommunicationTemplate(tpl: CommunicationTemplate): CommunicationTemplate {
    this.communicationTemplates.set(tpl.templateCode, { ...tpl });
    this.recordAudit('CommunicationTemplate', tpl.templateCode, { templateId: tpl.templateId, version: tpl.version, isActive: tpl.isActive });
    return { ...tpl };
  }

  public getCommunicationTemplate(codeOrId: string): CommunicationTemplate | undefined {
    const byCode = this.communicationTemplates.get(codeOrId);
    if (byCode) return { ...byCode };
    const byId = Array.from(this.communicationTemplates.values()).find(t => t.templateId === codeOrId);
    return byId ? { ...byId } : undefined;
  }

  public getAllCommunicationTemplates(): CommunicationTemplate[] {
    return Array.from(this.communicationTemplates.values()).map(t => ({ ...t }));
  }

  public saveUserCommunicationPreferences(prefs: UserCommunicationPreferences): UserCommunicationPreferences {
    this.userCommunicationPreferences.set(prefs.partyId, { ...prefs });
    if (prefs.userId) {
      this.userCommunicationPreferences.set(prefs.userId, { ...prefs });
    }
    this.recordAudit('UserCommunicationPreferences', prefs.partyId, prefs);
    return { ...prefs };
  }

  public getUserCommunicationPreferences(partyOrUserId: string): UserCommunicationPreferences | undefined {
    const p = this.userCommunicationPreferences.get(partyOrUserId);
    return p ? { ...p } : undefined;
  }

  public savePlatformAnnouncement(ann: PlatformAnnouncement): PlatformAnnouncement {
    this.platformAnnouncements.set(ann.announcementId, { ...ann });
    this.recordAudit('PlatformAnnouncement', ann.announcementId, {
      title: ann.title,
      type: ann.announcementType,
      status: ann.status,
      targetScope: ann.targetScope
    });
    return { ...ann };
  }

  public getPlatformAnnouncement(announcementId: string): PlatformAnnouncement | undefined {
    const a = this.platformAnnouncements.get(announcementId);
    return a ? { ...a } : undefined;
  }

  public getAllPlatformAnnouncements(): PlatformAnnouncement[] {
    return Array.from(this.platformAnnouncements.values()).map(a => ({ ...a }));
  }

  // ── MODULE 36: RECENT SEARCHES & RECENT RECORD VISITS ─────

  public recordRecentSearch(entry: RecentSearchEntry): RecentSearchEntry {
    const existing = this.recentSearches.get(entry.partyId) || [];
    const deduped = existing.filter(
      item => !(item.query.toLowerCase() === entry.query.toLowerCase() && item.category === entry.category)
    );
    const updated = [{ ...entry }, ...deduped].slice(0, 15);
    this.recentSearches.set(entry.partyId, updated);
    return { ...entry };
  }

  public getRecentSearchesForParty(partyId: string): RecentSearchEntry[] {
    return (this.recentSearches.get(partyId) || []).map(item => ({ ...item }));
  }

  public clearRecentSearchesForParty(partyId: string): void {
    this.recentSearches.delete(partyId);
  }

  public recordRecentRecordVisit(visit: RecentRecordVisit): RecentRecordVisit {
    const existing = this.recentRecordVisits.get(visit.partyId) || [];
    const deduped = existing.filter(
      item => !(item.entityType === visit.entityType && item.recordId === visit.recordId)
    );
    const updated = [{ ...visit }, ...deduped].slice(0, 20);
    this.recentRecordVisits.set(visit.partyId, updated);
    return { ...visit };
  }

  public getRecentRecordVisitsForParty(partyId: string): RecentRecordVisit[] {
    return (this.recentRecordVisits.get(partyId) || []).map(item => ({ ...item }));
  }

  public clearRecentRecordVisitsForParty(partyId: string): void {
    this.recentRecordVisits.delete(partyId);
  }

  // ============================================================
  // MARKETPLACE & TRADE
  // ============================================================

  public saveMarketplaceListing(listing: MarketplaceListing): MarketplaceListing {
    this.marketplaceListings.set(listing.listingId, listing);
    this.recordAudit('MarketplaceListing', listing.listingId, listing);
    this.flushRuntimePersistence();
    return listing;
  }
  public getMarketplaceListing(id: string): MarketplaceListing | undefined { return this.marketplaceListings.get(id); }
  public getAllMarketplaceListings(): MarketplaceListing[] { return Array.from(this.marketplaceListings.values()); }
  public getActiveListings(commodityCode?: string): MarketplaceListing[] {
    return Array.from(this.marketplaceListings.values()).filter(
      l => l.status === 'ACTIVE' && (!commodityCode || l.commodityCode === commodityCode)
    );
  }

  public saveTradeContract(contract: TradeContract): TradeContract {
    this.tradeContracts.set(contract.contractId, contract);
    this.recordAudit('TradeContract', contract.contractId, contract);
    return contract;
  }
  public getTradeContract(id: string): TradeContract | undefined { return this.tradeContracts.get(id); }

  public savePriceFeedSnapshot(snapshot: PriceFeedSnapshot): PriceFeedSnapshot {
    this.priceFeedSnapshots.push(snapshot);
    return snapshot;
  }
  public getLatestPriceFeed(commodityCode: string, stateProvince: string): PriceFeedSnapshot | undefined {
    return this.priceFeedSnapshots
      .filter(p => p.commodityCode === commodityCode && p.stateProvince === stateProvince)
      .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))[0];
  }

  // ============================================================
  // PROCUREMENT
  // ============================================================

  public saveProcurementTicket(ticket: ProcurementTicket): ProcurementTicket {
    if (this.procurementTickets.has(ticket.ticketId)) {
      // Enforce immutability: procurement tickets are write-once
      throw new Error(
        `IMMUTABILITY VIOLATION: Procurement ticket ${ticket.ticketSerial} already exists and cannot be modified.`
      );
    }
    this.procurementTickets.set(ticket.ticketId, ticket);
    this.recordAudit('ProcurementTicket', ticket.ticketId, ticket);
    return ticket;
  }
  public getProcurementTicket(id: string): ProcurementTicket | undefined { return this.procurementTickets.get(id); }
  public getProcurementTicketBySerial(serial: string): ProcurementTicket | undefined {
    return Array.from(this.procurementTickets.values()).find(t => t.ticketSerial === serial);
  }
  public updateTicketStatus(ticketId: string, newStatus: ProcurementTicket['ticketStatus']): ProcurementTicket {
    const ticket = this.procurementTickets.get(ticketId);
    if (!ticket) throw new Error(`Ticket ${ticketId} not found.`);
    const updated = { ...ticket, ticketStatus: newStatus, updatedAt: new Date().toISOString() };
    this.procurementTickets.set(ticketId, updated);
    return updated;
  }

  /** Convenience: return all procurement tickets as an array */
  public listProcurementTickets(): ProcurementTicket[] {
    return Array.from(this.procurementTickets.values());
  }

  // ============================================================
  // LOGISTICS
  // ============================================================

  public saveTransporter(t: Transporter): Transporter {
    this.transporters.set(t.transporterId, t);
    return t;
  }
  public getTransporter(id: string): Transporter | undefined { return this.transporters.get(id); }

  public saveVehicle(v: Vehicle): Vehicle {
    this.vehicles.set(v.vehicleId, v);
    return v;
  }
  public getVehicle(id: string): Vehicle | undefined { return this.vehicles.get(id); }

  public saveDriver(d: Driver): Driver {
    this.drivers.set(d.driverId, d);
    return d;
  }
  public getDriver(id: string): Driver | undefined { return this.drivers.get(id); }

  public saveWaybill(waybill: Waybill): Waybill {
    this.waybills.set(waybill.waybillId, waybill);
    this.recordAudit('Waybill', waybill.waybillId, waybill);
    return waybill;
  }
  public getWaybill(id: string): Waybill | undefined { return this.waybills.get(id); }

  public saveProofOfDelivery(pod: ProofOfDelivery): ProofOfDelivery {
    this.proofsOfDelivery.set(pod.podId, pod);
    this.recordAudit('ProofOfDelivery', pod.podId, pod);
    return pod;
  }
  public getProofOfDelivery(id: string): ProofOfDelivery | undefined { return this.proofsOfDelivery.get(id); }

  public getAllTransporters(): Transporter[] {
    return Array.from(this.transporters.values());
  }

  public getAllVehicles(): Vehicle[] {
    return Array.from(this.vehicles.values());
  }

  public findVehiclesByTransporter(transporterId: string): Vehicle[] {
    return Array.from(this.vehicles.values()).filter(v => v.transporterId === transporterId);
  }

  public getAllDrivers(): Driver[] {
    return Array.from(this.drivers.values());
  }

  public findDriversByTransporter(transporterId: string): Driver[] {
    return Array.from(this.drivers.values()).filter(d => d.transporterId === transporterId);
  }

  public getAllWaybills(): Waybill[] {
    return Array.from(this.waybills.values());
  }

  public getAllProofsOfDelivery(): ProofOfDelivery[] {
    return Array.from(this.proofsOfDelivery.values());
  }

  public saveLogisticsRequest(req: LogisticsRequest): LogisticsRequest {
    this.logisticsRequests.set(req.requestId, req);
    this.recordAudit('LogisticsRequest', req.requestId, req);
    return req;
  }

  public getLogisticsRequest(id: string): LogisticsRequest | undefined {
    return this.logisticsRequests.get(id);
  }

  public getAllLogisticsRequests(): LogisticsRequest[] {
    return Array.from(this.logisticsRequests.values());
  }

  public saveShipment(shipment: Shipment): Shipment {
    this.shipments.set(shipment.shipmentId, shipment);
    this.recordAudit('Shipment', shipment.shipmentId, shipment);
    return shipment;
  }

  public getShipment(id: string): Shipment | undefined {
    return this.shipments.get(id);
  }

  public getAllShipments(): Shipment[] {
    return Array.from(this.shipments.values());
  }

  public saveShipmentItem(item: ShipmentItem): ShipmentItem {
    const list = this.shipmentItems.get(item.shipmentId) || [];
    list.push(item);
    this.shipmentItems.set(item.shipmentId, list);
    return item;
  }

  public getShipmentItems(shipmentId: string): ShipmentItem[] {
    return this.shipmentItems.get(shipmentId) || [];
  }

  public saveTrackingEvent(event: TrackingEvent): TrackingEvent {
    const list = this.trackingEvents.get(event.shipmentId) || [];
    list.push(event);
    this.trackingEvents.set(event.shipmentId, list);
    this.recordAudit('TrackingEvent', event.eventId, event);
    return event;
  }

  public getTrackingEvents(shipmentId: string): TrackingEvent[] {
    return this.trackingEvents.get(shipmentId) || [];
  }

  public saveInventoryLedgerEntry(entry: InventoryLedgerEntry): InventoryLedgerEntry {
    return this.recordInventoryMovement(entry);
  }

  public saveDeliveryException(ex: DeliveryException): DeliveryException {
    const list = this.deliveryExceptions.get(ex.shipmentId) || [];
    const idx = list.findIndex(e => e.exceptionId === ex.exceptionId);
    if (idx >= 0) {
      list[idx] = ex;
    } else {
      list.push(ex);
    }
    this.deliveryExceptions.set(ex.shipmentId, list);
    this.recordAudit('DeliveryException', ex.exceptionId, ex);
    return ex;
  }

  public getDeliveryException(id: string): DeliveryException | undefined {
    for (const list of this.deliveryExceptions.values()) {
      const match = list.find(e => e.exceptionId === id);
      if (match) return match;
    }
    return undefined;
  }

  public getDeliveryExceptionsForShipment(shipmentId: string): DeliveryException[] {
    return this.deliveryExceptions.get(shipmentId) || [];
  }

  public getAllDeliveryExceptions(): DeliveryException[] {
    const res: DeliveryException[] = [];
    for (const list of this.deliveryExceptions.values()) {
      res.push(...list);
    }
    return res;
  }

  public saveLogisticsRoute(route: LogisticsRoute): LogisticsRoute {
    this.logisticsRoutes.set(route.routeId, route);
    return route;
  }

  public getLogisticsRoute(id: string): LogisticsRoute | undefined {
    return this.logisticsRoutes.get(id);
  }

  public getAllLogisticsRoutes(): LogisticsRoute[] {
    return Array.from(this.logisticsRoutes.values());
  }

  // ============================================================
  // ORDERS & FULFILLMENT (Module 26)
  // ============================================================

  public saveOrder(order: Order): Order {
    this.orders.set(order.orderId, order);
    this.recordAudit('Order', order.orderId, order);
    return order;
  }

  public getOrder(id: string): Order | undefined {
    return this.orders.get(id);
  }

  public getAllOrders(): Order[] {
    return Array.from(this.orders.values());
  }

  public listOrders(filter?: { buyerPartyId?: string; sellerPartyId?: string }): Order[] {
    let orders = this.getAllOrders();
    if (filter?.buyerPartyId) orders = orders.filter(o => o.buyerPartyId === filter.buyerPartyId);
    if (filter?.sellerPartyId) orders = orders.filter(o => o.sellerPartyId === filter.sellerPartyId);
    return orders;
  }

  public getOrdersByBuyer(buyerPartyId: string): Order[] {
    return Array.from(this.orders.values()).filter(o => o.buyerPartyId === buyerPartyId);
  }

  public getOrdersBySeller(sellerPartyId: string): Order[] {
    return Array.from(this.orders.values()).filter(o => o.sellerPartyId === sellerPartyId || o.sellerPartyId === 'MULTI_VENDOR');
  }

  public saveOrderItems(orderId: string, items: OrderItem[]): OrderItem[] {
    this.orderItems.set(orderId, items);
    return items;
  }

  public getOrderItems(orderId: string): OrderItem[] {
    return this.orderItems.get(orderId) || [];
  }

  public saveOrderFulfillment(fulfillment: OrderFulfillment): OrderFulfillment {
    const list = this.orderFulfillments.get(fulfillment.orderId) || [];
    const idx = list.findIndex(f => f.fulfillmentId === fulfillment.fulfillmentId);
    if (idx >= 0) {
      list[idx] = fulfillment;
    } else {
      list.push(fulfillment);
    }
    this.orderFulfillments.set(fulfillment.orderId, list);
    this.recordAudit('OrderFulfillment', fulfillment.fulfillmentId, fulfillment);
    return fulfillment;
  }

  public getOrderFulfillments(orderId: string): OrderFulfillment[] {
    return this.orderFulfillments.get(orderId) || [];
  }

  public saveOrderTimelineEvent(event: OrderTimelineEvent): OrderTimelineEvent {
    const list = this.orderTimeline.get(event.orderId) || [];
    list.push(event);
    this.orderTimeline.set(event.orderId, list);
    this.recordAudit('OrderTimelineEvent', event.eventId, event);
    return event;
  }

  public getOrderTimeline(orderId: string): OrderTimelineEvent[] {
    const events = this.orderTimeline.get(orderId) || [];
    return [...events].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }

  // ============================================================
  // PAYMENTS & FINANCE
  // ============================================================

  public savePaymentIntent(intent: PaymentIntent): PaymentIntent {
    const id = intent.intentId || (intent as any).paymentIntentId;
    const normalized = { ...intent, intentId: id };
    this.paymentIntents.set(id, normalized);
    this.recordAudit('PaymentIntent', id, normalized);
    return { ...normalized };
  }

  public getPaymentIntent(id: string): PaymentIntent | undefined {
    const intent = this.paymentIntents.get(id);
    return intent ? { ...intent } : undefined;
  }

  public getPaymentIntentByReference(reference: string): PaymentIntent | undefined {
    const intent = Array.from(this.paymentIntents.values()).find(pi => pi.paymentReference === reference);
    return intent ? { ...intent } : undefined;
  }

  public getPaymentIntentByIdempotencyKey(key: string): PaymentIntent | undefined {
    const intent = Array.from(this.paymentIntents.values()).find(pi => pi.idempotencyKey === key);
    return intent ? { ...intent } : undefined;
  }

  public listPaymentIntents(filter: { buyerPartyId?: string; orderId?: string; status?: string } = {}): PaymentIntent[] {
    return Array.from(this.paymentIntents.values())
      .filter(pi => {
        if (filter.buyerPartyId && pi.buyerPartyId !== filter.buyerPartyId) return false;
        if (filter.orderId && pi.orderId !== filter.orderId) return false;
        if (filter.status && pi.status !== filter.status) return false;
        return true;
      })
      .map(pi => ({ ...pi }));
  }
  public getAllPaymentIntents(): PaymentIntent[] {
    return Array.from(this.paymentIntents.values()).map(pi => ({ ...pi }));
  }

  // ── Payment Transactions
  public savePaymentTransaction(tx: PaymentTransaction): PaymentTransaction {
    this.paymentTransactions.set(tx.transactionId, { ...tx });
    this.recordAudit('PaymentTransaction', tx.transactionId, tx);
    return { ...tx };
  }

  public getPaymentTransaction(id: string): PaymentTransaction | undefined {
    const tx = this.paymentTransactions.get(id);
    return tx ? { ...tx } : undefined;
  }

  public getPaymentTransactionByReference(reference: string): PaymentTransaction | undefined {
    const tx = Array.from(this.paymentTransactions.values()).find(t => t.paymentReference === reference);
    return tx ? { ...tx } : undefined;
  }

  public getPaymentTransactionByProviderReference(providerRef: string): PaymentTransaction | undefined {
    const tx = Array.from(this.paymentTransactions.values()).find(t => t.providerReference === providerRef);
    return tx ? { ...tx } : undefined;
  }

  public listPaymentTransactions(filter: { intentId?: string; orderId?: string; status?: string; provider?: string } = {}): PaymentTransaction[] {
    return Array.from(this.paymentTransactions.values())
      .filter(tx => {
        if (filter.intentId && tx.intentId !== filter.intentId) return false;
        if (filter.orderId && tx.orderId !== filter.orderId) return false;
        if (filter.status && tx.status !== filter.status) return false;
        if (filter.provider && tx.provider !== filter.provider) return false;
        return true;
      })
      .map(tx => ({ ...tx }));
  }
  public getAllPaymentTransactions(): PaymentTransaction[] {
    return Array.from(this.paymentTransactions.values()).map(tx => ({ ...tx }));
  }

  // ── Payment Refunds
  public savePaymentRefund(refund: PaymentRefund): PaymentRefund {
    this.paymentRefunds.set(refund.refundId, { ...refund });
    this.recordAudit('PaymentRefund', refund.refundId, refund);
    return { ...refund };
  }

  public getPaymentRefund(id: string): PaymentRefund | undefined {
    const r = this.paymentRefunds.get(id);
    return r ? { ...r } : undefined;
  }

  public getPaymentRefundByReference(ref: string): PaymentRefund | undefined {
    const r = Array.from(this.paymentRefunds.values()).find(rf => rf.refundReference === ref);
    return r ? { ...r } : undefined;
  }

  public listPaymentRefunds(filter: { transactionId?: string; intentId?: string; status?: string } = {}): PaymentRefund[] {
    return Array.from(this.paymentRefunds.values())
      .filter(r => {
        if (filter.transactionId && r.transactionId !== filter.transactionId) return false;
        if (filter.intentId && r.intentId !== filter.intentId) return false;
        if (filter.status && r.status !== filter.status) return false;
        return true;
      })
      .map(r => ({ ...r }));
  }
  public getAllPaymentRefunds(): PaymentRefund[] {
    return Array.from(this.paymentRefunds.values()).map(r => ({ ...r }));
  }

  // ── Inbound Webhooks
  public saveInboundWebhook(webhook: InboundWebhook): InboundWebhook {
    this.inboundWebhooks.set(webhook.webhookId, { ...webhook });
    this.recordAudit('InboundWebhook', webhook.webhookId, webhook);
    return { ...webhook };
  }

  public getInboundWebhook(id: string): InboundWebhook | undefined {
    const wh = this.inboundWebhooks.get(id);
    return wh ? { ...wh } : undefined;
  }

  public getInboundWebhookByEventId(provider: string, eventId: string): InboundWebhook | undefined {
    const wh = Array.from(this.inboundWebhooks.values()).find(w => w.provider === provider && w.eventId === eventId);
    return wh ? { ...wh } : undefined;
  }

  public listInboundWebhooks(filter: { provider?: string; processed?: boolean } = {}): InboundWebhook[] {
    return Array.from(this.inboundWebhooks.values())
      .filter(w => {
        if (filter.provider && w.provider !== filter.provider) return false;
        if (filter.processed !== undefined && w.processed !== filter.processed) return false;
        return true;
      })
      .map(w => ({ ...w }));
  }

  // ── Payment Reconciliations
  public savePaymentReconciliation(rec: PaymentReconciliationRecord): PaymentReconciliationRecord {
    this.paymentReconciliations.set(rec.reconciliationId, { ...rec });
    this.recordAudit('PaymentReconciliation', rec.reconciliationId, rec);
    return { ...rec };
  }

  public getPaymentReconciliation(id: string): PaymentReconciliationRecord | undefined {
    const rec = this.paymentReconciliations.get(id);
    return rec ? { ...rec } : undefined;
  }

  public listPaymentReconciliations(filter: { status?: string; transactionId?: string } = {}): PaymentReconciliationRecord[] {
    return Array.from(this.paymentReconciliations.values())
      .filter(r => {
        if (filter.status && r.status !== filter.status) return false;
        if (filter.transactionId && r.transactionId !== filter.transactionId) return false;
        return true;
      })
      .map(r => ({ ...r }));
  }

  // ── Provider Configurations
  public saveProviderConfig(cfg: ProviderConfig): ProviderConfig {
    this.providerConfigs.set(cfg.providerCode, { ...cfg });
    this.recordAudit('ProviderConfig', cfg.providerCode, cfg);
    return { ...cfg };
  }

  public getProviderConfig(providerCode: string): ProviderConfig | undefined {
    const cfg = this.providerConfigs.get(providerCode);
    return cfg ? { ...cfg } : undefined;
  }

  public listProviderConfigs(): ProviderConfig[] {
    return Array.from(this.providerConfigs.values()).map(c => ({ ...c }));
  }

  // ── WALLET ACCOUNT NUMBERS (unique, stable, non-internal public identifiers) ──

  /**
   * Generates a unique 10-digit wallet account number (prefix "30") and reserves it
   * for the given owner party. The first attempt is derived deterministically from the
   * owner identifier (stable across restarts for seeded data); collisions fall back to
   * cryptographically random candidates. Uniqueness is enforced by the owner index.
   */
  public generateUniqueWalletAccountNumber(ownerPartyId: string): string {
    const existing = this.findAccountNumberForParty(ownerPartyId);
    if (existing) return existing;
    for (let attempt = 0; attempt < 50; attempt++) {
      let body: string;
      if (attempt === 0) {
        const h = crypto.createHash('sha256').update(`matip-wallet:${ownerPartyId}`).digest();
        body = String(h.readUInt32BE(0) % 100_000_000).padStart(8, '0');
      } else {
        body = String(crypto.randomInt(0, 100_000_000)).padStart(8, '0');
      }
      const candidate = `30${body}`;
      if (!this.accountNumberOwner.has(candidate)) {
        this.accountNumberOwner.set(candidate, ownerPartyId);
        return candidate;
      }
    }
    throw new Error('Unable to allocate a unique wallet account number. Please retry.');
  }

  private findAccountNumberForParty(partyId: string): string | undefined {
    for (const [acct, owner] of this.accountNumberOwner.entries()) {
      if (owner === partyId) return acct;
    }
    return undefined;
  }

  /** Ensures the wallet has a valid, uniquely-owned account number and indexes it. */
  private ensureWalletAccountNumber(wallet: Wallet): void {
    let acct = wallet.accountNumber || wallet.walletAccountNumber;
    const valid = acct && /^\d{10}$/.test(acct);
    const owner = valid ? this.accountNumberOwner.get(acct!) : undefined;
    if (!valid || (owner && owner !== wallet.partyId)) {
      acct = this.generateUniqueWalletAccountNumber(wallet.partyId);
    } else if (!owner) {
      const partyExisting = this.findAccountNumberForParty(wallet.partyId);
      if (partyExisting && partyExisting !== acct) {
        acct = partyExisting;
      } else {
        this.accountNumberOwner.set(acct!, wallet.partyId);
      }
    }
    wallet.accountNumber = acct!;
    wallet.walletAccountNumber = acct!;
    this.walletByAccountNumber.set(acct!, wallet.walletId);
  }

  public saveWallet(wallet: Wallet): Wallet {
    this.ensureWalletAccountNumber(wallet);
    this.wallets.set(wallet.walletId, wallet);
    // Keep the owning user record linked to the same wallet account number
    for (const u of this.users.values()) {
      if (u.partyId === wallet.partyId && u.walletAccountNumber !== wallet.accountNumber) {
        u.walletAccountNumber = wallet.accountNumber;
      }
    }
    this.recordAudit('Wallet', wallet.walletId, wallet);
    this.flushRuntimePersistence();
    return wallet;
  }
  public getWallet(walletId: string): Wallet | undefined { return this.wallets.get(walletId); }
  public getWalletByPartyId(partyId: string): Wallet | undefined {
    return Array.from(this.wallets.values()).find(w => w.partyId === partyId);
  }
  public getWalletByAccountNumber(accountNumber: string): Wallet | undefined {
    const clean = String(accountNumber || '').replace(/\s+/g, '');
    if (!/^\d{10}$/.test(clean)) return undefined;
    const walletId = this.walletByAccountNumber.get(clean);
    return walletId ? this.wallets.get(walletId) : undefined;
  }
  public getUserByPartyId(partyId: string): UserAccount | undefined {
    return Array.from(this.users.values()).find(u => u.partyId === partyId);
  }
  public getPartyWalletBalance(partyId: string): number {
    return this.getWalletByPartyId(partyId)?.availableBalance || 0;
  }
  public updateWallet(wallet: Wallet): Wallet {
    if (!wallet.accountNumber || this.walletByAccountNumber.get(wallet.accountNumber) !== wallet.walletId) {
      this.ensureWalletAccountNumber(wallet);
    }
    this.wallets.set(wallet.walletId, wallet);
    this.flushRuntimePersistence();
    return wallet;
  }
  public listWallets(): Wallet[] {
    return Array.from(this.wallets.values());
  }

  public recordWalletLedgerEntry(entry: WalletLedgerEntry): WalletLedgerEntry {
    this.walletLedger.push(entry);
    this.recordAudit('WalletLedger', entry.entryId, entry);
    this.flushRuntimePersistence();
    return entry;
  }
  public getWalletLedger(walletId: string): WalletLedgerEntry[] {
    return this.walletLedger.filter(e => e.walletId === walletId);
  }

  // ── WALLET-TO-WALLET TRANSFERS ──
  public saveWalletTransfer(transfer: WalletTransferRecord): WalletTransferRecord {
    const previous = this.walletTransfers.get(transfer.transferId);
    const cloned = structuredClone(transfer);
    this.walletTransfers.set(transfer.transferId, cloned);
    this.recordAudit('WalletTransfer', transfer.transferId, cloned, {
      idempotencyKey: `aud_wtr_${transfer.transferId}_${transfer.status}_${transfer.auditHistory.length}`,
      beforeState: previous,
      afterState: cloned,
      actorUserId: transfer.reversedByUserId || transfer.senderUserId,
      actorPartyId: transfer.senderPartyId,
      category: 'PAYMENT_SETTLEMENT_FINANCE',
      summary: `Wallet transfer ${transfer.transferReference} ${previous ? `${previous.status} -> ` : ''}${transfer.status}: ${transfer.currency} ${transfer.amount} from ${transfer.senderAccountNumber} to ${transfer.recipientAccountNumber}`
    });
    return structuredClone(cloned);
  }
  public getWalletTransfer(idOrReference: string): WalletTransferRecord | undefined {
    const direct = this.walletTransfers.get(idOrReference);
    if (direct) return structuredClone(direct);
    const byRef = Array.from(this.walletTransfers.values()).find(t => t.transferReference === idOrReference);
    return byRef ? structuredClone(byRef) : undefined;
  }
  public getWalletTransferByIdempotencyKey(senderPartyId: string, idempotencyKey: string): WalletTransferRecord | undefined {
    const found = Array.from(this.walletTransfers.values()).find(
      t => t.senderPartyId === senderPartyId && t.idempotencyKey === idempotencyKey
    );
    return found ? structuredClone(found) : undefined;
  }
  public listWalletTransfers(filter?: { partyId?: string; status?: string }): WalletTransferRecord[] {
    let list = Array.from(this.walletTransfers.values());
    if (filter?.partyId) {
      list = list.filter(t => t.senderPartyId === filter.partyId || t.recipientPartyId === filter.partyId);
    }
    if (filter?.status) {
      list = list.filter(t => t.status === filter.status);
    }
    return list
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map(t => structuredClone(t));
  }

  /**
   * Executes a wallet mutation as a single atomic unit of work. Snapshots the affected
   * wallets, wallet ledger, financial ledger, transfer records and audit journal; if the
   * callback throws, every change is rolled back so no partial debit/credit can persist.
   */
  public runAtomicWalletOperation<T>(walletIds: string[], fn: () => T): T {
    const walletSnapshots = walletIds
      .map(id => this.wallets.get(id))
      .filter((w): w is Wallet => Boolean(w))
      .map(w => structuredClone(w));
    const walletLedgerLen = this.walletLedger.length;
    const finLedgerLen = this.financialLedgerEntries.length;
    const transferSnapshot = new Map(
      Array.from(this.walletTransfers.entries()).map(([k, v]) => [k, structuredClone(v)])
    );
    const auditLen = this.auditJournal.length;
    const lastHash = this.lastBlockHash;
    try {
      const result = fn();
      this.flushRuntimePersistence();
      return result;
    } catch (err) {
      for (const snap of walletSnapshots) {
        this.wallets.set(snap.walletId, snap);
      }
      this.walletLedger.splice(walletLedgerLen);
      this.financialLedgerEntries.splice(finLedgerLen);
      this.walletTransfers = transferSnapshot;
      const removed = this.auditJournal.splice(auditLen);
      for (const ev of removed) {
        this.auditByEventId.delete((ev as any).eventId);
        for (const [k, v] of this.auditIdempotencyMap.entries()) {
          if (v === ev) this.auditIdempotencyMap.delete(k);
        }
      }
      this.lastBlockHash = lastHash;
      throw err;
    }
  }

  public saveWithdrawalRequest(req: WithdrawalRequest): WithdrawalRequest {
    const previous = this.withdrawalRequests.get(req.withdrawalId);
    const cloned = structuredClone(req);
    this.withdrawalRequests.set(req.withdrawalId, cloned);
    const transitionCount = Array.isArray(req.auditHistory) ? req.auditHistory.length : 0;
    this.recordAudit('WithdrawalRequest', req.withdrawalId, cloned, {
      idempotencyKey: `aud_wdr_${req.withdrawalId}_${req.status}_${transitionCount}_${req.updatedAt}`,
      beforeState: previous,
      afterState: cloned,
      actorUserId:
        req.reversedByUserId ||
        req.reconciledByUserId ||
        req.rejectedByUserId ||
        req.approvedByUserId ||
        req.requestedByUserId ||
        'SYSTEM',
      actorPartyId: req.partyId,
      organizationId: req.organizationId,
      summary: `Withdrawal ${req.withdrawalReference} state: ${previous ? `${previous.status} -> ` : ''}${req.status}`
    });
    return structuredClone(cloned);
  }
  public getWithdrawalRequest(withdrawalId: string): WithdrawalRequest | undefined {
    const req = this.withdrawalRequests.get(withdrawalId);
    return req ? { ...req } : undefined;
  }
  public getWithdrawalRequestByIdempotencyKey(partyId: string, idempotencyKey: string): WithdrawalRequest | undefined {
    const found = Array.from(this.withdrawalRequests.values()).find(
      w => w.partyId === partyId && w.idempotencyKey === idempotencyKey
    );
    return found ? { ...found } : undefined;
  }
  public listWithdrawalRequests(filter?: { partyId?: string; status?: string }): WithdrawalRequest[] {
    let list = Array.from(this.withdrawalRequests.values());
    if (filter?.partyId) {
      list = list.filter(w => w.partyId === filter.partyId);
    }
    if (filter?.status) {
      list = list.filter(w => w.status === filter.status);
    }
    return list
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map(w => ({ ...w }));
  }

  public saveFinancialTransaction(tx: FinancialTransaction): FinancialTransaction {
    this.financialTransactions.set(tx.transactionId, tx);
    this.recordAudit('FinancialTransaction', tx.transactionId, tx);
    return tx;
  }
  public getFinancialTransaction(id: string): FinancialTransaction | undefined { return this.financialTransactions.get(id); }
  public updateFinancialTransaction(tx: FinancialTransaction): FinancialTransaction {
    this.financialTransactions.set(tx.transactionId, tx);
    return tx;
  }

  // ============================================================
  // DOCUMENTS & SUPPORT
  // ============================================================

  public saveDocumentRecord(doc: DocumentRecord): DocumentRecord {
    this.documentRecords.set(doc.documentId, doc);
    this.recordAudit('Document', doc.documentId, doc);
    return doc;
  }
  public getDocumentRecord(id: string): DocumentRecord | undefined { return this.documentRecords.get(id); }
  public getAllDocumentRecords(): DocumentRecord[] { return Array.from(this.documentRecords.values()); }
  public updateDocumentRecord(doc: DocumentRecord): DocumentRecord {
    this.documentRecords.set(doc.documentId, doc);
    this.recordAudit('DocumentUpdated', doc.documentId, doc);
    return doc;
  }
  public deleteDocumentRecord(id: string): boolean {
    const deleted = this.documentRecords.delete(id);
    if (deleted) this.recordAudit('DocumentDeleted', id, { documentId: id });
    return deleted;
  }

  public saveDocumentBlob(storageKey: string, buffer: Buffer): void {
    this.documentBlobs.set(storageKey, buffer);
  }
  public getDocumentBlob(storageKey: string): Buffer | undefined {
    return this.documentBlobs.get(storageKey);
  }

  public saveDocumentAttachment(att: DocumentAttachment): DocumentAttachment {
    this.documentAttachments.set(att.attachmentId, att);
    return att;
  }
  public getAttachmentsForEntity(entityTable: string, entityId: string): DocumentAttachment[] {
    return Array.from(this.documentAttachments.values()).filter(
      a => a.entityTable === entityTable && a.entityId === entityId
    );
  }

  // ── MODULE 33: COMPLIANCE METHODS ─────────────────────────
  public saveComplianceRequirement(req: ComplianceRequirement): ComplianceRequirement {
    this.complianceRequirements.set(req.requirementId, req);
    this.recordAudit('ComplianceRequirement', req.requirementId, req);
    return req;
  }
  public getComplianceRequirement(id: string): ComplianceRequirement | undefined {
    return this.complianceRequirements.get(id);
  }
  public getAllComplianceRequirements(): ComplianceRequirement[] {
    return Array.from(this.complianceRequirements.values());
  }

  public saveComplianceAssessment(assessment: ComplianceAssessment): ComplianceAssessment {
    this.complianceAssessments.set(assessment.assessmentId, assessment);
    this.recordAudit('ComplianceAssessment', assessment.assessmentId, assessment);
    return assessment;
  }
  public getComplianceAssessment(id: string): ComplianceAssessment | undefined {
    return this.complianceAssessments.get(id);
  }
  public getAllComplianceAssessments(): ComplianceAssessment[] {
    return Array.from(this.complianceAssessments.values());
  }

  // ── MODULE 33: APPROVAL METHODS ───────────────────────────
  public saveApprovalRequest(req: ApprovalRequest): ApprovalRequest {
    this.approvalRequests.set(req.requestId, req);
    this.recordAudit('ApprovalRequest', req.requestId, req);
    return req;
  }
  public getApprovalRequest(id: string): ApprovalRequest | undefined {
    return this.approvalRequests.get(id);
  }
  public getAllApprovalRequests(): ApprovalRequest[] {
    return Array.from(this.approvalRequests.values());
  }

  public saveApprovalRule(rule: ApprovalWorkflowRule): ApprovalWorkflowRule {
    this.approvalRules.set(rule.ruleId, rule);
    this.recordAudit('ApprovalWorkflowRule', rule.ruleId, rule);
    return rule;
  }
  public getApprovalRule(requestType: ApprovalRequestType, orgId?: string, projId?: string): ApprovalWorkflowRule | undefined {
    if (projId) {
      const projRule = Array.from(this.approvalRules.values()).find(
        r => r.requestType === requestType && r.projectId === projId
      );
      if (projRule) return projRule;
    }
    if (orgId) {
      const orgRule = Array.from(this.approvalRules.values()).find(
        r => r.requestType === requestType && r.organizationId === orgId
      );
      if (orgRule) return orgRule;
    }
    return Array.from(this.approvalRules.values()).find(
      r => r.requestType === requestType && !r.organizationId && !r.projectId
    );
  }
  public getAllApprovalRules(): ApprovalWorkflowRule[] {
    return Array.from(this.approvalRules.values());
  }

  // ── MODULE 34: REPORTING & ANALYTICS ───────────────────────
  public saveScheduledReport(config: ScheduledReportConfig): ScheduledReportConfig {
    this.scheduledReports.set(config.configId, config);
    this.recordAudit('ScheduledReportConfig', config.configId, config);
    return config;
  }
  public getScheduledReport(configId: string): ScheduledReportConfig | undefined {
    return this.scheduledReports.get(configId);
  }
  public getAllScheduledReports(): ScheduledReportConfig[] {
    return Array.from(this.scheduledReports.values());
  }
  public deleteScheduledReport(configId: string): boolean {
    const deleted = this.scheduledReports.delete(configId);
    if (deleted) {
      this.recordAudit('ScheduledReportDeleted', configId, { deleted: true });
    }
    return deleted;
  }
  public saveReportExecution(record: ReportExecutionRecord): ReportExecutionRecord {
    this.reportExecutions.set(record.executionId, record);
    this.recordAudit('ReportExecutionRecord', record.executionId, record);
    return record;
  }
  public getReportExecution(executionId: string): ReportExecutionRecord | undefined {
    return this.reportExecutions.get(executionId);
  }
  public getAllReportExecutions(): ReportExecutionRecord[] {
    return Array.from(this.reportExecutions.values());
  }

  public saveSupportTicket(ticket: SupportTicket): SupportTicket {
    this.supportTickets.set(ticket.ticketId, ticket);
    this.recordAudit('SupportTicket', ticket.ticketId, ticket);
    this.flushRuntimePersistence();
    return ticket;
  }
  public getSupportTicket(id: string): SupportTicket | undefined { return this.supportTickets.get(id); }
  public getSupportTicketByNumber(ticketNumber: string): SupportTicket | undefined {
    return Array.from(this.supportTickets.values()).find(t => t.ticketNumber === ticketNumber);
  }
  public updateSupportTicket(ticket: SupportTicket): SupportTicket {
    this.supportTickets.set(ticket.ticketId, ticket);
    this.recordAudit('SupportTicketUpdated', ticket.ticketId, ticket);
    this.flushRuntimePersistence();
    return ticket;
  }
  public getAllSupportTickets(): SupportTicket[] {
    return Array.from(this.supportTickets.values());
  }
  public getSupportTicketsByParty(partyId: string): SupportTicket[] {
    return Array.from(this.supportTickets.values()).filter(t => t.raisedByPartyId === partyId);
  }
  public listSupportTickets(filters?: TicketFilterOptions): SupportTicket[] {
    let tickets = Array.from(this.supportTickets.values());
    if (!filters) return tickets;

    if (filters.status) {
      tickets = tickets.filter(t => t.ticketStatus === filters.status);
    }
    if (filters.priority) {
      tickets = tickets.filter(t => t.priority === filters.priority);
    }
    if (filters.category) {
      tickets = tickets.filter(t => t.category === filters.category);
    }
    if (filters.team) {
      tickets = tickets.filter(t => t.assignedTeam === filters.team);
    }
    if (filters.assignedAgentUserId) {
      tickets = tickets.filter(t => t.assignedAgentUserId === filters.assignedAgentUserId);
    }
    if (filters.requesterPartyId) {
      tickets = tickets.filter(t => t.raisedByPartyId === filters.requesterPartyId);
    }
    if (filters.organizationId) {
      tickets = tickets.filter(t => t.organizationId === filters.organizationId);
    }
    if (filters.relatedEntityType) {
      tickets = tickets.filter(t => t.relatedEntityType === filters.relatedEntityType);
    }
    if (filters.relatedEntityId) {
      tickets = tickets.filter(t => t.relatedEntityId === filters.relatedEntityId);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      tickets = tickets.filter(t =>
        t.ticketNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.raisedByName && t.raisedByName.toLowerCase().includes(q)) ||
        (t.relatedEntityReference && t.relatedEntityReference.toLowerCase().includes(q))
      );
    }
    return tickets;
  }

  public saveTicketMessage(msg: TicketMessage): TicketMessage {
    const existing = this.ticketMessages.get(msg.ticketId) || [];
    existing.push(msg);
    this.ticketMessages.set(msg.ticketId, existing);
    this.recordAudit('TicketMessage', msg.messageId, msg);
    return msg;
  }
  public getTicketMessages(ticketId: string): TicketMessage[] {
    return this.ticketMessages.get(ticketId) || [];
  }

  // ============================================================
  // WORKFLOW ENGINE
  // ============================================================

  public saveWorkflowDefinition(def: WorkflowDefinition): WorkflowDefinition {
    this.workflowDefinitions.set(def.workflowCode, def);
    return def;
  }
  public getWorkflowDefinition(code: string): WorkflowDefinition | undefined {
    return this.workflowDefinitions.get(code);
  }

  public saveWorkflowInstance(instance: WorkflowInstance): WorkflowInstance {
    this.workflowInstances.set(instance.instanceId, instance);
    return instance;
  }
  public getWorkflowInstance(id: string): WorkflowInstance | undefined {
    return this.workflowInstances.get(id);
  }
  public getWorkflowInstanceForEntity(entityTable: string, entityId: string): WorkflowInstance | undefined {
    return Array.from(this.workflowInstances.values()).find(
      i => i.entityTable === entityTable && i.entityId === entityId
    );
  }
  public updateWorkflowInstance(instance: WorkflowInstance): WorkflowInstance {
    this.workflowInstances.set(instance.instanceId, instance);
    return instance;
  }

  // ============================================================
  // INTELLIGENCE
  // ============================================================

  public saveInsight(insight: IntelligenceInsight): IntelligenceInsight {
    const key = insight.partyId || '__global__';
    const existing = this.insights.get(key) || [];
    existing.push(insight);
    this.insights.set(key, existing);
    return insight;
  }
  public getInsightsForParty(partyId: string): IntelligenceInsight[] {
    return this.insights.get(partyId) || [];
  }

  public saveFriProfile(profile: FinancingReadinessProfile): FinancingReadinessProfile {
    this.friProfiles.set(profile.partyId, profile);
    return profile;
  }
  public getFriProfile(partyId: string): FinancingReadinessProfile | undefined {
    return this.friProfiles.get(partyId);
  }

  // ============================================================
  // CONVENIENCE STATISTICS
  // ============================================================

  public getStats(): Record<string, number> {
    return {
      parties: this.parties.size,
      persons: this.persons.size,
      organizations: this.organizations.size,
      participants: this.participants.size,
      farms: this.farms.size,
      cropCycles: this.cropCycles.size,
      harvestEvents: this.harvestEvents.size,
      commodityLots: this.commodityLots.size,
      warehouses: this.warehouses.size,
      inventoryLedgerEntries: this.inventoryLedger.length,
      procurementTickets: this.procurementTickets.size,
      financialTransactions: this.financialTransactions.size,
      users: this.users.size,
      auditBlocks: this.auditJournal.length,
    };
  }

  /** Seed baseline commodity master data from the authoritative DB spec */
  public seedCommodityMaster(): void {
    const commodities: CommodityMaster[] = [
      { commodityCode: 'MAIZE', commonName: 'White / Yellow Maize', standardMoisturePct: 12.5, maxAcceptableMoisturePct: 15.0, maxAcceptableForeignMatterPct: 2.0, foreignMatterPenaltyRate: 0.0100, pricingUnit: 'METRIC_TON' },
      { commodityCode: 'SOYBEANS', commonName: 'Grain Soybeans', standardMoisturePct: 11.0, maxAcceptableMoisturePct: 13.5, maxAcceptableForeignMatterPct: 2.0, foreignMatterPenaltyRate: 0.0150, pricingUnit: 'METRIC_TON' },
      { commodityCode: 'PADDY_RICE', commonName: 'Paddy Rice', standardMoisturePct: 14.0, maxAcceptableMoisturePct: 16.0, maxAcceptableForeignMatterPct: 3.0, foreignMatterPenaltyRate: 0.0100, pricingUnit: 'METRIC_TON' },
      { commodityCode: 'SORGHUM', commonName: 'Red / White Sorghum', standardMoisturePct: 12.0, maxAcceptableMoisturePct: 14.5, maxAcceptableForeignMatterPct: 2.5, foreignMatterPenaltyRate: 0.0100, pricingUnit: 'METRIC_TON' },
      { commodityCode: 'SESAME', commonName: 'White / Brown Sesame Seeds', standardMoisturePct: 6.0, maxAcceptableMoisturePct: 8.0, maxAcceptableForeignMatterPct: 2.0, foreignMatterPenaltyRate: 0.0200, pricingUnit: 'METRIC_TON' },
      { commodityCode: 'COWPEA', commonName: 'Brown / White Eye Cowpea', standardMoisturePct: 11.0, maxAcceptableMoisturePct: 13.0, maxAcceptableForeignMatterPct: 2.0, foreignMatterPenaltyRate: 0.0150, pricingUnit: 'METRIC_TON' },
    ];
    commodities.forEach(c => this.saveCommodityMaster(c));
    this.seedDefaultQualityStandards();
  }

  public seedDefaultQualityStandards(): void {
    const maizeStandard: QualityStandard = {
      standardId: 'qs_maize_std_01',
      standardCode: 'QS-STD-MAIZE-V1',
      standardName: 'National White Maize Trading & Silo Standard',
      commodityCode: 'MAIZE',
      version: 1,
      isActive: true,
      defaultSamplingMethod: 'CONING_AND_QUARTERING',
      minSampleWeightGrams: 1000,
      attributes: [
        {
          attributeCode: 'MOISTURE',
          attributeName: 'Moisture Content',
          dataType: 'PERCENTAGE',
          unit: '%',
          minAcceptable: 10.0,
          maxAcceptable: 14.5,
          targetValue: 12.5,
          defectThreshold: 16.5,
          weightInScoring: 0.30,
          isMandatory: true
        },
        {
          attributeCode: 'FOREIGN_MATTER',
          attributeName: 'Foreign Matter / Impurities',
          dataType: 'PERCENTAGE',
          unit: '%',
          minAcceptable: 0.0,
          maxAcceptable: 2.0,
          targetValue: 0.5,
          defectThreshold: 5.0,
          weightInScoring: 0.20,
          isMandatory: true
        },
        {
          attributeCode: 'BROKEN_KERNELS',
          attributeName: 'Broken Kernels',
          dataType: 'PERCENTAGE',
          unit: '%',
          minAcceptable: 0.0,
          maxAcceptable: 5.0,
          targetValue: 1.0,
          defectThreshold: 10.0,
          weightInScoring: 0.20,
          isMandatory: true
        },
        {
          attributeCode: 'INSECT_DAMAGED',
          attributeName: 'Insect Damaged Grains',
          dataType: 'PERCENTAGE',
          unit: '%',
          minAcceptable: 0.0,
          maxAcceptable: 3.0,
          targetValue: 0.5,
          defectThreshold: 6.0,
          weightInScoring: 0.15,
          isMandatory: true
        },
        {
          attributeCode: 'AFLATOXIN',
          attributeName: 'Aflatoxin Contamination',
          dataType: 'NUMERIC',
          unit: 'ppb',
          minAcceptable: 0.0,
          maxAcceptable: 10.0,
          targetValue: 0.0,
          defectThreshold: 20.0,
          weightInScoring: 0.15,
          isMandatory: false
        }
      ],
      gradeRules: [
        {
          gradeCode: 'GRADE_1',
          gradeName: 'Grade 1 — Premium Export Standard',
          minCompositeScore: 85,
          maxMoisturePct: 13.0,
          maxForeignMatterPct: 1.5,
          maxDefectPct: 3.0,
          priceMultiplier: 1.05,
          description: 'Top export grade with optimal moisture and minimal foreign matter.'
        },
        {
          gradeCode: 'GRADE_2',
          gradeName: 'Grade 2 — Standard Commercial Milling',
          minCompositeScore: 70,
          maxMoisturePct: 14.5,
          maxForeignMatterPct: 2.5,
          maxDefectPct: 6.0,
          priceMultiplier: 1.00,
          description: 'Standard domestic commercial processing and milling grade.'
        },
        {
          gradeCode: 'GRADE_3',
          gradeName: 'Grade 3 — Feed & Industrial Grade',
          minCompositeScore: 50,
          maxMoisturePct: 15.5,
          maxForeignMatterPct: 4.0,
          maxDefectPct: 10.0,
          priceMultiplier: 0.85,
          description: 'Suitable for animal feed or industrial starch extraction with conditional discount.'
        },
        {
          gradeCode: 'REJECT',
          gradeName: 'Rejected / Substandard',
          minCompositeScore: 0,
          priceMultiplier: 0.0,
          description: 'Fails safety tolerances; rejected or quarantined for disposition.'
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const soybeanStandard: QualityStandard = {
      standardId: 'qs_soybeans_std_01',
      standardCode: 'QS-STD-SOY-V1',
      standardName: 'National Soybeans Crushing & Oilseed Standard',
      commodityCode: 'SOYBEANS',
      version: 1,
      isActive: true,
      defaultSamplingMethod: 'TRIER_PROBE',
      minSampleWeightGrams: 1000,
      attributes: [
        {
          attributeCode: 'MOISTURE',
          attributeName: 'Moisture Content',
          dataType: 'PERCENTAGE',
          unit: '%',
          minAcceptable: 9.0,
          maxAcceptable: 13.0,
          targetValue: 11.0,
          defectThreshold: 15.0,
          weightInScoring: 0.35,
          isMandatory: true
        },
        {
          attributeCode: 'FOREIGN_MATTER',
          attributeName: 'Foreign Matter / Pods',
          dataType: 'PERCENTAGE',
          unit: '%',
          minAcceptable: 0.0,
          maxAcceptable: 2.0,
          targetValue: 0.5,
          defectThreshold: 4.0,
          weightInScoring: 0.30,
          isMandatory: true
        },
        {
          attributeCode: 'DEFECT',
          attributeName: 'Split & Discolored Beans',
          dataType: 'PERCENTAGE',
          unit: '%',
          minAcceptable: 0.0,
          maxAcceptable: 5.0,
          targetValue: 2.0,
          defectThreshold: 8.0,
          weightInScoring: 0.35,
          isMandatory: true
        }
      ],
      gradeRules: [
        {
          gradeCode: 'GRADE_1',
          gradeName: 'Grade 1 — Premium Oil Extraction',
          minCompositeScore: 85,
          maxMoisturePct: 11.5,
          maxForeignMatterPct: 1.0,
          priceMultiplier: 1.05
        },
        {
          gradeCode: 'GRADE_2',
          gradeName: 'Grade 2 — Commercial Crushing',
          minCompositeScore: 70,
          maxMoisturePct: 13.0,
          maxForeignMatterPct: 2.0,
          priceMultiplier: 1.00
        },
        {
          gradeCode: 'GRADE_3',
          gradeName: 'Grade 3 — Feed Blend',
          minCompositeScore: 50,
          maxMoisturePct: 14.5,
          maxForeignMatterPct: 3.5,
          priceMultiplier: 0.85
        },
        {
          gradeCode: 'REJECT',
          gradeName: 'Rejected',
          minCompositeScore: 0,
          priceMultiplier: 0.0
        }
      ],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.saveQualityStandard(maizeStandard);
    this.saveQualityStandard(soybeanStandard);

    // Also register aliases for 2026 codes
    this.saveQualityStandard({ ...maizeStandard, standardId: 'qs_maize_std_02', standardCode: 'QS-MAIZE-2026' });
    this.saveQualityStandard({ ...soybeanStandard, standardId: 'qs_soybeans_std_02', standardCode: 'QS-SOY-2026' });
  }

  public seedLogisticsMaster(): void {
    const t1: Transporter = {
      transporterId: 'transporter_01',
      partyId: 'pty_transporter_01',
      companyName: 'Northern Haulage & Freight Ltd',
      fleetSize: 24,
      gitInsurancePolicyNumber: 'GIT-AXA-2026-9921',
      contactPhone: '+234 803 111 2233',
      contactEmail: 'dispatch@northernhaulage.ng',
      stateProvince: 'Kano',
      lgaDistrict: 'Nassarawa',
      address: '12 Bompai Industrial Estate, Kano',
      ratingTier: 'PLATINUM',
      isActive: true,
      createdAt: '2026-01-10T08:00:00Z'
    };

    const t2: Transporter = {
      transporterId: 'transporter_02',
      partyId: 'pty_transporter_02',
      companyName: 'Sahel Grain Transit Lines',
      fleetSize: 15,
      gitInsurancePolicyNumber: 'GIT-LEADWAY-2026-4402',
      contactPhone: '+234 802 333 4455',
      contactEmail: 'ops@saheltransit.ng',
      stateProvince: 'Kaduna',
      lgaDistrict: 'Kaduna South',
      address: '44 Kachia Road, Kaduna',
      ratingTier: 'GOLD',
      isActive: true,
      createdAt: '2026-01-15T09:00:00Z'
    };

    const t3: Transporter = {
      transporterId: 'transporter_03',
      partyId: 'pty_transporter_03',
      companyName: 'Arewa Agro Logistics',
      fleetSize: 8,
      gitInsurancePolicyNumber: 'GIT-CUSTODIAN-2026-1188',
      contactPhone: '+234 805 777 8899',
      contactEmail: 'support@arewalogistics.ng',
      stateProvince: 'Katsina',
      lgaDistrict: 'Funtua',
      address: '8 Grain Market Road, Funtua',
      ratingTier: 'GOLD',
      isActive: true,
      createdAt: '2026-02-01T10:00:00Z'
    };

    this.saveTransporter(t1);
    this.saveTransporter(t2);
    this.saveTransporter(t3);

    const v1: Vehicle = {
      vehicleId: 'veh_01',
      transporterId: 'transporter_01',
      licensePlateNumber: 'KAN-482-XA',
      vehicleType: 'FLATBED_30T',
      tareWeightKg: 12500,
      maxPayloadKg: 30000,
      isTrackedGps: true
    };

    const v2: Vehicle = {
      vehicleId: 'veh_02',
      transporterId: 'transporter_01',
      licensePlateNumber: 'KAN-891-ZB',
      vehicleType: 'BOX_TRUCK',
      tareWeightKg: 8200,
      maxPayloadKg: 15000,
      isTrackedGps: true
    };

    const v3: Vehicle = {
      vehicleId: 'veh_03',
      transporterId: 'transporter_02',
      licensePlateNumber: 'KAD-119-KD',
      vehicleType: 'FLATBED_30T',
      tareWeightKg: 12200,
      maxPayloadKg: 30000,
      isTrackedGps: true
    };

    const v4: Vehicle = {
      vehicleId: 'veh_04',
      transporterId: 'transporter_03',
      licensePlateNumber: 'KTN-552-FN',
      vehicleType: 'TIPPER_15T',
      tareWeightKg: 7800,
      maxPayloadKg: 15000,
      isTrackedGps: false
    };

    this.saveVehicle(v1);
    this.saveVehicle(v2);
    this.saveVehicle(v3);
    this.saveVehicle(v4);

    const d1: Driver = {
      driverId: 'drv_01',
      personId: 'psn_drv_01',
      transporterId: 'transporter_01',
      driverName: 'Ibrahim Musa',
      phone: '+234 803 555 0101',
      commercialLicenseNumber: 'KND-98231-COMM',
      licenseExpiry: '2028-05-14',
      isActive: true
    };

    const d2: Driver = {
      driverId: 'drv_02',
      personId: 'psn_drv_02',
      transporterId: 'transporter_01',
      driverName: 'Suleiman Garba',
      phone: '+234 803 555 0102',
      commercialLicenseNumber: 'KND-44120-COMM',
      licenseExpiry: '2027-11-20',
      isActive: true
    };

    const d3: Driver = {
      driverId: 'drv_03',
      personId: 'psn_drv_03',
      transporterId: 'transporter_02',
      driverName: 'Balarabe Yakubu',
      phone: '+234 802 666 0201',
      commercialLicenseNumber: 'KDD-11094-COMM',
      licenseExpiry: '2028-03-30',
      isActive: true
    };

    this.saveDriver(d1);
    this.saveDriver(d2);
    this.saveDriver(d3);

    const r1: LogisticsRoute = {
      routeId: 'route_01',
      routeCode: 'RT-KANO-LAGOS',
      routeName: 'Kano Hub to Lagos Apapa',
      originName: 'Kano Central Grain Silos',
      destinationName: 'Lagos Apapa Port Terminal',
      distanceKm: 995,
      estimatedHours: 24,
      corridorName: 'North-South Grain Corridor',
      isActive: true
    };

    const r2: LogisticsRoute = {
      routeId: 'route_02',
      routeCode: 'RT-KAD-IBADAN',
      routeName: 'Kaduna Storage to Ibadan Mill',
      originName: 'Kaduna Grain Depot',
      destinationName: 'Ibadan Processing Mill',
      distanceKm: 650,
      estimatedHours: 16,
      corridorName: 'Middle Belt Industrial Route',
      isActive: true
    };

    const r3: LogisticsRoute = {
      routeId: 'route_03',
      routeCode: 'RT-FUNTUA-KANO',
      routeName: 'Funtua Aggregation to Kano Hub',
      originName: 'Funtua Aggregation Center',
      destinationName: 'Kano Central Grain Silos',
      distanceKm: 140,
      estimatedHours: 3.5,
      corridorName: 'North-West Feeder Route',
      isActive: true
    };

    this.saveLogisticsRoute(r1);
    this.saveLogisticsRoute(r2);
    this.saveLogisticsRoute(r3);
  }

  public seedOrdersMaster(): void {
    if (!this.parties.has('pty_buyer_dangote')) {
      this.parties.set('pty_buyer_dangote', {
        partyId: 'pty_buyer_dangote',
        partyType: 'ORGANIZATION',
        legalName: 'Dangote Flour Mills Plc',
        tradeName: 'Dangote Agro',
        phoneNumber: '+234 803 111 2233',
        email: 'logistics@dangote-mills.com',
        kycTier: 'TIER_3_BIOMETRIC_LEGAL',
        roles: ['BUYER'],
        settlementAccount: {
          bankCode: '058',
          bankName: 'Guaranty Trust Bank',
          accountNumber: '0123456789',
          accountName: 'Dangote Flour Mills Plc',
          currency: 'NGN',
          isVerified: true
        },
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z'
      });
    }
    if (!this.parties.has('pty_buyer_nestle')) {
      this.parties.set('pty_buyer_nestle', {
        partyId: 'pty_buyer_nestle',
        partyType: 'ORGANIZATION',
        legalName: 'Nestle Nigeria Plc',
        tradeName: 'Nestle Foods',
        phoneNumber: '+234 802 999 8877',
        email: 'procurement@ng.nestle.com',
        kycTier: 'TIER_3_BIOMETRIC_LEGAL',
        roles: ['BUYER'],
        settlementAccount: {
          bankCode: '011',
          bankName: 'First Bank of Nigeria',
          accountNumber: '1122334455',
          accountName: 'Nestle Nigeria Plc',
          currency: 'NGN',
          isVerified: true
        },
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z'
      });
    }
    if (!this.parties.has('supplier_01')) {
      this.parties.set('supplier_01', {
        partyId: 'supplier_01',
        partyType: 'ORGANIZATION',
        legalName: 'Northern Grain Suppliers Co-op',
        tradeName: 'Northern Grain Suppliers',
        phoneNumber: '+234 805 555 4444',
        email: 'orders@northerngrain.ng',
        kycTier: 'TIER_3_BIOMETRIC_LEGAL',
        roles: ['SUPPLIER'],
        settlementAccount: {
          bankCode: '057',
          bankName: 'Zenith Bank',
          accountNumber: '2233445566',
          accountName: 'Northern Grain Suppliers',
          currency: 'NGN',
          isVerified: true
        },
        isActive: true,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z'
      });
    }

    const o1: Order = {
      orderId: 'ord_baseline_01',
      orderNumber: 'ORD-2026-10001',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_buyer_dangote',
      sellerPartyId: 'supplier_01',
      currency: 'NGN',
      subtotal: 9000000,
      deliveryFee: 150000,
      platformFee: 225000,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue: 9375000,
      paymentStatus: 'PAID',
      fulfillmentStatus: 'DELIVERED',
      status: 'DELIVERED',
      settlementEligible: true,
      settlementStatus: 'ELIGIBLE',
      deliveryAddress: {
        recipientName: 'Dangote Flour Mills Logistics',
        recipientPhone: '+234 803 111 2233',
        recipientEmail: 'logistics@dangote-mills.com',
        deliveryAddress: 'Plot 4 Commercial Road, Apapa',
        city: 'Lagos',
        stateProvince: 'Lagos',
        country: 'NGA',
        deliveryInstructions: 'Deliver to Gate 2 Weighbridge'
      },
      createdAt: '2026-10-01T08:00:00Z',
      updatedAt: '2026-10-03T16:00:00Z',
      completedAt: '2026-10-03T16:00:00Z'
    };

    const i1: OrderItem = {
      itemId: 'itm_ord1_01',
      orderId: 'ord_baseline_01',
      listingId: 'lst_001',
      sellerPartyId: 'supplier_01',
      sellerName: 'Northern Grain Suppliers Co-op',
      commodityCode: 'MAIZE',
      commodityName: 'Yellow Maize',
      lotId: 'lot_kno_mz_01',
      warehouseId: 'wh_kano_01',
      quantityMt: 30,
      quantityKg: 30000,
      dispatchedQuantityKg: 30000,
      deliveredQuantityKg: 30000,
      unitPrice: 300000,
      qualityGrade: 'GRADE_1',
      subtotalValue: 9000000,
      status: 'DELIVERED'
    };

    const ful1: OrderFulfillment = {
      fulfillmentId: 'ful_ord1_01',
      orderId: 'ord_baseline_01',
      sellerPartyId: 'supplier_01',
      shipmentId: 'ship_01',
      waybillNumber: 'WB-2026-00891',
      carrierName: 'Northern Haulage & Freight Ltd',
      status: 'DELIVERED',
      itemIds: ['itm_ord1_01'],
      dispatchedAt: '2026-10-02T06:00:00Z',
      deliveredAt: '2026-10-03T15:30:00Z',
      createdAt: '2026-10-01T09:00:00Z',
      updatedAt: '2026-10-03T15:30:00Z'
    };

    const o2: Order = {
      orderId: 'ord_baseline_02',
      orderNumber: 'ORD-2026-10002',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_buyer_nestle',
      sellerPartyId: 'supplier_02',
      currency: 'NGN',
      subtotal: 10400000,
      deliveryFee: 180000,
      platformFee: 260000,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue: 10840000,
      paymentStatus: 'PAID',
      fulfillmentStatus: 'IN_TRANSIT',
      status: 'IN_FULFILMENT',
      settlementEligible: false,
      settlementStatus: 'NOT_READY',
      deliveryAddress: {
        recipientName: 'Nestle Agbara Factory Receiving',
        recipientPhone: '+234 802 999 8877',
        recipientEmail: 'rawmaterials@nestle.ng',
        deliveryAddress: 'Km 32 Badagry Expressway, Agbara Industrial Estate',
        city: 'Agbara',
        stateProvince: 'Ogun',
        country: 'NGA'
      },
      createdAt: '2026-10-05T10:00:00Z',
      updatedAt: '2026-10-06T11:00:00Z'
    };

    const i2: OrderItem = {
      itemId: 'itm_ord2_01',
      orderId: 'ord_baseline_02',
      listingId: 'lst_002',
      sellerPartyId: 'supplier_02',
      sellerName: 'Arewa Premier Aggregators Ltd',
      commodityCode: 'SOYBEANS',
      commodityName: 'Food Grade Soybeans',
      lotId: 'lot_kad_sb_01',
      warehouseId: 'wh_kaduna_01',
      quantityMt: 20,
      quantityKg: 20000,
      dispatchedQuantityKg: 20000,
      deliveredQuantityKg: 0,
      unitPrice: 520000,
      qualityGrade: 'GRADE_1',
      subtotalValue: 10400000,
      status: 'DISPATCHED'
    };

    this.saveOrder(o1);
    this.saveOrderItems(o1.orderId, [i1]);
    this.saveOrderFulfillment(ful1);
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord1_01',
      orderId: o1.orderId,
      eventType: 'ORDER_CREATED',
      timestamp: '2026-10-01T08:00:00Z',
      title: 'Order Placed',
      description: 'Order created via Marketplace Checkout by Dangote Flour Mills.'
    });
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord1_02',
      orderId: o1.orderId,
      eventType: 'PAYMENT_CONFIRMED',
      timestamp: '2026-10-01T08:05:00Z',
      title: 'Payment Confirmed',
      description: 'Full payment of 9,375,000 NGN secured in escrow.'
    });
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord1_03',
      orderId: o1.orderId,
      eventType: 'INVENTORY_RESERVED',
      timestamp: '2026-10-01T08:06:00Z',
      title: 'Physical Stock Reserved',
      description: '30,000 kg allocated from Kano Central Silos (Lot lot_kno_mz_01).'
    });
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord1_04',
      orderId: o1.orderId,
      eventType: 'DISPATCHED',
      timestamp: '2026-10-02T06:00:00Z',
      title: 'Cargo Dispatched',
      description: 'Dispatched via Northern Haulage & Freight Ltd under Waybill WB-2026-00891.'
    });
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord1_05',
      orderId: o1.orderId,
      eventType: 'DELIVERED',
      timestamp: '2026-10-03T15:30:00Z',
      title: 'Delivery Completed',
      description: 'Cargo received and weighbridge verified at destination.'
    });
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord1_06',
      orderId: o1.orderId,
      eventType: 'POD_CONFIRMED',
      timestamp: '2026-10-03T16:00:00Z',
      title: 'Proof of Delivery Confirmed',
      description: 'OTP verified and signed by Receiving Officer. Eligible for vendor settlement.'
    });

    this.saveOrder(o2);
    this.saveOrderItems(o2.orderId, [i2]);
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord2_01',
      orderId: o2.orderId,
      eventType: 'ORDER_CREATED',
      timestamp: '2026-10-05T10:00:00Z',
      title: 'Order Placed',
      description: 'Order created via Marketplace Checkout by Nestle Agbara.'
    });
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord2_02',
      orderId: o2.orderId,
      eventType: 'PAYMENT_CONFIRMED',
      timestamp: '2026-10-05T10:04:00Z',
      title: 'Payment Confirmed',
      description: 'Full payment of 10,840,000 NGN confirmed.'
    });
    this.saveOrderTimelineEvent({
      eventId: 'evt_ord2_03',
      orderId: o2.orderId,
      eventType: 'DISPATCHED',
      timestamp: '2026-10-06T11:00:00Z',
      title: 'Dispatched In Transit',
      description: '20,000 kg Soybeans dispatched from Kaduna Grain Depot.'
    });
  }

  // ============================================================
  // MODULE 27 — PAYMENT MASTER SEED
  // ============================================================
  private seedPaymentsMaster(): void {
    // 1. Default Sandbox Provider Configuration
    const sandboxCfg: ProviderConfig = {
      providerCode: 'MADOX_SANDBOX',
      displayName: 'Madox Simulated Sandbox Gateway',
      environment: 'SANDBOX',
      isActive: true,
      isDefault: true,
      supportedMethods: ['CARD', 'BANK_TRANSFER', 'VIRTUAL_ACCOUNT', 'USSD'],
      feeStructure: {
        percentage: 1.5,
        fixed: 100,
        cap: 2000
      },
      supportedCurrencies: ['NGN', 'USD'],
      metadata: {
        description: 'Authoritative sandbox gateway adapter for testing and verification',
        settlementDelayHours: 0
      }
    };
    this.saveProviderConfig(sandboxCfg);

    // 2. Sudo Africa Payment Gateway Configuration (Module 28)
    const sudoCfg: any = {
      providerCode: 'SUDO_AFRICA',
      providerName: 'SUDO_AFRICA',
      displayName: 'Sudo Africa Payment Gateway',
      environment: process.env.SUDO_ENV === 'production' ? 'PRODUCTION' : 'SANDBOX',
      isActive: true,
      isEnabled: true,
      isDefault: false,
      supportedMethods: ['BANK_TRANSFER', 'VIRTUAL_ACCOUNT', 'ACCOUNT_TRANSFER', 'CARD'],
      feeStructure: {
        percentage: 0.5,
        fixed: 50,
        cap: 1000
      },
      supportedCurrencies: ['NGN', 'USD'],
      metadata: {
        description: 'Sudo Africa dedicated virtual collection accounts, NIP instant settlement and payouts',
        vaultId: process.env.SUDO_VAULT_ID || (process.env.SUDO_ENV === 'production' ? 'vdl2xefo5' : 'we0dsa28s'),
        baseUrl: process.env.SUDO_ENV === 'production' ? 'https://api.sudo.africa' : 'https://api.sandbox.sudo.cards',
        settlementDelayHours: 0
      }
    };
    this.saveProviderConfig(sudoCfg);

    // 3. Baseline Payment 1 (for Order ord_baseline_01)
    const intent1: PaymentIntent = {
      intentId: 'pi_baseline_01',
      orderId: 'ord_baseline_01',
      buyerPartyId: 'pty_buyer_dangote',
      amount: 9375000,
      currency: 'NGN',
      paymentReference: 'PAY-20261001-ORD1-001',
      idempotencyKey: 'idem_ord1_dangote_checkout',
      paymentPurpose: 'ORDER_PAYMENT',
      paymentMethodType: 'BANK_TRANSFER',
      provider: 'MADOX_SANDBOX',
      status: 'SUCCEEDED',
      metadata: {
        orderNumber: 'ORD-2026-10001',
        buyerName: 'Dangote Flour Mills Plc',
        notes: 'Full payment secured in escrow for 30 MT Maize purchase'
      },
      createdAt: '2026-10-01T08:02:00Z',
      expiresAt: '2026-10-01T09:02:00Z',
      completedAt: '2026-10-01T08:05:00Z'
    };
    this.savePaymentIntent(intent1);

    const tx1: PaymentTransaction = {
      transactionId: 'tx_baseline_01',
      intentId: intent1.intentId,
      orderId: 'ord_baseline_01',
      buyerPartyId: 'pty_buyer_dangote',
      amount: 9375000,
      feeAmount: 2000, // Capped fee
      netAmount: 9373000,
      currency: 'NGN',
      paymentReference: intent1.paymentReference,
      providerReference: 'MSB-TX-ORD1-001-SUCCESS',
      provider: 'MADOX_SANDBOX',
      paymentMethodType: 'BANK_TRANSFER',
      paymentPurpose: 'ORDER_PAYMENT',
      status: 'SUCCESSFUL',
      channelDetails: {
        bankName: 'Access Bank Nigeria',
        accountNumberEnding: '4821',
        transferReference: 'TRF-ACC-20261001-789'
      },
      providerRawResponse: {
        code: '00',
        message: 'Transaction Approved',
        providerTxId: 'MSB-TX-ORD1-001-SUCCESS'
      },
      createdAt: '2026-10-01T08:04:30Z',
      verifiedAt: '2026-10-01T08:05:00Z'
    };
    this.savePaymentTransaction(tx1);

    // 3. Baseline Payment 2 (for Order ord_baseline_02)
    const intent2: PaymentIntent = {
      intentId: 'pi_baseline_02',
      orderId: 'ord_baseline_02',
      buyerPartyId: 'pty_buyer_nestle',
      amount: 10840000,
      currency: 'NGN',
      paymentReference: 'PAY-20261005-ORD2-002',
      idempotencyKey: 'idem_ord2_nestle_checkout',
      paymentPurpose: 'ORDER_PAYMENT',
      paymentMethodType: 'VIRTUAL_ACCOUNT',
      provider: 'MADOX_SANDBOX',
      status: 'SUCCEEDED',
      metadata: {
        orderNumber: 'ORD-2026-10002',
        buyerName: 'Nestle Nigeria Plc',
        notes: 'Full payment secured in escrow for 20 MT Soybeans purchase'
      },
      createdAt: '2026-10-05T10:02:00Z',
      expiresAt: '2026-10-05T11:02:00Z',
      completedAt: '2026-10-05T10:04:00Z'
    };
    this.savePaymentIntent(intent2);

    const tx2: PaymentTransaction = {
      transactionId: 'tx_baseline_02',
      intentId: intent2.intentId,
      orderId: 'ord_baseline_02',
      buyerPartyId: 'pty_buyer_nestle',
      amount: 10840000,
      feeAmount: 2000, // Capped fee
      netAmount: 10838000,
      currency: 'NGN',
      paymentReference: intent2.paymentReference,
      providerReference: 'MSB-TX-ORD2-002-SUCCESS',
      provider: 'MADOX_SANDBOX',
      paymentMethodType: 'VIRTUAL_ACCOUNT',
      paymentPurpose: 'ORDER_PAYMENT',
      status: 'SUCCESSFUL',
      channelDetails: {
        bankName: 'Wema Bank (Madox Dedicated VA)',
        accountNumberEnding: '9102',
        virtualAccountName: 'MATIP-NESTLE-ESCROW'
      },
      providerRawResponse: {
        code: '00',
        message: 'Instant Inbound Settlement Verified',
        providerTxId: 'MSB-TX-ORD2-002-SUCCESS'
      },
      createdAt: '2026-10-05T10:03:30Z',
      verifiedAt: '2026-10-05T10:04:00Z'
    };
    this.savePaymentTransaction(tx2);
  }

  // ============================================================
  // MODULE 29: FEES, COMMISSIONS, SETTLEMENT & RECONCILIATION
  // ============================================================

  // 1. Fee Rules
  public saveFeeRule(rule: FeeRule): FeeRule {
    this.feeRules.set(rule.ruleId, { ...rule });
    this.recordAudit('FeeRule', rule.ruleId, rule);
    return { ...rule };
  }

  public getFeeRule(id: string): FeeRule | undefined {
    const r = this.feeRules.get(id);
    return r ? { ...r } : undefined;
  }

  public listFeeRules(filter?: { transactionType?: string; scope?: string; isActive?: boolean }): FeeRule[] {
    let list = Array.from(this.feeRules.values());
    if (filter?.transactionType) {
      list = list.filter(r => r.transactionType === filter.transactionType);
    }
    if (filter?.scope) {
      list = list.filter(r => r.scope === filter.scope);
    }
    if (filter?.isActive !== undefined) {
      list = list.filter(r => r.isActive === filter.isActive);
    }
    return list;
  }
  public getAllFeeRules(): FeeRule[] {
    return Array.from(this.feeRules.values()).map(r => ({ ...r }));
  }

  // 2. Commission Rules
  public saveCommissionRule(rule: CommissionRule): CommissionRule {
    this.commissionRules.set(rule.commissionRuleId, { ...rule });
    this.recordAudit('CommissionRule', rule.commissionRuleId, rule);
    return { ...rule };
  }

  public getCommissionRule(id: string): CommissionRule | undefined {
    const r = this.commissionRules.get(id);
    return r ? { ...r } : undefined;
  }

  public listCommissionRules(filter?: { vendorPartyId?: string; recipientRole?: string; isActive?: boolean }): CommissionRule[] {
    let list = Array.from(this.commissionRules.values());
    if (filter?.vendorPartyId) {
      list = list.filter(r => !r.vendorPartyId || r.vendorPartyId === filter.vendorPartyId);
    }
    if (filter?.recipientRole) {
      list = list.filter(r => r.recipientRole === filter.recipientRole);
    }
    if (filter?.isActive !== undefined) {
      list = list.filter(r => r.isActive === filter.isActive);
    }
    return list;
  }
  public getAllCommissionRules(): CommissionRule[] {
    return Array.from(this.commissionRules.values()).map(r => ({ ...r }));
  }

  // 3. Settlement Obligations
  public saveSettlementObligation(settlement: SettlementObligation): SettlementObligation {
    this.settlementObligations.set(settlement.settlementId, { ...settlement });
    this.recordAudit('SettlementObligation', settlement.settlementId, settlement);
    return { ...settlement };
  }

  public getSettlementObligation(id: string): SettlementObligation | undefined {
    const s = this.settlementObligations.get(id);
    return s ? { ...s } : undefined;
  }

  public getSettlementBySourceId(sourceId: string): SettlementObligation | undefined {
    const s = Array.from(this.settlementObligations.values()).find(o => o.sourceId === sourceId);
    return s ? { ...s } : undefined;
  }

  public listSettlementObligations(filter?: { beneficiaryPartyId?: string; status?: string; sourceType?: string }): SettlementObligation[] {
    let list = Array.from(this.settlementObligations.values());
    if (filter?.beneficiaryPartyId) {
      list = list.filter(s => s.beneficiaryPartyId === filter.beneficiaryPartyId);
    }
    if (filter?.status) {
      list = list.filter(s => s.status === filter.status);
    }
    if (filter?.sourceType) {
      list = list.filter(s => s.sourceType === filter.sourceType);
    }
    return list;
  }
  public getAllSettlementBatches(): SettlementObligation[] {
    return Array.from(this.settlementObligations.values()).map(s => ({ ...s }));
  }

  // 4. Financial Ledger Entries
  public recordFinancialLedgerEntry(entry: FinancialLedgerEntry): FinancialLedgerEntry {
    this.financialLedgerEntries.push({ ...entry });
    this.recordAudit('FinancialLedger', entry.ledgerId, entry);
    return { ...entry };
  }

  public listFinancialLedgerEntries(filter?: { settlementId?: string; partyId?: string; accountCode?: string }): FinancialLedgerEntry[] {
    let list = [...this.financialLedgerEntries];
    if (filter?.settlementId) {
      list = list.filter(e => e.settlementId === filter.settlementId);
    }
    if (filter?.partyId) {
      list = list.filter(e => e.partyId === filter.partyId);
    }
    if (filter?.accountCode) {
      list = list.filter(e => e.accountCode === filter.accountCode);
    }
    return list;
  }

  public deleteFinancialLedgerEntry(ledgerId: string): void {
    const idx = this.financialLedgerEntries.findIndex(e => e.ledgerId === ledgerId);
    if (idx >= 0) this.financialLedgerEntries.splice(idx, 1);
  }

  // 5. Financial Discrepancies
  public saveFinancialDiscrepancy(disc: FinancialDiscrepancy): FinancialDiscrepancy {
    this.financialDiscrepancies.set(disc.discrepancyId, { ...disc });
    this.recordAudit('FinancialDiscrepancy', disc.discrepancyId, disc);
    return { ...disc };
  }

  public recordFinancialDiscrepancy(disc: FinancialDiscrepancy): FinancialDiscrepancy {
    return this.saveFinancialDiscrepancy(disc);
  }

  public getFinancialDiscrepancy(id: string): FinancialDiscrepancy | undefined {
    const d = this.financialDiscrepancies.get(id);
    return d ? { ...d } : undefined;
  }

  public listFinancialDiscrepancies(filter?: { status?: string; severity?: string; sourceCategory?: string }): FinancialDiscrepancy[] {
    let list = Array.from(this.financialDiscrepancies.values());
    if (filter?.status) {
      list = list.filter(d => d.status === filter.status);
    }
    if (filter?.severity) {
      list = list.filter(d => d.severity === filter.severity);
    }
    if (filter?.sourceCategory) {
      list = list.filter(d => d.sourceCategory === filter.sourceCategory);
    }
    return list;
  }
  public getAllReconciliationDiscrepancies(): FinancialDiscrepancy[] {
    return Array.from(this.financialDiscrepancies.values()).map(d => ({ ...d }));
  }

  // 6. Financial Adjustments (Module 30)
  public saveFinancialAdjustment(adj: FinancialAdjustment): FinancialAdjustment {
    this.financialAdjustments.set(adj.adjustmentId, { ...adj });
    this.recordAudit('FinancialAdjustment', adj.adjustmentId, adj);
    return { ...adj };
  }

  public getFinancialAdjustment(id: string): FinancialAdjustment | undefined {
    const a = this.financialAdjustments.get(id);
    return a ? { ...a } : undefined;
  }

  public listFinancialAdjustments(filter?: {
    status?: string;
    relatedEntityType?: string;
    relatedEntityId?: string;
    adjustmentType?: string;
  }): FinancialAdjustment[] {
    let list = Array.from(this.financialAdjustments.values());
    if (filter?.status) {
      list = list.filter(a => a.status === filter.status);
    }
    if (filter?.relatedEntityType) {
      list = list.filter(a => a.relatedEntityType === filter.relatedEntityType);
    }
    if (filter?.relatedEntityId) {
      list = list.filter(a => a.relatedEntityId === filter.relatedEntityId);
    }
    if (filter?.adjustmentType) {
      list = list.filter(a => a.adjustmentType === filter.adjustmentType);
    }
    return list;
  }

  // 7. Master Finance Seeding
  private seedFinanceMaster(): void {
    const now = '2026-01-01T00:00:00Z';

    // 1. Platform Fee Rules
    const r1: FeeRule = {
      ruleId: 'fr_mkt_default',
      ruleCode: 'FR-MKT-DEFAULT',
      name: 'Marketplace Standard Trade Fee',
      description: 'Standard 2.5% trade fee applied to all commercial marketplace orders',
      scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER',
      feeType: 'COMBINED',
      percentageRate: 2.5,
      fixedAmount: 100,
      minFee: 100,
      maxFee: 50000,
      currency: 'NGN',
      effectiveFrom: now,
      version: 1,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    this.saveFeeRule(r1);

    const r2: FeeRule = {
      ruleId: 'fr_proc_default',
      ruleCode: 'FR-PROC-DEFAULT',
      name: 'Procurement Intake Standard Fee',
      description: 'Standard 1.5% platform intake fee for field aggregation tickets',
      scope: 'PLATFORM_DEFAULT',
      transactionType: 'PROCUREMENT_TICKET',
      feeType: 'PERCENTAGE',
      percentageRate: 1.5,
      fixedAmount: 50,
      minFee: 50,
      maxFee: 25000,
      currency: 'NGN',
      effectiveFrom: now,
      version: 1,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    this.saveFeeRule(r2);

    const r3: FeeRule = {
      ruleId: 'fr_log_default',
      ruleCode: 'FR-LOG-DEFAULT',
      name: 'Logistics Clearing Fee',
      description: 'Platform clearing and tracking fee for cargo transportation manifests',
      scope: 'PLATFORM_DEFAULT',
      transactionType: 'LOGISTICS_FEE',
      feeType: 'PERCENTAGE',
      percentageRate: 1.0,
      fixedAmount: 0,
      maxFee: 10000,
      currency: 'NGN',
      effectiveFrom: now,
      version: 1,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    this.saveFeeRule(r3);

    const r4: FeeRule = {
      ruleId: 'fr_org_nestle_pref',
      ruleCode: 'FR-ORG-NESTLE-PREF',
      name: 'Nestle Preferred Supplier Volume Discount Fee',
      description: 'Discounted 1.8% fee tier for high-volume institutional supplier partner',
      scope: 'ORGANIZATION',
      organizationId: 'pty_vendor_nestle_supplier_01',
      transactionType: 'MARKETPLACE_ORDER',
      feeType: 'PERCENTAGE',
      percentageRate: 1.8,
      fixedAmount: 0,
      maxFee: 40000,
      currency: 'NGN',
      effectiveFrom: now,
      version: 1,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    this.saveFeeRule(r4);

    // 2. Commission Agreements
    const c1: CommissionRule = {
      commissionRuleId: 'cr_treasury_std',
      ruleCode: 'CR-TREASURY-STD',
      name: 'Madox Platform Treasury Revenue Share',
      recipientPartyId: 'pty_madox_treasury',
      recipientRole: 'PLATFORM_TREASURY',
      transactionType: 'MARKETPLACE_ORDER',
      percentageRate: 1.5,
      fixedAmount: 0,
      currency: 'NGN',
      effectiveFrom: now,
      version: 1,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    this.saveCommissionRule(c1);

    const c2: CommissionRule = {
      commissionRuleId: 'cr_agg_zaria',
      ruleCode: 'CR-AGG-ZARIA',
      name: 'Zaria Aggregator Cooperative Trade Share',
      recipientPartyId: 'pty_aggregator_zaria',
      recipientRole: 'AGGREGATOR',
      transactionType: 'PROCUREMENT_TICKET',
      percentageRate: 3.0,
      fixedAmount: 0,
      currency: 'NGN',
      effectiveFrom: now,
      version: 1,
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    this.saveCommissionRule(c2);

    // 3. Baseline Settlement Obligations
    const stl1: SettlementObligation = {
      settlementId: 'stl_baseline_01',
      settlementReference: 'STL-20261003-ORD1-001',
      sourceType: 'MARKETPLACE_ORDER',
      sourceId: 'ord_baseline_01',
      orderNumber: 'ORD-2026-10001',
      payerPartyId: 'pty_buyer_dangote',
      beneficiaryPartyId: 'supplier_01',
      beneficiaryName: 'Northern Grain Suppliers Co-op',
      beneficiarySettlementAccount: {
        channel: 'BANK_TRANSFER',
        accountNumber: '2233445566',
        bankOrNetworkCode: '057',
        accountName: 'Northern Grain Suppliers'
      },
      grossAmount: 9375000,
      platformFee: 225000,
      commissionAmount: 140625,
      providerFee: 1000,
      deductionsTotal: 0,
      netPayableAmount: 9008375,
      currency: 'NGN',
      status: 'APPROVED',
      calculationBreakdown: {
        feeCalculations: [],
        commissionCalculations: [],
        deductions: []
      },
      approvedByUserId: 'usr_admin',
      approvedAt: '2026-10-03T16:00:00Z',
      approvalNotes: 'Authoritative settlement approved upon verified electronic weighbridge POD',
      ledgerEntryIds: ['fle_stl_01_dr', 'fle_stl_01_cr1', 'fle_stl_01_cr2'],
      createdAt: '2026-10-03T16:00:00Z',
      updatedAt: '2026-10-03T16:00:00Z'
    };
    this.saveSettlementObligation(stl1);

    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_stl_01_dr',
      entryNumber: 'FLE-20261003-001',
      settlementId: stl1.settlementId,
      orderId: 'ord_baseline_01',
      accountCode: 'ACCOUNTS_RECEIVABLE_ESCROW',
      entryType: 'DEBIT',
      amount: 9375000,
      currency: 'NGN',
      partyId: 'pty_buyer_dangote',
      narration: 'Escrow clearing receivable for Order ORD-2026-10001',
      timestamp: '2026-10-03T16:00:00Z'
    });
    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_stl_01_cr1',
      entryNumber: 'FLE-20261003-002',
      settlementId: stl1.settlementId,
      orderId: 'ord_baseline_01',
      accountCode: 'MADOX_PLATFORM_FEE_INCOME',
      entryType: 'CREDIT',
      amount: 225000,
      currency: 'NGN',
      partyId: 'pty_madox_agro',
      narration: 'Platform fee revenue for Order ORD-2026-10001',
      timestamp: '2026-10-03T16:00:00Z'
    });
    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_stl_01_cr2',
      entryNumber: 'FLE-20261003-003',
      settlementId: stl1.settlementId,
      orderId: 'ord_baseline_01',
      accountCode: 'ACCOUNTS_PAYABLE_SETTLEMENT',
      entryType: 'CREDIT',
      amount: 9150000,
      currency: 'NGN',
      partyId: 'supplier_01',
      narration: 'Vendor settlement obligation for Order ORD-2026-10001',
      timestamp: '2026-10-03T16:00:00Z'
    });

    const stl2: SettlementObligation = {
      settlementId: 'stl_baseline_02',
      settlementReference: 'STL-20261005-ORD2-001',
      sourceType: 'MARKETPLACE_ORDER',
      sourceId: 'ord_baseline_02',
      orderNumber: 'ORD-2026-10002',
      payerPartyId: 'pty_buyer_nestle',
      beneficiaryPartyId: 'pty_vendor_nestle_supplier_01',
      beneficiaryName: 'Kaduna Grain Growers Cooperative',
      beneficiarySettlementAccount: {
        channel: 'BANK_TRANSFER',
        accountNumber: '0987654321',
        bankOrNetworkCode: '058',
        accountName: 'Kaduna Grain Growers Cooperative'
      },
      grossAmount: 18225000,
      platformFee: 455625,
      commissionAmount: 273375,
      providerFee: 1000,
      deductionsTotal: 0,
      netPayableAmount: 17495000,
      currency: 'NGN',
      status: 'APPROVED',
      calculationBreakdown: {
        feeCalculations: [],
        commissionCalculations: [],
        deductions: []
      },
      approvedByUserId: 'usr_admin',
      approvedAt: '2026-10-05T12:00:00Z',
      approvalNotes: 'Authoritative settlement approved upon verified electronic weighbridge POD',
      ledgerEntryIds: ['fle_stl_02_dr', 'fle_stl_02_cr1', 'fle_stl_02_cr2', 'fle_stl_02_cr3', 'fle_stl_02_cr4'],
      createdAt: '2026-10-05T11:00:00Z',
      updatedAt: '2026-10-05T12:00:00Z'
    };
    this.saveSettlementObligation(stl2);

    // 4. Balanced Dual-Entry Financial Ledger for Baseline Settlement
    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_stl_02_dr',
      entryNumber: 'FLE-20261005-001',
      settlementId: stl2.settlementId,
      orderId: 'ord_baseline_02',
      accountCode: 'ACCOUNTS_RECEIVABLE_ESCROW',
      entryType: 'DEBIT',
      amount: 18225000,
      currency: 'NGN',
      partyId: 'pty_buyer_nestle',
      narration: 'Escrow clearing receivable for Order ORD-2026-10002',
      timestamp: '2026-10-05T12:00:00Z'
    });

    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_stl_02_cr1',
      entryNumber: 'FLE-20261005-002',
      settlementId: stl2.settlementId,
      orderId: 'ord_baseline_02',
      accountCode: 'VENDOR_SETTLEMENT_PAYABLE',
      entryType: 'CREDIT',
      amount: 17495000,
      currency: 'NGN',
      partyId: 'pty_vendor_nestle_supplier_01',
      narration: 'Net payable settlement to vendor for Order ORD-2026-10002',
      timestamp: '2026-10-05T12:00:00Z'
    });

    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_stl_02_cr2',
      entryNumber: 'FLE-20261005-003',
      settlementId: stl2.settlementId,
      orderId: 'ord_baseline_02',
      accountCode: 'PLATFORM_FEE_REVENUE',
      entryType: 'CREDIT',
      amount: 455625,
      currency: 'NGN',
      partyId: 'pty_madox_treasury',
      narration: 'Madox platform trade fee revenue for Order ORD-2026-10002',
      timestamp: '2026-10-05T12:00:00Z'
    });

    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_stl_02_cr3',
      entryNumber: 'FLE-20261005-004',
      settlementId: stl2.settlementId,
      orderId: 'ord_baseline_02',
      accountCode: 'COMMISSION_REVENUE',
      entryType: 'CREDIT',
      amount: 273375,
      currency: 'NGN',
      partyId: 'pty_madox_treasury',
      narration: 'Trade commission share for Order ORD-2026-10002',
      timestamp: '2026-10-05T12:00:00Z'
    });

    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_stl_02_cr4',
      entryNumber: 'FLE-20261005-005',
      settlementId: stl2.settlementId,
      orderId: 'ord_baseline_02',
      accountCode: 'PROVIDER_FEE_EXPENSE',
      entryType: 'CREDIT',
      amount: 1000,
      currency: 'NGN',
      partyId: 'pty_madox_treasury',
      narration: 'Gateway settlement processing fee for Order ORD-2026-10002',
      timestamp: '2026-10-05T12:00:00Z'
    });

    // 5. Baseline Financial Adjustment (Module 30)
    const adj1: FinancialAdjustment = {
      adjustmentId: 'adj_baseline_01',
      adjustmentReference: 'ADJ-20261005-001',
      relatedEntityType: 'ORDER',
      relatedEntityId: 'ord_baseline_02',
      adjustmentType: 'FEE_REBATE',
      direction: 'DEBIT',
      targetAccount: 'PLATFORM_FEE_REVENUE',
      balancingAccount: 'MANUAL_ADJUSTMENT_CLEARING',
      amount: 5000,
      currency: 'NGN',
      reason: 'Promotional trade rebate for high-volume harvest intake',
      supportingDocUrl: 'https://docs.madox.ng/rebates/promo-2026-01.pdf',
      status: 'APPROVED',
      requestedByUserId: 'usr_financier_01',
      requestedByUserEmail: 'finance@madox.ng',
      requestedAt: '2026-10-05T13:00:00Z',
      approvedByUserId: 'usr_admin',
      approvedByUserEmail: 'admin@madox.ng',
      approvedAt: '2026-10-05T13:30:00Z',
      ledgerEntryIds: ['fle_adj_01_dr', 'fle_adj_01_cr'],
      createdAt: '2026-10-05T13:00:00Z',
      updatedAt: '2026-10-05T13:30:00Z'
    };
    this.saveFinancialAdjustment(adj1);

    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_adj_01_dr',
      entryNumber: 'FLE-20261005-006',
      orderId: 'ord_baseline_02',
      accountCode: 'PLATFORM_FEE_REVENUE',
      entryType: 'DEBIT',
      amount: 5000,
      currency: 'NGN',
      narration: 'Fee rebate debit adjustment ADJ-20261005-001',
      timestamp: '2026-10-05T13:30:00Z'
    });

    this.recordFinancialLedgerEntry({
      ledgerId: 'fle_adj_01_cr',
      entryNumber: 'FLE-20261005-007',
      orderId: 'ord_baseline_02',
      accountCode: 'VENDOR_SETTLEMENT_PAYABLE',
      entryType: 'CREDIT',
      amount: 5000,
      currency: 'NGN',
      narration: 'Vendor credit balance for rebate ADJ-20261005-001',
      timestamp: '2026-10-05T13:30:00Z'
    });
  }

  // ============================================================
  // MODULE 31: FINANCING, GRANTS & CAPITAL ACCESS
  // ============================================================

  public saveFundingProvider(p: FundingProvider): FundingProvider {
    this.fundingProviders.set(p.providerId, p);
    this.recordAudit('FundingProvider', p.providerId, p);
    return p;
  }
  public getFundingProvider(id: string): FundingProvider | undefined {
    return this.fundingProviders.get(id);
  }
  public listFundingProviders(): FundingProvider[] {
    return Array.from(this.fundingProviders.values());
  }

  public saveFinancingOpportunity(o: FinancingOpportunity): FinancingOpportunity {
    this.financingOpportunities.set(o.opportunityId, o);
    this.recordAudit('FinancingOpportunity', o.opportunityId, o);
    return o;
  }
  public getFinancingOpportunity(id: string): FinancingOpportunity | undefined {
    return this.financingOpportunities.get(id);
  }
  public listFinancingOpportunities(): FinancingOpportunity[] {
    return Array.from(this.financingOpportunities.values());
  }

  public saveFinancingApplication(a: FinancingApplication): FinancingApplication {
    this.financingApplications.set(a.applicationId, a);
    this.recordAudit('FinancingApplication', a.applicationId, a);
    return a;
  }
  public getFinancingApplication(id: string): FinancingApplication | undefined {
    return this.financingApplications.get(id);
  }
  public listFinancingApplications(): FinancingApplication[] {
    return Array.from(this.financingApplications.values());
  }

  public saveFundingDecision(d: FundingDecision): FundingDecision {
    this.fundingDecisions.set(d.decisionId, d);
    this.recordAudit('FundingDecision', d.decisionId, d);
    return d;
  }
  public getFundingDecision(id: string): FundingDecision | undefined {
    return this.fundingDecisions.get(id);
  }
  public getFundingDecisionByApplicationId(applicationId: string): FundingDecision | undefined {
    return Array.from(this.fundingDecisions.values()).find(d => d.applicationId === applicationId);
  }

  public saveFinancingDisbursement(d: FinancingDisbursement): FinancingDisbursement {
    this.financingDisbursements.set(d.disbursementId, d);
    this.recordAudit('FinancingDisbursement', d.disbursementId, d);
    return d;
  }
  public getFinancingDisbursement(id: string): FinancingDisbursement | undefined {
    return this.financingDisbursements.get(id);
  }
  public listFinancingDisbursements(applicationId?: string): FinancingDisbursement[] {
    const all = Array.from(this.financingDisbursements.values());
    if (applicationId) {
      return all.filter(d => d.applicationId === applicationId);
    }
    return all;
  }

  private seedFinancingMaster(): void {
    const now = '2026-10-06T10:00:00Z';

    // 1. Providers
    const boa: FundingProvider = {
      providerId: 'fprov_boa_01',
      name: 'Bank of Agriculture (BOA Nigeria)',
      organizationId: 'org_boa_01',
      providerType: 'COMMERCIAL_BANK',
      contactEmail: 'agri-desk@boa.gov.ng',
      contactPhone: '+234 802 000 1122',
      website: 'https://boa.gov.ng',
      supportedRegions: ['Kano', 'Kaduna', 'Katsina', 'Jigawa', 'Niger', 'Oyo'],
      supportedCommodities: ['MAIZE', 'SOYBEANS', 'PADDY_RICE', 'SORGHUM'],
      verificationStatus: 'VERIFIED',
      verifiedByUserId: 'usr_admin',
      verifiedAt: now,
      relationshipOwnerUserId: 'usr_admin',
      notes: 'Authoritative national agricultural development bank.',
      createdAt: now,
      updatedAt: now
    };
    this.saveFundingProvider(boa);

    const waaf: FundingProvider = {
      providerId: 'fprov_waaf_02',
      name: 'West Africa Agri-Impact Fund',
      providerType: 'IMPACT_FUND',
      contactEmail: 'grants@waafund.org',
      contactPhone: '+234 803 555 4433',
      website: 'https://waafund.org',
      supportedRegions: ['ALL'],
      supportedCommodities: ['SOYBEANS', 'PADDY_RICE', 'COWPEA', 'SESAME'],
      verificationStatus: 'VERIFIED',
      verifiedByUserId: 'usr_admin',
      verifiedAt: now,
      notes: 'Donor and impact grant partner focusing on climate resilience.',
      createdAt: now,
      updatedAt: now
    };
    this.saveFundingProvider(waaf);

    const nirsal: FundingProvider = {
      providerId: 'fprov_nirsal_03',
      name: 'NIRSAL Agricultural Asset Finance Desk',
      providerType: 'GOVERNMENT_AGENCY',
      contactEmail: 'asset-desk@nirsal.com',
      contactPhone: '+234 809 111 2233',
      website: 'https://nirsal.com',
      supportedRegions: ['ALL'],
      supportedCommodities: ['ALL'],
      verificationStatus: 'VERIFIED',
      verifiedByUserId: 'usr_admin',
      verifiedAt: now,
      notes: 'Federal risk-sharing credit and equipment finance program.',
      createdAt: now,
      updatedAt: now
    };
    this.saveFundingProvider(nirsal);

    const sahel: FundingProvider = {
      providerId: 'fprov_sahel_04',
      name: 'Sahel Cooperative Capital Alliance',
      providerType: 'COOPERATIVE_FUND',
      contactEmail: 'desk@sahelalliance.ng',
      contactPhone: '+234 811 222 3344',
      supportedRegions: ['Kano', 'Sokoto', 'Kebbi', 'Zamfara'],
      supportedCommodities: ['MAIZE', 'SORGHUM', 'MILLET'],
      verificationStatus: 'PENDING_VERIFICATION',
      notes: 'Regional cooperative finance initiative pending compliance verification.',
      createdAt: now,
      updatedAt: now
    };
    this.saveFundingProvider(sahel);

    // 2. Opportunities
    const opp1: FinancingOpportunity = {
      opportunityId: 'fop_kano_maize_01',
      title: 'Kano Commercial Grain Cluster Working Capital Facility',
      description: 'Concessionary seasonal working capital facility for commercial grain producers and registered cooperatives.',
      providerId: boa.providerId,
      providerName: boa.name,
      opportunityType: 'WORKING_CAPITAL',
      targetParticipants: ['FARMER', 'COOPERATIVE', 'AGGREGATOR'],
      supportedLocations: ['Kano', 'Kaduna'],
      supportedCommodities: ['MAIZE', 'SOYBEANS'],
      minAmount: 500000,
      maxAmount: 5000000,
      currency: 'NGN',
      interestRatePct: 9.5,
      tenorMonthsMin: 6,
      tenorMonthsMax: 12,
      criteria: {
        minFarmHectares: 2.0,
        minFriScore: 50,
        requiredKycTier: 'TIER_2_GOVT_ID',
        allowedLocations: ['Kano', 'Kaduna'],
        allowedCommodities: ['MAIZE', 'SOYBEANS'],
        requiredDocuments: ['GOVT_ID', 'FARM_TITLE_OR_LEASE']
      },
      requiredDocuments: ['GOVT_ID', 'FARM_TITLE_OR_LEASE'],
      applicationOpeningDate: '2026-10-01T00:00:00Z',
      applicationClosingDate: '2026-12-31T23:59:59Z',
      termsAndConditions: 'Subject to verified harvest off-take agreement and post-harvest repayment.',
      applicationInstructions: 'Ensure farm coordinates and KYC documents are verified before submission.',
      status: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
      source: 'Bank of Agriculture Commercial Desk',
      ruleVersion: 'v1.0',
      createdByUserId: 'usr_admin',
      createdAt: now,
      updatedAt: now
    };
    this.saveFinancingOpportunity(opp1);

    const opp2: FinancingOpportunity = {
      opportunityId: 'fop_climate_soy_02',
      title: '2026 Climate-Smart Smallholder Soybean Production Grant',
      description: 'Non-repayable catalytic grant supporting smallholder soybean farmers adopting certified inoculation seeds.',
      providerId: waaf.providerId,
      providerName: waaf.name,
      opportunityType: 'GRANT',
      targetParticipants: ['FARMER', 'PRODUCER'],
      supportedLocations: ['ALL'],
      supportedCommodities: ['SOYBEANS', 'PADDY_RICE'],
      minAmount: 250000,
      maxAmount: 1500000,
      currency: 'NGN',
      interestRatePct: 0.0,
      tenorMonthsMin: 0,
      tenorMonthsMax: 0,
      criteria: {
        minFarmHectares: 1.0,
        requiredKycTier: 'TIER_1_BASIC',
        requiredDocuments: ['GOVT_ID']
      },
      requiredDocuments: ['GOVT_ID'],
      applicationOpeningDate: '2026-09-15T00:00:00Z',
      applicationClosingDate: '2026-11-30T23:59:59Z',
      termsAndConditions: 'Must provide proof of seed planting and agronomic monitoring by assigned field officers.',
      applicationInstructions: 'Submit application through the MATIP Capital & Grants portal.',
      status: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
      source: 'West Africa Agri-Impact Fund Secretariat',
      ruleVersion: 'v1.0',
      createdByUserId: 'usr_admin',
      createdAt: now,
      updatedAt: now
    };
    this.saveFinancingOpportunity(opp2);

    const opp3: FinancingOpportunity = {
      opportunityId: 'fop_solar_irrigation_03',
      title: 'Smallholder Solar Irrigation & Tractor Asset Scheme',
      description: 'Asset-backed equipment financing for high-efficiency solar water pumps and mechanized land preparation.',
      providerId: nirsal.providerId,
      providerName: nirsal.name,
      opportunityType: 'EQUIPMENT_FINANCING',
      targetParticipants: ['FARMER', 'COOPERATIVE', 'AGGREGATOR'],
      supportedLocations: ['ALL'],
      supportedCommodities: ['ALL'],
      minAmount: 1000000,
      maxAmount: 10000000,
      currency: 'NGN',
      interestRatePct: 7.5,
      tenorMonthsMin: 12,
      tenorMonthsMax: 36,
      criteria: {
        minFarmHectares: 3.0,
        minFriScore: 60,
        requiredDocuments: ['GOVT_ID', 'FARM_TITLE_OR_LEASE', 'COOP_ATTESTATION']
      },
      requiredDocuments: ['GOVT_ID', 'FARM_TITLE_OR_LEASE', 'COOP_ATTESTATION'],
      applicationOpeningDate: '2026-10-01T00:00:00Z',
      applicationClosingDate: '2027-03-31T23:59:59Z',
      termsAndConditions: 'Asset remains hypothecated until full liquidation of term financing.',
      applicationInstructions: 'Cooperative endorsement required for aggregators.',
      status: 'PUBLISHED',
      verificationStatus: 'VERIFIED',
      source: 'NIRSAL Equipment Operations',
      ruleVersion: 'v1.1',
      createdByUserId: 'usr_admin',
      createdAt: now,
      updatedAt: now
    };
    this.saveFinancingOpportunity(opp3);

    const opp4: FinancingOpportunity = {
      opportunityId: 'fop_agro_expansion_04',
      title: 'Agro-Processing & Milling Expansion Loan (Draft)',
      description: 'Long-term debt for post-harvest cleaning, destoning, and bagging equipment.',
      providerId: sahel.providerId,
      providerName: sahel.name,
      opportunityType: 'LOAN',
      targetParticipants: ['PROCESSOR', 'AGGREGATOR'],
      supportedLocations: ['Kano', 'Sokoto'],
      supportedCommodities: ['MAIZE', 'SORGHUM'],
      minAmount: 5000000,
      maxAmount: 25000000,
      currency: 'NGN',
      criteria: {
        minFriScore: 75
      },
      requiredDocuments: ['CAC_CERTIFICATE', 'FINANCIAL_STATEMENTS_2Y'],
      applicationOpeningDate: '2026-11-01T00:00:00Z',
      applicationClosingDate: '2027-05-31T23:59:59Z',
      termsAndConditions: 'Draft term sheet subject to provider verification.',
      applicationInstructions: 'Not yet accepting public submissions.',
      status: 'DRAFT',
      verificationStatus: 'UNVERIFIED',
      source: 'Sahel Alliance Pilot',
      ruleVersion: 'v0.9',
      createdByUserId: 'usr_admin',
      createdAt: now,
      updatedAt: now
    };
    this.saveFinancingOpportunity(opp4);

    // 3. Baseline Application
    const app1: FinancingApplication = {
      applicationId: 'fapp_baseline_01',
      applicationReference: 'MADOX-CAP-2026-0001',
      opportunityId: opp1.opportunityId,
      opportunityTitle: opp1.title,
      opportunityType: opp1.opportunityType,
      providerId: boa.providerId,
      providerName: boa.name,
      participantId: 'part_001',
      partyId: 'pty_farmer_01',
      applicantName: 'Amina Bello',
      organizationId: 'org_coop_kano',
      requestedAmount: 1500000,
      currency: 'NGN',
      purpose: 'Dry-season hybrid maize seeds, fertilizer inputs, and tractor hiring for 3.5ha in Kano.',
      tenorMonths: 8,
      status: 'UNDER_INITIAL_REVIEW',
      attachedDocuments: [
        {
          docId: 'doc_att_01',
          docType: 'GOVT_ID',
          fileName: 'amina_bello_nin_slip.pdf',
          fileUrl: 'https://docs.madox.ng/compliance/part_001/nin.pdf',
          status: 'VERIFIED',
          uploadedAt: '2026-10-02T09:00:00Z',
          verifiedAt: '2026-10-02T10:30:00Z',
          verifiedBy: 'usr_admin'
        },
        {
          docId: 'doc_att_02',
          docType: 'FARM_TITLE_OR_LEASE',
          fileName: 'kano_farm_lease_agreement.pdf',
          fileUrl: 'https://docs.madox.ng/compliance/part_001/lease.pdf',
          status: 'VERIFIED',
          uploadedAt: '2026-10-02T09:15:00Z',
          verifiedAt: '2026-10-02T11:00:00Z',
          verifiedBy: 'usr_admin'
        }
      ],
      infoRequests: [],
      internalReviewNotes: 'Farmer has verified 3.5ha registered in Wudil, Kano. Good yield history in Season 2025-A.',
      readinessSnapshot: {
        score: 72,
        riskCategory: 'GROWTH_B',
        hectares: 3.5,
        crops: ['MAIZE', 'SOYBEANS'],
        assessmentDate: '2026-10-02T09:00:00Z'
      },
      disbursements: [],
      timeline: [
        {
          event: 'APPLICATION_DRAFTED',
          timestamp: '2026-10-02T08:30:00Z',
          actorId: 'usr_farmer_01',
          actorRole: 'FARMER',
          notes: 'Initial application draft saved.'
        },
        {
          event: 'APPLICATION_SUBMITTED',
          timestamp: '2026-10-02T09:30:00Z',
          actorId: 'usr_farmer_01',
          actorRole: 'FARMER',
          notes: 'Completed application submitted with required documents.'
        },
        {
          event: 'REVIEW_COMMENCED',
          timestamp: '2026-10-03T10:00:00Z',
          actorId: 'usr_admin',
          actorRole: 'FINANCIER',
          notes: 'Initial desk compliance review initiated.'
        }
      ],
      submittedAt: '2026-10-02T09:30:00Z',
      createdAt: '2026-10-02T08:30:00Z',
      updatedAt: '2026-10-03T10:00:00Z'
    };
    this.saveFinancingApplication(app1);
  }

  private seedCustomerCareMaster(): void {
    const t1: SupportTicket = {
      ticketId: 'tic_seed_001',
      ticketNumber: 'TIC-2026-0001',
      raisedByPartyId: 'pty_m3_001',
      raisedByUserId: 'usr_farmer_01',
      raisedByEmail: 'amina.bello@example.com',
      raisedByName: 'Amina Bello',
      requesterRole: 'FARMER',
      organizationId: 'org_coop_001',
      category: 'PAYMENTS',
      priority: 'HIGH',
      subject: 'Disbursement delay for Maize procurement ticket #TKT-001',
      description: 'My delivery of 25 MT white maize was confirmed at Kano grain silo 3 days ago, but the bank disbursement has not reflected in my account.',
      ticketStatus: 'IN_PROGRESS',
      assignedAgentUserId: 'usr_support_01',
      assignedAgentName: 'Farida Support',
      assignedTeam: 'FINANCE_SUPPORT',
      relatedEntityType: 'PAYMENT',
      relatedEntityId: 'pi_demo_001',
      relatedEntityReference: 'PAY-2026-0001',
      attachments: [],
      statusHistory: [
        {
          transitionId: 'tr_seed_01',
          fromStatus: 'OPEN',
          toStatus: 'ASSIGNED',
          changedByUserId: 'usr_admin',
          changedByName: 'Madox Admin',
          changedByRole: 'MADOX_ADMIN',
          reason: 'Assigned to Finance team',
          timestamp: '2026-10-04T10:00:00Z'
        },
        {
          transitionId: 'tr_seed_02',
          fromStatus: 'ASSIGNED',
          toStatus: 'IN_PROGRESS',
          changedByUserId: 'usr_support_01',
          changedByName: 'Farida Support',
          changedByRole: 'CUSTOMER_CARE',
          reason: 'Investigating payment batch with Sudo Africa',
          timestamp: '2026-10-04T10:30:00Z'
        }
      ],
      escalationHistory: [],
      firstResponseAt: '2026-10-04T10:30:00Z',
      lastMessageAt: '2026-10-04T11:00:00Z',
      createdAt: '2026-10-04T09:15:00Z',
      updatedAt: '2026-10-04T11:00:00Z'
    };
    this.saveSupportTicket(t1);

    this.saveTicketMessage({
      messageId: 'msg_seed_001',
      ticketId: 'tic_seed_001',
      senderUserId: 'usr_farmer_01',
      senderPartyId: 'pty_m3_001',
      senderName: 'Amina Bello',
      senderRole: 'FARMER',
      messageBody: 'My delivery of 25 MT white maize was confirmed at Kano grain silo 3 days ago, but the bank disbursement has not reflected in my account.',
      isInternalNote: false,
      sentAt: '2026-10-04T09:15:00Z'
    });

    this.saveTicketMessage({
      messageId: 'msg_seed_002',
      ticketId: 'tic_seed_001',
      senderUserId: 'usr_support_01',
      senderPartyId: 'pty_support_01',
      senderName: 'Farida Support',
      senderRole: 'CUSTOMER_CARE',
      messageBody: 'Checked Sudo Africa gateway. Transaction batch was placed in pending batch due to CBN settlement window. Resubmission scheduled for 14:00.',
      isInternalNote: true, // Internal Note: must NOT be visible to requester
      sentAt: '2026-10-04T10:30:00Z'
    });

    this.saveTicketMessage({
      messageId: 'msg_seed_003',
      ticketId: 'tic_seed_001',
      senderUserId: 'usr_support_01',
      senderPartyId: 'pty_support_01',
      senderName: 'Farida Support',
      senderRole: 'CUSTOMER_CARE',
      messageBody: 'Hello Amina, we have verified your ticket. The payment batch is processing with our banking provider and will clear within 2 hours.',
      isInternalNote: false,
      sentAt: '2026-10-04T11:00:00Z'
    });

    const t2: SupportTicket = {
      ticketId: 'tic_seed_002',
      ticketNumber: 'TIC-2026-0002',
      raisedByPartyId: 'pty_buyer_001',
      raisedByUserId: 'usr_buyer_01',
      raisedByEmail: 'procurement@grandcereals.ng',
      raisedByName: 'Grand Cereals Procurement',
      requesterRole: 'BUYER',
      category: 'DELIVERY_LOGISTICS',
      priority: 'URGENT',
      subject: 'Delivery truck breakdown on Route Kaduna-Jos for Order #ORD-2026-001',
      description: 'Driver reported axle failure near Saminaka. 30 MT Grade A soybeans at risk of rain exposure.',
      ticketStatus: 'ESCALATED',
      assignedAgentUserId: 'usr_support_02',
      assignedAgentName: 'Tariq Ops',
      assignedTeam: 'LOGISTICS_SUPPORT',
      relatedEntityType: 'ORDER',
      relatedEntityId: 'ord_seed_001',
      relatedEntityReference: 'ORD-2026-001',
      attachments: [],
      statusHistory: [
        {
          transitionId: 'tr_seed_03',
          fromStatus: 'OPEN',
          toStatus: 'ESCALATED',
          changedByUserId: 'usr_support_02',
          changedByName: 'Tariq Ops',
          changedByRole: 'CUSTOMER_CARE',
          reason: 'High-risk transit disruption requiring fleet intervention',
          timestamp: '2026-10-05T08:45:00Z'
        }
      ],
      escalationHistory: [
        {
          escalationId: 'esc_seed_01',
          fromTeam: 'GENERAL_SUPPORT',
          toTeam: 'LOGISTICS_SUPPORT',
          escalatedByUserId: 'usr_support_02',
          escalatedByName: 'Tariq Ops',
          escalatedByRole: 'CUSTOMER_CARE',
          reason: 'Breakdown requires emergency carrier replacement',
          previousPriority: 'HIGH',
          newPriority: 'URGENT',
          escalatedAt: '2026-10-05T08:45:00Z'
        }
      ],
      lastMessageAt: '2026-10-05T09:00:00Z',
      createdAt: '2026-10-05T08:30:00Z',
      updatedAt: '2026-10-05T09:00:00Z'
    };
    this.saveSupportTicket(t2);

    this.saveTicketMessage({
      messageId: 'msg_seed_004',
      ticketId: 'tic_seed_002',
      senderUserId: 'usr_buyer_01',
      senderPartyId: 'pty_buyer_001',
      senderName: 'Grand Cereals Procurement',
      senderRole: 'BUYER',
      messageBody: 'Driver reported axle failure near Saminaka. 30 MT Grade A soybeans at risk of rain exposure.',
      isInternalNote: false,
      sentAt: '2026-10-05T08:30:00Z'
    });

    this.saveTicketMessage({
      messageId: 'msg_seed_005',
      ticketId: 'tic_seed_002',
      senderUserId: 'usr_support_02',
      senderPartyId: 'pty_support_02',
      senderName: 'Tariq Ops',
      senderRole: 'CUSTOMER_CARE',
      messageBody: 'Coordinated with Northern Haulage dispatch. Relief vehicle truck reg KAD-492-XA dispatched from Jos.',
      isInternalNote: true, // Internal note
      sentAt: '2026-10-05T09:00:00Z'
    });

    const t3: SupportTicket = {
      ticketId: 'tic_seed_003',
      ticketNumber: 'TIC-2026-0003',
      raisedByPartyId: 'pty_agg_001',
      raisedByUserId: 'usr_agg_01',
      raisedByEmail: 'operations@kanograins.ng',
      raisedByName: 'Musa Ibrahim',
      requesterRole: 'AGGREGATOR',
      category: 'QUALITY_DISPUTE',
      priority: 'NORMAL',
      subject: 'Moisture content dispute on Sorghum Lot #LOT-2026-088',
      description: 'Warehouse QC logged moisture at 14.2% while field testing recorded 12.8%. Requesting joint re-test.',
      ticketStatus: 'OPEN',
      assignedTeam: 'QUALITY_OPERATIONS',
      relatedEntityType: 'COMMODITY_LOT',
      relatedEntityId: 'lot_sorghum_088',
      relatedEntityReference: 'LOT-2026-088',
      attachments: [],
      statusHistory: [],
      escalationHistory: [],
      lastMessageAt: '2026-10-06T11:00:00Z',
      createdAt: '2026-10-06T11:00:00Z',
      updatedAt: '2026-10-06T11:00:00Z'
    };
    this.saveSupportTicket(t3);

    this.saveTicketMessage({
      messageId: 'msg_seed_006',
      ticketId: 'tic_seed_003',
      senderUserId: 'usr_agg_01',
      senderPartyId: 'pty_agg_001',
      senderName: 'Musa Ibrahim',
      senderRole: 'AGGREGATOR',
      messageBody: 'Warehouse QC logged moisture at 14.2% while field testing recorded 12.8%. Requesting joint re-test.',
      isInternalNote: false,
      sentAt: '2026-10-06T11:00:00Z'
    });

    const t4: SupportTicket = {
      ticketId: 'tic_seed_004',
      ticketNumber: 'TIC-2026-0004',
      raisedByPartyId: 'pty_m3_001',
      raisedByUserId: 'usr_farmer_01',
      raisedByEmail: 'amina.bello@example.com',
      raisedByName: 'Amina Bello',
      requesterRole: 'FARMER',
      category: 'FINANCING_INQUIRY',
      priority: 'NORMAL',
      subject: 'Document requirement clarification for Anchor Borrowers Program grant',
      description: 'Need confirmation whether cooperative certification letter can substitute for local government lease document.',
      ticketStatus: 'RESOLVED',
      assignedAgentUserId: 'usr_support_01',
      assignedAgentName: 'Farida Support',
      assignedTeam: 'FINANCE_SUPPORT',
      relatedEntityType: 'FINANCING_APPLICATION',
      relatedEntityId: 'app_seed_001',
      resolutionNotes: 'Clarified that cooperative letter is accepted under Tier 2 eligibility criteria. Farmer informed.',
      resolvedAt: '2026-10-04T16:00:00Z',
      resolvedByUserId: 'usr_support_01',
      resolvedByName: 'Farida Support',
      attachments: [],
      statusHistory: [
        {
          transitionId: 'tr_seed_04',
          fromStatus: 'OPEN',
          toStatus: 'RESOLVED',
          changedByUserId: 'usr_support_01',
          changedByName: 'Farida Support',
          changedByRole: 'CUSTOMER_CARE',
          reason: 'Eligibility guidance provided',
          timestamp: '2026-10-04T16:00:00Z'
        }
      ],
      escalationHistory: [],
      firstResponseAt: '2026-10-04T14:30:00Z',
      lastMessageAt: '2026-10-04T16:00:00Z',
      createdAt: '2026-10-04T13:00:00Z',
      updatedAt: '2026-10-04T16:00:00Z'
    };
    this.saveSupportTicket(t4);

    this.saveTicketMessage({
      messageId: 'msg_seed_007',
      ticketId: 'tic_seed_004',
      senderUserId: 'usr_farmer_01',
      senderPartyId: 'pty_m3_001',
      senderName: 'Amina Bello',
      senderRole: 'FARMER',
      messageBody: 'Need confirmation whether cooperative certification letter can substitute for local government lease document.',
      isInternalNote: false,
      sentAt: '2026-10-04T13:00:00Z'
    });

    this.saveTicketMessage({
      messageId: 'msg_seed_008',
      ticketId: 'tic_seed_004',
      senderUserId: 'usr_support_01',
      senderPartyId: 'pty_support_01',
      senderName: 'Farida Support',
      senderRole: 'CUSTOMER_CARE',
      messageBody: 'Under ABP Tier 2 eligibility criteria, a verified Cooperative Executive endorsement letter is accepted in lieu of LGA title.',
      isInternalNote: false,
      sentAt: '2026-10-04T16:00:00Z'
    });
  }

  // ============================================================
  // MODULE 33 SEED: COMPLIANCE & APPROVALS MASTER
  // ============================================================
  private seedComplianceAndApprovalsMaster(): void {
    // 1. Compliance Requirements
    this.saveComplianceRequirement({
      requirementId: 'req_farmer_nin',
      name: 'Farmer National Identity Verification (NIN)',
      description: 'Verifiable National Identification Number slip or e-ID card issued by NIMC.',
      applicableEntityType: 'FARMER',
      requiredCategory: 'IDENTITY_VERIFICATION',
      isMandatory: true,
      responsibleTeam: 'COMPLIANCE_LEGAL',
      expirationGraceDays: 0,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    });

    this.saveComplianceRequirement({
      requirementId: 'req_org_cac',
      name: 'Corporate Affairs Commission (CAC) Certificate',
      description: 'Certified True Copy (CTC) of certificate of incorporation and status report.',
      applicableEntityType: 'ORGANIZATION',
      requiredCategory: 'ORGANIZATION_REGISTRATION',
      isMandatory: true,
      responsibleTeam: 'COMPLIANCE_LEGAL',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    });

    this.saveComplianceRequirement({
      requirementId: 'req_farm_title',
      name: 'Customary / Statutory Land Title or Leasehold Agreement',
      description: 'Verifiable land ownership deed, customary allocation letter, or multi-year lease agreement.',
      applicableEntityType: 'FARM',
      requiredCategory: 'LAND_RECORD',
      isMandatory: true,
      responsibleTeam: 'FIELD_OPERATIONS',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    });

    this.saveComplianceRequirement({
      requirementId: 'req_supplier_licence',
      name: 'National Agricultural Seeds / Agro-Input Dealer License',
      description: 'Annual regulatory license issued by NASC or relevant state ministry of agriculture.',
      applicableEntityType: 'VENDOR',
      requiredCategory: 'SUPPLIER_AGREEMENT',
      isMandatory: true,
      responsibleTeam: 'COMPLIANCE_LEGAL',
      expirationGraceDays: 14,
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    });

    this.saveComplianceRequirement({
      requirementId: 'req_commodity_grade',
      name: 'NAFDAC / SON Commodity Quality & Grading Certificate',
      description: 'Certified laboratory testing report detailing aflatoxin, moisture, and purity standards.',
      applicableEntityType: 'COMMODITY_LOT',
      requiredCategory: 'COMMODITY_QUALITY_CERT',
      isMandatory: false,
      responsibleTeam: 'QUALITY_OPERATIONS',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    });

    this.saveComplianceRequirement({
      requirementId: 'req_transport_git',
      name: 'Goods-in-Transit (GIT) Vehicle Insurance Policy',
      description: 'Active commercial transport GIT policy with minimum cover for agricultural bulk loads.',
      applicableEntityType: 'LOGISTICS',
      requiredCategory: 'TRANSPORT_POD',
      isMandatory: true,
      responsibleTeam: 'LOGISTICS_OPERATIONS',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    });

    this.saveComplianceRequirement({
      requirementId: 'req_grant_bank_stat',
      name: '6-Month Commercial Bank Statement (Certified)',
      description: 'Certified electronic bank statement for financial readiness scoring and underwriting.',
      applicableEntityType: 'FINANCING',
      requiredCategory: 'FINANCING_EVIDENCE',
      isMandatory: true,
      responsibleTeam: 'FINANCE_UNDERWRITING',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    });

    // 2. Approval Workflow Rules
    this.saveApprovalRule({
      ruleId: 'rule_participant_kyc',
      requestType: 'PARTICIPANT_VERIFICATION',
      steps: [
        { stepIndex: 1, stepName: 'Field & Biometric Review', requiredRole: 'FIELD_OFFICER', disallowSelfApproval: true },
        { stepIndex: 2, stepName: 'Executive Compliance Approval', requiredRole: 'MADOX_ADMIN', disallowSelfApproval: true }
      ],
      autoTriggerAction: true,
      createdAt: '2026-10-01T00:00:00Z'
    });

    this.saveApprovalRule({
      ruleId: 'rule_org_onboard',
      requestType: 'ORGANIZATION_VERIFICATION',
      steps: [
        { stepIndex: 1, stepName: 'Corporate Due Diligence', requiredRole: 'MADOX_ADMIN', disallowSelfApproval: true }
      ],
      autoTriggerAction: true,
      createdAt: '2026-10-01T00:00:00Z'
    });

    this.saveApprovalRule({
      ruleId: 'rule_farm_verify',
      requestType: 'FARM_VERIFICATION',
      steps: [
        { stepIndex: 1, stepName: 'GPS Boundary Ground Inspection', requiredRole: 'FIELD_OFFICER', disallowSelfApproval: false },
        { stepIndex: 2, stepName: 'Programme Farm Accreditation', requiredRole: 'PROGRAMME_MANAGER', disallowSelfApproval: true }
      ],
      autoTriggerAction: true,
      createdAt: '2026-10-01T00:00:00Z'
    });

    this.saveApprovalRule({
      ruleId: 'rule_stock_adj',
      requestType: 'STOCK_ADJUSTMENT',
      steps: [
        { stepIndex: 1, stepName: 'Physical Stock Count Audit', requiredRole: 'WAREHOUSEMAN', disallowSelfApproval: true },
        { stepIndex: 2, stepName: 'Financial Adjustment Authorization', requiredRole: 'MADOX_ADMIN', disallowSelfApproval: true }
      ],
      autoTriggerAction: true,
      createdAt: '2026-10-01T00:00:00Z'
    });

    this.saveApprovalRule({
      ruleId: 'rule_refund',
      requestType: 'REFUND_REQUEST',
      steps: [
        { stepIndex: 1, stepName: 'Customer Care Investigation', requiredRole: 'CUSTOMER_CARE', disallowSelfApproval: true },
        { stepIndex: 2, stepName: 'Treasury Payout Signoff', requiredRole: 'FINANCIER', disallowSelfApproval: true }
      ],
      autoTriggerAction: true,
      createdAt: '2026-10-01T00:00:00Z'
    });

    this.saveApprovalRule({
      ruleId: 'rule_financing',
      requestType: 'FINANCING_APPLICATION',
      steps: [
        { stepIndex: 1, stepName: 'Agronomic FRI Underwriting', requiredRole: 'PROGRAMME_MANAGER', disallowSelfApproval: true },
        { stepIndex: 2, stepName: 'Credit Committee Disbursement Approval', requiredRole: 'FINANCIER', disallowSelfApproval: true }
      ],
      autoTriggerAction: true,
      createdAt: '2026-10-01T00:00:00Z'
    });

    // 3. Demo Documents (with deterministic binary blobs in documentBlobs for integrity verification)
    const d1Buf = Buffer.from('%PDF-1.4\n%MATIP AUTHORITATIVE RECORD ARCHIVE\nDocument: Fatima Garba National Identity Card (e-NIN Slip)\nID: doc_seed_nin_01\n');
    const d1: DocumentRecord = {
      documentId: 'doc_seed_nin_01',
      title: 'Fatima Garba National Identity Card (e-NIN Slip)',
      documentType: 'NIN_SLIP',
      category: 'IDENTITY_VERIFICATION',
      mimeType: 'application/pdf',
      fileSizeBytes: d1Buf.length,
      storageKey: 'docs/seed_nin_01.pdf',
      storageUri: '/api/v1/documents/doc_seed_nin_01/download',
      sha256Checksum: crypto.createHash('sha256').update(d1Buf).digest('hex'),
      uploadedByPartyId: 'pty_m3_001',
      linkedEntityTable: 'Participant',
      linkedEntityId: 'prt_m3_001',
      originalFilename: 'Fatima_Garba_NIN_Verified.pdf',
      documentStatus: 'VERIFIED',
      verificationStatus: 'VERIFIED',
      versionNumber: 1,
      reviewerPartyId: 'pty_officer_01',
      reviewedAt: '2026-10-02T10:00:00Z',
      reviewNotes: 'Verified against NIMC biometric registry database.',
      createdAt: '2026-10-01T09:00:00Z',
      updatedAt: '2026-10-02T10:00:00Z'
    };
    this.saveDocumentBlob(d1.storageKey!, d1Buf);
    this.saveDocumentRecord(d1);
    this.documentRecords.set('d1', d1);

    const d2Buf = Buffer.from('%PDF-1.4\n%MATIP AUTHORITATIVE RECORD ARCHIVE\nDocument: Dangote Agro Milling Ltd CAC Certificate & CTC\nID: doc_seed_cac_01\n');
    const d2: DocumentRecord = {
      documentId: 'doc_seed_cac_01',
      title: 'Dangote Agro Milling Ltd CAC Certificate & CTC',
      documentType: 'CAC_INCORPORATION',
      category: 'ORGANIZATION_REGISTRATION',
      mimeType: 'application/pdf',
      fileSizeBytes: d2Buf.length,
      storageKey: 'docs/seed_cac_01.pdf',
      storageUri: '/api/v1/documents/doc_seed_cac_01/download',
      sha256Checksum: crypto.createHash('sha256').update(d2Buf).digest('hex'),
      uploadedByPartyId: 'pty_buyer_01',
      linkedEntityTable: 'Organization',
      linkedEntityId: 'org_m3_001',
      originalFilename: 'Dangote_CAC_Registration_RC109283.pdf',
      documentStatus: 'VERIFIED',
      verificationStatus: 'VERIFIED',
      versionNumber: 1,
      reviewerPartyId: 'pty_admin_01',
      reviewedAt: '2026-10-02T11:00:00Z',
      reviewNotes: 'CAC RC109283 validated in corporate registry.',
      createdAt: '2026-10-01T10:00:00Z',
      updatedAt: '2026-10-02T11:00:00Z'
    };
    this.saveDocumentBlob(d2.storageKey!, d2Buf);
    this.saveDocumentRecord(d2);

    const d3Buf = Buffer.from('%PDF-1.4\n%MATIP AUTHORITATIVE RECORD ARCHIVE\nDocument: Bello Soya Estate Zaria Customary Land Title\nID: doc_seed_land_01\n');
    const d3: DocumentRecord = {
      documentId: 'doc_seed_land_01',
      title: 'Bello Soya Estate Zaria Customary Land Title',
      documentType: 'LAND_TITLE',
      category: 'LAND_RECORD',
      mimeType: 'application/pdf',
      fileSizeBytes: d3Buf.length,
      storageKey: 'docs/seed_land_01.pdf',
      storageUri: '/api/v1/documents/doc_seed_land_01/download',
      sha256Checksum: crypto.createHash('sha256').update(d3Buf).digest('hex'),
      uploadedByPartyId: 'pty_m3_001',
      linkedEntityTable: 'Farm',
      linkedEntityId: 'frm_bello_soya_01',
      originalFilename: 'Zaria_Emirate_Land_Allocation_Deed.pdf',
      documentStatus: 'UNDER_REVIEW',
      verificationStatus: 'PENDING',
      versionNumber: 1,
      createdAt: '2026-10-05T08:30:00Z',
      updatedAt: '2026-10-05T08:30:00Z'
    };
    this.saveDocumentBlob(d3.storageKey!, d3Buf);
    this.saveDocumentRecord(d3);

    const d4Buf = Buffer.from('%PDF-1.4\n%MATIP AUTHORITATIVE RECORD ARCHIVE\nDocument: Swift Haulage GIT Commercial Fleet Policy (2025/2026)\nID: doc_seed_git_01\n');
    const d4: DocumentRecord = {
      documentId: 'doc_seed_git_01',
      title: 'Swift Haulage GIT Commercial Fleet Policy (2025/2026)',
      documentType: 'GIT_POLICY',
      category: 'TRANSPORT_POD',
      mimeType: 'application/pdf',
      fileSizeBytes: d4Buf.length,
      storageKey: 'docs/seed_git_01.pdf',
      storageUri: '/api/v1/documents/doc_seed_git_01/download',
      sha256Checksum: crypto.createHash('sha256').update(d4Buf).digest('hex'),
      uploadedByPartyId: 'pty_transporter_01',
      linkedEntityTable: 'Transporter',
      linkedEntityId: 'trn_transporter_01',
      originalFilename: 'Leadway_GIT_Fleet_Coverage.pdf',
      documentStatus: 'EXPIRED',
      verificationStatus: 'VERIFIED',
      expirationDate: '2026-09-30T00:00:00Z', // Expired!
      versionNumber: 1,
      reviewerPartyId: 'pty_officer_01',
      reviewedAt: '2025-10-01T00:00:00Z',
      createdAt: '2025-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    };
    this.saveDocumentBlob(d4.storageKey!, d4Buf);
    this.saveDocumentRecord(d4);

    // 4. Demo Compliance Assessments
    this.saveComplianceAssessment({
      assessmentId: 'cmp_seed_001',
      requirementId: 'req_farmer_nin',
      requirementName: 'Farmer National Identity Verification (NIN)',
      entityType: 'FARMER',
      entityId: 'prt_m3_001',
      status: 'COMPLIANT',
      isMandatory: true,
      evidenceDocumentIds: ['doc_seed_nin_01'],
      reviewedByPartyId: 'pty_officer_01',
      reviewedAt: '2026-10-02T10:00:00Z',
      reviewNotes: 'NIN validated against biometric registry.',
      lastAssessedAt: '2026-10-02T10:00:00Z',
      createdAt: '2026-10-01T09:00:00Z',
      updatedAt: '2026-10-02T10:00:00Z'
    });

    this.saveComplianceAssessment({
      assessmentId: 'cmp_seed_002',
      requirementId: 'req_farm_title',
      requirementName: 'Customary / Statutory Land Title or Leasehold Agreement',
      entityType: 'FARM',
      entityId: 'frm_bello_soya_01',
      status: 'UNDER_REVIEW',
      isMandatory: true,
      evidenceDocumentIds: ['doc_seed_land_01'],
      outstandingIssues: ['Awaiting Field Officer GPS boundary ground confirmation.'],
      lastAssessedAt: '2026-10-05T08:30:00Z',
      createdAt: '2026-10-05T08:30:00Z',
      updatedAt: '2026-10-05T08:30:00Z'
    });

    this.saveComplianceAssessment({
      assessmentId: 'cmp_seed_003',
      requirementId: 'req_transport_git',
      requirementName: 'Goods-in-Transit (GIT) Vehicle Insurance Policy',
      entityType: 'LOGISTICS',
      entityId: 'trn_transporter_01',
      status: 'EXPIRED',
      isMandatory: true,
      evidenceDocumentIds: ['doc_seed_git_01'],
      outstandingIssues: ['Policy expired on 2026-09-30. Renewal certificate required before dispatch authorization.'],
      lastAssessedAt: '2026-10-01T00:00:00Z',
      createdAt: '2026-10-01T00:00:00Z',
      updatedAt: '2026-10-01T00:00:00Z'
    });

    // 5. Demo Approval Requests
    const appr1: ApprovalRequest = {
      requestId: 'appr_seed_001',
      requestType: 'FARM_VERIFICATION',
      title: 'Accreditation & GPS Verification: Bello Soya Estate Zaria (5.2 Ha)',
      description: 'Farmer submitted land deeds and completed boundary mapping for 5.2 hectares soya production.',
      linkedEntityTable: 'Farm',
      linkedEntityId: 'frm_bello_soya_01',
      requestingPartyId: 'pty_m3_001',
      status: 'UNDER_REVIEW',
      currentStepIndex: 1,
      totalSteps: 2,
      assignedApproverRole: 'FIELD_OFFICER',
      supportingDocumentIds: ['doc_seed_land_01'],
      reviewHistory: [
        {
          stepIndex: 1,
          actorPartyId: 'pty_m3_001',
          actorRole: 'FARMER',
          action: 'SUBMIT',
          notes: 'Boundary GPS polygon and traditional chief title deed submitted.',
          timestamp: '2026-10-05T08:30:00Z'
        }
      ],
      submissionDate: '2026-10-05T08:30:00Z',
      createdAt: '2026-10-05T08:30:00Z',
      updatedAt: '2026-10-05T08:30:00Z'
    };
    this.saveApprovalRequest(appr1);

    const appr2: ApprovalRequest = {
      requestId: 'appr_seed_002',
      requestType: 'STOCK_ADJUSTMENT',
      title: 'Cycle Count Variance Reconciliation: Kano Central Silo Bin #04 (-450 kg)',
      description: 'Physical cycle count recorded 450 kg moisture-loss shrinkage on White Maize lot.',
      linkedEntityTable: 'StockAdjustment',
      linkedEntityId: 'adj_kano_001',
      requestingPartyId: 'pty_wh_001',
      status: 'SUBMITTED',
      currentStepIndex: 1,
      totalSteps: 2,
      assignedApproverRole: 'WAREHOUSEMAN',
      supportingDocumentIds: [],
      reviewHistory: [
        {
          stepIndex: 1,
          actorPartyId: 'pty_wh_001',
          actorRole: 'WAREHOUSEMAN',
          action: 'SUBMIT',
          notes: 'Recalibrated scale reading verified by QA supervisor.',
          timestamp: '2026-10-06T14:15:00Z'
        }
      ],
      submissionDate: '2026-10-06T14:15:00Z',
      createdAt: '2026-10-06T14:15:00Z',
      updatedAt: '2026-10-06T14:15:00Z'
    };
    this.saveApprovalRequest(appr2);

    const appr3: ApprovalRequest = {
      requestId: 'appr_seed_003',
      requestType: 'FINANCING_APPLICATION',
      title: 'Commercial Outgrower Working Capital Facility: ₦15,000,000',
      description: 'Credit facility for input bundles and automated harvesting clearing for Dangote Maize contract.',
      linkedEntityTable: 'FinancingApplication',
      linkedEntityId: 'app_seed_001',
      requestingPartyId: 'pty_m3_001',
      status: 'APPROVED',
      currentStepIndex: 2,
      totalSteps: 2,
      supportingDocumentIds: ['doc_seed_nin_01'],
      reviewHistory: [
        {
          stepIndex: 1,
          actorPartyId: 'pty_m3_001',
          actorRole: 'FARMER',
          action: 'SUBMIT',
          notes: 'Application submitted with FRI score 84/100.',
          timestamp: '2026-10-02T09:00:00Z'
        },
        {
          stepIndex: 1,
          actorPartyId: 'pty_pm_001',
          actorRole: 'PROGRAMME_MANAGER',
          action: 'APPROVE',
          notes: 'Agronomic track record verified. Off-taker trade contract verified.',
          timestamp: '2026-10-03T11:00:00Z'
        },
        {
          stepIndex: 2,
          actorPartyId: 'pty_financier_01',
          actorRole: 'FINANCIER',
          action: 'APPROVE',
          notes: 'Credit committee approved under Sudo Africa escrow clearing model.',
          timestamp: '2026-10-04T15:30:00Z'
        }
      ],
      submissionDate: '2026-10-02T09:00:00Z',
      decidedAt: '2026-10-04T15:30:00Z',
      decidedByPartyId: 'pty_financier_01',
      createdAt: '2026-10-02T09:00:00Z',
      updatedAt: '2026-10-04T15:30:00Z'
    };
    this.saveApprovalRequest(appr3);
  }

  private seedReportingAndAnalyticsMaster(): void {
    const now = new Date().toISOString();
    const sched1: ScheduledReportConfig = {
      configId: 'sched_seed_001',
      name: 'Daily Platform Operational Summary',
      reportType: 'EXECUTIVE_OVERVIEW',
      format: 'CSV',
      frequency: 'DAILY',
      filters: {},
      recipientEmails: ['Madoxconsult@gmail.com', 'operations@madox.ng'],
      isActive: true,
      createdByPartyId: 'pty_superadmin_001',
      nextRunAt: new Date(Date.now() + 86400000).toISOString(),
      createdAt: now,
      updatedAt: now
    };
    this.saveScheduledReport(sched1);

    const sched2: ScheduledReportConfig = {
      configId: 'sched_seed_002',
      name: 'Weekly Agricultural Production & Yield Digest',
      reportType: 'AGRICULTURAL_PERFORMANCE',
      format: 'CSV',
      frequency: 'WEEKLY',
      filters: {},
      recipientEmails: ['agronomy@madox.ng', 'coop-kaduna@madox.ng'],
      organizationId: 'org_coop_001',
      isActive: true,
      createdByPartyId: 'pty_pm_001',
      nextRunAt: new Date(Date.now() + 7 * 86400000).toISOString(),
      createdAt: now,
      updatedAt: now
    };
    this.saveScheduledReport(sched2);

    const sched3: ScheduledReportConfig = {
      configId: 'sched_seed_003',
      name: 'Monthly Settlement & Financial Reconciliation Audit',
      reportType: 'RECONCILIATION_AUDIT',
      format: 'JSON',
      frequency: 'MONTHLY',
      filters: {},
      recipientEmails: ['finance@madox.ng', 'auditors@madox.ng'],
      isActive: true,
      createdByPartyId: 'pty_financier_01',
      nextRunAt: new Date(Date.now() + 30 * 86400000).toISOString(),
      createdAt: now,
      updatedAt: now
    };
    this.saveScheduledReport(sched3);
  }

  private seedNotificationsAndCommunicationsMaster(): void {
    const now = new Date().toISOString();

    const templates: CommunicationTemplate[] = [
      {
        templateId: 'tpl_001',
        templateCode: 'TPL_ACCOUNT_VERIFICATION',
        name: 'Account Verification & Security Welcome',
        description: 'Sent when a user account or KYC identity is verified.',
        category: 'ACCOUNT_SECURITY',
        eventType: 'ACCOUNT_VERIFIED',
        supportedChannels: ['IN_APP', 'EMAIL', 'SMS'],
        subjectTemplate: 'Madox MAIP: Your Account Verification is Complete ({{fullName}})',
        bodyTextTemplate: 'Hello {{fullName}}, your Madox Agricultural Transaction & Intelligence Platform account has been verified under KYC Tier {{kycTier}}.',
        requiredVariables: ['fullName', 'kycTier'],
        isMandatory: true,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_002',
        templateCode: 'TPL_PASSWORD_RESET_SECURITY',
        name: 'Password Reset & Security Advisory',
        description: 'Critical security notification for password reset or credential updates.',
        category: 'ACCOUNT_SECURITY',
        eventType: 'PASSWORD_RESET_REQUESTED',
        supportedChannels: ['IN_APP', 'EMAIL', 'SMS'],
        subjectTemplate: 'Security Alert: Password Reset Requested for Your Madox Account',
        bodyTextTemplate: 'A password recovery request was initiated for {{email}} from IP {{ipAddress}}. If you did not initiate this request, contact Madox Security immediately.',
        requiredVariables: ['email', 'ipAddress'],
        isMandatory: true,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_003',
        templateCode: 'TPL_ORDER_CONFIRMATION',
        name: 'Marketplace Order Confirmation',
        description: 'Transactional confirmation sent to buyer and supplier upon order placement.',
        category: 'MARKETPLACE_PROCUREMENT',
        eventType: 'ORDER_CONFIRMED',
        supportedChannels: ['IN_APP', 'EMAIL', 'SMS'],
        subjectTemplate: 'Order Confirmed: {{orderNumber}} ({{commodityName}})',
        bodyTextTemplate: 'Order {{orderNumber}} for {{quantityMt}} MT of {{commodityName}} valued at NGN {{totalAmount}} has been confirmed on Madox Marketplace.',
        requiredVariables: ['orderNumber', 'commodityName', 'quantityMt', 'totalAmount'],
        isMandatory: true,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_004',
        templateCode: 'TPL_DELIVERY_STATUS_UPDATE',
        name: 'Shipment & Delivery Status Update',
        description: 'Notifies counterparties of waybill dispatch, transit milestones, or POD.',
        category: 'QUALITY_LOGISTICS_DELIVERY',
        eventType: 'DELIVERY_STATUS_CHANGED',
        supportedChannels: ['IN_APP', 'EMAIL', 'SMS'],
        subjectTemplate: 'Logistics Update: Shipment {{shipmentNumber}} is {{status}}',
        bodyTextTemplate: 'Shipment {{shipmentNumber}} for Order {{orderNumber}} has transitioned to status: {{status}}. Destination: {{destination}}.',
        requiredVariables: ['shipmentNumber', 'orderNumber', 'status', 'destination'],
        isMandatory: false,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_005',
        templateCode: 'TPL_PAYMENT_VERIFIED',
        name: 'Verified Payment Confirmation',
        description: 'Issued strictly after authoritative payment provider verification confirms settlement.',
        category: 'PAYMENTS_FINANCE',
        eventType: 'PAYMENT_VERIFIED_CONFIRMED',
        supportedChannels: ['IN_APP', 'EMAIL', 'SMS'],
        subjectTemplate: 'Payment Confirmed: NGN {{amount}} (Ref: {{paymentReference}})',
        bodyTextTemplate: 'Your payment of NGN {{amount}} under reference {{paymentReference}} has been cryptographically verified via {{provider}}.',
        requiredVariables: ['amount', 'paymentReference', 'provider'],
        isMandatory: true,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_006',
        templateCode: 'TPL_DOCUMENT_REVIEW_DECISION',
        name: 'Compliance Document Review Decision',
        description: 'Notifies document owner of verification or rejection outcome.',
        category: 'DOCUMENTS_COMPLIANCE_APPROVALS',
        eventType: 'DOCUMENT_REVIEW_DECISION',
        supportedChannels: ['IN_APP', 'EMAIL'],
        subjectTemplate: 'Document Review Outcome: {{documentTitle}} — {{decision}}',
        bodyTextTemplate: 'Your compliance document "{{documentTitle}}" has been reviewed. Status: {{decision}}. Reviewer notes: {{notes}}.',
        requiredVariables: ['documentTitle', 'decision', 'notes'],
        isMandatory: false,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_007',
        templateCode: 'TPL_APPROVAL_WORKFLOW_DECISION',
        name: 'Multi-Step Approval Workflow Notification',
        description: 'Sent when an approval request is submitted or decided.',
        category: 'DOCUMENTS_COMPLIANCE_APPROVALS',
        eventType: 'APPROVAL_DECISION_RECORDED',
        supportedChannels: ['IN_APP', 'EMAIL'],
        subjectTemplate: 'Approval Workflow {{requestId}}: {{decision}}',
        bodyTextTemplate: 'Approval request "{{title}}" ({{requestId}}) has been marked {{decision}} by {{approverName}}.',
        requiredVariables: ['requestId', 'title', 'decision', 'approverName'],
        isMandatory: false,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_008',
        templateCode: 'TPL_COMPLIANCE_EXPIRY_REMINDER',
        name: 'Expiring Compliance Document Reminder',
        description: 'Proactive alert for regulatory or KYC certificates nearing expiration.',
        category: 'DOCUMENTS_COMPLIANCE_APPROVALS',
        eventType: 'DOCUMENT_EXPIRING_REMINDER',
        supportedChannels: ['IN_APP', 'EMAIL', 'SMS'],
        subjectTemplate: 'Action Required: {{documentTitle}} Expires on {{expiryDate}}',
        bodyTextTemplate: 'Regulatory compliance reminder: "{{documentTitle}}" expires on {{expiryDate}}. Please upload a renewed version to avoid operational holds.',
        requiredVariables: ['documentTitle', 'expiryDate'],
        isMandatory: false,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_009',
        templateCode: 'TPL_SUPPORT_TICKET_UPDATE',
        name: 'Customer Care Ticket Response & Resolution',
        description: 'Notifies user when support staff respond to or resolve a ticket.',
        category: 'CUSTOMER_CARE_INTELLIGENCE',
        eventType: 'SUPPORT_TICKET_RESPONSE',
        supportedChannels: ['IN_APP', 'EMAIL'],
        subjectTemplate: 'Customer Care Update [{{ticketNumber}}]: {{subject}}',
        bodyTextTemplate: 'Madox Customer Care has updated ticket {{ticketNumber}} ("{{subject}}"). Status: {{status}}. Message: {{summary}}.',
        requiredVariables: ['ticketNumber', 'subject', 'status', 'summary'],
        isMandatory: false,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_010',
        templateCode: 'TPL_OPERATIONAL_INTELLIGENCE_ALERT',
        name: 'Epistemic Intelligence & Warehouse Alert',
        description: 'Alerts operators to low stock, quality quarantine, or yield anomalies.',
        category: 'WAREHOUSE_INVENTORY',
        eventType: 'LOW_STOCK_WARNING',
        supportedChannels: ['IN_APP', 'EMAIL'],
        subjectTemplate: 'Operational Alert: {{alertTitle}} at {{facilityName}}',
        bodyTextTemplate: 'Diagnostic alert triggered for {{facilityName}}: {{alertSummary}}. Recommended action: {{recommendedAction}}.',
        requiredVariables: ['alertTitle', 'facilityName', 'alertSummary', 'recommendedAction'],
        isMandatory: false,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      },
      {
        templateId: 'tpl_011',
        templateCode: 'TPL_PLATFORM_ANNOUNCEMENT',
        name: 'Madox Platform Broadcast Announcement',
        description: 'Official operational or market announcement from Madox Consulting Ltd.',
        category: 'PLATFORM_ANNOUNCEMENT',
        eventType: 'SYSTEM_ANNOUNCEMENT',
        supportedChannels: ['IN_APP', 'EMAIL'],
        subjectTemplate: '[Madox Announcement] {{title}}',
        bodyTextTemplate: '{{message}}',
        requiredVariables: ['title', 'message'],
        isMandatory: false,
        isActive: true,
        version: 1,
        createdByPartyId: 'pty_superadmin_001',
        createdAt: now,
        updatedAt: now
      }
    ];

    for (const tpl of templates) {
      const enriched = {
        ...tpl,
        code: tpl.templateCode,
        inAppBodyTemplate: tpl.bodyTextTemplate,
        isMandatorySecurityOrTransactional: tpl.isMandatory
      } as any;
      this.communicationTemplates.set(tpl.templateCode, enriched);
    }

    // Register convenient template aliases
    const payTpl = this.communicationTemplates.get('TPL_PAYMENT_VERIFIED');
    if (payTpl) {
      this.communicationTemplates.set('TPL_PAYMENT_VERIFIED_CONFIRMED', {
        ...payTpl,
        templateCode: 'TPL_PAYMENT_VERIFIED_CONFIRMED',
        code: 'TPL_PAYMENT_VERIFIED_CONFIRMED'
      } as any);
    }
    const appTpl = this.communicationTemplates.get('TPL_APPROVAL_WORKFLOW_DECISION');
    if (appTpl) {
      this.communicationTemplates.set('TPL_APPROVAL_WORKFLOW_UPDATE', {
        ...appTpl,
        templateCode: 'TPL_APPROVAL_WORKFLOW_UPDATE',
        code: 'TPL_APPROVAL_WORKFLOW_UPDATE'
      } as any);
    }

    // Seed baseline operational announcement
    const seedAnn: PlatformAnnouncement = {
      id: 'ann_seed_001',
      announcementId: 'ann_seed_001',
      title: '2026 Wet Season Grain Procurement & Quality Grading Standards Active',
      message: 'All warehouse operators and aggregators are advised that National White Maize Trading & Silo Standard V1 (12.5% moisture benchmark) is in full effect across Kaduna, Kano, and Niger silos.',
      announcementType: 'OPERATIONAL_NOTICE',
      priority: 'NORMAL',
      channels: ['IN_APP', 'EMAIL'],
      targetScope: 'ALL_USERS',
      destinationRoute: '/quality',
      isMarketing: false,
      status: 'DISPATCHED',
      dispatchedAt: now,
      publishedAt: now,
      recipientCount: 4,
      deliveredCount: 4,
      suppressedCount: 0,
      createdByPartyId: 'pty_superadmin_001',
      createdAt: now,
      updatedAt: now
    } as any;
    this.platformAnnouncements.set(seedAnn.announcementId, seedAnn);
  }

  private seedAuditAndSecurityMaster(): void {
    const now = '2026-01-01T00:00:00Z';

    const rules: SecuritySignalRuleConfig[] = [
      {
        ruleCode: 'REPEATED_FAILED_LOGINS',
        name: 'Repeated Failed Authentication Attempts',
        description:
          'Raises a review signal when 3 or more failed login or OTP verification attempts occur for the same account or identifier within the configured window.',
        enabled: true,
        severity: 'HIGH',
        thresholdCount: 3,
        windowMinutes: 15,
        deduplicationWindowMinutes: 60,
        notifyAdminsInApp: true,
        updatedAt: now,
        updatedByUserId: 'SYSTEM'
      },
      {
        ruleCode: 'REPEATED_UNAUTHORIZED_ACCESS',
        name: 'Repeated Unauthorized Access Attempts',
        description:
          'Raises a review signal when an actor triggers 3 or more authorization denials (AUTH_DENIED) within the monitoring window.',
        enabled: true,
        severity: 'HIGH',
        thresholdCount: 3,
        windowMinutes: 15,
        deduplicationWindowMinutes: 60,
        notifyAdminsInApp: true,
        updatedAt: now,
        updatedByUserId: 'SYSTEM'
      },
      {
        ruleCode: 'PRIVILEGE_ESCALATION_OR_ROLE_CHANGE',
        name: 'Privileged Role or Permission Assignment Change',
        description:
          'Raises a review signal whenever privileged roles (MADOX_ADMIN, FINANCIER, CUSTOMER_CARE, PROGRAMME_MANAGER) are assigned or modified.',
        enabled: true,
        severity: 'CRITICAL',
        thresholdCount: 1,
        windowMinutes: 60,
        deduplicationWindowMinutes: 60,
        notifyAdminsInApp: true,
        updatedAt: now,
        updatedByUserId: 'SYSTEM'
      },
      {
        ruleCode: 'RESTRICTED_RECORD_ACCESS_ATTEMPTS',
        name: 'Repeated Access Attempts Against Restricted Records',
        description:
          'Raises a review signal when an actor repeatedly attempts to access restricted financial, compliance, audit, or cross-tenant records.',
        enabled: true,
        severity: 'HIGH',
        thresholdCount: 2,
        windowMinutes: 30,
        deduplicationWindowMinutes: 60,
        notifyAdminsInApp: true,
        updatedAt: now,
        updatedByUserId: 'SYSTEM'
      },
      {
        ruleCode: 'UNUSUAL_EXPORT_ACTIVITY',
        name: 'Unusual Pattern of Sensitive Report or Audit Exports',
        description:
          'Raises a review signal when an actor performs 3 or more sensitive financial, compliance, or audit exports within a short window.',
        enabled: true,
        severity: 'MEDIUM',
        thresholdCount: 3,
        windowMinutes: 30,
        deduplicationWindowMinutes: 60,
        notifyAdminsInApp: true,
        updatedAt: now,
        updatedByUserId: 'SYSTEM'
      },
      {
        ruleCode: 'REPEATED_INVALID_SESSION_TOKEN',
        name: 'Repeated Invalid Session or Token Usage',
        description:
          'Raises a review signal when 3 or more invalid, expired, or revoked session/reset tokens are presented within the window.',
        enabled: true,
        severity: 'MEDIUM',
        thresholdCount: 3,
        windowMinutes: 15,
        deduplicationWindowMinutes: 60,
        notifyAdminsInApp: false,
        updatedAt: now,
        updatedByUserId: 'SYSTEM'
      },
      {
        ruleCode: 'SECURITY_CONFIG_CHANGE',
        name: 'Security Configuration or Retention Policy Modification',
        description:
          'Logs and surfaces changes to security detection thresholds, audit retention policies, or account suspension/lockout states for peer review.',
        enabled: true,
        severity: 'MEDIUM',
        thresholdCount: 1,
        windowMinutes: 60,
        deduplicationWindowMinutes: 30,
        notifyAdminsInApp: true,
        updatedAt: now,
        updatedByUserId: 'SYSTEM'
      },
      {
        ruleCode: 'UNEXPECTED_ADMIN_ACTION',
        name: 'High-Impact Administrative Override Action',
        description:
          'Surfaces administrative overrides such as forced account status changes, manual financial adjustments, or quality grade overrides for review.',
        enabled: true,
        severity: 'MEDIUM',
        thresholdCount: 1,
        windowMinutes: 60,
        deduplicationWindowMinutes: 60,
        notifyAdminsInApp: false,
        updatedAt: now,
        updatedByUserId: 'SYSTEM'
      }
    ];

    for (const r of rules) {
      this.securityRules.set(r.ruleCode, r);
    }

    const categories: Array<{
      category: AuditEventCategory;
      label: string;
      retentionDays: number;
      minRequiredDays: number;
      legalHoldActive: boolean;
      note: string;
    }> = [
      {
        category: 'AUTHENTICATION_SESSION',
        label: 'Authentication & Session Lifecycle',
        retentionDays: 365,
        minRequiredDays: 180,
        legalHoldActive: false,
        note: 'Operational security trail for sign-ins, OTP verification, and session revocations.'
      },
      {
        category: 'USER_ACCOUNT_PROFILE',
        label: 'User Account & Identity Profile',
        retentionDays: 1095,
        minRequiredDays: 365,
        legalHoldActive: false,
        note: 'KYC identity, registration, and account status lifecycle records.'
      },
      {
        category: 'ROLE_PERMISSION_ACCESS',
        label: 'Role, Permission & Access Control',
        retentionDays: 1095,
        minRequiredDays: 365,
        legalHoldActive: true,
        note: 'Privileged role changes and authorization enforcement history.'
      },
      {
        category: 'ORGANIZATION_PROJECT',
        label: 'Organization & Project Governance',
        retentionDays: 1095,
        minRequiredDays: 365,
        legalHoldActive: false,
        note: 'Cooperative/enterprise onboarding, memberships, and project governance.'
      },
      {
        category: 'AGRICULTURE_PRODUCTION',
        label: 'Farmers, Farms & Field Production',
        retentionDays: 1095,
        minRequiredDays: 365,
        legalHoldActive: false,
        note: 'Agronomic traceability across seasons and field visits.'
      },
      {
        category: 'HARVEST_COMMODITY_LOT',
        label: 'Harvests & Commodity Lot Traceability',
        retentionDays: 1825,
        minRequiredDays: 730,
        legalHoldActive: false,
        note: 'End-to-end food safety and lot origin lineage preservation.'
      },
      {
        category: 'MARKETPLACE_VENDOR_BUYER',
        label: 'Marketplace, Vendors & Buyers',
        retentionDays: 1095,
        minRequiredDays: 365,
        legalHoldActive: false,
        note: 'Commercial listings, vendor onboarding, and trade contracts.'
      },
      {
        category: 'PROCUREMENT_WAREHOUSE',
        label: 'Procurement & Warehouse Operations',
        retentionDays: 1825,
        minRequiredDays: 730,
        legalHoldActive: false,
        note: 'Weighbridge tickets, warehouse receipts, and bonded storage records.'
      },
      {
        category: 'INVENTORY_ADJUSTMENT',
        label: 'Physical Inventory & Stock Adjustments',
        retentionDays: 1825,
        minRequiredDays: 730,
        legalHoldActive: true,
        note: 'Authoritative physical stock ledger and shrinkage/cycle count adjustments.'
      },
      {
        category: 'QUALITY_GRADING',
        label: 'Quality Inspections & Grading Decisions',
        retentionDays: 1825,
        minRequiredDays: 730,
        legalHoldActive: false,
        note: 'Laboratory measurements, grading evaluations, and supervisor overrides.'
      },
      {
        category: 'ORDER_LOGISTICS_DELIVERY',
        label: 'Orders, Logistics & Proof of Delivery',
        retentionDays: 1825,
        minRequiredDays: 730,
        legalHoldActive: false,
        note: 'Order fulfillment, electronic waybills, and delivery confirmations.'
      },
      {
        category: 'PAYMENT_SETTLEMENT_FINANCE',
        label: 'Payments, Settlements & Financial Ledger',
        retentionDays: 2555,
        minRequiredDays: 1825,
        legalHoldActive: true,
        note: 'Financial transaction audit trail (minimum 5-year operational retention floor; subject to statutory financial review).'
      },
      {
        category: 'FINANCING_GRANTS',
        label: 'Financing & Grant Decisions',
        retentionDays: 2555,
        minRequiredDays: 1825,
        legalHoldActive: true,
        note: 'Credit readiness evaluations, funding decisions, and disbursement records.'
      },
      {
        category: 'DOCUMENT_COMPLIANCE_APPROVAL',
        label: 'Documents, Compliance & Approvals',
        retentionDays: 2555,
        minRequiredDays: 1095,
        legalHoldActive: true,
        note: 'Controlled document versions, compliance reviews, and multi-stage approval sign-offs.'
      },
      {
        category: 'CUSTOMER_CARE_SUPPORT',
        label: 'Customer Care & Support Tickets',
        retentionDays: 730,
        minRequiredDays: 180,
        legalHoldActive: false,
        note: 'Support ticket lifecycle, SLA escalations, and resolution history.'
      },
      {
        category: 'REPORTING_EXPORT',
        label: 'Reporting & Sensitive Data Exports',
        retentionDays: 1095,
        minRequiredDays: 365,
        legalHoldActive: false,
        note: 'Tracks report executions, scheduled jobs, and sensitive CSV/JSON exports.'
      },
      {
        category: 'COMMUNICATION_NOTIFICATION',
        label: 'Notifications & Communication Delivery',
        retentionDays: 365,
        minRequiredDays: 90,
        legalHoldActive: false,
        note: 'Multi-channel notification dispatch, retries, and broadcast governance.'
      },
      {
        category: 'SECURITY_MONITORING_ALERT',
        label: 'Security Monitoring & Alert Investigations',
        retentionDays: 2555,
        minRequiredDays: 1095,
        legalHoldActive: true,
        note: 'Immutable history of security signals, reviewer assignments, notes, and resolutions.'
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        label: 'System & Administrative Configuration',
        retentionDays: 2555,
        minRequiredDays: 1095,
        legalHoldActive: true,
        note: 'Platform configuration, fee rules, retention policies, and administrative settings.'
      }
    ];

    for (const c of categories) {
      this.auditRetentionPolicies.set(c.category, {
        policyId: `ret_${c.category.toLowerCase()}`,
        category: c.category,
        categoryLabel: c.label,
        retentionDays: c.retentionDays,
        minRequiredDays: c.minRequiredDays,
        legalHoldActive: c.legalHoldActive,
        archiveBeforePurge: true,
        preserveOperationalEvidence: true,
        complianceNote: c.note,
        updatedByUserId: 'SYSTEM',
        updatedAt: now
      });
    }
  }

  // ============================================================
  // MODULE 38: SYSTEM CONFIGURATION, BUSINESS RULES & PLATFORM SETTINGS
  // ============================================================

  public saveConfigDefinition(def: ConfigurationSettingDefinition): ConfigurationSettingDefinition {
    this.configDefinitions.set(def.key, structuredClone(def));
    return structuredClone(def);
  }

  public getConfigDefinition(key: string): ConfigurationSettingDefinition | undefined {
    const def = this.configDefinitions.get(key);
    return def ? structuredClone(def) : undefined;
  }

  public getAllConfigDefinitions(): ConfigurationSettingDefinition[] {
    return Array.from(this.configDefinitions.values()).map(d => structuredClone(d));
  }

  public saveConfigScopedValue(
    val: ConfigurationScopedValue,
    auditOptions?: RecordAuditOptions
  ): ConfigurationScopedValue {
    const existing = this.configScopedValues.get(val.configId);
    this.configScopedValues.set(val.configId, structuredClone(val));
    this.recordAudit(
      'ConfigurationScopedValue',
      val.configId,
      {
        configId: val.configId,
        key: val.key,
        category: val.category,
        scope: val.scope,
        organizationId: val.organizationId,
        projectId: val.projectId,
        operationalContextId: val.operationalContextId,
        value: val.value,
        version: val.version,
        changeReason: val.changeReason,
        approvalStatus: val.approvalStatus,
        updatedByUserId: val.updatedByUserId
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: existing ? 'UPDATE' : 'CREATE',
        beforeState: existing ? { value: existing.value, version: existing.version, isActive: existing.isActive } : undefined,
        afterState: { value: val.value, version: val.version, isActive: val.isActive },
        actorUserId: auditOptions?.actorUserId || val.updatedByUserId,
        actorPartyId: auditOptions?.actorPartyId,
        actorName: auditOptions?.actorName || val.updatedByName,
        actorRole: auditOptions?.actorRole,
        organizationId: val.organizationId,
        projectId: val.projectId,
        summary:
          auditOptions?.summary ||
          `Configuration '${val.key}' (${val.scope}) updated to v${val.version} by ${val.updatedByUserId}: ${val.changeReason}`,
        ...auditOptions
      }
    );
    return structuredClone(val);
  }

  public getConfigScopedValueById(configId: string): ConfigurationScopedValue | undefined {
    const val = this.configScopedValues.get(configId);
    return val ? structuredClone(val) : undefined;
  }

  public getConfigScopedValuesForKey(key: string): ConfigurationScopedValue[] {
    return Array.from(this.configScopedValues.values())
      .filter(v => v.key === key)
      .map(v => structuredClone(v));
  }

  public getAllConfigScopedValues(): ConfigurationScopedValue[] {
    return Array.from(this.configScopedValues.values()).map(v => structuredClone(v));
  }

  public appendConfigVersionRecord(rec: ConfigurationVersionRecord): ConfigurationVersionRecord {
    const cloned = structuredClone(rec);
    this.configVersionHistory.push(cloned);
    return structuredClone(cloned);
  }

  public getConfigVersionHistory(filters?: {
    key?: string;
    scope?: ConfigurationScope;
    organizationId?: string;
    projectId?: string;
  }): ConfigurationVersionRecord[] {
    return this.configVersionHistory
      .filter(v => {
        if (filters?.key && v.key !== filters.key) return false;
        if (filters?.scope && v.scope !== filters.scope) return false;
        if (filters?.organizationId && v.organizationId !== filters.organizationId) return false;
        if (filters?.projectId && v.projectId !== filters.projectId) return false;
        return true;
      })
      .sort((a, b) => b.versionNumber - a.versionNumber || b.changedAt.localeCompare(a.changedAt))
      .map(v => structuredClone(v));
  }

  public saveFeatureFlag(
    flag: FeatureFlagRecord,
    auditOptions?: RecordAuditOptions
  ): FeatureFlagRecord {
    const existing = this.featureFlags.get(flag.flagCode);
    this.featureFlags.set(flag.flagCode, structuredClone(flag));
    this.recordAudit(
      'FeatureFlagRecord',
      flag.flagCode,
      {
        flagCode: flag.flagCode,
        globalEnabled: flag.globalEnabled,
        enabledOrganizationIds: flag.enabledOrganizationIds,
        enabledProjectIds: flag.enabledProjectIds,
        disabledOrganizationIds: flag.disabledOrganizationIds,
        rolloutPercentage: flag.rolloutPercentage,
        version: flag.version,
        changeReason: flag.changeReason
      },
      {
        category: 'SYSTEM_CONFIGURATION',
        action: existing ? 'UPDATE' : 'CREATE',
        beforeState: existing
          ? {
              globalEnabled: existing.globalEnabled,
              enabledOrganizationIds: existing.enabledOrganizationIds,
              enabledProjectIds: existing.enabledProjectIds,
              disabledOrganizationIds: existing.disabledOrganizationIds,
              version: existing.version
            }
          : undefined,
        afterState: {
          globalEnabled: flag.globalEnabled,
          enabledOrganizationIds: flag.enabledOrganizationIds,
          enabledProjectIds: flag.enabledProjectIds,
          disabledOrganizationIds: flag.disabledOrganizationIds,
          version: flag.version
        },
        actorUserId: auditOptions?.actorUserId || flag.updatedByUserId,
        summary:
          auditOptions?.summary ||
          `Feature flag '${flag.flagCode}' updated to v${flag.version} (globalEnabled=${flag.globalEnabled})`,
        ...auditOptions
      }
    );
    return structuredClone(flag);
  }

  public getFeatureFlag(flagCode: FeatureFlagCode): FeatureFlagRecord | undefined {
    const f = this.featureFlags.get(flagCode);
    return f ? structuredClone(f) : undefined;
  }

  public getAllFeatureFlags(): FeatureFlagRecord[] {
    return Array.from(this.featureFlags.values()).map(f => structuredClone(f));
  }

  public isFeatureFlagEnabled(
    flagCode: FeatureFlagCode,
    context?: { organizationId?: string; projectId?: string }
  ): boolean {
    const flag = this.featureFlags.get(flagCode);
    if (!flag) return false;
    if (context?.organizationId && flag.disabledOrganizationIds.includes(context.organizationId)) {
      return false;
    }
    if (context?.projectId && flag.enabledProjectIds.includes(context.projectId)) {
      return true;
    }
    if (context?.organizationId && flag.enabledOrganizationIds.includes(context.organizationId)) {
      return true;
    }
    return flag.globalEnabled;
  }

  /**
   * Resolves the effective configuration value across the 4-tier hierarchy:
   * OPERATIONAL_CONTEXT (4) > PROJECT (3) > ORGANIZATION (2) > PLATFORM_DEFAULT (1)
   * Protected platform rules (isProtectedPlatformRule === true) ignore any lower-tier overrides.
   */
  public resolveEffectiveConfig<T = unknown>(
    key: string,
    context?: {
      organizationId?: string;
      projectId?: string;
      operationalContextId?: string;
      asOfDate?: string;
    }
  ): EffectiveConfigurationResolution<T> | undefined {
    const def = this.configDefinitions.get(key);
    if (!def) return undefined;

    const asOf = context?.asOfDate || new Date().toISOString();
    const scopeRank: Record<ConfigurationScope, number> = {
      PLATFORM_DEFAULT: 1,
      ORGANIZATION: 2,
      PROJECT: 3,
      OPERATIONAL_CONTEXT: 4
    };

    const allScoped = Array.from(this.configScopedValues.values()).filter(v => {
      if (v.key !== key) return false;
      if (!v.isActive || v.approvalStatus !== 'APPLIED') return false;
      if (v.effectiveFrom > asOf) return false;
      if (v.effectiveTo && v.effectiveTo < asOf) return false;
      if (!def.allowedScopes.includes(v.scope)) return false;
      if (def.isProtectedPlatformRule && v.scope !== 'PLATFORM_DEFAULT') return false;

      if (v.scope === 'PLATFORM_DEFAULT') return true;
      if (v.scope === 'ORGANIZATION') {
        return Boolean(context?.organizationId && v.organizationId === context.organizationId);
      }
      if (v.scope === 'PROJECT') {
        return Boolean(context?.projectId && v.projectId === context.projectId);
      }
      if (v.scope === 'OPERATIONAL_CONTEXT') {
        return Boolean(
          context?.operationalContextId && v.operationalContextId === context.operationalContextId
        );
      }
      return false;
    });

    // Sort candidates: highest scope rank first, then highest version number
    const sorted = [...allScoped].sort((a, b) => {
      const rankDiff = scopeRank[b.scope] - scopeRank[a.scope];
      if (rankDiff !== 0) return rankDiff;
      return b.version - a.version;
    });

    const winningRecord = sorted[0];
    const platformDefaultRecord = allScoped
      .filter(v => v.scope === 'PLATFORM_DEFAULT')
      .sort((a, b) => b.version - a.version)[0];

    const platformDefaultValue = (
      platformDefaultRecord ? platformDefaultRecord.value : def.defaultValue
    ) as T;

    const effectiveValue = (winningRecord ? winningRecord.value : platformDefaultValue) as T;
    const effectiveSourceScope: ConfigurationScope = winningRecord
      ? winningRecord.scope
      : 'PLATFORM_DEFAULT';
    const effectiveVersion = winningRecord ? winningRecord.version : 1;
    const effectiveFrom = winningRecord ? winningRecord.effectiveFrom : '2026-01-01T00:00:00.000Z';

    // Build ascending inheritance chain for transparency
    const chainByScope = new Map<ConfigurationScope, ConfigurationScopedValue>();
    for (const candidate of [...allScoped].sort((a, b) => a.version - b.version)) {
      chainByScope.set(candidate.scope, candidate);
    }

    const orderedScopes: ConfigurationScope[] = [
      'PLATFORM_DEFAULT',
      'ORGANIZATION',
      'PROJECT',
      'OPERATIONAL_CONTEXT'
    ];
    const inheritanceChain = orderedScopes
      .filter(s => chainByScope.has(s) || s === 'PLATFORM_DEFAULT')
      .map(s => {
        const rec = chainByScope.get(s);
        const scopeTargetId =
          s === 'ORGANIZATION'
            ? rec?.organizationId
            : s === 'PROJECT'
              ? rec?.projectId
              : s === 'OPERATIONAL_CONTEXT'
                ? rec?.operationalContextId
                : 'GLOBAL';
        return {
          scope: s,
          scopeTargetId,
          value: rec ? structuredClone(rec.value) : structuredClone(def.defaultValue),
          version: rec ? rec.version : 1,
          effectiveFrom: rec ? rec.effectiveFrom : '2026-01-01T00:00:00.000Z',
          updatedByUserId: rec ? rec.updatedByUserId : 'SYSTEM',
          isWinningValue: s === effectiveSourceScope
        };
      });

    return {
      key: def.key,
      category: def.category,
      label: def.label,
      description: def.description,
      valueType: def.valueType,
      effectiveValue: structuredClone(effectiveValue),
      effectiveSourceScope,
      effectiveConfigId: winningRecord?.configId,
      effectiveVersion,
      effectiveFrom,
      platformDefaultValue: structuredClone(platformDefaultValue),
      isOverridden:
        effectiveSourceScope !== 'PLATFORM_DEFAULT' ||
        JSON.stringify(effectiveValue) !== JSON.stringify(def.defaultValue),
      isProtectedPlatformRule: def.isProtectedPlatformRule,
      isConsequential: def.isConsequential,
      allowedScopes: [...def.allowedScopes],
      validation: structuredClone(def.validation),
      consumerServices: [...def.consumerServices],
      impactExplanation: def.impactExplanation,
      inheritanceChain
    };
  }

  public getEffectiveConfigValue<T = unknown>(
    key: string,
    context?: {
      organizationId?: string;
      projectId?: string;
      operationalContextId?: string;
      asOfDate?: string;
    },
    fallback?: T
  ): T {
    const resolved = this.resolveEffectiveConfig<T>(key, context);
    if (resolved !== undefined) {
      return resolved.effectiveValue;
    }
    return fallback as T;
  }

  public getEffectiveConfigNumber(
    key: string,
    context?: {
      organizationId?: string;
      projectId?: string;
      operationalContextId?: string;
      asOfDate?: string;
    },
    fallback = 0
  ): number {
    const val = this.getEffectiveConfigValue<unknown>(key, context, fallback);
    const num = Number(val);
    return Number.isFinite(num) ? num : fallback;
  }

  private seedSystemConfigurationMaster(): void {
    const seedTime = '2026-01-01T00:00:00.000Z';

    const definitions: ConfigurationSettingDefinition[] = [
      // 1. GENERAL
      {
        key: 'general.default_currency',
        category: 'GENERAL',
        label: 'Default Operational & Settlement Currency',
        description: 'Base ISO-4217 currency code used when an organization or project does not specify a local currency.',
        valueType: 'ENUM',
        defaultValue: 'NGN',
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT'],
        isProtectedPlatformRule: false,
        isConsequential: true,
        validation: { allowedValues: ['NGN', 'USD', 'KES', 'GHS'] },
        consumerServices: ['SettlementReconciliationService', 'OrderService', 'ReportingAnalyticsService'],
        impactExplanation: 'Determines default currency formatting and settlement obligation denomination for new transactions.'
      },
      {
        key: 'general.default_timezone',
        category: 'GENERAL',
        label: 'Default Operational Timezone',
        description: 'Standard IANA timezone for scheduled report dispatches, SLA cutoff windows, and daily settlement cutoffs.',
        valueType: 'ENUM',
        defaultValue: 'Africa/Lagos',
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { allowedValues: ['Africa/Lagos', 'Africa/Nairobi', 'Africa/Accra', 'UTC'] },
        consumerServices: ['ReportingAnalyticsService', 'NotificationCommunicationService'],
        impactExplanation: 'Controls local timestamp rendering and daily digest scheduling windows.'
      },
      {
        key: 'general.default_weight_unit',
        category: 'GENERAL',
        label: 'Standard Commodity Weight Unit',
        description: 'Default measurement unit for commodity lots, warehouse positions, and procurement weighbridge tickets.',
        valueType: 'ENUM',
        defaultValue: 'MT',
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT', 'OPERATIONAL_CONTEXT'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { allowedValues: ['MT', 'KG', 'BAGS_100KG'] },
        consumerServices: ['InventoryService', 'OrderService'],
        impactExplanation: 'Used as display and intake unit preference across warehouse and procurement forms.'
      },
      {
        key: 'general.support_sla_critical_hours',
        category: 'GENERAL',
        label: 'Critical Support Ticket SLA Resolution Target (Hours)',
        description: 'Maximum hours before an unresolved CRITICAL customer care ticket triggers automatic SLA escalation.',
        valueType: 'NUMBER',
        defaultValue: 4,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 1, max: 48, unit: 'hours' },
        consumerServices: ['CustomerCareService', 'NotificationCommunicationService'],
        impactExplanation: 'Shortening this window accelerates escalation alerts to support team leads.'
      },

      // 2. AGRICULTURE & INVENTORY
      {
        key: 'agriculture.max_moisture_maize_grade_a_pct',
        category: 'AGRICULTURE',
        label: 'Maximum Moisture Content — Grade A Maize (%)',
        description: 'Upper moisture threshold for Grade A maize acceptance at bonded warehouses before drying deduction applies.',
        valueType: 'NUMBER',
        defaultValue: 13.5,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT', 'OPERATIONAL_CONTEXT'],
        isProtectedPlatformRule: false,
        isConsequential: true,
        validation: { min: 8.0, max: 18.0, unit: '%' },
        consumerServices: ['QualityControlService', 'AutomaticCalculationEngine'],
        impactExplanation: 'Affects future quality inspection grading outcomes and moisture weight deductions.'
      },
      {
        key: 'inventory.low_stock_warning_threshold_mt',
        category: 'AGRICULTURE',
        label: 'Warehouse Low-Stock Warning Threshold (MT)',
        description: 'Available commodity lot stock level (in Metric Tons) below which explainable inventory intelligence flags a low-stock alert.',
        valueType: 'NUMBER',
        defaultValue: 10,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT', 'OPERATIONAL_CONTEXT'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 1, max: 5000, unit: 'MT' },
        consumerServices: ['InventoryService', 'ReportingAnalyticsService'],
        impactExplanation: 'Directly consumed by InventoryService.generateExplainableInventoryIntelligence to emit low-stock replenishment warnings.'
      },
      {
        key: 'inventory.max_shrinkage_tolerance_pct',
        category: 'AGRICULTURE',
        label: 'Maximum Permitted Storage Shrinkage Tolerance (%)',
        description: 'Maximum percentage loss permitted during storage/handling before mandatory variance investigation and supervisor sign-off.',
        valueType: 'NUMBER',
        defaultValue: 1.5,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT', 'OPERATIONAL_CONTEXT'],
        isProtectedPlatformRule: false,
        isConsequential: true,
        validation: { min: 0.1, max: 10.0, unit: '%' },
        consumerServices: ['InventoryService', 'ComplianceApprovalService'],
        impactExplanation: 'Directly consumed by InventoryService during cycle count and stock adjustment evaluations.'
      },

      // 3. ORGANIZATION & PROJECT
      {
        key: 'organization.require_verified_kyc_for_payout',
        category: 'ORGANIZATION_PROJECT',
        label: 'Enforce Verified KYC & Compliance Before Settlement Payout',
        description: 'Platform-wide regulatory guardrail requiring verified identity and compliance clearance before disbursing settlement funds.',
        valueType: 'BOOLEAN',
        defaultValue: true,
        allowedScopes: ['PLATFORM_DEFAULT'],
        isProtectedPlatformRule: true,
        isConsequential: true,
        requiresApprovalOnChange: true,
        validation: {},
        consumerServices: ['SettlementReconciliationService', 'ComplianceApprovalService'],
        impactExplanation: 'PROTECTED PLATFORM RULE: Lower-level organizations or projects cannot disable mandatory KYC verification prior to settlement payout.'
      },
      {
        key: 'project.max_input_credit_per_hectare_ngn',
        category: 'ORGANIZATION_PROJECT',
        label: 'Maximum Input Financing Credit Limit per Hectare (NGN)',
        description: 'Ceiling on seasonal input credit allocation per verified hectare for smallholder farmer financing programmes.',
        valueType: 'NUMBER',
        defaultValue: 450000,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT'],
        isProtectedPlatformRule: false,
        isConsequential: true,
        validation: { min: 50000, max: 5000000, unit: 'NGN' },
        consumerServices: ['FinancingService', 'AutomaticCalculationEngine'],
        impactExplanation: 'Caps maximum seasonal input credit sizing per hectare in project financing assessments.'
      },

      // 4. WORKFLOW & APPROVALS
      {
        key: 'workflow.stock_adjustment_dual_control_mt',
        category: 'WORKFLOW',
        label: 'Stock Adjustment Dual-Control Approval Threshold (MT)',
        description: 'Physical inventory adjustments exceeding this Metric Ton threshold require dual-stage Programme Manager and Madox Admin approval.',
        valueType: 'NUMBER',
        defaultValue: 5,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT'],
        isProtectedPlatformRule: false,
        isConsequential: true,
        validation: { min: 0.5, max: 100, unit: 'MT' },
        consumerServices: ['ComplianceApprovalService', 'InventoryService'],
        impactExplanation: 'Controls when stock adjustment requests escalate to multi-stage approval workflows.'
      },
      {
        key: 'workflow.auto_escalate_overdue_approvals_hours',
        category: 'WORKFLOW',
        label: 'Overdue Approval Request Escalation Window (Hours)',
        description: 'Elapsed hours before a pending approval request is flagged as overdue and escalated to backup approvers.',
        valueType: 'NUMBER',
        defaultValue: 24,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 2, max: 168, unit: 'hours' },
        consumerServices: ['ComplianceApprovalService', 'NotificationCommunicationService'],
        impactExplanation: 'Governs SLA reminder and escalation timing for pending approval requests.'
      },

      // 5. NOTIFICATIONS & COMMUNICATIONS
      {
        key: 'notifications.expiry_reminder_lead_days',
        category: 'NOTIFICATIONS',
        label: 'Document & Compliance Expiry Reminder Lead Time (Days)',
        description: 'Number of days prior to document or permit expiration when proactive compliance warnings and intelligence insights are triggered.',
        valueType: 'NUMBER',
        defaultValue: 30,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 7, max: 180, unit: 'days' },
        consumerServices: ['ComplianceApprovalService', 'ReportingAnalyticsService', 'NotificationCommunicationService'],
        impactExplanation: 'Directly consumed by ComplianceApprovalService.getExpiringDocuments and ReportingAnalyticsService.generatePlatformIntelligence.'
      },
      {
        key: 'notifications.max_delivery_retry_attempts',
        category: 'NOTIFICATIONS',
        label: 'Maximum Notification Channel Delivery Retries',
        description: 'Maximum retry attempts for failed outbound Email/SMS/Webhook dispatches before marking delivery permanently failed.',
        valueType: 'NUMBER',
        defaultValue: 3,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 1, max: 10, unit: 'attempts' },
        consumerServices: ['NotificationCommunicationService'],
        impactExplanation: 'Bounds outbound retry queues for external communication providers.'
      },

      // 6. REPORTING & ANALYTICS
      {
        key: 'reporting.warehouse_utilization_warning_pct',
        category: 'REPORTING',
        label: 'Warehouse Capacity Utilization Warning Threshold (%)',
        description: 'Storage utilization percentage at or above which platform intelligence generates a HIGH-severity capacity congestion alert.',
        valueType: 'NUMBER',
        defaultValue: 85,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT', 'OPERATIONAL_CONTEXT'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 50, max: 99, unit: '%' },
        consumerServices: ['ReportingAnalyticsService', 'InventoryService'],
        impactExplanation: 'Directly consumed by ReportingAnalyticsService.generatePlatformIntelligence when evaluating warehouse capacity pressure.'
      },
      {
        key: 'reporting.max_export_rows_limit',
        category: 'REPORTING',
        label: 'Maximum Synchronous Report Export Row Limit',
        description: 'Upper bound on rows returned in a single CSV/JSON export to protect platform memory and prevent bulk data exfiltration.',
        valueType: 'NUMBER',
        defaultValue: 10000,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 100, max: 100000, unit: 'rows' },
        consumerServices: ['ReportingAnalyticsService', 'AuditSecurityMonitoringService'],
        impactExplanation: 'Caps maximum rows exported in a single synchronous report execution.'
      },

      // 7. BUSINESS RULES
      {
        key: 'business_rules.default_platform_service_fee_bps',
        category: 'BUSINESS_RULES',
        label: 'Default Platform Transaction Fee (Basis Points)',
        description: 'Baseline platform transaction fee in basis points (100 bps = 1.00%) applied when no specific FeeRule override matches.',
        valueType: 'NUMBER',
        defaultValue: 150,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT', 'OPERATIONAL_CONTEXT'],
        isProtectedPlatformRule: false,
        isConsequential: true,
        requiresApprovalOnChange: true,
        validation: { min: 0, max: 1000, unit: 'bps' },
        consumerServices: ['AutomaticCalculationEngine', 'SettlementReconciliationService'],
        impactExplanation: 'Affects future fee calculations where no specific commodity/organization FeeRule overrides the baseline.'
      },
      {
        key: 'business_rules.settlement_auto_approval_cap_ngn',
        category: 'BUSINESS_RULES',
        label: 'Settlement Auto-Approval Ceiling (NGN)',
        description: 'Maximum settlement payout amount eligible for single-tier financier release before requiring dual executive approval.',
        valueType: 'NUMBER',
        defaultValue: 5000000,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT'],
        isProtectedPlatformRule: false,
        isConsequential: true,
        requiresApprovalOnChange: true,
        validation: { min: 100000, max: 50000000, unit: 'NGN' },
        consumerServices: ['SettlementReconciliationService', 'ComplianceApprovalService'],
        impactExplanation: 'Changes the financial threshold at which settlement payouts require multi-stage executive sign-off.'
      },

      // 8. SECURITY
      {
        key: 'security.enforce_immutable_audit_chain',
        category: 'SECURITY',
        label: 'Enforce Cryptographic SHA-256 Audit Chain Verification',
        description: 'Platform-wide security invariant ensuring all state mutations are recorded in the tamper-evident SHA-256 hash chain.',
        valueType: 'BOOLEAN',
        defaultValue: true,
        allowedScopes: ['PLATFORM_DEFAULT'],
        isProtectedPlatformRule: true,
        isConsequential: true,
        validation: {},
        consumerServices: ['MatipRepository', 'AuditSecurityMonitoringService'],
        impactExplanation: 'PROTECTED PLATFORM RULE: Mandatory security invariant; cannot be disabled or overridden by any tenant scope.'
      },
      {
        key: 'security.session_idle_timeout_minutes',
        category: 'SECURITY',
        label: 'Authenticated Session Idle Timeout (Minutes)',
        description: 'Maximum inactivity duration before an authenticated user session requires re-authentication.',
        valueType: 'NUMBER',
        defaultValue: 30,
        allowedScopes: ['PLATFORM_DEFAULT'],
        isProtectedPlatformRule: true,
        isConsequential: true,
        validation: { min: 5, max: 240, unit: 'minutes' },
        consumerServices: ['AuthProfileDashboardService', 'AuthorizationService'],
        impactExplanation: 'PROTECTED PLATFORM RULE: Enforces platform-wide session security across all roles.'
      },

      // 9. SYSTEM INTEGRATIONS & EXTERNAL APIs (MODULE 39)
      {
        key: 'integrations.default_request_timeout_ms',
        category: 'INTEGRATIONS',
        label: 'Default Outbound Integration Request Timeout (ms)',
        description: 'Default HTTP request timeout in milliseconds for outbound external service calls when not overridden per adapter.',
        valueType: 'NUMBER',
        defaultValue: 10000,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 1000, max: 60000, unit: 'ms' },
        consumerServices: ['SystemIntegrationsService', 'SudoAfricaPaymentAdapter', 'NotificationCommunicationService'],
        impactExplanation: 'Governs the baseline timeout for outbound API requests across external providers.'
      },
      {
        key: 'integrations.max_transient_retries',
        category: 'INTEGRATIONS',
        label: 'Maximum Transient Outbound Retry Attempts',
        description: 'Default maximum retry attempts for idempotent outbound requests experiencing transient network or 5xx errors.',
        valueType: 'NUMBER',
        defaultValue: 3,
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION'],
        isProtectedPlatformRule: false,
        isConsequential: false,
        validation: { min: 0, max: 5, unit: 'retries' },
        consumerServices: ['SystemIntegrationsService'],
        impactExplanation: 'Bounds automatic exponential-backoff retries on transient external API failures.'
      },
      {
        key: 'integrations.webhook_replay_window_seconds',
        category: 'INTEGRATIONS',
        label: 'Inbound Webhook Timestamp Replay Tolerance (Seconds)',
        description: 'Maximum allowed age in seconds for signed inbound webhook timestamps before rejecting as a potential replay attack.',
        valueType: 'NUMBER',
        defaultValue: 300,
        allowedScopes: ['PLATFORM_DEFAULT'],
        isProtectedPlatformRule: true,
        isConsequential: true,
        validation: { min: 60, max: 900, unit: 'seconds' },
        consumerServices: ['SystemIntegrationsService', 'PaymentService'],
        impactExplanation: 'PROTECTED PLATFORM RULE: Enforces platform-wide webhook replay attack defense.'
      },
      {
        key: 'integrations.preferred_payment_provider',
        category: 'INTEGRATIONS',
        label: 'Preferred Active Payment Provider Adapter',
        description: 'Selects the primary payment gateway adapter resolved through PaymentProviderRegistry for checkout and virtual account operations.',
        valueType: 'ENUM',
        defaultValue: 'MADOX_SANDBOX',
        allowedScopes: ['PLATFORM_DEFAULT', 'ORGANIZATION', 'PROJECT'],
        isProtectedPlatformRule: false,
        isConsequential: true,
        requiresApprovalOnChange: false,
        validation: { allowedValues: ['MADOX_SANDBOX', 'SUDO_AFRICA'] },
        consumerServices: ['PaymentService', 'SystemIntegrationsService'],
        impactExplanation: 'Determines which registered payment adapter handles new payment intents when no explicit provider is specified.'
      }
    ];

    for (const def of definitions) {
      this.configDefinitions.set(def.key, def);
      const configId = `cfg_plat_${def.key.replace(/\./g, '_')}`;
      const scopedVal: ConfigurationScopedValue = {
        configId,
        key: def.key,
        category: def.category,
        scope: 'PLATFORM_DEFAULT',
        value: structuredClone(def.defaultValue),
        version: 1,
        effectiveFrom: seedTime,
        isActive: true,
        approvalStatus: 'APPLIED',
        changeReason: 'Initial platform baseline configuration (v1)',
        updatedByUserId: 'SYSTEM',
        updatedByName: 'MATIP Platform Bootstrap',
        createdAt: seedTime,
        updatedAt: seedTime
      };
      this.configScopedValues.set(configId, scopedVal);
      this.configVersionHistory.push({
        versionId: `cfgver_${configId}_v1`,
        key: def.key,
        configId,
        category: def.category,
        scope: 'PLATFORM_DEFAULT',
        versionNumber: 1,
        previousValue: undefined,
        newValue: structuredClone(def.defaultValue),
        effectiveFrom: seedTime,
        changeReason: 'Initial platform baseline configuration (v1)',
        changedByUserId: 'SYSTEM',
        changedByName: 'MATIP Platform Bootstrap',
        changedAt: seedTime,
        approvalStatus: 'APPLIED'
      });
    }

    // Seed controlled operational Feature Flags
    const defaultFlags: FeatureFlagRecord[] = [
      {
        flagCode: 'FF_SUDO_AFRICA_INSTANT_PAYOUT',
        name: 'Sudo Africa Instant Virtual Account Payout',
        description: 'Enables automated instant settlement disbursement rails via Sudo Africa treasury accounts.',
        defaultEnabled: true,
        globalEnabled: true,
        enabledOrganizationIds: [],
        enabledProjectIds: [],
        disabledOrganizationIds: [],
        rolloutPercentage: 100,
        isSecurityCriticalGuardrail: false,
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime,
        changeReason: 'Enabled by default for production treasury settlement operations'
      },
      {
        flagCode: 'FF_AUTOMATED_SATELLITE_POLYGON_CHECK',
        name: 'Automated Farm Polygon Deforestation & Overlap Check',
        description: 'Runs automated geospatial boundary overlap and EUDR deforestation checks during farm registration.',
        defaultEnabled: true,
        globalEnabled: true,
        enabledOrganizationIds: [],
        enabledProjectIds: [],
        disabledOrganizationIds: [],
        rolloutPercentage: 100,
        isSecurityCriticalGuardrail: false,
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime,
        changeReason: 'Active across all registered agricultural projects'
      },
      {
        flagCode: 'FF_MULTI_WAREHOUSE_SPLIT_FULFILLMENT',
        name: 'Multi-Warehouse Split Order Fulfillment',
        description: 'Allows large commodity buyer orders to be fulfilled across multiple bonded warehouses in a single order workflow.',
        defaultEnabled: true,
        globalEnabled: true,
        enabledOrganizationIds: [],
        enabledProjectIds: [],
        disabledOrganizationIds: [],
        rolloutPercentage: 100,
        isSecurityCriticalGuardrail: false,
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime,
        changeReason: 'Enabled for marketplace order fulfillment'
      },
      {
        flagCode: 'FF_SCHEDULED_REPORT_AUTO_DISPATCH',
        name: 'Scheduled Report Automated Digest Dispatch',
        description: 'Enables recurring scheduled analytics reports to dispatch notifications automatically on schedule.',
        defaultEnabled: true,
        globalEnabled: true,
        enabledOrganizationIds: [],
        enabledProjectIds: [],
        disabledOrganizationIds: [],
        rolloutPercentage: 100,
        isSecurityCriticalGuardrail: false,
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime,
        changeReason: 'Active for executive and programme reporting schedules'
      },
      {
        flagCode: 'FF_COOPERATIVE_BULK_PROCUREMENT_BIDDING',
        name: 'Cooperative Bulk Input Procurement Bidding',
        description: 'Enables pilot cooperative reverse-auction bidding for bulk fertilizer and certified seed procurement.',
        defaultEnabled: false,
        globalEnabled: false,
        enabledOrganizationIds: ['ORG-KANO-01'],
        enabledProjectIds: ['PROJ-KANO-2026'],
        disabledOrganizationIds: [],
        rolloutPercentage: 25,
        isSecurityCriticalGuardrail: false,
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime,
        changeReason: 'Scoped pilot rollout for Kano Cooperative Union'
      }
    ];

    for (const flag of defaultFlags) {
      this.featureFlags.set(flag.flagCode, flag);
    }
  }

  // ============================================================
  // MODULE 39 — SYSTEM INTEGRATIONS, EXTERNAL SERVICES & API MANAGEMENT
  // ============================================================

  public getIntegration(integrationCode: string): IntegrationRegistryEntry | undefined {
    const entry = this.integrationRegistry.get(integrationCode);
    return entry ? structuredClone(entry) : undefined;
  }

  public getAllIntegrations(): IntegrationRegistryEntry[] {
    return Array.from(this.integrationRegistry.values()).map(e => structuredClone(e));
  }

  public listIntegrationRegistryEntries(): IntegrationRegistryEntry[] {
    return this.getAllIntegrations();
  }

  public listIntegrationRegistry(): IntegrationRegistryEntry[] {
    return this.getAllIntegrations();
  }

  public saveIntegration(entry: IntegrationRegistryEntry): IntegrationRegistryEntry {
    const copy = structuredClone(entry);
    this.integrationRegistry.set(copy.integrationCode, copy);
    return structuredClone(copy);
  }

  public appendIntegrationCallLog(log: IntegrationCallLog): IntegrationCallLog {
    const copy = structuredClone(log);
    this.integrationCallLogs.unshift(copy);
    if (this.integrationCallLogs.length > 500) {
      this.integrationCallLogs.length = 500;
    }
    return structuredClone(copy);
  }

  public listIntegrationCallLogs(filters?: {
    integrationCode?: string;
    category?: string;
    direction?: 'OUTBOUND_API' | 'INBOUND_WEBHOOK';
    succeeded?: boolean;
    correlationId?: string;
    limit?: number;
  }): IntegrationCallLog[] {
    let items = this.integrationCallLogs;
    if (filters?.integrationCode) {
      items = items.filter(l => l.integrationCode === filters.integrationCode);
    }
    if (filters?.category) {
      items = items.filter(l => l.category === filters.category);
    }
    if (filters?.direction) {
      items = items.filter(l => l.direction === filters.direction);
    }
    if (filters?.succeeded !== undefined) {
      items = items.filter(l => l.succeeded === filters.succeeded);
    }
    if (filters?.correlationId) {
      items = items.filter(l => l.correlationId === filters.correlationId);
    }
    const limit = filters?.limit && filters.limit > 0 ? filters.limit : 100;
    return items.slice(0, limit).map(l => structuredClone(l));
  }

  public appendIntegrationChangeHistory(entry: IntegrationChangeHistoryEntry): IntegrationChangeHistoryEntry {
    const copy = structuredClone(entry);
    this.integrationChangeHistory.unshift(copy);
    return structuredClone(copy);
  }

  public listIntegrationChangeHistory(integrationCode?: string): IntegrationChangeHistoryEntry[] {
    const list = integrationCode
      ? this.integrationChangeHistory.filter(h => h.integrationCode === integrationCode)
      : this.integrationChangeHistory;
    return list.map(h => structuredClone(h));
  }

  public getOutboundIdempotentResponse<T = Record<string, unknown>>(
    idempotencyKey: string
  ): OutboundApiResponse<T> | undefined {
    const cached = this.outboundIdempotencyCache.get(idempotencyKey);
    return cached ? structuredClone(cached) : undefined;
  }

  public saveOutboundIdempotentResponse<T = Record<string, unknown>>(
    idempotencyKey: string,
    response: OutboundApiResponse<T>
  ): void {
    this.outboundIdempotencyCache.set(idempotencyKey, structuredClone(response));
  }

  private seedSystemIntegrationsMaster(): void {
    const seedTime = '2026-10-01T00:00:00.000Z';
    const sudoEnv = process.env.SUDO_ENV === 'production' ? 'PRODUCTION' : 'SANDBOX';
    const hasExplicitSudoKey = Boolean(process.env.SUDO_API_KEY && process.env.SUDO_API_KEY.trim().length > 0);
    const hasExplicitSudoWebhook = Boolean(
      process.env.SUDO_WEBHOOK_SECRET && process.env.SUDO_WEBHOOK_SECRET.trim().length > 0
    );

    const entries: IntegrationRegistryEntry[] = [
      {
        integrationCode: 'SUDO_AFRICA',
        displayName: 'Sudo Africa Payment & Treasury Gateway',
        providerName: 'Sudo Africa (Payouts & Dedicated Virtual Accounts)',
        category: 'PAYMENT_GATEWAY',
        environment: sudoEnv,
        operationalStatus: sudoEnv === 'PRODUCTION' && !hasExplicitSudoKey ? 'AWAITING_CREDENTIALS' : 'ACTIVE',
        implementationState: 'IMPLEMENTED_TESTED',
        isEnabled: true,
        isDefaultForCategory: false,
        adapterClassName: 'SudoAfricaPaymentAdapter',
        baseUrl: sudoEnv === 'PRODUCTION' ? 'https://api.sudo.africa' : 'https://api.sandbox.sudo.cards',
        allowedHosts: ['api.sudo.africa', 'api.sandbox.sudo.cards'],
        timeoutMs: 10000,
        retryPolicy: {
          maxRetries: 3,
          initialDelayMs: 250,
          maxDelayMs: 2000,
          backoffMultiplier: 2,
          retryOnTimeout: true,
          retryOnRateLimit: true,
          retryOnServerErrors: true,
          allowNonIdempotentRetries: false
        },
        rateLimitPerMinute: 120,
        supportsWebhooks: true,
        webhookPath: '/api/v1/payments/webhooks/sudo-africa',
        webhookSignatureHeader: 'x-sudo-signature',
        webhookReplayWindowSeconds: 300,
        secretReferences: [
          {
            keyName: 'apiKey',
            envVarName: 'SUDO_API_KEY',
            description: 'Sudo Africa Bearer API Key for virtual account & transfer authorization',
            isRequiredInProduction: true,
            isConfigured: hasExplicitSudoKey || sudoEnv === 'SANDBOX',
            statusLabel: hasExplicitSudoKey ? 'CONFIGURED' : sudoEnv === 'SANDBOX' ? 'USING_SANDBOX_FALLBACK' : 'MISSING',
            lastRotatedAt: '2026-09-15T10:00:00.000Z',
            rotationVersion: 1
          },
          {
            keyName: 'webhookSecret',
            envVarName: 'SUDO_WEBHOOK_SECRET',
            description: 'HMAC-SHA256 signing secret for verifying x-sudo-signature webhook headers',
            isRequiredInProduction: true,
            isConfigured: hasExplicitSudoWebhook,
            statusLabel: hasExplicitSudoWebhook ? 'CONFIGURED' : 'MISSING',
            lastRotatedAt: '2026-09-15T10:00:00.000Z',
            rotationVersion: 1
          }
        ],
        nonSecretConfig: {
          vaultId: process.env.SUDO_VAULT_ID || (sudoEnv === 'PRODUCTION' ? 'vdl2xefo5' : 'we0dsa28s'),
          settlementCurrency: 'NGN',
          supportedMethods: ['BANK_TRANSFER', 'VIRTUAL_ACCOUNT', 'ACCOUNT_TRANSFER', 'CARD'],
          sharedPaymentInterface: 'IPaymentProviderAdapter'
        },
        fallbackIntegrationCode: 'MADOX_SANDBOX',
        consumerModules: [
          'Module 27: Payment Architecture',
          'Module 28: Sudo Africa Integration',
          'Module 29: Fees, Settlement & Reconciliation',
          'Module 31: Financing & Grants'
        ],
        capabilities: [
          'Dedicated Virtual Account Issuance',
          'NIP Instant Bank Transfer Payouts',
          'Transaction Status Verification',
          'HMAC-SHA256 Signed Webhook Ingestion',
          'Refund Initiation'
        ],
        healthMetrics: {
          totalRequests: 14,
          successfulRequests: 14,
          failedRequests: 0,
          consecutiveFailures: 0,
          avgLatencyMs: 42,
          lastSuccessAt: seedTime,
          lastHealthCheckAt: seedTime,
          lastHealthCheckPassed: true,
          webhooksReceived: 4,
          webhooksProcessed: 4,
          webhooksFailed: 0,
          webhooksDuplicateIgnored: 0
        },
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime
      },
      {
        integrationCode: 'MADOX_SANDBOX',
        displayName: 'Madox Authoritative Sandbox Payment Gateway',
        providerName: 'Madox Internal Financial Sandbox Engine',
        category: 'PAYMENT_GATEWAY',
        environment: 'SANDBOX',
        operationalStatus: 'SANDBOX_ONLY',
        implementationState: 'HERMETIC_SANDBOX',
        isEnabled: true,
        isDefaultForCategory: true,
        adapterClassName: 'MadoxSandboxPaymentAdapter',
        baseUrl: 'https://sandbox.payments.madox.internal',
        allowedHosts: ['sandbox.payments.madox.internal'],
        timeoutMs: 5000,
        retryPolicy: {
          maxRetries: 2,
          initialDelayMs: 100,
          maxDelayMs: 500,
          backoffMultiplier: 2,
          retryOnTimeout: true,
          retryOnRateLimit: false,
          retryOnServerErrors: true,
          allowNonIdempotentRetries: false
        },
        rateLimitPerMinute: 600,
        supportsWebhooks: true,
        webhookPath: '/api/v1/payments/webhooks/sandbox',
        webhookSignatureHeader: 'x-madox-signature',
        webhookReplayWindowSeconds: 300,
        secretReferences: [
          {
            keyName: 'webhookSecret',
            envVarName: 'MADOX_SANDBOX_WEBHOOK_SECRET',
            description: 'HMAC secret for hermetic sandbox webhook verification (explicit environment configuration required)',
            isRequiredInProduction: false,
            isConfigured: Boolean(process.env.MADOX_SANDBOX_WEBHOOK_SECRET && process.env.MADOX_SANDBOX_WEBHOOK_SECRET.trim().length > 0),
            statusLabel: process.env.MADOX_SANDBOX_WEBHOOK_SECRET && process.env.MADOX_SANDBOX_WEBHOOK_SECRET.trim().length > 0 ? 'CONFIGURED' : 'MISSING',
            lastRotatedAt: seedTime,
            rotationVersion: 1
          }
        ],
        nonSecretConfig: {
          settlementDelayHours: 0,
          supportedMethods: ['CARD', 'BANK_TRANSFER', 'VIRTUAL_ACCOUNT', 'USSD'],
          sharedPaymentInterface: 'IPaymentProviderAdapter'
        },
        consumerModules: [
          'Module 26: Orders & Checkout',
          'Module 27: Payment Architecture',
          'Module 29: Fees, Settlement & Reconciliation'
        ],
        capabilities: [
          'Deterministic Payment Intent Simulation',
          'Escrow & Wallet Credit Simulation',
          'Hermetic Offline Verification & Automated Testing'
        ],
        healthMetrics: {
          totalRequests: 28,
          successfulRequests: 28,
          failedRequests: 0,
          consecutiveFailures: 0,
          avgLatencyMs: 8,
          lastSuccessAt: seedTime,
          lastHealthCheckAt: seedTime,
          lastHealthCheckPassed: true,
          webhooksReceived: 6,
          webhooksProcessed: 6,
          webhooksFailed: 0,
          webhooksDuplicateIgnored: 0
        },
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime
      },
      {
        integrationCode: 'MADOX_SMTP_GATEWAY',
        displayName: 'Transactional Email Delivery Adapter (SMTP / SES)',
        providerName: 'Madox Transactional Mail & Sandbox Channel Provider',
        category: 'EMAIL_DELIVERY',
        environment: process.env.SMTP_API_KEY ? 'PRODUCTION' : 'SANDBOX',
        operationalStatus: process.env.SMTP_API_KEY ? 'ACTIVE' : 'SANDBOX_ONLY',
        implementationState: process.env.SMTP_API_KEY ? 'IMPLEMENTED_TESTED' : 'HERMETIC_SANDBOX',
        isEnabled: true,
        isDefaultForCategory: true,
        adapterClassName: 'SandboxCommunicationChannelProvider',
        baseUrl: process.env.SMTP_BASE_URL || 'https://email-api.madox.internal',
        allowedHosts: ['email-api.madox.internal', 'email.eu-west-1.amazonaws.com', 'api.postmarkapp.com'],
        timeoutMs: 8000,
        retryPolicy: {
          maxRetries: 3,
          initialDelayMs: 200,
          maxDelayMs: 2000,
          backoffMultiplier: 2,
          retryOnTimeout: true,
          retryOnRateLimit: true,
          retryOnServerErrors: true,
          allowNonIdempotentRetries: false
        },
        rateLimitPerMinute: 300,
        supportsWebhooks: false,
        secretReferences: [
          {
            keyName: 'apiKey',
            envVarName: 'SMTP_API_KEY',
            description: 'Outbound transactional email provider API key / SMTP credential',
            isRequiredInProduction: true,
            isConfigured: Boolean(process.env.SMTP_API_KEY),
            statusLabel: process.env.SMTP_API_KEY ? 'CONFIGURED' : 'USING_SANDBOX_FALLBACK',
            lastRotatedAt: seedTime,
            rotationVersion: 1
          }
        ],
        nonSecretConfig: {
          senderAddress: process.env.SMTP_FROM_EMAIL || 'no-reply@madox.agric.ng',
          senderName: 'Madox Agricultural Platform',
          templateEngine: 'MATIP-Module35-Interpolator'
        },
        consumerModules: [
          'Module 4: Authentication & Onboarding',
          'Module 32: Customer Care',
          'Module 34: Scheduled Report Digests',
          'Module 35: Notifications & Communications'
        ],
        capabilities: [
          'Templated Transactional Email Dispatch',
          'Delivery Receipt & Retry Tracking',
          'Quiet-Hours & User Preference Enforcement'
        ],
        healthMetrics: {
          totalRequests: 42,
          successfulRequests: 42,
          failedRequests: 0,
          consecutiveFailures: 0,
          avgLatencyMs: 18,
          lastSuccessAt: seedTime,
          lastHealthCheckAt: seedTime,
          lastHealthCheckPassed: true,
          webhooksReceived: 0,
          webhooksProcessed: 0,
          webhooksFailed: 0,
          webhooksDuplicateIgnored: 0
        },
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime
      },
      {
        integrationCode: 'MADOX_SMS_GATEWAY',
        displayName: 'Transactional SMS & OTP Messaging Gateway',
        providerName: 'Nigerian Bulk SMS & OTP Dispatch Adapter',
        category: 'SMS_MESSAGING',
        environment: process.env.SMS_PROVIDER_API_KEY ? 'PRODUCTION' : 'SANDBOX',
        operationalStatus: process.env.SMS_PROVIDER_API_KEY ? 'ACTIVE' : 'SANDBOX_ONLY',
        implementationState: process.env.SMS_PROVIDER_API_KEY ? 'IMPLEMENTED_TESTED' : 'HERMETIC_SANDBOX',
        isEnabled: true,
        isDefaultForCategory: true,
        adapterClassName: 'SandboxCommunicationChannelProvider',
        baseUrl: process.env.SMS_PROVIDER_BASE_URL || 'https://sms-gateway.madox.internal',
        allowedHosts: ['sms-gateway.madox.internal', 'api.ng.termii.com', 'api.africastalking.com'],
        timeoutMs: 8000,
        retryPolicy: {
          maxRetries: 3,
          initialDelayMs: 200,
          maxDelayMs: 1500,
          backoffMultiplier: 2,
          retryOnTimeout: true,
          retryOnRateLimit: true,
          retryOnServerErrors: true,
          allowNonIdempotentRetries: false
        },
        rateLimitPerMinute: 240,
        supportsWebhooks: false,
        secretReferences: [
          {
            keyName: 'apiKey',
            envVarName: 'SMS_PROVIDER_API_KEY',
            description: 'External SMS gateway API token for DND-compliant OTP and farmer alerts',
            isRequiredInProduction: true,
            isConfigured: Boolean(process.env.SMS_PROVIDER_API_KEY),
            statusLabel: process.env.SMS_PROVIDER_API_KEY ? 'CONFIGURED' : 'USING_SANDBOX_FALLBACK',
            lastRotatedAt: seedTime,
            rotationVersion: 1
          }
        ],
        nonSecretConfig: {
          senderId: process.env.SMS_SENDER_ID || 'MADOX-AG',
          routeType: 'DND_TRANSACTIONAL',
          countryCode: 'NG'
        },
        consumerModules: [
          'Module 4: OTP Verification & Password Recovery',
          'Module 26: Proof-of-Delivery OTP Confirmation',
          'Module 35: Farmer & Field Officer SMS Alerts'
        ],
        capabilities: [
          'OTP Verification Code Dispatch',
          'Proof-of-Delivery Handshake Alerts',
          'Rural Farmer Price & Settlement SMS Notifications'
        ],
        healthMetrics: {
          totalRequests: 31,
          successfulRequests: 31,
          failedRequests: 0,
          consecutiveFailures: 0,
          avgLatencyMs: 22,
          lastSuccessAt: seedTime,
          lastHealthCheckAt: seedTime,
          lastHealthCheckPassed: true,
          webhooksReceived: 0,
          webhooksProcessed: 0,
          webhooksFailed: 0,
          webhooksDuplicateIgnored: 0
        },
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime
      },
      {
        integrationCode: 'NIMC_CAC_IDENTITY',
        displayName: 'NIMC NIN / BVN & CAC Corporate KYC Verification Adapter',
        providerName: 'National Identity & Corporate Registry Verification Bridge',
        category: 'IDENTITY_VERIFICATION',
        environment: process.env.KYC_PROVIDER_API_KEY ? 'PRODUCTION' : 'SANDBOX',
        operationalStatus: process.env.KYC_PROVIDER_API_KEY ? 'ACTIVE' : 'AWAITING_CREDENTIALS',
        implementationState: 'PREPARED_AWAITING_CREDENTIALS',
        isEnabled: true,
        isDefaultForCategory: true,
        adapterClassName: 'IdentityVerificationServiceAdapter',
        baseUrl: process.env.KYC_PROVIDER_BASE_URL || 'https://kyc-bridge.madox.internal',
        allowedHosts: ['kyc-bridge.madox.internal', 'api.SmileIdentity.com', 'api.youverify.co'],
        timeoutMs: 12000,
        retryPolicy: {
          maxRetries: 2,
          initialDelayMs: 300,
          maxDelayMs: 2000,
          backoffMultiplier: 2,
          retryOnTimeout: true,
          retryOnRateLimit: true,
          retryOnServerErrors: true,
          allowNonIdempotentRetries: false
        },
        rateLimitPerMinute: 60,
        supportsWebhooks: false,
        secretReferences: [
          {
            keyName: 'apiKey',
            envVarName: 'KYC_PROVIDER_API_KEY',
            description: 'API key for external NIN/BVN/CAC registry lookup provider',
            isRequiredInProduction: true,
            isConfigured: Boolean(process.env.KYC_PROVIDER_API_KEY),
            statusLabel: process.env.KYC_PROVIDER_API_KEY ? 'CONFIGURED' : 'MISSING'
          }
        ],
        nonSecretConfig: {
          supportedChecks: ['NIN_LOOKUP', 'BVN_MATCH', 'CAC_RC_VERIFICATION', 'TIN_VALIDATION'],
          fallbackMode: 'COMPLIANCE_OFFICER_DOCUMENT_REVIEW'
        },
        consumerModules: [
          'Module 6: Farmer & Participant Onboarding',
          'Module 14: Vendor & Buyer Onboarding',
          'Module 33: Documents, Compliance & Approvals'
        ],
        capabilities: [
          'Farmer NIN & BVN Format + Registry Validation',
          'Corporate Buyer/Vendor CAC RC Verification',
          'Graceful Fallback to Manual Compliance Officer Document Review'
        ],
        healthMetrics: {
          totalRequests: 5,
          successfulRequests: 5,
          failedRequests: 0,
          consecutiveFailures: 0,
          avgLatencyMs: 35,
          lastSuccessAt: seedTime,
          lastHealthCheckAt: seedTime,
          lastHealthCheckPassed: true,
          webhooksReceived: 0,
          webhooksProcessed: 0,
          webhooksFailed: 0,
          webhooksDuplicateIgnored: 0
        },
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime
      },
      {
        integrationCode: 'MADOX_DOCUMENT_VAULT',
        displayName: 'Cryptographic Document & Evidence Storage Vault',
        providerName: 'Madox Content-Addressed SHA-256 Storage Engine (S3-Compatible)',
        category: 'DOCUMENT_STORAGE',
        environment: process.env.OBJECT_STORAGE_SECRET_KEY ? 'PRODUCTION' : 'SANDBOX',
        operationalStatus: 'ACTIVE',
        implementationState: 'IMPLEMENTED_TESTED',
        isEnabled: true,
        isDefaultForCategory: true,
        adapterClassName: 'ComplianceDocumentVaultAdapter',
        baseUrl: process.env.OBJECT_STORAGE_ENDPOINT || 'https://vault.storage.madox.internal',
        allowedHosts: ['vault.storage.madox.internal', 's3.eu-west-1.amazonaws.com'],
        timeoutMs: 15000,
        retryPolicy: {
          maxRetries: 3,
          initialDelayMs: 200,
          maxDelayMs: 2000,
          backoffMultiplier: 2,
          retryOnTimeout: true,
          retryOnRateLimit: false,
          retryOnServerErrors: true,
          allowNonIdempotentRetries: false
        },
        rateLimitPerMinute: 500,
        supportsWebhooks: false,
        secretReferences: [
          {
            keyName: 'secretAccessKey',
            envVarName: 'OBJECT_STORAGE_SECRET_KEY',
            description: 'S3-compatible object storage secret key (falls back to in-memory content-addressed blob store)',
            isRequiredInProduction: false,
            isConfigured: true,
            statusLabel: process.env.OBJECT_STORAGE_SECRET_KEY ? 'CONFIGURED' : 'USING_SANDBOX_FALLBACK',
            lastRotatedAt: seedTime,
            rotationVersion: 1
          }
        ],
        nonSecretConfig: {
          bucketName: process.env.OBJECT_STORAGE_BUCKET || 'madox-matip-compliance-vault',
          hashAlgorithm: 'SHA-256',
          maxUploadSizeMb: 25,
          allowedMimeTypes: ['application/pdf', 'image/png', 'image/jpeg', 'text/csv', 'application/json']
        },
        consumerModules: [
          'Module 22: Warehouse Receipts',
          'Module 24: Quality Certificates',
          'Module 26: Proof of Delivery Evidence',
          'Module 33: Compliance Document Vault'
        ],
        capabilities: [
          'SHA-256 Content Checksum Verification',
          'Versioned Document Superseding & Lineage',
          'Tamper-Evident Binary Blob Storage & Retrieval'
        ],
        healthMetrics: {
          totalRequests: 19,
          successfulRequests: 19,
          failedRequests: 0,
          consecutiveFailures: 0,
          avgLatencyMs: 11,
          lastSuccessAt: seedTime,
          lastHealthCheckAt: seedTime,
          lastHealthCheckPassed: true,
          webhooksReceived: 0,
          webhooksProcessed: 0,
          webhooksFailed: 0,
          webhooksDuplicateIgnored: 0
        },
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime
      },
      {
        integrationCode: 'MADOX_GEOSPATIAL_ENGINE',
        displayName: 'Geospatial Polygon, EUDR & Haulage Corridor Engine',
        providerName: 'Madox Haversine Corridor & Satellite Boundary Adapter',
        category: 'GEOSPATIAL_ROUTING',
        environment: process.env.GEOSPATIAL_API_KEY ? 'PRODUCTION' : 'SANDBOX',
        operationalStatus: 'ACTIVE',
        implementationState: 'IMPLEMENTED_TESTED',
        isEnabled: true,
        isDefaultForCategory: true,
        adapterClassName: 'GeospatialRoutingEngineAdapter',
        baseUrl: process.env.GEOSPATIAL_BASE_URL || 'https://geo.madox.internal',
        allowedHosts: ['geo.madox.internal', 'maps.googleapis.com', 'api.mapbox.com'],
        timeoutMs: 10000,
        retryPolicy: {
          maxRetries: 2,
          initialDelayMs: 200,
          maxDelayMs: 1500,
          backoffMultiplier: 2,
          retryOnTimeout: true,
          retryOnRateLimit: true,
          retryOnServerErrors: true,
          allowNonIdempotentRetries: false
        },
        rateLimitPerMinute: 300,
        supportsWebhooks: false,
        secretReferences: [
          {
            keyName: 'apiKey',
            envVarName: 'GEOSPATIAL_API_KEY',
            description: 'Optional external satellite tile & routing API key (internal deterministic corridor engine active by default)',
            isRequiredInProduction: false,
            isConfigured: true,
            statusLabel: process.env.GEOSPATIAL_API_KEY ? 'CONFIGURED' : 'USING_SANDBOX_FALLBACK',
            lastRotatedAt: seedTime,
            rotationVersion: 1
          }
        ],
        nonSecretConfig: {
          coordinateReferenceSystem: 'EPSG:4326 (WGS84)',
          supportedCorridors: ['KANO-LAGOS', 'KADUNA-OGUN', 'BENUE-PORT_HARCOURT', 'KANO-ABUJA'],
          polygonOverlapCheckEnabled: true
        },
        consumerModules: [
          'Module 8: Farm & Land Boundary Registration',
          'Module 25: Logistics & Haulage Route Planning',
          'Module 33: EUDR Deforestation & Land Compliance'
        ],
        capabilities: [
          'WGS84 Farm Polygon Boundary & Area Calculation',
          'Haulage Corridor Distance & Transit ETA Estimation',
          'Deforestation & Protected-Zone Overlap Screening'
        ],
        healthMetrics: {
          totalRequests: 23,
          successfulRequests: 23,
          failedRequests: 0,
          consecutiveFailures: 0,
          avgLatencyMs: 14,
          lastSuccessAt: seedTime,
          lastHealthCheckAt: seedTime,
          lastHealthCheckPassed: true,
          webhooksReceived: 0,
          webhooksProcessed: 0,
          webhooksFailed: 0,
          webhooksDuplicateIgnored: 0
        },
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime
      },
      {
        integrationCode: 'AFEX_COMMODITY_FEED',
        displayName: 'West African Commodity Exchange & Benchmark Price Feed',
        providerName: 'Commodity Market Benchmark & Weather Intelligence Adapter',
        category: 'MARKET_DATA',
        environment: process.env.MARKET_DATA_API_KEY ? 'PRODUCTION' : 'SANDBOX',
        operationalStatus: process.env.MARKET_DATA_API_KEY ? 'ACTIVE' : 'AWAITING_CREDENTIALS',
        implementationState: 'PREPARED_AWAITING_CREDENTIALS',
        isEnabled: true,
        isDefaultForCategory: true,
        adapterClassName: 'CommodityMarketBenchmarkAdapter',
        baseUrl: process.env.MARKET_DATA_BASE_URL || 'https://marketfeed.madox.internal',
        allowedHosts: ['marketfeed.madox.internal', 'api.afex.africa'],
        timeoutMs: 10000,
        retryPolicy: {
          maxRetries: 2,
          initialDelayMs: 300,
          maxDelayMs: 2000,
          backoffMultiplier: 2,
          retryOnTimeout: true,
          retryOnRateLimit: true,
          retryOnServerErrors: true,
          allowNonIdempotentRetries: false
        },
        rateLimitPerMinute: 60,
        supportsWebhooks: false,
        secretReferences: [
          {
            keyName: 'apiKey',
            envVarName: 'MARKET_DATA_API_KEY',
            description: 'External commodity exchange live ticker API key (falls back to seeded MATIP PriceFeedSnapshot benchmarks)',
            isRequiredInProduction: false,
            isConfigured: Boolean(process.env.MARKET_DATA_API_KEY),
            statusLabel: process.env.MARKET_DATA_API_KEY ? 'CONFIGURED' : 'MISSING'
          }
        ],
        nonSecretConfig: {
          trackedCommodities: ['MAIZE', 'SOYBEANS', 'SORGHUM', 'PADDY_RICE', 'SESAME', 'GINGER'],
          refreshIntervalMinutes: 60,
          fallbackSource: 'MATIP_INTERNAL_PRICE_FEED_SNAPSHOT'
        },
        consumerModules: [
          'Module 16: Marketplace Pricing & Listings',
          'Module 19: Procurement Valuation',
          'Module 34: Reporting, Analytics & Intelligence'
        ],
        capabilities: [
          'Spot & Regional Gate Benchmark Price Snapshots',
          'Graceful Fallback to Internal Verified PriceFeedSnapshot Store'
        ],
        healthMetrics: {
          totalRequests: 9,
          successfulRequests: 9,
          failedRequests: 0,
          consecutiveFailures: 0,
          avgLatencyMs: 29,
          lastSuccessAt: seedTime,
          lastHealthCheckAt: seedTime,
          lastHealthCheckPassed: true,
          webhooksReceived: 0,
          webhooksProcessed: 0,
          webhooksFailed: 0,
          webhooksDuplicateIgnored: 0
        },
        version: 1,
        updatedByUserId: 'SYSTEM',
        updatedAt: seedTime
      }
    ];

    for (const entry of entries) {
      this.integrationRegistry.set(entry.integrationCode, entry);
    }
  }

  // ============================================================
  // MODULE 40: BACKGROUND JOBS, SCHEDULED TASKS & WORKFLOW AUTOMATION
  // ============================================================

  public listWorkflowDefinitions(): WorkflowDefinition[] {
    return Array.from(this.workflowDefinitions.values()).map(d => structuredClone(d));
  }

  public listWorkflowInstances(filters?: {
    workflowId?: string;
    entityTable?: string;
    entityId?: string;
    currentState?: string;
  }): WorkflowInstance[] {
    let items = Array.from(this.workflowInstances.values());
    if (filters?.workflowId) {
      items = items.filter(i => i.workflowId === filters.workflowId);
    }
    if (filters?.entityTable) {
      items = items.filter(i => i.entityTable === filters.entityTable);
    }
    if (filters?.entityId) {
      items = items.filter(i => i.entityId === filters.entityId);
    }
    if (filters?.currentState) {
      items = items.filter(i => i.currentState === filters.currentState);
    }
    return items.map(i => structuredClone(i));
  }

  public saveBackgroundJob(job: BackgroundJobRecord): BackgroundJobRecord {
    const copy = structuredClone(job);
    this.backgroundJobs.set(copy.jobId, copy);
    if (copy.idempotencyKey) {
      this.backgroundJobByIdempotency.set(copy.idempotencyKey, copy.jobId);
    }
    return structuredClone(copy);
  }

  public getBackgroundJob(jobId: string): BackgroundJobRecord | undefined {
    const job = this.backgroundJobs.get(jobId);
    return job ? structuredClone(job) : undefined;
  }

  public getBackgroundJobByIdempotencyKey(idempotencyKey: string): BackgroundJobRecord | undefined {
    const jobId = this.backgroundJobByIdempotency.get(idempotencyKey);
    if (!jobId) return undefined;
    return this.getBackgroundJob(jobId);
  }

  public listBackgroundJobs(filters?: {
    status?: BackgroundJobStatus;
    jobType?: BackgroundJobType;
    isDeadLettered?: boolean;
    scheduledTaskCode?: ScheduledTaskCode;
    organizationId?: string;
    projectId?: string;
    limit?: number;
  }): BackgroundJobRecord[] {
    let items = Array.from(this.backgroundJobs.values());
    if (filters?.status) {
      items = items.filter(j => j.status === filters.status);
    }
    if (filters?.jobType) {
      items = items.filter(j => j.jobType === filters.jobType);
    }
    if (filters?.isDeadLettered !== undefined) {
      items = items.filter(j => j.isDeadLettered === filters.isDeadLettered);
    }
    if (filters?.scheduledTaskCode) {
      items = items.filter(j => j.scheduledTaskCode === filters.scheduledTaskCode);
    }
    if (filters?.organizationId) {
      items = items.filter(j => !j.organizationId || j.organizationId === filters.organizationId);
    }
    if (filters?.projectId) {
      items = items.filter(j => !j.projectId || j.projectId === filters.projectId);
    }
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const limit = filters?.limit && filters.limit > 0 ? filters.limit : 200;
    return items.slice(0, limit).map(j => structuredClone(j));
  }

  public saveScheduledTask(task: ScheduledTaskDefinition): ScheduledTaskDefinition {
    const copy = structuredClone(task);
    this.scheduledTasks.set(copy.taskCode, copy);
    return structuredClone(copy);
  }

  public getScheduledTask(taskCode: ScheduledTaskCode): ScheduledTaskDefinition | undefined {
    const task = this.scheduledTasks.get(taskCode);
    return task ? structuredClone(task) : undefined;
  }

  public listScheduledTasks(): ScheduledTaskDefinition[] {
    return Array.from(this.scheduledTasks.values()).map(t => structuredClone(t));
  }

  public appendScheduledTaskExecution(record: ScheduledTaskExecutionRecord): ScheduledTaskExecutionRecord {
    const copy = structuredClone(record);
    const existingIdx = this.scheduledTaskExecutions.findIndex(e => e.executionId === copy.executionId);
    if (existingIdx >= 0) {
      this.scheduledTaskExecutions[existingIdx] = copy;
    } else {
      this.scheduledTaskExecutions.unshift(copy);
    }
    if (this.scheduledTaskExecutions.length > 300) {
      this.scheduledTaskExecutions.length = 300;
    }
    return structuredClone(copy);
  }

  public listScheduledTaskExecutions(taskCode?: ScheduledTaskCode, limit = 50): ScheduledTaskExecutionRecord[] {
    const filtered = taskCode
      ? this.scheduledTaskExecutions.filter(e => e.taskCode === taskCode)
      : this.scheduledTaskExecutions;
    return filtered.slice(0, limit).map(e => structuredClone(e));
  }

  public saveWorkflowAutomationRule(rule: WorkflowAutomationRule): WorkflowAutomationRule {
    const copy = structuredClone(rule);
    this.workflowAutomationRules.set(copy.ruleCode, copy);
    return structuredClone(copy);
  }

  public getWorkflowAutomationRule(ruleCode: string): WorkflowAutomationRule | undefined {
    const r = this.workflowAutomationRules.get(ruleCode);
    return r ? structuredClone(r) : undefined;
  }

  public listWorkflowAutomationRules(): WorkflowAutomationRule[] {
    return Array.from(this.workflowAutomationRules.values()).map(r => structuredClone(r));
  }

  public purgeExpiredSessionsAndTokens(nowIso: string): {
    expiredSessionsPurged: number;
    expiredOtpsPurged: number;
    expiredResetTokensPurged: number;
  } {
    const nowMs = new Date(nowIso).getTime();
    let expiredSessionsPurged = 0;
    let expiredOtpsPurged = 0;
    let expiredResetTokensPurged = 0;

    for (const [token, session] of this.sessions.entries()) {
      if (session.revokedAt || new Date(session.expiresAt).getTime() < nowMs) {
        this.sessions.delete(token);
        expiredSessionsPurged += 1;
      }
    }
    for (const [key, otp] of this.otps.entries()) {
      if (otp.consumedAt || new Date(otp.expiresAt).getTime() < nowMs) {
        this.otps.delete(key);
        expiredOtpsPurged += 1;
      }
    }
    for (const [key, reset] of this.resetTokens.entries()) {
      if (reset.consumedAt || new Date(reset.expiresAt).getTime() < nowMs) {
        this.resetTokens.delete(key);
        expiredResetTokensPurged += 1;
      }
    }

    return {
      expiredSessionsPurged,
      expiredOtpsPurged,
      expiredResetTokensPurged
    };
  }

  private seedBackgroundJobsAndWorkflowsMaster(): void {
    const seedTime = '2026-10-08T08:00:00.000Z';
    const nextHour = new Date(Date.now() + 3600_000).toISOString();

    // 1. Seed canonical WorkflowDefinitions (reusing existing WorkflowDefinition store)
    const workflowDefs: WorkflowDefinition[] = [
      {
        workflowId: 'wf_order_fulfillment_settlement',
        workflowCode: 'WF_ORDER_FULFILLMENT_SETTLEMENT',
        workflowName: 'Order, Delivery, POD & Escrow Settlement Lifecycle',
        description:
          'Governs commodity trade orders from verified payment confirmation through warehouse dispatch, transit milestones, proof-of-delivery verification, and settlement release eligibility.',
        initialState: 'AWAITING_PAYMENT_VERIFICATION',
        states: [
          'AWAITING_PAYMENT_VERIFICATION',
          'PAYMENT_VERIFIED_FULFILLMENT_READY',
          'DISPATCHED_IN_TRANSIT',
          'DELIVERED_AWAITING_POD_VERIFICATION',
          'POD_VERIFIED_SETTLEMENT_STAGED',
          'SETTLEMENT_RELEASED'
        ],
        transitions: [
          { from: 'AWAITING_PAYMENT_VERIFICATION', to: 'PAYMENT_VERIFIED_FULFILLMENT_READY' },
          { from: 'PAYMENT_VERIFIED_FULFILLMENT_READY', to: 'DISPATCHED_IN_TRANSIT', requiredRole: 'WAREHOUSEMAN' },
          { from: 'DISPATCHED_IN_TRANSIT', to: 'DELIVERED_AWAITING_POD_VERIFICATION', requiredRole: 'TRANSPORTER' },
          { from: 'DELIVERED_AWAITING_POD_VERIFICATION', to: 'POD_VERIFIED_SETTLEMENT_STAGED', requiredRole: 'BUYER' },
          { from: 'POD_VERIFIED_SETTLEMENT_STAGED', to: 'SETTLEMENT_RELEASED', requiredRole: 'FINANCIER' }
        ],
        createdAt: seedTime
      },
      {
        workflowId: 'wf_compliance_approval_lifecycle',
        workflowCode: 'WF_COMPLIANCE_APPROVAL_LIFECYCLE',
        workflowName: 'Multi-Step Regulatory & Operational Approval Workflow',
        description:
          'Governs multi-step verification, overdue approval escalation, and mandatory human signoff for compliance and operational adjustments.',
        initialState: 'SUBMITTED',
        states: ['SUBMITTED', 'UNDER_REVIEW', 'ESCALATED_OVERDUE', 'APPROVED', 'REJECTED'],
        transitions: [
          { from: 'SUBMITTED', to: 'UNDER_REVIEW', requiredRole: 'FIELD_OFFICER' },
          { from: 'SUBMITTED', to: 'ESCALATED_OVERDUE' },
          { from: 'UNDER_REVIEW', to: 'ESCALATED_OVERDUE' },
          { from: 'UNDER_REVIEW', to: 'APPROVED', requiredRole: 'MADOX_ADMIN' },
          { from: 'ESCALATED_OVERDUE', to: 'APPROVED', requiredRole: 'MADOX_ADMIN' },
          { from: 'UNDER_REVIEW', to: 'REJECTED', requiredRole: 'MADOX_ADMIN' },
          { from: 'ESCALATED_OVERDUE', to: 'REJECTED', requiredRole: 'MADOX_ADMIN' }
        ],
        createdAt: seedTime
      },
      {
        workflowId: 'wf_financing_application_review',
        workflowCode: 'WF_FINANCING_APPLICATION_REVIEW',
        workflowName: 'Agricultural Financing & Grant Underwriting Workflow',
        description:
          'Enforces two-tier agronomic FRI review and credit committee authorization before disbursement.',
        initialState: 'SUBMITTED',
        states: [
          'SUBMITTED',
          'AGRONOMIC_UNDERWRITING_REVIEW',
          'CREDIT_COMMITTEE_REVIEW',
          'APPROVED_FOR_DISBURSEMENT',
          'DECLINED'
        ],
        transitions: [
          { from: 'SUBMITTED', to: 'AGRONOMIC_UNDERWRITING_REVIEW', requiredRole: 'PROGRAMME_MANAGER' },
          { from: 'AGRONOMIC_UNDERWRITING_REVIEW', to: 'CREDIT_COMMITTEE_REVIEW', requiredRole: 'PROGRAMME_MANAGER' },
          { from: 'CREDIT_COMMITTEE_REVIEW', to: 'APPROVED_FOR_DISBURSEMENT', requiredRole: 'FINANCIER' },
          { from: 'CREDIT_COMMITTEE_REVIEW', to: 'DECLINED', requiredRole: 'FINANCIER' }
        ],
        createdAt: seedTime
      }
    ];

    for (const def of workflowDefs) {
      this.saveWorkflowDefinition(def);
    }

    // 2. Seed baseline WorkflowInstances linked to existing orders & approvals
    this.saveWorkflowInstance({
      instanceId: 'wfi_ord_baseline_01',
      workflowId: 'WF_ORDER_FULFILLMENT_SETTLEMENT',
      entityTable: 'Order',
      entityId: 'ord_baseline_01',
      currentState: 'SETTLEMENT_RELEASED',
      history: [
        {
          from: 'AWAITING_PAYMENT_VERIFICATION',
          to: 'PAYMENT_VERIFIED_FULFILLMENT_READY',
          actorPartyId: 'SYSTEM',
          timestamp: '2026-10-02T10:00:00Z'
        },
        {
          from: 'PAYMENT_VERIFIED_FULFILLMENT_READY',
          to: 'DISPATCHED_IN_TRANSIT',
          actorPartyId: 'pty_wh_001',
          timestamp: '2026-10-03T09:00:00Z'
        },
        {
          from: 'DISPATCHED_IN_TRANSIT',
          to: 'POD_VERIFIED_SETTLEMENT_STAGED',
          actorPartyId: 'pty_buyer_01',
          timestamp: '2026-10-04T14:00:00Z'
        },
        {
          from: 'POD_VERIFIED_SETTLEMENT_STAGED',
          to: 'SETTLEMENT_RELEASED',
          actorPartyId: 'pty_financier_01',
          timestamp: '2026-10-04T16:30:00Z'
        }
      ],
      updatedAt: '2026-10-04T16:30:00Z'
    });

    this.saveWorkflowInstance({
      instanceId: 'wfi_appr_seed_001',
      workflowId: 'WF_COMPLIANCE_APPROVAL_LIFECYCLE',
      entityTable: 'ApprovalRequest',
      entityId: 'appr_seed_001',
      currentState: 'UNDER_REVIEW',
      history: [
        {
          from: 'SUBMITTED',
          to: 'UNDER_REVIEW',
          actorPartyId: 'pty_officer_01',
          timestamp: '2026-10-05T09:00:00Z'
        }
      ],
      updatedAt: '2026-10-05T09:00:00Z'
    });

    // 3. Seed WorkflowAutomationRules
    const automationRules: WorkflowAutomationRule[] = [
      {
        ruleId: 'war_001',
        ruleCode: 'AUTO_RULE_ORDER_PAYMENT_VERIFIED',
        ruleName: 'Order Confirmation & Warehouse Pick Readiness on Verified Payment',
        workflowCode: 'WF_ORDER_FULFILLMENT_SETTLEMENT',
        triggerEvent: 'ORDER_PAYMENT_VERIFIED',
        requiredCurrentState: 'AWAITING_PAYMENT_VERIFICATION',
        targetNextState: 'PAYMENT_VERIFIED_FULFILLMENT_READY',
        automatedSideEffects: ['DISPATCH_NOTIFICATION'],
        requiresHumanApprovalForFinancialOrCompliance: true,
        isActive: true,
        description:
          'Automatically advances order workflow to PAYMENT_VERIFIED_FULFILLMENT_READY and queues buyer/warehouse notifications strictly after cryptographic payment verification.'
      },
      {
        ruleId: 'war_002',
        ruleCode: 'AUTO_RULE_DELIVERY_STAGE_REMINDER',
        ruleName: 'Shipment & Delivery Milestone Notification Automation',
        workflowCode: 'WF_ORDER_FULFILLMENT_SETTLEMENT',
        triggerEvent: 'DELIVERY_STAGE_UPDATED',
        automatedSideEffects: ['DISPATCH_NOTIFICATION'],
        requiresHumanApprovalForFinancialOrCompliance: true,
        isActive: true,
        description:
          'Queues delivery status notifications and POD capture reminders when shipment transitions across transit checkpoints.'
      },
      {
        ruleId: 'war_003',
        ruleCode: 'AUTO_RULE_OVERDUE_APPROVAL_ESCALATION',
        ruleName: 'Overdue Approval Escalation & Backup Approver Alert',
        workflowCode: 'WF_COMPLIANCE_APPROVAL_LIFECYCLE',
        triggerEvent: 'APPROVAL_REQUEST_OVERDUE',
        requiredCurrentState: 'UNDER_REVIEW',
        targetNextState: 'ESCALATED_OVERDUE',
        automatedSideEffects: ['ESCALATE_APPROVAL', 'DISPATCH_NOTIFICATION'],
        requiresHumanApprovalForFinancialOrCompliance: true,
        isActive: true,
        description:
          'Escalates approval requests pending longer than workflow.auto_escalate_overdue_approvals_hours without auto-approving the underlying decision.'
      },
      {
        ruleId: 'war_004',
        ruleCode: 'AUTO_RULE_POD_SETTLEMENT_STAGING',
        ruleName: 'Post-POD Settlement Staging & Treasury Review Alert',
        workflowCode: 'WF_ORDER_FULFILLMENT_SETTLEMENT',
        triggerEvent: 'POD_VERIFIED_SETTLEMENT_READY',
        requiredCurrentState: 'DELIVERED_AWAITING_POD_VERIFICATION',
        targetNextState: 'POD_VERIFIED_SETTLEMENT_STAGED',
        automatedSideEffects: ['PREPARE_SETTLEMENT_STAGING', 'DISPATCH_NOTIFICATION'],
        requiresHumanApprovalForFinancialOrCompliance: true,
        isActive: true,
        description:
          'Stages settlement obligation for Financier signoff once both payment verification and buyer POD confirmation are complete. Never auto-releases funds without treasury authorization.'
      },
      {
        ruleId: 'war_005',
        ruleCode: 'AUTO_RULE_QUALIFYING_EVENT_REPORT',
        ruleName: 'Automated Audit & Reconciliation Report Generation on Settlement Batch',
        workflowCode: 'WF_ORDER_FULFILLMENT_SETTLEMENT',
        triggerEvent: 'QUALIFYING_TRANSACTION_REPORT_READY',
        automatedSideEffects: ['ENQUEUE_REPORT_JOB'],
        requiresHumanApprovalForFinancialOrCompliance: true,
        isActive: true,
        description:
          'Enqueues background report generation when a settlement cycle completes.'
      }
    ];

    for (const rule of automationRules) {
      this.saveWorkflowAutomationRule(rule);
    }

    // 4. Seed ScheduledTaskDefinitions integrated with Module 38 settings
    const schedules: ScheduledTaskDefinition[] = [
      {
        taskCode: 'SCHED_COMPLIANCE_EXPIRY_REMINDERS',
        taskName: 'Compliance & KYC Certificate Expiry Reminder Sweep',
        description:
          'Scans DocumentRecord and ComplianceAssessment repositories for certificates expiring within notifications.expiry_reminder_lead_days and enqueues deduplicated reminder notifications.',
        cronExpression: '0 7 * * *',
        intervalMinutes: 1440,
        timezone: 'Africa/Lagos',
        isEnabled: true,
        overlapPolicy: 'SKIP_IF_RUNNING',
        catchUpPolicy: 'RUN_ONCE_ON_RECOVERY',
        isRunning: false,
        configRuleKey: 'notifications.expiry_reminder_lead_days',
        lastRunAt: seedTime,
        lastRunStatus: 'SUCCEEDED',
        lastRunDurationMs: 42,
        lastRunSummary: 'Scanned 4 compliance documents; 1 expired/expiring GIT policy reminder queued.',
        nextRunAt: nextHour,
        totalRuns: 5,
        failedRuns: 0,
        updatedAt: seedTime
      },
      {
        taskCode: 'SCHED_OVERDUE_APPROVAL_ESCALATION',
        taskName: 'Overdue Multi-Step Approval Escalation Sweep',
        description:
          'Identifies SUBMITTED or UNDER_REVIEW approval requests exceeding workflow.auto_escalate_overdue_approvals_hours and escalates them to backup approvers.',
        cronExpression: '0 */2 * * *',
        intervalMinutes: 120,
        timezone: 'Africa/Lagos',
        isEnabled: true,
        overlapPolicy: 'SKIP_IF_RUNNING',
        catchUpPolicy: 'RUN_ONCE_ON_RECOVERY',
        isRunning: false,
        configRuleKey: 'workflow.auto_escalate_overdue_approvals_hours',
        lastRunAt: seedTime,
        lastRunStatus: 'SUCCEEDED',
        lastRunDurationMs: 35,
        lastRunSummary: 'Evaluated 2 open approval requests against 24h SLA window.',
        nextRunAt: nextHour,
        totalRuns: 12,
        failedRuns: 0,
        updatedAt: seedTime
      },
      {
        taskCode: 'SCHED_SCHEDULED_REPORT_DISPATCH',
        taskName: 'Scheduled Operational & Financial Report Generation',
        description:
          'Executes due ScheduledReportConfig definitions via ReportingAnalyticsService when feature flag FF_SCHEDULED_REPORT_AUTO_DISPATCH is enabled.',
        cronExpression: '30 6 * * *',
        intervalMinutes: 1440,
        timezone: 'Africa/Lagos',
        isEnabled: true,
        overlapPolicy: 'SKIP_IF_RUNNING',
        catchUpPolicy: 'RUN_ONCE_ON_RECOVERY',
        isRunning: false,
        featureFlagKey: 'FF_SCHEDULED_REPORT_AUTO_DISPATCH',
        lastRunAt: seedTime,
        lastRunStatus: 'SUCCEEDED',
        lastRunDurationMs: 68,
        lastRunSummary: 'Executed 3 scheduled report configurations (Executive, Agricultural, Reconciliation).',
        nextRunAt: nextHour,
        totalRuns: 7,
        failedRuns: 0,
        updatedAt: seedTime
      },
      {
        taskCode: 'SCHED_NOTIFICATION_RETRY_SWEEP',
        taskName: 'Transient Outbound Notification Retry Sweep',
        description:
          'Retries eligible failed or timed-out outbound email/SMS notification deliveries up to notifications.max_delivery_retry_attempts.',
        cronExpression: '*/15 * * * *',
        intervalMinutes: 15,
        timezone: 'Africa/Lagos',
        isEnabled: true,
        overlapPolicy: 'SKIP_IF_RUNNING',
        catchUpPolicy: 'SKIP_MISSED_WINDOWS',
        isRunning: false,
        configRuleKey: 'notifications.max_delivery_retry_attempts',
        lastRunAt: seedTime,
        lastRunStatus: 'SUCCEEDED',
        lastRunDurationMs: 19,
        lastRunSummary: '0 transient failed deliveries pending retry.',
        nextRunAt: nextHour,
        totalRuns: 24,
        failedRuns: 0,
        updatedAt: seedTime
      },
      {
        taskCode: 'SCHED_SUPPORT_SLA_ESCALATION',
        taskName: 'Customer Care SLA Breach Detection & Escalation',
        description:
          'Monitors open Customer Care tickets for SLA response/resolution breaches and triggers escalation notifications.',
        cronExpression: '*/30 * * * *',
        intervalMinutes: 30,
        timezone: 'Africa/Lagos',
        isEnabled: true,
        overlapPolicy: 'SKIP_IF_RUNNING',
        catchUpPolicy: 'RUN_ONCE_ON_RECOVERY',
        isRunning: false,
        lastRunAt: seedTime,
        lastRunStatus: 'SUCCEEDED',
        lastRunDurationMs: 27,
        lastRunSummary: 'Evaluated open support tickets; SLA timers healthy.',
        nextRunAt: nextHour,
        totalRuns: 18,
        failedRuns: 0,
        updatedAt: seedTime
      },
      {
        taskCode: 'SCHED_WAREHOUSE_CAPACITY_INTELLIGENCE',
        taskName: 'Derived Epistemic Intelligence & Warehouse Capacity Refresh',
        description:
          'Refreshes derived platform intelligence insights (ACE L1/L2) and warehouse bin utilization alerts.',
        cronExpression: '0 */6 * * *',
        intervalMinutes: 360,
        timezone: 'Africa/Lagos',
        isEnabled: true,
        overlapPolicy: 'SKIP_IF_RUNNING',
        catchUpPolicy: 'SKIP_MISSED_WINDOWS',
        isRunning: false,
        lastRunAt: seedTime,
        lastRunStatus: 'SUCCEEDED',
        lastRunDurationMs: 54,
        lastRunSummary: 'Refreshed epistemic L1/L2 agricultural and inventory intelligence metrics.',
        nextRunAt: nextHour,
        totalRuns: 9,
        failedRuns: 0,
        updatedAt: seedTime
      },
      {
        taskCode: 'SCHED_OPERATIONAL_CLEANUP_MAINTENANCE',
        taskName: 'Abandoned Job Lease Recovery & Expired Token Maintenance',
        description:
          'Recovers stale PROCESSING jobs whose worker lease has expired and purges expired/revoked OTP and session tokens without touching audit or business records.',
        cronExpression: '*/10 * * * *',
        intervalMinutes: 10,
        timezone: 'UTC',
        isEnabled: true,
        overlapPolicy: 'SKIP_IF_RUNNING',
        catchUpPolicy: 'SKIP_MISSED_WINDOWS',
        isRunning: false,
        lastRunAt: seedTime,
        lastRunStatus: 'SUCCEEDED',
        lastRunDurationMs: 15,
        lastRunSummary: '0 stale job leases recovered; expired ephemeral tokens cleaned.',
        nextRunAt: nextHour,
        totalRuns: 30,
        failedRuns: 0,
        updatedAt: seedTime
      },
      {
        taskCode: 'SCHED_AUTOMATED_PLATFORM_BACKUP',
        taskName: 'Automated Encrypted Platform Backup & Checksum Verification',
        description:
          'Executes daily AES-256-GCM encrypted authoritative snapshot backup, verifies SHA-256 section/blob manifests, and enforces safe retention policies.',
        cronExpression: '0 1 * * *',
        intervalMinutes: 1440,
        timezone: 'UTC',
        isEnabled: true,
        overlapPolicy: 'SKIP_IF_RUNNING',
        catchUpPolicy: 'RUN_ONCE_ON_RECOVERY',
        isRunning: false,
        lastRunAt: seedTime,
        lastRunStatus: 'SUCCEEDED',
        lastRunDurationMs: 42,
        lastRunSummary: 'Completed daily FULL_PLATFORM encrypted backup and verified SHA-256 integrity.',
        nextRunAt: nextHour,
        totalRuns: 14,
        failedRuns: 0,
        updatedAt: seedTime
      }
    ];

    for (const sched of schedules) {
      this.saveScheduledTask(sched);
    }

    // 5. Seed baseline BackgroundJobRecords demonstrating COMPLETED, QUEUED, and Dead-Lettered FAILED states
    const baselineJobs: BackgroundJobRecord[] = [
      {
        jobId: 'job_seed_001',
        jobType: 'REPORT_EXPORT_GENERATION',
        jobName: 'Scheduled Report Export: Daily Platform Operational Summary (sched_seed_001)',
        status: 'COMPLETED',
        priority: 'NORMAL',
        idempotencyKey: 'idem_job_seed_001',
        correlationId: 'corr_job_seed_001',
        payload: {
          scheduledReportId: 'sched_seed_001',
          reportType: 'EXECUTIVE_OVERVIEW',
          format: 'CSV'
        },
        resultSummary: {
          executionId: 'rep_exec_seed_001',
          rowCount: 14,
          status: 'COMPLETED'
        },
        attemptCount: 1,
        maxAttempts: 3,
        backoffBaseMs: 500,
        isDeadLettered: false,
        isNonIdempotentFinancial: false,
        attemptHistory: [
          {
            attemptNumber: 1,
            startedAt: '2026-10-08T06:30:00.000Z',
            finishedAt: '2026-10-08T06:30:00.048Z',
            workerId: 'worker-matip-primary-01',
            outcome: 'SUCCEEDED',
            durationMs: 48
          }
        ],
        scheduledTaskCode: 'SCHED_SCHEDULED_REPORT_DISPATCH',
        createdAt: '2026-10-08T06:30:00.000Z',
        queuedAt: '2026-10-08T06:30:00.000Z',
        startedAt: '2026-10-08T06:30:00.000Z',
        completedAt: '2026-10-08T06:30:00.048Z',
        updatedAt: '2026-10-08T06:30:00.048Z'
      },
      {
        jobId: 'job_seed_002',
        jobType: 'SCHEDULED_REMINDER_DISPATCH',
        jobName: 'Compliance Expiry Reminder: Swift Haulage GIT Commercial Fleet Policy',
        status: 'COMPLETED',
        priority: 'HIGH',
        idempotencyKey: 'idem_job_seed_002',
        correlationId: 'corr_job_seed_002',
        payload: {
          documentId: 'doc_seed_git_01',
          recipientPartyId: 'pty_transporter_01',
          templateCode: 'TPL_COMPLIANCE_EXPIRY_REMINDER'
        },
        resultSummary: {
          dispatchedChannels: ['IN_APP', 'EMAIL'],
          notificationDelivered: true
        },
        attemptCount: 1,
        maxAttempts: 3,
        backoffBaseMs: 500,
        isDeadLettered: false,
        isNonIdempotentFinancial: false,
        attemptHistory: [
          {
            attemptNumber: 1,
            startedAt: '2026-10-08T07:00:00.000Z',
            finishedAt: '2026-10-08T07:00:00.031Z',
            workerId: 'worker-matip-primary-01',
            outcome: 'SUCCEEDED',
            durationMs: 31
          }
        ],
        scheduledTaskCode: 'SCHED_COMPLIANCE_EXPIRY_REMINDERS',
        createdAt: '2026-10-08T07:00:00.000Z',
        queuedAt: '2026-10-08T07:00:00.000Z',
        startedAt: '2026-10-08T07:00:00.000Z',
        completedAt: '2026-10-08T07:00:00.031Z',
        updatedAt: '2026-10-08T07:00:00.031Z'
      }
    ];

    for (const job of baselineJobs) {
      this.saveBackgroundJob(job);
    }
  }

  // ============================================================
  // MODULE 41: DATA BACKUP, DISASTER RECOVERY & BUSINESS CONTINUITY
  // ============================================================

  public saveBackupRecord(record: BackupRecord): BackupRecord {
    const copy = structuredClone(record);
    this.backupRecords.set(copy.backupId, copy);
    return structuredClone(copy);
  }

  public getBackupRecord(backupId: string): BackupRecord | undefined {
    const r = this.backupRecords.get(backupId);
    return r ? structuredClone(r) : undefined;
  }

  public listBackupRecords(): BackupRecord[] {
    return Array.from(this.backupRecords.values())
      .map(r => structuredClone(r))
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  public deleteBackupRecordAndArchive(backupId: string): boolean {
    this.backupArchives.delete(backupId);
    return this.backupRecords.delete(backupId);
  }

  public saveBackupArchive(backupId: string, encryptedBuffer: Buffer): void {
    this.backupArchives.set(backupId, Buffer.from(encryptedBuffer));
  }

  public getBackupArchive(backupId: string): Buffer | undefined {
    const buf = this.backupArchives.get(backupId);
    return buf ? Buffer.from(buf) : undefined;
  }

  public hasBackupArchive(backupId: string): boolean {
    return this.backupArchives.has(backupId);
  }

  public saveBackupRetentionPolicy(policy: BackupRetentionPolicyConfig): BackupRetentionPolicyConfig {
    const copy = structuredClone(policy);
    this.backupRetentionPolicies.set(copy.scope, copy);
    return structuredClone(copy);
  }

  public getBackupRetentionPolicy(scope: BackupScopeType): BackupRetentionPolicyConfig | undefined {
    const p = this.backupRetentionPolicies.get(scope);
    return p ? structuredClone(p) : undefined;
  }

  public listBackupRetentionPolicies(): BackupRetentionPolicyConfig[] {
    return Array.from(this.backupRetentionPolicies.values()).map(p => structuredClone(p));
  }

  public saveRestoreTestExecution(record: RestoreTestExecutionRecord): RestoreTestExecutionRecord {
    const copy = structuredClone(record);
    this.restoreTestExecutions.unshift(copy);
    if (this.restoreTestExecutions.length > 200) {
      this.restoreTestExecutions.length = 200;
    }
    return structuredClone(copy);
  }

  public listRestoreTestExecutions(limit = 50): RestoreTestExecutionRecord[] {
    return this.restoreTestExecutions.slice(0, limit).map(r => structuredClone(r));
  }

  public saveProductionRecoveryExecution(record: ProductionRecoveryExecutionRecord): ProductionRecoveryExecutionRecord {
    const copy = structuredClone(record);
    this.productionRecoveryExecutions.unshift(copy);
    if (this.productionRecoveryExecutions.length > 100) {
      this.productionRecoveryExecutions.length = 100;
    }
    return structuredClone(copy);
  }

  public listProductionRecoveryExecutions(limit = 50): ProductionRecoveryExecutionRecord[] {
    return this.productionRecoveryExecutions.slice(0, limit).map(r => structuredClone(r));
  }

  public saveDisasterRecoveryRunbook(runbook: DisasterRecoveryRunbook): DisasterRecoveryRunbook {
    const copy = structuredClone(runbook);
    this.disasterRecoveryRunbooks.set(copy.scenarioCode, copy);
    return structuredClone(copy);
  }

  public getDisasterRecoveryRunbook(code: DisasterScenarioCode): DisasterRecoveryRunbook | undefined {
    const r = this.disasterRecoveryRunbooks.get(code);
    return r ? structuredClone(r) : undefined;
  }

  public listDisasterRecoveryRunbooks(): DisasterRecoveryRunbook[] {
    return Array.from(this.disasterRecoveryRunbooks.values()).map(r => structuredClone(r));
  }

  public saveRecoveryObjectiveProfile(profile: RecoveryObjectiveProfile): RecoveryObjectiveProfile {
    const copy = structuredClone(profile);
    this.recoveryObjectiveProfiles.set(copy.tierCode, copy);
    return structuredClone(copy);
  }

  public listRecoveryObjectiveProfiles(): RecoveryObjectiveProfile[] {
    return Array.from(this.recoveryObjectiveProfiles.values()).map(p => structuredClone(p));
  }

  /**
   * Exports authoritative business records grouped by domain section while excluding
   * ephemeral caches (sessions, OTPs, reset tokens, search history, derived insights)
   * and redacting any raw secret fields from provider/integration configurations.
   */
  public exportAuthoritativeSnapshot(scope: BackupScopeType = 'FULL_PLATFORM'): {
    schemaVersion: string;
    exportedAt: string;
    scope: BackupScopeType;
    excludedDerivedStores: string[];
    sections: Record<BackupDomainSection, Record<string, any>>;
    sectionManifests: BackupSectionManifest[];
    documentBlobsEncoded: Record<string, { base64: string; byteSize: number; sha256: string }>;
    documentBlobManifest: BackupDocumentBlobManifestEntry[];
    financialAnchor: BackupFinancialAnchorSummary;
  } {
    const mapToEntries = <K, V>(m: Map<K, V>): Array<[K, V]> =>
      Array.from(m.entries()).map(([k, v]) => [k, structuredClone(v)]);

    // Sanitize providerConfigs and integrationRegistry so raw secrets are never exported
    const safeProviderConfigs = Array.from(this.providerConfigs.entries()).map(([k, v]) => {
      const cloned = structuredClone(v) as any;
      delete cloned.secretKey;
      delete cloned.apiKey;
      delete cloned.webhookSecret;
      delete cloned.privateKey;
      return [k, cloned] as [string, ProviderConfig];
    });

    const safeIntegrationRegistry = Array.from(this.integrationRegistry.entries()).map(([k, v]) => {
      const cloned = structuredClone(v) as any;
      if (cloned.nonSecretConfig && typeof cloned.nonSecretConfig === 'object') {
        const sanitized = sanitizeForAudit(cloned.nonSecretConfig, 'IntegrationConfig').sanitized;
        cloned.nonSecretConfig = sanitized;
      }
      return [k, cloned] as [string, IntegrationRegistryEntry];
    });

    const allSections: Record<BackupDomainSection, Record<string, any>> = {
      IDENTITY_ACCESS: {
        parties: mapToEntries(this.parties),
        persons: mapToEntries(this.persons),
        organizations: mapToEntries(this.organizations),
        orgMembers: mapToEntries(this.orgMembers),
        projects: mapToEntries(this.projects),
        geographicScopes: mapToEntries(this.geographicScopes),
        projectParticipants: mapToEntries(this.projectParticipants),
        projectMembers: mapToEntries(this.projectMembers),
        participants: mapToEntries(this.participants),
        users: mapToEntries(this.users),
        invitations: mapToEntries(this.invitations)
      },
      AGRICULTURE_PRODUCTION: {
        farms: mapToEntries(this.farms),
        fields: mapToEntries(this.fields),
        cropCycles: mapToEntries(this.cropCycles),
        agronomicActivities: mapToEntries(this.agronomicActivities),
        harvestEvents: mapToEntries(this.harvestEvents),
        fieldOfficers: mapToEntries(this.fieldOfficers),
        fieldAssignments: mapToEntries(this.fieldAssignments),
        fieldTasks: mapToEntries(this.fieldTasks),
        fieldVisits: mapToEntries(this.fieldVisits),
        fieldSubmissions: mapToEntries(this.fieldSubmissions),
        fieldAssessments: mapToEntries(this.fieldAssessments),
        fieldObservations: mapToEntries(this.fieldObservations),
        fieldMeasurements: mapToEntries(this.fieldMeasurements),
        commodityMaster: mapToEntries(this.commodityMaster),
        commodityVarieties: mapToEntries(this.commodityVarieties),
        inspectionRecords: mapToEntries(this.inspectionRecords),
        commodityLots: mapToEntries(this.commodityLots),
        lotLineage: structuredClone(this.lotLineage)
      },
      QUALITY_WAREHOUSE_INVENTORY: {
        qualityStandards: mapToEntries(this.qualityStandards),
        qualityInspections: mapToEntries(this.qualityInspections),
        inspectionSamples: mapToEntries(this.inspectionSamples),
        qualityMeasurements: mapToEntries(this.qualityMeasurements),
        qualityOverrides: mapToEntries(this.qualityOverrides),
        warehouses: mapToEntries(this.warehouses),
        storageBins: mapToEntries(this.storageBins),
        inventoryLedger: structuredClone(this.inventoryLedger),
        warehouseReceipts: mapToEntries(this.warehouseReceipts),
        warehouseReceivings: mapToEntries(this.warehouseReceivings),
        inventoryReservations: mapToEntries(this.inventoryReservations),
        inventoryHolds: mapToEntries(this.inventoryHolds),
        stockTransfers: mapToEntries(this.stockTransfers),
        warehouseDispatches: mapToEntries(this.warehouseDispatches),
        stockAdjustments: mapToEntries(this.stockAdjustments),
        cycleCounts: mapToEntries(this.cycleCounts),
        notifications: structuredClone(this.notifications)
      },
      MARKETPLACE_ORDERS_LOGISTICS: {
        marketplaceListings: mapToEntries(this.marketplaceListings),
        tradeContracts: mapToEntries(this.tradeContracts),
        priceFeedSnapshots: structuredClone(this.priceFeedSnapshots),
        procurementTickets: mapToEntries(this.procurementTickets),
        transporters: mapToEntries(this.transporters),
        vehicles: mapToEntries(this.vehicles),
        drivers: mapToEntries(this.drivers),
        waybills: mapToEntries(this.waybills),
        proofsOfDelivery: mapToEntries(this.proofsOfDelivery),
        logisticsRequests: mapToEntries(this.logisticsRequests),
        shipments: mapToEntries(this.shipments),
        shipmentItems: mapToEntries(this.shipmentItems),
        trackingEvents: mapToEntries(this.trackingEvents),
        deliveryExceptions: mapToEntries(this.deliveryExceptions),
        logisticsRoutes: mapToEntries(this.logisticsRoutes),
        orders: mapToEntries(this.orders),
        orderItems: mapToEntries(this.orderItems),
        orderFulfillments: mapToEntries(this.orderFulfillments),
        orderTimeline: mapToEntries(this.orderTimeline)
      },
      FINANCIAL_PAYMENTS_SETTLEMENTS: {
        paymentIntents: mapToEntries(this.paymentIntents),
        paymentTransactions: mapToEntries(this.paymentTransactions),
        paymentRefunds: mapToEntries(this.paymentRefunds),
        inboundWebhooks: mapToEntries(this.inboundWebhooks),
        paymentReconciliations: mapToEntries(this.paymentReconciliations),
        providerConfigs: safeProviderConfigs,
        wallets: mapToEntries(this.wallets),
        walletLedger: structuredClone(this.walletLedger),
        financialTransactions: mapToEntries(this.financialTransactions),
        feeRules: mapToEntries(this.feeRules),
        commissionRules: mapToEntries(this.commissionRules),
        settlementObligations: mapToEntries(this.settlementObligations),
        financialLedgerEntries: structuredClone(this.financialLedgerEntries),
        financialDiscrepancies: mapToEntries(this.financialDiscrepancies),
        financialAdjustments: mapToEntries(this.financialAdjustments),
        fundingProviders: mapToEntries(this.fundingProviders),
        financingOpportunities: mapToEntries(this.financingOpportunities),
        financingApplications: mapToEntries(this.financingApplications),
        fundingDecisions: mapToEntries(this.fundingDecisions),
        financingDisbursements: mapToEntries(this.financingDisbursements)
      },
      DOCUMENTS_COMPLIANCE_SUPPORT: {
        documentRecords: mapToEntries(this.documentRecords),
        documentAttachments: mapToEntries(this.documentAttachments),
        complianceRequirements: mapToEntries(this.complianceRequirements),
        complianceAssessments: mapToEntries(this.complianceAssessments),
        approvalRequests: mapToEntries(this.approvalRequests),
        approvalRules: mapToEntries(this.approvalRules),
        supportTickets: mapToEntries(this.supportTickets),
        ticketMessages: mapToEntries(this.ticketMessages)
      },
      CONFIGURATION_INTEGRATIONS_WORKFLOWS: {
        configDefinitions: mapToEntries(this.configDefinitions),
        configScopedValues: mapToEntries(this.configScopedValues),
        configVersionHistory: structuredClone(this.configVersionHistory),
        featureFlags: mapToEntries(this.featureFlags),
        integrationRegistry: safeIntegrationRegistry,
        integrationChangeHistory: structuredClone(this.integrationChangeHistory),
        workflowDefinitions: mapToEntries(this.workflowDefinitions),
        workflowInstances: mapToEntries(this.workflowInstances),
        workflowAutomationRules: mapToEntries(this.workflowAutomationRules),
        scheduledReports: mapToEntries(this.scheduledReports),
        communicationTemplates: mapToEntries(this.communicationTemplates),
        userCommunicationPreferences: mapToEntries(this.userCommunicationPreferences),
        platformAnnouncements: mapToEntries(this.platformAnnouncements),
        scheduledTasks: mapToEntries(this.scheduledTasks)
      },
      AUDIT_SECURITY_METADATA: {
        auditJournal: structuredClone(this.auditJournal),
        securityAlerts: mapToEntries(this.securityAlerts),
        securityRules: mapToEntries(this.securityRules),
        auditRetentionPolicies: mapToEntries(this.auditRetentionPolicies)
      }
    };

    const allowedSectionsByScope: Record<BackupScopeType, BackupDomainSection[]> = {
      FULL_PLATFORM: [
        'IDENTITY_ACCESS',
        'AGRICULTURE_PRODUCTION',
        'QUALITY_WAREHOUSE_INVENTORY',
        'MARKETPLACE_ORDERS_LOGISTICS',
        'FINANCIAL_PAYMENTS_SETTLEMENTS',
        'DOCUMENTS_COMPLIANCE_SUPPORT',
        'CONFIGURATION_INTEGRATIONS_WORKFLOWS',
        'AUDIT_SECURITY_METADATA'
      ],
      DATABASE_AUTHORITATIVE: [
        'IDENTITY_ACCESS',
        'AGRICULTURE_PRODUCTION',
        'QUALITY_WAREHOUSE_INVENTORY',
        'MARKETPLACE_ORDERS_LOGISTICS',
        'FINANCIAL_PAYMENTS_SETTLEMENTS',
        'DOCUMENTS_COMPLIANCE_SUPPORT',
        'CONFIGURATION_INTEGRATIONS_WORKFLOWS',
        'AUDIT_SECURITY_METADATA'
      ],
      FINANCIAL_LEDGER_SNAPSHOT: [
        'IDENTITY_ACCESS',
        'MARKETPLACE_ORDERS_LOGISTICS',
        'FINANCIAL_PAYMENTS_SETTLEMENTS',
        'AUDIT_SECURITY_METADATA'
      ],
      DOCUMENTS_AND_COMPLIANCE: [
        'IDENTITY_ACCESS',
        'DOCUMENTS_COMPLIANCE_SUPPORT',
        'AUDIT_SECURITY_METADATA'
      ],
      CONFIGURATION_AND_RULES: [
        'CONFIGURATION_INTEGRATIONS_WORKFLOWS',
        'AUDIT_SECURITY_METADATA'
      ]
    };

    const selectedSections = {} as Record<BackupDomainSection, Record<string, any>>;
    const sectionManifests: BackupSectionManifest[] = [];

    for (const sec of allowedSectionsByScope[scope]) {
      const secData = allSections[sec];
      selectedSections[sec] = secData;
      const storeNames = Object.keys(secData);
      let recordCount = 0;
      for (const sName of storeNames) {
        const arr = secData[sName];
        if (Array.isArray(arr)) {
          recordCount += arr.length;
        }
      }
      const jsonStr = JSON.stringify(secData);
      const byteSize = Buffer.byteLength(jsonStr, 'utf8');
      const sha256Checksum = crypto.createHash('sha256').update(jsonStr).digest('hex');

      sectionManifests.push({
        section: sec,
        storesIncluded: storeNames,
        tableCount: storeNames.length,
        recordCount,
        byteSize,
        sha256Checksum
      });
    }

    const includeBlobs =
      scope === 'FULL_PLATFORM' || scope === 'DOCUMENTS_AND_COMPLIANCE';
    const documentBlobsEncoded: Record<string, { base64: string; byteSize: number; sha256: string }> = {};
    const documentBlobManifest: BackupDocumentBlobManifestEntry[] = [];

    if (includeBlobs) {
      for (const [storageKey, buf] of this.documentBlobs.entries()) {
        const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
        documentBlobsEncoded[storageKey] = {
          base64: buf.toString('base64'),
          byteSize: buf.length,
          sha256
        };
      }

      for (const doc of this.documentRecords.values()) {
        const blob = doc.storageKey ? this.documentBlobs.get(doc.storageKey) : undefined;
        const blobSha256 = blob
          ? crypto.createHash('sha256').update(blob).digest('hex')
          : doc.sha256Checksum || '';
        documentBlobManifest.push({
          documentId: doc.documentId,
          title: doc.title,
          category: doc.category,
          fileName: doc.originalFilename || doc.storageKey || doc.documentId,
          mimeType: doc.mimeType,
          byteSize: blob ? blob.length : doc.fileSizeBytes,
          sha256Checksum: blobSha256,
          hasBlobPayload: Boolean(blob)
        });
      }
    }

    let ledgerTotalDebits = 0;
    let ledgerTotalCredits = 0;
    for (const entry of this.financialLedgerEntries) {
      if (entry.entryType === 'DEBIT') {
        ledgerTotalDebits = Math.round((ledgerTotalDebits + entry.amount) * 100) / 100;
      } else if (entry.entryType === 'CREDIT') {
        ledgerTotalCredits = Math.round((ledgerTotalCredits + entry.amount) * 100) / 100;
      }
    }

    const financialAnchor: BackupFinancialAnchorSummary = {
      totalOrders: this.orders.size,
      totalPaymentTransactions: this.paymentTransactions.size,
      totalSettlementObligations: this.settlementObligations.size,
      totalFinancialLedgerEntries: this.financialLedgerEntries.length,
      ledgerTotalDebits,
      ledgerTotalCredits,
      isLedgerBalanced: Math.abs(ledgerTotalDebits - ledgerTotalCredits) < 0.01,
      totalInventoryLedgerEntries: this.inventoryLedger.length,
      auditJournalLength: this.auditJournal.length,
      auditHeadBlockHash: this.lastBlockHash
    };

    return {
      schemaVersion: 'MATIP-PG16-2026.10',
      exportedAt: new Date().toISOString(),
      scope,
      excludedDerivedStores: [
        'sessions',
        'otps',
        'resetTokens',
        'recentSearches',
        'recentRecordVisits',
        'insights',
        'friProfiles',
        'outboundIdempotencyCache'
      ],
      sections: selectedSections,
      sectionManifests,
      documentBlobsEncoded,
      documentBlobManifest,
      financialAnchor
    };
  }

  /**
   * Restores an authoritative snapshot into this repository instance atomically,
   * preserving relational consistency and rebuilding all secondary lookup indexes
   * without duplicating payments, settlements, or inventory ledger entries.
   */
  public importAuthoritativeSnapshot(snapshot: {
    sections: Partial<Record<BackupDomainSection, Record<string, any>>>;
    documentBlobsEncoded?: Record<string, { base64: string; byteSize: number; sha256: string }>;
  }): { restoredSectionCount: number; restoredRecordCount: number; restoredBlobCount: number } {
    const restoreMap = <K, V>(target: Map<K, V>, entries: Array<[K, V]> | undefined): number => {
      if (!Array.isArray(entries)) return 0;
      target.clear();
      for (const [k, v] of entries) {
        target.set(k, structuredClone(v));
      }
      return target.size;
    };

    let restoredSectionCount = 0;
    let restoredRecordCount = 0;

    const secs = snapshot.sections || {};

    if (secs.IDENTITY_ACCESS) {
      restoredSectionCount += 1;
      const s = secs.IDENTITY_ACCESS;
      restoredRecordCount += restoreMap(this.parties, s.parties);
      restoredRecordCount += restoreMap(this.persons, s.persons);
      restoredRecordCount += restoreMap(this.organizations, s.organizations);
      restoredRecordCount += restoreMap(this.orgMembers, s.orgMembers);
      restoredRecordCount += restoreMap(this.projects, s.projects);
      restoredRecordCount += restoreMap(this.geographicScopes, s.geographicScopes);
      restoredRecordCount += restoreMap(this.projectParticipants, s.projectParticipants);
      restoredRecordCount += restoreMap(this.projectMembers, s.projectMembers);
      restoredRecordCount += restoreMap(this.participants, s.participants);
      restoredRecordCount += restoreMap(this.users, s.users);
      restoredRecordCount += restoreMap(this.invitations, s.invitations);

      // Rebuild secondary user & invitation indexes
      this.userByEmail.clear();
      this.userByPhone.clear();
      this.userByGoogleId.clear();
      for (const u of this.users.values()) {
        if (u.email) this.userByEmail.set(u.email.toLowerCase(), u.userId);
        if (u.phone) this.userByPhone.set(u.phone, u.userId);
        if (u.googleId) this.userByGoogleId.set(u.googleId, u.userId);
      }
      this.invitationByToken.clear();
      for (const inv of this.invitations.values()) {
        if (inv.token) this.invitationByToken.set(inv.token, inv.invitationId);
      }
    }

    if (secs.AGRICULTURE_PRODUCTION) {
      restoredSectionCount += 1;
      const s = secs.AGRICULTURE_PRODUCTION;
      restoredRecordCount += restoreMap(this.farms, s.farms);
      restoredRecordCount += restoreMap(this.fields, s.fields);
      restoredRecordCount += restoreMap(this.cropCycles, s.cropCycles);
      restoredRecordCount += restoreMap(this.agronomicActivities, s.agronomicActivities);
      restoredRecordCount += restoreMap(this.harvestEvents, s.harvestEvents);
      restoredRecordCount += restoreMap(this.fieldOfficers, s.fieldOfficers);
      restoredRecordCount += restoreMap(this.fieldAssignments, s.fieldAssignments);
      restoredRecordCount += restoreMap(this.fieldTasks, s.fieldTasks);
      restoredRecordCount += restoreMap(this.fieldVisits, s.fieldVisits);
      restoredRecordCount += restoreMap(this.fieldSubmissions, s.fieldSubmissions);
      restoredRecordCount += restoreMap(this.fieldAssessments, s.fieldAssessments);
      restoredRecordCount += restoreMap(this.fieldObservations, s.fieldObservations);
      restoredRecordCount += restoreMap(this.fieldMeasurements, s.fieldMeasurements);
      restoredRecordCount += restoreMap(this.commodityMaster, s.commodityMaster);
      restoredRecordCount += restoreMap(this.commodityVarieties, s.commodityVarieties);
      restoredRecordCount += restoreMap(this.inspectionRecords, s.inspectionRecords);
      restoredRecordCount += restoreMap(this.commodityLots, s.commodityLots);
      if (Array.isArray(s.lotLineage)) {
        this.lotLineage = structuredClone(s.lotLineage);
        restoredRecordCount += this.lotLineage.length;
      }
    }

    if (secs.QUALITY_WAREHOUSE_INVENTORY) {
      restoredSectionCount += 1;
      const s = secs.QUALITY_WAREHOUSE_INVENTORY;
      restoredRecordCount += restoreMap(this.qualityStandards, s.qualityStandards);
      restoredRecordCount += restoreMap(this.qualityInspections, s.qualityInspections);
      restoredRecordCount += restoreMap(this.inspectionSamples, s.inspectionSamples);
      restoredRecordCount += restoreMap(this.qualityMeasurements, s.qualityMeasurements);
      restoredRecordCount += restoreMap(this.qualityOverrides, s.qualityOverrides);
      restoredRecordCount += restoreMap(this.warehouses, s.warehouses);
      restoredRecordCount += restoreMap(this.storageBins, s.storageBins);
      if (Array.isArray(s.inventoryLedger)) {
        this.inventoryLedger = structuredClone(s.inventoryLedger);
        restoredRecordCount += this.inventoryLedger.length;
      }
      restoredRecordCount += restoreMap(this.warehouseReceipts, s.warehouseReceipts);
      restoredRecordCount += restoreMap(this.warehouseReceivings, s.warehouseReceivings);
      this.receivingIdempotency.clear();
      for (const rec of this.warehouseReceivings.values()) {
        if (rec.idempotencyKey) {
          this.receivingIdempotency.set(rec.idempotencyKey, rec.receivingId);
        }
      }
      restoredRecordCount += restoreMap(this.inventoryReservations, s.inventoryReservations);
      restoredRecordCount += restoreMap(this.inventoryHolds, s.inventoryHolds);
      restoredRecordCount += restoreMap(this.stockTransfers, s.stockTransfers);
      restoredRecordCount += restoreMap(this.warehouseDispatches, s.warehouseDispatches);
      restoredRecordCount += restoreMap(this.stockAdjustments, s.stockAdjustments);
      restoredRecordCount += restoreMap(this.cycleCounts, s.cycleCounts);
      if (Array.isArray(s.notifications)) {
        this.notifications = structuredClone(s.notifications);
        restoredRecordCount += this.notifications.length;
      }
    }

    if (secs.MARKETPLACE_ORDERS_LOGISTICS) {
      restoredSectionCount += 1;
      const s = secs.MARKETPLACE_ORDERS_LOGISTICS;
      restoredRecordCount += restoreMap(this.marketplaceListings, s.marketplaceListings);
      restoredRecordCount += restoreMap(this.tradeContracts, s.tradeContracts);
      if (Array.isArray(s.priceFeedSnapshots)) {
        this.priceFeedSnapshots = structuredClone(s.priceFeedSnapshots);
        restoredRecordCount += this.priceFeedSnapshots.length;
      }
      restoredRecordCount += restoreMap(this.procurementTickets, s.procurementTickets);
      restoredRecordCount += restoreMap(this.transporters, s.transporters);
      restoredRecordCount += restoreMap(this.vehicles, s.vehicles);
      restoredRecordCount += restoreMap(this.drivers, s.drivers);
      restoredRecordCount += restoreMap(this.waybills, s.waybills);
      restoredRecordCount += restoreMap(this.proofsOfDelivery, s.proofsOfDelivery);
      restoredRecordCount += restoreMap(this.logisticsRequests, s.logisticsRequests);
      restoredRecordCount += restoreMap(this.shipments, s.shipments);
      restoredRecordCount += restoreMap(this.shipmentItems, s.shipmentItems);
      restoredRecordCount += restoreMap(this.trackingEvents, s.trackingEvents);
      restoredRecordCount += restoreMap(this.deliveryExceptions, s.deliveryExceptions);
      restoredRecordCount += restoreMap(this.logisticsRoutes, s.logisticsRoutes);
      restoredRecordCount += restoreMap(this.orders, s.orders);
      restoredRecordCount += restoreMap(this.orderItems, s.orderItems);
      restoredRecordCount += restoreMap(this.orderFulfillments, s.orderFulfillments);
      restoredRecordCount += restoreMap(this.orderTimeline, s.orderTimeline);
    }

    if (secs.FINANCIAL_PAYMENTS_SETTLEMENTS) {
      restoredSectionCount += 1;
      const s = secs.FINANCIAL_PAYMENTS_SETTLEMENTS;
      restoredRecordCount += restoreMap(this.paymentIntents, s.paymentIntents);
      restoredRecordCount += restoreMap(this.paymentTransactions, s.paymentTransactions);
      restoredRecordCount += restoreMap(this.paymentRefunds, s.paymentRefunds);
      restoredRecordCount += restoreMap(this.inboundWebhooks, s.inboundWebhooks);
      restoredRecordCount += restoreMap(this.paymentReconciliations, s.paymentReconciliations);
      restoredRecordCount += restoreMap(this.providerConfigs, s.providerConfigs);
      restoredRecordCount += restoreMap(this.wallets, s.wallets);
      if (Array.isArray(s.walletLedger)) {
        this.walletLedger = structuredClone(s.walletLedger);
        restoredRecordCount += this.walletLedger.length;
      }
      restoredRecordCount += restoreMap(this.financialTransactions, s.financialTransactions);
      restoredRecordCount += restoreMap(this.feeRules, s.feeRules);
      restoredRecordCount += restoreMap(this.commissionRules, s.commissionRules);
      restoredRecordCount += restoreMap(this.settlementObligations, s.settlementObligations);
      if (Array.isArray(s.financialLedgerEntries)) {
        this.financialLedgerEntries = structuredClone(s.financialLedgerEntries);
        restoredRecordCount += this.financialLedgerEntries.length;
      }
      restoredRecordCount += restoreMap(this.financialDiscrepancies, s.financialDiscrepancies);
      restoredRecordCount += restoreMap(this.financialAdjustments, s.financialAdjustments);
      restoredRecordCount += restoreMap(this.fundingProviders, s.fundingProviders);
      restoredRecordCount += restoreMap(this.financingOpportunities, s.financingOpportunities);
      restoredRecordCount += restoreMap(this.financingApplications, s.financingApplications);
      restoredRecordCount += restoreMap(this.fundingDecisions, s.fundingDecisions);
      restoredRecordCount += restoreMap(this.financingDisbursements, s.financingDisbursements);
    }

    if (secs.DOCUMENTS_COMPLIANCE_SUPPORT) {
      restoredSectionCount += 1;
      const s = secs.DOCUMENTS_COMPLIANCE_SUPPORT;
      restoredRecordCount += restoreMap(this.documentRecords, s.documentRecords);
      restoredRecordCount += restoreMap(this.documentAttachments, s.documentAttachments);
      restoredRecordCount += restoreMap(this.complianceRequirements, s.complianceRequirements);
      restoredRecordCount += restoreMap(this.complianceAssessments, s.complianceAssessments);
      restoredRecordCount += restoreMap(this.approvalRequests, s.approvalRequests);
      restoredRecordCount += restoreMap(this.approvalRules, s.approvalRules);
      restoredRecordCount += restoreMap(this.supportTickets, s.supportTickets);
      restoredRecordCount += restoreMap(this.ticketMessages, s.ticketMessages);
    }

    if (secs.CONFIGURATION_INTEGRATIONS_WORKFLOWS) {
      restoredSectionCount += 1;
      const s = secs.CONFIGURATION_INTEGRATIONS_WORKFLOWS;
      restoredRecordCount += restoreMap(this.configDefinitions, s.configDefinitions);
      restoredRecordCount += restoreMap(this.configScopedValues, s.configScopedValues);
      if (Array.isArray(s.configVersionHistory)) {
        this.configVersionHistory = structuredClone(s.configVersionHistory);
        restoredRecordCount += this.configVersionHistory.length;
      }
      restoredRecordCount += restoreMap(this.featureFlags, s.featureFlags);
      restoredRecordCount += restoreMap(this.integrationRegistry, s.integrationRegistry);
      if (Array.isArray(s.integrationChangeHistory)) {
        this.integrationChangeHistory = structuredClone(s.integrationChangeHistory);
        restoredRecordCount += this.integrationChangeHistory.length;
      }
      restoredRecordCount += restoreMap(this.workflowDefinitions, s.workflowDefinitions);
      restoredRecordCount += restoreMap(this.workflowInstances, s.workflowInstances);
      restoredRecordCount += restoreMap(this.workflowAutomationRules, s.workflowAutomationRules);
      restoredRecordCount += restoreMap(this.scheduledReports, s.scheduledReports);
      restoredRecordCount += restoreMap(this.communicationTemplates, s.communicationTemplates);
      restoredRecordCount += restoreMap(this.userCommunicationPreferences, s.userCommunicationPreferences);
      restoredRecordCount += restoreMap(this.platformAnnouncements, s.platformAnnouncements);
      restoredRecordCount += restoreMap(this.scheduledTasks, s.scheduledTasks);
    }

    if (secs.AUDIT_SECURITY_METADATA) {
      restoredSectionCount += 1;
      const s = secs.AUDIT_SECURITY_METADATA;
      if (Array.isArray(s.auditJournal)) {
        this.auditJournal = structuredClone(s.auditJournal);
        restoredRecordCount += this.auditJournal.length;
        this.auditByEventId.clear();
        this.auditIdempotencyMap.clear();
        this.lastBlockHash = '0'.repeat(64);
        for (const entry of this.auditJournal) {
          this.auditByEventId.set(entry.eventId, entry);
          if (entry.idempotencyKey) {
            this.auditIdempotencyMap.set(entry.idempotencyKey, entry);
          }
          this.lastBlockHash = entry.blockHash;
        }
      }
      restoredRecordCount += restoreMap(this.securityAlerts, s.securityAlerts);
      restoredRecordCount += restoreMap(this.securityRules, s.securityRules);
      restoredRecordCount += restoreMap(this.auditRetentionPolicies, s.auditRetentionPolicies);
    }

    let restoredBlobCount = 0;
    if (snapshot.documentBlobsEncoded && typeof snapshot.documentBlobsEncoded === 'object') {
      this.documentBlobs.clear();
      for (const [storageKey, blobObj] of Object.entries(snapshot.documentBlobsEncoded)) {
        if (blobObj && typeof blobObj.base64 === 'string') {
          this.documentBlobs.set(storageKey, Buffer.from(blobObj.base64, 'base64'));
          restoredBlobCount += 1;
        }
      }
    }

    return {
      restoredSectionCount,
      restoredRecordCount,
      restoredBlobCount
    };
  }

  private seedBackupAndDisasterRecoveryMaster(): void {
    const seedTime = '2026-10-08T08:00:00.000Z';

    // 1. Seed Retention Policies (clearly labeled PROPOSED_DEFAULT_PENDING_APPROVAL where business signoff is pending)
    const policies: BackupRetentionPolicyConfig[] = [
      {
        policyId: 'ret_pol_full_platform',
        scope: 'FULL_PLATFORM',
        cronSchedule: '0 1 * * *',
        frequencyLabel: 'Daily at 01:00 UTC',
        retentionDays: 30,
        minValidBackupsToKeep: 2,
        approvalStatus: 'PROPOSED_DEFAULT_PENDING_APPROVAL',
        autoVerifyAfterCreation: true,
        autoRunIsolatedRestoreDrill: true,
        updatedAt: seedTime,
        updatedByUserId: 'SYSTEM'
      },
      {
        policyId: 'ret_pol_db_authoritative',
        scope: 'DATABASE_AUTHORITATIVE',
        cronSchedule: '0 */6 * * *',
        frequencyLabel: 'Every 6 Hours',
        retentionDays: 14,
        minValidBackupsToKeep: 2,
        approvalStatus: 'PROPOSED_DEFAULT_PENDING_APPROVAL',
        autoVerifyAfterCreation: true,
        autoRunIsolatedRestoreDrill: false,
        updatedAt: seedTime,
        updatedByUserId: 'SYSTEM'
      },
      {
        policyId: 'ret_pol_financial_ledger',
        scope: 'FINANCIAL_LEDGER_SNAPSHOT',
        cronSchedule: '0 */4 * * *',
        frequencyLabel: 'Every 4 Hours',
        retentionDays: 90,
        minValidBackupsToKeep: 3,
        approvalStatus: 'PROPOSED_DEFAULT_PENDING_APPROVAL',
        autoVerifyAfterCreation: true,
        autoRunIsolatedRestoreDrill: true,
        updatedAt: seedTime,
        updatedByUserId: 'SYSTEM'
      },
      {
        policyId: 'ret_pol_documents_compliance',
        scope: 'DOCUMENTS_AND_COMPLIANCE',
        cronSchedule: '30 2 * * *',
        frequencyLabel: 'Daily at 02:30 UTC',
        retentionDays: 180,
        minValidBackupsToKeep: 2,
        approvalStatus: 'PROPOSED_DEFAULT_PENDING_APPROVAL',
        autoVerifyAfterCreation: true,
        autoRunIsolatedRestoreDrill: false,
        updatedAt: seedTime,
        updatedByUserId: 'SYSTEM'
      },
      {
        policyId: 'ret_pol_config_rules',
        scope: 'CONFIGURATION_AND_RULES',
        cronSchedule: '0 3 * * *',
        frequencyLabel: 'Daily at 03:00 UTC & Pre-Change',
        retentionDays: 90,
        minValidBackupsToKeep: 2,
        approvalStatus: 'BUSINESS_APPROVED',
        autoVerifyAfterCreation: true,
        autoRunIsolatedRestoreDrill: false,
        updatedAt: seedTime,
        updatedByUserId: 'SYSTEM'
      }
    ];

    for (const pol of policies) {
      this.saveBackupRetentionPolicy(pol);
    }

    // 2. Seed Disaster Recovery Runbooks (all 8 mandatory operational scenarios)
    const runbooks: DisasterRecoveryRunbook[] = [
      {
        scenarioCode: 'ACCIDENTAL_DELETION_OR_CORRUPTION',
        title: 'Accidental Record Deletion or Data Corruption Recovery',
        severity: 'CRITICAL',
        authorizedInitiatorRoles: ['MADOX_ADMIN'],
        assessmentSteps: [
          'Inspect Module 37 Cryptographic Audit Trail (/admin/audit) to identify the exact timestamp, actor, and affected entities.',
          'Freeze any automated background jobs or scheduled tasks in /admin/jobs that mutate the affected domain.',
          'Verify whether the corruption affects financial ledgers, inventory ledgers, or isolated operational records.'
        ],
        recoveryPointSelectionRule:
          'Select the latest VERIFIED_HEALTHY backup completed immediately prior to the audit timestamp of the corruption event.',
        isolatedRestoreSteps: [
          'Execute an Isolated Sandbox Restore Test (/admin/backups) against the candidate backupId.',
          'Confirm all 11 verification checks pass (decryption, manifest checksums, relational FKs, double-entry balance, audit hash chain).'
        ],
        consistencyVerificationSteps: [
          'Run SettlementReconciliationService.runReconciliationJob to confirm zero unbalanced ledger entries or orphaned orders.',
          'Verify document metadata against binary blob SHA-256 checksums.'
        ],
        serviceRestorationSteps: [
          'Initiate Controlled Production Recovery with mandatory confirmation phrase RESTORE-CONFIRMED:<backupCode> (automatically captures a PRE_RESTORE_SAFETY_SNAPSHOT).',
          'Re-enable paused background schedules and record post-incident review in the audit journal.'
        ],
        prohibitedAutomaticActions: [
          'Never automatically overwrite production data on an unverified error alert.',
          'Never restore individual financial tables out-of-band without related order, payment, and ledger tables.'
        ]
      },
      {
        scenarioCode: 'DATABASE_SERVICE_FAILURE',
        title: 'Primary Database Engine Outage or Storage Failure',
        severity: 'CRITICAL',
        authorizedInitiatorRoles: ['MADOX_ADMIN'],
        assessmentSteps: [
          'Assess PostgreSQL 16 + PostGIS primary instance health, disk I/O, and network reachability.',
          'Place platform API routes into maintenance/read-safe mode and halt worker lease acquisition.'
        ],
        recoveryPointSelectionRule:
          'Select the most recent VERIFIED_HEALTHY FULL_PLATFORM backup archive from the encrypted object vault.',
        isolatedRestoreSteps: [
          'Provision replacement PostgreSQL 16 + PostGIS instance using src/database/schema.sql.',
          'Run Isolated Sandbox Restore Test to validate archive integrity and schema compatibility.'
        ],
        consistencyVerificationSteps: [
          'Verify total record counts, double-entry ledger balance (Debits === Credits), and SHA-256 audit chain head block hash.',
          'Cross-check in-flight Sudo Africa payment references before resuming settlement payouts.'
        ],
        serviceRestorationSteps: [
          'Promote verified database instance, update DATABASE_URL connection configuration, and verify authentication + RBAC.',
          'Resume background workers and recover any stale job leases.'
        ],
        prohibitedAutomaticActions: [
          'Never truncate or reset production database tables during connectivity troubleshooting.',
          'Never re-execute non-idempotent financial payouts without reconciling provider transaction status.'
        ]
      },
      {
        scenarioCode: 'FAILED_DEPLOYMENT_OR_MIGRATION',
        title: 'Failed Application Deployment or Schema Migration Rollback',
        severity: 'HIGH',
        authorizedInitiatorRoles: ['MADOX_ADMIN'],
        assessmentSteps: [
          'Inspect deployment logs and schema migration failure output.',
          'Locate the PRE_MIGRATION_SAFEGUARD backup created prior to the deployment window.'
        ],
        recoveryPointSelectionRule:
          'Select the PRE_MIGRATION_SAFEGUARD backup matching the target application release version.',
        isolatedRestoreSteps: [
          'Restore the safeguard backup into an isolated test environment running the previous stable release binary.',
          'Verify schema version compatibility (MATIP-PG16-2026.10) and run regression checks.'
        ],
        consistencyVerificationSteps: [
          'Verify Module 38 configuration version history and Module 33 workflow instances.',
          'Confirm zero transactions were partially committed during the failed migration window.'
        ],
        serviceRestorationSteps: [
          'Roll back application deployment to the known-good release tag and execute controlled state restoration if schema mutation occurred.',
          'Document failed migration root cause in the operational audit log.'
        ],
        prohibitedAutomaticActions: [
          'Never force-apply destructive DOWN migrations on production without a verified pre-migration backup.'
        ]
      },
      {
        scenarioCode: 'LOST_OR_DAMAGED_DOCUMENTS',
        title: 'Missing, Corrupted, or Damaged Compliance Document Blobs',
        severity: 'HIGH',
        authorizedInitiatorRoles: ['MADOX_ADMIN'],
        assessmentSteps: [
          'Run Backup Integrity Verification to identify missingDocumentBlobIds or SHA-256 checksum mismatches.',
          'Determine which DocumentRecord and ComplianceAssessment records reference the affected storageKeys.'
        ],
        recoveryPointSelectionRule:
          'Select the latest VERIFIED_HEALTHY DOCUMENTS_AND_COMPLIANCE or FULL_PLATFORM backup containing intact blob checksums.',
        isolatedRestoreSteps: [
          'Decrypt backup archive in isolated sandbox and verify each restored binary Buffer matches DocumentRecord.sha256Checksum.'
        ],
        consistencyVerificationSteps: [
          'Confirm every DocumentRecord storageKey resolves to a valid binary blob with matching byteSize and SHA-256 hash.',
          'Verify document access controls and HMAC download token verification.'
        ],
        serviceRestorationSteps: [
          'Restore verified document blobs and metadata, then notify Compliance Officers if any post-backup uploads require re-submission.'
        ],
        prohibitedAutomaticActions: [
          'Never mark an unverified or missing document as VERIFIED during recovery.',
          'Never copy sensitive KYC/land title documents to unauthenticated public folders.'
        ]
      },
      {
        scenarioCode: 'COMPROMISED_CREDENTIALS',
        title: 'Compromised User, Admin, or External Provider Credentials',
        severity: 'CRITICAL',
        authorizedInitiatorRoles: ['MADOX_ADMIN'],
        assessmentSteps: [
          'Inspect Module 37 Security Monitoring (/admin/security) and Audit Trail for unauthorized actions performed with the compromised credentials.',
          'Immediately revoke active sessions, lock affected UserAccounts, and rotate provider secret references in Module 39 (/admin/integrations).'
        ],
        recoveryPointSelectionRule:
          'If unauthorized state mutations occurred, select the latest VERIFIED_HEALTHY backup prior to credential compromise; never restore compromised session tokens or old secrets.',
        isolatedRestoreSteps: [
          'Verify in isolated sandbox that ephemeral sessions/OTPs are excluded from restoration and rotated environment secret references remain intact.'
        ],
        consistencyVerificationSteps: [
          'Audit all PaymentTransactions, SettlementObligations, and Role/Permission changes created during the exposure window.'
        ],
        serviceRestorationSteps: [
          'Rotate MATIP_BACKUP_ENCRYPTION_KEY and provider API keys in environment vault, restore clean authoritative state if required, and enforce password reset.'
        ],
        prohibitedAutomaticActions: [
          'Never store raw API secrets inside backup payloads or restore revoked session tokens.'
        ]
      },
      {
        scenarioCode: 'HOSTING_OR_STORAGE_PROVIDER_FAILURE',
        title: 'Hosting Environment or Object Storage Provider Outage',
        severity: 'CRITICAL',
        authorizedInitiatorRoles: ['MADOX_ADMIN'],
        assessmentSteps: [
          'Verify whether outage is localized to compute nodes, primary database, or external S3-compatible document storage.',
          'Check Module 39 Integration Health status for MADOX_DOCUMENT_VAULT, SUDO_AFRICA_PAYMENTS, and messaging gateways.'
        ],
        recoveryPointSelectionRule:
          'Select the latest off-host VERIFIED_HEALTHY FULL_PLATFORM encrypted backup archive.',
        isolatedRestoreSteps: [
          'Stand up secondary compute and database environment using Deployment Configuration Protection manifest.',
          'Run Isolated Sandbox Restore Test in the secondary environment before switching traffic.'
        ],
        consistencyVerificationSteps: [
          'Verify all required environment variables (DATABASE_URL, MATIP_BACKUP_ENCRYPTION_KEY, SUDO_AFRICA_API_KEY) are present.',
          'Verify application startup, RBAC, and read-only business workflows.'
        ],
        serviceRestorationSteps: [
          'Switch traffic to restored environment once all 11 restore verification checks pass and monitor error rates.'
        ],
        prohibitedAutomaticActions: [
          'Never route production traffic to an unverified failover instance.'
        ]
      },
      {
        scenarioCode: 'APPLICATION_CONFIGURATION_ERROR',
        title: 'Misconfigured Business Rules, Fee Schedules, or Feature Flags',
        severity: 'MEDIUM',
        authorizedInitiatorRoles: ['MADOX_ADMIN'],
        assessmentSteps: [
          'Inspect Module 38 Configuration Version History (/admin/settings) to identify the erroneous setting or feature flag change.',
          'Determine whether Module 38 forward-versioned rollback is sufficient or if a CONFIGURATION_AND_RULES backup restore is required.'
        ],
        recoveryPointSelectionRule:
          'Prefer Module 38 version rollback for single-key errors; use latest VERIFIED_HEALTHY CONFIGURATION_AND_RULES backup for bulk configuration corruption.',
        isolatedRestoreSteps: [
          'Validate effective configuration resolution across Platform Default, Organization, Project, and Operational Context in isolated sandbox.'
        ],
        consistencyVerificationSteps: [
          'Verify historical FeeRule versions remain preserved for past settlements and protected platform rules remain locked.'
        ],
        serviceRestorationSteps: [
          'Apply configuration rollback or restore CONFIGURATION_AND_RULES snapshot and verify effective settings preview.'
        ],
        prohibitedAutomaticActions: [
          'Never delete historical FeeRule versions needed to explain past financial settlements.'
        ]
      },
      {
        scenarioCode: 'INTERRUPTED_BACKGROUND_PROCESSING',
        title: 'Worker Crash, Interrupted Batch Jobs, or Stale Lease Recovery',
        severity: 'MEDIUM',
        authorizedInitiatorRoles: ['MADOX_ADMIN'],
        assessmentSteps: [
          'Inspect Module 40 Jobs & Workflows (/admin/jobs) for jobs stuck in PROCESSING with expired leaseExpiresAt timestamps.',
          'Check Dead-Letter Queue for jobs marked NON_IDEMPOTENT_FINANCIAL_LOCK.'
        ],
        recoveryPointSelectionRule:
          'Use live lease recovery (recoverStaleProcessingJobs) first; if job queue metadata was corrupted, select latest VERIFIED_HEALTHY backup.',
        isolatedRestoreSteps: [
          'Verify in sandbox that idempotency keys prevent duplicate job execution upon worker restart.'
        ],
        consistencyVerificationSteps: [
          'For interrupted settlement payout jobs, verify Sudo Africa provider transaction status before any manual admin retry.'
        ],
        serviceRestorationSteps: [
          'Run Stale Lease Recovery in /admin/jobs, reconcile any in-flight provider calls, and resume scheduled tasks.'
        ],
        prohibitedAutomaticActions: [
          'Never automatically retry failed non-idempotent financial payout jobs without reconciliation.'
        ]
      }
    ];

    for (const rb of runbooks) {
      this.saveDisasterRecoveryRunbook(rb);
    }

    // 3. Seed Recovery Point Objective (RPO) & Recovery Time Objective (RTO) Profiles (Section 9)
    const objectives: RecoveryObjectiveProfile[] = [
      {
        tierCode: 'TIER_1_FINANCIAL_AND_LEDGER',
        tierName: 'Tier 1 — Payments, Escrow, Double-Entry Ledger & Audit Trail',
        approvalState: 'PROPOSED_OPTION_REQUIRES_EXECUTIVE_APPROVAL',
        proposedRpoMinutes: 240,
        proposedRtoMinutes: 30,
        pitrCapabilityStatus: 'SNAPSHOT_BASED_ONLY_WAL_ARCHIVE_REQUIRED_FOR_PITR',
        pitrExplanation:
          'Current architecture performs consistent snapshot backups every 4 hours (240m RPO). True sub-minute Point-in-Time Recovery (PITR) is NOT claimed and requires enabling PostgreSQL 16 continuous WAL archiving (archive_mode=on) to immutable object storage.',
        decisionFactorsRequired: [
          'Executive signoff on maximum acceptable financial transaction replay window',
          'Approval of PostgreSQL continuous WAL archiving storage budget for sub-minute PITR',
          'Sudo Africa webhook replay window agreement'
        ]
      },
      {
        tierCode: 'TIER_2_CORE_OPERATIONAL_WORKFLOWS',
        tierName: 'Tier 2 — Orders, Warehouse Inventory, Quality, Logistics & Compliance',
        approvalState: 'PROPOSED_OPTION_REQUIRES_EXECUTIVE_APPROVAL',
        proposedRpoMinutes: 360,
        proposedRtoMinutes: 60,
        pitrCapabilityStatus: 'SNAPSHOT_BASED_ONLY_WAL_ARCHIVE_REQUIRED_FOR_PITR',
        pitrExplanation:
          'Backed by 6-hourly authoritative database snapshots and daily full platform backups including binary compliance documents.',
        decisionFactorsRequired: [
          'Warehouse weighbridge offline ticket buffering SLA',
          'Regional haulage dispatch continuity requirements'
        ]
      },
      {
        tierCode: 'TIER_3_ANALYTICS_AND_REPORTING',
        tierName: 'Tier 3 — Derived Intelligence, Epistemic Forecasts & Scheduled Reports',
        approvalState: 'PROPOSED_OPTION_REQUIRES_EXECUTIVE_APPROVAL',
        proposedRpoMinutes: 1440,
        proposedRtoMinutes: 120,
        pitrCapabilityStatus: 'SNAPSHOT_BASED_ONLY_WAL_ARCHIVE_REQUIRED_FOR_PITR',
        pitrExplanation:
          'Derived L1/L2 analytics and FRI profiles are reproducible from authoritative agricultural and financial records via SCHED_WAREHOUSE_CAPACITY_INTELLIGENCE.',
        decisionFactorsRequired: [
          'Acceptable regeneration time for executive analytics dashboards after restore'
        ]
      }
    ];

    for (const obj of objectives) {
      this.saveRecoveryObjectiveProfile(obj);
    }
  }

  // ============================================================
  // MODULE: AUTH & SHOWCASE SLIDESHOW MANAGEMENT
  // ============================================================

  public seedSlideshowMaster(): void {
    if (this.authSlides.size > 0) return;

    const defaultSlides: AuthSlideImage[] = [
      {
        id: 'slide_farmer_1',
        category: 'farmer',
        title: 'Dedicated Empowered Farmers',
        subtitle: 'Connecting smallholders and commercial producers with verified off-takers, guaranteed payments, and fair commodity pricing.',
        imageUrl: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80',
        order: 1,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'slide_farm_1',
        category: 'farm',
        title: 'Verified Farmland & Land Parcels',
        subtitle: 'GIS-mapped agricultural clusters, soil fertility classification, and seasonal harvest projections backed by verifiable coordinates.',
        imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
        order: 2,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'slide_seed_1',
        category: 'seed',
        title: 'Certified High-Yield Seeds',
        subtitle: 'Laboratory-tested, drought-resistant certified seed varieties tracked from breeder research stations straight to field distribution.',
        imageUrl: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=1200&q=80',
        order: 3,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'slide_fertilizer_1',
        category: 'fertilizer',
        title: 'Soil Nutrition & Quality Fertilizers',
        subtitle: 'Authentic NPK, urea blends, and organic soil enrichment inputs verified against counterfeiting with cryptographic traceability.',
        imageUrl: 'https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?auto=format&fit=crop&w=1200&q=80',
        order: 4,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'slide_plants_1',
        category: 'plants',
        title: 'Healthy Crop Growth & Thriving Plants',
        subtitle: 'Continuous agronomy monitoring, disease alerts, moisture tracking, and precision yield optimization from sprouting to harvest.',
        imageUrl: 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=1200&q=80',
        order: 5,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];

    for (const slide of defaultSlides) {
      this.authSlides.set(slide.id, slide);
    }
  }

  public getAllSlideImages(): AuthSlideImage[] {
    return Array.from(this.authSlides.values()).sort((a, b) => a.order - b.order);
  }

  public getActiveSlideImages(): AuthSlideImage[] {
    return Array.from(this.authSlides.values())
      .filter(s => s.isActive)
      .sort((a, b) => a.order - b.order);
  }

  public getSlideImage(id: string): AuthSlideImage | undefined {
    return this.authSlides.get(id);
  }

  public saveSlideImage(slide: AuthSlideImage): AuthSlideImage {
    const existing = this.authSlides.get(slide.id);
    const updated: AuthSlideImage = {
      ...slide,
      createdAt: existing?.createdAt || slide.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.authSlides.set(updated.id, updated);
    return updated;
  }

  public deleteSlideImage(id: string): boolean {
    return this.authSlides.delete(id);
  }

  public resetDefaultSlideImages(): AuthSlideImage[] {
    this.authSlides.clear();
    this.seedSlideshowMaster();
    return this.getAllSlideImages();
  }
}




