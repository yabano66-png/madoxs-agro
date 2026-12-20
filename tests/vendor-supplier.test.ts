import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { VendorSupplierService } from '../src/services/vendor-supplier-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { Order } from '../src/types/entities.ts';

describe('MATIP Module 18 — Vendor & Supplier Panel', () => {
  const repo = new MatipRepository();
  const vsService = new VendorSupplierService(repo);

  let supplierContext: AuthContext;
  let buyerContext: AuthContext;
  let listingId: string;
  let orderId: string;

  test('setup test environment', () => {
    supplierContext = {
      user: {
        userId: 'usr_sup',
        personId: 'per_sup',
        partyId: 'pty_sup',
        isIdentityVerified: true,
        identityVerification: { status: 'VERIFIED', verified: true, verifiedAt: new Date().toISOString() }
      } as any,
      party: { partyId: 'pty_sup', legalName: 'AgriSupply Ltd', kycStatus: 'VERIFIED', kycTier: 'TIER_2_GOVT_ID' } as any,
      session: { token: 'tok_sup', userId: 'usr_sup', partyId: 'pty_sup', roles: ['SUPPLIER'] } as any,
      roles: ['SUPPLIER'],
      organization: { organizationId: 'pty_sup', role: 'MANAGER' } as any
    };

    buyerContext = {
      user: { userId: 'usr_buy', personId: 'per_buy', partyId: 'pty_buy' } as any,
      party: { partyId: 'pty_buy', legalName: 'Mega Foods' } as any,
      session: { token: 'tok_buy', userId: 'usr_buy', partyId: 'pty_buy', roles: ['BUYER'] } as any,
      roles: ['BUYER'],
      organization: { organizationId: 'pty_buy', role: 'EXECUTIVE' } as any
    };

    repo.saveCommodityMaster({
      commodityCode: 'MZ_01',
      commonName: 'White Maize',
    } as any);

    // Mock an order
    const o: Order = {
      orderId: 'ord_123',
      orderNumber: 'ORD-123',
      buyerPartyId: 'pty_buy',
      sellerPartyId: 'pty_sup', // Belongs to supplier
      totalOrderValue: 500000,
      currency: 'NGN',
      status: 'CONFIRMED',
      createdAt: new Date().toISOString()
    };
    (repo as any).orders = new Map<string, Order>();
    (repo as any).orders.set(o.orderId, o);
    orderId = o.orderId;
  });

  test('A. should allow authorized supplier to create a marketplace listing', () => {
    const listing = vsService.createListing({
      listingType: 'SPOT_SELL',
      commodityCode: 'MZ_01',
      availableQuantityMt: 10,
      unitPrice: 200000,
      currency: 'NGN',
      deliveryTerms: 'EX_WAREHOUSE',
      stateProvince: 'Kano'
    }, supplierContext);

    assert.ok(listing.listingId);
    assert.strictEqual(listing.status, 'ACTIVE');
    assert.strictEqual(listing.sellerPartyId, 'pty_sup');
    listingId = listing.listingId;
  });

  test('B. should prevent buyer from creating listing via vendor panel', () => {
    assert.throws(() => {
      vsService.createListing({
        listingType: 'SPOT_SELL',
        commodityCode: 'MZ_01',
        availableQuantityMt: 10,
        unitPrice: 200000,
        currency: 'NGN',
        deliveryTerms: 'EX_WAREHOUSE',
        stateProvince: 'Kano'
      }, buyerContext);
    }, /Access Denied/);
  });

  test('C. should allow vendor to update order fulfillment status', () => {
    const order = vsService.updateOrderStatus(orderId, 'IN_FULFILMENT', supplierContext);
    assert.strictEqual(order.status, 'IN_FULFILMENT');
  });

  test('D. should prevent vendor from updating orders belonging to someone else', () => {
    // Modify context to simulate a different vendor
    const otherVendorContext = { ...supplierContext, user: { ...supplierContext.user, partyId: 'pty_other' }, organization: { organizationId: 'pty_other' } as any };
    assert.throws(() => {
      vsService.updateOrderStatus(orderId, 'DELIVERED', otherVendorContext);
    }, /Access Denied/);
  });

  test('E. should render vendor dashboard with scoped data', () => {
    const dashboard = vsService.getVendorDashboard(supplierContext);
    assert.strictEqual(dashboard.activeListingsCount, 1);
    assert.strictEqual(dashboard.pendingOrdersCount, 0); // we moved it to IN_FULFILMENT
    assert.strictEqual(dashboard.inProgressOrdersCount, 1);
    assert.strictEqual(dashboard.totalSalesValue, 0); // Not completed yet
    assert.strictEqual(dashboard.recentListings.length, 1);
    assert.strictEqual(dashboard.recentListings[0].listingId, listingId);
  });
});
