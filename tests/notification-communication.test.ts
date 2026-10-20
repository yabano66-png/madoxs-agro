/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 35 — Notifications, Messaging & Communication Management Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import {
  NotificationCommunicationService,
  SandboxCommunicationChannelProvider
} from '../src/services/notification-communication-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthenticatedContext } from '../src/types/authorization.ts';

describe('Module 35: Notifications, Messaging & Communication Management', () => {
  let repo: MatipRepository;
  let authService: AuthService;
  let sandboxProvider: SandboxCommunicationChannelProvider;
  let notificationService: NotificationCommunicationService;
  let adminContext: AuthenticatedContext;
  let farmerContext: AuthenticatedContext;
  let buyerContext: AuthenticatedContext;

  let adminToken: string;
  let farmerToken: string;
  let buyerToken: string;

  beforeEach(() => {
    repo = new MatipRepository();
    authService = new AuthService(repo);
    sandboxProvider = new SandboxCommunicationChannelProvider();
    notificationService = new NotificationCommunicationService(repo, sandboxProvider);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    const adminPartyId = 'pty_admin_comm_35';
    const farmerPartyId = 'pty_farmer_comm_35';
    const buyerPartyId = 'pty_buyer_comm_35';

    repo.saveParty({ partyId: adminPartyId, partyType: 'INDIVIDUAL', legalName: 'Madox Comm Admin', email: 'admin.comm@madox.ng', phoneNumber: '+2348000000001', roles: ['MADOX_ADMIN'], isActive: true, createdAt: now, updatedAt: now } as any);
    repo.saveParty({ partyId: farmerPartyId, partyType: 'INDIVIDUAL', legalName: 'Musa Ibrahim', email: 'musa.farmer@madox.ng', phoneNumber: '+2348031112222', roles: ['FARMER'], isActive: true, createdAt: now, updatedAt: now } as any);
    repo.saveParty({ partyId: buyerPartyId, partyType: 'INDIVIDUAL', legalName: 'Amina Bello', email: 'amina.buyer@madox.ng', phoneNumber: '+2348033334444', roles: ['BUYER'], isActive: true, createdAt: now, updatedAt: now } as any);

    repo.saveUser({ userId: 'usr_admin_comm_35', partyId: adminPartyId, email: 'admin.comm@madox.ng', phoneNumber: '+2348000000001', firstName: 'Madox', lastName: 'Admin', roles: ['MADOX_ADMIN'], accountStatus: 'ACTIVE', createdAt: now, updatedAt: now } as any);
    repo.saveUser({ userId: 'usr_farmer_comm_35', partyId: farmerPartyId, email: 'musa.farmer@madox.ng', phoneNumber: '+2348031112222', firstName: 'Musa', lastName: 'Ibrahim', roles: ['FARMER'], accountStatus: 'ACTIVE', createdAt: now, updatedAt: now } as any);
    repo.saveUser({ userId: 'usr_buyer_comm_35', partyId: buyerPartyId, email: 'amina.buyer@madox.ng', phoneNumber: '+2348033334444', firstName: 'Amina', lastName: 'Bello', roles: ['BUYER'], accountStatus: 'ACTIVE', createdAt: now, updatedAt: now } as any);

    adminToken = 'tok_admin_comm_35';
    repo.saveSession({ token: adminToken, userId: 'usr_admin_comm_35', partyId: adminPartyId, roles: ['MADOX_ADMIN'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    farmerToken = 'tok_farmer_comm_35';
    repo.saveSession({ token: farmerToken, userId: 'usr_farmer_comm_35', partyId: farmerPartyId, roles: ['FARMER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    buyerToken = 'tok_buyer_comm_35';
    repo.saveSession({ token: buyerToken, userId: 'usr_buyer_comm_35', partyId: buyerPartyId, roles: ['BUYER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    adminContext = authService.getAuthContext(adminToken)!;
    farmerContext = authService.getAuthContext(farmerToken)!;
    buyerContext = authService.getAuthContext(buyerToken)!;
  });

  it('1. Seeds 11 official Madox communication templates and initial platform announcement', () => {
    const templates = notificationService.listTemplates();
    assert.ok(templates.length >= 11, `Expected at least 11 templates, got ${templates.length}`);
    const codes = templates.map(t => t.code);
    assert.ok(codes.includes('TPL_ACCOUNT_VERIFICATION'));
    assert.ok(codes.includes('TPL_PAYMENT_VERIFIED_CONFIRMED'));
    assert.ok(codes.includes('TPL_APPROVAL_WORKFLOW_UPDATE'));

    const announcements = notificationService.listActiveAnnouncementsForUser(farmerContext);
    assert.ok(announcements.length >= 1);
  });

  it('2. Dispatches event-based notifications across operational domains and creates in-app + external delivery logs', () => {
    const farmerPartyId = farmerContext.party.partyId;

    const harvestRes = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'HARVEST_RECORDED',
      variables: {
        lotNumber: 'LOT-KD-2026-009',
        netWeightKg: 4500,
        commodityName: 'Yellow Maize',
        warehouseName: 'Zaria Central Silo'
      },
      entityTable: 'commodity_lots',
      entityId: 'lot_009'
    }, adminContext);

    assert.equal(harvestRes.deduplicated, false);
    assert.equal(harvestRes.suppressedByPreferences, false);
    assert.ok(harvestRes.notification);
    assert.equal(harvestRes.notification?.category, 'AGRICULTURE_PRODUCTION');
    assert.ok(harvestRes.notification?.message.includes('LOT-KD-2026-009'));
    assert.equal(harvestRes.notification?.destinationRoute, '/inventory');

    // Verify delivery logs: IN_APP is DELIVERED, EMAIL & SMS are SENT (awaiting receipt)
    const inAppLog = harvestRes.deliveryLogs.find(l => l.channel === 'IN_APP');
    const emailLog = harvestRes.deliveryLogs.find(l => l.channel === 'EMAIL');
    const smsLog = harvestRes.deliveryLogs.find(l => l.channel === 'SMS');

    assert.ok(inAppLog);
    assert.equal(inAppLog.status, 'DELIVERED');
    assert.ok(emailLog);
    assert.equal(emailLog.status, 'SENT', 'External email must be marked SENT until explicit delivery receipt');
    assert.ok(smsLog);
    assert.equal(smsLog.status, 'SENT', 'External SMS must be marked SENT until explicit delivery receipt');
  });

  it('3. Enforces Epistemic Guard: blocks PAYMENT_VERIFIED_CONFIRMED when payment is only INITIATED or unverified', () => {
    const buyerPartyId = buyerContext.party.partyId;

    // 1) Initiated payment notification is allowed
    const initRes = notificationService.dispatchNotification({
      recipientPartyId: buyerPartyId,
      eventType: 'PAYMENT_INITIATED',
      title: 'Payment Initiated — Awaiting Confirmation',
      message: 'Your payment of NGN 1,250,000 has been initiated and is awaiting provider confirmation.',
      entityTable: 'payments',
      entityId: 'pay_init_001'
    }, adminContext);
    assert.ok(initRes.notification);

    // 2) Premature PAYMENT_VERIFIED_CONFIRMED without paymentVerified=true MUST fail
    assert.throws(() => {
      notificationService.dispatchNotification({
        recipientPartyId: buyerPartyId,
        eventType: 'PAYMENT_VERIFIED_CONFIRMED',
        paymentVerified: false,
        paymentStatus: 'INITIATED',
        variables: {
          amount: '1,250,000',
          currency: 'NGN',
          paymentReference: 'PAY-INIT-001',
          orderNumber: 'ORD-001',
          providerReference: 'SUDO-PENDING'
        }
      }, adminContext);
    }, /Epistemic Guard Violation: Cannot send PAYMENT_VERIFIED_CONFIRMED notification without verified provider confirmation/);

    // 3) Premature PAYMENT_VERIFIED_CONFIRMED with PENDING status even if flag passed MUST fail
    assert.throws(() => {
      notificationService.dispatchNotification({
        recipientPartyId: buyerPartyId,
        eventType: 'PAYMENT_VERIFIED_CONFIRMED',
        paymentVerified: true,
        paymentStatus: 'PENDING',
        variables: {
          amount: '1,250,000',
          currency: 'NGN',
          paymentReference: 'PAY-INIT-001',
          orderNumber: 'ORD-001',
          providerReference: 'SUDO-PENDING'
        }
      }, adminContext);
    }, /Epistemic Guard Violation: Cannot send PAYMENT_VERIFIED_CONFIRMED when payment status is 'PENDING'/);

    // 4) Verified payment confirmation succeeds when paymentVerified=true and paymentStatus='VERIFIED'
    const verifiedRes = notificationService.dispatchNotification({
      recipientPartyId: buyerPartyId,
      eventType: 'PAYMENT_VERIFIED_CONFIRMED',
      paymentVerified: true,
      paymentStatus: 'VERIFIED',
      variables: {
        amount: '1,250,000',
        currency: 'NGN',
        paymentReference: 'PAY-VER-001',
        orderNumber: 'ORD-001',
        providerReference: 'SUDO-CONFIRMED-998'
      },
      entityTable: 'payments',
      entityId: 'pay_ver_001'
    }, adminContext);

    assert.ok(verifiedRes.notification);
    assert.ok(verifiedRes.notification.title.includes('Payment Confirmed'));
  });

  it('4. Enforces idempotency & deduplication so retried events never send duplicate notifications', () => {
    const farmerPartyId = farmerContext.party.partyId;

    const first = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'QUALITY_INSPECTION_PASSED',
      idempotencyKey: 'idem_qc_lot_777',
      variables: {
        lotNumber: 'LOT-777',
        grade: 'Grade A',
        moisturePct: '11.8'
      },
      entityTable: 'quality_inspections',
      entityId: 'qc_777'
    }, adminContext);

    assert.equal(first.deduplicated, false);
    const initialSentCount = sandboxProvider.sentMessages.length;

    // Duplicate dispatch with same idempotencyKey
    const second = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'QUALITY_INSPECTION_PASSED',
      idempotencyKey: 'idem_qc_lot_777',
      variables: {
        lotNumber: 'LOT-777',
        grade: 'Grade A',
        moisturePct: '11.8'
      },
      entityTable: 'quality_inspections',
      entityId: 'qc_777'
    }, adminContext);

    assert.equal(second.deduplicated, true);
    assert.equal(second.notification?.id, first.notification?.id);
    assert.equal(sandboxProvider.sentMessages.length, initialSentCount, 'No duplicate external messages should be sent');
  });

  it('5. Tracks read/unread states, unread counts, Mark All as Read, and blocks cross-user IDOR access', () => {
    const farmerPartyId = farmerContext.party.partyId;

    const n1 = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'ORDER_CREATED',
      variables: { orderNumber: 'ORD-101', commodityName: 'Maize', quantityKg: 1000, totalAmount: '450,000', currency: 'NGN' },
      entityTable: 'orders',
      entityId: 'ord_101'
    }, adminContext);

    const n2 = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'SHIPMENT_DISPATCHED',
      variables: { waybillNumber: 'WB-202', vehiclePlate: 'KAD-442-XA', carrierName: 'Arewa Haulage', destination: 'Kano', eta: '2026-10-12' },
      entityTable: 'shipments',
      entityId: 'shp_202'
    }, adminContext);

    assert.equal(notificationService.getUnreadCount(farmerPartyId), 2);

    // Buyer attempting to view Farmer's notifications MUST fail (IDOR protection)
    assert.throws(() => {
      notificationService.listUserNotifications(farmerPartyId, {}, buyerContext);
    }, /Access denied: You can only view your own notifications/);

    // Buyer attempting to mark Farmer's notification as read MUST fail (IDOR protection)
    assert.throws(() => {
      notificationService.markAsRead(n1.notification!.id, buyerContext);
    }, /Access denied: You cannot mark another user's notification as read/);

    // Farmer marks n1 as read
    const marked = notificationService.markAsRead(n1.notification!.id, farmerContext);
    assert.equal(marked.isRead, true);
    assert.ok(marked.readAt);
    assert.equal(notificationService.getUnreadCount(farmerPartyId), 1);

    // Farmer marks all remaining as read
    const allRes = notificationService.markAllAsRead(farmerPartyId, farmerContext);
    assert.equal(allRes.updatedCount, 1);
    assert.equal(notificationService.getUnreadCount(farmerPartyId), 0);
  });

  it('6. Respects user communication preferences while enforcing mandatory security & transactional bypass', () => {
    const farmerPartyId = farmerContext.party.partyId;

    // Farmer disables email, SMS, marketing announcements, and AGRICULTURE_PRODUCTION + ACCOUNT_SECURITY
    const updatedPrefs = notificationService.updateUserPreferences(farmerPartyId, {
      emailAlerts: false,
      smsAlerts: false,
      inAppAlerts: false,
      marketingAndAnnouncements: false,
      disabledCategories: ['AGRICULTURE_PRODUCTION', 'ACCOUNT_SECURITY']
    }, farmerContext);

    // ACCOUNT_SECURITY must automatically be stripped from disabledCategories
    assert.ok(!updatedPrefs.disabledCategories.includes('ACCOUNT_SECURITY'), 'ACCOUNT_SECURITY cannot be disabled');
    assert.ok(updatedPrefs.disabledCategories.includes('AGRICULTURE_PRODUCTION'));

    // 1) Optional category (AGRICULTURE_PRODUCTION) is suppressed
    const optionalRes = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'FIELD_VISIT_SCHEDULED',
      title: 'Field Visit Scheduled',
      message: 'Extension officer visit scheduled for Tuesday.',
      entityTable: 'field_visits',
      entityId: 'fv_001'
    }, adminContext);
    assert.equal(optionalRes.suppressedByPreferences, true);
    assert.equal(optionalRes.notification, undefined);

    // 2) Critical Security event (SECURITY_NEW_DEVICE_LOGIN) bypasses opt-out and delivers
    const secRes = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'SECURITY_NEW_DEVICE_LOGIN',
      variables: {
        deviceSummary: 'Chrome on Windows',
        ipAddress: '197.210.55.10',
        timestamp: new Date().toISOString()
      },
      entityTable: 'sessions',
      entityId: 'sess_999'
    }, adminContext);
    assert.equal(secRes.suppressedByPreferences, false);
    assert.ok(secRes.notification, 'Critical security notification must never be suppressed');
    assert.ok(secRes.deliveryLogs.length >= 2, 'Mandatory security channels must still dispatch');
  });

  it('7. Validates template variables safely and automatically redacts secrets/passwords/tokens', () => {
    const farmerPartyId = farmerContext.party.partyId;

    const res = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'DOCUMENT_REJECTED',
      variables: {
        documentTitle: 'Tax Clearance Certificate',
        // complianceReason intentionally omitted to test missing variable fallback
        userPassword: 'SuperSecretPassword123!',
        apiToken: 'tok_live_99887766'
      },
      title: 'Document Rejected — Key: {{apiToken}}',
      message: 'Your document {{documentTitle}} was rejected ({{complianceReason}}). Password: {{userPassword}}',
      entityTable: 'documents',
      entityId: 'doc_secret_test'
    }, adminContext);

    assert.ok(res.notification);
    assert.ok(res.notification.message.includes('[Not Provided]'), 'Missing variable should fallback to [Not Provided]');
    assert.ok(!res.notification.message.includes('SuperSecretPassword123!'), 'Password must be redacted');
    assert.ok(!res.notification.title.includes('tok_live_99887766'), 'Token must be redacted');
    assert.ok(res.notification.message.includes('[REDACTED]'));
  });

  it('8. Handles external provider failures (timeout/rate-limit) with bounded retries (max 3 attempts) and honest receipt confirmation', () => {
    const buyerPartyId = buyerContext.party.partyId;
    const buyerEmail = buyerContext.user.email;

    // Simulate a RATE_LIMIT failure on the buyer's email address
    sandboxProvider.simulatedFailures.set(buyerEmail, 'RATE_LIMIT');

    const res = notificationService.dispatchNotification({
      recipientPartyId: buyerPartyId,
      eventType: 'ORDER_CREATED',
      channels: ['EMAIL'],
      variables: {
        orderNumber: 'ORD-RETRY-01',
        commodityName: 'Soybeans',
        quantityKg: 5000,
        totalAmount: '3,500,000',
        currency: 'NGN'
      },
      entityTable: 'orders',
      entityId: 'ord_retry_01'
    }, adminContext);

    const emailLog = res.deliveryLogs.find(l => l.channel === 'EMAIL')!;
    assert.ok(emailLog);
    assert.equal(emailLog.attemptCount, 1);
    assert.equal(emailLog.status, 'RETRY_SCHEDULED');
    assert.ok(emailLog.nextRetryAt);
    assert.ok(emailLog.lastError?.includes('RATE_LIMIT'));

    // Attempt 2 (still failing with TIMEOUT)
    sandboxProvider.simulatedFailures.set(buyerEmail, 'TIMEOUT');
    const retry2 = notificationService.retryFailedDelivery(emailLog.id, adminContext);
    assert.equal(retry2.attemptCount, 2);
    assert.equal(retry2.status, 'RETRY_SCHEDULED');

    // Attempt 3 (reaches maxRetries = 3 -> transitions to permanent FAILED)
    const retry3 = notificationService.retryFailedDelivery(emailLog.id, adminContext);
    assert.equal(retry3.attemptCount, 3);
    assert.equal(retry3.status, 'FAILED');
    assert.equal(retry3.nextRetryAt, undefined);

    // Attempt 4 MUST be rejected to prevent infinite retry loops
    assert.throws(() => {
      notificationService.retryFailedDelivery(emailLog.id, adminContext);
    }, /Maximum retry limit \(3\) reached/);

    // Now test recovery on a second notification when provider recovers + explicit delivery receipt
    sandboxProvider.simulatedFailures.set(buyerEmail, 'TIMEOUT');
    const res2 = notificationService.dispatchNotification({
      recipientPartyId: buyerPartyId,
      eventType: 'ORDER_CREATED',
      channels: ['EMAIL'],
      variables: {
        orderNumber: 'ORD-RETRY-02',
        commodityName: 'Sesame',
        quantityKg: 2000,
        totalAmount: '2,100,000',
        currency: 'NGN'
      },
      entityTable: 'orders',
      entityId: 'ord_retry_02'
    }, adminContext);
    const emailLog2 = res2.deliveryLogs.find(l => l.channel === 'EMAIL')!;
    assert.equal(emailLog2.status, 'RETRY_SCHEDULED');

    // Clear failure and retry -> becomes SENT
    sandboxProvider.simulatedFailures.delete(buyerEmail);
    const recovered = notificationService.retryFailedDelivery(emailLog2.id, adminContext);
    assert.equal(recovered.status, 'SENT');

    // Confirm external delivery receipt -> becomes DELIVERED
    const confirmed = notificationService.confirmExternalDeliveryReceipt(emailLog2.id, adminContext);
    assert.equal(confirmed.status, 'DELIVERED');
    assert.ok(confirmed.deliveredAt);
  });

  it('9. Publishes role-scoped platform announcements and restricts unauthorized broadcasts', () => {
    // Non-admin cannot publish announcement
    assert.throws(() => {
      notificationService.publishAnnouncement({
        title: 'Unauthorized Broadcast',
        message: 'Should fail'
      }, farmerContext);
    }, /Access denied/);

    // Admin publishes announcement scoped only to FARMER role
    const pubRes = notificationService.publishAnnouncement({
      title: 'Kaduna Fertilizer Voucher Redemption Window',
      message: 'All verified farmers in Kaduna can redeem NPK vouchers starting Monday.',
      priority: 'HIGH',
      targetRoles: ['FARMER'],
      channels: ['IN_APP']
    }, adminContext);

    assert.ok(pubRes.announcement.id);
    assert.ok(pubRes.dispatchedCount >= 1);

    // Farmer sees the announcement
    const farmerAnns = notificationService.listActiveAnnouncementsForUser(farmerContext);
    assert.ok(farmerAnns.some(a => a.id === pubRes.announcement.id));

    // Buyer does NOT see the FARMER-scoped announcement
    const buyerAnns = notificationService.listActiveAnnouncementsForUser(buyerContext);
    assert.ok(!buyerAnns.some(a => a.id === pubRes.announcement.id));
  });

  it('10. Serves Module 35 REST APIs and HTML views (/notifications and /admin/communications) end-to-end', async () => {
    const server = createServer(repo, 'pty_platform_treasury');
    await new Promise<void>(resolve => server.listen(0, resolve));
    const addr = server.address() as { port: number };
    const baseUrl = `http://localhost:${addr.port}`;

    try {
      // 1. Dispatch notification via REST API
      const dispatchRes = await fetch(`${baseUrl}/api/v1/notifications/dispatch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          recipientPartyId: farmerContext.party.partyId,
          eventType: 'WAREHOUSE_RECEIPT_ISSUED',
          variables: {
            receiptNumber: 'WR-9090',
            netWeightKg: 8000,
            commodityName: 'White Maize',
            grade: 'Grade A',
            warehouseName: 'Kaduna Silo 1'
          },
          entityTable: 'warehouse_receipts',
          entityId: 'wr_9090'
        })
      });
      assert.equal(dispatchRes.status, 201);
      const dispatchJson = await dispatchRes.json() as any;
      assert.equal(dispatchJson.success, true);

      // 2. Get notifications for Farmer via REST API
      const listRes = await fetch(`${baseUrl}/api/v1/notifications`, {
        headers: { 'Authorization': `Bearer ${farmerToken}` }
      });
      assert.equal(listRes.status, 200);
      const listJson = await listRes.json() as any;
      assert.ok(listJson.count >= 1);
      assert.ok(listJson.unreadCount >= 1);

      // 3. Render HTML Notification Center (/notifications)
      const htmlRes = await fetch(`${baseUrl}/notifications`, {
        headers: { 'Authorization': `Bearer ${farmerToken}` }
      });
      assert.equal(htmlRes.status, 200);
      const htmlText = await htmlRes.text();
      assert.ok(htmlText.includes('Notification Center & Communications'));
      assert.ok(htmlText.includes('WR-9090'));

      // 4. Render Admin Communications Console (/admin/communications)
      const adminHtmlRes = await fetch(`${baseUrl}/admin/communications`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.equal(adminHtmlRes.status, 200);
      const adminHtmlText = await adminHtmlRes.text();
      assert.ok(adminHtmlText.includes('Communication & Delivery Governance'));

      // 5. Farmer attempting to access /admin/communications gets 403
      const forbiddenRes = await fetch(`${baseUrl}/admin/communications`, {
        headers: { 'Authorization': `Bearer ${farmerToken}` }
      });
      assert.equal(forbiddenRes.status, 403);

      // 6. Update preferences via PUT /api/v1/notifications/preferences
      const prefRes = await fetch(`${baseUrl}/api/v1/notifications/preferences`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${farmerToken}`
        },
        body: JSON.stringify({
          emailAlerts: true,
          smsAlerts: false,
          digestFrequency: 'DAILY_DIGEST'
        })
      });
      assert.equal(prefRes.status, 200);
      const prefJson = await prefRes.json() as any;
      assert.equal(prefJson.preferences.smsAlerts, false);
      assert.equal(prefJson.preferences.digestFrequency, 'DAILY_DIGEST');

      // 7. Mark all as read via POST /api/v1/notifications/read-all
      const readAllRes = await fetch(`${baseUrl}/api/v1/notifications/read-all`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${farmerToken}` }
      });
      assert.equal(readAllRes.status, 200);
      const readAllJson = await readAllRes.json() as any;
      assert.ok(readAllJson.updatedCount >= 1);

      // 8. Admin queries delivery stats via GET /api/v1/communications/stats
      const statsRes = await fetch(`${baseUrl}/api/v1/communications/stats`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.equal(statsRes.status, 200);
      const statsJson = await statsRes.json() as any;
      assert.ok(statsJson.stats.totalDeliveriesAttempted >= 1);
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });

  it('11. Unifies legacy repo.saveNotification calls from CustomerCare, Financing, Warehouse, and FinancePanel services', () => {
    const farmerPartyId = farmerContext.party.partyId;

    // Simulate legacy CustomerCareService / FinancingService notification payload shape
    repo.saveNotification({
      notificationId: 'ntf_legacy_cc_001',
      partyId: farmerPartyId,
      eventType: 'TICKET_RESOLVED',
      title: 'Support Ticket Resolved',
      body: 'Your weighbridge calibration query has been resolved by Customer Care.',
      isRead: false,
      metadata: { ticketId: 'tkt_001' },
      createdAt: new Date().toISOString()
    } as any);

    const list = notificationService.listUserNotifications(farmerPartyId, {}, farmerContext);
    const unified = list.find(n => n.notificationId === 'ntf_legacy_cc_001');
    assert.ok(unified, 'Legacy notification should be normalized and visible in Notification Center');
    assert.equal(unified.recipientPartyId, farmerPartyId);
    assert.equal(unified.message, 'Your weighbridge calibration query has been resolved by Customer Care.');
  });

  it('12. Sanitizes external or protocol-relative destination routes to prevent open-redirect vulnerabilities', () => {
    const farmerPartyId = farmerContext.party.partyId;

    const malicious = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'SYSTEM_ANNOUNCEMENT',
      title: 'External Link Test',
      message: 'Testing route sanitization',
      destinationRoute: 'https://evil-phishing.example.com/login'
    }, adminContext);

    assert.equal(malicious.notification?.destinationRoute, '/dashboard', 'External URLs must be sanitized to /dashboard');

    const protocolRelative = notificationService.dispatchNotification({
      recipientPartyId: farmerPartyId,
      eventType: 'SYSTEM_ANNOUNCEMENT',
      title: 'Protocol Relative Test',
      message: 'Testing protocol relative sanitization',
      destinationRoute: '//evil-phishing.example.com/steal'
    }, adminContext);

    assert.equal(protocolRelative.notification?.destinationRoute, '/dashboard', 'Protocol-relative URLs must be sanitized to /dashboard');
  });
});

