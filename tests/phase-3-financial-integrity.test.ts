/**
 * MAIP PHASE 3 — EARNINGS, CONTROLLED WITHDRAWALS AND FINANCIAL INTEGRITY TEST SUITE
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Verifies all 16 mandatory financial integrity scenarios from Phase 3 Section 9:
 * 1. Eligible earnings calculation after completed & confirmed order (itemized breakdown)
 * 2. Non-withdrawable pending settlement balance & order delivery/dispute blocks
 * 3. Valid withdrawal request & atomic balance reservation + account masking
 * 4. Withdrawal request exceeding available balance rejected
 * 5. Withdrawal request with invalid or negative amount rejected
 * 6. Duplicate withdrawal request with the same idempotency key does not reserve twice
 * 7. Two concurrent withdrawal requests against the same balance cannot overspend
 * 8. Unauthorized user/role cannot request or approve a withdrawal + rate limit enforcement
 * 9. Maker-checker separation (requester cannot self-approve) & role approval limit enforcement
 * 10. Approved withdrawal executes payout and marks PAID only after provider confirmation
 * 11. Rejected withdrawal releases reserved funds once
 * 12. Definitively failed provider payout releases reserved funds once
 * 13. Uncertain or timed-out provider payout remains in PENDING_RECONCILIATION (never releases on timeout!)
 * 14. Duplicate provider webhook callback does not mark paid, release, or debit twice
 * 15. Ledger debit and credit totals remain balanced after every transition
 * 16. Audit logs and notifications are created for each state transition with masked account numbers
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { SettlementReconciliationService } from '../src/services/settlement-reconciliation-service.ts';
import { FinancePanelService } from '../src/services/finance-panel-service.ts';
import { PaymentProviderRegistry } from '../src/services/payment-provider-adapter.ts';
import { SudoAfricaPaymentAdapter } from '../src/services/sudo-africa-adapter.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MAIP Phase 3 — Earnings, Controlled Withdrawals & Financial Integrity', { concurrency: 1 }, () => {
  let repo: MatipRepository;
  let providerRegistry: PaymentProviderRegistry;
  let sudoAdapter: SudoAfricaPaymentAdapter;
  let settlementService: SettlementReconciliationService;
  let financeService: FinancePanelService;
  let server: http.Server;
  let baseUrl = '';

  let adminCtx: AuthContext;
  let financierCtx: AuthContext;
  let supplierCtx: AuthContext;
  let otherSupplierCtx: AuthContext;
  let buyerCtx: AuthContext;

  before(async () => {
    repo = new MatipRepository();
    providerRegistry = PaymentProviderRegistry.getInstance();

    sudoAdapter = new SudoAfricaPaymentAdapter({
      apiKey: 'sudo_sbx_sec_phase3_key',
      baseUrl: 'https://api.sandbox.sudo.cards',
      environment: 'sandbox',
      webhookSecret: 'phase3_webhook_secret_key_2026',
      vaultId: 'vlt_phase3_01',
      useLiveNetwork: false
    });
    providerRegistry.registerAdapter(sudoAdapter);

    settlementService = new SettlementReconciliationService(repo, providerRegistry);
    financeService = new FinancePanelService(repo, settlementService);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400_000).toISOString();

    // Seed Parties
    repo.saveParty({
      partyId: 'pty_p3_admin',
      partyType: 'ORGANIZATION',
      legalName: 'Madox Global Treasury Admin',
      phoneNumber: '+2348000003001',
      emailAddress: 'admin.p3@madox.org',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_p3_financier',
      partyType: 'ORGANIZATION',
      legalName: 'Madox Finance Review Desk',
      phoneNumber: '+2348000003002',
      emailAddress: 'finance.p3@madox.org',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_p3_supplier',
      partyType: 'ORGANIZATION',
      legalName: 'Kaduna Highland Maize Suppliers Ltd',
      phoneNumber: '+2348033334444',
      emailAddress: 'payouts@kadunamaize.ng',
      kycStatus: 'VERIFIED',
      settlementAccount: {
        accountNumber: '0123456789',
        bankCode: '058',
        bankName: 'Guaranty Trust Bank',
        accountName: 'Kaduna Highland Maize Suppliers Ltd'
      },
      status: 'ACTIVE'
    } as any);

    repo.saveParty({
      partyId: 'pty_p3_supplier_b',
      partyType: 'ORGANIZATION',
      legalName: 'Benue Soya Aggregators Coop',
      phoneNumber: '+2348035556666',
      emailAddress: 'accounts@benuesoya.ng',
      kycStatus: 'VERIFIED',
      settlementAccount: {
        accountNumber: '9876543210',
        bankCode: '044',
        bankName: 'Access Bank',
        accountName: 'Benue Soya Aggregators Coop'
      },
      status: 'ACTIVE'
    } as any);

    repo.saveParty({
      partyId: 'pty_p3_buyer',
      partyType: 'ORGANIZATION',
      legalName: 'Olam Flour Mills Nigeria',
      phoneNumber: '+2348027778888',
      emailAddress: 'buying@olam.ng',
      status: 'ACTIVE'
    });

    // Seed Users & Contexts
    adminCtx = {
      user: {
        userId: 'usr_p3_admin',
        email: 'admin.p3@madox.org',
        firstName: 'Amina',
        lastName: 'Admin',
        partyId: 'pty_p3_admin',
        status: 'ACTIVE'
      } as any,
      roles: ['MADOX_ADMIN'],
      permissions: ['platform.manage', 'settlements.manage', 'settlements.approve', 'settlements.execute']
    };

    financierCtx = {
      user: {
        userId: 'usr_p3_financier',
        email: 'finance.p3@madox.org',
        firstName: 'Femi',
        lastName: 'Financier',
        partyId: 'pty_p3_financier',
        status: 'ACTIVE'
      } as any,
      roles: ['FINANCIER'],
      permissions: ['settlements.read', 'settlements.create', 'settlements.approve', 'settlements.execute']
    };

    supplierCtx = {
      user: {
        userId: 'usr_p3_supplier',
        email: 'payouts@kadunamaize.ng',
        firstName: 'Musa',
        lastName: 'Supplier',
        partyId: 'pty_p3_supplier',
        status: 'ACTIVE'
      } as any,
      roles: ['SUPPLIER'],
      permissions: ['settlements.read', 'orders.read', 'wallet.read']
    };

    otherSupplierCtx = {
      user: {
        userId: 'usr_p3_supplier_b',
        email: 'accounts@benuesoya.ng',
        firstName: 'Terna',
        lastName: 'Aggregator',
        partyId: 'pty_p3_supplier_b',
        status: 'ACTIVE'
      } as any,
      roles: ['SUPPLIER'],
      permissions: ['settlements.read', 'orders.read', 'wallet.read']
    };

    buyerCtx = {
      user: {
        userId: 'usr_p3_buyer',
        email: 'buying@olam.ng',
        firstName: 'Chidi',
        lastName: 'Buyer',
        partyId: 'pty_p3_buyer',
        status: 'ACTIVE'
      } as any,
      roles: ['BUYER'],
      permissions: ['orders.create', 'orders.read']
    };

    repo.saveUser(adminCtx.user as any);
    repo.saveUser(financierCtx.user as any);
    repo.saveUser(supplierCtx.user as any);
    repo.saveUser(otherSupplierCtx.user as any);
    repo.saveUser(buyerCtx.user as any);

    repo.saveSession({ token: 'tok_p3_admin', userId: adminCtx.user.userId, partyId: adminCtx.user.partyId, roles: adminCtx.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_p3_financier', userId: financierCtx.user.userId, partyId: financierCtx.user.partyId, roles: financierCtx.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_p3_supplier', userId: supplierCtx.user.userId, partyId: supplierCtx.user.partyId, roles: supplierCtx.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_p3_supplier_b', userId: otherSupplierCtx.user.userId, partyId: otherSupplierCtx.user.partyId, roles: otherSupplierCtx.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_p3_buyer', userId: buyerCtx.user.userId, partyId: buyerCtx.user.partyId, roles: buyerCtx.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    // Seed Commission Rule (1% Aggregator Commission) and Withdrawal Fee Rule (NGN 100 fixed fee)
    settlementService.createCommissionRule({
      ruleCode: 'CR-P3-COMM-1PCT',
      name: '1% Regional Sourcing Commission',
      recipientPartyId: 'pty_p3_supplier_b',
      recipientRole: 'AGGREGATOR',
      transactionType: 'MARKETPLACE_ORDER',
      percentageRate: 1.0,
      fixedAmount: 0,
      currency: 'NGN',
      effectiveFrom: '2026-01-01T00:00:00Z',
      isActive: true
    }, financierCtx);

    settlementService.createFeeRule({
      ruleCode: 'FR-P3-WDR-100',
      name: 'Standard NGN 100 Bank Payout Fee',
      scope: 'PLATFORM_DEFAULT',
      transactionType: 'WITHDRAWAL',
      feeStructure: 'FIXED',
      percentageRate: 0,
      fixedAmount: 100,
      currency: 'NGN',
      effectiveFrom: '2026-01-01T00:00:00Z',
      isActive: true
    }, financierCtx);

    // Seed Orders for Supplier A:
    // Order 1: Completed, Paid, and Delivered (Eligible for settlement)
    repo.saveOrder({
      orderId: 'ord_p3_delivered_01',
      orderNumber: 'ORD-2026-P3-001',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_p3_buyer',
      sellerPartyId: 'pty_p3_supplier',
      vendorPartyId: 'pty_p3_supplier',
      currency: 'NGN',
      subtotal: 1_000_000,
      deliveryFee: 25_000,
      platformFee: 25_000,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue: 1_050_000,
      paymentStatus: 'PAID',
      fulfillmentStatus: 'DELIVERED',
      status: 'DELIVERED',
      settlementEligible: true,
      settlementStatus: 'PENDING_CALCULATION',
      createdAt: now,
      updatedAt: now
    } as any);

    repo.savePaymentTransaction({
      transactionId: 'tx_p3_pay_01',
      orderId: 'ord_p3_delivered_01',
      amount: 1_050_000,
      currency: 'NGN',
      status: 'SUCCEEDED',
      provider: 'SUDO_AFRICA',
      providerFee: 1_500,
      gatewayReference: 'sudo_ch_p3_01',
      createdAt: now,
      updatedAt: now
    } as any);

    // Order 2: Paid but IN_TRANSIT (Not yet delivered -> NOT eligible for settlement)
    repo.saveOrder({
      orderId: 'ord_p3_intransit_02',
      orderNumber: 'ORD-2026-P3-002',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_p3_buyer',
      sellerPartyId: 'pty_p3_supplier',
      vendorPartyId: 'pty_p3_supplier',
      currency: 'NGN',
      subtotal: 400_000,
      totalOrderValue: 400_000,
      paymentStatus: 'PAID',
      fulfillmentStatus: 'IN_TRANSIT',
      status: 'IN_TRANSIT',
      settlementEligible: false,
      settlementStatus: 'NOT_READY',
      createdAt: now,
      updatedAt: now
    } as any);

    // Order 3: Paid & Delivered but under active quality DISPUTE (NOT eligible for settlement)
    repo.saveOrder({
      orderId: 'ord_p3_disputed_03',
      orderNumber: 'ORD-2026-P3-003',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_p3_buyer',
      sellerPartyId: 'pty_p3_supplier',
      vendorPartyId: 'pty_p3_supplier',
      currency: 'NGN',
      subtotal: 300_000,
      totalOrderValue: 300_000,
      paymentStatus: 'PAID',
      fulfillmentStatus: 'DELIVERED',
      status: 'DISPUTED' as any,
      disputeStatus: 'OPEN',
      settlementEligible: false,
      settlementStatus: 'DISPUTED',
      createdAt: now,
      updatedAt: now
    } as any);

    server = createServer(repo, 'pty_p3_financier');
    PaymentProviderRegistry.getInstance().registerAdapter(sudoAdapter);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function apiRequest(
    method: string,
    path: string,
    body?: any,
    headers: Record<string, string> = {}
  ): Promise<{ status: number; data: any }> {
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined
    });
    const text = await res.text();
    try {
      return { status: res.status, data: JSON.parse(text) };
    } catch {
      return { status: res.status, data: text };
    }
  }

  it('Scenario 1 & 2: Itemized earnings breakdown & non-withdrawable pending/ineligible balances', () => {
    // Undelivered order (IN_TRANSIT) cannot be calculated for settlement
    assert.throws(() => {
      settlementService.calculateSettlement({
        sourceType: 'MARKETPLACE_ORDER',
        sourceId: 'ord_p3_intransit_02'
      }, financierCtx);
    }, /delivery \(POD\) has not been confirmed/);

    // Disputed order (DISPUTED) cannot be calculated for settlement
    assert.throws(() => {
      settlementService.calculateSettlement({
        sourceType: 'MARKETPLACE_ORDER',
        sourceId: 'ord_p3_disputed_03'
      }, financierCtx);
    }, /under active quality or fulfillment dispute/);

    // Calculate settlement for delivered & paid Order 1 with a quality moisture deduction of NGN 3,500
    const stl = settlementService.calculateSettlement({
      sourceType: 'MARKETPLACE_ORDER',
      sourceId: 'ord_p3_delivered_01',
      deductions: [
        {
          category: 'QUALITY_MOISTURE_DEDUCTION',
          amount: 3_500,
          description: 'Moisture adjustment per lab certificate CERT-KD-09',
          referenceId: 'ADJ-CERT-KD-09'
        }
      ]
    }, financierCtx);

    assert.equal(stl.grossAmount, 1_000_000);
    assert.ok(stl.platformFee > 0);
    assert.equal(stl.commissionAmount, 25_000); // 1.5% default aggregator commission (15,000) + 1% custom commission (10,000)
    assert.equal(stl.providerFee, 1_500);
    assert.equal(stl.deductionsTotal, 3_500);

    const expectedNet = 1_000_000 - stl.platformFee - stl.commissionAmount - 1_500 - 3_500;
    assert.equal(stl.netPayableAmount, expectedNet);

    // Check itemized PayeeEarningsSummary before approval/wallet credit
    const summaryBeforeCredit = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(summaryBeforeCredit.availableWalletBalance, 0, 'Withdrawable balance must be 0 before approval & wallet credit');
    assert.equal(summaryBeforeCredit.pendingSettlementBalance, expectedNet);
    assert.equal(summaryBeforeCredit.grossOrderAndTicketVolume, 1_700_000); // 1M settled + 400k in-transit + 300k disputed
    assert.equal(summaryBeforeCredit.totalPlatformFeesDeducted, stl.platformFee);
    assert.equal(summaryBeforeCredit.totalCommissionsDeducted, 25_000);
    assert.equal(summaryBeforeCredit.totalProviderFeesDeducted, 1_500);
    assert.equal(summaryBeforeCredit.totalRefundsAndAdjustmentsDeducted, 3_500);
    assert.equal(summaryBeforeCredit.netPayableEarnings, expectedNet);
    assert.equal(summaryBeforeCredit.adjustmentsBreakdown.length, 1);
    assert.equal(summaryBeforeCredit.adjustmentsBreakdown[0].referenceId, 'ADJ-CERT-KD-09');
    assert.equal(summaryBeforeCredit.ineligibleOrdersBreakdown.length, 2);

    // Attempting to withdraw pending settlement earnings before wallet credit must fail
    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: 50_000,
        idempotencyKey: 'idem_p3_premature_wdr'
      }, supplierCtx);
    }, /Pending settlement earnings .* cannot be withdrawn until approved and credited/);

    // Approve settlement and credit to Supplier A's wallet
    settlementService.approveSettlement(stl.settlementId, 'Verified POD and lab certificate', financierCtx);
    const credited = settlementService.creditApprovedSettlementToWallet(stl.settlementId, financierCtx);
    assert.equal(credited.wallet.availableBalance, expectedNet);
  });

  it('Scenario 3, 4, 5 & 6: Valid withdrawal reservation, account masking, balance/amount validation, and idempotency', () => {
    const summary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    const initialAvailable = summary.availableWalletBalance;
    assert.ok(initialAvailable > 900_000);

    // Scenario 4: Withdrawal exceeding available balance rejected
    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: initialAvailable + 10_000,
        idempotencyKey: 'idem_p3_exceed_01'
      }, supplierCtx);
    }, /Insufficient available wallet balance/);

    // Scenario 5: Invalid or negative amount rejected
    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: -5_000,
        idempotencyKey: 'idem_p3_neg_01'
      }, supplierCtx);
    }, /Withdrawal amount must be a positive number/);

    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: 0,
        idempotencyKey: 'idem_p3_zero_01'
      }, supplierCtx);
    }, /Withdrawal amount must be a positive number/);

    // Scenario 3: Valid withdrawal request atomically reserves funds and masks account number
    const wdr = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 200_000,
      idempotencyKey: 'idem_p3_valid_01'
    }, supplierCtx);

    assert.equal(wdr.status, 'REQUESTED_RESERVED');
    assert.equal(wdr.amount, 200_000);
    assert.equal(wdr.feeAmount, 100); // From FR-P3-WDR-100
    assert.equal(wdr.netPayoutAmount, 199_900);
    assert.equal(wdr.maskedDestinationAccountNumber, '******6789');

    const afterSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(afterSummary.availableWalletBalance, initialAvailable - 200_000);
    assert.equal(afterSummary.reservedWithdrawalBalance, 200_000);

    // Scenario 6: Duplicate withdrawal request with same idempotencyKey does NOT reserve twice
    const dupWdr = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 200_000,
      idempotencyKey: 'idem_p3_valid_01'
    }, supplierCtx);
    assert.equal(dupWdr.withdrawalId, wdr.withdrawalId);

    const afterDupSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(afterDupSummary.availableWalletBalance, initialAvailable - 200_000);
    assert.equal(afterDupSummary.reservedWithdrawalBalance, 200_000);
  });

  it('Scenario 7: Concurrent withdrawal requests against the same balance cannot overspend', async () => {
    const beforeSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    const available = beforeSummary.availableWalletBalance;
    // Each request asks for 60% of remaining available balance; at most ONE can succeed!
    const requestAmount = Math.floor(available * 0.6);

    const results = await Promise.allSettled([
      Promise.resolve().then(() =>
        settlementService.requestWithdrawal({
          partyId: 'pty_p3_supplier',
          amount: requestAmount,
          idempotencyKey: 'idem_p3_conc_A'
        }, supplierCtx)
      ),
      Promise.resolve().then(() =>
        settlementService.requestWithdrawal({
          partyId: 'pty_p3_supplier',
          amount: requestAmount,
          idempotencyKey: 'idem_p3_conc_B'
        }, supplierCtx)
      )
    ]);

    const succeeded = results.filter(r => r.status === 'fulfilled');
    const rejected = results.filter(r => r.status === 'rejected');
    assert.equal(succeeded.length, 1, 'Exactly one of the two 60%-balance requests may succeed');
    assert.equal(rejected.length, 1, 'The second 60%-balance request must be rejected to prevent overspending');

    const afterSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.ok(afterSummary.availableWalletBalance >= 0, 'Available wallet balance must never become negative');

    // Clean up the concurrent reservation by rejecting it so balance is restored for subsequent tests
    const createdConcWdr = (succeeded[0] as PromiseFulfilledResult<any>).value;
    settlementService.rejectWithdrawal(createdConcWdr.withdrawalId, 'Releasing concurrency test reservation', financierCtx);
  });

  it('Scenario 8 & 9: Authorization boundaries, Maker-Checker separation, Approval Limits, and Rate Limiting', async () => {
    const list = settlementService.listWithdrawals({ partyId: 'pty_p3_supplier', status: 'REQUESTED_RESERVED' }, supplierCtx);
    assert.ok(list.length >= 1);
    const targetWdr = list[0];

    // Scenario 8a: Another supplier cannot view or request withdrawals on Supplier A's wallet
    assert.throws(() => {
      settlementService.getPayeeEarningsSummary('pty_p3_supplier', otherSupplierCtx);
    }, /Access Denied/);

    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: 10_000,
        idempotencyKey: 'idem_p3_cross_supplier'
      }, otherSupplierCtx);
    }, /Access Denied/);

    // Scenario 8b: Buyer cannot approve a withdrawal
    const buyerApproveRes = await apiRequest(
      'POST',
      `/api/v1/wallet/withdrawals/${targetWdr.withdrawalId}/approve`,
      { notes: 'Buyer trying to approve' },
      { Authorization: 'Bearer tok_p3_buyer' }
    );
    assert.equal(buyerApproveRes.status, 403);

    // Scenario 9a: Maker-Checker — Requester cannot approve their own withdrawal even if given financier permissions
    assert.throws(() => {
      settlementService.approveWithdrawal(targetWdr.withdrawalId, 'Self-approval attempt', {
        ...financierCtx,
        user: supplierCtx.user
      });
    }, /Maker-Checker Separation Violation/);

    // Scenario 9b: Role Approval Limit — Lower financier approval limit to 100,000 NGN and verify FINANCIER is blocked on 200,000 NGN while MADOX_ADMIN succeeds
    settlementService.setFinancierApprovalLimit(100_000);
    const finLimitRes = await apiRequest(
      'POST',
      `/api/v1/wallet/withdrawals/${targetWdr.withdrawalId}/approve`,
      { notes: 'Financier above limit' },
      { Authorization: 'Bearer tok_p3_financier' }
    );
    assert.equal(finLimitRes.status, 403);
    assert.match(finLimitRes.data.error, /Approval Limit Exceeded/);

    // Restore default limit (10,000,000 NGN)
    settlementService.setFinancierApprovalLimit(10_000_000);

    // Scenario 8c: Rate limit enforcement against rapid excessive withdrawal requests
    settlementService.setWithdrawalRateLimit(2, 60_000); // max 2 requests per minute for test
    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: 5_000,
        idempotencyKey: 'idem_p3_ratelimit_exceeded'
      }, supplierCtx);
    }, /Rate limit exceeded/);
    // Restore generous rate limit for remaining test scenarios
    settlementService.setWithdrawalRateLimit(25, 60_000);
  });

  it('Scenario 10, 11 & 12: Approved payout confirmation (PAID), Rejected release once, and Definitive Provider Failure release once', async () => {
    const list = settlementService.listWithdrawals({ partyId: 'pty_p3_supplier', status: 'REQUESTED_RESERVED' }, supplierCtx);
    const wdrToPay = list[0];

    // Scenario 10: Approve and execute payout -> marked PAID only after provider confirmation
    const approved = settlementService.approveWithdrawal(wdrToPay.withdrawalId, 'Approved by Financier', financierCtx);
    assert.equal(approved.status, 'APPROVED');

    const paid = await settlementService.executeWithdrawalPayout(wdrToPay.withdrawalId, 'SUDO_AFRICA', financierCtx);
    assert.equal(paid.status, 'PAID');
    assert.ok(paid.payoutTransactionId);
    assert.ok(paid.payoutConfirmedAt);
    assert.equal(paid.financialLedgerEntryIds.length, 3); // Debit Payable, Credit Disbursement, Credit Fee Revenue

    // Scenario 11: Rejected withdrawal releases reserved funds back to availableBalance ONCE
    const beforeRej = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx).availableWalletBalance;
    const wdrToReject = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 50_000,
      idempotencyKey: 'idem_p3_reject_test'
    }, supplierCtx);
    assert.equal(
      settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx).availableWalletBalance,
      beforeRej - 50_000
    );

    const rejected = settlementService.rejectWithdrawal(wdrToReject.withdrawalId, 'Invalid beneficiary bank code', financierCtx);
    assert.equal(rejected.status, 'REJECTED_RELEASED');
    assert.equal(
      settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx).availableWalletBalance,
      beforeRej
    );
    assert.throws(() => {
      settlementService.rejectWithdrawal(wdrToReject.withdrawalId, 'Duplicate reject attempt', financierCtx);
    }, /already been released/);

    // Scenario 12: Definitive provider payout failure (FAILED) releases reserved funds back to availableBalance ONCE
    const wdrToFail = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 60_000,
      idempotencyKey: 'idem_p3_fail_test'
    }, supplierCtx);
    settlementService.approveWithdrawal(wdrToFail.withdrawalId, 'Approved for payout', financierCtx);

    sudoAdapter.setSimulatedTransferOutcome(`TRF-${wdrToFail.withdrawalReference}`, 'FAILED');
    await assert.rejects(async () => {
      await settlementService.executeWithdrawalPayout(wdrToFail.withdrawalId, 'SUDO_AFRICA', financierCtx);
    }, /Provider definitively rejected payout transfer/);
    sudoAdapter.setSimulatedTransferOutcome(`TRF-${wdrToFail.withdrawalReference}`, null);

    const failedRecord = settlementService.getWithdrawal(wdrToFail.withdrawalId, financierCtx);
    assert.equal(failedRecord.status, 'FAILED_RELEASED');
    assert.ok(failedRecord.walletReleaseEntryId);
    assert.equal(
      settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx).availableWalletBalance,
      beforeRej,
      'Definitive provider failure must restore reserved funds to availableBalance'
    );
  });

  it('Scenario 13: Uncertain or timed-out provider payout remains in PENDING_RECONCILIATION (NEVER releases funds on timeout) until reconciled', async () => {
    const beforeTimeout = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    const initialAvail = beforeTimeout.availableWalletBalance;

    const wdrTimeout = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 80_000,
      idempotencyKey: 'idem_p3_timeout_01'
    }, supplierCtx);
    settlementService.approveWithdrawal(wdrTimeout.withdrawalId, 'Approved for NIP transfer', financierCtx);

    // Simulate network timeout on Sudo Africa transfer
    const expectedRef = `TRF-${wdrTimeout.withdrawalReference}`;
    sudoAdapter.setSimulatedTransferOutcome(expectedRef, 'TIMEOUT');

    const execRes = await apiRequest(
      'POST',
      `/api/v1/wallet/withdrawals/${wdrTimeout.withdrawalId}/execute`,
      { provider: 'SUDO_AFRICA' },
      { Authorization: 'Bearer tok_p3_financier' }
    );
    sudoAdapter.setSimulatedTransferOutcome(expectedRef, null);

    assert.equal(execRes.status, 200);
    assert.equal(execRes.data.status, 'PENDING_RECONCILIATION');
    assert.ok(execRes.data.reconciliationDiscrepancyId, 'Must log a FinancialDiscrepancy for timed-out payout');

    // CRITICAL VERIFICATION: Reserved funds must still be reserved (80,000) and NOT released back to availableBalance!
    const midSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(midSummary.availableWalletBalance, initialAvail - 80_000, 'Timeout must NEVER automatically release reserved funds');
    assert.equal(midSummary.reservedWithdrawalBalance, 80_000, 'Funds must remain reserved during PENDING_RECONCILIATION');
    assert.equal(midSummary.pendingReconciliationWithdrawalsTotal, 80_000);

    // Now simulate Sudo Africa confirming the transfer completed on the bank rail, and run reconciliation via REST API
    sudoAdapter.setSimulatedTransferStatus(expectedRef, 'COMPLETED', wdrTimeout.netPayoutAmount);

    const recRes = await apiRequest(
      'POST',
      `/api/v1/wallet/withdrawals/${wdrTimeout.withdrawalId}/reconcile`,
      { notes: 'Verified NIP settlement on Sudo Africa console' },
      { Authorization: 'Bearer tok_p3_financier' }
    );
    assert.equal(recRes.status, 200);
    assert.equal(recRes.data.status, 'PAID');

    const afterRecSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(afterRecSummary.availableWalletBalance, initialAvail - 80_000);
    assert.equal(afterRecSummary.reservedWithdrawalBalance, 0, 'Reserved balance cleared once reconciled as PAID');
    assert.equal(afterRecSummary.pendingReconciliationWithdrawalsTotal, 0);

    // Verify discrepancy was automatically marked RESOLVED
    const disc = repo.getFinancialDiscrepancy(execRes.data.reconciliationDiscrepancyId);
    assert.equal(disc?.status, 'RESOLVED');
  });

  it('Scenario 14: Asynchronous provider webhook callback & duplicate webhook idempotency', async () => {
    const beforeWh = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    const initialAvail = beforeWh.availableWalletBalance;

    const wdrPending = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 70_000,
      idempotencyKey: 'idem_p3_webhook_01'
    }, supplierCtx);
    settlementService.approveWithdrawal(wdrPending.withdrawalId, 'Approved for async payout', financierCtx);

    const expectedRef = `TRF-${wdrPending.withdrawalReference}`;
    sudoAdapter.setSimulatedTransferOutcome(expectedRef, 'PENDING');
    const pendingExec = await settlementService.executeWithdrawalPayout(wdrPending.withdrawalId, 'SUDO_AFRICA', financierCtx);
    sudoAdapter.setSimulatedTransferOutcome(expectedRef, null);
    assert.equal(pendingExec.status, 'PENDING_RECONCILIATION');

    // 1. Forged webhook signature must be rejected with 401
    const rawWebhookBody = JSON.stringify({
      id: 'evt_sudo_trf_001',
      event: 'transfer.success',
      data: {
        _id: 'tf_sudo_async_001',
        paymentReference: expectedRef,
        amount: wdrPending.netPayoutAmount,
        status: 'COMPLETED'
      }
    });

    const badSigRes = await apiRequest(
      'POST',
      '/api/v1/wallet/withdrawals/webhook',
      rawWebhookBody,
      { 'x-sudo-signature': 'invalid_forged_signature' }
    );
    assert.equal(badSigRes.status, 401);

    // 2. Valid signed webhook transitions withdrawal from PENDING_RECONCILIATION -> PAID
    const validSig = sudoAdapter.generateWebhookSignature(rawWebhookBody);
    const goodWhRes = await apiRequest(
      'POST',
      '/api/v1/wallet/withdrawals/webhook',
      rawWebhookBody,
      { 'x-sudo-signature': validSig }
    );
    assert.equal(goodWhRes.status, 200);
    assert.equal(goodWhRes.data.processed, true);
    assert.equal(goodWhRes.data.duplicate, false);
    assert.equal(goodWhRes.data.status, 'PAID');

    const ledgerCountAfterFirstWebhook = repo
      .listFinancialLedgerEntries()
      .filter(e => e.transactionId === wdrPending.withdrawalId).length;
    assert.equal(ledgerCountAfterFirstWebhook, 3);

    // 3. Duplicate webhook delivery with same or different event ID for already-PAID withdrawal is a safe no-op
    const dupWhRes = await apiRequest(
      'POST',
      '/api/v1/wallet/withdrawals/webhook',
      rawWebhookBody,
      { 'x-sudo-signature': validSig }
    );
    assert.equal(dupWhRes.status, 200);
    assert.equal(dupWhRes.data.duplicate, true);
    assert.equal(dupWhRes.data.status, 'PAID');

    const ledgerCountAfterDuplicateWebhook = repo
      .listFinancialLedgerEntries()
      .filter(e => e.transactionId === wdrPending.withdrawalId).length;
    assert.equal(ledgerCountAfterDuplicateWebhook, 3, 'Duplicate webhook must NEVER post duplicate ledger entries');

    const finalSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(finalSummary.availableWalletBalance, initialAvail - 70_000);
    assert.equal(finalSummary.reservedWithdrawalBalance, 0);
  });

  it('Scenario 15 & 16: Dual-entry ledger balancing, masked account numbers in notifications/UI, and HTML views verification', async () => {
    // Scenario 15: Verify Trial Balance and Reconciliation Job confirm DEBITS === CREDITS
    const trialBalance = financeService.getTrialBalanceReport({ currency: 'NGN' }, financierCtx);
    assert.equal(trialBalance.isBalanced, true, `Trial balance must be balanced (variance: ${trialBalance.variance})`);
    assert.equal(trialBalance.totalDebits, trialBalance.totalCredits);

    const reconReport = settlementService.runReconciliationJob(financierCtx);
    assert.equal(reconReport.summary.ledgerBalanced, true);

    // Scenario 16a: Verify notifications were created for Supplier A and account numbers are masked
    const notifications = repo.getNotificationsForParty('pty_p3_supplier');
    assert.ok(notifications.length >= 4, 'Notifications must be recorded for request, rejection, failure, and disbursement');
    for (const notif of notifications) {
      const text = String((notif as any).messageBody || (notif as any).message || '');
      assert.ok(
        !text.includes('0123456789'),
        `Notification must never expose raw bank account number '0123456789': ${text}`
      );
    }

    // Scenario 16b: Verify Supplier /wallet HTML view shows itemized breakdown & masked account numbers
    const walletHtml = await apiRequest('GET', '/wallet', undefined, {
      Cookie: 'matip_session=tok_p3_supplier'
    });
    assert.equal(walletHtml.status, 200);
    assert.match(walletHtml.data, /Itemized Earnings & Payable Calculation Breakdown/);
    assert.match(walletHtml.data, /Authorized Payout Destinations \(Masked\)/);
    assert.match(walletHtml.data, /Orders Not Yet Eligible for Withdrawal/);
    assert.match(walletHtml.data, /\*\*\*\*\*\*6789/);

    // Scenario 16c: Verify Finance /settlements HTML view renders Controlled Withdrawal Approval & Payout Queue + Exception Queue
    const settlementsHtml = await apiRequest('GET', '/settlements', undefined, {
      Cookie: 'matip_session=tok_p3_financier'
    });
    assert.equal(settlementsHtml.status, 200);
    assert.match(settlementsHtml.data, /Controlled Withdrawal Approval & Payout Queue/);
    assert.match(settlementsHtml.data, /Failed, Uncertain & Reversed Payout Queue/);
    assert.match(settlementsHtml.data, /\*\*\*\*\*\*6789/);
  });

  it('Scenario 3 (Extended) & 2B: Payout destination management, pre-submission preview, invalid currency/destination rejection, and required rejection reason', async () => {
    // 1. Save a verified payout destination via REST API
    const saveDestRes = await apiRequest(
      'POST',
      '/api/v1/wallet/payout-destinations',
      {
        partyId: 'pty_p3_supplier',
        bankCode: '033',
        bankName: 'United Bank for Africa (UBA)',
        accountNumber: '2098765432',
        accountName: 'Kaduna Highland Maize Suppliers Ltd',
        currency: 'NGN',
        isDefault: true
      },
      { Authorization: 'Bearer tok_p3_supplier' }
    );
    assert.equal(saveDestRes.status, 201);
    assert.equal(saveDestRes.data.destination.maskedAccountNumber, '******5432');

    const listDestRes = await apiRequest(
      'GET',
      '/api/v1/wallet/payout-destinations?partyId=pty_p3_supplier',
      undefined,
      { Authorization: 'Bearer tok_p3_supplier' }
    );
    assert.equal(listDestRes.status, 200);
    assert.ok(listDestRes.data.destinations.length >= 1);

    // 2. Pre-submission withdrawal preview returns fee, net payout, masked account, and confirmation summary
    const previewRes = await apiRequest(
      'POST',
      '/api/v1/wallet/withdrawals/preview',
      {
        partyId: 'pty_p3_supplier',
        amount: 25_000,
        currency: 'NGN'
      },
      { Authorization: 'Bearer tok_p3_supplier' }
    );
    assert.equal(previewRes.status, 200);
    assert.equal(previewRes.data.requestedAmount, 25_000);
    assert.equal(previewRes.data.feeAmount, 100);
    assert.equal(previewRes.data.netPayoutAmount, 24_900);
    assert.equal(previewRes.data.destinationAccount.maskedAccountNumber, '******5432');
    assert.match(previewRes.data.confirmationSummary, /Reserve NGN 25,000 \(Fee: NGN 100, Net Payout: NGN 24,900\)/);

    // 3. Invalid currency rejected
    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: 10_000,
        currency: 'INVALID_CUR',
        idempotencyKey: 'idem_p3_bad_currency'
      }, supplierCtx);
    }, /Invalid or unsupported withdrawal currency/);

    // Mismatched currency (USD on NGN wallet) rejected
    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: 10_000,
        currency: 'USD',
        idempotencyKey: 'idem_p3_mismatch_currency'
      }, supplierCtx);
    }, /does not match wallet currency/);

    // 4. Invalid payout destination rejected (short account number / missing bank code)
    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_p3_supplier',
        amount: 10_000,
        destinationAccount: {
          accountType: 'BANK',
          bankOrNetworkCode: '058',
          accountNumber: '123',
          accountName: 'Short Account',
          currency: 'NGN',
          isPrimary: true
        },
        idempotencyKey: 'idem_p3_bad_dest_acct'
      }, supplierCtx);
    }, /valid account number/);

    // 5. Required rejection reason enforced on rejectWithdrawal and POST /api/v1/wallet/withdrawals/:id/reject
    const wdrReasonTest = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 15_000,
      idempotencyKey: 'idem_p3_reason_req_01'
    }, supplierCtx);

    const emptyReasonRes = await apiRequest(
      'POST',
      `/api/v1/wallet/withdrawals/${wdrReasonTest.withdrawalId}/reject`,
      { reason: '   ' },
      { Authorization: 'Bearer tok_p3_financier' }
    );
    assert.equal(emptyReasonRes.status, 400);
    assert.match(emptyReasonRes.data.error, /Rejection reason is required/);

    const validReasonRes = await apiRequest(
      'POST',
      `/api/v1/wallet/withdrawals/${wdrReasonTest.withdrawalId}/reject`,
      { reason: 'Rejected for destination verification test' },
      { Authorization: 'Bearer tok_p3_financier' }
    );
    assert.equal(validReasonRes.status, 200);
    assert.equal(validReasonRes.data.status, 'REJECTED_RELEASED');
    assert.equal(validReasonRes.data.rejectionReason, 'Rejected for destination verification test');
  });

  it('Scenario 8 (Extended): Cross-organization boundary enforcement prevents cross-org access even when organizationId differs', () => {
    const crossOrgSupplierCtx: AuthContext = {
      user: {
        ...supplierCtx.user,
        userId: 'usr_p3_cross_org',
        partyId: 'pty_p3_supplier_b',
        organizationId: 'org_external_other'
      } as any,
      roles: ['SUPPLIER'],
      permissions: ['settlements.read', 'wallet.read']
    };

    assert.throws(() => {
      settlementService.getPayeeEarningsSummary('pty_p3_supplier', crossOrgSupplierCtx);
    }, /Access Denied/);

    assert.throws(() => {
      settlementService.listPayoutDestinations('pty_p3_supplier', crossOrgSupplierCtx);
    }, /Access Denied/);
  });

  it('Scenario 16 & 17 (Completion Spec): Provider payout succeeds while internal update fails, then recovers cleanly via safe retry & reconciliation without double posting', async () => {
    const beforeAvail = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx).availableWalletBalance;

    const wdrRecovery = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 45_000,
      idempotencyKey: 'idem_p3_internal_fail_recovery_01'
    }, supplierCtx);
    settlementService.approveWithdrawal(wdrRecovery.withdrawalId, 'Approved for internal-failure recovery test', financierCtx);

    // Inject simulated internal database/ledger failure AFTER Sudo Africa provider succeeds
    settlementService.setSimulatedInternalFailureAfterProviderSuccess(wdrRecovery.withdrawalId, true);

    const afterFailExec = await settlementService.executeWithdrawalPayout(
      wdrRecovery.withdrawalId,
      'SUDO_AFRICA',
      financierCtx
    );

    // Must NOT release reserved funds! Must transition to PENDING_RECONCILIATION with provider reference saved and CRITICAL discrepancy logged
    assert.equal(afterFailExec.status, 'PENDING_RECONCILIATION');
    assert.ok(afterFailExec.payoutTransactionId, 'Provider transaction ID must be preserved for reconciliation');
    assert.ok(afterFailExec.reconciliationDiscrepancyId, 'CRITICAL discrepancy must be logged');
    assert.match(String(afterFailExec.failureReason), /EXTERNAL_PAYOUT_SUCCEEDED_INTERNAL_UPDATE_FAILED/);

    const midSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(midSummary.availableWalletBalance, beforeAvail - 45_000, 'Reserved funds must remain locked after internal failure');
    assert.equal(midSummary.reservedWithdrawalBalance, 45_000);

    const ledgerEntriesDuringFailure = repo
      .listFinancialLedgerEntries()
      .filter(e => e.transactionId === wdrRecovery.withdrawalId);
    assert.equal(ledgerEntriesDuringFailure.length, 0, 'No partial financial ledger postings should remain before reconciliation');

    // Scenario 17: Safe retry via executeWithdrawalPayout on PENDING_RECONCILIATION automatically delegates to reconciliation and recovers cleanly
    const expectedRef = afterFailExec.payoutReference!;
    sudoAdapter.setSimulatedTransferStatus(expectedRef, 'COMPLETED', wdrRecovery.netPayoutAmount);

    const recovered = await settlementService.executeWithdrawalPayout(
      wdrRecovery.withdrawalId,
      'SUDO_AFRICA',
      financierCtx
    );
    assert.equal(recovered.status, 'PAID');
    assert.equal(recovered.financialLedgerEntryIds.length, 3, 'Must post balanced dual-entry ledger entries exactly once on recovery');

    // Calling reconcilePendingWithdrawalPayout again after recovery is an idempotent no-op (no double posting)
    const idempRec = await settlementService.reconcilePendingWithdrawalPayout(
      wdrRecovery.withdrawalId,
      { outcome: 'PAID' },
      financierCtx
    );
    assert.equal(idempRec.status, 'PAID');
    const ledgerEntriesAfterRecovery = repo
      .listFinancialLedgerEntries()
      .filter(e => e.transactionId === wdrRecovery.withdrawalId);
    assert.equal(ledgerEntriesAfterRecovery.length, 3, 'Must never double-post ledger entries after recovery');

    const afterRecSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(afterRecSummary.availableWalletBalance, beforeAvail - 45_000);
    assert.equal(afterRecSummary.reservedWithdrawalBalance, 0);
  });

  it('Scenario 2G, 15, 19 & 20: Post-PAID payout reversal (API & Webhook), compensating balanced ledger entries, notifications, and complete audit history', async () => {
    const beforeRevSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    const startAvail = beforeRevSummary.availableWalletBalance;

    // 1. Create, approve, and execute a withdrawal to PAID
    const wdrToReverse = settlementService.requestWithdrawal({
      partyId: 'pty_p3_supplier',
      amount: 35_000,
      idempotencyKey: 'idem_p3_reversal_01'
    }, supplierCtx);
    settlementService.approveWithdrawal(wdrToReverse.withdrawalId, 'Approved for reversal test', financierCtx);
    const paidWdr = await settlementService.executeWithdrawalPayout(wdrToReverse.withdrawalId, 'SUDO_AFRICA', financierCtx);
    assert.equal(paidWdr.status, 'PAID');

    const midAvail = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx).availableWalletBalance;
    assert.equal(midAvail, startAvail - 35_000);

    // 2. Trigger post-PAID payout reversal via signed Sudo Africa transfer.reversed webhook
    const reversalWebhookBody = JSON.stringify({
      id: 'evt_sudo_trf_rev_001',
      event: 'transfer.reversed',
      data: {
        _id: paidWdr.payoutTransactionId,
        paymentReference: paidWdr.payoutReference,
        amount: paidWdr.netPayoutAmount,
        status: 'REVERSED',
        failureReason: 'Beneficiary bank returned NIBSS transfer (dormant account)'
      }
    });
    const revSig = sudoAdapter.generateWebhookSignature(reversalWebhookBody);
    const revWhRes = await apiRequest(
      'POST',
      '/api/v1/wallet/withdrawals/webhook',
      reversalWebhookBody,
      { 'x-sudo-signature': revSig }
    );
    assert.equal(revWhRes.status, 200);
    assert.equal(revWhRes.data.status, 'REVERSED');

    // Duplicate reversal webhook is a safe no-op
    const dupRevWhRes = await apiRequest(
      'POST',
      '/api/v1/wallet/withdrawals/webhook',
      reversalWebhookBody,
      { 'x-sudo-signature': revSig }
    );
    assert.equal(dupRevWhRes.status, 200);
    assert.equal(dupRevWhRes.data.duplicate, true);
    assert.equal(dupRevWhRes.data.status, 'REVERSED');

    // Verify availableBalance was restored exactly once and original + compensating ledger entries are preserved
    const afterRevSummary = settlementService.getPayeeEarningsSummary('pty_p3_supplier', supplierCtx);
    assert.equal(afterRevSummary.availableWalletBalance, startAvail, 'Reversal must restore available wallet balance once');
    assert.equal(afterRevSummary.reversedWithdrawalsTotal, 35_000);

    const revRecord = settlementService.getWithdrawal(wdrToReverse.withdrawalId, financierCtx);
    assert.equal(revRecord.status, 'REVERSED');
    assert.equal(revRecord.financialLedgerEntryIds.length, 3, 'Original 3 PAID ledger entries must be preserved');
    assert.equal(revRecord.reversalLedgerEntryIds?.length, 3, 'Compensating 3 REVERSED ledger entries must be posted');
    assert.ok(revRecord.walletReversalEntryId);

    // Verify Trial Balance remains strictly balanced (DEBITS === CREDITS) after reversal
    const tbAfterReversal = financeService.getTrialBalanceReport({ currency: 'NGN' }, financierCtx);
    assert.equal(tbAfterReversal.isBalanced, true);
    assert.equal(tbAfterReversal.totalDebits, tbAfterReversal.totalCredits);

    // Scenario 20: Verify complete audit trail via GET /api/v1/wallet/withdrawals/:id/audit
    const auditRes = await apiRequest(
      'GET',
      `/api/v1/wallet/withdrawals/${wdrToReverse.withdrawalId}/audit`,
      undefined,
      { Authorization: 'Bearer tok_p3_financier' }
    );
    assert.equal(auditRes.status, 200);
    assert.equal(auditRes.data.transitions.length, 5); // REQUESTED_RESERVED -> APPROVED -> PAYOUT_INITIATED -> PAID -> REVERSED
    assert.deepEqual(
      auditRes.data.transitions.map((t: any) => t.toStatus),
      ['REQUESTED_RESERVED', 'APPROVED', 'PAYOUT_INITIATED', 'PAID', 'REVERSED']
    );
    assert.ok(
      auditRes.data.cryptographicAuditEvents.length >= 5,
      'Cryptographic auditJournal must record every state transition'
    );
  });
});

