/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 37 — Audit Trail, System Activity & Security Monitoring Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * - Centralized, structured, tamper-evident audit trail backed by MatipRepository's SHA-256 hash chain
 * - Automatic sensitive field redaction (passwords, tokens, OTPs, keys, PINs, binary blobs)
 * - Accurate separation of successful business changes vs failed/denied attempts + idempotency
 * - Searchable, filterable Audit Log Viewer with RBAC, tenant/project isolation & anti-enumeration
 * - Real-time Security Event Monitoring with configurable thresholds & alert deduplication/aggregation
 * - Security Monitoring Dashboard distinguishing Recorded Events, Review Signals, Confirmed Incidents & False Positives
 * - Full Alert Investigation Workflow (Open -> Under Review -> Resolved / False Positive) with immutable audit trail
 * - Category-based Retention Policies with minimum operational floors & authorized redacted CSV/JSON exports
 */

import crypto from 'node:crypto';
import { MatipRepository, sanitizeForAudit } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import { NotificationCommunicationService } from './notification-communication-service.ts';
import type { AuthorizationContext } from '../types/authorization.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type {
  AuditTrailEvent,
  RecordAuditOptions,
  AuditEventCategory,
  AuditActionOutcome,
  AuditActorType,
  AuditQueryFilters,
  AuditTrailQueryResult,
  AuditIntegrityVerificationResult,
  SecuritySignalRuleCode,
  SecuritySignalRuleConfig,
  SecurityAlert,
  SecurityAlertStatus,
  SecurityAlertSeverity,
  SecurityInvestigationNote,
  SecurityDashboardMetrics,
  AuditRetentionPolicy,
  AuditExportRequest,
  AuditExportResult
} from '../types/audit-security.ts';

export const AUDIT_CATEGORY_LABELS: Record<AuditEventCategory, string> = {
  AUTHENTICATION_SESSION: 'Authentication & Sessions',
  USER_ACCOUNT_PROFILE: 'User Accounts & Profiles',
  ROLE_PERMISSION_ACCESS: 'Roles, Permissions & Access Control',
  ORGANIZATION_PROJECT: 'Organizations & Projects',
  AGRICULTURE_PRODUCTION: 'Farmers, Farms & Production',
  HARVEST_COMMODITY_LOT: 'Harvests & Commodity Lots',
  MARKETPLACE_VENDOR_BUYER: 'Marketplace, Vendors & Buyers',
  PROCUREMENT_WAREHOUSE: 'Procurement & Warehouses',
  INVENTORY_ADJUSTMENT: 'Physical Inventory & Adjustments',
  QUALITY_GRADING: 'Quality Control & Grading',
  ORDER_LOGISTICS_DELIVERY: 'Orders, Logistics & Delivery',
  PAYMENT_SETTLEMENT_FINANCE: 'Payments, Settlements & Finance',
  FINANCING_GRANTS: 'Financing & Grants',
  DOCUMENT_COMPLIANCE_APPROVAL: 'Documents, Compliance & Approvals',
  CUSTOMER_CARE_SUPPORT: 'Customer Care & Support Tickets',
  REPORTING_EXPORT: 'Reporting & Sensitive Exports',
  COMMUNICATION_NOTIFICATION: 'Notifications & Communications',
  SECURITY_MONITORING_ALERT: 'Security Monitoring & Alerts',
  SYSTEM_CONFIGURATION: 'System & Admin Configuration'
};

const FINANCIER_ALLOWED_CATEGORIES = new Set<AuditEventCategory>([
  'PAYMENT_SETTLEMENT_FINANCE',
  'FINANCING_GRANTS',
  'ORDER_LOGISTICS_DELIVERY',
  'PROCUREMENT_WAREHOUSE',
  'DOCUMENT_COMPLIANCE_APPROVAL',
  'REPORTING_EXPORT'
]);

const CUSTOMER_CARE_ALLOWED_CATEGORIES = new Set<AuditEventCategory>([
  'CUSTOMER_CARE_SUPPORT',
  'USER_ACCOUNT_PROFILE',
  'ORDER_LOGISTICS_DELIVERY',
  'COMMUNICATION_NOTIFICATION'
]);

const RESTRICTED_RESOURCES = new Set([
  'finance',
  'settlements',
  'audits',
  'audit',
  'security',
  'compliance',
  'platform',
  'wallets'
]);

export class AuditSecurityMonitoringService {
  private readonly repo: MatipRepository;
  private readonly authzService: AuthorizationService;
  private readonly notificationService: NotificationCommunicationService;
  private isEvaluatingSignal = false;

  constructor(
    repo: MatipRepository,
    authzService?: AuthorizationService,
    notificationService?: NotificationCommunicationService
  ) {
    this.repo = repo;
    this.authzService = authzService || new AuthorizationService(repo);
    this.notificationService = notificationService || new NotificationCommunicationService(repo);

    // Subscribe to repository audit stream for real-time security monitoring
    this.repo.registerAuditListener(event => {
      this.evaluateSecuritySignals(event);
    });
  }

  // =========================================================================
  // CONTEXT NORMALIZATION & ACCESS CONTROL HELPERS
  // =========================================================================

  public normalizeContext(ctx: AuthorizationContext | AuthContext | any): AuthorizationContext {
    if (!ctx) {
      throw new Error('UNAUTHORIZED: Authentication context is required.');
    }
    const userId = ctx.userId || ctx.user?.userId;
    const partyId = ctx.partyId || ctx.party?.partyId || ctx.user?.partyId;
    const roles = Array.isArray(ctx.roles) ? ctx.roles : ctx.party?.roles || [];
    const organizationId = ctx.organizationId || ctx.organization?.organizationId || ctx.user?.organizationId;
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

  private resolveAuditScope(ctx: AuthorizationContext): {
    isGlobalAdmin: boolean;
    isFinancier: boolean;
    isCustomerCare: boolean;
    isOrgScoped: boolean;
    allowedOrganizationIds: Set<string>;
    allowedProjectIds: Set<string>;
  } {
    // Enforce base 'audits.read' permission
    this.authzService.enforce(ctx, 'read', 'audits', {
      targetOrganizationId: ctx.organizationId,
      targetProjectId: ctx.projectId,
      targetPartyId: ctx.partyId
    });

    const isGlobalAdmin = ctx.roles.includes('MADOX_ADMIN');
    const isFinancier = ctx.roles.includes('FINANCIER');
    const isCustomerCare = ctx.roles.includes('CUSTOMER_CARE');
    const isOrgScoped =
      !isGlobalAdmin &&
      !isFinancier &&
      !isCustomerCare &&
      (ctx.roles.includes('PROGRAMME_MANAGER') ||
        ctx.roles.includes('COOPERATIVE') ||
        ctx.roles.includes('NGO_MANAGER'));

    const allowedOrganizationIds = new Set<string>();
    const allowedProjectIds = new Set<string>();

    if (ctx.organizationId) {
      allowedOrganizationIds.add(ctx.organizationId);
    }
    if (ctx.projectId) {
      allowedProjectIds.add(ctx.projectId);
    }

    // Also include organizations/projects where user has active membership
    const user = this.repo.getUser(ctx.userId);
    const personOrPartyId = user?.personId || ctx.partyId;
    for (const org of this.repo.getAllOrganizations()) {
      const members = this.repo.getOrgMembers(org.organizationId);
      if (members.some(m => m.personId === personOrPartyId && (m.isActive || (m as any).status === 'ACTIVE'))) {
        allowedOrganizationIds.add(org.organizationId);
      }
    }
    for (const proj of this.repo.getAllProjects()) {
      const orgId = proj.organizationId || (proj as any).sponsorOrganizationId;
      if (orgId && allowedOrganizationIds.has(orgId)) {
        allowedProjectIds.add(proj.projectId);
      }
    }

    return {
      isGlobalAdmin,
      isFinancier,
      isCustomerCare,
      isOrgScoped,
      allowedOrganizationIds,
      allowedProjectIds
    };
  }

  private canViewAuditEvent(
    event: AuditTrailEvent,
    ctx: AuthorizationContext,
    scope: ReturnType<AuditSecurityMonitoringService['resolveAuditScope']>
  ): boolean {
    if (scope.isGlobalAdmin) return true;

    // Restricted security events are strictly visible only to MADOX_ADMIN
    if (event.isRestrictedSecurityEvent || event.category === 'SECURITY_MONITORING_ALERT') {
      return false;
    }

    if (scope.isFinancier) {
      if (!FINANCIER_ALLOWED_CATEGORIES.has(event.category)) return false;
      if (ctx.organizationId && event.organizationId && event.organizationId !== ctx.organizationId) {
        return false;
      }
      return true;
    }

    if (scope.isCustomerCare) {
      return CUSTOMER_CARE_ALLOWED_CATEGORIES.has(event.category);
    }

    if (scope.isOrgScoped) {
      // Must belong to the user's organization or project boundary
      if (event.organizationId && scope.allowedOrganizationIds.has(event.organizationId)) {
        if (ctx.projectId && event.projectId && event.projectId !== ctx.projectId) {
          return false;
        }
        return true;
      }
      if (event.projectId && scope.allowedProjectIds.has(event.projectId)) {
        return true;
      }
      return false;
    }

    return false;
  }

  private canNavigateToTargetRecord(event: AuditTrailEvent, ctx: AuthorizationContext): boolean {
    if (!event.targetDestinationUrl) return false;
    if (ctx.roles.includes('MADOX_ADMIN')) return true;

    const url = event.targetDestinationUrl;
    if (url.startsWith('/admin')) return false;
    if (url.startsWith('/finance') || url.startsWith('/settlements')) {
      return (
        ctx.roles.includes('FINANCIER') ||
        ctx.roles.includes('PROGRAMME_MANAGER') ||
        ctx.roles.includes('COOPERATIVE')
      );
    }
    if (url.startsWith('/approvals')) {
      return this.authzService.can(ctx, 'read', 'approvals', {
        targetOrganizationId: event.organizationId,
        targetPartyId: ctx.partyId
      }).allowed;
    }
    return true;
  }

  // =========================================================================
  // PHASE 2 & 3: RECORDING STRUCTURED AUDIT EVENTS & FAILED ATTEMPTS
  // =========================================================================

  /**
   * Records a structured audit event after a business or administrative operation succeeds
   * (or when explicitly logging a system/security event).
   */
  public recordEvent(
    input: {
      recordType: string;
      recordId: string;
      eventType?: string;
      category?: AuditEventCategory;
      action: string;
      outcome?: AuditActionOutcome;
      targetEntityType?: string;
      targetEntityId?: string;
      targetReferenceCode?: string;
      targetDestinationUrl?: string;
      organizationId?: string;
      projectId?: string;
      requestId?: string;
      correlationId?: string;
      idempotencyKey?: string;
      sourceContext?: string;
      summary: string;
      beforeState?: unknown;
      afterState?: unknown;
      payload?: unknown;
      isRestrictedSecurityEvent?: boolean;
    },
    actorContext?: AuthorizationContext | AuthContext | { userId: string; partyId?: string; roles?: string[]; actorType?: AuditActorType; organizationId?: string; projectId?: string }
  ): AuditTrailEvent {
    let actorUserId = 'SYSTEM';
    let actorPartyId: string | undefined;
    let actorRole: string | undefined;
    let actorType: AuditActorType = 'SYSTEM';
    let orgId = input.organizationId;
    let projId = input.projectId;

    if (actorContext) {
      if ('user' in actorContext && actorContext.user) {
        actorUserId = actorContext.user.userId;
        actorPartyId = actorContext.party?.partyId || actorContext.user.partyId;
        actorRole = actorContext.roles?.[0];
        actorType = 'USER';
        orgId = orgId || actorContext.organization?.organizationId;
        projId = projId || actorContext.project?.projectId;
      } else if ('userId' in actorContext && actorContext.userId) {
        actorUserId = actorContext.userId;
        actorPartyId = actorContext.partyId;
        actorRole = actorContext.roles?.[0];
        actorType = (actorContext as any).actorType || (actorUserId === 'SYSTEM' ? 'SYSTEM' : 'USER');
        orgId = orgId || actorContext.organizationId;
        projId = projId || actorContext.projectId;
      }
    }

    return this.repo.recordStructuredAudit(
      input.recordType,
      input.recordId,
      input.payload ?? input.afterState ?? {},
      {
        eventType: input.eventType || input.recordType,
        category: input.category,
        actorUserId,
        actorPartyId,
        actorRole,
        actorType,
        organizationId: orgId,
        projectId: projId,
        targetEntityType: input.targetEntityType || input.recordType.toUpperCase(),
        targetEntityId: input.targetEntityId || input.recordId,
        targetReferenceCode: input.targetReferenceCode,
        targetDestinationUrl: input.targetDestinationUrl,
        action: input.action,
        outcome: input.outcome || 'SUCCESS',
        requestId: input.requestId,
        correlationId: input.correlationId,
        idempotencyKey: input.idempotencyKey,
        sourceContext: input.sourceContext || 'AUDIT_SECURITY_SERVICE',
        summary: input.summary,
        beforeState: input.beforeState,
        afterState: input.afterState,
        isRestrictedSecurityEvent: input.isRestrictedSecurityEvent
      }
    );
  }

  /**
   * Dedicated helper to record failed or denied security-sensitive/business attempts
   * separately from successful actions, ensuring failed operations are never recorded as success.
   */
  public recordFailedAttempt(
    input: {
      recordType: string;
      recordId: string;
      eventType?: string;
      category?: AuditEventCategory;
      action: string;
      outcome?: 'FAILURE' | 'DENIED';
      reason: string;
      targetEntityType?: string;
      targetEntityId?: string;
      organizationId?: string;
      projectId?: string;
      requestId?: string;
      idempotencyKey?: string;
      sourceContext?: string;
      details?: Record<string, unknown>;
    },
    actorContext?: AuthorizationContext | AuthContext | { userId: string; partyId?: string; roles?: string[]; organizationId?: string; projectId?: string }
  ): AuditTrailEvent {
    return this.recordEvent(
      {
        recordType: input.recordType,
        recordId: input.recordId,
        eventType: input.eventType || `${input.recordType}.Failed`,
        category: input.category || 'SECURITY_MONITORING_ALERT',
        action: input.action,
        outcome: input.outcome || 'FAILURE',
        targetEntityType: input.targetEntityType,
        targetEntityId: input.targetEntityId,
        organizationId: input.organizationId,
        projectId: input.projectId,
        requestId: input.requestId,
        idempotencyKey: input.idempotencyKey,
        sourceContext: input.sourceContext || 'SECURITY_ENFORCEMENT',
        summary: `Failed attempt (${input.action}) on ${input.targetEntityType || input.recordType} '${input.recordId}': ${input.reason}`,
        payload: {
          reason: input.reason,
          ...(input.details || {})
        },
        isRestrictedSecurityEvent: true
      },
      actorContext
    );
  }

  /**
   * Explicitly blocks any attempt to modify or delete historical audit events (Phase 3 Req 10 & Phase 8 Req 4).
   */
  public rejectAuditTamperingAttempt(
    operation: 'UPDATE' | 'DELETE' | 'TRUNCATE',
    targetEventId: string,
    actorContext: AuthorizationContext | AuthContext
  ): never {
    const ctx = this.normalizeContext(actorContext);
    this.recordFailedAttempt(
      {
        recordType: 'AuditTamperAttempt',
        recordId: targetEventId,
        category: 'SECURITY_MONITORING_ALERT',
        action: `AUDIT_${operation}_BLOCKED`,
        outcome: 'DENIED',
        reason: 'Historical audit trail records are append-only and cannot be modified or deleted.',
        targetEntityType: 'AUDIT_EVENT',
        targetEntityId: targetEventId
      },
      ctx
    );
    throw new Error('FORBIDDEN: Historical audit events are append-only and cannot be modified or deleted.');
  }

  // =========================================================================
  // PHASE 4: AUDIT LOG VIEWER QUERYING & RECORD HISTORY
  // =========================================================================

  public queryAuditEvents(
    filters: AuditQueryFilters,
    rawContext: AuthorizationContext | AuthContext
  ): AuditTrailQueryResult {
    const ctx = this.normalizeContext(rawContext);
    const scope = this.resolveAuditScope(ctx);

    // Server-side parameter validation & sanitization
    const cleanQ = (filters.q || '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/<[^>]*>/g, '')
      .trim()
      .slice(0, 200)
      .toLowerCase();

    const page = Math.max(1, Math.floor(Number(filters.page) || 1));
    const pageSize = Math.min(100, Math.max(1, Math.floor(Number(filters.pageSize) || 25)));
    const sortBy = filters.sortBy || 'SEQUENCE_DESC';

    const startMs = filters.startDate ? Date.parse(filters.startDate) : NaN;
    const endMs = filters.endDate
      ? Date.parse(
          filters.endDate.length === 10 ? `${filters.endDate}T23:59:59.999Z` : filters.endDate
        )
      : NaN;

    // 1. Filter by authorization & tenant scope first
    const authorizedEvents = this.repo
      .getAuditJournal()
      .filter(e => this.canViewAuditEvent(e, ctx, scope));

    // 2. Apply non-category filters so category facets reflect current search
    const preCategoryFiltered = authorizedEvents.filter(e => {
      if (filters.eventType && e.eventType.toLowerCase() !== filters.eventType.toLowerCase()) {
        return false;
      }
      if (filters.actorUserId && e.actorUserId !== filters.actorUserId) {
        return false;
      }
      if (filters.actorPartyId && e.actorPartyId !== filters.actorPartyId) {
        return false;
      }
      if (filters.actorType && filters.actorType !== 'ALL' && e.actorType !== filters.actorType) {
        return false;
      }
      if (
        filters.targetEntityType &&
        e.targetEntityType.toLowerCase() !== filters.targetEntityType.toLowerCase() &&
        e.recordType.toLowerCase() !== filters.targetEntityType.toLowerCase()
      ) {
        return false;
      }
      if (
        filters.targetEntityId &&
        e.targetEntityId !== filters.targetEntityId &&
        e.recordId !== filters.targetEntityId &&
        e.targetReferenceCode !== filters.targetEntityId
      ) {
        return false;
      }
      if (filters.organizationId && e.organizationId !== filters.organizationId) {
        return false;
      }
      if (filters.projectId && e.projectId !== filters.projectId) {
        return false;
      }
      if (filters.outcome && filters.outcome !== 'ALL' && e.outcome !== filters.outcome) {
        return false;
      }
      if (filters.onlySecurityEvents && !e.isRestrictedSecurityEvent) {
        return false;
      }
      if (!Number.isNaN(startMs) || !Number.isNaN(endMs)) {
        const ts = Date.parse(e.timestamp);
        if (!Number.isNaN(startMs) && ts < startMs) return false;
        if (!Number.isNaN(endMs) && ts > endMs) return false;
      }
      if (cleanQ) {
        const haystack = [
          e.eventId,
          e.eventType,
          e.recordType,
          e.recordId,
          e.targetEntityType,
          e.targetEntityId,
          e.targetReferenceCode || '',
          e.actorUserId,
          e.actorPartyId || '',
          e.actorName || '',
          e.actorRole || '',
          e.action,
          e.outcome,
          e.summary,
          e.organizationId || '',
          e.projectId || '',
          e.sourceContext
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(cleanQ)) return false;
      }
      return true;
    });

    // 3. Build facets
    const catCounts = new Map<AuditEventCategory, number>();
    const outcomeCounts = new Map<AuditActionOutcome, number>();
    const actorTypeCounts = new Map<AuditActorType, number>();

    for (const e of preCategoryFiltered) {
      catCounts.set(e.category, (catCounts.get(e.category) || 0) + 1);
      outcomeCounts.set(e.outcome, (outcomeCounts.get(e.outcome) || 0) + 1);
      actorTypeCounts.set(e.actorType, (actorTypeCounts.get(e.actorType) || 0) + 1);
    }

    // 4. Apply category filter
    const categoryFiltered = preCategoryFiltered.filter(e => {
      if (filters.category && filters.category !== 'ALL' && e.category !== filters.category) {
        return false;
      }
      if (filters.categories && filters.categories.length > 0 && !filters.categories.includes(e.category)) {
        return false;
      }
      return true;
    });

    // 5. Sort
    categoryFiltered.sort((a, b) => {
      switch (sortBy) {
        case 'NEWEST':
          return b.timestamp.localeCompare(a.timestamp) || b.sequenceIndex - a.sequenceIndex;
        case 'OLDEST':
          return a.timestamp.localeCompare(b.timestamp) || a.sequenceIndex - b.sequenceIndex;
        case 'SEQUENCE_ASC':
          return a.sequenceIndex - b.sequenceIndex;
        case 'CATEGORY':
          return a.category.localeCompare(b.category) || b.sequenceIndex - a.sequenceIndex;
        case 'SEQUENCE_DESC':
        default:
          return b.sequenceIndex - a.sequenceIndex;
      }
    });

    // 6. Paginate
    const totalEvents = categoryFiltered.length;
    const totalPages = Math.max(1, Math.ceil(totalEvents / pageSize));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * pageSize;
    const pagedEvents = categoryFiltered.slice(startIdx, startIdx + pageSize).map(e => ({
      ...e,
      canNavigateToTarget: this.canNavigateToTargetRecord(e, ctx)
    }));

    return {
      events: pagedEvents,
      pagination: {
        page: safePage,
        pageSize,
        totalEvents,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPreviousPage: safePage > 1
      },
      facets: {
        categories: Array.from(catCounts.entries())
          .map(([category, count]) => ({
            category,
            label: AUDIT_CATEGORY_LABELS[category] || category,
            count
          }))
          .sort((a, b) => b.count - a.count),
        outcomes: Array.from(outcomeCounts.entries()).map(([outcome, count]) => ({ outcome, count })),
        actorTypes: Array.from(actorTypeCounts.entries()).map(([actorType, count]) => ({ actorType, count }))
      },
      integrityStatus: this.repo.verifyAuditJournalDetailed()
    };
  }

  public getEventById(
    eventId: string,
    rawContext: AuthorizationContext | AuthContext
  ): AuditTrailEvent & { canNavigateToTarget: boolean } {
    const ctx = this.normalizeContext(rawContext);
    const scope = this.resolveAuditScope(ctx);

    const event = this.repo.getAuditEventById(eventId);
    if (!event || !this.canViewAuditEvent(event, ctx, scope)) {
      // Anti-enumeration: identical error for non-existent or unauthorized event IDs
      throw new Error('FORBIDDEN: Requested audit event is not found or outside your authorized scope.');
    }

    return {
      ...event,
      canNavigateToTarget: this.canNavigateToTargetRecord(event, ctx)
    };
  }

  public getRecordAuditHistory(
    targetEntityType: string,
    targetEntityId: string,
    rawContext: AuthorizationContext | AuthContext
  ): AuditTrailEvent[] {
    const res = this.queryAuditEvents(
      {
        targetEntityType,
        targetEntityId,
        sortBy: 'SEQUENCE_DESC',
        page: 1,
        pageSize: 100
      },
      rawContext
    );
    return res.events;
  }

  public verifyIntegrity(rawContext: AuthorizationContext | AuthContext): AuditIntegrityVerificationResult {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'read', 'audits', {
      targetOrganizationId: ctx.organizationId,
      targetPartyId: ctx.partyId
    });
    return this.repo.verifyAuditJournalDetailed();
  }

  // =========================================================================
  // PHASE 5: REAL-TIME SECURITY EVENT MONITORING & DEDUPLICATION ENGINE
  // =========================================================================

  /**
   * Evaluates incoming audit events against configurable detection rules.
   * Uses deduplication/aggregation to prevent uncontrolled alert floods and frames all
   * detections as signals requiring human review rather than automatic proof of malice.
   */
  public evaluateSecuritySignals(triggerEvent: AuditTrailEvent): SecurityAlert | undefined {
    if (this.isEvaluatingSignal) return undefined;
    if (triggerEvent.category === 'SECURITY_MONITORING_ALERT') return undefined;

    this.isEvaluatingSignal = true;
    try {
      const nowMs = Date.parse(triggerEvent.timestamp) || Date.now();
      const allEvents = this.repo.getAuditJournal();

      // 1. REPEATED_FAILED_LOGINS
      if (
        triggerEvent.recordType === 'User.LoginFailure' ||
        triggerEvent.recordType === 'Otp.FailedAttempt' ||
        triggerEvent.action === 'LOGIN_FAILURE'
      ) {
        const rule = this.repo.getSecurityRule('REPEATED_FAILED_LOGINS');
        if (rule && rule.enabled) {
          const subjectKey =
            (typeof triggerEvent.payload.email === 'string' && triggerEvent.payload.email) ||
            triggerEvent.actorUserId ||
            triggerEvent.recordId;
          const windowStartMs = nowMs - rule.windowMinutes * 60 * 1000;
          const matching = allEvents.filter(
            e =>
              (e.recordType === 'User.LoginFailure' ||
                e.recordType === 'Otp.FailedAttempt' ||
                e.action === 'LOGIN_FAILURE') &&
              (e.payload.email === subjectKey ||
                e.actorUserId === subjectKey ||
                e.recordId === subjectKey) &&
              (Date.parse(e.timestamp) || 0) >= windowStartMs
          );

          if (matching.length >= rule.thresholdCount) {
            return this.createOrAggregateAlert({
              rule,
              deduplicationKey: `REPEATED_FAILED_LOGINS:${subjectKey}`,
              title: `Repeated Failed Authentication Attempts (${subjectKey})`,
              subjectActorUserId: triggerEvent.actorUserId,
              subjectActorPartyId: triggerEvent.actorPartyId,
              subjectIdentifier: String(subjectKey),
              organizationId: triggerEvent.organizationId,
              targetEntityType: 'USER_ACCOUNT',
              targetEntityId: triggerEvent.recordId,
              supportingEvents: matching,
              reasonSummary: `${matching.length} failed authentication attempts were recorded for identifier '${subjectKey}' within a ${rule.windowMinutes}-minute window (threshold: ${rule.thresholdCount}). This signal requires administrator review to distinguish between forgotten credentials and potential credential stuffing.`
            });
          }
        }
      }

      // 2. REPEATED_UNAUTHORIZED_ACCESS & 4. RESTRICTED_RECORD_ACCESS_ATTEMPTS
      if (triggerEvent.recordType === 'AUTH_DENIED' || triggerEvent.outcome === 'DENIED') {
        const subjectKey = triggerEvent.actorUserId || '__unknown__';
        const resourceName = String(triggerEvent.payload.resource || triggerEvent.targetEntityType || '').toLowerCase();

        // Check Restricted Record Access rule first if resource is sensitive or cross-tenant
        if (
          RESTRICTED_RESOURCES.has(resourceName) ||
          String(triggerEvent.payload.reason || '').includes('scope violation')
        ) {
          const restrictedRule = this.repo.getSecurityRule('RESTRICTED_RECORD_ACCESS_ATTEMPTS');
          if (restrictedRule && restrictedRule.enabled) {
            const windowStartMs = nowMs - restrictedRule.windowMinutes * 60 * 1000;
            const restrictedMatches = allEvents.filter(
              e =>
                (e.recordType === 'AUTH_DENIED' || e.outcome === 'DENIED') &&
                e.actorUserId === subjectKey &&
                (RESTRICTED_RESOURCES.has(String(e.payload.resource || e.targetEntityType || '').toLowerCase()) ||
                  String(e.payload.reason || '').includes('scope violation')) &&
                (Date.parse(e.timestamp) || 0) >= windowStartMs
            );

            if (restrictedMatches.length >= restrictedRule.thresholdCount) {
              this.createOrAggregateAlert({
                rule: restrictedRule,
                deduplicationKey: `RESTRICTED_RECORD_ACCESS_ATTEMPTS:${subjectKey}`,
                title: `Repeated Restricted or Cross-Boundary Access Attempts (${subjectKey})`,
                subjectActorUserId: subjectKey,
                subjectActorPartyId: triggerEvent.actorPartyId,
                subjectIdentifier: subjectKey,
                organizationId: triggerEvent.organizationId,
                targetEntityType: triggerEvent.targetEntityType,
                targetEntityId: triggerEvent.targetEntityId,
                supportingEvents: restrictedMatches,
                reasonSummary: `Actor '${subjectKey}' triggered ${restrictedMatches.length} denied access attempts against restricted resources or across organization/project boundaries within ${restrictedRule.windowMinutes} minutes (threshold: ${restrictedRule.thresholdCount}). Review whether the user's role/organization assignment requires adjustment.`
              });
            }
          }
        }

        // Check general Repeated Unauthorized Access rule
        const unauthRule = this.repo.getSecurityRule('REPEATED_UNAUTHORIZED_ACCESS');
        if (unauthRule && unauthRule.enabled) {
          const windowStartMs = nowMs - unauthRule.windowMinutes * 60 * 1000;
          const matching = allEvents.filter(
            e =>
              (e.recordType === 'AUTH_DENIED' || e.outcome === 'DENIED') &&
              e.actorUserId === subjectKey &&
              (Date.parse(e.timestamp) || 0) >= windowStartMs
          );

          if (matching.length >= unauthRule.thresholdCount) {
            return this.createOrAggregateAlert({
              rule: unauthRule,
              deduplicationKey: `REPEATED_UNAUTHORIZED_ACCESS:${subjectKey}`,
              title: `Repeated Authorization Denials for Actor (${subjectKey})`,
              subjectActorUserId: subjectKey,
              subjectActorPartyId: triggerEvent.actorPartyId,
              subjectIdentifier: subjectKey,
              organizationId: triggerEvent.organizationId,
              targetEntityType: triggerEvent.targetEntityType,
              targetEntityId: triggerEvent.targetEntityId,
              supportingEvents: matching,
              reasonSummary: `${matching.length} authorization denials (AUTH_DENIED) were recorded for actor '${subjectKey}' within ${unauthRule.windowMinutes} minutes (threshold: ${unauthRule.thresholdCount}). Review supporting events to verify whether permissions are misconfigured or unauthorized probing occurred.`
            });
          }
        }
      }

      // 3. PRIVILEGE_ESCALATION_OR_ROLE_CHANGE
      if (triggerEvent.action === 'ROLE_CHANGE' || triggerEvent.payload.action === 'UPDATE_ROLES') {
        const rule = this.repo.getSecurityRule('PRIVILEGE_ESCALATION_OR_ROLE_CHANGE');
        if (rule && rule.enabled) {
          const newRoles = Array.isArray(triggerEvent.payload.newRoles)
            ? triggerEvent.payload.newRoles.map(String)
            : Array.isArray((triggerEvent.afterState as any)?.roles)
              ? (triggerEvent.afterState as any).roles.map(String)
              : [];
          const hasPrivileged = newRoles.some((r: string) =>
            ['MADOX_ADMIN', 'FINANCIER', 'CUSTOMER_CARE', 'PROGRAMME_MANAGER'].includes(r)
          );
          if (hasPrivileged || rule.thresholdCount <= 1) {
            return this.createOrAggregateAlert({
              rule,
              deduplicationKey: `PRIVILEGE_ESCALATION_OR_ROLE_CHANGE:${triggerEvent.targetEntityId}`,
              title: `Privileged Role Assignment Modified (${triggerEvent.targetEntityId})`,
              subjectActorUserId: triggerEvent.actorUserId,
              subjectActorPartyId: triggerEvent.actorPartyId,
              subjectIdentifier: triggerEvent.targetEntityId,
              organizationId: triggerEvent.organizationId,
              targetEntityType: triggerEvent.targetEntityType,
              targetEntityId: triggerEvent.targetEntityId,
              supportingEvents: [triggerEvent],
              reasonSummary: `Role assignment for '${triggerEvent.targetEntityId}' was updated to [${newRoles.join(', ')}] by actor '${triggerEvent.actorUserId}'. Privileged role changes are surfaced for administrative governance verification.`
            });
          }
        }
      }

      // 5. UNUSUAL_EXPORT_ACTIVITY
      if (triggerEvent.action === 'EXPORT' || triggerEvent.category === 'REPORTING_EXPORT' && /export/i.test(triggerEvent.eventType)) {
        const rule = this.repo.getSecurityRule('UNUSUAL_EXPORT_ACTIVITY');
        if (rule && rule.enabled) {
          const subjectKey = triggerEvent.actorUserId || 'SYSTEM';
          const windowStartMs = nowMs - rule.windowMinutes * 60 * 1000;
          const matching = allEvents.filter(
            e =>
              (e.action === 'EXPORT' || /export/i.test(e.eventType)) &&
              e.actorUserId === subjectKey &&
              (Date.parse(e.timestamp) || 0) >= windowStartMs
          );

          if (matching.length >= rule.thresholdCount) {
            return this.createOrAggregateAlert({
              rule,
              deduplicationKey: `UNUSUAL_EXPORT_ACTIVITY:${subjectKey}`,
              title: `Elevated Volume of Data/Audit Exports (${subjectKey})`,
              subjectActorUserId: subjectKey,
              subjectActorPartyId: triggerEvent.actorPartyId,
              subjectIdentifier: subjectKey,
              organizationId: triggerEvent.organizationId,
              targetEntityType: triggerEvent.targetEntityType,
              targetEntityId: triggerEvent.targetEntityId,
              supportingEvents: matching,
              reasonSummary: `Actor '${subjectKey}' executed ${matching.length} report or audit exports within ${rule.windowMinutes} minutes (threshold: ${rule.thresholdCount}). Review export scope to confirm authorized operational reporting.`
            });
          }
        }
      }

      // 6. REPEATED_INVALID_SESSION_TOKEN
      if (
        triggerEvent.recordType === 'Session.InvalidTokenAttempt' ||
        triggerEvent.action === 'INVALID_SESSION_TOKEN'
      ) {
        const rule = this.repo.getSecurityRule('REPEATED_INVALID_SESSION_TOKEN');
        if (rule && rule.enabled) {
          const subjectKey = triggerEvent.actorUserId || '__unknown__';
          const windowStartMs = nowMs - rule.windowMinutes * 60 * 1000;
          const matching = allEvents.filter(
            e =>
              (e.recordType === 'Session.InvalidTokenAttempt' ||
                e.action === 'INVALID_SESSION_TOKEN') &&
              e.actorUserId === subjectKey &&
              (Date.parse(e.timestamp) || 0) >= windowStartMs
          );

          if (matching.length >= rule.thresholdCount) {
            return this.createOrAggregateAlert({
              rule,
              deduplicationKey: `REPEATED_INVALID_SESSION_TOKEN:${subjectKey}`,
              title: `Repeated Invalid or Revoked Session Token Usage (${subjectKey})`,
              subjectActorUserId: subjectKey,
              subjectIdentifier: subjectKey,
              targetEntityType: 'SESSION',
              targetEntityId: subjectKey,
              supportingEvents: matching,
              reasonSummary: `${matching.length} requests with invalid, expired, or revoked session tokens were observed within ${rule.windowMinutes} minutes (threshold: ${rule.thresholdCount}). This may indicate a stale client cache or session replay attempt.`
            });
          }
        }
      }

      // 7. SECURITY_CONFIG_CHANGE
      if (
        triggerEvent.action === 'SECURITY_CONFIG_CHANGE' ||
        triggerEvent.action === 'RETENTION_POLICY_UPDATED' ||
        triggerEvent.action === 'ACCOUNT_STATUS_CHANGE'
      ) {
        const rule = this.repo.getSecurityRule('SECURITY_CONFIG_CHANGE');
        if (rule && rule.enabled && triggerEvent.actorUserId !== 'SYSTEM') {
          return this.createOrAggregateAlert({
            rule,
            deduplicationKey: `SECURITY_CONFIG_CHANGE:${triggerEvent.action}:${triggerEvent.targetEntityId}`,
            title: `Security or Retention Configuration Updated (${triggerEvent.targetEntityId})`,
            subjectActorUserId: triggerEvent.actorUserId,
            subjectActorPartyId: triggerEvent.actorPartyId,
            subjectIdentifier: triggerEvent.targetEntityId,
            targetEntityType: triggerEvent.targetEntityType,
            targetEntityId: triggerEvent.targetEntityId,
            supportingEvents: [triggerEvent],
            reasonSummary: `Security-sensitive configuration or account status action '${triggerEvent.action}' was performed on '${triggerEvent.targetEntityId}' by '${triggerEvent.actorUserId}'. Logged for administrative peer review.`
          });
        }
      }

      return undefined;
    } finally {
      this.isEvaluatingSignal = false;
    }
  }

  private createOrAggregateAlert(params: {
    rule: SecuritySignalRuleConfig;
    deduplicationKey: string;
    title: string;
    subjectActorUserId?: string;
    subjectActorPartyId?: string;
    subjectIdentifier?: string;
    organizationId?: string;
    projectId?: string;
    targetEntityType?: string;
    targetEntityId?: string;
    supportingEvents: AuditTrailEvent[];
    reasonSummary: string;
  }): SecurityAlert {
    const now = new Date().toISOString();
    const nowMs = Date.now();
    const dedupWindowMs = params.rule.deduplicationWindowMinutes * 60 * 1000;

    // Look for an existing OPEN or UNDER_REVIEW alert matching deduplicationKey within window
    const existing = this.repo
      .getAllSecurityAlerts()
      .find(
        a =>
          a.deduplicationKey === params.deduplicationKey &&
          (a.status === 'OPEN' || a.status === 'UNDER_REVIEW') &&
          nowMs - (Date.parse(a.lastObservedAt) || 0) <= dedupWindowMs
      );

    const supportingIds = Array.from(
      new Set([
        ...(existing?.supportingEventIds || []),
        ...params.supportingEvents.map(e => e.eventId)
      ])
    );

    if (existing) {
      existing.occurrenceCount = Math.max(existing.occurrenceCount + 1, supportingIds.length);
      existing.supportingEventIds = supportingIds;
      existing.lastObservedAt = now;
      existing.reasonSummary = params.reasonSummary;
      existing.updatedAt = now;
      return this.repo.saveSecurityAlert(existing, true);
    }

    const allAlerts = this.repo.getAllSecurityAlerts();
    const alertNumber = `SEC-2026-${String(allAlerts.length + 1001).padStart(4, '0')}`;
    const alertId = `sal_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

    const newAlert: SecurityAlert = {
      alertId,
      alertNumber,
      ruleCode: params.rule.ruleCode,
      title: params.title,
      severity: params.rule.severity,
      status: 'OPEN',
      classification: 'SIGNAL_REQUIRING_REVIEW',
      subjectActorUserId: params.subjectActorUserId,
      subjectActorPartyId: params.subjectActorPartyId,
      subjectIdentifier: params.subjectIdentifier,
      organizationId: params.organizationId,
      projectId: params.projectId,
      targetEntityType: params.targetEntityType,
      targetEntityId: params.targetEntityId,
      reasonSummary: params.reasonSummary,
      deduplicationKey: params.deduplicationKey,
      occurrenceCount: Math.max(params.supportingEvents.length, 1),
      thresholdConfigured: params.rule.thresholdCount,
      windowMinutesConfigured: params.rule.windowMinutes,
      supportingEventIds: supportingIds,
      firstObservedAt: params.supportingEvents[0]?.timestamp || now,
      lastObservedAt: now,
      investigationNotes: [],
      statusHistory: [
        {
          transitionId: `trn_${Date.now()}_init`,
          alertId,
          fromStatus: 'NEW',
          toStatus: 'OPEN',
          changedByUserId: 'SYSTEM',
          changedByName: 'MATIP Security Signal Engine',
          reason: `Signal opened automatically when rule '${params.rule.ruleCode}' reached threshold (${params.rule.thresholdCount} within ${params.rule.windowMinutes}m).`,
          timestamp: now
        }
      ],
      createdAt: now,
      updatedAt: now
    };

    const saved = this.repo.saveSecurityAlert(newAlert, false);

    // Notify authorized MADOX_ADMIN recipients in-app via existing NotificationCommunicationService
    if (params.rule.notifyAdminsInApp) {
      const adminParties = this.repo
        .getAllParties()
        .filter(p => Array.isArray(p.roles) && p.roles.includes('MADOX_ADMIN'));

      for (const adminParty of adminParties) {
        try {
          this.notificationService.sendNotification({
            recipientPartyId: adminParty.partyId,
            category: 'ACCOUNT_SECURITY',
            eventType: `SECURITY_SIGNAL_${params.rule.ruleCode}`,
            priority: params.rule.severity === 'CRITICAL' || params.rule.severity === 'HIGH' ? 'HIGH' : 'NORMAL',
            title: `[Security Review Signal] ${newAlert.alertNumber}: ${newAlert.title}`,
            message: newAlert.reasonSummary,
            relatedEntityType: 'SECURITY_ALERT',
            relatedEntityId: newAlert.alertId,
            destinationRoute: `/admin/security?alertId=${encodeURIComponent(newAlert.alertId)}`,
            channels: ['IN_APP'],
            isMandatory: true,
            idempotencyKey: `notif_${newAlert.alertId}_${adminParty.partyId}`
          });
        } catch {
          // Non-blocking notification dispatch
        }
      }
    }

    return saved;
  }

  // =========================================================================
  // PHASE 6: SECURITY MONITORING DASHBOARD
  // =========================================================================

  public getSecurityDashboard(
    rawContext: AuthorizationContext | AuthContext,
    windowHours = 24
  ): SecurityDashboardMetrics {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'read', 'security', {
      targetPartyId: ctx.partyId
    });

    const allEvents = this.repo.getAuditJournal();
    const allAlerts = this.repo
      .getAllSecurityAlerts()
      .sort((a, b) => b.lastObservedAt.localeCompare(a.lastObservedAt));

    const failedAuth = allEvents.filter(
      e =>
        e.recordType === 'User.LoginFailure' ||
        e.recordType === 'Otp.FailedAttempt' ||
        e.action === 'LOGIN_FAILURE'
    ).length;

    const unauthEvents = allEvents.filter(
      e => e.recordType === 'AUTH_DENIED' || e.outcome === 'DENIED'
    ).length;

    const roleChanges = allEvents.filter(
      e => e.action === 'ROLE_CHANGE' || e.payload.action === 'UPDATE_ROLES'
    ).length;

    const securitySensitiveChanges = allEvents.filter(
      e =>
        e.isRestrictedSecurityEvent &&
        (e.action === 'PASSWORD_CHANGE' ||
          e.action === 'ROLE_CHANGE' ||
          e.action === 'ACCOUNT_STATUS_CHANGE' ||
          e.action === 'SECURITY_CONFIG_CHANGE' ||
          e.action === 'RETENTION_POLICY_UPDATED')
    ).length;

    const sensitiveExports = allEvents.filter(
      e => e.action === 'EXPORT' || (e.category === 'REPORTING_EXPORT' && /export/i.test(e.eventType))
    ).length;

    const recentAdminActions = allEvents.filter(
      e =>
        e.actorRole === 'MADOX_ADMIN' ||
        e.category === 'SYSTEM_CONFIGURATION' ||
        e.category === 'ROLE_PERMISSION_ACCESS'
    );

    const invalidSessionEvents = allEvents.filter(
      e =>
        e.recordType === 'Session.InvalidTokenAttempt' ||
        e.action === 'INVALID_SESSION_TOKEN'
    ).length;

    const bySeverity: Record<SecurityAlertSeverity, number> = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      CRITICAL: 0
    };
    for (const a of allAlerts) {
      if (a.status === 'OPEN' || a.status === 'UNDER_REVIEW') {
        bySeverity[a.severity] = (bySeverity[a.severity] || 0) + 1;
      }
    }

    return {
      generatedAt: new Date().toISOString(),
      windowHours,
      recordedEventIndicators: {
        totalAuditEvents: allEvents.length,
        failedAuthenticationAttempts: failedAuth,
        unauthorizedAccessEvents: unauthEvents,
        permissionAndRoleChanges: roleChanges,
        securitySensitiveChanges,
        sensitiveExportEvents: sensitiveExports,
        recentAdministrativeActions: recentAdminActions.length,
        invalidSessionOrTokenEvents: invalidSessionEvents,
        auditProcessingFailures: this.repo.getAuditProcessingFailures()
      },
      alertIndicators: {
        totalAlerts: allAlerts.length,
        openAlerts: allAlerts.filter(a => a.status === 'OPEN').length,
        underReviewAlerts: allAlerts.filter(a => a.status === 'UNDER_REVIEW').length,
        resolvedConfirmedIncidents: allAlerts.filter(
          a => a.status === 'RESOLVED' && a.confirmedIncident === true
        ).length,
        resolvedNonIncidentReviews: allAlerts.filter(
          a => a.status === 'RESOLVED' && a.confirmedIncident !== true
        ).length,
        falsePositiveAlerts: allAlerts.filter(a => a.status === 'FALSE_POSITIVE').length,
        bySeverity
      },
      journalIntegrity: this.repo.verifyAuditJournalDetailed(),
      activeAlerts: allAlerts.filter(a => a.status === 'OPEN' || a.status === 'UNDER_REVIEW').slice(0, 25),
      recentSecurityEvents: allEvents
        .filter(e => e.isRestrictedSecurityEvent || e.outcome !== 'SUCCESS')
        .sort((a, b) => b.sequenceIndex - a.sequenceIndex)
        .slice(0, 20),
      recentAdminActions: recentAdminActions
        .sort((a, b) => b.sequenceIndex - a.sequenceIndex)
        .slice(0, 15),
      detectionRules: this.repo.getAllSecurityRules(),
      monitoringCapabilitiesAndLimitations: {
        implementedCapabilities: [
          'In-application SHA-256 hash-chained audit journal across all 19 MATIP operational and administrative categories.',
          'Automatic redaction of passwords, PBKDF2 hashes/salts, session/reset/invitation tokens, OTP codes, API keys, and binary payloads prior to hashing and storage.',
          'Threshold-based signal detection with automatic deduplication/aggregation for repeated failed logins, repeated authorization denials (AUTH_DENIED), privileged role changes, restricted record access attempts, unusual export volume, invalid session tokens, and security configuration changes.',
          'Structured alert investigation lifecycle (OPEN -> UNDER_REVIEW -> RESOLVED / FALSE_POSITIVE) with append-only reviewer notes and self-auditing state transitions.'
        ],
        documentedLimitations: [
          'In-memory repository persistence: While the SHA-256 hash chain detects any in-memory block modification or out-of-order tampering during runtime, production deployments must ship audit blocks to an external write-once/append-only store (e.g., PostgreSQL append-only table + immutable object storage) to survive process restarts and prevent host-level memory reset.',
          'Network-layer and infrastructure telemetry (DDoS volumetric traffic, TLS fingerprint anomalies, BGP/ASN reputation, and hardware geolocation spoofing) are not collected by the Node.js application layer and must be monitored via upstream WAF/reverse-proxy logs.',
          'Statutory retention periods for financial and agricultural trade records are configured with conservative operational minimums (1–7 years) and require jurisdiction-specific legal counsel sign-off before enabling automated archival purges.'
        ]
      }
    };
  }

  // =========================================================================
  // PHASE 7: ALERT INVESTIGATION & MANAGEMENT WORKFLOW
  // =========================================================================

  public listSecurityAlerts(
    filters: {
      status?: SecurityAlertStatus | 'ALL';
      severity?: SecurityAlertSeverity | 'ALL';
      ruleCode?: SecuritySignalRuleCode | 'ALL';
      assignedReviewerUserId?: string;
      q?: string;
    },
    rawContext: AuthorizationContext | AuthContext
  ): SecurityAlert[] {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'read', 'security', { targetPartyId: ctx.partyId });

    const q = (filters.q || '').trim().toLowerCase();

    return this.repo
      .getAllSecurityAlerts()
      .filter(a => {
        if (filters.status && filters.status !== 'ALL' && a.status !== filters.status) return false;
        if (filters.severity && filters.severity !== 'ALL' && a.severity !== filters.severity) return false;
        if (filters.ruleCode && filters.ruleCode !== 'ALL' && a.ruleCode !== filters.ruleCode) return false;
        if (filters.assignedReviewerUserId && a.assignedReviewerUserId !== filters.assignedReviewerUserId) {
          return false;
        }
        if (q) {
          const hay = `${a.alertNumber} ${a.title} ${a.ruleCode} ${a.subjectIdentifier || ''} ${a.reasonSummary}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.lastObservedAt.localeCompare(a.lastObservedAt));
  }

  public getSecurityAlert(
    alertId: string,
    rawContext: AuthorizationContext | AuthContext
  ): { alert: SecurityAlert; supportingEvents: AuditTrailEvent[] } {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'read', 'security', { targetPartyId: ctx.partyId });

    const alert = this.repo.getSecurityAlert(alertId);
    if (!alert) {
      throw new Error(`NOT_FOUND: Security alert '${alertId}' not found.`);
    }

    const supportingEvents = alert.supportingEventIds
      .map(id => this.repo.getAuditEventById(id))
      .filter((e): e is AuditTrailEvent => Boolean(e))
      .sort((a, b) => b.sequenceIndex - a.sequenceIndex);

    return { alert, supportingEvents };
  }

  public createManualSecurityAlert(
    input: {
      title: string;
      severity: SecurityAlertSeverity;
      ruleCode?: SecuritySignalRuleCode;
      reasonSummary: string;
      subjectIdentifier?: string;
      supportingEventIds?: string[];
      organizationId?: string;
    },
    rawContext: AuthorizationContext | AuthContext
  ): SecurityAlert {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'manage', 'security', { targetPartyId: ctx.partyId });

    if (!input.title?.trim() || !input.reasonSummary?.trim()) {
      throw new Error('VALIDATION_ERROR: Alert title and reason summary are required.');
    }

    const now = new Date().toISOString();
    const allAlerts = this.repo.getAllSecurityAlerts();
    const alertNumber = `SEC-2026-${String(allAlerts.length + 1001).padStart(4, '0')}`;
    const alertId = `sal_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const user = this.repo.getUser(ctx.userId);
    const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : ctx.userId;

    const alert: SecurityAlert = {
      alertId,
      alertNumber,
      ruleCode: input.ruleCode || 'UNEXPECTED_ADMIN_ACTION',
      title: input.title.trim(),
      severity: input.severity || 'MEDIUM',
      status: 'OPEN',
      classification: 'SIGNAL_REQUIRING_REVIEW',
      subjectIdentifier: input.subjectIdentifier?.trim(),
      organizationId: input.organizationId,
      reasonSummary: input.reasonSummary.trim(),
      deduplicationKey: `MANUAL:${alertId}`,
      occurrenceCount: 1,
      thresholdConfigured: 1,
      windowMinutesConfigured: 60,
      supportingEventIds: input.supportingEventIds || [],
      firstObservedAt: now,
      lastObservedAt: now,
      investigationNotes: [],
      statusHistory: [
        {
          transitionId: `trn_${Date.now()}_manual`,
          alertId,
          fromStatus: 'NEW',
          toStatus: 'OPEN',
          changedByUserId: ctx.userId,
          changedByName: actorName,
          reason: `Manually opened by administrator: ${input.reasonSummary.trim()}`,
          timestamp: now
        }
      ],
      createdAt: now,
      updatedAt: now
    };

    const saved = this.repo.saveSecurityAlert(alert, true);

    this.recordEvent(
      {
        recordType: 'SecurityAlert.Created',
        recordId: alert.alertId,
        category: 'SECURITY_MONITORING_ALERT',
        action: 'CREATE_ALERT',
        targetEntityType: 'SECURITY_ALERT',
        targetEntityId: alert.alertId,
        targetReferenceCode: alert.alertNumber,
        targetDestinationUrl: `/admin/security?alertId=${alert.alertId}`,
        summary: `Security alert ${alert.alertNumber} ('${alert.title}') opened for review by ${actorName}`,
        afterState: { status: alert.status, severity: alert.severity, title: alert.title },
        isRestrictedSecurityEvent: true
      },
      ctx
    );

    return saved;
  }

  public assignSecurityAlert(
    alertId: string,
    reviewerUserId: string,
    rawContext: AuthorizationContext | AuthContext
  ): SecurityAlert {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'assign', 'security', { targetPartyId: ctx.partyId });

    const alert = this.repo.getSecurityAlert(alertId);
    if (!alert) {
      throw new Error(`NOT_FOUND: Security alert '${alertId}' not found.`);
    }

    if (!reviewerUserId?.trim()) {
      throw new Error('VALIDATION_ERROR: Reviewer userId is required.');
    }

    const reviewerUser = this.repo.getUser(reviewerUserId.trim());
    const reviewerName = reviewerUser
      ? `${reviewerUser.firstName} ${reviewerUser.lastName}`.trim()
      : reviewerUserId.trim();

    const prevStatus = alert.status;
    const prevReviewer = alert.assignedReviewerUserId;
    const now = new Date().toISOString();

    alert.assignedReviewerUserId = reviewerUserId.trim();
    alert.assignedReviewerPartyId = reviewerUser?.partyId;
    alert.assignedReviewerName = reviewerName;
    alert.assignedAt = now;

    if (alert.status === 'OPEN') {
      alert.status = 'UNDER_REVIEW';
      alert.statusHistory.push({
        transitionId: `trn_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        alertId: alert.alertId,
        fromStatus: 'OPEN',
        toStatus: 'UNDER_REVIEW',
        changedByUserId: ctx.userId,
        changedByName: reviewerName,
        reason: `Assigned to reviewer ${reviewerName}`,
        timestamp: now
      });
    }
    alert.updatedAt = now;

    const saved = this.repo.saveSecurityAlert(alert, true);

    this.recordEvent(
      {
        recordType: 'SecurityAlert.Assigned',
        recordId: alert.alertId,
        category: 'SECURITY_MONITORING_ALERT',
        action: 'ASSIGN_ALERT',
        targetEntityType: 'SECURITY_ALERT',
        targetEntityId: alert.alertId,
        targetReferenceCode: alert.alertNumber,
        targetDestinationUrl: `/admin/security?alertId=${alert.alertId}`,
        beforeState: { assignedReviewerUserId: prevReviewer, status: prevStatus },
        afterState: { assignedReviewerUserId: alert.assignedReviewerUserId, status: alert.status },
        summary: `Security alert ${alert.alertNumber} assigned to reviewer '${reviewerName}' (status: ${alert.status})`,
        isRestrictedSecurityEvent: true
      },
      ctx
    );

    return saved;
  }

  public addInvestigationNote(
    alertId: string,
    noteText: string,
    rawContext: AuthorizationContext | AuthContext
  ): SecurityAlert {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'review', 'security', { targetPartyId: ctx.partyId });

    const alert = this.repo.getSecurityAlert(alertId);
    if (!alert) {
      throw new Error(`NOT_FOUND: Security alert '${alertId}' not found.`);
    }

    const cleanNote = (noteText || '').trim();
    if (!cleanNote) {
      throw new Error('VALIDATION_ERROR: Investigation note text cannot be empty.');
    }

    const now = new Date().toISOString();
    const user = this.repo.getUser(ctx.userId);
    const authorName = user ? `${user.firstName} ${user.lastName}`.trim() : ctx.userId;

    const note: SecurityInvestigationNote = {
      noteId: `sin_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      alertId: alert.alertId,
      authorUserId: ctx.userId,
      authorPartyId: ctx.partyId,
      authorName,
      authorRole: ctx.roles[0],
      noteText: cleanNote,
      createdAt: now
    };

    alert.investigationNotes.push(note);
    alert.updatedAt = now;

    const saved = this.repo.saveSecurityAlert(alert, true);

    this.recordEvent(
      {
        recordType: 'SecurityAlert.NoteAdded',
        recordId: alert.alertId,
        category: 'SECURITY_MONITORING_ALERT',
        action: 'ADD_INVESTIGATION_NOTE',
        targetEntityType: 'SECURITY_ALERT',
        targetEntityId: alert.alertId,
        targetReferenceCode: alert.alertNumber,
        targetDestinationUrl: `/admin/security?alertId=${alert.alertId}`,
        summary: `Investigation note added to security alert ${alert.alertNumber} by ${authorName}`,
        afterState: { noteId: note.noteId, noteText: cleanNote },
        isRestrictedSecurityEvent: true
      },
      ctx
    );

    return saved;
  }

  public updateSecurityAlertStatus(
    alertId: string,
    input: {
      status: SecurityAlertStatus;
      reason: string;
      confirmedIncident?: boolean;
    },
    rawContext: AuthorizationContext | AuthContext
  ): SecurityAlert {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'resolve', 'security', { targetPartyId: ctx.partyId });

    const alert = this.repo.getSecurityAlert(alertId);
    if (!alert) {
      throw new Error(`NOT_FOUND: Security alert '${alertId}' not found.`);
    }

    const validStatuses: SecurityAlertStatus[] = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'FALSE_POSITIVE'];
    if (!validStatuses.includes(input.status)) {
      throw new Error(`VALIDATION_ERROR: Invalid alert status '${input.status}'.`);
    }

    const cleanReason = (input.reason || '').trim();
    if (!cleanReason) {
      throw new Error('VALIDATION_ERROR: A reason or resolution summary is required when changing alert status.');
    }

    const prevStatus = alert.status;
    const prevClassification = alert.classification;
    const now = new Date().toISOString();
    const user = this.repo.getUser(ctx.userId);
    const actorName = user ? `${user.firstName} ${user.lastName}`.trim() : ctx.userId;

    alert.status = input.status;
    alert.updatedAt = now;

    if (input.status === 'RESOLVED') {
      alert.resolutionSummary = cleanReason;
      alert.confirmedIncident = Boolean(input.confirmedIncident);
      alert.classification = input.confirmedIncident
        ? 'CONFIRMED_SECURITY_INCIDENT'
        : 'SIGNAL_REQUIRING_REVIEW';
      alert.resolvedByUserId = ctx.userId;
      alert.resolvedAt = now;
    } else if (input.status === 'FALSE_POSITIVE') {
      alert.falsePositiveReason = cleanReason;
      alert.confirmedIncident = false;
      alert.classification = 'DISMISSED_FALSE_POSITIVE';
      alert.resolvedByUserId = ctx.userId;
      alert.resolvedAt = now;
    } else {
      alert.classification = 'SIGNAL_REQUIRING_REVIEW';
    }

    alert.statusHistory.push({
      transitionId: `trn_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      alertId: alert.alertId,
      fromStatus: prevStatus,
      toStatus: input.status,
      changedByUserId: ctx.userId,
      changedByName: actorName,
      reason: cleanReason,
      timestamp: now
    });

    const saved = this.repo.saveSecurityAlert(alert, true);

    this.recordEvent(
      {
        recordType:
          input.status === 'FALSE_POSITIVE'
            ? 'SecurityAlert.FalsePositive'
            : input.status === 'RESOLVED'
              ? 'SecurityAlert.Resolved'
              : 'SecurityAlert.StatusChanged',
        recordId: alert.alertId,
        category: 'SECURITY_MONITORING_ALERT',
        action: `ALERT_STATUS_${input.status}`,
        targetEntityType: 'SECURITY_ALERT',
        targetEntityId: alert.alertId,
        targetReferenceCode: alert.alertNumber,
        targetDestinationUrl: `/admin/security?alertId=${alert.alertId}`,
        beforeState: { status: prevStatus, classification: prevClassification },
        afterState: {
          status: alert.status,
          classification: alert.classification,
          reason: cleanReason,
          confirmedIncident: alert.confirmedIncident
        },
        summary: `Security alert ${alert.alertNumber} transitioned from ${prevStatus} to ${input.status} by ${actorName}: ${cleanReason}`,
        isRestrictedSecurityEvent: true
      },
      ctx
    );

    return saved;
  }

  public updateSecurityRuleConfig(
    ruleCode: SecuritySignalRuleCode,
    updates: {
      enabled?: boolean;
      severity?: SecurityAlertSeverity;
      thresholdCount?: number;
      windowMinutes?: number;
      deduplicationWindowMinutes?: number;
      notifyAdminsInApp?: boolean;
    },
    rawContext: AuthorizationContext | AuthContext
  ): SecuritySignalRuleConfig {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'manage', 'security', { targetPartyId: ctx.partyId });

    const existing = this.repo.getSecurityRule(ruleCode);
    if (!existing) {
      throw new Error(`NOT_FOUND: Security detection rule '${ruleCode}' not found.`);
    }

    if (updates.thresholdCount !== undefined && (updates.thresholdCount < 1 || updates.thresholdCount > 1000)) {
      throw new Error('VALIDATION_ERROR: thresholdCount must be between 1 and 1000.');
    }
    if (updates.windowMinutes !== undefined && (updates.windowMinutes < 1 || updates.windowMinutes > 10080)) {
      throw new Error('VALIDATION_ERROR: windowMinutes must be between 1 and 10080.');
    }

    const beforeState = { ...existing };
    const updated: SecuritySignalRuleConfig = {
      ...existing,
      enabled: updates.enabled !== undefined ? Boolean(updates.enabled) : existing.enabled,
      severity: updates.severity || existing.severity,
      thresholdCount: updates.thresholdCount !== undefined ? Number(updates.thresholdCount) : existing.thresholdCount,
      windowMinutes: updates.windowMinutes !== undefined ? Number(updates.windowMinutes) : existing.windowMinutes,
      deduplicationWindowMinutes:
        updates.deduplicationWindowMinutes !== undefined
          ? Number(updates.deduplicationWindowMinutes)
          : existing.deduplicationWindowMinutes,
      notifyAdminsInApp:
        updates.notifyAdminsInApp !== undefined ? Boolean(updates.notifyAdminsInApp) : existing.notifyAdminsInApp,
      updatedAt: new Date().toISOString(),
      updatedByUserId: ctx.userId
    };

    const saved = this.repo.saveSecurityRule(updated, true);

    this.recordEvent(
      {
        recordType: 'SecurityRule.Updated',
        recordId: ruleCode,
        category: 'SYSTEM_CONFIGURATION',
        action: 'SECURITY_CONFIG_CHANGE',
        targetEntityType: 'SECURITY_RULE',
        targetEntityId: ruleCode,
        targetDestinationUrl: '/admin/security',
        beforeState,
        afterState: saved,
        summary: `Security monitoring rule '${ruleCode}' updated (enabled=${saved.enabled}, threshold=${saved.thresholdCount}/${saved.windowMinutes}m)`,
        isRestrictedSecurityEvent: true
      },
      ctx
    );

    return saved;
  }

  // =========================================================================
  // PHASE 9: RETENTION POLICIES, PRIVACY & AUTHORIZED EXPORTS
  // =========================================================================

  public listRetentionPolicies(
    rawContext: AuthorizationContext | AuthContext
  ): AuditRetentionPolicy[] {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'read', 'audits', {
      targetOrganizationId: ctx.organizationId,
      targetPartyId: ctx.partyId
    });
    return this.repo.getAllAuditRetentionPolicies();
  }

  public updateRetentionPolicy(
    category: AuditEventCategory,
    updates: {
      retentionDays?: number;
      legalHoldActive?: boolean;
      archiveBeforePurge?: boolean;
      complianceNote?: string;
    },
    rawContext: AuthorizationContext | AuthContext
  ): AuditRetentionPolicy {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'manage', 'audits', { targetPartyId: ctx.partyId });

    const existing = this.repo.getAuditRetentionPolicy(category);
    if (!existing) {
      throw new Error(`NOT_FOUND: Retention policy for category '${category}' not found.`);
    }

    if (updates.retentionDays !== undefined) {
      const requestedDays = Number(updates.retentionDays);
      if (Number.isNaN(requestedDays) || requestedDays < existing.minRequiredDays) {
        throw new Error(
          `VALIDATION_ERROR: Retention period for '${category}' cannot be set below the minimum required operational/compliance floor of ${existing.minRequiredDays} days.`
        );
      }
    }

    const beforeState = { ...existing };
    const updated: AuditRetentionPolicy = {
      ...existing,
      retentionDays: updates.retentionDays !== undefined ? Number(updates.retentionDays) : existing.retentionDays,
      legalHoldActive:
        updates.legalHoldActive !== undefined ? Boolean(updates.legalHoldActive) : existing.legalHoldActive,
      archiveBeforePurge:
        updates.archiveBeforePurge !== undefined ? Boolean(updates.archiveBeforePurge) : existing.archiveBeforePurge,
      complianceNote: updates.complianceNote !== undefined ? updates.complianceNote.trim() : existing.complianceNote,
      updatedByUserId: ctx.userId,
      updatedAt: new Date().toISOString()
    };

    const saved = this.repo.saveAuditRetentionPolicy(updated, true);

    this.recordEvent(
      {
        recordType: 'AuditRetentionPolicy.Updated',
        recordId: saved.policyId,
        category: 'SYSTEM_CONFIGURATION',
        action: 'RETENTION_POLICY_UPDATED',
        targetEntityType: 'AUDIT_RETENTION_POLICY',
        targetEntityId: saved.policyId,
        targetDestinationUrl: '/admin/audit?tab=retention',
        beforeState,
        afterState: saved,
        summary: `Audit retention policy for '${category}' updated to ${saved.retentionDays} days (legalHold=${saved.legalHoldActive})`,
        isRestrictedSecurityEvent: true
      },
      ctx
    );

    return saved;
  }

  /**
   * Generates an authorized, redacted export of audit records (CSV or JSON)
   * and logs the export action in the audit trail itself.
   */
  public exportAuditTrail(
    request: AuditExportRequest,
    rawContext: AuthorizationContext | AuthContext
  ): AuditExportResult {
    const ctx = this.normalizeContext(rawContext);
    this.authzService.enforce(ctx, 'export', 'audits', {
      targetOrganizationId: ctx.organizationId,
      targetPartyId: ctx.partyId
    });

    const format = request.format === 'CSV' ? 'CSV' : 'JSON';
    // Config-driven export row cap (System Configuration: reporting.max_export_rows_limit).
    const configuredExportLimit = this.repo.getEffectiveConfigNumber(
      'reporting.max_export_rows_limit',
      { organizationId: ctx.organizationId },
      10000
    );
    const exportRowLimit = Math.max(100, Math.min(100000, Math.floor(configuredExportLimit)));
    const queryResult = this.queryAuditEvents(
      {
        ...(request.filters || {}),
        page: 1,
        pageSize: exportRowLimit
      },
      ctx
    );

    let redactedFieldCount = 0;
    const sanitizedExportRows = queryResult.events.map(e => {
      redactedFieldCount += e.redactedFields.length;
      const { sanitized: safePayload } = sanitizeForAudit(e.payload, e.recordType);
      return {
        eventId: e.eventId,
        sequenceIndex: e.sequenceIndex,
        timestamp: e.timestamp,
        category: e.category,
        eventType: e.eventType,
        action: e.action,
        outcome: e.outcome,
        actorUserId: e.actorUserId,
        actorPartyId: e.actorPartyId || '',
        actorRole: e.actorRole || '',
        actorType: e.actorType,
        organizationId: e.organizationId || '',
        projectId: e.projectId || '',
        targetEntityType: e.targetEntityType,
        targetEntityId: e.targetEntityId,
        summary: e.summary,
        redactedFields: e.redactedFields,
        payloadHash: e.payloadHash,
        blockHash: e.blockHash,
        payload: safePayload
      };
    });

    const generatedAt = new Date().toISOString();
    const exportId = `aex_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    let content = '';
    let mimeType = 'application/json';
    let filename = `matip-audit-export-${exportId}.json`;

    if (format === 'CSV') {
      mimeType = 'text/csv; charset=utf-8';
      filename = `matip-audit-export-${exportId}.csv`;
      const headers = [
        'Event ID',
        'Sequence',
        'Timestamp',
        'Category',
        'Event Type',
        'Action',
        'Outcome',
        'Actor User ID',
        'Actor Role',
        'Actor Type',
        'Organization ID',
        'Project ID',
        'Target Entity Type',
        'Target Entity ID',
        'Summary',
        'Payload Hash',
        'Block Hash'
      ];
      const escapeCsv = (val: unknown) => {
        const s = String(val ?? '').replace(/"/g, '""');
        return `"${s}"`;
      };
      const rows = sanitizedExportRows.map(r =>
        [
          r.eventId,
          r.sequenceIndex,
          r.timestamp,
          r.category,
          r.eventType,
          r.action,
          r.outcome,
          r.actorUserId,
          r.actorRole,
          r.actorType,
          r.organizationId,
          r.projectId,
          r.targetEntityType,
          r.targetEntityId,
          r.summary,
          r.payloadHash,
          r.blockHash
        ]
          .map(escapeCsv)
          .join(',')
      );
      content = [headers.join(','), ...rows].join('\n');
    } else {
      content = JSON.stringify(
        {
          exportId,
          generatedAt,
          exportedByUserId: ctx.userId,
          recordCount: sanitizedExportRows.length,
          integrityVerified: queryResult.integrityStatus.valid,
          headBlockHash: queryResult.integrityStatus.headBlockHash,
          events: sanitizedExportRows
        },
        null,
        2
      );
    }

    // Record the export action in the audit trail itself
    const auditEvt = this.recordEvent(
      {
        recordType: 'Audit.Exported',
        recordId: exportId,
        eventType: 'Audit.Exported',
        category: 'REPORTING_EXPORT',
        action: 'EXPORT',
        targetEntityType: 'AUDIT_EXPORT',
        targetEntityId: exportId,
        organizationId: ctx.organizationId,
        projectId: ctx.projectId,
        summary: `Authorized ${format} export of ${sanitizedExportRows.length} audit events by user '${ctx.userId}'${request.reason ? ` (Reason: ${request.reason})` : ''}`,
        payload: {
          exportId,
          format,
          recordCount: sanitizedExportRows.length,
          reason: request.reason || 'Administrative audit review',
          filters: request.filters || {}
        },
        isRestrictedSecurityEvent: true
      },
      ctx
    );

    return {
      exportId,
      format,
      filename,
      mimeType,
      recordCount: sanitizedExportRows.length,
      redactedFieldCount,
      generatedAt,
      exportedByUserId: ctx.userId,
      content,
      auditEventId: auditEvt.eventId
    };
  }
}
