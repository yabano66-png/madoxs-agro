/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 35 — Notifications, Messaging & Communication Management Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Defines authoritative types for:
 * 1. Multi-Channel Notifications (IN_APP, EMAIL, SMS, PUSH)
 * 2. Event-Driven Business Notification Taxonomy across Modules 1–34
 * 3. Honest Delivery Statuses & Bounded Retry Logs (PENDING, SENT, DELIVERED, FAILED, SUPPRESSED)
 * 4. Reusable Branded Communication Templates with Variable Validation & Redaction
 * 5. User Communication Preferences with Mandatory Security/Transactional Protection
 * 6. Administrative Announcements & Broadcast Management
 */

import type { RoleCode } from './entities.ts';

// ============================================================
// 1. CHANNELS, CATEGORIES & PRIORITIES
// ============================================================

export type NotificationChannel =
  | 'IN_APP'
  | 'EMAIL'
  | 'SMS'
  | 'PUSH';

export type NotificationPriority =
  | 'LOW'
  | 'NORMAL'
  | 'HIGH'
  | 'CRITICAL';

/**
 * Honest delivery lifecycle status.
 * Note: External EMAIL/SMS providers that only confirm acceptance for sending
 * are marked as 'SENT' until an explicit delivery receipt confirms 'DELIVERED'.
 */
export type NotificationDeliveryStatus =
  | 'PENDING'
  | 'SENT'
  | 'DELIVERED'
  | 'FAILED'
  | 'SUPPRESSED_BY_PREFERENCE'
  | 'RATE_LIMITED'
  | 'TIMED_OUT'
  | 'UNSUPPORTED';

export type NotificationCategory =
  | 'ACCOUNT_SECURITY'
  | 'AGRICULTURE_PRODUCTION'
  | 'MARKETPLACE_PROCUREMENT'
  | 'WAREHOUSE_INVENTORY'
  | 'QUALITY_LOGISTICS_DELIVERY'
  | 'PAYMENTS_FINANCE'
  | 'DOCUMENTS_COMPLIANCE_APPROVALS'
  | 'CUSTOMER_CARE_INTELLIGENCE'
  | 'PLATFORM_ANNOUNCEMENT';

export type BusinessNotificationEventType =
  // Account & Organization
  | 'ACCOUNT_VERIFIED'
  | 'PASSWORD_RESET_REQUESTED'
  | 'PASSWORD_CHANGED'
  | 'ORG_MEMBERSHIP_CHANGED'
  | 'ROLE_ACCESS_CHANGED'
  | 'SECURITY_LOCKOUT_ALERT'
  // Agriculture & Field Operations
  | 'PARTICIPANT_VERIFIED'
  | 'FARM_VERIFIED'
  | 'FIELD_OPERATION_UPDATED'
  | 'HARVEST_RECORDED'
  | 'COMMODITY_LOT_STATUS_CHANGED'
  // Marketplace & Procurement
  | 'ORDER_CONFIRMED'
  | 'ORDER_STATUS_UPDATED'
  | 'PROCUREMENT_REQUEST_CREATED'
  | 'COMMODITY_AVAILABILITY_ALERT'
  // Warehouse & Inventory
  | 'STOCK_RECEIPT_RECORDED'
  | 'STOCK_ADJUSTMENT_AUTHORIZED'
  | 'LOW_STOCK_WARNING'
  | 'INVENTORY_DISCREPANCY_ALERT'
  // Quality, Logistics & Delivery
  | 'QUALITY_INSPECTION_COMPLETED'
  | 'LOT_REJECTED_ALERT'
  | 'SHIPMENT_DISPATCHED'
  | 'DELIVERY_STATUS_CHANGED'
  | 'POD_SUBMITTED'
  | 'DELIVERY_EXCEPTION_REPORTED'
  // Payments & Finance (Only verified provider events for success)
  | 'PAYMENT_VERIFIED_CONFIRMED'
  | 'PAYMENT_FAILED_ALERT'
  | 'SETTLEMENT_OBLIGATION_SETTLED'
  | 'RECONCILIATION_DISCREPANCY_FLAGGED'
  | 'REFUND_OR_ADJUSTMENT_DECISION'
  | 'FINANCING_APPLICATION_DECISION'
  // Documents, Compliance & Approvals
  | 'DOCUMENT_SUBMITTED'
  | 'DOCUMENT_REVIEW_DECISION'
  | 'DOCUMENT_EXPIRING_REMINDER'
  | 'APPROVAL_REQUEST_PENDING'
  | 'APPROVAL_DECISION_RECORDED'
  | 'COMPLIANCE_ISSUE_FLAGGED'
  // Customer Care & Intelligence
  | 'SUPPORT_TICKET_CREATED'
  | 'SUPPORT_TICKET_RESPONSE'
  | 'SUPPORT_TICKET_ASSIGNED'
  | 'SUPPORT_TICKET_RESOLVED'
  | 'INTELLIGENCE_RISK_ALERT'
  // Administrative Announcements
  | 'SYSTEM_ANNOUNCEMENT'
  | 'MARKETING_BULLETIN';

// ============================================================
// 2. DELIVERY LOGS & RETRY POLICY
// ============================================================

export interface RetryPolicyConfig {
  maxRetries: number;          // Default: 3
  baseDelayMs: number;         // Default: 5000 (5s)
  backoffMultiplier: number;   // Default: 2.0
  providerTimeoutMs: number;   // Default: 10000 (10s)
  rateLimitPerMinute: number;  // Default: 60 messages/min per recipient
}

export interface NotificationDeliveryLog {
  deliveryId: string;
  notificationId: string;
  recipientPartyId: string;
  organizationId?: string;
  channel: NotificationChannel;
  destinationMasked: string;   // Masked email or phone for privacy protection
  templateCode?: string;
  status: NotificationDeliveryStatus;
  attemptCount: number;
  maxRetries: number;
  nextRetryAt?: string;
  providerName: string;        // e.g. 'MADOX_IN_APP', 'MADOX_SMTP_GATEWAY', 'MADOX_SMS_GATEWAY'
  providerMessageId?: string;
  providerResponseCode?: string;
  errorMessage?: string;
  sentAt?: string;             // Timestamp accepted by provider
  deliveredAt?: string;        // Timestamp confirmed delivered
  failedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// 3. COMMUNICATION TEMPLATES
// ============================================================

export interface CommunicationTemplate {
  templateId: string;
  templateCode: string;
  name: string;
  description: string;
  category: NotificationCategory;
  eventType: BusinessNotificationEventType;
  supportedChannels: NotificationChannel[];
  subjectTemplate: string;
  bodyTextTemplate: string;
  bodyHtmlTemplate?: string;
  requiredVariables: string[];
  isMandatory: boolean;        // If true, cannot be suppressed by optional/marketing opt-out
  isActive: boolean;
  version: number;
  createdByPartyId: string;
  createdAt: string;
  updatedAt: string;
}

export interface RenderedTemplateOutput {
  templateCode: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  missingVariables: string[];
  redactedKeys: string[];
}

// ============================================================
// 4. USER COMMUNICATION PREFERENCES
// ============================================================

export type DigestFrequency =
  | 'IMMEDIATE'
  | 'DAILY_DIGEST'
  | 'WEEKLY_DIGEST'
  | 'NONE';

export interface UserCommunicationPreferences {
  partyId: string;
  userId?: string;
  // Core flags compatible with Module 7 NotificationPreferences
  inAppAlerts: boolean;
  emailAlerts: boolean;
  smsAlerts: boolean;
  pushAlerts: boolean;
  marketPriceUpdates: boolean;
  transactionAlerts: boolean;
  // Extended Module 35 category & consent controls
  marketingAndAnnouncements: boolean;
  complianceReminders: boolean;
  logisticsAndOrderAlerts: boolean;
  agricultureAndWarehouseAlerts: boolean;
  supportAndIntelligenceAlerts: boolean;
  digestFrequency: DigestFrequency;
  disabledCategories: NotificationCategory[];
  unsubscribedFromMarketingAt?: string;
  updatedAt: string;
}

// ============================================================
// 5. PLATFORM ANNOUNCEMENTS (ADMINISTRATION)
// ============================================================

export type AnnouncementType =
  | 'OPERATIONAL_NOTICE'
  | 'POLICY_UPDATE'
  | 'MARKET_BULLETIN'
  | 'MAINTENANCE_ALERT'
  | 'MARKETING_PROMOTION';

export type AnnouncementTargetScope =
  | 'ALL_USERS'
  | 'ORGANIZATION'
  | 'PROJECT'
  | 'ROLES';

export type AnnouncementStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'DISPATCHED'
  | 'CANCELED';

export interface PlatformAnnouncement {
  announcementId: string;
  title: string;
  message: string;
  announcementType: AnnouncementType;
  priority: NotificationPriority;
  channels: NotificationChannel[];
  targetScope: AnnouncementTargetScope;
  targetOrganizationId?: string;
  targetProjectId?: string;
  targetRoles?: RoleCode[];
  destinationRoute?: string;
  isMarketing: boolean;        // Distinguishes promotional/marketing from operational announcements
  status: AnnouncementStatus;
  scheduledFor?: string;
  dispatchedAt?: string;
  recipientCount: number;
  deliveredCount: number;
  suppressedCount: number;
  createdByPartyId: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// 6. SERVICE INPUTS & ANALYTICS SUMMARY
// ============================================================

export interface DispatchNotificationInput {
  recipientPartyId: string;
  recipientUserId?: string;
  organizationId?: string;
  projectId?: string;
  category: NotificationCategory;
  eventType: BusinessNotificationEventType;
  priority?: NotificationPriority;
  title?: string;
  message?: string;
  templateCode?: string;
  templateVariables?: Record<string, any>;
  entityTable?: string;
  entityId?: string;
  destinationRoute?: string;
  channels?: NotificationChannel[];
  isMandatory?: boolean;
  isAnnouncement?: boolean;
  idempotencyKey?: string;
  /**
   * For payment events, caller must provide verified provider confirmation
   * when emitting PAYMENT_VERIFIED_CONFIRMED.
   */
  verifiedProviderEvent?: {
    provider: string;
    providerReference: string;
    verifiedStatus: 'SUCCESS' | 'CONFIRMED' | 'SETTLED' | 'INITIATED' | 'REQUESTED' | 'PENDING' | 'FAILED';
  };
}

export interface NotificationFilterOptions {
  unreadOnly?: boolean;
  category?: NotificationCategory | string;
  priority?: NotificationPriority;
  search?: string;
  page?: number;
  pageSize?: number;
}

export interface CommunicationDeliveryStats {
  totalNotificationsCreated: number;
  unreadNotificationsCount: number;
  totalDeliveryAttempts: number;
  deliveredCount: number;
  sentAcceptedCount: number;
  pendingCount: number;
  failedCount: number;
  suppressedByPreferenceCount: number;
  rateLimitedOrTimedOutCount: number;
  byChannel: Record<NotificationChannel, {
    total: number;
    delivered: number;
    sent: number;
    failed: number;
    suppressed: number;
  }>;
  byCategory: Record<string, number>;
  activeTemplatesCount: number;
  dispatchedAnnouncementsCount: number;
}
