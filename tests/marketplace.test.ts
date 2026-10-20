import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { MarketplaceService } from '../src/services/marketplace-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { MarketplaceListing } from '../src/types/entities.ts';

describe('MATIP Module 20 — Commodity Marketplace', () => {
  const repo = new MatipRepository();
  const mkService = new MarketplaceService(repo);

  let buyerContext: AuthContext;
  let listing1Id: string;
  let listing2Id: string;

  test('setup test environment', () => {
    buyerContext = {
      user: { userId: 'usr_buy', personId: 'per_buy', partyId: 'pty_buy' } as any,
      party: { partyId: 'pty_buy', legalName: 'Mega Foods' } as any,
      session: { token: 'tok_buy', userId: 'usr_buy', partyId: 'pty_buy', roles: ['BUYER'] } as any,
      roles: ['BUYER'],
      organization: { organizationId: 'pty_buy', role: 'EXECUTIVE' } as any
    };

    // Pre-create 2 listings from different vendors
    const lst1: MarketplaceListing = {
      listingId: 'lst_101',
      sellerPartyId: 'pty_vendor_A',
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
    
    const lst2: MarketplaceListing = {
      listingId: 'lst_102',
      sellerPartyId: 'pty_vendor_B',
      listingType: 'SPOT_SELL',
      commodityCode: 'SY_01',
      availableQuantityMt: 50,
      unitPrice: 500000,
      currency: 'NGN',
      deliveryTerms: 'EX_WAREHOUSE',
      stateProvince: 'Kaduna',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    
    (repo as any).marketplaceListings = new Map<string, MarketplaceListing>();
    (repo as any).marketplaceListings.set(lst1.listingId, lst1);
    (repo as any).marketplaceListings.set(lst2.listingId, lst2);
    
    listing1Id = lst1.listingId;
    listing2Id = lst2.listingId;
  });

  test('A. should filter listings correctly in search', () => {
    const all = mkService.searchListings(buyerContext, {});
    assert.strictEqual(all.length, 2);

    const filtered = mkService.searchListings(buyerContext, { commodityCode: 'SY_01' });
    assert.strictEqual(filtered.length, 1);
    assert.strictEqual(filtered[0].listingId, listing2Id);
  });

  test('B. should allow buyer to add items to cart', () => {
    mkService.addToCart(buyerContext, listing1Id, 10);
    const cart = mkService.addToCart(buyerContext, listing2Id, 5);

    assert.strictEqual(cart.items.length, 2);
    assert.strictEqual(cart.items[0].quantityMt, 10);
    assert.strictEqual(cart.items[1].quantityMt, 5);
  });

  test('C. should prevent adding more quantity than available to cart', () => {
    assert.throws(() => {
      mkService.addToCart(buyerContext, listing1Id, 100); // Already have 10, total 110 > 100
    }, /Total requested quantity exceeds available stock/);
  });

  test('D. should execute multi-vendor checkout, generating separate orders', () => {
    const { orders, paymentIntents } = mkService.checkoutCart(buyerContext);
    
    // 2 vendors = 2 orders
    assert.strictEqual(orders.length, 2);
    assert.strictEqual(paymentIntents.length, 2);

    const orderA = orders.find(o => o.sellerPartyId === 'pty_vendor_A');
    assert.ok(orderA);
    assert.strictEqual(orderA.totalOrderValue, 3000000); // 10 * 300k

    const orderB = orders.find(o => o.sellerPartyId === 'pty_vendor_B');
    assert.ok(orderB);
    assert.strictEqual(orderB.totalOrderValue, 2500000); // 5 * 500k

    // Cart should be empty
    const cart = mkService.getCart(buyerContext);
    assert.strictEqual(cart.items.length, 0);

    // Stock should be reduced
    const l1 = (repo as any).marketplaceListings.get(listing1Id);
    assert.strictEqual(l1.availableQuantityMt, 90);
    
    const l2 = (repo as any).marketplaceListings.get(listing2Id);
    assert.strictEqual(l2.availableQuantityMt, 45);
  });
});
