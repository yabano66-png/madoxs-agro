/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 35 — Notifications, Messaging & Communication Management Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * - Centralized multi-channel notification dispatch (IN_APP, EMAIL, SMS, PUSH)
 * - Event-based business notification triggers across Modules 1–34
 * - Strict verification guard for payment notifications (no false success on initiation)
 * - Idempotent deduplication preventing duplicate dispatches on event replay
 * - User communication preferences with mandatory security/transactional protection
 * - Branded template engine with missing-variable safety and secret/token redaction
 * - Honest external provider status reporting (SENT vs DELIVERED) & bounded retry engine
 * - Administrative communication management, delivery analytics & scoped announcements
 */

import crypto from 'node:crypto';
import { MatipRepository } from '../database/in-memory-store.ts';
import type {
  NotificationRecord,
  NotificationChannel,
  NotificationPriority,
  NotificationDeliveryStatus,
  NotificationCategory,
  BusinessNotificationEventType,
  RetryPolicyConfig,
  NotificationDeliveryLog,
  CommunicationTemplate,
  RenderedTemplateOutput,
  UserCommunicationPreferences,
  PlatformAnnouncement,
  DispatchNotificationInput,
  NotificationFilterOptions,
  CommunicationDeliveryStats,
  RoleCode
} from '../types/entities.ts';

// ============================================================
// EXTERNAL CHANNEL PROVIDER INTERFACE & SANDBOX ADAPTER
// ============================================================

export interface ExternalSendRequest {
  channel: NotificationChannel;
  destination: string;
  subject: string;
  bodyText: string;
  bodyHtml?: string;
  recipientPartyId: string;
  notificationId: string;
}

export interface ExternalSendResult {
  accepted: boolean;
  /**
   * Honest status: external gateways usually confirm 'SENT' (accepted for dispatch)
   * rather than 'DELIVERED' until an asynchronous webhook/receipt arrives.
   */
  status: 'SENT' | 'DELIVERED' | 'FAILED' | 'RATE_LIMITED' | 'TIMED_OUT' | 'UNSUPPORTED';
  providerName: string;
  providerMessageId?: string;
  providerResponseCode?: string;
  errorMessage?: string;
}

export interface CommunicationChannelProvider {
  send(request: ExternalSendRequest): ExternalSendResult;
}

/**
 * Safe development/test sandbox provider.
 * Never sends real external emails, SMS, or push notifications.
 * Supports deterministic simulation of failures, timeouts, and rate limits for testing.
 */
export class SandboxCommunicationChannelProvider implements CommunicationChannelProvider {
  public dispatchedMessages: Array<ExternalSendRequest & { result: ExternalSendResult; timestamp: string }> = [];
  private simulatedFailureModes = new Map<string, 'FAIL' | 'TIMEOUT' | 'RATE_LIMIT' | 'UNCONFIGURED'>();
  public simulatedFailures = this.simulatedFailureModes;

  public get sentMessages() {
    return this.dispatchedMessages;
  }

  public simulateFailureForDestination(destinationSubstring: string, mode: 'FAIL' | 'TIMEOUT' | 'RATE_LIMIT' | 'UNCONFIGURED'): void {
    this.simulatedFailureModes.set(destinationSubstring, mode);
  }

  public clearSimulatedFailures(): void {
    this.simulatedFailureModes.clear();
  }

  public send(request: ExternalSendRequest): ExternalSendResult {
    // Check if a failure mode is simulated for this destination
    for (const [pattern, mode] of this.simulatedFailureModes.entries()) {
      if (request.destination.includes(pattern)) {
        const failResult: ExternalSendResult =
          mode === 'TIMEOUT'
            ? {
                accepted: false,
                status: 'TIMED_OUT',
                providerName: `MADOX_${request.channel}_SANDBOX`,
                providerResponseCode: 'ETIMEDOUT',
                errorMessage: 'TIMEOUT: Gateway connection timed out after 10000ms'
              }
            : mode === 'RATE_LIMIT'
            ? {
                accepted: false,
                status: 'RATE_LIMITED',
                providerName: `MADOX_${request.channel}_SANDBOX`,
                providerResponseCode: 'HTTP_429_TOO_MANY_REQUESTS',
                errorMessage: 'RATE_LIMIT: Provider rate limit exceeded for destination'
              }
            : {
                accepted: false,
                status: 'FAILED',
                providerName: `MADOX_${request.channel}_SANDBOX`,
                providerResponseCode: 'SMTP_550_TEMP_FAIL',
                errorMessage: `${mode}: Temporary upstream gateway rejection`
              };
        this.dispatchedMessages.push({ ...request, result: failResult, timestamp: new Date().toISOString() });
        return failResult;
      }
    }

    if (request.channel === 'IN_APP') {
      const res: ExternalSendResult = {
        accepted: true,
        status: 'DELIVERED',
        providerName: 'MADOX_IN_APP_ENGINE',
        providerMessageId: `inapp_${crypto.randomBytes(4).toString('hex')}`,
        providerResponseCode: '200_OK'
      };
      this.dispatchedMessages.push({ ...request, result: res, timestamp: new Date().toISOString() });
      return res;
    }

    if (request.channel === 'PUSH') {
      // Push notifications require a registered push device token
      if (!request.destination || !request.destination.startsWith('push_token_')) {
        const res: ExternalSendResult = {
          accepted: false,
          status: 'UNSUPPORTED',
          providerName: 'MADOX_PUSH_GATEWAY',
          providerResponseCode: 'NO_PUSH_SUBSCRIPTION',
          errorMessage: 'Recipient has no active push device subscription configured'
        };
        this.dispatchedMessages.push({ ...request, result: res, timestamp: new Date().toISOString() });
        return res;
      }
    }

    // Honest status reporting: EMAIL and SMS providers confirm acceptance for sending ('SENT'),
    // not final handset/inbox delivery ('DELIVERED'), until delivery receipt confirmation.
    const res: ExternalSendResult = {
      accepted: true,
      status: 'SENT',
      providerName: request.channel === 'EMAIL' ? 'MADOX_SMTP_SANDBOX' : 'MADOX_SMS_SANDBOX',
      providerMessageId: `msg_${request.channel.toLowerCase()}_${crypto.randomBytes(5).toString('hex')}`,
      providerResponseCode: '250_ACCEPTED_FOR_DELIVERY'
    };
    this.dispatchedMessages.push({ ...request, result: res, timestamp: new Date().toISOString() });
    return res;
  }
}

// ============================================================
// MANDATORY EVENT & SENSITIVE KEY CONSTANTS
// ============================================================

export const MANDATORY_SECURITY_AND_TRANSACTIONAL_EVENTS = new Set<string>([
  'ACCOUNT_VERIFIED',
  'USER_REGISTERED',
  'OTP_VERIFICATION_SENT',
  'PASSWORD_RESET_REQUESTED',
  'PASSWORD_CHANGED',
  'ROLE_ACCESS_CHANGED',
  'SECURITY_LOCKOUT_ALERT',
  'SECURITY_NEW_DEVICE_LOGIN',
  'ORDER_CONFIRMED',
  'PAYMENT_VERIFIED_CONFIRMED',
  'PAYMENT_FAILED_ALERT',
  'SETTLEMENT_OBLIGATION_SETTLED',
  'SETTLEMENT_RELEASED'
]);

const SENSITIVE_VARIABLE_KEYS = [
  'password',
  'passwordhash',
  'salt',
  'token',
  'accesstoken',
  'sessiontoken',
  'resettoken',
  'secret',
  'secretkey',
  'apikey',
  'privatekey',
  'cvv',
  'pin',
  'authorization'
];

export class NotificationCommunicationService {
  private readonly repo: MatipRepository;
  private readonly provider: CommunicationChannelProvider;
  private readonly retryPolicy: RetryPolicyConfig;
  private readonly rateLimitWindow = new Map<string, { count: number; windowStartMs: number }>();

  constructor(
    repo: MatipRepository,
    provider?: CommunicationChannelProvider,
    retryPolicy?: Partial<RetryPolicyConfig>
  ) {
    this.repo = repo;
    this.provider = provider || new SandboxCommunicationChannelProvider();
    this.retryPolicy = {
      maxRetries: retryPolicy?.maxRetries ?? 3,
      baseDelayMs: retryPolicy?.baseDelayMs ?? 5000,
      backoffMultiplier: retryPolicy?.backoffMultiplier ?? 2.0,
      providerTimeoutMs: retryPolicy?.providerTimeoutMs ?? 10000,
      rateLimitPerMinute: retryPolicy?.rateLimitPerMinute ?? 60
    };
  }

  public getProvider(): CommunicationChannelProvider {
    return this.provider;
  }

  // ============================================================
  // AUTH CONTEXT & SECURITY HELPERS
  // ============================================================

  private extractContext(authContext: any): {
    partyId: string;
    userId?: string;
    roles: RoleCode[];
    organizationId?: string;
    projectId?: string;
  } {
    if (!authContext) {
      throw new Error('Authentication required for notification operations.');
    }
    const partyId =
      authContext.partyId ||
      authContext.party?.partyId ||
      authContext.user?.partyId ||
      authContext.session?.partyId;
    if (!partyId) {
      throw new Error('Authentication required: Unable to resolve authenticated party identity.');
    }
    const userId = authContext.userId || authContext.user?.userId || authContext.session?.userId;
    const roles: RoleCode[] = Array.isArray(authContext.roles) ? authContext.roles : [];
    const organizationId =
      authContext.organizationId ||
      authContext.organization?.organizationId ||
      authContext.session?.activeOrganizationId ||
      authContext.user?.organizationId;
    const projectId =
      authContext.projectId ||
      authContext.project?.projectId ||
      authContext.session?.projectId;

    return { partyId, userId, roles, organizationId, projectId };
  }

  /**
   * Masks email addresses and phone numbers in delivery logs to protect PII.
   */
  public maskDestination(destination: string, channel: NotificationChannel): string {
    if (!destination) return 'in-app-inbox';
    if (channel === 'IN_APP') return `inbox:${destination}`;
    if (destination.includes('@')) {
      const [local, domain] = destination.split('@');
      const maskedLocal = local.length <= 2 ? `${local[0] || '*'}*` : `${local.slice(0, 2)}***`;
      return `${maskedLocal}@${domain}`;
    }
    if (destination.length > 6) {
      return `${destination.slice(0, 4)}****${destination.slice(-3)}`;
    }
    return '***';
  }

  /**
   * Scrubs any accidentally passed secret or token values from variables and logs.
   */
  public sanitizeAndRedactVariables(variables: Record<string, any> = {}): {
    sanitized: Record<string, string>;
    redactedKeys: string[];
  } {
    const sanitized: Record<string, string> = {};
    const redactedKeys: string[] = [];

    for (const [key, rawValue] of Object.entries(variables)) {
      const lowerKey = key.toLowerCase();
      const isSensitiveKey = SENSITIVE_VARIABLE_KEYS.some(sk => lowerKey.includes(sk));
      if (isSensitiveKey) {
        sanitized[key] = '[REDACTED]';
        redactedKeys.push(key);
        continue;
      }

      const strVal = rawValue === null || rawValue === undefined ? '' : String(rawValue);
      // Redact bearer tokens or raw password patterns in values
      if (/Bearer\s+[A-Za-z0-9\-._~+/]+=*/i.test(strVal) || /sk_live_[A-Za-z0-9]+/i.test(strVal)) {
        sanitized[key] = '[REDACTED]';
        redactedKeys.push(key);
      } else {
        sanitized[key] = strVal;
      }
    }

    return { sanitized, redactedKeys };
  }

  /**
   * Ensures destination routes are strictly internal paths to prevent open-redirect attacks.
   */
  public sanitizeDestinationRoute(route?: string): string | undefined {
    if (!route) return undefined;
    const trimmed = route.trim();
    if (!trimmed.startsWith('/') || trimmed.startsWith('//') || /^https?:/i.test(trimmed)) {
      return '/dashboard';
    }
    return trimmed;
  }

  // ============================================================
  // PHASE 6: TEMPLATE ENGINE & RENDERING
  // ============================================================

  public renderTemplate(
    templateCode: string,
    variables: Record<string, any> = {}
  ): RenderedTemplateOutput {
    const tpl = this.repo.getCommunicationTemplate(templateCode);
    if (!tpl) {
      throw new Error(`Communication template '${templateCode}' not found.`);
    }
    if (!tpl.isActive) {
      throw new Error(`Communication template '${templateCode}' is currently inactive.`);
    }

    const { sanitized, redactedKeys } = this.sanitizeAndRedactVariables(variables);
    const missingVariables: string[] = [];

    for (const reqVar of tpl.requiredVariables) {
      if (sanitized[reqVar] === undefined || sanitized[reqVar] === '') {
        missingVariables.push(reqVar);
        sanitized[reqVar] = '[Not Provided]';
      }
    }

    const interpolate = (text: string): string => {
      return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, varName) => {
        if (sanitized[varName] !== undefined && sanitized[varName] !== '') {
          return this.escapeHtml(sanitized[varName]);
        }
        if (!missingVariables.includes(varName)) {
          missingVariables.push(varName);
        }
        return '[Not Provided]';
      });
    };

    const subject = interpolate(tpl.subjectTemplate);
    const bodyText = interpolate(tpl.bodyTextTemplate);
    const bodyHtml = tpl.bodyHtmlTemplate
      ? interpolate(tpl.bodyHtmlTemplate)
      : this.wrapInMadoxEmailLayout(subject, bodyText, tpl.category);

    return {
      templateCode: tpl.templateCode,
      subject,
      bodyText,
      bodyHtml,
      missingVariables,
      redactedKeys
    };
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private wrapInMadoxEmailLayout(subject: string, bodyText: string, category: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin:0;padding:24px;background-color:#F7F6F0;font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif;color:#101828;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FFFFFF;border-radius:12px;border:1px solid #E4E7EC;overflow:hidden;">
    <tr>
      <td style="background:#123C32;padding:20px 24px;color:#FFFFFF;">
        <strong style="font-size:16px;letter-spacing:0.04em;">MADOX AGRICULTURAL INFRASTRUCTURE</strong>
        <div style="font-size:11px;color:#D9A441;text-transform:uppercase;margin-top:4px;">${category.replace(/_/g, ' ')}</div>
      </td>
    </tr>
    <tr>
      <td style="padding:24px;line-height:1.6;font-size:14px;color:#344054;">
        <h2 style="margin:0 0 12px 0;font-size:18px;color:#123C32;">${subject}</h2>
        <p style="margin:0 0 16px 0;">${bodyText}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 24px;background:#F9FAFB;border-top:1px solid #E4E7EC;font-size:12px;color:#667085;">
        Madox Consulting Ltd &bull; Authoritative Agricultural Transaction &amp; Intelligence Platform (MAIP)
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  // ============================================================
  // PHASE 5: USER COMMUNICATION PREFERENCES
  // ============================================================

  public getUserPreferences(partyId: string, authContext?: any): UserCommunicationPreferences {
    if (authContext) {
      const ctx = this.extractContext(authContext);
      const isAdmin = ctx.roles.includes('MADOX_ADMIN') || ctx.roles.includes('CUSTOMER_CARE');
      if (!isAdmin && ctx.partyId !== partyId && ctx.userId !== partyId) {
        throw new Error('Access denied: You can only view your own communication preferences.');
      }
    }

    const stored = this.repo.getUserCommunicationPreferences(partyId);
    if (stored) {
      return {
        ...stored,
        transactionAlerts: true // Mandatory invariant
      };
    }

    const defaults: UserCommunicationPreferences = {
      partyId,
      inAppAlerts: true,
      emailAlerts: true,
      smsAlerts: true,
      pushAlerts: false,
      marketPriceUpdates: true,
      transactionAlerts: true,
      marketingAndAnnouncements: true,
      complianceReminders: true,
      logisticsAndOrderAlerts: true,
      agricultureAndWarehouseAlerts: true,
      supportAndIntelligenceAlerts: true,
      digestFrequency: 'IMMEDIATE',
      disabledCategories: [],
      updatedAt: new Date().toISOString()
    };
    return defaults;
  }

  public updateUserPreferences(
    partyId: string,
    updates: Partial<UserCommunicationPreferences>,
    authContext: any
  ): UserCommunicationPreferences {
    const ctx = this.extractContext(authContext);
    const isAdmin = ctx.roles.includes('MADOX_ADMIN');
    if (!isAdmin && ctx.partyId !== partyId && ctx.userId !== partyId) {
      throw new Error('Access denied: You cannot modify communication preferences for another user.');
    }

    const current = this.getUserPreferences(partyId);
    const now = new Date().toISOString();

    // Enforce rule: ACCOUNT_SECURITY cannot be added to disabledCategories,
    // and critical transactionAlerts cannot be disabled.
    const requestedDisabled = Array.isArray(updates.disabledCategories)
      ? updates.disabledCategories.filter(cat => cat !== 'ACCOUNT_SECURITY')
      : current.disabledCategories;

    const updated: UserCommunicationPreferences = {
      ...current,
      partyId,
      userId: current.userId || ctx.userId,
      inAppAlerts: updates.inAppAlerts !== undefined ? Boolean(updates.inAppAlerts) : current.inAppAlerts,
      emailAlerts: updates.emailAlerts !== undefined ? Boolean(updates.emailAlerts) : current.emailAlerts,
      smsAlerts: updates.smsAlerts !== undefined ? Boolean(updates.smsAlerts) : current.smsAlerts,
      pushAlerts: updates.pushAlerts !== undefined ? Boolean(updates.pushAlerts) : current.pushAlerts,
      marketPriceUpdates: updates.marketPriceUpdates !== undefined ? Boolean(updates.marketPriceUpdates) : current.marketPriceUpdates,
      transactionAlerts: true, // Always true for required transactional & security integrity
      marketingAndAnnouncements:
        updates.marketingAndAnnouncements !== undefined
          ? Boolean(updates.marketingAndAnnouncements)
          : current.marketingAndAnnouncements,
      complianceReminders:
        updates.complianceReminders !== undefined
          ? Boolean(updates.complianceReminders)
          : current.complianceReminders,
      logisticsAndOrderAlerts:
        updates.logisticsAndOrderAlerts !== undefined
          ? Boolean(updates.logisticsAndOrderAlerts)
          : current.logisticsAndOrderAlerts,
      agricultureAndWarehouseAlerts:
        updates.agricultureAndWarehouseAlerts !== undefined
          ? Boolean(updates.agricultureAndWarehouseAlerts)
          : current.agricultureAndWarehouseAlerts,
      supportAndIntelligenceAlerts:
        updates.supportAndIntelligenceAlerts !== undefined
          ? Boolean(updates.supportAndIntelligenceAlerts)
          : current.supportAndIntelligenceAlerts,
      digestFrequency: updates.digestFrequency || current.digestFrequency,
      disabledCategories: requestedDisabled,
      unsubscribedFromMarketingAt:
        updates.marketingAndAnnouncements === false
          ? now
          : updates.marketingAndAnnouncements === true
          ? undefined
          : current.unsubscribedFromMarketingAt,
      updatedAt: now
    };

    return this.repo.saveUserCommunicationPreferences(updated);
  }

  /**
   * Evaluates whether a given category & channel is allowed for the recipient.
   * Critical security and mandatory transactional events ALWAYS bypass optional opt-outs.
   */
  public isChannelPermittedByPreferences(
    prefs: UserCommunicationPreferences,
    category: NotificationCategory,
    eventType: BusinessNotificationEventType,
    channel: NotificationChannel,
    isMandatory: boolean,
    isMarketing: boolean = false
  ): boolean {
    // 1. Critical security or mandatory transactional events cannot be suppressed
    if (
      isMandatory ||
      category === 'ACCOUNT_SECURITY' ||
      MANDATORY_SECURITY_AND_TRANSACTIONAL_EVENTS.has(eventType)
    ) {
      if (channel === 'PUSH' && !prefs.pushAlerts) return false;
      return true;
    }

    // 2. Marketing / promotional opt-out check
    if (isMarketing || eventType === 'MARKETING_BULLETIN') {
      if (!prefs.marketingAndAnnouncements) return false;
    }

    // 3. Explicit disabled categories check
    if (prefs.disabledCategories && prefs.disabledCategories.includes(category)) {
      return false;
    }

    // 4. Category-specific toggle checks
    if (category === 'PLATFORM_ANNOUNCEMENT' && isMarketing && !prefs.marketingAndAnnouncements) {
      return false;
    }
    if (category === 'DOCUMENTS_COMPLIANCE_APPROVALS' && !prefs.complianceReminders) {
      return false;
    }
    if (
      (category === 'QUALITY_LOGISTICS_DELIVERY' || category === 'MARKETPLACE_PROCUREMENT') &&
      !prefs.logisticsAndOrderAlerts
    ) {
      return false;
    }
    if (
      (category === 'AGRICULTURE_PRODUCTION' || category === 'WAREHOUSE_INVENTORY') &&
      !prefs.agricultureAndWarehouseAlerts
    ) {
      return false;
    }
    if (category === 'CUSTOMER_CARE_INTELLIGENCE' && !prefs.supportAndIntelligenceAlerts) {
      return false;
    }

    // 5. Channel-level toggles
    if (channel === 'IN_APP') return prefs.inAppAlerts;
    if (channel === 'EMAIL') return prefs.emailAlerts;
    if (channel === 'SMS') return prefs.smsAlerts;
    if (channel === 'PUSH') return prefs.pushAlerts;

    return true;
  }

  // ============================================================
  // PHASE 2, 3 & 8: CENTRALIZED NOTIFICATION DISPATCH & DELIVERY
  // ============================================================

  private resolveEventDefaults(eventType: string, entityTable?: string): {
    category: NotificationCategory;
    subjectTemplate: string;
    bodyTextTemplate: string;
    defaultRoute: string;
    defaultChannels: NotificationChannel[];
  } {
    switch (eventType) {
      case 'ACCOUNT_VERIFIED':
      case 'USER_REGISTERED':
      case 'OTP_VERIFICATION_SENT':
      case 'PASSWORD_RESET_REQUESTED':
      case 'PASSWORD_CHANGED':
      case 'ROLE_ACCESS_CHANGED':
      case 'SECURITY_LOCKOUT_ALERT':
      case 'SECURITY_NEW_DEVICE_LOGIN':
        return {
          category: 'ACCOUNT_SECURITY',
          subjectTemplate: `Security Alert: ${eventType.replace(/_/g, ' ')}`,
          bodyTextTemplate: `Security event (${eventType}) recorded for your Madox account. Device: {{deviceSummary}}, IP: {{ipAddress}}.`,
          defaultRoute: '/profile',
          defaultChannels: ['IN_APP', 'EMAIL', 'SMS']
        };
      case 'HARVEST_RECORDED':
      case 'FIELD_VISIT_SCHEDULED':
      case 'CROP_CYCLE_UPDATED':
        return {
          category: 'AGRICULTURE_PRODUCTION',
          subjectTemplate: `Agricultural Update: ${eventType.replace(/_/g, ' ')} ({{lotNumber}})`,
          bodyTextTemplate: `Harvest/production record {{lotNumber}} ({{netWeightKg}} kg of {{commodityName}}) logged at {{warehouseName}}.`,
          defaultRoute: entityTable === 'commodity_lots' ? '/inventory' : '/dashboard#production',
          defaultChannels: ['IN_APP', 'EMAIL', 'SMS']
        };
      case 'ORDER_CREATED':
      case 'ORDER_CONFIRMED':
      case 'PROCUREMENT_OFFER_SUBMITTED':
        return {
          category: 'MARKETPLACE_PROCUREMENT',
          subjectTemplate: `Order Update: {{orderNumber}} ({{commodityName}})`,
          bodyTextTemplate: `Order {{orderNumber}} for {{quantityKg}} kg of {{commodityName}} ({{currency}} {{totalAmount}}) has been processed.`,
          defaultRoute: '/orders',
          defaultChannels: ['IN_APP', 'EMAIL', 'SMS']
        };
      case 'WAREHOUSE_RECEIPT_ISSUED':
      case 'LOW_STOCK_WARNING':
      case 'LOW_STOCK_ALERT':
        return {
          category: 'WAREHOUSE_INVENTORY',
          subjectTemplate: `Warehouse Receipt & Inventory Notice: {{receiptNumber}}`,
          bodyTextTemplate: `Warehouse receipt {{receiptNumber}} issued for {{netWeightKg}} kg of {{commodityName}} ({{grade}}) at {{warehouseName}}.`,
          defaultRoute: '/inventory',
          defaultChannels: ['IN_APP', 'EMAIL', 'SMS']
        };
      case 'QUALITY_INSPECTION_PASSED':
      case 'QUALITY_INSPECTION_FAILED':
      case 'SHIPMENT_DISPATCHED':
      case 'DELIVERY_STATUS_CHANGED':
      case 'POD_CONFIRMED':
        return {
          category: 'QUALITY_LOGISTICS_DELIVERY',
          subjectTemplate: `Quality & Logistics Update: ${eventType.replace(/_/g, ' ')}`,
          bodyTextTemplate: `Operational update (${eventType}): Lot {{lotNumber}} / Waybill {{waybillNumber}} — Grade {{grade}} (Moisture: {{moisturePct}}%).`,
          defaultRoute: eventType.startsWith('QUALITY') ? '/quality' : '/logistics',
          defaultChannels: ['IN_APP', 'EMAIL', 'SMS']
        };
      case 'PAYMENT_INITIATED':
      case 'PAYMENT_VERIFIED_CONFIRMED':
      case 'PAYMENT_FAILED_ALERT':
      case 'SETTLEMENT_OBLIGATION_SETTLED':
      case 'SETTLEMENT_RELEASED':
      case 'FINANCING_DECISION_ISSUED':
        return {
          category: 'PAYMENTS_FINANCE',
          subjectTemplate:
            eventType === 'PAYMENT_VERIFIED_CONFIRMED'
              ? `Payment Confirmed: {{currency}} {{amount}} (Ref: {{paymentReference}})`
              : `Financial Update: ${eventType.replace(/_/g, ' ')}`,
          bodyTextTemplate:
            eventType === 'PAYMENT_VERIFIED_CONFIRMED'
              ? `Payment of {{currency}} {{amount}} (Ref: {{paymentReference}}) for Order {{orderNumber}} has been verified via provider reference {{providerReference}}.`
              : `Financial notification (${eventType}) for reference {{paymentReference}}.`,
          defaultRoute: '/payments',
          defaultChannels: ['IN_APP', 'EMAIL', 'SMS']
        };
      case 'DOCUMENT_REVIEW_DECISION':
      case 'DOCUMENT_REJECTED':
      case 'DOCUMENT_EXPIRING_REMINDER':
      case 'APPROVAL_DECISION_RECORDED':
        return {
          category: 'DOCUMENTS_COMPLIANCE_APPROVALS',
          subjectTemplate: `Compliance & Approvals: ${eventType.replace(/_/g, ' ')} ({{documentTitle}})`,
          bodyTextTemplate: `Compliance update for {{documentTitle}}: {{complianceReason}} {{decision}} {{notes}}.`,
          defaultRoute: '/approvals',
          defaultChannels: ['IN_APP', 'EMAIL']
        };
      case 'SUPPORT_TICKET_CREATED':
      case 'SUPPORT_TICKET_RESPONSE':
      case 'INTELLIGENCE_HIGH_RISK_ALERT':
        return {
          category: 'CUSTOMER_CARE_INTELLIGENCE',
          subjectTemplate: `Customer Care & Intelligence: ${eventType.replace(/_/g, ' ')}`,
          bodyTextTemplate: `Support / intelligence update recorded.`,
          defaultRoute: '/support',
          defaultChannels: ['IN_APP', 'EMAIL']
        };
      default:
        return {
          category: 'PLATFORM_ANNOUNCEMENT',
          subjectTemplate: `Madox Platform Notification: ${eventType}`,
          bodyTextTemplate: `Notification for event ${eventType}.`,
          defaultRoute: '/dashboard',
          defaultChannels: ['IN_APP', 'EMAIL']
        };
    }
  }

  public dispatchNotification(input: DispatchNotificationInput & Record<string, any>, authContext?: any): {
    notification?: NotificationRecord;
    deliveryLogs: NotificationDeliveryLog[];
    deduplicated: boolean;
    suppressedByPreferences: boolean;
  } {
    // SECURITY: When invoked with a caller context, enforce dispatch authorization (never ignore it).
    if (authContext) {
      const roles: string[] = authContext.roles || authContext.user?.roles || [];
      if (!roles.some(r => ['MADOX_ADMIN', 'CUSTOMER_CARE'].includes(r))) {
        throw new Error('Access Denied: Only authorized administrators or customer care may dispatch notifications.');
      }
    }
    if (!input.recipientPartyId) {
      throw new Error('Recipient partyId is required to dispatch a notification.');
    }

    const eventType = (input.eventType || 'SYSTEM_ANNOUNCEMENT') as BusinessNotificationEventType;
    const defaults = this.resolveEventDefaults(eventType, input.entityTable);
    const category: NotificationCategory = input.category || defaults.category;

    // PHASE 3 STRICT GUARD: Never emit PAYMENT_VERIFIED_CONFIRMED merely because a payment was initiated or requested.
    if (eventType === 'PAYMENT_VERIFIED_CONFIRMED') {
      const explicitPaymentStatus = input.paymentStatus || input.verifiedProviderEvent?.verifiedStatus;
      const explicitPaymentVerified = input.paymentVerified;

      if (explicitPaymentVerified === false) {
        throw new Error(
          `Epistemic Guard Violation: Cannot send PAYMENT_VERIFIED_CONFIRMED notification without verified provider confirmation (status: '${
            explicitPaymentStatus || 'INITIATED'
          }').`
        );
      }

      if (
        explicitPaymentStatus &&
        !['VERIFIED', 'SUCCESS', 'CONFIRMED', 'SETTLED'].includes(String(explicitPaymentStatus).toUpperCase())
      ) {
        throw new Error(
          `Epistemic Guard Violation: Cannot send PAYMENT_VERIFIED_CONFIRMED when payment status is '${explicitPaymentStatus}'. Payment notifications require verified provider confirmation.`
        );
      }

      let isVerifiedInRepo = false;
      if (input.entityId) {
        const tx = this.repo.getPaymentTransaction(input.entityId);
        if (tx && tx.status === 'SUCCESS') {
          isVerifiedInRepo = true;
        }
      }

      const isVerifiedByPayload =
        explicitPaymentVerified === true ||
        explicitPaymentStatus === 'VERIFIED' ||
        explicitPaymentStatus === 'SUCCESS' ||
        explicitPaymentStatus === 'CONFIRMED' ||
        explicitPaymentStatus === 'SETTLED';

      if (!isVerifiedByPayload && !isVerifiedInRepo) {
        throw new Error(
          `Epistemic Guard Violation: Cannot send PAYMENT_VERIFIED_CONFIRMED notification without verified provider confirmation for unverified payment state '${
            explicitPaymentStatus || 'INITIATED_OR_REQUESTED'
          }'.`
        );
      }
    }

    // PHASE 3 & 8 IDEMPOTENCY GUARD: Prevent duplicate notifications on event retry/replay
    const computedIdempotencyKey =
      input.idempotencyKey ||
      (input.entityTable && input.entityId
        ? `${eventType}:${input.recipientPartyId}:${input.entityTable}:${input.entityId}`
        : undefined);

    if (computedIdempotencyKey) {
      const existingForParty = this.repo.getNotificationsForParty(input.recipientPartyId);
      const duplicate = existingForParty.find(n => n.idempotencyKey === computedIdempotencyKey);
      if (duplicate) {
        const existingLogs = this.repo.getDeliveryLogsForNotification(duplicate.notificationId);
        return {
          notification: duplicate,
          deliveryLogs: existingLogs,
          deduplicated: true,
          suppressedByPreferences: false
        };
      }
    }

    const rawVars = input.templateVariables || input.variables || {};
    const { sanitized } = this.sanitizeAndRedactVariables(rawVars);

    const interpolateText = (text: string): string => {
      return text.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, varName) => {
        if (sanitized[varName] !== undefined && sanitized[varName] !== '') {
          return sanitized[varName];
        }
        return '[Not Provided]';
      });
    };

    // Resolve template if templateCode provided, else use inline title/message or event defaults
    let resolvedTitle = input.title ? interpolateText(input.title) : '';
    let resolvedMessage = input.message ? interpolateText(input.message) : '';
    let resolvedHtml: string | undefined;

    if (input.templateCode) {
      const rendered = this.renderTemplate(input.templateCode, rawVars);
      if (!resolvedTitle) resolvedTitle = rendered.subject;
      if (!resolvedMessage) resolvedMessage = rendered.bodyText;
      resolvedHtml = rendered.bodyHtml;
    } else if (!resolvedTitle || !resolvedMessage) {
      if (!resolvedTitle) resolvedTitle = interpolateText(defaults.subjectTemplate);
      if (!resolvedMessage) resolvedMessage = interpolateText(defaults.bodyTextTemplate);
      resolvedHtml = this.wrapInMadoxEmailLayout(resolvedTitle, resolvedMessage, category);
    }

    // Redact any accidental raw bearer token or password in raw message
    resolvedMessage = resolvedMessage.replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, '[REDACTED_TOKEN]');

    const isMandatory =
      input.isMandatory ??
      (category === 'ACCOUNT_SECURITY' ||
        MANDATORY_SECURITY_AND_TRANSACTIONAL_EVENTS.has(eventType));

    const channels: NotificationChannel[] =
      input.channels && input.channels.length > 0 ? input.channels : defaults.defaultChannels;

    const now = new Date().toISOString();
    const notificationId = `notif_${crypto.randomBytes(6).toString('hex')}`;
    const destinationRoute = this.sanitizeDestinationRoute(input.destinationRoute || defaults.defaultRoute);

    const notification: NotificationRecord = {
      id: notificationId,
      notificationId,
      recipientPartyId: input.recipientPartyId,
      recipientUserId: input.recipientUserId,
      organizationId: input.organizationId,
      projectId: input.projectId,
      category,
      eventType,
      priority: input.priority || (isMandatory ? 'HIGH' : 'NORMAL'),
      title: resolvedTitle,
      message: resolvedMessage,
      entityTable: input.entityTable,
      entityId: input.entityId,
      destinationRoute,
      isRead: false,
      isMandatory,
      isAnnouncement: Boolean(input.isAnnouncement),
      idempotencyKey: computedIdempotencyKey,
      channels,
      channel: channels[0] || 'IN_APP',
      deliveryStatus: 'PENDING',
      createdAt: now,
      updatedAt: now
    } as any;

    // Resolve recipient preferences and contact details
    const prefs = this.getUserPreferences(input.recipientPartyId);
    const party = this.repo.getParty(input.recipientPartyId);
    const isMarketing = eventType === 'MARKETING_BULLETIN';

    const inAppPermitted = this.isChannelPermittedByPreferences(
      prefs,
      category,
      eventType,
      'IN_APP',
      isMandatory,
      isMarketing
    );

    const deliveryLogs: NotificationDeliveryLog[] = [];

    for (const channel of channels) {
      const permitted = this.isChannelPermittedByPreferences(
        prefs,
        category,
        eventType,
        channel,
        isMandatory,
        isMarketing
      );

      const destination = this.resolveChannelDestination(channel, input.recipientPartyId, party);
      const deliveryId = `dlv_${crypto.randomBytes(6).toString('hex')}`;
      const maskedDest = this.maskDestination(destination, channel);

      if (!permitted) {
        const suppressedLog: NotificationDeliveryLog = {
          id: deliveryId,
          deliveryId,
          notificationId,
          recipientPartyId: input.recipientPartyId,
          organizationId: input.organizationId,
          channel,
          category,
          eventType,
          destinationMasked: maskedDest,
          recipientAddress: maskedDest,
          templateCode: input.templateCode,
          status: 'SUPPRESSED_BY_PREFERENCE',
          attemptCount: 0,
          maxRetries: this.retryPolicy.maxRetries,
          providerName: `MADOX_${channel}_PREFERENCE_FILTER`,
          providerResponseCode: 'OPT_OUT_SUPPRESSED',
          createdAt: now,
          updatedAt: now
        } as any;
        this.repo.saveNotificationDeliveryLog(suppressedLog);
        deliveryLogs.push(suppressedLog);
        continue;
      }

      // Check rate limit for recipient on external channels
      if (channel !== 'IN_APP' && !this.checkRateLimit(`${input.recipientPartyId}:${channel}`)) {
        const rateLimitedLog: NotificationDeliveryLog = {
          id: deliveryId,
          deliveryId,
          notificationId,
          recipientPartyId: input.recipientPartyId,
          organizationId: input.organizationId,
          channel,
          category,
          eventType,
          destinationMasked: maskedDest,
          recipientAddress: maskedDest,
          templateCode: input.templateCode,
          status: 'RETRY_SCHEDULED' as any,
          attemptCount: 1,
          maxRetries: this.retryPolicy.maxRetries,
          nextRetryAt: new Date(Date.now() + this.retryPolicy.baseDelayMs).toISOString(),
          providerName: `MADOX_${channel}_RATE_LIMITER`,
          providerResponseCode: '429_RATE_LIMIT',
          errorMessage: 'RATE_LIMIT: Recipient channel rate limit exceeded; queued for bounded retry',
          lastError: 'RATE_LIMIT: Recipient channel rate limit exceeded; queued for bounded retry',
          failedAt: now,
          createdAt: now,
          updatedAt: now
        } as any;
        this.repo.saveNotificationDeliveryLog(rateLimitedLog);
        deliveryLogs.push(rateLimitedLog);
        continue;
      }

      // Execute channel delivery via provider
      const sendResult = this.provider.send({
        channel,
        destination,
        subject: resolvedTitle,
        bodyText: resolvedMessage,
        bodyHtml: resolvedHtml,
        recipientPartyId: input.recipientPartyId,
        notificationId
      });

      const isFailure =
        sendResult.status === 'FAILED' ||
        sendResult.status === 'TIMED_OUT' ||
        sendResult.status === 'RATE_LIMITED';

      const canRetry = isFailure && 1 < this.retryPolicy.maxRetries;
      const nextRetryAt = canRetry
        ? new Date(Date.now() + this.retryPolicy.baseDelayMs).toISOString()
        : undefined;

      const mappedStatus = isFailure
        ? (canRetry ? 'RETRY_SCHEDULED' : 'FAILED')
        : sendResult.status;

      const log: NotificationDeliveryLog = {
        id: deliveryId,
        deliveryId,
        notificationId,
        recipientPartyId: input.recipientPartyId,
        organizationId: input.organizationId,
        channel,
        category,
        eventType,
        destinationMasked: maskedDest,
        recipientAddress: maskedDest,
        templateCode: input.templateCode,
        status: mappedStatus as any,
        attemptCount: 1,
        maxRetries: this.retryPolicy.maxRetries,
        nextRetryAt,
        providerName: sendResult.providerName,
        providerMessageId: sendResult.providerMessageId,
        providerResponseCode: sendResult.providerResponseCode,
        errorMessage: sendResult.errorMessage,
        lastError: sendResult.errorMessage,
        sentAt: sendResult.status === 'SENT' || sendResult.status === 'DELIVERED' ? now : undefined,
        deliveredAt: sendResult.status === 'DELIVERED' ? now : undefined,
        failedAt: isFailure ? now : undefined,
        createdAt: now,
        updatedAt: now
      } as any;

      this.repo.saveNotificationDeliveryLog(log);
      deliveryLogs.push(log);
    }

    const allSuppressed =
      deliveryLogs.length > 0 && deliveryLogs.every(l => l.status === 'SUPPRESSED_BY_PREFERENCE');

    if (allSuppressed && !isMandatory) {
      return {
        notification: undefined,
        deliveryLogs,
        deduplicated: false,
        suppressedByPreferences: true
      };
    }

    // Summarize overall notification delivery status
    if (deliveryLogs.some(l => l.status === 'DELIVERED')) {
      notification.deliveryStatus = 'DELIVERED';
    } else if (deliveryLogs.some(l => l.status === 'SENT')) {
      notification.deliveryStatus = 'SENT';
    } else if (allSuppressed) {
      notification.deliveryStatus = 'SUPPRESSED_BY_PREFERENCE';
    } else if (deliveryLogs.some(l => (l.status as string) === 'FAILED' || (l.status as string) === 'RETRY_SCHEDULED' || l.status === 'TIMED_OUT' || l.status === 'RATE_LIMITED')) {
      notification.deliveryStatus = 'FAILED';
    }

    // Save notification to repository if IN_APP is permitted or if it is mandatory
    if (inAppPermitted || isMandatory || channels.includes('EMAIL') || channels.includes('SMS')) {
      this.repo.saveNotification(notification);
    }

    return {
      notification,
      deliveryLogs,
      deduplicated: false,
      suppressedByPreferences: false
    };
  }

  private resolveChannelDestination(
    channel: NotificationChannel,
    recipientPartyId: string,
    party?: any
  ): string {
    if (channel === 'IN_APP') return recipientPartyId;
    if (channel === 'EMAIL') {
      return party?.email || `${recipientPartyId}@madox.ng`;
    }
    if (channel === 'SMS') {
      return party?.phoneNumber || '+2348000000000';
    }
    if (channel === 'PUSH') {
      return (party as any)?.pushDeviceToken || '';
    }
    return recipientPartyId;
  }

  private checkRateLimit(key: string): boolean {
    const now = Date.now();
    const entry = this.rateLimitWindow.get(key);
    if (!entry || now - entry.windowStartMs > 60_000) {
      this.rateLimitWindow.set(key, { count: 1, windowStartMs: now });
      return true;
    }
    if (entry.count >= this.retryPolicy.rateLimitPerMinute) {
      return false;
    }
    entry.count += 1;
    return true;
  }

  /**
   * Confirms final delivery when an external SMS/Email gateway sends a delivery receipt webhook.
   * Transitions status from 'SENT' (accepted for sending) to 'DELIVERED'.
   */
  public confirmExternalDeliveryReceipt(deliveryId: string, _authContextOrProviderId?: any): NotificationDeliveryLog {
    const log = this.repo.getNotificationDeliveryLog(deliveryId);
    if (!log) {
      throw new Error(`Delivery log '${deliveryId}' not found.`);
    }
    const now = new Date().toISOString();
    log.status = 'DELIVERED';
    log.deliveredAt = now;
    log.updatedAt = now;
    if (typeof _authContextOrProviderId === 'string') {
      log.providerMessageId = _authContextOrProviderId;
    }
    log.providerResponseCode = '200_DELIVERY_RECEIPT_CONFIRMED';
    this.repo.saveNotificationDeliveryLog(log);

    const notif = this.repo.getNotification(log.notificationId);
    if (notif) {
      notif.deliveryStatus = 'DELIVERED';
      notif.updatedAt = now;
      this.repo.updateNotification(notif);
    }

    return log;
  }

  /**
   * PHASE 8: Bounded Retry for Failed, Timed-Out, or Rate-Limited Deliveries.
   * Strictly enforces maxRetries to prevent infinite retry loops.
   */
  public retryFailedDelivery(deliveryId: string, authContext: any): NotificationDeliveryLog {
    const ctx = this.extractContext(authContext);
    if (!ctx.roles.includes('MADOX_ADMIN') && !ctx.roles.includes('CUSTOMER_CARE')) {
      throw new Error('Access denied: Only administrators or authorized support staff can retry failed deliveries.');
    }

    const log = this.repo.getNotificationDeliveryLog(deliveryId);
    if (!log) {
      throw new Error(`Delivery log '${deliveryId}' not found.`);
    }

    if (log.status === 'DELIVERED' || log.status === 'SENT') {
      throw new Error(`Delivery '${deliveryId}' is already in status '${log.status}' and does not require retry.`);
    }

    if (log.attemptCount >= log.maxRetries) {
      throw new Error(
        `Maximum retry limit (${log.maxRetries}) reached: Delivery '${deliveryId}' has already exhausted ${log.attemptCount}/${log.maxRetries} attempts.`
      );
    }

    const notif = this.repo.getNotification(log.notificationId);
    const party = this.repo.getParty(log.recipientPartyId);
    const destination = this.resolveChannelDestination(log.channel, log.recipientPartyId, party);

    const attemptNumber = log.attemptCount + 1;
    const now = new Date().toISOString();

    const sendResult = this.provider.send({
      channel: log.channel,
      destination,
      subject: notif?.title || 'Retry Notification',
      bodyText: notif?.message || '',
      recipientPartyId: log.recipientPartyId,
      notificationId: log.notificationId
    });

    const isFailure =
      sendResult.status === 'FAILED' ||
      sendResult.status === 'TIMED_OUT' ||
      sendResult.status === 'RATE_LIMITED';

    const backoffDelayMs =
      this.retryPolicy.baseDelayMs * Math.pow(this.retryPolicy.backoffMultiplier, attemptNumber - 1);

    const canRetryAgain = isFailure && attemptNumber < log.maxRetries;

    log.attemptCount = attemptNumber;
    log.status = (isFailure ? (canRetryAgain ? 'RETRY_SCHEDULED' : 'FAILED') : sendResult.status) as any;
    log.providerName = sendResult.providerName;
    log.providerMessageId = sendResult.providerMessageId || log.providerMessageId;
    log.providerResponseCode = sendResult.providerResponseCode;
    log.errorMessage = isFailure ? sendResult.errorMessage : undefined;
    (log as any).lastError = log.errorMessage;
    log.sentAt = sendResult.status === 'SENT' || sendResult.status === 'DELIVERED' ? now : log.sentAt;
    log.deliveredAt = sendResult.status === 'DELIVERED' ? now : log.deliveredAt;
    log.failedAt = isFailure ? now : log.failedAt;
    log.nextRetryAt = canRetryAgain
      ? new Date(Date.now() + backoffDelayMs).toISOString()
      : undefined;
    log.updatedAt = now;

    this.repo.saveNotificationDeliveryLog(log);
    this.repo.recordAudit('NotificationDelivery.Retried', deliveryId, {
      attemptCount: log.attemptCount,
      status: log.status,
      retriedByPartyId: ctx.partyId
    });

    if (notif && (log.status === 'SENT' || log.status === 'DELIVERED')) {
      notif.deliveryStatus = log.status;
      notif.updatedAt = now;
      this.repo.updateNotification(notif);
    }

    return log;
  }

  // ============================================================
  // PHASE 4: IN-APP NOTIFICATION CENTER OPERATIONS
  // ============================================================

  public listUserNotifications(
    targetPartyId: string,
    filters: NotificationFilterOptions & { limit?: number } = {},
    authContext?: any
  ): NotificationRecord[] {
    if (authContext) {
      const ctx = this.extractContext(authContext);
      const isAdmin = ctx.roles.includes('MADOX_ADMIN');
      if (!isAdmin && ctx.partyId !== targetPartyId) {
        throw new Error('Access denied: You can only view your own notifications.');
      }
    }

    let list = this.repo
      .getNotificationsForParty(targetPartyId)
      .filter(n => n.deliveryStatus !== 'SUPPRESSED_BY_PREFERENCE')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (filters.unreadOnly) {
      list = list.filter(n => !n.isRead);
    }
    if (filters.category && filters.category !== 'ALL') {
      list = list.filter(n => n.category === filters.category);
    }
    if (filters.priority) {
      list = list.filter(n => n.priority === filters.priority);
    }
    if (filters.limit && filters.limit > 0) {
      list = list.slice(0, filters.limit);
    }

    return list;
  }

  public getUserNotifications(
    authContext: any,
    filters: NotificationFilterOptions = {}
  ): {
    items: NotificationRecord[];
    totalCount: number;
    unreadCount: number;
    page: number;
    pageSize: number;
  } {
    const ctx = this.extractContext(authContext);
    const allForParty = this.repo
      .getNotificationsForParty(ctx.partyId)
      .filter(n => n.deliveryStatus !== 'SUPPRESSED_BY_PREFERENCE')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const unreadCount = allForParty.filter(n => !n.isRead).length;

    let filtered = [...allForParty];
    if (filters.unreadOnly) {
      filtered = filtered.filter(n => !n.isRead);
    }
    if (filters.category && filters.category !== 'ALL') {
      filtered = filtered.filter(n => n.category === filters.category);
    }
    if (filters.priority) {
      filtered = filtered.filter(n => n.priority === filters.priority);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      filtered = filtered.filter(
        n =>
          n.title.toLowerCase().includes(q) ||
          n.message.toLowerCase().includes(q) ||
          (n.category && n.category.toLowerCase().includes(q))
      );
    }

    const page = Math.max(1, filters.page || 1);
    const pageSize = Math.min(100, Math.max(1, filters.pageSize || 25));
    const startIdx = (page - 1) * pageSize;
    const items = filtered.slice(startIdx, startIdx + pageSize);

    return {
      items,
      totalCount: filtered.length,
      unreadCount,
      page,
      pageSize
    };
  }

  public getUnreadCount(partyIdOrAuthContext: any): number {
    const partyId =
      typeof partyIdOrAuthContext === 'string'
        ? partyIdOrAuthContext
        : this.extractContext(partyIdOrAuthContext).partyId;
    return this.repo
      .getNotificationsForParty(partyId)
      .filter(n => !n.isRead && n.deliveryStatus !== 'SUPPRESSED_BY_PREFERENCE').length;
  }

  public markAsRead(notificationId: string, authContext: any): NotificationRecord {
    const ctx = this.extractContext(authContext);
    const notif = this.repo.getNotification(notificationId);
    if (!notif) {
      throw new Error(`Notification '${notificationId}' not found.`);
    }

    // Strict IDOR / privacy guard: users cannot access or mark another user's notification
    if (notif.recipientPartyId !== ctx.partyId) {
      throw new Error(
        `Access denied: You cannot mark another user's notification as read.`
      );
    }

    if (!notif.isRead) {
      const now = new Date().toISOString();
      notif.isRead = true;
      notif.readAt = now;
      notif.updatedAt = now;
      this.repo.updateNotification(notif);
    }

    return notif;
  }

  public deleteNotification(notificationId: string, authContext: any): boolean {
    const ctx = this.extractContext(authContext);
    const notif = this.repo.getNotification(notificationId);
    if (!notif) return true;
    if (!ctx.roles.includes('MADOX_ADMIN') && notif.recipientPartyId !== ctx.partyId && (notif as any).partyId !== ctx.partyId) {
      throw new Error(`Access denied: You cannot delete another user's notification.`);
    }
    return typeof (this.repo as any).deleteNotification === 'function'
      ? (this.repo as any).deleteNotification(notificationId)
      : true;
  }

  public markAllAsRead(partyIdOrAuthContext: any, authContextOrCategory?: any): { updatedCount: number } {
    let targetPartyId: string;
    let category: string | undefined;

    if (typeof partyIdOrAuthContext === 'string') {
      targetPartyId = partyIdOrAuthContext;
      if (authContextOrCategory && typeof authContextOrCategory === 'object') {
        const ctx = this.extractContext(authContextOrCategory);
        if (!ctx.roles.includes('MADOX_ADMIN') && ctx.partyId !== targetPartyId) {
          throw new Error('Access denied: Cannot mark notifications as read for another user.');
        }
      } else if (typeof authContextOrCategory === 'string') {
        category = authContextOrCategory;
      }
    } else {
      const ctx = this.extractContext(partyIdOrAuthContext);
      targetPartyId = ctx.partyId;
      if (typeof authContextOrCategory === 'string') {
        category = authContextOrCategory;
      }
    }

    const list = this.repo.getNotificationsForParty(targetPartyId);
    const now = new Date().toISOString();
    let updatedCount = 0;

    for (const notif of list) {
      if (!notif.isRead && (!category || category === 'ALL' || notif.category === category)) {
        notif.isRead = true;
        notif.readAt = now;
        notif.updatedAt = now;
        this.repo.updateNotification(notif);
        updatedCount += 1;
      }
    }

    return { updatedCount };
  }

  // ============================================================
  // PHASE 7: ADMIN COMMUNICATION MANAGEMENT & ANNOUNCEMENTS
  // ============================================================

  public upsertTemplate(input: any, authContext: any): CommunicationTemplate {
    return this.createOrUpdateTemplate(
      {
        ...input,
        templateCode: input.templateCode || input.code,
        bodyTextTemplate: input.bodyTextTemplate || input.inAppBodyTemplate
      },
      authContext
    );
  }

  public createOrUpdateTemplate(
    input: Partial<CommunicationTemplate> & {
      templateCode: string;
      name: string;
      category: NotificationCategory;
      eventType: BusinessNotificationEventType;
      subjectTemplate: string;
      bodyTextTemplate: string;
    },
    authContext: any
  ): CommunicationTemplate {
    const ctx = this.extractContext(authContext);
    if (!ctx.roles.includes('MADOX_ADMIN')) {
      throw new Error('Access denied: Only Madox Administrators can create or modify system communication templates.');
    }

    const existing = this.repo.getCommunicationTemplate(input.templateCode);
    const now = new Date().toISOString();
    const code = input.templateCode.trim().toUpperCase();

    const tpl: CommunicationTemplate = {
      templateId: existing?.templateId || `tpl_${crypto.randomBytes(4).toString('hex')}`,
      templateCode: code,
      code,
      name: input.name.trim(),
      description: input.description || existing?.description || '',
      category: input.category,
      eventType: input.eventType,
      supportedChannels: input.supportedChannels || existing?.supportedChannels || ['IN_APP', 'EMAIL'],
      subjectTemplate: input.subjectTemplate,
      bodyTextTemplate: input.bodyTextTemplate,
      inAppBodyTemplate: input.bodyTextTemplate,
      bodyHtmlTemplate: input.bodyHtmlTemplate || existing?.bodyHtmlTemplate,
      requiredVariables: input.requiredVariables || existing?.requiredVariables || [],
      isMandatory: input.isMandatory ?? existing?.isMandatory ?? false,
      isMandatorySecurityOrTransactional: input.isMandatory ?? existing?.isMandatory ?? false,
      isActive: input.isActive ?? existing?.isActive ?? true,
      version: existing ? existing.version + 1 : 1,
      createdByPartyId: existing?.createdByPartyId || ctx.partyId,
      createdAt: existing?.createdAt || now,
      updatedAt: now
    } as any;

    return this.repo.saveCommunicationTemplate(tpl);
  }

  public listTemplates(categoryOrContext?: any): CommunicationTemplate[] {
    const all = this.repo.getAllCommunicationTemplates();
    if (typeof categoryOrContext === 'string') {
      return all.filter(t => t.category === categoryOrContext);
    }
    return all;
  }

  public publishAnnouncement(
    input: {
      title: string;
      message: string;
      priority?: NotificationPriority;
      channels?: NotificationChannel[];
      targetRoles?: RoleCode[];
      targetOrganizationIds?: string[];
      targetProjectIds?: string[];
      destinationRoute?: string;
    },
    authContext: any
  ): { announcement: PlatformAnnouncement; dispatchedCount: number } {
    const targetScope: PlatformAnnouncement['targetScope'] =
      input.targetRoles && input.targetRoles.length > 0
        ? 'ROLES'
        : input.targetOrganizationIds && input.targetOrganizationIds.length > 0
        ? 'ORGANIZATION'
        : 'ALL_USERS';

    const ann = this.createAndDispatchAnnouncement(
      {
        title: input.title,
        message: input.message,
        announcementType: 'OPERATIONAL_NOTICE',
        priority: input.priority || 'NORMAL',
        channels: input.channels || ['IN_APP', 'EMAIL'],
        targetScope,
        targetOrganizationId: input.targetOrganizationIds?.[0],
        targetProjectId: input.targetProjectIds?.[0],
        targetRoles: input.targetRoles,
        destinationRoute: input.destinationRoute
      },
      authContext
    );

    return {
      announcement: ann,
      dispatchedCount: ann.deliveredCount
    };
  }

  public listActiveAnnouncementsForUser(authContext: any): PlatformAnnouncement[] {
    const ctx = this.extractContext(authContext);
    const all = this.repo
      .getAllPlatformAnnouncements()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return all.filter(a => {
      if (a.targetScope === 'ALL_USERS' && (!a.targetRoles || a.targetRoles.length === 0)) {
        return true;
      }
      if (a.targetRoles && a.targetRoles.length > 0) {
        return a.targetRoles.some(r => ctx.roles.includes(r));
      }
      if (a.targetOrganizationId) {
        return a.targetOrganizationId === ctx.organizationId;
      }
      return true;
    });
  }

  public createAndDispatchAnnouncement(
    input: {
      title: string;
      message: string;
      announcementType: PlatformAnnouncement['announcementType'];
      priority?: NotificationPriority;
      channels?: NotificationChannel[];
      targetScope: PlatformAnnouncement['targetScope'];
      targetOrganizationId?: string;
      targetProjectId?: string;
      targetRoles?: RoleCode[];
      destinationRoute?: string;
      isMarketing?: boolean;
      scheduledFor?: string;
    },
    authContext: any
  ): PlatformAnnouncement {
    const ctx = this.extractContext(authContext);
    const isSuperAdmin = ctx.roles.includes('MADOX_ADMIN');
    const isProgrammeManager = ctx.roles.includes('PROGRAMME_MANAGER');

    if (!isSuperAdmin && !isProgrammeManager) {
      throw new Error('Access denied: You do not have permission to broadcast platform announcements.');
    }

    // Programme Managers can only send scoped announcements to their own organization
    if (!isSuperAdmin && isProgrammeManager) {
      if (input.targetScope === 'ALL_USERS') {
        throw new Error('Access denied: Programme Managers can only send announcements scoped to their organization or project.');
      }
      if (input.targetOrganizationId && ctx.organizationId && input.targetOrganizationId !== ctx.organizationId) {
        throw new Error(`Access denied: Cannot broadcast announcement to external organization '${input.targetOrganizationId}'.`);
      }
    }

    if (!input.title?.trim() || !input.message?.trim()) {
      throw new Error('Announcement requires both a non-empty title and message.');
    }

    const now = new Date().toISOString();
    const announcementId = `ann_${crypto.randomBytes(5).toString('hex')}`;
    const isScheduledFuture =
      input.scheduledFor && new Date(input.scheduledFor).getTime() > Date.now() + 60_000;

    // Resolve recipient parties within authorized scope
    const recipientParties = this.resolveAnnouncementRecipients(input);
    const channels: NotificationChannel[] =
      input.channels && input.channels.length > 0 ? input.channels : ['IN_APP', 'EMAIL'];
    const isMarketing =
      Boolean(input.isMarketing) || input.announcementType === 'MARKETING_PROMOTION';

    let deliveredCount = 0;
    let suppressedCount = 0;

    if (!isScheduledFuture) {
      for (const party of recipientParties) {
        const res = this.dispatchNotification({
          recipientPartyId: party.partyId,
          organizationId: input.targetOrganizationId,
          projectId: input.targetProjectId,
          category: 'PLATFORM_ANNOUNCEMENT',
          eventType: isMarketing ? 'MARKETING_BULLETIN' : 'SYSTEM_ANNOUNCEMENT',
          priority: input.priority || 'NORMAL',
          title: `[Announcement] ${input.title.trim()}`,
          message: input.message.trim(),
          destinationRoute: input.destinationRoute,
          channels,
          isMandatory: false,
          isAnnouncement: true,
          idempotencyKey: `ann:${announcementId}:${party.partyId}`
        });

        if (res.suppressedByPreferences || res.notification?.deliveryStatus === 'SUPPRESSED_BY_PREFERENCE') {
          suppressedCount += 1;
        } else {
          deliveredCount += 1;
        }
      }
    }

    const announcement: PlatformAnnouncement = {
      id: announcementId,
      announcementId,
      title: input.title.trim(),
      message: input.message.trim(),
      announcementType: input.announcementType,
      priority: input.priority || 'NORMAL',
      channels,
      targetScope: input.targetScope,
      targetOrganizationId: input.targetOrganizationId || ctx.organizationId,
      targetProjectId: input.targetProjectId,
      targetRoles: input.targetRoles,
      destinationRoute: this.sanitizeDestinationRoute(input.destinationRoute),
      isMarketing,
      status: isScheduledFuture ? 'SCHEDULED' : 'DISPATCHED',
      scheduledFor: input.scheduledFor,
      dispatchedAt: isScheduledFuture ? undefined : now,
      publishedAt: now,
      recipientCount: recipientParties.length,
      deliveredCount,
      suppressedCount,
      createdByPartyId: ctx.partyId,
      createdAt: now,
      updatedAt: now
    } as any;

    return this.repo.savePlatformAnnouncement(announcement);
  }

  private resolveAnnouncementRecipients(input: {
    targetScope: PlatformAnnouncement['targetScope'];
    targetOrganizationId?: string;
    targetProjectId?: string;
    targetRoles?: RoleCode[];
  }) {
    let parties = this.repo.getAllParties().filter(p => p.isActive !== false);

    if (input.targetScope === 'ORGANIZATION' && input.targetOrganizationId) {
      const members = this.repo.getOrgMembers(input.targetOrganizationId);
      const memberIds = new Set(members.map(m => (m as any).partyId || m.personId));
      parties = parties.filter(p => memberIds.has(p.partyId));
    } else if (input.targetScope === 'ROLES' && input.targetRoles && input.targetRoles.length > 0) {
      const roleSet = new Set(input.targetRoles);
      parties = parties.filter(p => p.roles?.some(r => roleSet.has(r)));
    }

    return parties;
  }

  public listAnnouncements(authContext: any): PlatformAnnouncement[] {
    return this.listActiveAnnouncementsForUser(authContext);
  }

  public listDeliveryLogs(
    filters: { status?: NotificationDeliveryStatus; channel?: NotificationChannel; recipientPartyId?: string; category?: NotificationCategory } = {},
    authContext: any
  ): NotificationDeliveryLog[] {
    const ctx = this.extractContext(authContext);
    const isAdminOrCare =
      ctx.roles.includes('MADOX_ADMIN') ||
      ctx.roles.includes('CUSTOMER_CARE') ||
      ctx.roles.includes('PROGRAMME_MANAGER');

    if (!isAdminOrCare) {
      throw new Error('Access denied: Delivery logs are restricted to authorized communication administrators.');
    }

    let logs = this.repo
      .getAllNotificationDeliveryLogs()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    if (!ctx.roles.includes('MADOX_ADMIN') && !ctx.roles.includes('CUSTOMER_CARE') && ctx.organizationId) {
      logs = logs.filter(l => l.organizationId === ctx.organizationId);
    }

    if (filters.status) {
      logs = logs.filter(l => l.status === filters.status);
    }
    if (filters.channel) {
      logs = logs.filter(l => l.channel === filters.channel);
    }
    if (filters.recipientPartyId) {
      logs = logs.filter(l => l.recipientPartyId === filters.recipientPartyId);
    }
    if (filters.category) {
      logs = logs.filter(l => (l as any).category === filters.category);
    }

    return logs;
  }

  public getDeliveryStats(authContext: any): CommunicationDeliveryStats {
    return this.getDeliveryStatistics(authContext);
  }

  public getDeliveryStatistics(authContext: any): CommunicationDeliveryStats {
    const ctx = this.extractContext(authContext);
    const isAdminOrCare =
      ctx.roles.includes('MADOX_ADMIN') ||
      ctx.roles.includes('CUSTOMER_CARE') ||
      ctx.roles.includes('PROGRAMME_MANAGER');

    if (!isAdminOrCare) {
      throw new Error('Access denied: Communication delivery statistics require administrative privileges.');
    }

    const notifications = this.repo.getAllNotifications();
    const logs = this.repo.getAllNotificationDeliveryLogs();
    const templates = this.repo.getAllCommunicationTemplates();
    const announcements = this.repo.getAllPlatformAnnouncements();

    const byChannel: CommunicationDeliveryStats['byChannel'] = {
      IN_APP: { total: 0, delivered: 0, sent: 0, failed: 0, suppressed: 0 },
      EMAIL: { total: 0, delivered: 0, sent: 0, failed: 0, suppressed: 0 },
      SMS: { total: 0, delivered: 0, sent: 0, failed: 0, suppressed: 0 },
      PUSH: { total: 0, delivered: 0, sent: 0, failed: 0, suppressed: 0 }
    };

    for (const log of logs) {
      const bucket = byChannel[log.channel] || byChannel.IN_APP;
      bucket.total += 1;
      if (log.status === 'DELIVERED') bucket.delivered += 1;
      else if (log.status === 'SENT') bucket.sent += 1;
      else if (log.status === 'SUPPRESSED_BY_PREFERENCE') bucket.suppressed += 1;
      else if (
        log.status === 'FAILED' ||
        (log.status as string) === 'RETRY_SCHEDULED' ||
        log.status === 'TIMED_OUT' ||
        log.status === 'RATE_LIMITED'
      ) {
        bucket.failed += 1;
      }
    }

    const byCategory: Record<string, number> = {};
    for (const n of notifications) {
      byCategory[n.category] = (byCategory[n.category] || 0) + 1;
    }

    const sentCount = logs.filter(l => l.status === 'SENT').length;
    const retryCount = logs.filter(
      l =>
        (l.status as string) === 'RETRY_SCHEDULED' ||
        l.status === 'RATE_LIMITED' ||
        l.status === 'TIMED_OUT'
    ).length;

    return {
      totalNotificationsCreated: notifications.length,
      unreadNotificationsCount: notifications.filter(n => !n.isRead).length,
      totalDeliveryAttempts: logs.length,
      totalDeliveriesAttempted: logs.length,
      deliveredCount: logs.filter(l => l.status === 'DELIVERED').length,
      sentAcceptedCount: sentCount,
      sentCount,
      pendingCount: logs.filter(l => l.status === 'PENDING').length,
      failedCount: logs.filter(l => l.status === 'FAILED').length,
      retryScheduledCount: retryCount,
      suppressedByPreferenceCount: logs.filter(l => l.status === 'SUPPRESSED_BY_PREFERENCE').length,
      rateLimitedOrTimedOutCount: retryCount,
      byChannel,
      byCategory,
      activeTemplatesCount: templates.filter(t => t.isActive).length,
      dispatchedAnnouncementsCount: announcements.filter(a => a.status === 'DISPATCHED').length
    } as any;
  }
}

