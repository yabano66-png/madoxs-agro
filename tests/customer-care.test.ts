/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 32 — Customer Care & Ticketing Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { test, describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { CustomerCareService } from '../src/services/customer-care-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { Party, Order, PaymentIntent } from '../src/types/entities.ts';

describe('MATIP Module 32 — Customer Care & Ticketing', () => {
  let repo: MatipRepository;
  let careService: CustomerCareService;
  let authService: AuthService;
  let authzService: AuthorizationService;
  let server: http.Server;
  let baseUrl: string;

  // Test Actors & Tokens
  let adminToken: string;
  let supportToken: string;
  let farmerToken: string;
  let buyerToken: string;

  let farmerPartyId = 'pty_farmer_care_32';
  let buyerPartyId = 'pty_buyer_care_32';
  let supportPartyId = 'pty_support_care_32';
  let adminPartyId = 'pty_admin_care_32';

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    careService = new CustomerCareService(repo, authzService);
    authService = new AuthService(repo);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Setup Parties
    const pFarmer: Party = {
      partyId: farmerPartyId,
      partyType: 'INDIVIDUAL',
      legalName: 'Musa Bello',
      phoneNumber: '+2348011113200',
      kycTier: 'TIER_2_GOVT_ID',
      roles: ['FARMER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pFarmer);

    const pBuyer: Party = {
      partyId: buyerPartyId,
      partyType: 'ORGANIZATION',
      legalName: 'Apex Foods Ltd',
      phoneNumber: '+2348022223200',
      kycTier: 'TIER_3_ENTERPRISE',
      roles: ['BUYER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pBuyer);

    const pSupport: Party = {
      partyId: supportPartyId,
      partyType: 'INDIVIDUAL',
      legalName: 'Zara Care',
      phoneNumber: '+2348033333200',
      kycTier: 'TIER_2_GOVT_ID',
      roles: ['CUSTOMER_CARE'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pSupport);

    const pAdmin: Party = {
      partyId: adminPartyId,
      partyType: 'INDIVIDUAL',
      legalName: 'System Admin',
      phoneNumber: '+2348044443200',
      kycTier: 'TIER_3_ENTERPRISE',
      roles: ['MADOX_ADMIN'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pAdmin);

    // 2. Setup Users
    repo.saveUser({
      userId: 'usr_farmer_32',
      partyId: farmerPartyId,
      email: 'musa.farmer@madox.ng',
      passwordHash: 'hash',
      firstName: 'Musa',
      lastName: 'Bello',
      phone: '+2348011113200',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FARMER'],
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_buyer_32',
      partyId: buyerPartyId,
      email: 'procurement@apexfoods.ng',
      passwordHash: 'hash',
      firstName: 'Apex',
      lastName: 'Procurement',
      phone: '+2348022223200',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['BUYER'],
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_support_32',
      partyId: supportPartyId,
      email: 'zara.support@madox.ng',
      passwordHash: 'hash',
      firstName: 'Zara',
      lastName: 'Care',
      phone: '+2348033333200',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['CUSTOMER_CARE'],
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_admin_32',
      partyId: adminPartyId,
      email: 'admin.care@madox.ng',
      passwordHash: 'hash',
      firstName: 'System',
      lastName: 'Admin',
      phone: '+2348044443200',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['MADOX_ADMIN'],
      createdAt: now,
      updatedAt: now
    });

    // 3. Setup Sessions & Tokens
    farmerToken = 'tok_farmer_care_32';
    repo.saveSession({ token: farmerToken, userId: 'usr_farmer_32', partyId: farmerPartyId, roles: ['FARMER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    buyerToken = 'tok_buyer_care_32';
    repo.saveSession({ token: buyerToken, userId: 'usr_buyer_32', partyId: buyerPartyId, roles: ['BUYER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    supportToken = 'tok_support_care_32';
    repo.saveSession({ token: supportToken, userId: 'usr_support_32', partyId: supportPartyId, roles: ['CUSTOMER_CARE'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    adminToken = 'tok_admin_care_32';
    repo.saveSession({ token: adminToken, userId: 'usr_admin_32', partyId: adminPartyId, roles: ['MADOX_ADMIN'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    // 4. Seed operational entity for linkage tests
    const demoOrder: Order = {
      orderId: 'ord_care_demo_01',
      orderNumber: 'ORD-2026-CARE-01',
      buyerPartyId,
      sellerPartyId: farmerPartyId,
      orderStatus: 'CONFIRMED',
      totalAmount: 1850000,
      currency: 'NGN',
      paymentTerms: 'ESCROW',
      deliveryTerms: 'EX_WAREHOUSE',
      createdAt: now,
      updatedAt: now
    };
    repo.saveOrder(demoOrder);

    const demoPayment: any = {
      intentId: 'pi_care_demo_01',
      intentReference: 'pi_care_demo_01',
      paymentIntentId: 'pi_care_demo_01',
      orderId: demoOrder.orderId,
      payerPartyId: buyerPartyId,
      buyerPartyId: buyerPartyId,
      recipientPartyId: farmerPartyId,
      beneficiaryPartyId: farmerPartyId,
      amount: 1850000,
      currency: 'NGN',
      purpose: 'ORDER_PAYMENT',
      status: 'SUCCEEDED',
      paymentMethod: 'WALLET_DEBIT',
      idempotencyKey: 'idem_care_01',
      createdAt: now,
      updatedAt: now
    };
    repo.savePaymentIntent(demoPayment);

    // 5. Start Test HTTP Server
    server = createServer(repo, 'pty_platform_treasury');
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  // Helper fetcher
  async function apiFetch(path: string, options: any = {}) {
    const headers = options.headers || {};
    if (options.token) {
      headers['Authorization'] = `Bearer ${options.token}`;
    }
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      // not json
    }
    return { status: res.status, text, json };
  }

  // ============================================================
  // UNIT & SERVICE LAYER TESTS
  // ============================================================

  describe('A. Ticket Creation & Routing Policies', () => {
    it('1. should create a support ticket with valid attributes, auto-generated number and default routing', () => {
      const auth = authService.getAuthContext(farmerToken)!;
      const ticket = careService.createTicket({
        category: 'PAYMENTS',
        priority: 'HIGH',
        subject: 'Disbursement delay for Maize Lot #84',
        description: 'Delivered maize 4 days ago, weighbridge receipt confirmed, but wallet is not credited.'
      }, auth);

      assert.ok(ticket.ticketId);
      assert.ok(ticket.ticketNumber.startsWith('TIC-'));
      assert.strictEqual(ticket.ticketStatus, 'OPEN');
      assert.strictEqual(ticket.category, 'PAYMENTS');
      assert.strictEqual(ticket.priority, 'HIGH');
      assert.strictEqual(ticket.assignedTeam, 'FINANCE_SUPPORT');
      assert.strictEqual(ticket.reopenCount, 0);
      assert.strictEqual(ticket.raisedByPartyId, farmerPartyId);

      // Verify conversation initial message was logged
      const messages = repo.getTicketMessages(ticket.ticketId);
      assert.strictEqual(messages.length, 1);
      assert.strictEqual(messages[0].isInternalNote, false);
      assert.strictEqual(messages[0].senderPartyId, farmerPartyId);

      // Verify status history
      assert.strictEqual(ticket.statusHistory?.length, 1);
      assert.strictEqual(ticket.statusHistory[0].fromStatus, 'OPEN');
      assert.strictEqual(ticket.statusHistory[0].toStatus, 'OPEN');
    });

    it('2. should reject ticket creation with missing subject or description', () => {
      const auth = authService.getAuthContext(farmerToken)!;

      assert.throws(() => {
        careService.createTicket({
          category: 'PAYMENTS',
          subject: '',
          description: 'Valid description'
        }, auth);
      }, /subject is mandatory/i);

      assert.throws(() => {
        careService.createTicket({
          category: 'PAYMENTS',
          subject: 'Valid subject',
          description: '   '
        }, auth);
      }, /description is mandatory/i);
    });

    it('3. should auto-route categories to the correct specialized operational teams', () => {
      assert.strictEqual(careService.determineDefaultTeam('PAYMENTS'), 'FINANCE_SUPPORT');
      assert.strictEqual(careService.determineDefaultTeam('FINANCING_INQUIRY'), 'FINANCE_SUPPORT');
      assert.strictEqual(careService.determineDefaultTeam('DELIVERY_LOGISTICS'), 'LOGISTICS_SUPPORT');
      assert.strictEqual(careService.determineDefaultTeam('QUALITY_DISPUTE'), 'QUALITY_OPERATIONS');
      assert.strictEqual(careService.determineDefaultTeam('MARKETPLACE_ORDER'), 'ORDER_FULFILLMENT');
      assert.strictEqual(careService.determineDefaultTeam('TECHNICAL_GLITCH'), 'TECHNICAL_SUPPORT');
      assert.strictEqual(careService.determineDefaultTeam('COMPLIANCE_KYC'), 'COMPLIANCE_LEGAL');
      assert.strictEqual(careService.determineDefaultTeam('GENERAL_INQUIRY'), 'GENERAL_SUPPORT');
    });

    it('4. should calculate correct SLA thresholds based on priority', () => {
      assert.strictEqual(careService.getSlaTargetHours('URGENT'), 4);
      assert.strictEqual(careService.getSlaTargetHours('HIGH'), 12);
      assert.strictEqual(careService.getSlaTargetHours('NORMAL'), 48);
      assert.strictEqual(careService.getSlaTargetHours('LOW'), 72);
    });
  });

  describe('B. Access Control & Strict Privacy Leak Protection', () => {
    let farmerTicketId: string;

    before(() => {
      const auth = authService.getAuthContext(farmerToken)!;
      const t = careService.createTicket({
        category: 'DELIVERY_LOGISTICS',
        priority: 'NORMAL',
        subject: 'Transit question for Kaduna depot',
        description: 'Truck dispatch confirmation needed.'
      }, auth);
      farmerTicketId = t.ticketId;
    });

    it('5. should allow ticket owner to retrieve their own ticket', () => {
      const auth = authService.getAuthContext(farmerToken)!;
      const result = careService.getTicketById(farmerTicketId, auth);
      assert.strictEqual(result.ticket.ticketId, farmerTicketId);
      assert.strictEqual(result.ticket.subject, 'Transit question for Kaduna depot');
    });

    it('6. should reject unauthorized access to ticket by a third party', () => {
      const buyerAuth = authService.getAuthContext(buyerToken)!;
      assert.throws(() => {
        careService.getTicketById(farmerTicketId, buyerAuth);
      }, /Unauthorized/i);
    });

    it('7. should allow Customer Care staff and Admins to view any ticket', () => {
      const supportAuth = authService.getAuthContext(supportToken)!;
      const adminAuth = authService.getAuthContext(adminToken)!;

      const resSupport = careService.getTicketById(farmerTicketId, supportAuth);
      assert.strictEqual(resSupport.ticket.ticketId, farmerTicketId);

      const resAdmin = careService.getTicketById(farmerTicketId, adminAuth);
      assert.strictEqual(resAdmin.ticket.ticketId, farmerTicketId);
    });

    it('8. should NEVER leak internal staff notes to the customer/requester', () => {
      const supportAuth = authService.getAuthContext(supportToken)!;
      const farmerAuth = authService.getAuthContext(farmerToken)!;

      // Staff posts an internal note
      careService.addTicketMessage({
        ticketId: farmerTicketId,
        messageBody: 'INTERNAL CONFIDENTIAL: Carrier has vehicle issues, contacting dispatch manager.',
        isInternalNote: true
      }, supportAuth);

      // Staff posts a public response
      careService.addTicketMessage({
        ticketId: farmerTicketId,
        messageBody: 'Hello Musa, our logistics team is currently investigating your dispatch request.',
        isInternalNote: false
      }, supportAuth);

      // When staff retrieves ticket -> sees internal note
      const staffView = careService.getTicketById(farmerTicketId, supportAuth);
      const staffHasInternalNote = staffView.messages.some(m => m.isInternalNote === true);
      assert.strictEqual(staffHasInternalNote, true);

      // When customer retrieves ticket -> STRICT FILTERING: Internal note is completely stripped!
      const customerView = careService.getTicketById(farmerTicketId, farmerAuth);
      const customerHasInternalNote = customerView.messages.some(m => m.isInternalNote === true);
      assert.strictEqual(customerHasInternalNote, false, 'CUSTOMER MUST NEVER SEE INTERNAL NOTES');
      assert.ok(customerView.messages.some(m => m.messageBody.includes('logistics team is currently investigating')));
    });

    it('9. should disallow non-staff users from creating internal notes', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      assert.throws(() => {
        careService.addTicketMessage({
          ticketId: farmerTicketId,
          messageBody: 'Sneaky internal note attempt',
          isInternalNote: true
        }, farmerAuth);
      }, /Non-staff users cannot create internal notes/i);
    });
  });

  describe('C. Workflow Transitions, Assignment & Escalation', () => {
    let testTicketId: string;

    before(() => {
      const auth = authService.getAuthContext(farmerToken)!;
      const t = careService.createTicket({
        category: 'QUALITY_DISPUTE',
        priority: 'NORMAL',
        subject: 'Moisture dispute for Sorghum',
        description: 'Laboratory reported moisture discrepancy.'
      }, auth);
      testTicketId = t.ticketId;
    });

    it('10. should assign ticket to agent and transition from OPEN to ASSIGNED', () => {
      const supportAuth = authService.getAuthContext(supportToken)!;
      const updated = careService.assignTicket({
        ticketId: testTicketId,
        agentUserId: 'usr_support_32',
        agentName: 'Zara Care',
        team: 'QUALITY_OPERATIONS',
        note: 'Assigned to QC specialist for re-testing'
      }, supportAuth);

      assert.strictEqual(updated.assignedAgentUserId, 'usr_support_32');
      assert.strictEqual(updated.assignedAgentName, 'Zara Care');
      assert.strictEqual(updated.ticketStatus, 'ASSIGNED');
      assert.strictEqual(updated.assignedTeam, 'QUALITY_OPERATIONS');

      // Verify status transition history
      const lastTransition = updated.statusHistory?.slice(-1)[0];
      assert.strictEqual(lastTransition?.fromStatus, 'OPEN');
      assert.strictEqual(lastTransition?.toStatus, 'ASSIGNED');
    });

    it('11. should escalate ticket with mandatory reason and update status and priority', () => {
      const supportAuth = authService.getAuthContext(supportToken)!;

      // Fails with empty reason
      assert.throws(() => {
        careService.escalateTicket({
          ticketId: testTicketId,
          team: 'QUALITY_OPERATIONS',
          reason: '  '
        }, supportAuth);
      }, /escalation reason is mandatory/i);

      // Succeeds with reason
      const escalated = careService.escalateTicket({
        ticketId: testTicketId,
        team: 'QUALITY_OPERATIONS',
        priority: 'URGENT',
        reason: 'Sorghum is beginning to ferment, immediate arbitration re-grade required'
      }, supportAuth);

      assert.strictEqual(escalated.ticketStatus, 'ESCALATED');
      assert.strictEqual(escalated.priority, 'URGENT');
      assert.strictEqual(escalated.escalationHistory?.length, 1);
      assert.strictEqual(escalated.escalationHistory[0].reason, 'Sorghum is beginning to ferment, immediate arbitration re-grade required');
    });

    it('12. should automatically move ticket from WAITING_FOR_REQUESTER to IN_PROGRESS when customer replies', () => {
      const supportAuth = authService.getAuthContext(supportToken)!;
      const farmerAuth = authService.getAuthContext(farmerToken)!;

      // Staff sets status to WAITING_FOR_REQUESTER
      careService.updateTicketStatus({
        ticketId: testTicketId,
        newStatus: 'WAITING_FOR_REQUESTER',
        reason: 'Requested sample photos from farmer'
      }, supportAuth);

      const waitingState = repo.getSupportTicket(testTicketId);
      assert.strictEqual(waitingState?.ticketStatus, 'WAITING_FOR_REQUESTER');

      // Farmer replies
      careService.addTicketMessage({
        ticketId: testTicketId,
        messageBody: 'Here are the requested photos: https://storage.madox.ng/samples/sorghum_84.jpg'
      }, farmerAuth);

      // Auto-transitions to IN_PROGRESS
      const updated = repo.getSupportTicket(testTicketId);
      assert.strictEqual(updated?.ticketStatus, 'IN_PROGRESS');
    });
  });

  describe('D. Resolution, Closure, and Reopening Cycles', () => {
    let cycleTicketId: string;

    before(() => {
      const auth = authService.getAuthContext(farmerToken)!;
      const t = careService.createTicket({
        category: 'WALLET_INQUIRY',
        priority: 'NORMAL',
        subject: 'Wallet withdrawal question',
        description: 'How long do bank transfers take on weekends?'
      }, auth);
      cycleTicketId = t.ticketId;
    });

    it('13. should resolve ticket with resolution notes and record resolved timestamp', () => {
      const supportAuth = authService.getAuthContext(supportToken)!;

      // Fails with empty resolution notes
      assert.throws(() => {
        careService.resolveTicket({
          ticketId: cycleTicketId,
          resolutionNotes: ''
        }, supportAuth);
      }, /Resolution notes are required/i);

      const resolved = careService.resolveTicket({
        ticketId: cycleTicketId,
        resolutionNotes: 'Weekend transfers settle next business day at 08:00 WAT as per CBN guidelines.'
      }, supportAuth);

      assert.strictEqual(resolved.ticketStatus, 'RESOLVED');
      assert.strictEqual(resolved.resolutionNotes, 'Weekend transfers settle next business day at 08:00 WAT as per CBN guidelines.');
      assert.ok(resolved.resolvedAt);
      assert.strictEqual(resolved.resolvedByUserId, 'usr_support_32');
    });

    it('14. should allow requester or staff to close a resolved ticket', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const closed = careService.closeTicket({
        ticketId: cycleTicketId,
        feedback: 'Thank you, understood!'
      }, farmerAuth);

      assert.strictEqual(closed.ticketStatus, 'CLOSED');
      assert.ok(closed.closedAt);
    });

    it('15. should prevent message addition to a closed ticket', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      assert.throws(() => {
        careService.addTicketMessage({
          ticketId: cycleTicketId,
          messageBody: 'One more thing...'
        }, farmerAuth);
      }, /closed ticket/i);
    });

    it('16. should reopen a closed ticket with mandatory reason and increment reopenCount', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;

      // Reopen fails without reason
      assert.throws(() => {
        careService.reopenTicket({
          ticketId: cycleTicketId,
          reason: ''
        }, farmerAuth);
      }, /reason is mandatory/i);

      const reopened = careService.reopenTicket({
        ticketId: cycleTicketId,
        reason: 'The settlement still did not arrive on Monday morning.'
      }, farmerAuth);

      assert.strictEqual(reopened.ticketStatus, 'REOPENED');
      assert.strictEqual(reopened.reopenCount, 1);
      assert.strictEqual(reopened.reopenReason, 'The settlement still did not arrive on Monday morning.');
    });

    it('17. should prevent reopening an already open ticket', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      assert.throws(() => {
        careService.reopenTicket({
          ticketId: cycleTicketId,
          reason: 'Try to reopen again'
        }, farmerAuth);
      }, /Only RESOLVED or CLOSED tickets can be reopened/i);
    });
  });

  describe('E. Operational Entity Linking & Summary Inspection', () => {
    it('18. should retrieve authoritative summary for linked ORDER', () => {
      const summary = careService.getRelatedEntitySummary('ORDER', 'ord_care_demo_01');
      assert.strictEqual(summary.exists, true);
      assert.strictEqual(summary.summary?.orderNumber, 'ORD-2026-CARE-01');
      assert.strictEqual(summary.summary?.totalAmountNgn, 1850000);
      assert.strictEqual(summary.summary?.status, 'CONFIRMED');
    });

    it('19. should retrieve authoritative summary for linked PAYMENT', () => {
      const summary = careService.getRelatedEntitySummary('PAYMENT', 'pi_care_demo_01');
      assert.strictEqual(summary.exists, true);
      assert.strictEqual(summary.summary?.amount, 1850000);
      assert.strictEqual(summary.summary?.status, 'SUCCEEDED');
      assert.strictEqual(summary.summary?.paymentMethod, 'WALLET_DEBIT');
    });

    it('20. should return exists: false for non-existent related entity', () => {
      const summary = careService.getRelatedEntitySummary('ORDER', 'non_existent_id');
      assert.strictEqual(summary.exists, false);
    });
  });

  describe('F. Dashboard & Care Analytics Metrics', () => {
    it('21. should compute accurate dashboard metrics and category breakdowns', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const metrics = careService.getDashboardMetrics(adminAuth);

      assert.ok(metrics.totalTickets >= 4);
      assert.ok(typeof metrics.openTickets === 'number');
      assert.ok(typeof metrics.avgResolutionTimeHours === 'number');
      assert.ok(typeof metrics.avgFirstResponseMinutes === 'number');
      assert.ok(typeof metrics.reopenRatePct === 'number');
      assert.ok(metrics.categoryBreakdown.length > 0);
      assert.ok(Object.keys(metrics.teamBreakdown).length > 0);
    });
  });

  // ============================================================
  // REST API & HTTP INTEGRATION TESTS
  // ============================================================

  describe('G. REST API Endpoints', () => {
    let createdTicketId: string;

    it('22. POST /api/v1/support/tickets — should create ticket via REST API', async () => {
      const res = await apiFetch('/api/v1/support/tickets', {
        method: 'POST',
        token: buyerToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: 'MARKETPLACE_ORDER',
          priority: 'NORMAL',
          subject: 'Invoice copy request for Order #ORD-2026-CARE-01',
          description: 'Need corporate tax invoice for accounting audit.',
          relatedEntityType: 'ORDER',
          relatedEntityId: 'ord_care_demo_01',
          relatedEntityReference: 'ORD-2026-CARE-01'
        })
      });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.ticketId);
      createdTicketId = res.json.ticketId;
    });

    it('23. GET /api/v1/support/tickets — should list tickets with tenant isolation', async () => {
      // Buyer listing tickets
      const resBuyer = await apiFetch('/api/v1/support/tickets', {
        method: 'GET',
        token: buyerToken
      });
      assert.strictEqual(resBuyer.status, 200);
      assert.strictEqual(resBuyer.json.success, true);
      // All returned tickets must belong to Buyer
      for (const t of resBuyer.json.tickets) {
        assert.strictEqual(t.raisedByPartyId, buyerPartyId);
      }

      // Staff listing tickets -> sees tickets from all parties
      const resStaff = await apiFetch('/api/v1/support/tickets', {
        method: 'GET',
        token: supportToken
      });
      assert.strictEqual(resStaff.status, 200);
      assert.ok(resStaff.json.tickets.length >= 2);
    });

    it('24. GET /api/v1/support/tickets/:id — should return ticket details and messages', async () => {
      const res = await apiFetch(`/api/v1/support/tickets/${createdTicketId}`, {
        method: 'GET',
        token: buyerToken
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.ticket.ticketId, createdTicketId);
      assert.ok(Array.isArray(res.json.messages));
    });

    it('25. POST /api/v1/support/tickets/:id/messages — should post reply via API', async () => {
      const res = await apiFetch(`/api/v1/support/tickets/${createdTicketId}/messages`, {
        method: 'POST',
        token: supportToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messageBody: 'Invoice has been prepared and attached to your procurement file.'
        })
      });
      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.json.success, true);
      assert.strictEqual(res.json.message.ticketId, createdTicketId);
    });

    it('26. POST /api/v1/support/tickets/:id/assign — should assign agent via API', async () => {
      const res = await apiFetch(`/api/v1/support/tickets/${createdTicketId}/assign`, {
        method: 'POST',
        token: supportToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentUserId: 'usr_support_32',
          agentName: 'Zara Care',
          team: 'ORDER_FULFILLMENT'
        })
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.ticket.assignedAgentUserId, 'usr_support_32');
    });

    it('27. POST /api/v1/support/tickets/:id/escalate — should escalate ticket via API', async () => {
      const res = await apiFetch(`/api/v1/support/tickets/${createdTicketId}/escalate`, {
        method: 'POST',
        token: supportToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          team: 'ORDER_FULFILLMENT',
          priority: 'HIGH',
          reason: 'Audit deadline requires same-day resolution'
        })
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.ticket.ticketStatus, 'ESCALATED');
      assert.strictEqual(res.json.ticket.priority, 'HIGH');
    });

    it('28. POST /api/v1/support/tickets/:id/resolve — should resolve ticket via API', async () => {
      const res = await apiFetch(`/api/v1/support/tickets/${createdTicketId}/resolve`, {
        method: 'POST',
        token: supportToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resolutionNotes: 'Tax invoice generated and uploaded.'
        })
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.ticket.ticketStatus, 'RESOLVED');
    });

    it('29. POST /api/v1/support/tickets/:id/reopen — should reopen ticket via API', async () => {
      const res = await apiFetch(`/api/v1/support/tickets/${createdTicketId}/reopen`, {
        method: 'POST',
        token: buyerToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reason: 'Invoice requires TIN update'
        })
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.ticket.ticketStatus, 'REOPENED');
    });

    it('30. GET /api/v1/support/metrics — should return aggregated metrics', async () => {
      const res = await apiFetch('/api/v1/support/metrics', {
        method: 'GET',
        token: supportToken
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.ok(typeof res.json.metrics.totalTickets === 'number');
    });

    it('31. GET /api/v1/support/related/:type/:id — should return related entity summary', async () => {
      const res = await apiFetch('/api/v1/support/related/ORDER/ord_care_demo_01', {
        method: 'GET',
        token: buyerToken
      });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.strictEqual(res.json.exists, true);
      assert.strictEqual(res.json.summary.orderNumber, 'ORD-2026-CARE-01');
    });
  });

  describe('H. HTML Web UI Workspaces', () => {
    it('32. GET /support — should render Customer Portal View with HTTP 200', async () => {
      const res = await apiFetch('/support', {
        method: 'GET',
        token: farmerToken
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('Customer Care & Support Helpdesk'));
      assert.ok(res.text.includes('Submit New Ticket'));
    });

    it('33. GET /support/new — should render New Ticket Form with HTTP 200', async () => {
      const res = await apiFetch('/support/new', {
        method: 'GET',
        token: farmerToken
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('Submit Support Ticket'));
      assert.ok(res.text.includes('Issue Category'));
    });

    it('34. GET /support/tickets/:id — should render Ticket Detail View with HTTP 200', async () => {
      const res = await apiFetch('/support/tickets/tic_seed_001', {
        method: 'GET',
        token: supportToken
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('TIC-2026-0001'));
      assert.ok(res.text.includes('Conversation & Event Timeline'));
    });

    it('35. GET /support/queue — should render Care Triage Queue for staff with HTTP 200', async () => {
      const res = await apiFetch('/support/queue', {
        method: 'GET',
        token: supportToken
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('Customer Care Triage Queue'));
      assert.ok(res.text.includes('Unassigned Queue'));
    });

    it('36. GET /support/analytics — should render Customer Care Analytics with HTTP 200', async () => {
      const res = await apiFetch('/support/analytics', {
        method: 'GET',
        token: supportToken
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('Customer Care Performance & Analytics'));
      assert.ok(res.text.includes('Avg First Response'));
    });

    it('37. GET /support/admin/config — should render Support Configuration with HTTP 200', async () => {
      const res = await apiFetch('/support/admin/config', {
        method: 'GET',
        token: adminToken
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('Support Engine Configuration'));
      assert.ok(res.text.includes('Configured SLA Thresholds'));
    });
  });
});
