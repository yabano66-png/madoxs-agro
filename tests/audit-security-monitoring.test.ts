/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 37 — Audit Trail, System Activity & Security Monitoring Tests
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuditSecurityMonitoringService } from '../src/services/audit-security-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { NotificationCommunicationService } from '../src/services/notification-communication-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { AdminService } from '../src/services/admin-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthorizationContext } from '../src/types/authorization.ts';

describe('Module 37: Audit Trail, System Activity & Security Monitoring', () => {
  let repo: MatipRepository;
  let authzService: AuthorizationService;
  let notificationService: NotificationCommunicationService;
  let auditSecurityService: AuditSecurityMonitoringService;
  let authService: AuthService;
  let adminService: AdminService;
  let server: http.Server;
  let baseUrl = '';

  const adminCtx: AuthorizationContext = {
    userId: 'usr_admin_37',
    partyId: 'pty_admin_37',
    roles: ['MADOX_ADMIN'],
    organizationId: 'org_madox_hq'
  };

  const financierCtx: AuthorizationContext = {
    userId: 'usr_financier_37',
    partyId: 'pty_financier_37',
    roles: ['FINANCIER'],
    organizationId: 'org_sahel_fin'
  };

  const customerCareCtx: AuthorizationContext = {
    userId: 'usr_care_37',
    partyId: 'pty_care_37',
    roles: ['CUSTOMER_CARE'],
    organizationId: 'org_madox_hq'
  };

  const progManagerOrgACtx: AuthorizationContext = {
    userId: 'usr_pm_kano',
    partyId: 'pty_pm_kano',
    roles: ['PROGRAMME_MANAGER'],
    organizationId: 'org_kano_coop',
    projectId: 'prj_kano_wheat'
  };

  const progManagerOrgBCtx: AuthorizationContext = {
    userId: 'usr_pm_kaduna',
    partyId: 'pty_pm_kaduna',
    roles: ['PROGRAMME_MANAGER'],
    organizationId: 'org_kaduna_grains',
    projectId: 'prj_kaduna_maize'
  };

  const farmerCtx: AuthorizationContext = {
    userId: 'usr_farmer_37',
    partyId: 'pty_farmer_37',
    roles: ['FARMER'],
    organizationId: 'org_kano_coop'
  };

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    notificationService = new NotificationCommunicationService(repo);
    auditSecurityService = new AuditSecurityMonitoringService(repo, authzService, notificationService);
    authService = new AuthService(repo);
    adminService = new AdminService(repo);

    // Seed dedicated Admin & Farmer users/parties for HTTP and RBAC tests
    repo.saveParty({
      partyId: 'pty_admin_37',
      partyType: 'PERSON',
      displayName: 'Bello Danbatta (Security Admin)',
      roles: ['MADOX_ADMIN'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_admin_37',
      partyId: 'pty_admin_37',
      email: 'security.admin37@madox.agric',
      phone: '+2348099000037',
      firstName: 'Bello',
      lastName: 'Danbatta',
      passwordHash: 'hash',
      salt: 'salt',
      isEmailVerified: true,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      onboardingStep: 'COMPLETED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as any);

    repo.saveParty({
      partyId: 'pty_farmer_37',
      partyType: 'PERSON',
      displayName: 'Musa Ibrahim (Farmer)',
      roles: ['FARMER'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_farmer_37',
      partyId: 'pty_farmer_37',
      email: 'musa.farmer37@madox.agric',
      phone: '+2348099000038',
      firstName: 'Musa',
      lastName: 'Ibrahim',
      passwordHash: 'hash',
      salt: 'salt',
      isEmailVerified: true,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      onboardingStep: 'COMPLETED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as any);

    server = createServer(repo, 'pty_treasury');
    await new Promise<void>(resolve => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });

  // =========================================================================
  // 1. AUDIT ACCURACY, SENSITIVE REDACTION, BEFORE/AFTER DIFFS & IDEMPOTENCY
  // =========================================================================

  it('1. records structured audit events with before/after diffs, idempotency deduplication, and automatic secret redaction', () => {
    const idempotencyKey = 'idem_order_status_001';

    const event1 = auditSecurityService.recordEvent(
      {
        recordType: 'Order.StatusUpdated',
        recordId: 'ord_test_9001',
        category: 'ORDER_LOGISTICS_DELIVERY',
        action: 'STATUS_TRANSITION',
        targetEntityType: 'ORDER',
        targetEntityId: 'ord_test_9001',
        targetReferenceCode: 'ORD-2026-9001',
        targetDestinationUrl: '/orders/ord_test_9001',
        organizationId: 'org_kano_coop',
        projectId: 'prj_kano_wheat',
        idempotencyKey,
        summary: 'Order ORD-2026-9001 transitioned from CONFIRMED to IN_TRANSIT',
        beforeState: {
          status: 'CONFIRMED',
          carrierAssigned: null,
          apiKey: 'sk_live_SUPER_SECRET_12345',
          passwordHash: 'abcdef1234567890'
        },
        afterState: {
          status: 'IN_TRANSIT',
          carrierAssigned: 'car_northern_haulage',
          apiKey: 'sk_live_SUPER_SECRET_12345',
          sessionToken: 'tok_secret_session_999'
        },
        payload: {
          orderId: 'ord_test_9001',
          password: 'PlaintextPassword!123',
          otp: '849201',
          pin: '1234',
          documentDataUrl: 'data:application/pdf;base64,' + 'A'.repeat(500),
          notes: 'Dispatched from Kano central depot'
        }
      },
      progManagerOrgACtx
    );

    assert.ok(event1.eventId.startsWith('aud_'));
    assert.equal(event1.category, 'ORDER_LOGISTICS_DELIVERY');
    assert.equal(event1.outcome, 'SUCCESS');
    assert.equal(event1.actorUserId, 'usr_pm_kano');
    assert.equal(event1.organizationId, 'org_kano_coop');
    assert.equal(event1.projectId, 'prj_kano_wheat');

    // Verify changed fields detection
    assert.ok(event1.changedFields?.includes('status'));
    assert.ok(event1.changedFields?.includes('carrierAssigned'));

    // Verify automatic deep redaction of secrets and binary blobs
    const serialized = JSON.stringify(event1);
    assert.ok(!serialized.includes('PlaintextPassword!123'), 'Plaintext password must never appear in audit record');
    assert.ok(!serialized.includes('sk_live_SUPER_SECRET_12345'), 'API key must never appear in audit record');
    assert.ok(!serialized.includes('tok_secret_session_999'), 'Session token must never appear in audit record');
    assert.ok(!serialized.includes('849201'), 'OTP code must never appear in audit record');
    assert.equal(event1.payload.password, '[REDACTED]');
    assert.equal(event1.payload.otp, '[REDACTED]');
    assert.equal(event1.payload.pin, '[REDACTED]');
    assert.equal((event1.beforeState as any).apiKey, '[REDACTED]');
    assert.equal((event1.afterState as any).sessionToken, '[REDACTED]');
    assert.ok(String(event1.payload.documentDataUrl).includes('[REDACTED_BINARY_PAYLOAD'));
    assert.ok(event1.redactedFields.length >= 4);

    // Verify idempotency: retrying with the same idempotencyKey returns the exact same event without duplicating
    const countBeforeRetry = repo.getAuditJournal().length;
    const eventRetry = auditSecurityService.recordEvent(
      {
        recordType: 'Order.StatusUpdated',
        recordId: 'ord_test_9001',
        category: 'ORDER_LOGISTICS_DELIVERY',
        action: 'STATUS_TRANSITION',
        idempotencyKey,
        summary: 'Duplicate retry of Order ORD-2026-9001 transition'
      },
      progManagerOrgACtx
    );
    const countAfterRetry = repo.getAuditJournal().length;

    assert.equal(eventRetry.eventId, event1.eventId);
    assert.equal(countAfterRetry, countBeforeRetry, 'Idempotent retry must not create duplicate audit event');
  });

  it('2. separates failed/denied attempts from successful business actions', () => {
    const failedEvent = auditSecurityService.recordFailedAttempt(
      {
        recordType: 'Settlement.Release',
        recordId: 'stl_test_404',
        category: 'PAYMENT_SETTLEMENT_FINANCE',
        action: 'RELEASE_SETTLEMENT',
        outcome: 'DENIED',
        reason: 'Dual-control approval requirement not met for settlement above NGN 10,000,000',
        targetEntityType: 'SETTLEMENT',
        targetEntityId: 'stl_test_404',
        organizationId: 'org_kano_coop'
      },
      progManagerOrgACtx
    );

    assert.equal(failedEvent.outcome, 'DENIED');
    assert.equal(failedEvent.isRestrictedSecurityEvent, true);
    assert.ok(failedEvent.summary.includes('Failed attempt'));

    // Querying only SUCCESS events must exclude the denied attempt
    const successOnly = auditSecurityService.queryAuditEvents(
      { targetEntityId: 'stl_test_404', outcome: 'SUCCESS' },
      adminCtx
    );
    assert.equal(successOnly.events.length, 0);

    const deniedOnly = auditSecurityService.queryAuditEvents(
      { targetEntityId: 'stl_test_404', outcome: 'DENIED' },
      adminCtx
    );
    assert.equal(deniedOnly.events.length, 1);
    assert.equal(deniedOnly.events[0].eventId, failedEvent.eventId);
  });

  // =========================================================================
  // 2. CRYPTOGRAPHIC SHA-256 HASH CHAIN INTEGRITY & IMMUTABILITY PROTECTION
  // =========================================================================

  it('3. cryptographically verifies the SHA-256 hash chain and blocks tampering or historical deletion/modification', () => {
    const integrity = auditSecurityService.verifyIntegrity(adminCtx);
    assert.equal(integrity.valid, true);
    assert.equal(integrity.verifiedBlocks, integrity.totalBlocks);
    assert.ok(integrity.totalBlocks > 10);
    assert.equal(integrity.genesisHash, '0'.repeat(64));

    // Verify defensive cloning: mutating returned array/entry from getAuditJournal() does not corrupt internal store
    const externalCopy = repo.getAuditJournal();
    externalCopy[0].summary = 'MUTATED_EXTERNAL_SUMMARY';
    const recheckIntegrity = auditSecurityService.verifyIntegrity(adminCtx);
    assert.equal(recheckIntegrity.valid, true, 'Defensive clone must protect internal journal from caller mutation');

    // Verify explicit rejection of historical audit event modification or deletion
    const targetEventId = externalCopy[0].eventId;
    assert.throws(
      () => auditSecurityService.rejectAuditTamperingAttempt('DELETE', targetEventId, adminCtx),
      /FORBIDDEN: Historical audit events are append-only/
    );

    // Ensure the tampering attempt itself was logged in the audit trail
    const tamperEvents = auditSecurityService.queryAuditEvents(
      { targetEntityId: targetEventId, outcome: 'DENIED' },
      adminCtx
    );
    assert.ok(tamperEvents.events.some(e => e.recordType === 'AuditTamperAttempt'));
  });

  // =========================================================================
  // 3. ROLE-BASED ACCESS CONTROL, TENANT ISOLATION & ANTI-ENUMERATION
  // =========================================================================

  it('4. enforces role-based access control, organization/project boundaries, and anti-enumeration across audit queries', () => {
    // Record an Org A agricultural event and an Org B agricultural event
    const orgAEvent = auditSecurityService.recordEvent(
      {
        recordType: 'Harvest.Recorded',
        recordId: 'hrv_kano_001',
        category: 'HARVEST_COMMODITY_LOT',
        action: 'CREATE_HARVEST',
        targetEntityType: 'HARVEST',
        targetEntityId: 'hrv_kano_001',
        targetDestinationUrl: '/harvests',
        organizationId: 'org_kano_coop',
        projectId: 'prj_kano_wheat',
        summary: 'Recorded 50 MT wheat harvest for Kano Cooperative'
      },
      progManagerOrgACtx
    );

    const orgBEvent = auditSecurityService.recordEvent(
      {
        recordType: 'Harvest.Recorded',
        recordId: 'hrv_kaduna_002',
        category: 'HARVEST_COMMODITY_LOT',
        action: 'CREATE_HARVEST',
        targetEntityType: 'HARVEST',
        targetEntityId: 'hrv_kaduna_002',
        targetDestinationUrl: '/harvests',
        organizationId: 'org_kaduna_grains',
        projectId: 'prj_kaduna_maize',
        summary: 'Recorded 80 MT maize harvest for Kaduna Grains'
      },
      progManagerOrgBCtx
    );

    // 1. Programme Manager in Org A can see Org A event, but NEVER Org B event
    const orgAResults = auditSecurityService.queryAuditEvents({ pageSize: 100 }, progManagerOrgACtx);
    assert.ok(orgAResults.events.some(e => e.eventId === orgAEvent.eventId));
    assert.ok(!orgAResults.events.some(e => e.eventId === orgBEvent.eventId), 'Org A manager must not see Org B audit events');
    assert.ok(!orgAResults.events.some(e => e.isRestrictedSecurityEvent), 'Org manager must not see restricted security events');

    // 2. Anti-enumeration on getEventById: Org A manager querying Org B event gets identical FORBIDDEN error as non-existent ID
    let orgBErrMsg = '';
    let nonExistentErrMsg = '';
    try {
      auditSecurityService.getEventById(orgBEvent.eventId, progManagerOrgACtx);
    } catch (e: any) {
      orgBErrMsg = e.message;
    }
    try {
      auditSecurityService.getEventById('aud_nonexistent_999999', progManagerOrgACtx);
    } catch (e: any) {
      nonExistentErrMsg = e.message;
    }
    assert.ok(orgBErrMsg.includes('FORBIDDEN'));
    assert.equal(orgBErrMsg, nonExistentErrMsg, 'Anti-enumeration requires identical error message');

    // 3. Financier can see financial/order/procurement events, but not agriculture harvest or restricted security events
    const finResults = auditSecurityService.queryAuditEvents({ pageSize: 100 }, financierCtx);
    assert.ok(
      finResults.events.every(e =>
        [
          'PAYMENT_SETTLEMENT_FINANCE',
          'FINANCING_GRANTS',
          'ORDER_LOGISTICS_DELIVERY',
          'PROCUREMENT_WAREHOUSE',
          'DOCUMENT_COMPLIANCE_APPROVAL',
          'REPORTING_EXPORT'
        ].includes(e.category)
      )
    );

    // 4. Customer Care can only see customer care, user profile, order, and communication categories
    const careResults = auditSecurityService.queryAuditEvents({ pageSize: 100 }, customerCareCtx);
    assert.ok(
      careResults.events.every(e =>
        [
          'CUSTOMER_CARE_SUPPORT',
          'USER_ACCOUNT_PROFILE',
          'ORDER_LOGISTICS_DELIVERY',
          'COMMUNICATION_NOTIFICATION'
        ].includes(e.category)
      )
    );

    // 5. Ordinary Farmer is denied access to audit log viewer and security dashboard
    assert.throws(
      () => auditSecurityService.queryAuditEvents({}, farmerCtx),
      /Access Denied/
    );
    assert.throws(
      () => auditSecurityService.getSecurityDashboard(farmerCtx),
      /Access Denied/
    );
  });

  // =========================================================================
  // 4. REAL-TIME SECURITY SIGNAL MONITORING & ALERT DEDUPLICATION
  // =========================================================================

  it('5. detects repeated failed logins, deduplicates/aggregates repeated signals, and notifies admins', () => {
    const targetEmail = 'brute.target@madox.agric';

    // Trigger 3 failed login attempts via AuthService (threshold is 3 within 15m)
    for (let i = 0; i < 3; i++) {
      try {
        authService.login(targetEmail, 'WrongPassword123!');
      } catch {
        // expected failure
      }
    }

    const alertsAfter3 = auditSecurityService.listSecurityAlerts(
      { ruleCode: 'REPEATED_FAILED_LOGINS', q: targetEmail },
      adminCtx
    );
    assert.equal(alertsAfter3.length, 1, 'Should open exactly 1 alert when threshold of 3 failed logins is reached');
    const initialAlert = alertsAfter3[0];
    assert.equal(initialAlert.status, 'OPEN');
    assert.equal(initialAlert.classification, 'SIGNAL_REQUIRING_REVIEW');
    assert.ok(initialAlert.occurrenceCount >= 3);

    // Trigger 2 additional failed logins for the same identifier -> must aggregate into the existing alert, not create a new alert
    for (let i = 0; i < 2; i++) {
      try {
        authService.login(targetEmail, 'AnotherWrongPassword!');
      } catch {
        // expected failure
      }
    }

    const alertsAfter5 = auditSecurityService.listSecurityAlerts(
      { ruleCode: 'REPEATED_FAILED_LOGINS', q: targetEmail },
      adminCtx
    );
    assert.equal(alertsAfter5.length, 1, 'Deduplication must aggregate into the existing open alert');
    assert.equal(alertsAfter5[0].alertId, initialAlert.alertId);
    assert.ok(alertsAfter5[0].occurrenceCount >= 5);
    assert.ok(alertsAfter5[0].supportingEventIds.length >= 5);
  });

  it('6. detects repeated unauthorized access attempts, restricted resource probing, invalid session tokens, and privileged role changes', () => {
    // 1. Repeated unauthorized access against restricted finance resource by farmer
    for (let i = 0; i < 4; i++) {
      try {
        authzService.enforce(farmerCtx, 'manage', 'finance');
      } catch {
        // expected AUTH_DENIED
      }
    }

    const restrictedAlerts = auditSecurityService.listSecurityAlerts(
      { ruleCode: 'RESTRICTED_RECORD_ACCESS_ATTEMPTS', q: farmerCtx.userId },
      adminCtx
    );
    assert.ok(restrictedAlerts.length >= 1, 'Should open RESTRICTED_RECORD_ACCESS_ATTEMPTS signal');

    const unauthAlerts = auditSecurityService.listSecurityAlerts(
      { ruleCode: 'REPEATED_UNAUTHORIZED_ACCESS', q: farmerCtx.userId },
      adminCtx
    );
    assert.ok(unauthAlerts.length >= 1, 'Should open REPEATED_UNAUTHORIZED_ACCESS signal');

    // 2. Repeated invalid session token usage (threshold = 3)
    for (let i = 0; i < 3; i++) {
      const valid = authService.validateSession('invalid_token_replay_xyz');
      assert.equal(valid, undefined);
    }

    const tokenAlerts = auditSecurityService.listSecurityAlerts(
      { ruleCode: 'REPEATED_INVALID_SESSION_TOKEN' },
      adminCtx
    );
    assert.ok(tokenAlerts.length >= 1, 'Should open REPEATED_INVALID_SESSION_TOKEN signal');

    // 3. Privileged role change via AdminService on a dedicated target user
    repo.saveParty({
      partyId: 'pty_role_target_37',
      partyType: 'PERSON',
      displayName: 'Role Escalation Target',
      roles: ['FARMER'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_role_target_37',
      partyId: 'pty_role_target_37',
      email: 'role.target37@madox.agric',
      phone: '+2348099000039',
      firstName: 'Role',
      lastName: 'Target',
      passwordHash: 'hash',
      salt: 'salt',
      isEmailVerified: true,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      onboardingStep: 'COMPLETED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as any);

    const adminAuthCtx = {
      user: repo.getUser(adminCtx.userId) || ({ userId: adminCtx.userId, partyId: adminCtx.partyId } as any),
      party: repo.getParty(adminCtx.partyId) || ({ partyId: adminCtx.partyId, roles: ['MADOX_ADMIN'] } as any),
      roles: ['MADOX_ADMIN'] as any
    };

    adminService.updateUserRoles('usr_role_target_37', ['FARMER', 'FINANCIER'], adminAuthCtx as any);

    const roleAlerts = auditSecurityService.listSecurityAlerts(
      { ruleCode: 'PRIVILEGE_ESCALATION_OR_ROLE_CHANGE', q: 'usr_role_target_37' },
      adminCtx
    );
    assert.ok(roleAlerts.length >= 1, 'Privileged role assignment should open review signal');
  });

  // =========================================================================
  // 5. ALERT INVESTIGATION WORKFLOW & SECURITY DASHBOARD
  // =========================================================================

  it('7. supports full alert investigation lifecycle (Assign -> Note -> Resolve / False Positive) with self-auditing', () => {
    const manualAlert = auditSecurityService.createManualSecurityAlert(
      {
        title: 'Anomalous off-hours warehouse stock adjustment review',
        severity: 'HIGH',
        ruleCode: 'UNEXPECTED_ADMIN_ACTION',
        reasonSummary: 'Large physical inventory adjustment logged at 02:15 UTC requires supervisor verification.',
        subjectIdentifier: 'wh_kano_central'
      },
      adminCtx
    );

    assert.equal(manualAlert.status, 'OPEN');

    // 1. Assign reviewer -> transitions to UNDER_REVIEW
    const assigned = auditSecurityService.assignSecurityAlert(
      manualAlert.alertId,
      adminCtx.userId,
      adminCtx
    );
    assert.equal(assigned.status, 'UNDER_REVIEW');
    assert.equal(assigned.assignedReviewerUserId, adminCtx.userId);

    // 2. Add investigation note
    const withNote = auditSecurityService.addInvestigationNote(
      manualAlert.alertId,
      'Verified physical stock count sheet #WH-882 with Kano warehouse manager.',
      adminCtx
    );
    assert.equal(withNote.investigationNotes.length, 1);
    assert.ok(withNote.investigationNotes[0].noteText.includes('#WH-882'));

    // 3. Transitioning status without reason must fail validation
    assert.throws(
      () =>
        auditSecurityService.updateSecurityAlertStatus(
          manualAlert.alertId,
          { status: 'FALSE_POSITIVE', reason: '   ' },
          adminCtx
        ),
      /VALIDATION_ERROR/
    );

    // 4. Mark as FALSE_POSITIVE with reason
    const falsePos = auditSecurityService.updateSecurityAlertStatus(
      manualAlert.alertId,
      {
        status: 'FALSE_POSITIVE',
        reason: 'Authorized quarterly reconciliation count approved by Kano Programme Manager.'
      },
      adminCtx
    );
    assert.equal(falsePos.status, 'FALSE_POSITIVE');
    assert.equal(falsePos.classification, 'DISMISSED_FALSE_POSITIVE');
    assert.ok(falsePos.falsePositiveReason?.includes('Authorized quarterly reconciliation'));

    // 5. Verify all alert investigation actions were recorded in the audit trail
    const alertHistory = auditSecurityService.getRecordAuditHistory(
      'SECURITY_ALERT',
      manualAlert.alertId,
      adminCtx
    );
    assert.ok(alertHistory.length >= 4);
    assert.ok(alertHistory.some(e => e.recordType === 'SecurityAlert.Created'));
    assert.ok(alertHistory.some(e => e.recordType === 'SecurityAlert.Assigned'));
    assert.ok(alertHistory.some(e => e.recordType === 'SecurityAlert.NoteAdded'));
    assert.ok(alertHistory.some(e => e.recordType === 'SecurityAlert.FalsePositive'));

    // 6. Verify Security Dashboard metrics accurately distinguish recorded events, open signals, and false positives
    const dashboard = auditSecurityService.getSecurityDashboard(adminCtx);
    assert.ok(dashboard.recordedEventIndicators.totalAuditEvents > 0);
    assert.ok(dashboard.recordedEventIndicators.failedAuthenticationAttempts >= 5);
    assert.ok(dashboard.alertIndicators.falsePositiveAlerts >= 1);
    assert.equal(dashboard.journalIntegrity.valid, true);
    assert.ok(dashboard.monitoringCapabilitiesAndLimitations.implementedCapabilities.length >= 3);
    assert.ok(dashboard.monitoringCapabilitiesAndLimitations.documentedLimitations.length >= 2);
  });

  // =========================================================================
  // 6. RETENTION POLICIES, PRIVACY & AUTHORIZED EXPORTS
  // =========================================================================

  it('8. enforces retention policy compliance floors and logs authorized redacted CSV/JSON exports', () => {
    const policies = auditSecurityService.listRetentionPolicies(adminCtx);
    assert.equal(policies.length, 19, 'All 19 audit categories must have defined retention policies');

    const finPolicy = policies.find(p => p.category === 'PAYMENT_SETTLEMENT_FINANCE')!;
    assert.ok(finPolicy.minRequiredDays >= 1825);

    // Attempting to lower retention below minRequiredDays must fail
    assert.throws(
      () =>
        auditSecurityService.updateRetentionPolicy(
          'PAYMENT_SETTLEMENT_FINANCE',
          { retentionDays: 30 },
          adminCtx
        ),
      /VALIDATION_ERROR: Retention period for 'PAYMENT_SETTLEMENT_FINANCE' cannot be set below/
    );

    // Valid retention update + legal hold toggle succeeds and is audited
    const updatedPolicy = auditSecurityService.updateRetentionPolicy(
      'PAYMENT_SETTLEMENT_FINANCE',
      { retentionDays: 2920, legalHoldActive: true, complianceNote: 'Extended to 8 years per audit committee' },
      adminCtx
    );
    assert.equal(updatedPolicy.retentionDays, 2920);
    assert.equal(updatedPolicy.legalHoldActive, true);

    // Authorized CSV & JSON exports
    const csvExport = auditSecurityService.exportAuditTrail(
      {
        format: 'CSV',
        filters: { category: 'ORDER_LOGISTICS_DELIVERY' },
        reason: 'External logistics compliance review'
      },
      adminCtx
    );
    assert.equal(csvExport.format, 'CSV');
    assert.ok(csvExport.content.includes('Event ID,Sequence,Timestamp,Category'));
    assert.ok(!csvExport.content.includes('PlaintextPassword!123'));
    assert.ok(csvExport.auditEventId.startsWith('aud_'));

    const jsonExport = auditSecurityService.exportAuditTrail(
      {
        format: 'JSON',
        reason: 'Quarterly security archival'
      },
      adminCtx
    );
    assert.equal(jsonExport.format, 'JSON');
    const parsedExport = JSON.parse(jsonExport.content);
    assert.equal(parsedExport.integrityVerified, true);
    assert.ok(Array.isArray(parsedExport.events));

    // Verify export was audited
    const exportAuditEvent = auditSecurityService.getEventById(jsonExport.auditEventId, adminCtx);
    assert.equal(exportAuditEvent.recordType, 'Audit.Exported');
    assert.equal(exportAuditEvent.category, 'REPORTING_EXPORT');
  });

  // =========================================================================
  // 7. END-TO-END HTTP API & HTML WORKSPACE VERIFICATION
  // =========================================================================

  it('9. serves /admin/audit, /admin/security, /api/v1/audit/*, and /api/v1/security/* with strict RBAC', async () => {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 3600_000).toISOString();

    const adminToken = 'tok_admin_37_http';
    repo.saveSession({
      sessionId: 'ses_admin_37',
      userId: 'usr_admin_37',
      partyId: 'pty_admin_37',
      roles: ['MADOX_ADMIN'],
      token: adminToken,
      createdAt: now.toISOString(),
      expiresAt,
      isRevoked: false
    } as any);
    const adminHeaders = {
      Authorization: `Bearer ${adminToken}`,
      'Content-Type': 'application/json'
    };

    const farmerToken = 'tok_farmer_37_http';
    repo.saveSession({
      sessionId: 'ses_farmer_37',
      userId: 'usr_farmer_37',
      partyId: 'pty_farmer_37',
      roles: ['FARMER'],
      token: farmerToken,
      createdAt: now.toISOString(),
      expiresAt,
      isRevoked: false
    } as any);
    const farmerHeaders = {
      Authorization: `Bearer ${farmerToken}`,
      'Content-Type': 'application/json'
    };

    // 1. Unauthenticated request -> 401
    const unauthRes = await fetch(`${baseUrl}/api/v1/audit/events`);
    assert.equal(unauthRes.status, 401);

    // 2. Farmer request to /api/v1/audit/events and /api/v1/security/dashboard -> 403
    const farmerAuditRes = await fetch(`${baseUrl}/api/v1/audit/events`, { headers: farmerHeaders });
    assert.equal(farmerAuditRes.status, 403);
    const farmerSecRes = await fetch(`${baseUrl}/api/v1/security/dashboard`, { headers: farmerHeaders });
    assert.equal(farmerSecRes.status, 403);

    // 3. Admin request to GET /api/v1/audit/events -> 200
    const eventsRes = await fetch(`${baseUrl}/api/v1/audit/events?pageSize=10`, { headers: adminHeaders });
    assert.equal(eventsRes.status, 200);
    const eventsBody: any = await eventsRes.json();
    assert.equal(eventsBody.success, true);
    assert.ok(Array.isArray(eventsBody.events));
    assert.equal(eventsBody.integrityStatus.valid, true);

    // 4. Attempting DELETE /api/v1/audit/events/:id -> 403 Forbidden (append-only protection)
    const firstEventId = eventsBody.events[0].eventId;
    const deleteRes = await fetch(`${baseUrl}/api/v1/audit/events/${encodeURIComponent(firstEventId)}`, {
      method: 'DELETE',
      headers: adminHeaders
    });
    assert.equal(deleteRes.status, 403);

    // 5. Admin request to GET /api/v1/security/dashboard -> 200
    const dashRes = await fetch(`${baseUrl}/api/v1/security/dashboard`, { headers: adminHeaders });
    assert.equal(dashRes.status, 200);
    const dashBody: any = await dashRes.json();
    assert.equal(dashBody.success, true);
    assert.ok(dashBody.dashboard.recordedEventIndicators.totalAuditEvents > 0);

    // 6. Admin HTML Views: GET /admin/audit and GET /admin/security -> 200 HTML
    const auditHtmlRes = await fetch(`${baseUrl}/admin/audit`, {
      headers: { Cookie: `matip_session=${adminToken}`, Accept: 'text/html' }
    });
    assert.equal(auditHtmlRes.status, 200);
    const auditHtml = await auditHtmlRes.text();
    assert.ok(auditHtml.includes('Audit Trail &amp; System Activity Center') || auditHtml.includes('Audit Trail Explorer'));
    assert.ok(auditHtml.includes('Cryptographic Audit Journal Integrity: VERIFIED (INTACT)'));

    const securityHtmlRes = await fetch(`${baseUrl}/admin/security`, {
      headers: { Cookie: `matip_session=${adminToken}`, Accept: 'text/html' }
    });
    assert.equal(securityHtmlRes.status, 200);
    const securityHtml = await securityHtmlRes.text();
    assert.ok(securityHtml.includes('Security Monitoring Dashboard'));
    assert.ok(securityHtml.includes('Alert Investigation Queue'));
  });
});
