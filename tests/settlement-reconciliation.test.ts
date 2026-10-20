/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 29 — Fees, Commissions, Settlement & Reconciliation Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { SettlementReconciliationService } from '../src/services/settlement-reconciliation-service.ts';
import { PaymentProviderRegistry, MadoxSandboxPaymentAdapter } from '../src/services/payment-provider-adapter.ts';
import { SudoAfricaPaymentAdapter } from '../src/services/sudo-africa-adapter.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { Order, PaymentTransaction } from '../src/types/entities.ts';
import type {
  FeeRule,
  CommissionRule,
  SettlementObligation,
  FinancialLedgerEntry
} from '../src/types/settlement-finance.ts';

describe('MATIP Module 29 — Fees, Commissions, Settlement & Reconciliation System', { concurrency: 1 }, () => {
  let repo: MatipRepository;
  let authzService: AuthorizationService;
  let providerRegistry: PaymentProviderRegistry;
  let sudoAdapter: SudoAfricaPaymentAdapter;
  let settlementService: SettlementReconciliationService;

  let adminContext: AuthContext;
  let financierContext: AuthContext;
  let vendorContextA: AuthContext;
  let vendorContextB: AuthContext;
  let buyerContext: AuthContext;

  let server: http.Server;
  let serverPort: number;
  let baseUrl: string;

  let testOrderA: Order;
  let testOrderB: Order;
  let createdSettlementId: string;

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    providerRegistry = PaymentProviderRegistry.getInstance();
    
    // Register sandbox Sudo adapter for testing
    sudoAdapter = new SudoAfricaPaymentAdapter({
      apiKey: 'test_sudo_sec_key_123',
      baseUrl: 'https://api.sandbox.sudo.africa',
      isLive: false,
      webhookSecret: 'test_secret',
      defaultVaultAccountId: 'acc_vault_test_01'
    });
    providerRegistry.registerAdapter(sudoAdapter);

    settlementService = new SettlementReconciliationService(repo, providerRegistry);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Seed Parties
    repo.saveParty({
      partyId: 'pty_admin',
      partyType: 'ORGANIZATION',
      legalName: 'Madox Platform Administration',
      phoneNumber: '+2348000000000',
      emailAddress: 'admin@madox.com',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_financier',
      partyType: 'ORGANIZATION',
      legalName: 'Madox Central Treasury & Finance',
      phoneNumber: '+2348000000001',
      emailAddress: 'finance@madox.com',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_vendor_danau',
      partyType: 'ORGANIZATION',
      legalName: 'Danau Grains Agro Enterprise',
      phoneNumber: '+2348031112233',
      emailAddress: 'sales@danaugrains.com',
      settlementAccount: {
        accountNumber: '0123456789',
        bankCode: '044',
        bankName: 'Access Bank',
        accountName: 'Danau Grains Agro Ent'
      },
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_vendor_kano',
      partyType: 'ORGANIZATION',
      legalName: 'Kano Harvest Cooperatives',
      phoneNumber: '+2348039998877',
      emailAddress: 'info@kanoharvest.ng',
      settlementAccount: {
        accountNumber: '9876543210',
        bankCode: '058',
        bankName: 'Guaranty Trust Bank',
        accountName: 'Kano Harvest Coop'
      },
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_buyer_nestle',
      partyType: 'ORGANIZATION',
      legalName: 'Nestle Nigeria Plc',
      phoneNumber: '+2348029991122',
      emailAddress: 'procurement@nestle.ng',
      status: 'ACTIVE'
    });

    // 2. Seed Users & Contexts
    adminContext = {
      user: { userId: 'usr_admin', email: 'admin@madox.com', firstName: 'Super', lastName: 'Admin', partyId: 'pty_admin', status: 'ACTIVE' },
      roles: ['MADOX_ADMIN'],
      permissions: ['platform.manage', 'settlements.manage', 'settlements.approve']
    };

    financierContext = {
      user: { userId: 'usr_financier', email: 'financier@madox.com', firstName: 'Chief', lastName: 'Financier', partyId: 'pty_financier', status: 'ACTIVE' },
      roles: ['FINANCIER'],
      permissions: ['settlements.read', 'settlements.create', 'settlements.approve', 'settlements.execute']
    };

    vendorContextA = {
      user: { userId: 'usr_vendor_a', email: 'danau@agro.com', firstName: 'Danau', lastName: 'Manager', partyId: 'pty_vendor_danau', status: 'ACTIVE' },
      roles: ['SUPPLIER'],
      permissions: ['settlements.read', 'orders.read']
    };

    vendorContextB = {
      user: { userId: 'usr_vendor_b', email: 'kano@coop.com', firstName: 'Kano', lastName: 'Lead', partyId: 'pty_vendor_kano', status: 'ACTIVE' },
      roles: ['SUPPLIER'],
      permissions: ['settlements.read', 'orders.read']
    };

    buyerContext = {
      user: { userId: 'usr_buyer', email: 'buyer@nestle.com', firstName: 'Nestle', lastName: 'Buyer', partyId: 'pty_buyer_nestle', status: 'ACTIVE' },
      roles: ['BUYER'],
      permissions: ['orders.create', 'settlements.read']
    };

    repo.saveUser(adminContext.user as any);
    repo.saveUser(financierContext.user as any);
    repo.saveUser(vendorContextA.user as any);
    repo.saveUser(vendorContextB.user as any);
    repo.saveUser(buyerContext.user as any);

    repo.saveSession({ token: 'tok_admin', userId: adminContext.user.userId, partyId: adminContext.user.partyId, roles: adminContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_financier', userId: financierContext.user.userId, partyId: financierContext.user.partyId, roles: financierContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_vendor_a', userId: vendorContextA.user.userId, partyId: vendorContextA.user.partyId, roles: vendorContextA.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_vendor_b', userId: vendorContextB.user.userId, partyId: vendorContextB.user.partyId, roles: vendorContextB.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_buyer', userId: buyerContext.user.userId, partyId: buyerContext.user.partyId, roles: buyerContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    // 3. Seed Orders
    testOrderA = {
      orderId: 'ord_stl_test_001',
      orderNumber: 'ORD-2026-STL001',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_buyer_nestle',
      sellerPartyId: 'pty_vendor_danau',
      vendorPartyId: 'pty_vendor_danau',
      currency: 'NGN',
      subtotal: 1000000,
      deliveryFee: 50000,
      platformFee: 25000,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue: 1075000,
      paymentStatus: 'PAID',
      fulfillmentStatus: 'DELIVERED',
      status: 'DELIVERED',
      settlementEligible: true,
      settlementStatus: 'PENDING_CALCULATION',
      createdAt: now,
      updatedAt: now
    };
    repo.saveOrder(testOrderA);

    // Save corresponding successful payment transaction with provider fee
    repo.savePaymentTransaction({
      transactionId: 'tx_pay_stl_001',
      orderId: testOrderA.orderId,
      amount: 1075000,
      currency: 'NGN',
      status: 'SUCCEEDED',
      provider: 'SUDO_AFRICA',
      providerFee: 1500,
      gatewayReference: 'sudo_ch_stl_001',
      createdAt: now,
      updatedAt: now
    } as any);

    testOrderB = {
      orderId: 'ord_stl_test_002',
      orderNumber: 'ORD-2026-STL002',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_buyer_nestle',
      sellerPartyId: 'pty_vendor_kano',
      vendorPartyId: 'pty_vendor_kano',
      currency: 'NGN',
      subtotal: 500000,
      totalOrderValue: 500000,
      paymentStatus: 'PENDING', // NOT PAID yet
      fulfillmentStatus: 'PROCESSING',
      status: 'PROCESSING',
      settlementEligible: false,
      settlementStatus: 'NOT_READY',
      createdAt: now,
      updatedAt: now
    };
    repo.saveOrder(testOrderB);

    // 4. Start HTTP Server
    server = createServer(repo, 'pty_financier');
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        serverPort = addr.port;
        baseUrl = `http://127.0.0.1:${serverPort}`;
        resolve();
      });
    });
  });

  async function makeRequest(
    method: string,
    path: string,
    body?: any,
    headers?: Record<string, string>
  ): Promise<{ status: number; data: any }> {
    return new Promise((resolve, reject) => {
      const parsedUrl = new URL(path, baseUrl);
      const req = http.request(
        parsedUrl,
        {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...headers
          }
        },
        (res) => {
          let rawData = '';
          res.on('data', (chunk) => {
            rawData += chunk;
          });
          res.on('end', () => {
            try {
              const data = JSON.parse(rawData);
              resolve({ status: res.statusCode || 500, data });
            } catch {
              resolve({ status: res.statusCode || 500, data: rawData });
            }
          });
        }
      );

      req.on('error', reject);
      if (body) {
        req.write(typeof body === 'string' ? body : JSON.stringify(body));
      }
      req.end();
    });
  }

  // ============================================================
  // UNIT TESTS: ACE DETERMINISTIC ARITHMETIC & FEE CALCULATIONS
  // ============================================================

  test('1. ACE: Deterministic 2dp rounding prevents IEEE 754 floating precision errors', () => {
    // 0.1 + 0.2 in standard JS is 0.30000000000000004
    const sum = 0.1 + 0.2;
    assert.strictEqual(AutomaticCalculationEngine.round2(sum), 0.3);
    assert.strictEqual(AutomaticCalculationEngine.round2(100.005), 100.01);
    assert.strictEqual(AutomaticCalculationEngine.round2(100.004), 100.00);
  });

  test('2. ACE: Fee calculation supports fixed-only fee rules', () => {
    const fixedRule: FeeRule = {
      ruleId: 'fr_test_fixed',
      ruleCode: 'FR-FIXED-500',
      name: 'Fixed Processing Fee',
      scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER',
      feeStructure: 'FIXED',
      percentageRate: 0,
      fixedAmount: 500,
      currency: 'NGN',
      effectiveFrom: '2026-01-01T00:00:00Z',
      version: 1,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const res = AutomaticCalculationEngine.evaluateFeeRules(100000, [fixedRule]);
    assert.strictEqual(res.calculatedFee, 500);
    assert.strictEqual(res.ruleId, 'fr_test_fixed');
    assert.strictEqual(res.lineage.ruleCode, 'FR-FIXED-500');
  });

  test('3. ACE: Fee calculation supports percentage-only fee rules with cap and floor', () => {
    const pctRule: FeeRule = {
      ruleId: 'fr_test_pct',
      ruleCode: 'FR-PCT-2.5',
      name: 'Standard 2.5% Fee with Cap',
      scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER',
      feeStructure: 'PERCENTAGE',
      percentageRate: 2.5,
      fixedAmount: 0,
      minFee: 200,
      maxFee: 5000,
      currency: 'NGN',
      effectiveFrom: '2026-01-01T00:00:00Z',
      version: 1,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // 2.5% of 1000 = 25 -> floored to minFee 200
    const resMin = AutomaticCalculationEngine.evaluateFeeRules(1000, [pctRule]);
    assert.strictEqual(resMin.calculatedFee, 200);

    // 2.5% of 100,000 = 2,500 -> within bounds
    const resMid = AutomaticCalculationEngine.evaluateFeeRules(100000, [pctRule]);
    assert.strictEqual(resMid.calculatedFee, 2500);

    // 2.5% of 1,000,000 = 25,000 -> capped at maxFee 5,000
    const resMax = AutomaticCalculationEngine.evaluateFeeRules(1000000, [pctRule]);
    assert.strictEqual(resMax.calculatedFee, 5000);
  });

  test('4. ACE: Fee calculation supports combined (percentage + fixed) fee rules', () => {
    const combinedRule: FeeRule = {
      ruleId: 'fr_test_comb',
      ruleCode: 'FR-COMB-1.5-PLUS-100',
      name: '1.5% + NGN 100 Combined Fee',
      scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER',
      feeStructure: 'COMBINED',
      percentageRate: 1.5,
      fixedAmount: 100,
      currency: 'NGN',
      effectiveFrom: '2026-01-01T00:00:00Z',
      version: 1,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // 1.5% of 50,000 = 750 + 100 fixed = 850
    const res = AutomaticCalculationEngine.evaluateFeeRules(50000, [combinedRule]);
    assert.strictEqual(res.calculatedFee, 850);
  });

  test('5. Multi-Tier Precedence: OPERATIONAL_CONTEXT > PROJECT > ORGANIZATION > PLATFORM_DEFAULT', () => {
    const platformRule: FeeRule = {
      ruleId: 'fr_p1', ruleCode: 'DEFAULT', name: 'Platform Default', scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER', feeStructure: 'FIXED', percentageRate: 0, fixedAmount: 1000,
      currency: 'NGN', effectiveFrom: '2026-01-01T00:00:00Z', version: 1, isActive: true, createdAt: '', updatedAt: ''
    };
    const orgRule: FeeRule = {
      ruleId: 'fr_p2', ruleCode: 'ORG_SPECIFIC', name: 'Org Rule', scope: 'ORGANIZATION', targetOrganizationId: 'org_danau',
      transactionType: 'MARKETPLACE_ORDER', feeStructure: 'FIXED', percentageRate: 0, fixedAmount: 750,
      currency: 'NGN', effectiveFrom: '2026-01-01T00:00:00Z', version: 1, isActive: true, createdAt: '', updatedAt: ''
    };
    const projRule: FeeRule = {
      ruleId: 'fr_p3', ruleCode: 'PROJ_SPECIFIC', name: 'Project Rule', scope: 'PROJECT', targetProjectId: 'prj_kano_01',
      transactionType: 'MARKETPLACE_ORDER', feeStructure: 'FIXED', percentageRate: 0, fixedAmount: 500,
      currency: 'NGN', effectiveFrom: '2026-01-01T00:00:00Z', version: 1, isActive: true, createdAt: '', updatedAt: ''
    };
    const opContextRule: FeeRule = {
      ruleId: 'fr_p4', ruleCode: 'OP_CONTEXT', name: 'Emergency Flood Relief', scope: 'OPERATIONAL_CONTEXT', targetOperationalContextId: 'ctx_relief_01',
      transactionType: 'MARKETPLACE_ORDER', feeStructure: 'FIXED', percentageRate: 0, fixedAmount: 100,
      currency: 'NGN', effectiveFrom: '2026-01-01T00:00:00Z', version: 1, isActive: true, createdAt: '', updatedAt: ''
    };

    // When only org is provided, org rule overrides platform default
    const resOrg = AutomaticCalculationEngine.evaluateFeeRules(50000, [platformRule, orgRule], { organizationId: 'org_danau' });
    assert.strictEqual(resOrg.calculatedFee, 750);
    assert.strictEqual(resOrg.ruleId, 'fr_p2');

    // When project is provided, project rule overrides org rule
    const resProj = AutomaticCalculationEngine.evaluateFeeRules(50000, [platformRule, orgRule, projRule], { organizationId: 'org_danau', projectId: 'prj_kano_01' });
    assert.strictEqual(resProj.calculatedFee, 500);
    assert.strictEqual(resProj.ruleId, 'fr_p3');

    // When operational context is provided, operational context rule overrides everything
    const resContext = AutomaticCalculationEngine.evaluateFeeRules(50000, [platformRule, orgRule, projRule, opContextRule], {
      organizationId: 'org_danau',
      projectId: 'prj_kano_01',
      operationalContextId: 'ctx_relief_01'
    });
    assert.strictEqual(resContext.calculatedFee, 100);
    assert.strictEqual(resContext.ruleId, 'fr_p4');
  });

  test('6. Fee Rules: Expiration and future effective dates are respected', () => {
    const expiredRule: FeeRule = {
      ruleId: 'fr_exp', ruleCode: 'EXP', name: 'Expired Promo', scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER', feeStructure: 'FIXED', percentageRate: 0, fixedAmount: 50,
      currency: 'NGN', effectiveFrom: '2025-01-01T00:00:00Z', effectiveTo: '2025-12-31T23:59:59Z',
      version: 1, isActive: true, createdAt: '', updatedAt: ''
    };
    const activeRule: FeeRule = {
      ruleId: 'fr_act', ruleCode: 'ACT', name: 'Active Default', scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER', feeStructure: 'FIXED', percentageRate: 0, fixedAmount: 500,
      currency: 'NGN', effectiveFrom: '2026-01-01T00:00:00Z',
      version: 1, isActive: true, createdAt: '', updatedAt: ''
    };

    const res = AutomaticCalculationEngine.evaluateFeeRules(10000, [expiredRule, activeRule], {
      date: '2026-06-15T10:00:00Z'
    });
    assert.strictEqual(res.ruleId, 'fr_act');
    assert.strictEqual(res.calculatedFee, 500);
  });

  test('7. Fee Exemption: isExempt bypasses fee computation with clear audit lineage', () => {
    const res = AutomaticCalculationEngine.evaluateFeeRules(100000, [], {
      isExempt: true,
      overrideReason: 'Smallholder subsidy grant'
    });
    assert.strictEqual(res.calculatedFee, 0);
    assert.strictEqual(res.isExempt, true);
    assert.strictEqual(res.overrideReason, 'Smallholder subsidy grant');
  });

  test('8. Fee Overrides: overrideRate and overrideFixed correctly override standard rules with audit note', () => {
    const defaultRule: FeeRule = {
      ruleId: 'fr_std', ruleCode: 'STD', name: 'Standard 5%', scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER', feeStructure: 'PERCENTAGE', percentageRate: 5.0, fixedAmount: 0,
      currency: 'NGN', effectiveFrom: '2026-01-01T00:00:00Z', version: 1, isActive: true, createdAt: '', updatedAt: ''
    };

    const res = AutomaticCalculationEngine.evaluateFeeRules(100000, [defaultRule], {
      overrideRate: 1.0,
      overrideReason: 'Partner VIP volume discount'
    });
    // 1% of 100,000 = 1,000 instead of 5% (5,000)
    assert.strictEqual(res.calculatedFee, 1000);
    assert.strictEqual(res.rateApplied, 1.0);
    assert.strictEqual(res.overrideReason, 'Partner VIP volume discount');
    assert.strictEqual(res.lineage.overrideApplied, true);
  });

  // ============================================================
  // COMMISSION ENGINE & SETTLEMENT BALANCE INVARIANTS
  // ============================================================

  test('9. Commission Engine: Evaluates percentage commission with cap', () => {
    const commRule: CommissionRule = {
      commissionRuleId: 'cr_agg_01',
      ruleCode: 'CR-AGG-2.0',
      name: 'Aggregator Sourcing Commission',
      recipientPartyId: 'pty_aggregator_zaria',
      recipientRole: 'AGGREGATOR',
      transactionType: 'MARKETPLACE_ORDER',
      percentageRate: 2.0,
      fixedAmount: 0,
      maxCommission: 15000,
      currency: 'NGN',
      effectiveFrom: '2026-01-01T00:00:00Z',
      version: 1,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    // 2% of 500,000 = 10,000
    const res1 = AutomaticCalculationEngine.evaluateCommission(500000, commRule, 'tx_01', 'ORDER');
    assert.strictEqual(res1.amount, 10000);
    assert.strictEqual(res1.recipientRole, 'AGGREGATOR');

    // 2% of 1,000,000 = 20,000 -> capped at 15,000
    const res2 = AutomaticCalculationEngine.evaluateCommission(1000000, commRule, 'tx_02', 'ORDER');
    assert.strictEqual(res2.amount, 15000);
  });

  test('10. ACE Settlement Math Balance Check: gross - fees - comms - providerFee - deductions === netPayable', () => {
    // Valid balance
    const validCheck = AutomaticCalculationEngine.reconcileSettlementMath(
      1000000, // gross
      25000,   // platform fee
      10000,   // commission
      1500,    // provider fee
      5000,    // deductions
      958500   // net payable (1,000,000 - 25,000 - 10,000 - 1,500 - 5,000)
    );
    assert.strictEqual(validCheck.isValid, true);
    assert.strictEqual(validCheck.delta, 0);

    // Invalid balance (unbalanced by 500 NGN)
    const invalidCheck = AutomaticCalculationEngine.reconcileSettlementMath(
      1000000,
      25000,
      10000,
      1500,
      5000,
      959000 // wrong net payable
    );
    assert.strictEqual(invalidCheck.isValid, false);
    assert.strictEqual(invalidCheck.delta, 500);
  });

  // ============================================================
  // SETTLEMENT WORKFLOW, APPROVAL & BALANCED LEDGER POSTING
  // ============================================================

  test('11. Service: calculateSettlement calculates net payable and enforces idempotency', () => {
    const settlement = settlementService.calculateSettlement({
      sourceType: 'MARKETPLACE_ORDER',
      sourceId: testOrderA.orderId,
      deductions: [{
        category: 'PACKAGING_SUBSIDY',
        amount: 2000,
        description: 'Quality bag packaging fee'
      }]
    }, financierContext);

    assert.ok(settlement.settlementId);
    assert.strictEqual(settlement.status, 'CALCULATED');
    assert.strictEqual(settlement.sourceId, testOrderA.orderId);
    assert.strictEqual(settlement.beneficiaryPartyId, 'pty_vendor_danau');
    assert.strictEqual(settlement.grossAmount, 1000000);
    assert.ok(settlement.platformFee > 0);
    assert.strictEqual(settlement.providerFee, 1500); // from seeded payment transaction
    assert.strictEqual(settlement.deductionsTotal, 2000);
    
    // Check net payable math
    const expectedNet = AutomaticCalculationEngine.round2(
      settlement.grossAmount - settlement.platformFee - settlement.commissionAmount - settlement.providerFee - settlement.deductionsTotal
    );
    assert.strictEqual(settlement.netPayableAmount, expectedNet);

    createdSettlementId = settlement.settlementId;

    // Idempotency: calling again returns exact same record without duplicate creation
    const dup = settlementService.calculateSettlement({
      sourceType: 'MARKETPLACE_ORDER',
      sourceId: testOrderA.orderId
    }, financierContext);
    assert.strictEqual(dup.settlementId, createdSettlementId);
  });

  test('12. Service: calculateSettlement rejects unpaid orders', () => {
    assert.throws(() => {
      settlementService.calculateSettlement({
        sourceType: 'MARKETPLACE_ORDER',
        sourceId: testOrderB.orderId // PENDING payment
      }, financierContext);
    }, /Cannot calculate settlement: Order .* is not paid/);
  });

  test('13. Service: approveSettlement enforces FINANCIER/ADMIN RBAC', () => {
    // Non-financier (buyer) is denied
    assert.throws(() => {
      settlementService.approveSettlement(createdSettlementId, 'Unauthorized approval', buyerContext);
    }, /Access Denied/);
  });

  test('14. Service: approveSettlement posts balanced dual-entry ledger records (Debits === Credits)', () => {
    const approved = settlementService.approveSettlement(createdSettlementId, 'Approved by Chief Financier', financierContext);
    assert.strictEqual(approved.status, 'APPROVED');
    assert.strictEqual(approved.approvedByUserId, financierContext.user.userId);
    assert.ok(approved.ledgerEntryIds.length >= 2);

    // Verify dual-entry ledger balance
    const ledgerEntries = repo.listFinancialLedgerEntries({ settlementId: createdSettlementId });
    assert.ok(ledgerEntries.length >= 2);

    const totalDebits = AutomaticCalculationEngine.round2(
      ledgerEntries.filter(e => e.entryType === 'DEBIT').reduce((sum, e) => sum + e.amount, 0)
    );
    const totalCredits = AutomaticCalculationEngine.round2(
      ledgerEntries.filter(e => e.entryType === 'CREDIT').reduce((sum, e) => sum + e.amount, 0)
    );

    // Invariant: Total Debits must strictly equal Total Credits
    assert.strictEqual(totalDebits, totalCredits, `Dual-entry ledger unbalanced: Debits (${totalDebits}) != Credits (${totalCredits})`);
    
    // Check specific accounts
    const escrowDebit = ledgerEntries.find(e => e.accountCode === 'ACCOUNTS_RECEIVABLE_ESCROW');
    assert.ok(escrowDebit);
    assert.strictEqual(escrowDebit.amount, approved.grossAmount);

    const vendorCredit = ledgerEntries.find(e => e.accountCode === 'VENDOR_SETTLEMENT_PAYABLE');
    assert.ok(vendorCredit);
    assert.strictEqual(vendorCredit.amount, approved.netPayableAmount);
  });

  test('15. Service: executePayout initiates Sudo Africa transfer and posts disbursement ledger', async () => {
    const settled = await settlementService.executePayout(createdSettlementId, financierContext);
    assert.strictEqual(settled.status, 'PAYOUT_CONFIRMED');
    assert.ok(settled.payoutTransactionId);
    assert.strictEqual(settled.payoutProvider, 'SUDO_AFRICA');

    // Verify disbursement ledger entries
    const disbursementEntries = repo.listFinancialLedgerEntries({
      settlementId: createdSettlementId,
      accountCode: 'SETTLEMENT_DISBURSEMENT'
    });
    assert.strictEqual(disbursementEntries.length, 1);
    assert.strictEqual(disbursementEntries[0].entryType, 'CREDIT');
    assert.strictEqual(disbursementEntries[0].amount, settled.netPayableAmount);
  });

  test('16. Service: processRefundAdjustment creates balancing refund expense entry', () => {
    const refundResult = settlementService.processRefundAdjustment({
      orderId: testOrderA.orderId,
      refundAmount: 50000,
      reason: 'Partial return of damaged grain bags'
    }, financierContext);

    assert.strictEqual(refundResult.orderId, testOrderA.orderId);
    assert.strictEqual(refundResult.refundAmount, 50000);

    const refundLedger = repo.listFinancialLedgerEntries({
      orderId: testOrderA.orderId,
      accountCode: 'REFUND_EXPENSE'
    });
    assert.ok(refundLedger.length >= 1);
    assert.strictEqual(refundLedger[0].amount, 50000);
  });

  // ============================================================
  // MULTI-SOURCE RECONCILIATION & DISCREPANCY MANAGEMENT
  // ============================================================

  test('17. Service: runReconciliationJob audits payments, orders, ledger, and provider fees', () => {
    const report = settlementService.runReconciliationJob(financierContext);
    assert.ok(report.jobId);
    assert.ok(report.totalProcessed >= 0);
    assert.ok(Array.isArray(report.discrepancies));
  });

  test('18. Discrepancy Gatekeeper: Detects deliberate unbalanced ledger injection', () => {
    // Inject unbalanced entry manually to test discrepancy detector
    const rogueEntry: FinancialLedgerEntry = {
      ledgerId: 'fle_rogue_999',
      entryNumber: 'FLE-ROGUE-01',
      accountCode: 'ACCOUNTS_RECEIVABLE_ESCROW',
      entryType: 'DEBIT',
      amount: 999999,
      currency: 'NGN',
      narration: 'Simulated rogue unbalanced debit',
      timestamp: new Date().toISOString()
    };
    repo.recordFinancialLedgerEntry(rogueEntry);

    const report = settlementService.runReconciliationJob(financierContext);
    const ledgerDiscrepancy = report.discrepancies.find(d => d.discrepancyType === 'LEDGER_UNBALANCED');
    assert.ok(ledgerDiscrepancy, 'Detector must catch unbalanced ledger');
    assert.strictEqual(ledgerDiscrepancy.severity, 'CRITICAL');

    // Clean up rogue entry from repository
    repo.deleteFinancialLedgerEntry('fle_rogue_999');
  });

  test('19. Service: resolveDiscrepancy updates status with audit tracking', () => {
    // Create an open discrepancy
    const disc = repo.recordFinancialDiscrepancy({
      discrepancyId: 'disc_test_01',
      discrepancyCode: 'DISC-2026-TEST01',
      sourceCategory: 'PAYMENT_VS_PROVIDER',
      discrepancyType: 'GATEWAY_TRANSACTION_MISSING',
      expectedValue: 50000,
      actualValue: 0,
      difference: 50000,
      currency: 'NGN',
      entityReference: 'tx_missing_999',
      severity: 'HIGH',
      status: 'OPEN',
      detectedAt: new Date().toISOString()
    });

    const resolved = settlementService.resolveDiscrepancy({
      discrepancyId: 'disc_test_01',
      status: 'RESOLVED',
      resolutionNotes: 'Manual bank statement matched and reconciled'
    }, financierContext);

    assert.strictEqual(resolved.status, 'RESOLVED');
    assert.strictEqual(resolved.investigationNotes, 'Manual bank statement matched and reconciled');
    assert.strictEqual(resolved.resolvedByUserId, financierContext.user.userId);
  });

  // ============================================================
  // MULTI-TENANT VENDOR DATA ISOLATION & RBAC
  // ============================================================

  test('20. Security: Vendor A cannot view settlements belonging to Vendor B', () => {
    // Vendor A queries settlements
    const vendorASettlements = settlementService.listSettlements({}, vendorContextA);
    assert.ok(vendorASettlements.every(s => s.beneficiaryPartyId === vendorContextA.user.partyId));

    // Vendor B queries settlements
    const vendorBSettlements = settlementService.listSettlements({}, vendorContextB);
    assert.ok(vendorBSettlements.every(s => s.beneficiaryPartyId === vendorContextB.user.partyId));

    // Vendor B attempting to get Vendor A's settlement obligation directly is denied
    assert.throws(() => {
      settlementService.getSettlement(createdSettlementId, vendorContextB);
    }, /Access Denied/);
  });

  test('21. Financial Summary: Scoped KPI report aggregates volume and revenue', () => {
    const summary = settlementService.getFinancialSummary(financierContext);
    assert.ok(summary.totalGrossVolume > 0);
    assert.ok(summary.totalNetSettled > 0);
    assert.ok(summary.totalPlatformFees >= 0);
    assert.strictEqual(summary.currency, 'NGN');
  });

  // ============================================================
  // REST API ENDPOINTS VERIFICATION
  // ============================================================

  test('22. REST API: GET /api/v1/finance/summary returns financial KPIs', async () => {
    const res = await makeRequest('GET', '/api/v1/finance/summary', undefined, {
      Authorization: 'Bearer tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.summary.totalGrossVolume !== undefined);
    assert.ok(res.data.summary.totalNetSettled !== undefined);
  });

  test('23. REST API: GET /api/v1/finance/fee-rules and POST /api/v1/finance/fee-rules', async () => {
    // Create new rule
    const createRes = await makeRequest('POST', '/api/v1/finance/fee-rules', {
      ruleCode: 'FR-API-TEST',
      name: 'API Test Trade Fee',
      scope: 'PLATFORM_DEFAULT',
      transactionType: 'MARKETPLACE_ORDER',
      feeStructure: 'PERCENTAGE',
      percentageRate: 1.8,
      fixedAmount: 0,
      currency: 'NGN',
      effectiveFrom: '2026-01-01T00:00:00Z',
      isActive: true
    }, {
      Authorization: 'Bearer tok_financier'
    });

    assert.strictEqual(createRes.status, 201);
    assert.strictEqual(createRes.data.success, true);
    assert.strictEqual(createRes.data.feeRule.ruleCode, 'FR-API-TEST');

    // List rules
    const listRes = await makeRequest('GET', '/api/v1/finance/fee-rules?isActive=true', undefined, {
      Authorization: 'Bearer tok_financier'
    });
    assert.strictEqual(listRes.status, 200);
    assert.ok(listRes.data.feeRules.length > 0);
  });

  test('24. REST API: POST /api/v1/finance/calculate-fees evaluates transaction fee', async () => {
    const res = await makeRequest('POST', '/api/v1/finance/calculate-fees', {
      baseAmount: 250000,
      transactionType: 'MARKETPLACE_ORDER'
    }, {
      Authorization: 'Bearer tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.calculation.calculatedFee >= 0);
  });

  test('25. REST API: GET /api/v1/finance/commissions and POST /api/v1/finance/commissions', async () => {
    const createRes = await makeRequest('POST', '/api/v1/finance/commissions', {
      ruleCode: 'CR-API-TEST',
      name: 'Broker Partner Commission',
      recipientPartyId: 'pty_broker_kano',
      recipientRole: 'BROKER',
      transactionType: 'MARKETPLACE_ORDER',
      percentageRate: 0.5,
      fixedAmount: 200,
      currency: 'NGN',
      effectiveFrom: '2026-01-01T00:00:00Z',
      isActive: true
    }, {
      Authorization: 'Bearer tok_financier'
    });

    assert.strictEqual(createRes.status, 201);
    assert.strictEqual(createRes.data.success, true);

    const listRes = await makeRequest('GET', '/api/v1/finance/commissions', undefined, {
      Authorization: 'Bearer tok_financier'
    });
    assert.strictEqual(listRes.status, 200);
    assert.ok(listRes.data.commissionRules.length > 0);
  });

  test('26. REST API: GET /api/v1/finance/settlements returns obligation list', async () => {
    const res = await makeRequest('GET', '/api/v1/finance/settlements', undefined, {
      Authorization: 'Bearer tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.settlements.length > 0);
  });

  test('27. REST API: GET /api/v1/finance/settlements/:id returns single obligation', async () => {
    const res = await makeRequest('GET', `/api/v1/finance/settlements/${createdSettlementId}`, undefined, {
      Authorization: 'Bearer tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.settlement.settlementId, createdSettlementId);
  });

  test('28. REST API: POST /api/v1/finance/reconciliations/run executes audit job', async () => {
    const res = await makeRequest('POST', '/api/v1/finance/reconciliations/run', {}, {
      Authorization: 'Bearer tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.report.jobId);
  });

  test('29. REST API: GET /api/v1/finance/ledger returns balanced dual-entry records', async () => {
    const res = await makeRequest('GET', '/api/v1/finance/ledger', undefined, {
      Authorization: 'Bearer tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.ledgerEntries.length > 0);
  });

  // ============================================================
  // HTML UI VIEWS VERIFICATION
  // ============================================================

  test('30. HTML Views: GET /finance renders centralized Finance & Reconciliation Dashboard', async () => {
    const res = await makeRequest('GET', '/finance', undefined, {
      Cookie: 'matip_session=tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Financial Management & Reconciliation'));
    assert.ok(res.data.includes('Gross Merchandise Volume'));
    assert.ok(res.data.includes('Authoritative Financial Ledger'));
    assert.ok(res.data.includes('Settlement Pipeline'));
  });

  test('31. HTML Views: GET /settlements renders Settlements Workspace pipeline', async () => {
    const res = await makeRequest('GET', '/settlements', undefined, {
      Cookie: 'matip_session=tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Settlement Obligations'));
    assert.ok(res.data.includes('Danau Grains Agro Enterprise'));
    assert.ok(res.data.includes('Net Payable'));
  });

  test('32. HTML Views: GET /settlements/:id renders Settlement Obligation Detail View', async () => {
    const res = await makeRequest('GET', `/settlements/${createdSettlementId}`, undefined, {
      Cookie: 'matip_session=tok_financier'
    });

    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Financial Breakdown'));
    assert.ok(res.data.includes('Gross Order Amount'));
    assert.ok(res.data.includes('Platform Service Fee'));
    assert.ok(res.data.includes('Dual-Entry Ledger Journal Records'));
  });

  test('33. HTML Views: Unauthenticated request to /finance redirects to /login', async () => {
    const res = await makeRequest('GET', '/finance');
    // HTTP 302 redirect
    assert.strictEqual(res.status, 302);
  });

  // ============================================================
  // PHASE 1: AUTHENTIC WALLET & 12-STEP CONTROLLED WITHDRAWALS
  // ============================================================

  test('34. Authentic Wallet: New party wallets initialize with 0 balances (never fabricated)', async () => {
    const freshWallet = settlementService.getOrCreateAuthenticWallet('pty_vendor_kano', 'NGN');
    assert.strictEqual(freshWallet.availableBalance, 0);
    assert.strictEqual(freshWallet.escrowLockedBalance, 0);
    assert.strictEqual(freshWallet.reservedWithdrawalBalance, 0);
    assert.strictEqual(freshWallet.isFrozen, false);

    // Verify GET /wallet HTML view renders authentic 0 balance for vendor B
    const htmlRes = await makeRequest('GET', '/wallet', undefined, {
      Cookie: 'matip_session=tok_vendor_b'
    });
    assert.strictEqual(htmlRes.status, 200);
    assert.ok(typeof htmlRes.data === 'string');
    assert.ok(!htmlRes.data.includes('1,250,000'), 'Must not contain fabricated 1,250,000 balance');
    assert.ok(htmlRes.data.includes('Controlled Withdrawal Requests'));
  });

  test('35. Earnings Summary: Separates non-withdrawable pendingSettlementBalance from availableWalletBalance', () => {
    // Save a CALCULATED (unapproved) settlement for pty_vendor_kano
    repo.saveSettlementObligation({
      settlementId: 'stl_pending_kano_01',
      settlementReference: 'STL-PEND-KANO-001',
      sourceType: 'MARKETPLACE_ORDER',
      sourceId: 'ord_pending_kano_01',
      payerPartyId: 'pty_buyer_nestle',
      beneficiaryPartyId: 'pty_vendor_kano',
      beneficiaryName: 'Kano Harvest Cooperatives',
      grossAmount: 500000,
      platformFee: 12500,
      commissionAmount: 0,
      providerFee: 500,
      deductionsTotal: 0,
      netPayableAmount: 487000,
      currency: 'NGN',
      status: 'CALCULATED',
      calculationBreakdown: { feeCalculations: [], commissionCalculations: [], deductions: [] },
      ledgerEntryIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const summary = settlementService.getPayeeEarningsSummary('pty_vendor_kano', vendorContextB);
    assert.strictEqual(summary.availableWalletBalance, 0);
    assert.strictEqual(summary.pendingSettlementBalance, 487000);
    assert.strictEqual(summary.reservedWithdrawalBalance, 0);

    // Attempting to withdraw pending settlement earnings must be rejected
    assert.throws(() => {
      settlementService.requestWithdrawal({
        partyId: 'pty_vendor_kano',
        amount: 100000,
        idempotencyKey: 'idem_reject_pending_01'
      }, vendorContextB);
    }, /Pending settlement earnings .* cannot be withdrawn until approved and credited/);
  });

  test('36. Verified Wallet Funding & Settlement-to-Wallet Credit: Credits wallet only upon verified confirmation with idempotency', async () => {
    // 1. Fund wallet via POST /api/v1/wallet/fund
    const fundRes = await makeRequest('POST', '/api/v1/wallet/fund', {
      partyId: 'pty_vendor_kano',
      amount: 150000,
      paymentMethod: 'BANK_TRANSFER',
      idempotencyKey: 'idem_fund_kano_01'
    }, {
      Authorization: 'Bearer tok_vendor_b'
    });
    assert.strictEqual(fundRes.status, 201);
    assert.strictEqual(fundRes.data.success, true);
    assert.strictEqual(fundRes.data.wallet.availableBalance, 150000);

    // 2. Approve stl_pending_kano_01 and credit to wallet via POST /api/v1/settlements/:id/credit-wallet
    settlementService.approveSettlement('stl_pending_kano_01', 'Approved for wallet credit', financierContext);
    const creditRes = await makeRequest('POST', '/api/v1/settlements/stl_pending_kano_01/credit-wallet', {}, {
      Authorization: 'Bearer tok_financier'
    });
    assert.strictEqual(creditRes.status, 200);
    assert.strictEqual(creditRes.data.wallet.availableBalance, 637000); // 150,000 + 487,000

    // Idempotent replay of settlement credit must not double-credit
    const creditReplay = settlementService.creditApprovedSettlementToWallet('stl_pending_kano_01', financierContext);
    assert.strictEqual(creditReplay.wallet.availableBalance, 637000);
  });

  test('37. 12-Step Withdrawal Lifecycle: Atomic reservation, idempotency, maker-checker separation, and payout confirmation', async () => {
    // Request withdrawal of 200,000 NGN
    const wdrRes = await makeRequest('POST', '/api/v1/wallet/withdrawals', {
      partyId: 'pty_vendor_kano',
      amount: 200000,
      idempotencyKey: 'idem_wdr_kano_01'
    }, {
      Authorization: 'Bearer tok_vendor_b'
    });
    assert.strictEqual(wdrRes.status, 201);
    assert.strictEqual(wdrRes.data.status, 'REQUESTED_RESERVED');
    const withdrawalId = wdrRes.data.withdrawalId;

    // Verify atomic reservation: available = 437,000, reserved = 200,000
    const summaryAfterReq = settlementService.getPayeeEarningsSummary('pty_vendor_kano', vendorContextB);
    assert.strictEqual(summaryAfterReq.availableWalletBalance, 437000);
    assert.strictEqual(summaryAfterReq.reservedWithdrawalBalance, 200000);

    // Idempotent replay with same idempotencyKey must not deduct again
    const replayRes = await makeRequest('POST', '/api/v1/wallet/withdrawals', {
      partyId: 'pty_vendor_kano',
      amount: 200000,
      idempotencyKey: 'idem_wdr_kano_01'
    }, {
      Authorization: 'Bearer tok_vendor_b'
    });
    assert.strictEqual(replayRes.status, 201);
    assert.strictEqual(replayRes.data.withdrawalId, withdrawalId);
    assert.strictEqual(settlementService.getPayeeEarningsSummary('pty_vendor_kano', vendorContextB).availableWalletBalance, 437000);

    // Maker-Checker: Vendor cannot approve their own withdrawal (403)
    const selfApproveRes = await makeRequest('POST', `/api/v1/wallet/withdrawals/${withdrawalId}/approve`, {
      notes: 'Self approve attempt'
    }, {
      Authorization: 'Bearer tok_vendor_b'
    });
    assert.strictEqual(selfApproveRes.status, 403);

    // Financier approves withdrawal -> transitions to APPROVED (NOT PAID!)
    const finApproveRes = await makeRequest('POST', `/api/v1/wallet/withdrawals/${withdrawalId}/approve`, {
      notes: 'Verified bank details and trade history'
    }, {
      Authorization: 'Bearer tok_financier'
    });
    assert.strictEqual(finApproveRes.status, 200);
    assert.strictEqual(finApproveRes.data.status, 'APPROVED');

    // Financier executes payout -> provider confirms transfer -> transitions to PAID & clears reserved balance
    const execRes = await makeRequest('POST', `/api/v1/wallet/withdrawals/${withdrawalId}/execute`, {
      provider: 'SUDO_AFRICA'
    }, {
      Authorization: 'Bearer tok_financier'
    });
    assert.strictEqual(execRes.status, 200);
    assert.strictEqual(execRes.data.status, 'PAID');
    assert.ok(execRes.data.payoutTransactionId);
    assert.ok(execRes.data.payoutConfirmedAt);

    const summaryAfterPaid = settlementService.getPayeeEarningsSummary('pty_vendor_kano', vendorContextB);
    assert.strictEqual(summaryAfterPaid.availableWalletBalance, 437000);
    assert.strictEqual(summaryAfterPaid.reservedWithdrawalBalance, 0);

    // Idempotent replay of execute on PAID withdrawal must not double-payout
    const execReplay = await settlementService.executeWithdrawalPayout(withdrawalId, 'SUDO_AFRICA', financierContext);
    assert.strictEqual(execReplay.status, 'PAID');
  });

  test('38. Withdrawal Rejection & Provider Failure: Atomically releases reserved funds back to availableBalance once', async () => {
    // 1. Request a second withdrawal of 100,000 NGN (available: 437,000 -> 337,000, reserved: 100,000)
    const wdr2 = settlementService.requestWithdrawal({
      partyId: 'pty_vendor_kano',
      amount: 100000,
      idempotencyKey: 'idem_wdr_kano_reject_02'
    }, vendorContextB);
    assert.strictEqual(wdr2.status, 'REQUESTED_RESERVED');
    assert.strictEqual(settlementService.getPayeeEarningsSummary('pty_vendor_kano', vendorContextB).availableWalletBalance, 337000);
    assert.strictEqual(settlementService.getPayeeEarningsSummary('pty_vendor_kano', vendorContextB).reservedWithdrawalBalance, 100000);

    // Reject withdrawal -> restores availableBalance to 437,000 and reserved to 0
    const rejected = settlementService.rejectWithdrawal(wdr2.withdrawalId, 'Account name mismatch under review', financierContext);
    assert.strictEqual(rejected.status, 'REJECTED_RELEASED');
    assert.ok(rejected.walletReleaseEntryId);
    assert.strictEqual(settlementService.getPayeeEarningsSummary('pty_vendor_kano', vendorContextB).availableWalletBalance, 437000);
    assert.strictEqual(settlementService.getPayeeEarningsSummary('pty_vendor_kano', vendorContextB).reservedWithdrawalBalance, 0);

    // Attempting to reject again must throw (never release twice!)
    assert.throws(() => {
      settlementService.rejectWithdrawal(wdr2.withdrawalId, 'Second reject attempt', financierContext);
    }, /already been released/);

    // 2. Verify financial ledger remains 100% balanced after all wallet credits and withdrawal payouts
    const recReport = settlementService.runReconciliationJob(financierContext);
    assert.strictEqual(recReport.summary.ledgerBalanced, true);
  });

  test('39. Teardown server', async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    assert.ok(true);
  });
});
