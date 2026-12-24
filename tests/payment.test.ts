/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 27 — Madox Payment Architecture Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import crypto from 'node:crypto';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { OrderService } from '../src/services/order-service.ts';
import { PaymentService } from '../src/services/payment-service.ts';
import { PaymentProviderRegistry, MadoxSandboxPaymentAdapter } from '../src/services/payment-provider-adapter.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { Order, PaymentIntent, PaymentTransaction } from '../src/types/entities.ts';

describe('MATIP Module 27 — Madox Payment Architecture System', { concurrency: 1 }, () => {
  const TEST_WEBHOOK_SECRET = 'payment_test_sandbox_webhook_secret_2026';
  let repo: MatipRepository;
  let authzService: AuthorizationService;
  let orderService: OrderService;
  let paymentService: PaymentService;
  let providerRegistry: PaymentProviderRegistry;

  let adminContext: AuthContext;
  let buyerContext: AuthContext;
  let guestContext: AuthContext;

  let server: http.Server;
  let serverPort: number;
  let baseUrl: string;

  let testOrder: Order;
  let testOrderId: string;
  let createdPaymentIntent: PaymentIntent;

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    orderService = new OrderService(repo);
    providerRegistry = PaymentProviderRegistry.getInstance();
    providerRegistry.registerAdapter(new MadoxSandboxPaymentAdapter(TEST_WEBHOOK_SECRET));
    paymentService = new PaymentService(repo, providerRegistry);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Seed Parties
    repo.saveParty({
      partyId: 'pty_buyer_dangote',
      partyType: 'ORGANIZATION',
      legalName: 'Dangote Flour Mills Plc',
      phoneNumber: '+2348021111111',
      emailAddress: 'procurement@dangote.com',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_seller_01',
      partyType: 'ORGANIZATION',
      legalName: 'Sahel Grains & Agro Processing Ltd',
      phoneNumber: '+2348055555555',
      emailAddress: 'sales@sahelgrains.ng',
      status: 'ACTIVE'
    });

    // 2. Auth Contexts
    adminContext = {
      user: {
        userId: 'usr_admin',
        partyId: 'pty_admin',
        email: 'admin@madox.ng',
        phoneNumber: '+2348011111111',
        isEmailVerified: true,
        isPhoneVerified: true,
        status: 'ACTIVE',
        kycStatus: 'VERIFIED',
        profileComplete: true,
        createdAt: now,
        updatedAt: now,
        fullName: 'Madox Super Administrator'
      },
      roles: ['MADOX_ADMIN'],
      activeRole: 'MADOX_ADMIN',
      sessionToken: 'tok_admin'
    };

    buyerContext = {
      user: {
        userId: 'usr_buyer_dangote',
        partyId: 'pty_buyer_dangote',
        email: 'procurement@dangote.com',
        phoneNumber: '+2348021111111',
        isEmailVerified: true,
        isPhoneVerified: true,
        status: 'ACTIVE',
        kycStatus: 'VERIFIED',
        profileComplete: true,
        createdAt: now,
        updatedAt: now,
        fullName: 'Dangote Procurement Officer'
      },
      roles: ['BUYER'],
      activeRole: 'BUYER',
      sessionToken: 'tok_buyer'
    };

    guestContext = {
      user: {
        userId: 'usr_guest',
        partyId: 'pty_guest',
        email: 'guest@random.com',
        phoneNumber: '+2348099999999',
        isEmailVerified: false,
        isPhoneVerified: false,
        status: 'ACTIVE',
        kycStatus: 'UNVERIFIED',
        profileComplete: false,
        createdAt: now,
        updatedAt: now,
        fullName: 'Guest Farmer'
      },
      roles: ['FARMER'],
      activeRole: 'FARMER',
      sessionToken: 'tok_guest'
    };

    repo.saveUser(adminContext.user as any);
    repo.saveUser(buyerContext.user as any);
    repo.saveUser(guestContext.user as any);

    repo.saveSession({ token: 'tok_admin', userId: adminContext.user.userId, partyId: adminContext.user.partyId, roles: adminContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_buyer', userId: buyerContext.user.userId, partyId: buyerContext.user.partyId, roles: buyerContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_guest', userId: guestContext.user.userId, partyId: guestContext.user.partyId, roles: guestContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    // 3. Create a test Order
    testOrderId = 'ord_pay_test_001';
    testOrder = {
      orderId: testOrderId,
      orderNumber: 'ORD-2026-PAY001',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_buyer_dangote',
      sellerPartyId: 'pty_seller_01',
      currency: 'NGN',
      subtotal: 5000000,
      deliveryFee: 150000,
      platformFee: 125000,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue: 5275000,
      paymentStatus: 'PENDING',
      fulfillmentStatus: 'UNFULFILLED',
      status: 'PENDING_PAYMENT',
      settlementEligible: false,
      settlementStatus: 'NOT_READY',
      createdAt: now,
      updatedAt: now
    };
    repo.saveOrder(testOrder);

    // 4. Start HTTP Server
    server = createServer(repo, 'pty_platform_treasury');
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        serverPort = addr.port;
        baseUrl = `http://127.0.0.1:${serverPort}`;
        resolve();
      });
    });
  });

  // Helper for HTTP requests
  async function makeRequest(
    method: string,
    path: string,
    body?: any,
    headers: Record<string, string> = {}
  ): Promise<{ status: number; data: any; headers: http.IncomingHttpHeaders }> {
    return new Promise((resolve, reject) => {
      const url = new URL(path, baseUrl);
      const reqHeaders: Record<string, string> = { ...headers };
      if (!('Cookie' in reqHeaders) && !('cookie' in reqHeaders)) {
        reqHeaders['Cookie'] = 'matip_session=tok_buyer';
      }
      let payload = '';
      if (body) {
        payload = typeof body === 'string' ? body : JSON.stringify(body);
        reqHeaders['Content-Type'] = 'application/json';
        reqHeaders['Content-Length'] = Buffer.byteLength(payload).toString();
      }

      const req = http.request(
        url,
        { method, headers: reqHeaders },
        (res) => {
          let resBody = '';
          res.on('data', chunk => { resBody += chunk; });
          res.on('end', () => {
            let parsedData: any = resBody;
            try {
              parsedData = JSON.parse(resBody);
            } catch {
              // HTML or string
            }
            resolve({ status: res.statusCode || 500, data: parsedData, headers: res.headers });
          });
        }
      );
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  }

  // ============================================================
  // SECTION 1: ACE DETERMINISTIC PAYMENT ENGINE
  // ============================================================

  test('1. ACE: calculatePaymentFee computes percentage, fixed fee, and cap accurately', () => {
    const feeStructure = { percentageFee: 1.5, fixedFee: 100, cap: 2000 };

    // Small amount: 10,000 -> 1.5% = 150 + 100 = 250 (under cap)
    const smallFee = AutomaticCalculationEngine.calculatePaymentFee(10000, feeStructure);
    assert.strictEqual(smallFee, 250);

    // Large amount: 1,000,000 -> 1.5% = 15,000 + 100 = 15,100 -> capped at 2,000
    const largeFee = AutomaticCalculationEngine.calculatePaymentFee(1000000, feeStructure);
    assert.strictEqual(largeFee, 2000);

    // Zero amount
    const zeroFee = AutomaticCalculationEngine.calculatePaymentFee(0, feeStructure);
    assert.strictEqual(zeroFee, 0);
  });

  test('2. ACE: calculatePaymentMetrics deterministically aggregates volume, success rate, and refund rate', () => {
    const mockIntents: any[] = [
      { intentId: 'pi1', payerPartyId: 'p1', amount: 100000, currency: 'NGN', intentReference: 'R1', purpose: 'MARKETPLACE_ORDER', status: 'SUCCEEDED', createdAt: '2026-10-01T00:00:00Z', expiresAt: '2026-10-01T01:00:00Z' },
      { intentId: 'pi2', payerPartyId: 'p1', amount: 200000, currency: 'NGN', intentReference: 'R2', purpose: 'MARKETPLACE_ORDER', status: 'SUCCEEDED', createdAt: '2026-10-01T00:00:00Z', expiresAt: '2026-10-01T01:00:00Z' },
      { intentId: 'pi3', payerPartyId: 'p1', amount: 50000, currency: 'NGN', intentReference: 'R3', purpose: 'MARKETPLACE_ORDER', status: 'FAILED', createdAt: '2026-10-01T00:00:00Z', expiresAt: '2026-10-01T01:00:00Z' }
    ];

    const mockTransactions: any[] = [
      { transactionId: 'tx1', intentId: 'pi1', payerPartyId: 'p1', amount: 100000, providerFee: 1600, netAmount: 98400, currency: 'NGN', transactionReference: 'R1', provider: 'MADOX_SANDBOX', paymentMethod: 'CARD', status: 'SUCCEEDED', createdAt: '2026-10-01T00:00:00Z' },
      { transactionId: 'tx2', intentId: 'pi2', payerPartyId: 'p1', amount: 200000, providerFee: 2000, netAmount: 198000, currency: 'NGN', transactionReference: 'R2', provider: 'MADOX_SANDBOX', paymentMethod: 'BANK_TRANSFER', status: 'SUCCEEDED', createdAt: '2026-10-01T00:00:00Z' },
      { transactionId: 'tx3', intentId: 'pi3', payerPartyId: 'p1', amount: 50000, providerFee: 0, netAmount: 0, currency: 'NGN', transactionReference: 'R3', provider: 'MADOX_SANDBOX', paymentMethod: 'USSD', status: 'FAILED', createdAt: '2026-10-01T00:00:00Z' }
    ];

    const mockRefunds: any[] = [
      { refundId: 'rf1', transactionId: 'tx1', intentId: 'pi1', amount: 20000, currency: 'NGN', refundReference: 'RF1', status: 'SUCCEEDED', requestedByUserId: 'admin', createdAt: '2026-10-01T00:00:00Z' }
    ];

    const metrics = AutomaticCalculationEngine.calculatePaymentMetrics(mockIntents, mockTransactions, mockRefunds);

    assert.strictEqual(metrics.totalTransactionsCount, 3);
    assert.strictEqual(metrics.successfulTransactionsCount, 2);
    assert.strictEqual(metrics.failedTransactionsCount, 1);
    assert.strictEqual(metrics.successfulVolumeNgn, 300000);
    assert.strictEqual(metrics.totalProviderFeesNgn, 3600);
    assert.strictEqual(metrics.totalRefundVolumeNgn, 20000);
    assert.strictEqual(metrics.successRatePct.toFixed(1), '66.7');
  });

  // ============================================================
  // SECTION 2: PROVIDER ABSTRACTION & REGISTRY
  // ============================================================

  test('3. Provider Registry: Resolves default MADOX_SANDBOX provider and lists capabilities', async () => {
    const defaultProvider = providerRegistry.getAdapter();
    assert.strictEqual(defaultProvider.providerName, 'MADOX_SANDBOX');
    assert.strictEqual(defaultProvider.capabilities.supportsCard, true);
    assert.strictEqual(defaultProvider.capabilities.supportsBankTransfer, true);
    assert.strictEqual(defaultProvider.capabilities.supportsVirtualAccounts, true);
    assert.strictEqual(defaultProvider.capabilities.supportsRefund, true);

    const health = await defaultProvider.checkHealth();
    assert.strictEqual(health.status, 'ACTIVE');
    assert.strictEqual(health.providerName, 'MADOX_SANDBOX');
  });

  // ============================================================
  // SECTION 3: INTENT CREATION & ANTI-TAMPERING VALIDATION
  // ============================================================

  test('4. Payment Intent: Creates authoritative payment intent matching order total', async () => {
    createdPaymentIntent = await paymentService.createPaymentIntent({
      orderId: testOrderId,
      payerPartyId: 'pty_buyer_dangote',
      amount: 5275000,
      currency: 'NGN',
      paymentMethodType: 'BANK_TRANSFER',
      idempotencyKey: 'idem_key_ord_pay_001'
    }, buyerContext);

    assert.ok(createdPaymentIntent.intentId.startsWith('pi_'));
    assert.strictEqual(createdPaymentIntent.orderId, testOrderId);
    assert.strictEqual(createdPaymentIntent.amount, 5275000);
    assert.strictEqual(createdPaymentIntent.currency, 'NGN');
    assert.strictEqual(createdPaymentIntent.status, 'CREATED');
    assert.ok(createdPaymentIntent.intentReference.startsWith('PAY-'));
  });

  test('5. Anti-Tampering: Rejects payment intent creation when client amount does not match authoritative order value', async () => {
    await assert.rejects(
      async () => {
        await paymentService.createPaymentIntent({
          orderId: testOrderId,
          payerPartyId: 'pty_buyer_dangote',
          amount: 1000, // Client tries to pay only 1,000 NGN instead of 5,275,000 NGN
          currency: 'NGN',
          paymentMethodType: 'CARD'
        }, buyerContext);
      },
      /Payment amount mismatch/
    );
  });

  test('6. Anti-Tampering: Rejects payment intent for non-existent order', async () => {
    await assert.rejects(
      async () => {
        await paymentService.createPaymentIntent({
          orderId: 'ord_non_existent',
          payerPartyId: 'pty_buyer_dangote',
          amount: 5000000
        }, buyerContext);
      },
      /Order 'ord_non_existent' not found/
    );
  });

  test('7. Idempotency: Re-submitting intent with identical idempotencyKey returns existing record without duplicating', async () => {
    const replay = await paymentService.createPaymentIntent({
      orderId: testOrderId,
      payerPartyId: 'pty_buyer_dangote',
      amount: 5275000,
      idempotencyKey: 'idem_key_ord_pay_001'
    }, buyerContext);

    assert.strictEqual(replay.intentId, createdPaymentIntent.intentId);
    assert.strictEqual(replay.intentReference, createdPaymentIntent.intentReference);
  });

  // ============================================================
  // SECTION 4: MULTI-RAIL CHECKOUT INITIALIZATION
  // ============================================================

  test('8. Multi-Rail Checkout: Initializes BANK_TRANSFER checkout and returns settlement instructions', async () => {
    const init = await paymentService.initializePayment({
      intentId: createdPaymentIntent.intentId,
      paymentMethodType: 'BANK_TRANSFER'
    }, buyerContext);

    assert.ok(init.transferInstructions);
    assert.strictEqual(init.transferInstructions.bankName, 'Madox Agricultural Settlement Bank (Sandbox)');
    assert.ok(init.transferInstructions.accountNumber.length > 5);
    assert.strictEqual(init.intent.status, 'REQUIRES_ACTION');
  });

  test('9. Multi-Rail Checkout: Initializes VIRTUAL_ACCOUNT checkout and generates dynamic escrow account', async () => {
    const init = await paymentService.initializePayment({
      intentId: createdPaymentIntent.intentId,
      paymentMethodType: 'ACCOUNT_TRANSFER'
    }, buyerContext);

    assert.ok(init.transferInstructions);
    assert.ok(init.transferInstructions.accountNumber.startsWith('099'));
  });

  test('10. Multi-Rail Checkout: Initializes CARD checkout and generates gateway authorization URL', async () => {
    const init = await paymentService.initializePayment({
      intentId: createdPaymentIntent.intentId,
      paymentMethodType: 'CARD',
      callbackUrl: 'https://madox.ng/checkout/callback'
    }, buyerContext);

    assert.ok(init.authorizationUrl);
    assert.ok(init.authorizationUrl.includes('/checkout/sandbox-gateway?ref='));
  });

  test('11. Multi-Rail Checkout: Initializes USSD checkout and generates USSD shortcode string', async () => {
    const init = await paymentService.initializePayment({
      intentId: createdPaymentIntent.intentId,
      paymentMethodType: 'USSD'
    }, buyerContext);

    assert.ok(init.ussdCode);
    assert.ok(init.ussdCode.startsWith('*737*'));
  });

  // ============================================================
  // SECTION 5: AUTHORITATIVE SERVER-SIDE VERIFICATION & ORDER SYNC
  // ============================================================

  test('12. Authoritative Verification: Confirms valid settlement, transitions order to PAID, and updates timeline', async () => {
    const ref = createdPaymentIntent.intentReference || (createdPaymentIntent as any).paymentReference;
    const result = await paymentService.verifyPayment(ref, buyerContext);

    assert.strictEqual(result.transaction.status, 'SUCCEEDED');
    assert.strictEqual(result.transaction.amount, 5275000);
    assert.strictEqual(result.intent.status, 'SUCCEEDED');

    // Authoritative Order synchronization
    assert.ok(result.order);
    assert.strictEqual(result.order.paymentStatus, 'PAID');
    assert.strictEqual(result.order.status, 'CONFIRMED');

    // Order timeline event
    const timeline = repo.getOrderTimeline(testOrderId);
    const paymentConfirmedEvent = timeline.find(e => e.eventType === 'PAYMENT_CONFIRMED');
    assert.ok(paymentConfirmedEvent, 'Order timeline must record PAYMENT_CONFIRMED event');
  });

  test('13. Reconciliation Discrepancy: Flags AMOUNT_MISMATCH and refuses to mark order paid on settlement discrepancy', async () => {
    // Create new order
    const mismatchOrderId = 'ord_pay_mismatch_002';
    repo.saveOrder({
      orderId: mismatchOrderId,
      orderNumber: 'ORD-2026-PAY002',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_buyer_dangote',
      currency: 'NGN',
      subtotal: 2000000,
      deliveryFee: 50000,
      platformFee: 50000,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue: 2100000,
      paymentStatus: 'PENDING',
      fulfillmentStatus: 'UNFULFILLED',
      status: 'PENDING_PAYMENT',
      settlementEligible: false,
      settlementStatus: 'NOT_READY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const mismatchIntent = await paymentService.createPaymentIntent({
      orderId: mismatchOrderId,
      payerPartyId: 'pty_buyer_dangote',
      amount: 2100000,
      paymentMethodType: 'BANK_TRANSFER'
    }, buyerContext);

    // Mock provider returning an amount mismatch
    const mockMismatchAdapter = new MadoxSandboxPaymentAdapter();
    const originalVerify = mockMismatchAdapter.verifyTransaction.bind(mockMismatchAdapter);
    mockMismatchAdapter.verifyTransaction = async (params) => {
      const res = await originalVerify(params);
      res.amount = 1500000; // Discrepancy!
      return res;
    };
    providerRegistry.registerAdapter(mockMismatchAdapter);

    try {
      const verifyResult = await paymentService.verifyPayment(
        mismatchIntent.intentReference || (mismatchIntent as any).paymentReference,
        buyerContext
      );

      assert.ok(verifyResult.reconciliation);
      assert.strictEqual(verifyResult.reconciliation.discrepancyType, 'AMOUNT_MISMATCH');
      assert.strictEqual(verifyResult.reconciliation.expectedAmount, 2100000);
      assert.strictEqual(verifyResult.reconciliation.actualAmount, 1500000);
      assert.strictEqual(verifyResult.transaction.status, 'FAILED');

      // Order MUST NOT be marked paid!
      const checkOrder = repo.getOrder(mismatchOrderId);
      assert.strictEqual(checkOrder?.paymentStatus, 'PENDING');
    } finally {
      // Always restore standard sandbox adapter with configured test webhook secret
      providerRegistry.registerAdapter(new MadoxSandboxPaymentAdapter(TEST_WEBHOOK_SECRET));
    }
  });

  // ============================================================
  // SECTION 6: CRYPTOGRAPHIC HMAC WEBHOOK INGESTION & IDEMPOTENCY
  // ============================================================

  test('14. Webhook Security: Successfully ingests and verifies valid HMAC-SHA256 signature', async () => {
    const whOrderId = 'ord_pay_wh_003';
    repo.saveOrder({
      orderId: whOrderId,
      orderNumber: 'ORD-2026-PAY003',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_buyer_dangote',
      currency: 'NGN',
      subtotal: 1000000,
      deliveryFee: 20000,
      platformFee: 25000,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue: 1045000,
      paymentStatus: 'PENDING',
      fulfillmentStatus: 'UNFULFILLED',
      status: 'PENDING_PAYMENT',
      settlementEligible: false,
      settlementStatus: 'NOT_READY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const whIntent = await paymentService.createPaymentIntent({
      orderId: whOrderId,
      payerPartyId: 'pty_buyer_dangote',
      amount: 1045000,
      paymentMethodType: 'CARD'
    }, buyerContext);

    const ref = whIntent.intentReference || (whIntent as any).paymentReference;
    const eventPayload = {
      id: 'evt_wh_sandbox_1001',
      event: 'payment.success',
      data: {
        reference: ref,
        amount: 1045000,
        currency: 'NGN',
        status: 'SUCCEEDED'
      }
    };
    const rawPayload = JSON.stringify(eventPayload);
    const validSignature = crypto.createHmac('sha256', TEST_WEBHOOK_SECRET).update(rawPayload).digest('hex');

    const webhookResult = await paymentService.handleInboundWebhook(
      rawPayload,
      { 'x-madox-signature': validSignature }
    );

    assert.strictEqual(webhookResult.success, true);
    assert.strictEqual(webhookResult.duplicate, false);

    // Verify order was paid through webhook trigger
    const updatedOrder = repo.getOrder(whOrderId);
    assert.strictEqual(updatedOrder?.paymentStatus, 'PAID');
  });

  test('15. Webhook Security: Rejects forged webhook payload with invalid signature', async () => {
    const rawPayload = JSON.stringify({ event: 'payment.success', data: { id: 'evt_hacker_01' } });
    const forgedSignature = '1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';

    // Missing signature must be rejected before any payload processing
    await assert.rejects(
      async () => {
        await paymentService.handleInboundWebhook(rawPayload, {});
      },
      /Missing webhook signature/
    );

    await assert.rejects(
      async () => {
        await paymentService.handleInboundWebhook(
          rawPayload,
          { 'x-madox-signature': forgedSignature }
        );
      },
      /Invalid cryptographic webhook signature/
    );
  });

  test('16. Webhook Idempotency: Duplicate webhook replay recognized and ignored without second ledger debit', async () => {
    const rawPayload = JSON.stringify({
      id: 'evt_wh_sandbox_1001', // Exact same event ID from test 14
      event: 'payment.success',
      data: {
        reference: 'PAY-ANY-REF',
        amount: 1045000
      }
    });
    const validSignature = crypto.createHmac('sha256', TEST_WEBHOOK_SECRET).update(rawPayload).digest('hex');

    const replayResult = await paymentService.handleInboundWebhook(
      rawPayload,
      { 'x-madox-signature': validSignature }
    );

    assert.strictEqual(replayResult.success, true);
    assert.strictEqual(replayResult.duplicate, true);
    assert.ok(replayResult.message.includes('already processed'));
  });

  // ============================================================
  // SECTION 7: REFUND LIFECYCLE (FULL & PARTIAL)
  // ============================================================

  test('17. Partial Refund: Executes partial refund and transitions transaction to PARTIALLY_REFUNDED', async () => {
    const ref = createdPaymentIntent.intentReference || (createdPaymentIntent as any).paymentReference;
    const tx = repo.getPaymentTransactionByReference(ref);
    assert.ok(tx);

    const partialRefund = await paymentService.processRefund({
      transactionId: tx.transactionId,
      amount: 1000000,
      reason: 'Partial weight variance at buyer silos'
    }, adminContext);

    assert.strictEqual(partialRefund.amount, 1000000);
    assert.strictEqual(partialRefund.status, 'SUCCEEDED');

    const updatedTx = repo.getPaymentTransaction(tx.transactionId);
    assert.strictEqual(updatedTx?.status, 'PARTIALLY_REFUNDED');
  });

  test('18. Full Refund: Completes remaining balance, marks transaction & order REFUNDED, logs timeline event', async () => {
    const ref = createdPaymentIntent.intentReference || (createdPaymentIntent as any).paymentReference;
    const tx = repo.getPaymentTransactionByReference(ref);
    assert.ok(tx);

    const fullRefund = await paymentService.processRefund({
      transactionId: tx.transactionId,
      amount: 4275000,
      reason: 'Produce rejected upon lab test'
    }, adminContext);

    assert.strictEqual(fullRefund.amount, 4275000);

    const updatedTx = repo.getPaymentTransaction(tx.transactionId);
    assert.strictEqual(updatedTx?.status, 'REFUNDED');

    const updatedOrder = repo.getOrder(testOrderId);
    assert.strictEqual(updatedOrder?.paymentStatus, 'REFUNDED');

    const timeline = repo.getOrderTimeline(testOrderId);
    const refundEvent = timeline.find(e => e.eventType === 'REFUND_PROCESSED');
    assert.ok(refundEvent);
  });

  test('19. Refund Protection: Rejects refund exceeding transaction limit', async () => {
    const tx = repo.getPaymentTransaction('tx_baseline_01');
    assert.ok(tx);

    await assert.rejects(
      async () => {
        await paymentService.processRefund({
          transactionId: tx.transactionId,
          amount: 15000000,
          reason: 'Excess refund attempt'
        }, adminContext);
      },
      /Refund amount exceeds transaction limit/
    );
  });

  // ============================================================
  // SECTION 8: DIGITAL WALLET FUNDING INTEGRATION
  // ============================================================

  test('20. Wallet Funding: PaymentIntent with WALLET_FUNDING credits buyer digital wallet and writes ledger entry', async () => {
    const walletIntent = await paymentService.createPaymentIntent({
      payerPartyId: 'pty_buyer_dangote',
      amount: 2500000,
      purpose: 'WALLET_FUNDING',
      paymentMethodType: 'BANK_TRANSFER'
    }, buyerContext);

    const ref = walletIntent.intentReference || (walletIntent as any).paymentReference;
    const verifyResult = await paymentService.verifyPayment(ref, buyerContext);
    assert.strictEqual(verifyResult.transaction.status, 'SUCCEEDED');

    const wallet = repo.getWalletByPartyId('pty_buyer_dangote');
    assert.ok(wallet);
    assert.strictEqual(wallet.availableBalance, 2500000);

    const ledger = repo.getWalletLedger(wallet.walletId);
    const topupEntry = ledger.find(e => e.referenceId === ref);
    assert.ok(topupEntry);
    assert.strictEqual(topupEntry.entryType, 'CREDIT');
    assert.strictEqual(topupEntry.amount, 2500000);
  });

  // ============================================================
  // SECTION 9: RECONCILIATION MANAGEMENT
  // ============================================================

  test('21. Reconciliation: Admin can query flagged discrepancies and record formal resolution', async () => {
    const flagged = paymentService.listReconciliations(undefined, adminContext);
    assert.ok(flagged.length > 0, 'Should have flagged reconciliation from test 13');

    const targetRec = flagged[0];
    const resolved = paymentService.resolveReconciliation({
      reconciliationId: targetRec.reconciliationId,
      status: 'RESOLVED',
      resolutionNotes: 'Underpayment recovered via direct ledger credit from buyer.'
    }, adminContext);

    assert.strictEqual(resolved.resolutionStatus, 'RESOLVED');
    assert.strictEqual(resolved.resolvedByUserId, 'usr_admin');
  });

  // ============================================================
  // SECTION 10: RBAC SECURITY
  // ============================================================

  test('22. Security: User lacking refund permissions is denied refund execution', async () => {
    await assert.rejects(
      async () => {
        await paymentService.processRefund({
          transactionId: 'tx_baseline_01',
          amount: 50000
        }, guestContext); // guest lacks 'payments.refund'
      },
      /Access Denied/
    );
  });

  // ============================================================
  // SECTION 11: HTTP REST APIS & ENDPOINTS
  // ============================================================

  test('23. REST API: GET /api/v1/payments/dashboard returns metrics and provider health', async () => {
    const res = await makeRequest('GET', '/api/v1/payments/dashboard', undefined, {
      Cookie: 'matip_session=tok_admin'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.data.successfulVolumeNgn !== undefined);
  });

  test('24. REST API: GET /api/v1/payments/health returns provider status', async () => {
    const unauthRes = await makeRequest('GET', '/api/v1/payments/health?provider=MADOX_SANDBOX', undefined, {
      Cookie: ''
    });
    assert.strictEqual(unauthRes.status, 401);

    const nonFinanceRes = await makeRequest('GET', '/api/v1/payments/health?provider=MADOX_SANDBOX');
    assert.strictEqual(nonFinanceRes.status, 403);

    const res = await makeRequest('GET', '/api/v1/payments/health?provider=MADOX_SANDBOX', undefined, {
      Cookie: 'matip_session=tok_admin'
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.health.status, 'ACTIVE');
  });

  test('25. REST API: POST /api/v1/payments/intents creates payment intent over HTTP', async () => {
    const httpOrderId = 'ord_pay_http_001';
    repo.saveOrder({
      orderId: httpOrderId,
      orderNumber: 'ORD-2026-HTTP001',
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId: 'pty_buyer_dangote',
      currency: 'NGN',
      subtotal: 1000000,
      deliveryFee: 50000,
      platformFee: 25000,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue: 1075000,
      paymentStatus: 'PENDING',
      fulfillmentStatus: 'UNFULFILLED',
      status: 'PENDING_PAYMENT',
      settlementEligible: false,
      settlementStatus: 'NOT_READY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const res = await makeRequest('POST', '/api/v1/payments/intents', {
      orderId: httpOrderId,
      payerPartyId: 'pty_buyer_dangote',
      amount: 1075000,
      paymentMethodType: 'BANK_TRANSFER'
    }, { Cookie: 'matip_session=tok_buyer' });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.intent.orderId, httpOrderId);
    assert.strictEqual(res.data.intent.amount, 1075000);
  });

  test('26. REST API: POST /api/v1/payments/initialize returns multi-rail checkout data over HTTP', async () => {
    const intent = (await paymentService.listPaymentIntents({ orderId: 'ord_pay_http_001' }, buyerContext))[0];
    assert.ok(intent);

    const res = await makeRequest('POST', '/api/v1/payments/initialize', {
      intentId: intent.intentId,
      paymentMethodType: 'ACCOUNT_TRANSFER'
    }, { Cookie: 'matip_session=tok_buyer' });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.transferInstructions || res.data.virtualAccountDetails);
  });

  test('27. REST API: GET /api/v1/payments/verify/:reference verifies settlement over HTTP', async () => {
    const intent = (await paymentService.listPaymentIntents({ orderId: 'ord_pay_http_001' }, buyerContext))[0];
    assert.ok(intent);
    const ref = intent.intentReference || (intent as any).paymentReference;

    const res = await makeRequest('GET', `/api/v1/payments/verify/${ref}`, undefined, {
      Cookie: 'matip_session=tok_buyer'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.transaction.status, 'SUCCEEDED');
  });

  test('28. REST API: POST /api/v1/payments/webhook ingests HMAC webhook over HTTP', async () => {
    const eventPayload = {
      id: 'evt_http_webhook_999',
      event: 'payment.success',
      data: {
        reference: 'PAY-NON-EXISTENT',
        amount: 50000,
        currency: 'NGN'
      }
    };
    const rawPayload = JSON.stringify(eventPayload);
    const validSignature = crypto.createHmac('sha256', TEST_WEBHOOK_SECRET).update(rawPayload).digest('hex');

    const res = await makeRequest('POST', '/api/v1/payments/webhook', rawPayload, {
      'x-madox-signature': validSignature
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.eventId, 'evt_http_webhook_999');
  });

  test('29. REST API: GET /api/v1/payments lists transactions over HTTP', async () => {
    const res = await makeRequest('GET', '/api/v1/payments', undefined, {
      Cookie: 'matip_session=tok_admin'
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.count > 0);
  });

  // ============================================================
  // SECTION 12: HTML RESPONSIVE WEB VIEWS
  // ============================================================

  test('30. HTML Views: GET /payments renders responsive admin payment operations dashboard', async () => {
    const res = await makeRequest('GET', '/payments', undefined, {
      Cookie: 'matip_session=tok_admin'
    });

    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Authoritative Payment Gateway & Escrow') || res.data.includes('Payment Gateway'));
    assert.ok(res.data.includes('Total Processed Volume'));
    assert.ok(res.data.includes('Active Payment Providers'));
  });

  test('31. HTML Views: GET /payments/:id renders payment detail view with refund controls', async () => {
    const res = await makeRequest('GET', '/payments/tx_baseline_01', undefined, {
      Cookie: 'matip_session=tok_admin'
    });

    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('PAY-20261001-ORD1-001') || res.data.includes('Payment'));
    assert.ok(res.data.includes('Gross Payment Amount'));
    assert.ok(res.data.includes('Refund Management'));
  });

  test('32. HTML Views: GET /checkout/:orderId renders secure customer multi-rail checkout page', async () => {
    const res = await makeRequest('GET', `/checkout/${testOrderId}`, undefined, {
      Cookie: 'matip_session=tok_buyer'
    });

    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Secure Escrow Checkout'));
    assert.ok(res.data.includes('Direct Bank Transfer (Instant)'));
    assert.ok(res.data.includes('Dynamic Virtual Account'));
    assert.ok(res.data.includes('Debit / Credit Card'));
    assert.ok(res.data.includes('Escrow Protection Active'));
  });

  test('33. Teardown server', async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    assert.ok(true);
  });
});
