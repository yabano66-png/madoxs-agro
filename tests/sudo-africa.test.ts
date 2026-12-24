/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 28 — Sudo Africa Integration Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Verifies the Sudo Africa payment provider adapter, official API contract,
 * environment separation, NUBAN collection accounts, authoritative server-side
 * settlement verification, HMAC-SHA256 webhook ingestion, idempotency,
 * fund transfers, refunds, RBAC, REST API routes, and admin dashboard rendering.
 */

import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { OrderService } from '../src/services/order-service.ts';
import { PaymentService } from '../src/services/payment-service.ts';
import { PaymentProviderRegistry } from '../src/services/payment-provider-adapter.ts';
import { SudoAfricaPaymentAdapter } from '../src/services/sudo-africa-adapter.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { Order, PaymentIntent, PaymentTransaction } from '../src/types/entities.ts';

describe('MATIP Module 28 — Sudo Africa Payment Integration', { concurrency: 1 }, () => {
  let repo: MatipRepository;
  let authzService: AuthorizationService;
  let orderService: OrderService;
  let paymentService: PaymentService;
  let providerRegistry: PaymentProviderRegistry;
  let sudoAdapter: SudoAfricaPaymentAdapter;

  let adminContext: AuthContext;
  let buyerContext: AuthContext;
  let guestContext: AuthContext;

  let server: http.Server;
  let serverPort: number;

  let testOrder: Order;
  let testOrderId: string;
  let createdPaymentIntent: PaymentIntent;
  const SUDO_TEST_WEBHOOK_SECRET = 'sudo_test_webhook_secret_2026';

  function makeRequest(
    method: string,
    path: string,
    body?: any,
    headers: Record<string, string> = {}
  ): Promise<{ status: number; data: any; headers: http.IncomingHttpHeaders }> {
    return new Promise((resolve, reject) => {
      const reqHeaders: Record<string, string> = { ...headers };
      let payload: string | undefined;

      if (body) {
        payload = typeof body === 'string' ? body : JSON.stringify(body);
        if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
        reqHeaders['Content-Length'] = Buffer.byteLength(payload).toString();
      }

      const req = http.request(
        {
          host: '127.0.0.1',
          port: serverPort,
          path,
          method,
          headers: reqHeaders
        },
        (res) => {
          let resBody = '';
          res.on('data', chunk => { resBody += chunk; });
          res.on('end', () => {
            let parsedData: any = resBody;
            try {
              parsedData = JSON.parse(resBody);
            } catch {
              // HTML or raw string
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

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    orderService = new OrderService(repo);
    providerRegistry = PaymentProviderRegistry.getInstance();
    sudoAdapter = new SudoAfricaPaymentAdapter({
      apiKey: 'sudo_sbx_sec_madox_test_key_2026',
      environment: 'sandbox',
      webhookSecret: SUDO_TEST_WEBHOOK_SECRET,
      useLiveNetwork: false
    });
    providerRegistry.registerAdapter(sudoAdapter);
    paymentService = new PaymentService(repo, providerRegistry);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Seed Parties
    repo.saveParty({
      partyId: 'pty_buyer_sudo_01',
      partyType: 'ORGANIZATION',
      legalName: 'AgroAllied Processors Ltd',
      phoneNumber: '+2348033333333',
      emailAddress: 'finance@agroallied.ng',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_vendor_sudo_01',
      partyType: 'FARMER_COOPERATIVE',
      legalName: 'Zaria Grain Producers Union',
      phoneNumber: '+2348044444444',
      emailAddress: 'coop@zariagrains.org',
      status: 'ACTIVE'
    });

    // 2. Seed Users
    repo.saveUser({
      userId: 'usr_admin_finance',
      partyId: 'pty_madox_treasury',
      email: 'finance@madox.com',
      phoneNumber: '+2348000000002',
      passwordHash: 'hash_admin',
      roles: ['MADOX_ADMIN'],
      isEmailVerified: true,
      isPhoneVerified: true,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_buyer_sudo',
      partyId: 'pty_buyer_sudo_01',
      email: 'buyer@agroallied.ng',
      phoneNumber: '+2348033333333',
      passwordHash: 'hash_buyer',
      roles: ['BUYER'],
      isEmailVerified: true,
      isPhoneVerified: true,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_guest_sudo',
      partyId: 'pty_guest_01',
      email: 'guest@random.ng',
      phoneNumber: '+2348099999999',
      passwordHash: 'hash_guest',
      roles: ['GUEST'],
      isEmailVerified: false,
      isPhoneVerified: false,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    });

    // 3. Seed Sessions / Auth Contexts
    repo.saveSession({
      token: 'tok_admin_sudo',
      userId: 'usr_admin_finance',
      partyId: 'pty_madox_treasury',
      roles: ['MADOX_ADMIN'] as any,
      expiresAt,
      createdAt: now,
      lastActivityAt: now,
      isRevoked: false
    });

    repo.saveSession({
      token: 'tok_buyer_sudo',
      userId: 'usr_buyer_sudo',
      partyId: 'pty_buyer_sudo_01',
      roles: ['BUYER'] as any,
      expiresAt,
      createdAt: now,
      lastActivityAt: now,
      isRevoked: false
    });

    repo.saveSession({
      token: 'tok_guest_sudo',
      userId: 'usr_guest_sudo',
      partyId: 'pty_guest_01',
      roles: ['GUEST'] as any,
      expiresAt,
      createdAt: now,
      lastActivityAt: now,
      isRevoked: false
    });

    adminContext = {
      user: {
        userId: 'usr_admin_finance',
        partyId: 'pty_madox_treasury',
        email: 'finance@madox.com',
        phoneNumber: '+2348000000002',
        roles: ['MADOX_ADMIN'],
        status: 'ACTIVE'
      },
      roles: ['MADOX_ADMIN'],
      permissions: ['payments:read', 'payments:write', 'payments:admin', 'orders:read', 'orders:write']
    };

    buyerContext = {
      user: {
        userId: 'usr_buyer_sudo',
        partyId: 'pty_buyer_sudo_01',
        email: 'buyer@agroallied.ng',
        phoneNumber: '+2348033333333',
        roles: ['BUYER'],
        status: 'ACTIVE'
      },
      roles: ['BUYER'],
      permissions: ['payments:read', 'payments:write', 'orders:read']
    };

    guestContext = {
      user: {
        userId: 'usr_guest_sudo',
        partyId: 'pty_guest_01',
        email: 'guest@random.ng',
        phoneNumber: '+2348099999999',
        roles: ['GUEST'],
        status: 'ACTIVE'
      },
      roles: ['GUEST'],
      permissions: []
    };

    // 4. Seed Test Order
    testOrderId = 'ord_sudo_test_01';
    testOrder = {
      orderId: testOrderId,
      orderNumber: 'ORD-SUDO-2026-001',
      buyerPartyId: 'pty_buyer_sudo_01',
      vendorPartyId: 'pty_vendor_sudo_01',
      items: [
        {
          orderItemId: 'item_sudo_01',
          commodityId: 'cmd_soybeans_01',
          commodityName: 'Soybeans (Grade 1 Export Quality)',
          quantity: 25,
          unitOfMeasure: 'MT',
          unitPrice: 380000,
          totalPrice: 9500000
        }
      ],
      subtotal: 9500000,
      deliveryFee: 300000,
      platformFee: 95000,
      taxAmount: 0,
      totalOrderValue: 9895000,
      currency: 'NGN',
      status: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID',
      fulfillmentStatus: 'UNFULFILLED',
      deliveryStatus: 'PENDING',
      deliveryMethod: 'DELIVERY',
      shippingAddress: {
        street: '45 Industrial Estate',
        city: 'Kaduna',
        stateProvince: 'Kaduna',
        postalCode: '800001',
        country: 'Nigeria'
      },
      createdAt: now,
      updatedAt: now
    };
    repo.saveOrder(testOrder);

    // 5. Start HTTP Server for integration & REST tests
    server = createServer(repo);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        serverPort = addr.port;
        resolve();
      });
    });
  });

  // ============================================================
  // 1. ADAPTER ARCHITECTURE & CAPABILITY MATRIX
  // ============================================================

  test('1. Sudo Adapter: Initializes with sandbox defaults and fails closed without a configured webhook secret', () => {
    const adapter = new SudoAfricaPaymentAdapter();
    assert.strictEqual(adapter.providerName, 'SUDO_AFRICA');
    assert.strictEqual(adapter.getEnvironment(), 'sandbox');
    assert.strictEqual(adapter.getBaseUrl(), 'https://api.sandbox.sudo.cards');
    assert.strictEqual(adapter.getVaultId(), 'we0dsa28s');

    const config = adapter.getConfig();
    assert.strictEqual(config.hasApiKey, false, 'No hardcoded default API key may ship');
    assert.strictEqual(config.hasWebhookSecret, false, 'No hardcoded default webhook secret may ship');
    assert.strictEqual((config as any).apiKey, undefined, 'API key must not be exposed in public config');
    assert.strictEqual((config as any).webhookSecret, undefined, 'Webhook secret must not be exposed in public config');

    // Signature generation and verification fail closed when no secret is configured.
    assert.throws(() => adapter.generateWebhookSignature('{"event":"test"}'), /not configured/);
    assert.strictEqual(adapter.verifyWebhookSignature('{"event":"test"}', 'deadbeef'), false);

    // Credential-dependent methods fail closed without explicit configuration.
    assert.throws(
      () => (adapter as any).validateCredentials(),
      /not configured/
    );

    // Explicit configuration enables verification without exposing the secret.
    const configured = new SudoAfricaPaymentAdapter({
      apiKey: 'explicit_test_api_key_2026',
      webhookSecret: SUDO_TEST_WEBHOOK_SECRET
    });
    assert.strictEqual(configured.getConfig().hasApiKey, true);
    assert.strictEqual(configured.getConfig().hasWebhookSecret, true);
    assert.strictEqual((configured.getConfig() as any).apiKey, undefined);
    assert.strictEqual((configured.getConfig() as any).webhookSecret, undefined);
  });

  test('2. Sudo Adapter: Correctly selects production base URL and Vault ID when environment is production', () => {
    const prodAdapter = new SudoAfricaPaymentAdapter({
      environment: 'production',
      apiKey: 'live_sec_prod_key_999'
    });
    assert.strictEqual(prodAdapter.getEnvironment(), 'production');
    assert.strictEqual(prodAdapter.getBaseUrl(), 'https://api.sudo.africa');
    assert.strictEqual(prodAdapter.getVaultId(), 'vdl2xefo5');
  });

  test('3. Capability Matrix: Matches official Sudo Africa documented capabilities', () => {
    const caps = sudoAdapter.capabilities;
    assert.strictEqual(caps.supportsCollection, true, 'Supports collection via dedicated virtual accounts');
    assert.strictEqual(caps.supportsCard, true, 'Supports card operations / Vault ID');
    assert.strictEqual(caps.supportsBankTransfer, true, 'Supports bank transfer / NIP');
    assert.strictEqual(caps.supportsVirtualAccounts, true, 'Supports virtual accounts');
    assert.strictEqual(caps.supportsTransfer, true, 'Supports transfers via POST /accounts/transfer');
    assert.strictEqual(caps.supportsPayout, true, 'Supports payouts');
    assert.strictEqual(caps.supportsRefund, true, 'Supports refund / reversal workflows');
    assert.strictEqual(caps.supportsPartialRefund, false, 'Does not claim native partial collection refunds');
    assert.strictEqual(caps.supportsMobileMoney, false, 'Does not claim unsupported mobile money');
    assert.strictEqual(caps.supportsWebhookSignatureVerification, true, 'Supports webhook verification');
  });

  test('4. Provider Registry: Resolves SUDO_AFRICA adapter and lists both registered adapters', () => {
    const resolved = providerRegistry.getAdapter('SUDO_AFRICA');
    assert.strictEqual(resolved.providerName, 'SUDO_AFRICA');

    const caseInsensitive = providerRegistry.getAdapter('sudo_africa');
    assert.strictEqual(caseInsensitive.providerName, 'SUDO_AFRICA');

    const adapters = providerRegistry.listAdapters();
    assert.ok(adapters.some(a => a.providerName === 'MADOX_SANDBOX'));
    assert.ok(adapters.some(a => a.providerName === 'SUDO_AFRICA'));
  });

  test('5. Health Check: Reports active status, latency, and operational mode', async () => {
    const health = await sudoAdapter.checkHealth();
    assert.strictEqual(health.providerName, 'SUDO_AFRICA');
    assert.strictEqual(health.status, 'ACTIVE');
    assert.ok(health.latencyMs! >= 0);
    assert.ok(health.successRatePct! >= 99);
    assert.ok(health.notes?.includes('Vault ID: we0dsa28s'));
  });

  // ============================================================
  // 2. PAYMENT INTENT & DEDICATED NUBAN COLLECTION ACCOUNTS
  // ============================================================

  test('6. Sudo Adapter createIntent: Provisions dedicated NUBAN virtual account for order', async () => {
    const intentRes = await sudoAdapter.createIntent({
      amount: testOrder.totalOrderValue,
      currency: testOrder.currency,
      reference: 'PAY-SUDO-001',
      payerPartyId: testOrder.buyerPartyId,
      payerName: 'AgroAllied Processors Ltd',
      description: 'Soybeans Purchase Order ORD-SUDO-2026-001'
    });

    assert.ok(intentRes.providerReference.startsWith('sudo_acc_PAY-SUDO-001'));
    assert.ok(intentRes.checkoutUrl?.includes('provider=SUDO_AFRICA'));
    assert.ok(intentRes.expiresAt);
    assert.ok(intentRes.feeEstimate > 0);
    assert.strictEqual(intentRes.rawResponse?.provider, 'SUDO_AFRICA');
    assert.strictEqual(intentRes.rawResponse?.bankName, 'Wema Bank (Sudo Africa Partner)');
    assert.strictEqual(intentRes.rawResponse?.accountNumber?.length, 10);
  });

  test('7. PaymentService: Creates authoritative PaymentIntent using SUDO_AFRICA provider', async () => {
    createdPaymentIntent = await paymentService.createPaymentIntent(
      {
        orderId: testOrderId,
        payerPartyId: testOrder.buyerPartyId,
        amount: testOrder.totalOrderValue,
        currency: 'NGN',
        paymentMethodType: 'BANK_TRANSFER',
        provider: 'SUDO_AFRICA',
        idempotencyKey: 'idem_sudo_order_001',
        customerName: 'AgroAllied Processors Ltd',
        customerEmail: 'finance@agroallied.ng'
      },
      buyerContext
    );

    assert.ok(createdPaymentIntent.intentId);
    assert.strictEqual(createdPaymentIntent.selectedProvider, 'SUDO_AFRICA');
    assert.strictEqual(createdPaymentIntent.status, 'CREATED');
    assert.strictEqual(createdPaymentIntent.amount, testOrder.totalOrderValue);
    assert.ok(createdPaymentIntent.providerReference?.startsWith('sudo_acc_'));
  });

  test('8. Anti-Tampering: Rejects PaymentIntent when client attempts to tamper with order amount', async () => {
    await assert.rejects(
      async () => {
        await paymentService.createPaymentIntent(
          {
            orderId: testOrderId,
            payerPartyId: testOrder.buyerPartyId,
            amount: 50000, // Tampered amount (real total is 9,895,000)
            currency: 'NGN',
            provider: 'SUDO_AFRICA',
            idempotencyKey: 'idem_tampered_sudo'
          },
          buyerContext
        );
      },
      /Payment amount mismatch/i
    );
  });

  test('9. Idempotency: Re-submitting identical idempotency key returns existing PaymentIntent', async () => {
    const replay = await paymentService.createPaymentIntent(
      {
        orderId: testOrderId,
        payerPartyId: testOrder.buyerPartyId,
        amount: testOrder.totalOrderValue,
        currency: 'NGN',
        provider: 'SUDO_AFRICA',
        idempotencyKey: 'idem_sudo_order_001'
      },
      buyerContext
    );

    assert.strictEqual(replay.intentId, createdPaymentIntent.intentId);
    assert.strictEqual(replay.providerReference, createdPaymentIntent.providerReference);
  });

  // ============================================================
  // 3. CHECKOUT INITIALIZATION & MULTI-RAIL PAYMENT INSTRUCTIONS
  // ============================================================

  test('10. Multi-Rail: initializePayment returns dedicated NUBAN transfer instructions', async () => {
    const initRes = await paymentService.initializePayment(
      {
        intentId: createdPaymentIntent.intentId,
        paymentMethodType: 'BANK_TRANSFER'
      },
      buyerContext
    );

    assert.strictEqual(initRes.intent.status, 'REQUIRES_ACTION');
    assert.strictEqual(initRes.actionRequired?.actionType, 'DISPLAY_TRANSFER_INSTRUCTIONS');
    assert.ok(initRes.actionRequired?.transferDetails?.accountNumber);
    assert.strictEqual(initRes.actionRequired?.transferDetails?.bankName, 'Wema Bank (Sudo Africa Partner)');
    assert.ok(initRes.actionRequired?.instructions?.includes('Sudo virtual account'));
  });

  test('11. Multi-Rail: initializePayment with CARD returns Sudo Card checkout URL with Vault ID', async () => {
    const cardInit = await sudoAdapter.initializePayment({
      intent: createdPaymentIntent,
      paymentMethod: 'CARD'
    });

    assert.strictEqual(cardInit.status, 'PROCESSING');
    assert.strictEqual(cardInit.actionRequired?.actionType, 'REDIRECT');
    assert.ok(cardInit.actionRequired?.redirectUrl?.includes('checkout.sudo.cards'));
    assert.ok(cardInit.actionRequired?.redirectUrl?.includes('vault=we0dsa28s'));
  });

  // ============================================================
  // 4. AUTHORITATIVE SERVER-SIDE SETTLEMENT VERIFICATION
  // ============================================================

  test('12. Authoritative Verification: Confirms Sudo NIP settlement, marks Order PAID, and writes timeline', async () => {
    // 1. Simulate inbound credit to Sudo account
    sudoAdapter.simulateInboundCredit(
      createdPaymentIntent.providerReference!,
      createdPaymentIntent.amount,
      { status: 'COMPLETED' }
    );

    // 2. Perform authoritative verification via PaymentService
    const verification = await paymentService.verifyPayment(
      createdPaymentIntent.intentReference,
      buyerContext
    );

    assert.strictEqual(verification.intent.status, 'SUCCEEDED');
    assert.strictEqual(verification.transaction.status, 'SUCCEEDED');
    assert.strictEqual(verification.transaction.provider, 'SUDO_AFRICA');
    assert.strictEqual(verification.transaction.amount, testOrder.totalOrderValue);
    assert.strictEqual(verification.order?.paymentStatus, 'PAID');
    assert.strictEqual(verification.order?.status, 'CONFIRMED');

    // Verify order timeline recorded payment confirmation
    const timeline = repo.getOrderTimeline(testOrderId);
    assert.ok(timeline.some(e => e.eventType === 'PAYMENT_CONFIRMED' && e.description.includes('SUDO_AFRICA')));
  });

  test('13. Reconciliation Discrepancy: Flags AMOUNT_MISMATCH if Sudo settles differing amount', async () => {
    // Seed new order for discrepancy test
    const mismatchOrderId = 'ord_sudo_mismatch_01';
    const mismatchOrder: Order = {
      ...testOrder,
      orderId: mismatchOrderId,
      orderNumber: 'ORD-SUDO-MISMATCH-001',
      totalOrderValue: 5000000,
      status: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID'
    };
    repo.saveOrder(mismatchOrder);

    const mismatchIntent = await paymentService.createPaymentIntent(
      {
        orderId: mismatchOrderId,
        payerPartyId: testOrder.buyerPartyId,
        amount: 5000000,
        currency: 'NGN',
        provider: 'SUDO_AFRICA',
        idempotencyKey: 'idem_sudo_mismatch_01'
      },
      buyerContext
    );

    // Simulate partial/mismatched deposit (received 4,000,000 instead of 5,000,000)
    sudoAdapter.simulateInboundCredit(
      mismatchIntent.providerReference!,
      4000000, // Shortfall
      { status: 'COMPLETED' }
    );

    const result = await paymentService.verifyPayment(mismatchIntent.intentReference, buyerContext);
    assert.strictEqual(result.intent.status, 'FAILED');
    assert.strictEqual(result.transaction.status, 'FAILED');
    assert.ok(result.reconciliation, 'Reconciliation record must be generated');
    assert.strictEqual(result.reconciliation?.discrepancyType, 'AMOUNT_MISMATCH');
    assert.strictEqual(result.reconciliation?.expectedAmount, 5000000);
    assert.strictEqual(result.reconciliation?.actualAmount, 4000000);

    // Ensure order is NOT marked as paid!
    const reloadedOrder = repo.getOrder(mismatchOrderId);
    assert.strictEqual(reloadedOrder?.paymentStatus, 'UNPAID');
  });

  // ============================================================
  // 5. WEBHOOK SECURITY & CRYPTOGRAPHIC HMAC VERIFICATION
  // ============================================================

  test('14. Webhook Security: Successfully verifies Sudo HMAC signature using x-sudo-signature', () => {
    const rawPayload = JSON.stringify({
      event: 'transaction.created',
      data: {
        _id: 'tx_sudo_webhook_01',
        amount: 9895000,
        currency: 'NGN',
        status: 'completed',
        type: 'CREDIT',
        reference: 'sudo_acc_test_ref'
      }
    });

    const validSignature = sudoAdapter.generateWebhookSignature(rawPayload);
    const isValid = sudoAdapter.verifyWebhookSignature(rawPayload, validSignature);
    assert.strictEqual(isValid, true);
  });

  test('15. Webhook Security: Rejects raw shared secrets and Bearer tokens (HMAC-SHA256 only)', () => {
    const rawPayload = JSON.stringify({ event: 'transaction.created' });
    const rawSecret = SUDO_TEST_WEBHOOK_SECRET;
    assert.strictEqual(sudoAdapter.verifyWebhookSignature(rawPayload, rawSecret), false);
    assert.strictEqual(sudoAdapter.verifyWebhookSignature(rawPayload, `Bearer ${rawSecret}`), false);
    assert.strictEqual(sudoAdapter.verifyWebhookSignature(rawPayload, 'Bearer sudo_whsec_madox_agri_2026_key'), false);
  });

  test('16. Webhook Security: Rejects forged webhook payload with invalid signature', () => {
    const rawPayload = JSON.stringify({ event: 'transaction.created', amount: 1000000 });
    const forgedSignature = 'f0e1d2c3b4a5968778695a4b3c2d1e0f0e1d2c3b4a5968778695a4b3c2d1e0f';
    const isValid = sudoAdapter.verifyWebhookSignature(rawPayload, forgedSignature);
    assert.strictEqual(isValid, false);
  });

  test('17. Webhook Ingestion: Automatically verifies payment upon receiving transaction.created', async () => {
    // Setup new order and intent
    const webhookOrderId = 'ord_sudo_hook_01';
    const hookOrder: Order = {
      ...testOrder,
      orderId: webhookOrderId,
      orderNumber: 'ORD-SUDO-HOOK-001',
      totalOrderValue: 2500000,
      status: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID'
    };
    repo.saveOrder(hookOrder);

    const hookIntent = await paymentService.createPaymentIntent(
      {
        orderId: webhookOrderId,
        payerPartyId: testOrder.buyerPartyId,
        amount: 2500000,
        currency: 'NGN',
        provider: 'SUDO_AFRICA',
        idempotencyKey: 'idem_sudo_hook_01'
      },
      buyerContext
    );

    // Simulate Sudo account credit
    sudoAdapter.simulateInboundCredit(hookIntent.providerReference!, 2500000);

    const webhookEventId = `sudo_evt_hook_${Date.now()}`;
    const payload = JSON.stringify({
      id: webhookEventId,
      event: 'transaction.created',
      data: {
        _id: `tx_${Date.now()}`,
        amount: 2500000,
        currency: 'NGN',
        status: 'completed',
        type: 'CREDIT',
        channel: 'NIP_TRANSFER',
        reference: hookIntent.providerReference
      }
    });

    const signature = sudoAdapter.generateWebhookSignature(payload);
    const result = await paymentService.handleInboundWebhook(
      payload,
      { 'x-sudo-signature': signature },
      'SUDO_AFRICA'
    );

    assert.strictEqual(result.success, true);
    assert.strictEqual(result.duplicate, false);

    // Check order is confirmed
    const updatedOrder = repo.getOrder(webhookOrderId);
    assert.strictEqual(updatedOrder?.paymentStatus, 'PAID');
    assert.strictEqual(updatedOrder?.status, 'CONFIRMED');
  });

  test('18. Webhook Idempotency: Replayed Sudo webhook is safely ignored without duplicate processing', async () => {
    const payload = JSON.stringify({
      id: 'sudo_evt_duplicate_test',
      event: 'transaction.created',
      data: {
        amount: 1000000,
        status: 'completed',
        reference: 'sudo_ref_duplicate'
      }
    });

    const signature = sudoAdapter.generateWebhookSignature(payload);

    // First delivery
    const firstDelivery = await paymentService.handleInboundWebhook(
      payload,
      { 'x-sudo-signature': signature },
      'SUDO_AFRICA'
    );
    assert.strictEqual(firstDelivery.duplicate, false);

    // Replay delivery
    const replayDelivery = await paymentService.handleInboundWebhook(
      payload,
      { 'x-sudo-signature': signature },
      'SUDO_AFRICA'
    );
    assert.strictEqual(replayDelivery.duplicate, true);
    assert.ok(replayDelivery.message.includes('already processed'));
  });

  // ============================================================
  // 6. REFUNDS & DISPUTES
  // ============================================================

  test('19. Refunds: Executes transaction reversal/refund through Sudo adapter', async () => {
    const tx = repo.listPaymentTransactions().find(t => t.orderId === testOrderId && t.status === 'SUCCEEDED');
    assert.ok(tx, 'Succeeded transaction should exist for testOrder');

    const refund = await paymentService.processRefund(
      {
        transactionId: tx.transactionId,
        amount: 1000000,
        reason: 'Customer requested inspection discount'
      },
      adminContext
    );

    assert.strictEqual(refund.status, 'SUCCEEDED');
    assert.strictEqual(refund.amount, 1000000);
    assert.ok(refund.providerRefundId?.startsWith('sudo_ref_'));

    const updatedTx = repo.getPaymentTransaction(tx.transactionId);
    assert.strictEqual(updatedTx?.status, 'PARTIALLY_REFUNDED');
  });

  test('20. Refunds: Rejects refund with zero or negative amount', async () => {
    await assert.rejects(
      async () => {
        await sudoAdapter.processRefund({
          providerTransactionId: 'sudo_tx_001',
          amount: 0,
          currency: 'NGN',
          reason: 'Invalid zero refund'
        });
      },
      /greater than zero/i
    );
  });

  // ============================================================
  // 7. SUDO TRANSFERS & PAYOUTS (POST /accounts/transfer)
  // ============================================================

  test('21. Sudo Fund Transfer: Successfully executes outbound NIP transfer/payout', async () => {
    const transferRes = await sudoAdapter.transferFunds({
      debitAccountId: 'acc_madox_treasury_sudo',
      beneficiaryBankCode: '058', // GTBank
      beneficiaryAccountNumber: '0123456789',
      beneficiaryAccountName: 'Zaria Grain Producers Union',
      amount: 4500000,
      currency: 'NGN',
      narration: 'Vendor Escrow Settlement ORD-SUDO-2026-001',
      paymentReference: 'TRF-SETTLE-001'
    });

    assert.strictEqual(transferRes.status, 'COMPLETED');
    assert.strictEqual(transferRes.amount, 4500000);
    assert.strictEqual(transferRes.currency, 'NGN');
    assert.strictEqual(transferRes.channel, 'NIP');
    assert.ok(transferRes._id.startsWith('tf_'));
    assert.strictEqual(transferRes.reference, 'TRF-SETTLE-001');
  });

  test('22. Sudo Fund Transfer: Rejects transfer with missing beneficiary details', async () => {
    await assert.rejects(
      async () => {
        await sudoAdapter.transferFunds({
          debitAccountId: 'acc_treasury',
          beneficiaryBankCode: '',
          beneficiaryAccountNumber: '',
          amount: 100000,
          currency: 'NGN',
          narration: 'Incomplete transfer'
        });
      },
      /Missing required transfer fields/i
    );
  });

  // ============================================================
  // 8. DIGITAL WALLET TOP-UP INTEGRATION
  // ============================================================

  test('23. Wallet Funding: WALLET_FUNDING intent via Sudo credits buyer wallet and ledger', async () => {
    const walletIntent = await paymentService.createPaymentIntent(
      {
        payerPartyId: testOrder.buyerPartyId,
        amount: 1500000,
        currency: 'NGN',
        purpose: 'WALLET_FUNDING',
        provider: 'SUDO_AFRICA',
        idempotencyKey: 'idem_sudo_wallet_topup_01'
      },
      buyerContext
    );

    // Simulate NIP payment
    sudoAdapter.simulateInboundCredit(walletIntent.providerReference!, 1500000);

    const verifyRes = await paymentService.verifyPayment(walletIntent.intentReference, buyerContext);
    assert.strictEqual(verifyRes.transaction.status, 'SUCCEEDED');

    // Check buyer's wallet was credited
    const wallet = repo.getWalletByPartyId(testOrder.buyerPartyId);
    assert.ok(wallet);
    assert.ok(wallet.availableBalance >= 1500000);

    // Check wallet ledger entry exists
    const ledger = repo.getWalletLedger(wallet.walletId);
    assert.ok(ledger.some(l => l.entryType === 'CREDIT' && l.amount === 1500000 && l.referenceId === walletIntent.intentReference));
  });

  // ============================================================
  // 9. SECURITY, RBAC & PERMISSIONS
  // ============================================================

  test('24. Security: Guest user without permissions is denied refund processing', async () => {
    const tx = repo.listPaymentTransactions()[0];
    await assert.rejects(
      async () => {
        await paymentService.processRefund(
          {
            transactionId: tx.transactionId,
            amount: 50000,
            reason: 'Unauthorized refund'
          },
          guestContext
        );
      },
      /Access Denied/i
    );
  });

  test('25. Security: Cross-buyer access is blocked for payment verification', async () => {
    // Another party's user trying to verify dangote's payment
    const otherBuyerContext: AuthContext = {
      user: {
        userId: 'usr_other_buyer',
        partyId: 'pty_other_org',
        roles: ['BUYER'],
        status: 'ACTIVE'
      },
      roles: ['BUYER'],
      permissions: ['payments:read']
    };

    await assert.rejects(
      async () => {
        await paymentService.verifyPayment(createdPaymentIntent.intentReference, otherBuyerContext);
      },
      /Access Denied/i
    );
  });

  // ============================================================
  // 10. REST API HTTP ENDPOINTS
  // ============================================================

  let freshHttpIntentId: string;

  test('26. REST API: POST /api/v1/payments/intents creates Sudo payment intent over HTTP', async () => {
    const httpOrderId = 'ord_sudo_http_fresh_01';
    repo.saveOrder({
      orderId: httpOrderId,
      orderNumber: 'ORD-SUDO-HTTP-001',
      buyerPartyId: testOrder.buyerPartyId,
      vendorPartyId: testOrder.vendorPartyId,
      items: testOrder.items,
      subtotal: 1000000,
      deliveryFee: 50000,
      platformFee: 10000,
      totalOrderValue: 1060000,
      currency: 'NGN',
      status: 'PENDING_PAYMENT',
      paymentStatus: 'UNPAID',
      fulfillmentStatus: 'UNFULFILLED',
      deliveryStatus: 'PENDING',
      deliveryMethod: 'DELIVERY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const res = await makeRequest(
      'POST',
      '/api/v1/payments/intents',
      {
        orderId: httpOrderId,
        payerPartyId: testOrder.buyerPartyId,
        amount: 1060000,
        currency: 'NGN',
        provider: 'SUDO_AFRICA',
        idempotencyKey: `idem_http_sudo_${Date.now()}`
      },
      { Cookie: 'matip_session=tok_buyer_sudo' }
    );

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.intent.selectedProvider, 'SUDO_AFRICA');
    assert.ok(res.data.intent.providerReference?.startsWith('sudo_acc_'));
    freshHttpIntentId = res.data.intent.intentId;
  });

  test('27. REST API: POST /api/v1/payments/initialize returns transfer instructions over HTTP', async () => {
    const res = await makeRequest(
      'POST',
      '/api/v1/payments/initialize',
      {
        intentId: freshHttpIntentId,
        paymentMethodType: 'BANK_TRANSFER'
      },
      { Cookie: 'matip_session=tok_buyer_sudo' }
    );

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.intent.status, 'REQUIRES_ACTION');
    assert.strictEqual(res.data.actionRequired?.actionType, 'DISPLAY_TRANSFER_INSTRUCTIONS');
  });

  test('28. REST API: GET /api/v1/payments/health?provider=SUDO_AFRICA returns health over authenticated HTTP', async () => {
    const unauthenticated = await makeRequest('GET', '/api/v1/payments/health?provider=SUDO_AFRICA');
    assert.strictEqual(unauthenticated.status, 401);

    const res = await makeRequest(
      'GET',
      '/api/v1/payments/health?provider=SUDO_AFRICA',
      undefined,
      { Cookie: 'matip_session=tok_admin_sudo' }
    );

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.health.providerName, 'SUDO_AFRICA');
    assert.strictEqual(res.data.health.status, 'ACTIVE');
  });

  test('29. REST API: POST /api/v1/payments/webhooks/sudo ingests webhook with x-sudo-signature', async () => {
    const payload = JSON.stringify({
      id: `sudo_http_whk_${Date.now()}`,
      event: 'transaction.created',
      data: {
        amount: 500000,
        currency: 'NGN',
        status: 'completed',
        reference: 'sudo_http_test_ref'
      }
    });

    const signature = sudoAdapter.generateWebhookSignature(payload);
    const res = await makeRequest(
      'POST',
      '/api/v1/payments/webhooks/sudo',
      payload,
      { 'x-sudo-signature': signature }
    );

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.duplicate, false);
  });

  test('30. REST API: POST /api/v1/payments/webhooks/sudo rejects forged webhook with 401', async () => {
    const payload = JSON.stringify({ event: 'transaction.created' });
    const res = await makeRequest(
      'POST',
      '/api/v1/payments/webhooks/sudo',
      payload,
      { 'x-sudo-signature': 'invalid_forged_sig' }
    );

    assert.strictEqual(res.status, 401);
    assert.strictEqual(res.data.success, false);
    assert.ok(res.data.error?.includes('signature'));
  });

  // ============================================================
  // 11. HTML VIEWS & ADMIN PAYMENT OPERATIONS DASHBOARD
  // ============================================================

  test('31. HTML Views: GET /payments renders Admin Dashboard with SUDO_AFRICA in active providers', async () => {
    const res = await makeRequest(
      'GET',
      '/payments',
      undefined,
      { Cookie: 'matip_session=tok_admin_sudo' }
    );

    assert.strictEqual(res.status, 200);
    const html = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
    assert.ok(html.includes('Active Payment Providers &amp; Adapters') || html.includes('Active Payment Providers'));
    assert.ok(html.includes('SUDO_AFRICA'), 'Dashboard must list SUDO_AFRICA provider card');
    assert.ok(html.includes('MADOX_SANDBOX'), 'Dashboard must list MADOX_SANDBOX provider card');
  });

  test('32. HTML Views: GET /payments/:id renders detail view with Sudo provider badge', async () => {
    const tx = repo.listPaymentTransactions().find(t => t.provider === 'SUDO_AFRICA');
    assert.ok(tx, 'Sudo Africa transaction should exist');

    const res = await makeRequest(
      'GET',
      `/payments/${tx.transactionId}`,
      undefined,
      { Cookie: 'matip_session=tok_admin_sudo' }
    );

    assert.strictEqual(res.status, 200);
    const html = typeof res.data === 'string' ? res.data : JSON.stringify(res.data);
    assert.ok(html.includes('Provider: SUDO_AFRICA'));
    assert.ok(html.includes(tx.transactionReference));
  });

  test('33. Teardown server', async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    assert.ok(true);
  });
});
