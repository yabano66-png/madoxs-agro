import { test, describe } from 'node:test';
import assert from 'node:assert';
import { createHmac } from 'node:crypto';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { BuyerCustomerService } from '../src/services/buyer-customer-service.ts';
import { renderCustomerCheckoutView } from '../src/ui/views/payment-views.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { MarketplaceListing } from '../src/types/entities.ts';

describe('MATIP Module 19 — Buyer & Customer Panel', () => {
  const repo = new MatipRepository();
  const webhookSecret = 'buyer_customer_test_webhook_secret_2026';
  const bcService = new BuyerCustomerService(repo, webhookSecret);
  const signWebhook = (rawPayload: string) =>
    createHmac('sha256', webhookSecret).update(rawPayload).digest('hex');

  let buyerContext: AuthContext;
  let supplierContext: AuthContext;
  let listingId: string;
  let orderId: string;
  let intentId: string;

  test('setup test environment', () => {
    buyerContext = {
      user: { userId: 'usr_buy', personId: 'per_buy', partyId: 'pty_buy' } as any,
      party: { partyId: 'pty_buy', legalName: 'Mega Foods' } as any,
      session: { token: 'tok_buy', userId: 'usr_buy', partyId: 'pty_buy', roles: ['BUYER'] } as any,
      roles: ['BUYER'],
      organization: { organizationId: 'pty_buy', role: 'EXECUTIVE' } as any
    };

    supplierContext = {
      user: { userId: 'usr_sup', personId: 'per_sup', partyId: 'pty_sup' } as any,
      party: { partyId: 'pty_sup', legalName: 'AgriSupply Ltd' } as any,
      session: { token: 'tok_sup', userId: 'usr_sup', partyId: 'pty_sup', roles: ['SUPPLIER'] } as any,
      roles: ['SUPPLIER'],
      organization: { organizationId: 'pty_sup', role: 'MANAGER' } as any
    };

    // Pre-create a listing
    const lst: MarketplaceListing = {
      listingId: 'lst_123',
      sellerPartyId: 'pty_sup',
      listingType: 'SPOT_SELL',
      commodityCode: 'MZ_01',
      availableQuantityMt: 100,
      unitPrice: 300000,
      currency: 'NGN',
      deliveryTerms: 'EX_WAREHOUSE',
      stateProvince: 'Kano',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    (repo as any).marketplaceListings = new Map<string, MarketplaceListing>();
    (repo as any).marketplaceListings.set(lst.listingId, lst);
    listingId = lst.listingId;
  });

  test('A. should allow authorized buyer to execute checkout and create order', () => {
    const { order, paymentIntent } = bcService.checkout(listingId, 20, buyerContext);
    
    assert.ok(order.orderId);
    assert.strictEqual(order.buyerPartyId, 'pty_buy');
    assert.strictEqual(order.subtotal, 6000000);
    assert.strictEqual(order.deliveryFee, 0);
    assert.strictEqual(order.platformFee, 0);
    assert.strictEqual(order.totalOrderValue, 6000000); // 20 * 300,000
    assert.strictEqual(order.status, 'DRAFT');

    // Verify customer checkout view renders cleanly without undefined.toLocaleString() crash
    const checkoutHtml = renderCustomerCheckoutView(order, paymentIntent, {
      fullName: 'Mega Foods Buyer',
      activeRole: 'BUYER'
    });
    assert.ok(checkoutHtml.includes('Complete Your Order Payment'));
    assert.ok(checkoutHtml.includes('6,000,000.00'));

    assert.ok(paymentIntent.intentId);
    assert.strictEqual(paymentIntent.amount, 6000000);
    assert.strictEqual(paymentIntent.status, 'CREATED');

    orderId = order.orderId;
    intentId = paymentIntent.intentId;

    // Check inventory reduced
    const listing = (repo as any).marketplaceListings.get(listingId);
    assert.strictEqual(listing.availableQuantityMt, 80);
  });

  test('B. should prevent checkout if requested quantity exceeds availability', () => {
    assert.throws(() => {
      bcService.checkout(listingId, 100, buyerContext); // Only 80 left
    }, /Insufficient quantity available/);
  });

  test('C. rejects unsigned/forged payment webhooks and confirms order on valid HMAC signature', () => {
    const rawPayload = JSON.stringify({ intentId, status: 'SUCCEEDED' });

    // Missing signature, forged signature, and unconfigured secret must all fail closed.
    assert.throws(
      () => bcService.processPaymentWebhook(intentId, 'SUCCEEDED'),
      /Unauthorized webhook/
    );
    assert.throws(
      () => bcService.processPaymentWebhook(intentId, 'SUCCEEDED', rawPayload, 'forged-signature'),
      /Unauthorized webhook/
    );
    const unconfiguredService = new BuyerCustomerService(repo);
    assert.throws(
      () => unconfiguredService.processPaymentWebhook(intentId, 'SUCCEEDED', rawPayload, signWebhook(rawPayload)),
      /Unauthorized webhook/
    );

    const order = bcService.processPaymentWebhook(
      intentId,
      'SUCCEEDED',
      rawPayload,
      signWebhook(rawPayload)
    );
    assert.strictEqual(order.status, 'CONFIRMED');
    
    const intent = (repo as any).paymentIntents.get(intentId);
    assert.strictEqual(intent.status, 'SUCCEEDED');
  });

  test('D. should handle failed payment webhook, cancel order and restore stock', () => {
    // Create new checkout
    const { order, paymentIntent } = bcService.checkout(listingId, 10, buyerContext);
    assert.strictEqual(order.status, 'DRAFT');
    
    const listingBeforeFail = (repo as any).marketplaceListings.get(listingId);
    assert.strictEqual(listingBeforeFail.availableQuantityMt, 70); // 80 - 10

    const rawPayload = JSON.stringify({ intentId: paymentIntent.intentId, status: 'FAILED' });
    const updatedOrder = bcService.processPaymentWebhook(
      paymentIntent.intentId,
      'FAILED',
      rawPayload,
      signWebhook(rawPayload)
    );
    assert.strictEqual(updatedOrder.status, 'CANCELLED');

    const listingAfterFail = (repo as any).marketplaceListings.get(listingId);
    assert.strictEqual(listingAfterFail.availableQuantityMt, 80); // Restored
  });

  test('E. should fetch buyer dashboard aggregates correctly', () => {
    const dashboard = bcService.getBuyerDashboard(buyerContext);
    
    // We have 1 confirmed order from test C, 1 cancelled from D
    assert.strictEqual(dashboard.pendingOrdersCount, 1);
    assert.strictEqual(dashboard.completedOrdersCount, 0); // Not fulfilled yet
    assert.strictEqual(dashboard.totalSpent, 0);
    assert.strictEqual(dashboard.availableListings.length, 1);
    assert.strictEqual(dashboard.availableListings[0].availableQuantityMt, 80);
  });
});

