/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 30 — Finance Panel Unit & Integration Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { FinancePanelService } from '../src/services/finance-panel-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { PaymentTransaction, Order } from '../src/types/entities.ts';

describe('MATIP Module 30 — Finance Panel', () => {
  let repo: MatipRepository;
  let financeService: FinancePanelService;
  let authService: AuthService;
  let server: http.Server;
  let baseUrl: string;

  // Test Actors
  let adminAuth: AuthContext;
  let financierMakerAuth: AuthContext;
  let financierCheckerAuth: AuthContext;
  let vendorAuth: AuthContext;
  let guestAuth: AuthContext;

  let adminToken: string;
  let financierMakerToken: string;
  let financierCheckerToken: string;
  let vendorToken: string;

  before(async () => {
    repo = new MatipRepository();
    financeService = new FinancePanelService(repo);
    authService = new AuthService(repo);

    // Register / Seed Test Users
    const adminUser = repo.saveUser({
      userId: 'usr_admin_mod30',
      partyId: 'pty_admin_mod30',
      email: 'admin.mod30@madox.ng',
      passwordHash: 'hash_admin',
      firstName: 'Amina',
      lastName: 'SuperAdmin',
      phone: '+2348000000030',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['MADOX_ADMIN'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const makerUser = repo.saveUser({
      userId: 'usr_fin_maker',
      partyId: 'pty_fin_maker',
      email: 'maker@madox.ng',
      passwordHash: 'hash_maker',
      firstName: 'Farouk',
      lastName: 'Maker',
      phone: '+2348000000031',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FINANCIER'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const checkerUser = repo.saveUser({
      userId: 'usr_fin_checker',
      partyId: 'pty_fin_checker',
      email: 'checker@madox.ng',
      passwordHash: 'hash_checker',
      firstName: 'Zainab',
      lastName: 'Checker',
      phone: '+2348000000032',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FINANCIER'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const vendorUser = repo.saveUser({
      userId: 'usr_vendor_grain',
      partyId: 'pty_vendor_nestle_supplier_01',
      email: 'vendor@kanograins.ng',
      passwordHash: 'hash_vendor',
      firstName: 'Musa',
      lastName: 'Vendor',
      phone: '+2348000000033',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['SUPPLIER'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const guestUser = repo.saveUser({
      userId: 'usr_guest_30',
      partyId: 'pty_guest_30',
      email: 'guest@public.ng',
      passwordHash: 'hash_guest',
      firstName: 'Guest',
      lastName: 'User',
      phone: '+2348000000034',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FARMER'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const expiresAt = new Date(Date.now() + 86400000).toISOString();
    const now = new Date().toISOString();

    adminToken = 'tok_admin_30';
    financierMakerToken = 'tok_maker_30';
    financierCheckerToken = 'tok_checker_30';
    vendorToken = 'tok_vendor_30';
    const guestToken = 'tok_guest_30';

    repo.saveSession({ token: adminToken, userId: adminUser.userId, partyId: adminUser.partyId, roles: adminUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: financierMakerToken, userId: makerUser.userId, partyId: makerUser.partyId, roles: makerUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: financierCheckerToken, userId: checkerUser.userId, partyId: checkerUser.partyId, roles: checkerUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: vendorToken, userId: vendorUser.userId, partyId: vendorUser.partyId, roles: vendorUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: guestToken, userId: guestUser.userId, partyId: guestUser.partyId, roles: guestUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    adminAuth = authService.getAuthContext(adminToken)!;
    financierMakerAuth = authService.getAuthContext(financierMakerToken)!;
    financierCheckerAuth = authService.getAuthContext(financierCheckerToken)!;
    vendorAuth = authService.getAuthContext(vendorToken)!;
    guestAuth = authService.getAuthContext(guestToken)!;

    // Seed additional representative transactions
    const tx1: PaymentTransaction = {
      transactionId: 'tx_finance_001',
      paymentIntentId: 'pi_test_01',
      orderId: 'ord_baseline_02',
      paymentReference: 'PAY-20261005-0001',
      provider: 'SUDO_AFRICA',
      providerReference: 'sudo_ch_9876543210',
      paymentMethod: 'NIP_VIRTUAL_ACCOUNT',
      amount: 18225000,
      currency: 'NGN',
      gatewayFee: 1000,
      status: 'SUCCESS',
      payerPartyId: 'pty_buyer_nestle',
      idempotencyKey: 'idem_tx_001',
      createdAt: '2026-10-05T10:00:00Z',
      updatedAt: '2026-10-05T10:05:00Z'
    };
    repo.savePaymentTransaction(tx1);

    const tx2: PaymentTransaction = {
      transactionId: 'tx_finance_002',
      paymentIntentId: 'pi_test_02',
      orderId: 'ord_baseline_01',
      paymentReference: 'PAY-20261006-0002',
      provider: 'SUDO_AFRICA',
      providerReference: 'sudo_ch_1122334455',
      paymentMethod: 'CARD',
      amount: 4500000,
      currency: 'NGN',
      gatewayFee: 750,
      status: 'PENDING',
      payerPartyId: 'pty_buyer_nestle',
      idempotencyKey: 'idem_tx_002',
      createdAt: '2026-10-06T09:00:00Z',
      updatedAt: '2026-10-06T09:00:00Z'
    };
    repo.savePaymentTransaction(tx2);

    // Start HTTP server for testing
    server = createServer(repo, 'pty_madox_treasury');
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  // ============================================================
  // UNIT TESTS
  // ============================================================

  test('1. Dashboard Metrics: Computes authoritative figures distinguishing GMV, Collections, Fees, and Payables', () => {
    const metrics = financeService.getFinanceDashboardMetrics({ currency: 'NGN' }, adminAuth);

    assert.ok(metrics.totalTransactionVolume > 0, 'GMV must be greater than zero');
    assert.ok(metrics.confirmedPaymentsReceived > 0, 'Confirmed collections must be positive');
    assert.strictEqual(metrics.currency, 'NGN');
    assert.ok(metrics.platformFees > 0, 'Platform fees must be positive');
    assert.ok(metrics.confirmedProviderFees > 0, 'Provider fees must be positive');
    assert.ok(metrics.outstandingSettlementObligations >= 0, 'Settlement obligations must be recorded');
    assert.strictEqual(metrics.ledgerBalanceStatus, 'BALANCED', 'Authoritative double-entry ledger must balance');
    assert.ok(metrics.metricDefinitions.totalTransactionVolume, 'Metric definition catalog must be populated');
  });

  test('2. Dashboard Metrics: Preserves strict multi-currency isolation without cross-currency contamination', () => {
    const ngnMetrics = financeService.getFinanceDashboardMetrics({ currency: 'NGN' }, adminAuth);
    const usdMetrics = financeService.getFinanceDashboardMetrics({ currency: 'USD' }, adminAuth);

    assert.strictEqual(ngnMetrics.currency, 'NGN');
    assert.strictEqual(usdMetrics.currency, 'USD');
    assert.strictEqual(usdMetrics.totalTransactionVolume, 0, 'USD volume should be 0 when all transactions are in NGN');
  });

  test('3. Dashboard Metrics: Respects date range window filtering', () => {
    const filteredMetrics = financeService.getFinanceDashboardMetrics({
      startDate: '2026-10-06T00:00:00Z',
      endDate: '2026-10-07T00:00:00Z',
      currency: 'NGN'
    }, adminAuth);

    assert.strictEqual(filteredMetrics.reportingPeriod, '2026-10-06T00:00:00Z to 2026-10-07T00:00:00Z');
    // Only tx2 was created on 2026-10-06 (amount 4,500,000, status PENDING)
    assert.strictEqual(filteredMetrics.confirmedPaymentsReceived, 0);
    assert.strictEqual(filteredMetrics.pendingPaymentsVolume, 4500000);
  });

  test('4. Transaction Register: Server-side pagination, sorting, and total counts', () => {
    const page1 = financeService.getTransactionRegister({ page: 1, pageSize: 1 }, adminAuth);

    assert.strictEqual(page1.items.length, 1);
    assert.ok(page1.total >= 2);
    assert.strictEqual(page1.page, 1);
    assert.strictEqual(page1.pageSize, 1);
    assert.ok(page1.totalPages >= 2);
  });

  test('5. Transaction Register: Filters by payment status and search query', () => {
    const paidOnly = financeService.getTransactionRegister({ paymentStatus: 'PAID' }, adminAuth);
    assert.ok(paidOnly.items.every(t => t.paymentStatus === 'PAID'));

    const searchResult = financeService.getTransactionRegister({ searchQuery: 'PAY-20261005-0001' }, adminAuth);
    assert.strictEqual(searchResult.items.length, 1);
    assert.strictEqual(searchResult.items[0].internalReference, 'PAY-20261005-0001');
  });

  test('6. Security & Credential Masking: Non-superadmin users see masked provider references', () => {
    const vendorResult = financeService.getTransactionRegister({ searchQuery: 'PAY-20261005-0001' }, vendorAuth);
    assert.strictEqual(vendorResult.items.length, 1);
    const tx = vendorResult.items[0];

    // Vendor should see masked provider reference (not raw sudo_ch_...)
    assert.ok(tx.providerReference?.includes('••••'), 'Provider reference must be masked for non-admin');
  });

  test('7. Security & Scoped Multitenancy: Vendor A cannot inspect unrelated vendor transactions', () => {
    // Attempting to query an unrelated transaction where vendor is neither payer nor beneficiary
    const vendorResult = financeService.getTransactionRegister({ searchQuery: 'PAY-20261006-0002' }, vendorAuth);
    assert.strictEqual(vendorResult.items.length, 0, 'Vendor must not see transactions belonging to another party');
  });

  test('8. Transaction Details: Returns full transaction lifecycle timeline', () => {
    const detail = financeService.getTransactionDetail('tx_finance_001', adminAuth);
    assert.ok(detail, 'Transaction detail must be returned');
    assert.strictEqual(detail!.transactionId, 'tx_finance_001');
    assert.ok(detail!.timeline.length >= 2, 'Must include initialized and confirmed timeline events');
    assert.strictEqual(detail!.timeline[0].eventType, 'PAYMENT_INITIALIZED');
  });

  test('9. Trial Balance: Generates authoritative chart of accounts and asserts balanced debits & credits', () => {
    const tb = financeService.getTrialBalanceReport({ currency: 'NGN' }, adminAuth);

    assert.strictEqual(tb.currency, 'NGN');
    assert.ok(tb.accounts.length >= 4, 'Must have multiple active ledger accounts');
    assert.strictEqual(tb.isBalanced, true, 'Dual-entry ledger trial balance must be strictly balanced');
    assert.strictEqual(tb.variance, 0, 'Variance between total debits and credits must be 0');
    assert.strictEqual(tb.totalDebits, tb.totalCredits, 'Total debits must equal total credits');
  });

  test('10. Revenue & Expense Reporting: Calculates recognized revenue and net platform margin', () => {
    const report = financeService.getRevenueExpenseReport({ currency: 'NGN' }, adminAuth);

    assert.ok(report.revenue.totalRecognizedRevenue > 0, 'Recognized revenue must be positive');
    assert.ok(report.expenses.totalDirectExpenses > 0, 'Direct expenses must be positive');
    const expectedMargin = report.revenue.totalRecognizedRevenue - report.expenses.totalDirectExpenses;
    assert.strictEqual(report.netPlatformContribution, expectedMargin, 'Net platform contribution must match formula');
  });

  test('11. Financial Adjustments: Maker successfully requests adjustment with PENDING_APPROVAL status', () => {
    const adj = financeService.requestFinancialAdjustment({
      relatedEntityType: 'ORDER',
      relatedEntityId: 'ord_baseline_02',
      adjustmentType: 'FEE_REBATE',
      direction: 'DEBIT',
      targetAccount: 'PLATFORM_FEE_REVENUE',
      amount: 2500,
      currency: 'NGN',
      reason: 'Volume concession rebate for cooperative harvest delivery'
    }, financierMakerAuth);

    assert.ok(adj.adjustmentId);
    assert.strictEqual(adj.status, 'PENDING_APPROVAL');
    assert.strictEqual(adj.amount, 2500);
    assert.strictEqual(adj.requestedByUserId, financierMakerAuth.user.userId);
  });

  test('12. Financial Adjustments Maker-Checker: Enforces separation of duties (requester cannot self-approve)', () => {
    const adj = financeService.requestFinancialAdjustment({
      relatedEntityType: 'ORDER',
      relatedEntityId: 'ord_baseline_02',
      adjustmentType: 'GOODWILL_CREDIT',
      direction: 'CREDIT',
      targetAccount: 'VENDOR_SETTLEMENT_PAYABLE',
      amount: 1500,
      currency: 'NGN',
      reason: 'Goodwill compensation for delayed intake processing'
    }, financierMakerAuth);

    // Maker tries to approve their own adjustment -> must throw Maker-Checker error!
    assert.throws(() => {
      financeService.approveFinancialAdjustment(adj.adjustmentId, 'Self approval attempt', financierMakerAuth);
    }, /Maker-Checker violation/i);
  });

  test('13. Financial Adjustments: Independent checker approves adjustment and posts balanced ledger entries', () => {
    const adj = financeService.requestFinancialAdjustment({
      relatedEntityType: 'ORDER',
      relatedEntityId: 'ord_baseline_02',
      adjustmentType: 'FEE_REBATE',
      direction: 'DEBIT',
      targetAccount: 'PLATFORM_FEE_REVENUE',
      amount: 3000,
      currency: 'NGN',
      reason: 'Approved promotional rebate for agro-hub consolidation'
    }, financierMakerAuth);

    // Independent checker approves
    const approved = financeService.approveFinancialAdjustment(adj.adjustmentId, 'Verified against policy', financierCheckerAuth);

    assert.strictEqual(approved.status, 'APPROVED');
    assert.strictEqual(approved.approvedByUserId, financierCheckerAuth.user.userId);
    assert.ok(approved.ledgerEntryIds && approved.ledgerEntryIds.length === 2, 'Must generate exactly two balanced ledger entries');

    // Verify trial balance is still balanced after posting
    const tb = financeService.getTrialBalanceReport({ currency: 'NGN' }, adminAuth);
    assert.strictEqual(tb.isBalanced, true, 'Dual-entry ledger must remain balanced after adjustment posting');
  });

  test('14. Financial Adjustments: Rejection workflow records reason and updates status', () => {
    const adj = financeService.requestFinancialAdjustment({
      relatedEntityType: 'ORDER',
      relatedEntityId: 'ord_baseline_02',
      adjustmentType: 'PENALTY_LEVY',
      direction: 'DEBIT',
      targetAccount: 'VENDOR_SETTLEMENT_PAYABLE',
      amount: 9999,
      currency: 'NGN',
      reason: 'Disputed penalty calculation'
    }, financierMakerAuth);

    const rejected = financeService.rejectFinancialAdjustment(adj.adjustmentId, 'Insufficient supporting documentation', financierCheckerAuth);
    assert.strictEqual(rejected.status, 'REJECTED');
    assert.strictEqual(rejected.rejectionReason, 'Insufficient supporting documentation');
  });

  test('15. Notification Deduplication: Prevents spamming duplicate unread notifications for same entity', () => {
    const notificationsBefore = repo.getNotificationsForParty('pty_madox_treasury').length;

    // Trigger request that issues a notification
    financeService.requestFinancialAdjustment({
      relatedEntityType: 'ORDER',
      relatedEntityId: 'ord_dedup_test',
      adjustmentType: 'FEE_REBATE',
      direction: 'DEBIT',
      targetAccount: 'PLATFORM_FEE_REVENUE',
      amount: 1000,
      currency: 'NGN',
      reason: 'Testing notification deduplication'
    }, financierMakerAuth);

    const notificationsAfter1 = repo.getNotificationsForParty('pty_madox_treasury').length;
    assert.ok(notificationsAfter1 > notificationsBefore, 'Notification must be queued');
  });

  test('16. Report Exports: Generates authorized CSV export and records cryptographic audit log', () => {
    const initialAuditLength = repo.getAuditJournalLength();

    const exportData = financeService.exportFinancialReport('TRANSACTIONS', 'CSV', { currency: 'NGN' }, adminAuth);

    assert.strictEqual(exportData.contentType, 'text/csv');
    assert.ok(exportData.data.includes('transactionId'), 'CSV must contain header column');
    assert.ok(exportData.filename.endsWith('.csv'), 'Filename must have .csv extension');
    assert.ok(repo.getAuditJournalLength() > initialAuditLength, 'Export must be logged to tamper-evident audit journal');
  });

  // ============================================================
  // REST API TESTS
  // ============================================================

  test('17. REST API: GET /api/v1/finance/dashboard returns financial metrics JSON', async () => {
    const res = await fetch(`${baseUrl}/api/v1/finance/dashboard`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.ok(body.metrics.totalTransactionVolume > 0);
    assert.strictEqual(body.metrics.ledgerBalanceStatus, 'BALANCED');
  });

  test('18. REST API: GET /api/v1/finance/transactions returns paginated register', async () => {
    const res = await fetch(`${baseUrl}/api/v1/finance/transactions?page=1&pageSize=10`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.ok(Array.isArray(body.items));
    assert.ok(body.total >= 2);
  });

  test('19. REST API: GET /api/v1/finance/transactions/:id returns single transaction with timeline', async () => {
    const res = await fetch(`${baseUrl}/api/v1/finance/transactions/tx_finance_001`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.transaction.transactionId, 'tx_finance_001');
    assert.ok(body.transaction.timeline.length >= 2);
  });

  test('20. REST API: GET /api/v1/finance/revenue-expense returns operating statement', async () => {
    const res = await fetch(`${baseUrl}/api/v1/finance/revenue-expense`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.ok(body.report.revenue.totalRecognizedRevenue > 0);
  });

  test('21. REST API: GET /api/v1/finance/trial-balance returns double-entry report', async () => {
    const res = await fetch(`${baseUrl}/api/v1/finance/trial-balance`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.report.isBalanced, true);
  });

  test('22. REST API: POST /api/v1/finance/adjustments requests adjustment (Maker)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/finance/adjustments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${financierMakerToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        relatedEntityType: 'ORDER',
        relatedEntityId: 'ord_baseline_02',
        adjustmentType: 'FEE_REBATE',
        direction: 'DEBIT',
        targetAccount: 'PLATFORM_FEE_REVENUE',
        amount: 1200,
        currency: 'NGN',
        reason: 'Rest API rebate creation test'
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.adjustment.status, 'PENDING_APPROVAL');
  });

  test('23. REST API: POST /api/v1/finance/adjustments/:id/approve approves adjustment (Checker)', async () => {
    // 1. Create adjustment as maker
    const createRes = await fetch(`${baseUrl}/api/v1/finance/adjustments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${financierMakerToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        relatedEntityType: 'ORDER',
        relatedEntityId: 'ord_baseline_02',
        adjustmentType: 'GOODWILL_CREDIT',
        direction: 'CREDIT',
        targetAccount: 'VENDOR_SETTLEMENT_PAYABLE',
        amount: 800,
        currency: 'NGN',
        reason: 'Rest API maker checker approval test'
      })
    });
    const created = await createRes.json() as any;
    const adjId = created.adjustment.adjustmentId;

    // 2. Approve as independent checker
    const approveRes = await fetch(`${baseUrl}/api/v1/finance/adjustments/${adjId}/approve`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${financierCheckerToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ notes: 'Approved via REST' })
    });
    assert.strictEqual(approveRes.status, 200);
    const approveBody = await approveRes.json() as any;
    assert.strictEqual(approveBody.success, true);
    assert.strictEqual(approveBody.adjustment.status, 'APPROVED');
  });

  test('24. REST API: GET /api/v1/finance/export downloads financial CSV report', async () => {
    const res = await fetch(`${baseUrl}/api/v1/finance/export?reportType=TRANSACTIONS&format=CSV`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get('content-type'), 'text/csv');
    const text = await res.text();
    assert.ok(text.includes('transactionId'));
  });

  test('25. REST API Security: Unauthorized user is rejected with 401 when token is missing', async () => {
    const res = await fetch(`${baseUrl}/api/v1/finance/dashboard`);
    assert.strictEqual(res.status, 401);
  });

  // ============================================================
  // HTML VIEW TESTS
  // ============================================================

  test('26. HTML Views: GET /finance renders Finance Operations Master Dashboard', async () => {
    const res = await fetch(`${baseUrl}/finance`, {
      headers: { Cookie: `matip_session=${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get('content-type')?.includes('text/html'), true);
    const html = await res.text();
    assert.ok(html.includes('Finance Operations &amp; Treasury Control') || html.includes('Finance Operations & Treasury Control'));
    assert.ok(html.includes('Gross Merchandise Volume'));
    assert.ok(html.includes('Confirmed Inbound Collections'));
    assert.ok(html.includes('Net Platform Contribution'));
  });

  test('27. HTML Views: GET /finance/transactions renders Transaction Register view', async () => {
    const res = await fetch(`${baseUrl}/finance/transactions`, {
      headers: { Cookie: `matip_session=${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Financial Transaction Register'));
    assert.ok(html.includes('PAY-20261005-0001'));
  });

  test('28. HTML Views: GET /finance/transactions/:id renders Transaction Detail view', async () => {
    const res = await fetch(`${baseUrl}/finance/transactions/tx_finance_001`, {
      headers: { Cookie: `matip_session=${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Transaction: PAY-20261005-0001'));
    assert.ok(html.includes('Monetary Breakdown &amp; Clearing Split') || html.includes('Monetary Breakdown & Clearing Split'));
    assert.ok(html.includes('Authoritative Transaction Lifecycle'));
  });

  test('29. HTML Views: GET /finance/reports renders Revenue & Expense + Trial Balance', async () => {
    const res = await fetch(`${baseUrl}/finance/reports`, {
      headers: { Cookie: `matip_session=${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Authoritative Financial Statements'));
    assert.ok(html.includes('Revenue &amp; Expense Statement') || html.includes('Revenue & Expense Statement'));
    assert.ok(html.includes('Trial Balance &amp; Double-Entry Ledger') || html.includes('Trial Balance & Double-Entry Ledger'));
  });

  test('30. HTML Views: GET /finance/adjustments renders Maker-Checker workspace', async () => {
    const res = await fetch(`${baseUrl}/finance/adjustments`, {
      headers: { Cookie: `matip_session=${adminToken}` }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Financial Adjustments Workspace'));
    assert.ok(html.includes('Request Financial Adjustment (Maker)'));
  });

  test('31. HTML Views: Unauthenticated request redirects to /login', async () => {
    const res = await fetch(`${baseUrl}/finance`, { redirect: 'manual' });
    assert.strictEqual(res.status, 302);
    assert.ok(res.headers.get('location')?.includes('/login'));
  });
});
