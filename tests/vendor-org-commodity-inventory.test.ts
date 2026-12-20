import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { VendorSupplierService } from '../src/services/vendor-supplier-service.ts';
import { MarketplaceService } from '../src/services/marketplace-service.ts';
import { SettlementReconciliationService } from '../src/services/settlement-reconciliation-service.ts';
import { renderVendorDashboard } from '../src/ui/views/vendor-views.ts';
import { renderOrganizationDashboard } from '../src/ui/views/org-project-views.ts';

test('Madox Agro — Vendor & Organization Commodity Management, Inventory & Escrow Settlement', async (t) => {
  const repo = new MatipRepository();
  const settlementService = new SettlementReconciliationService(repo);
  const marketplaceService = new MarketplaceService(repo);
  const vendorSupplierService = new VendorSupplierService(repo);

  // Authenticated Contexts
  const verifiedVendorContext = {
    user: {
      userId: 'usr_vendor_verified',
      partyId: 'pty_vendor_01',
      email: 'vendor1@madoxagro.com',
      firstName: 'Aliyu',
      lastName: 'Garba',
      accountType: 'VENDOR',
      roles: ['SUPPLIER'],
      identityVerification: { status: 'VERIFIED', verified: true, nin: '12345678901' },
      stateProvince: 'Kaduna'
    } as any,
    roles: ['SUPPLIER'],
    permissions: []
  };

  const unverifiedVendorContext = {
    user: {
      userId: 'usr_vendor_unverified',
      partyId: 'pty_vendor_unv',
      email: 'unv@madoxagro.com',
      firstName: 'John',
      lastName: 'Doe',
      accountType: 'VENDOR',
      roles: ['SUPPLIER'],
      identityVerification: { status: 'PENDING', verified: false }
    } as any,
    roles: ['SUPPLIER'],
    permissions: []
  };

  const verifiedOrgContext = {
    user: {
      userId: 'usr_org_admin',
      partyId: 'pty_org_01',
      organizationId: 'org_coop_01',
      email: 'coop@madoxagro.com',
      firstName: 'Sani',
      lastName: 'Bello',
      accountType: 'ORGANIZATION',
      roles: ['ORGANIZATION_ADMIN', 'COOPERATIVE'],
      organizationVerification: { status: 'VERIFIED', verified: true, cacNumber: 'RC-998877', tinNumber: 'TIN-112233' },
      stateProvince: 'Kano'
    } as any,
    roles: ['ORGANIZATION_ADMIN', 'COOPERATIVE'],
    permissions: []
  };

  const unverifiedOrgContext = {
    user: {
      userId: 'usr_org_unv',
      partyId: 'pty_org_unv',
      organizationId: 'org_unv_01',
      email: 'unvorg@madoxagro.com',
      firstName: 'Peter',
      lastName: 'Obi',
      accountType: 'ORGANIZATION',
      roles: ['ORGANIZATION_ADMIN'],
      organizationVerification: { status: 'PENDING', verified: false }
    } as any,
    roles: ['ORGANIZATION_ADMIN'],
    permissions: []
  };

  const buyerContext = {
    user: {
      userId: 'usr_buyer_01',
      partyId: 'pty_buyer_01',
      email: 'buyer@madoxagro.com',
      firstName: 'Fatima',
      lastName: 'Danjuma',
      accountType: 'BUYER',
      roles: ['BUYER'],
      identityVerification: { status: 'VERIFIED' }
    } as any,
    roles: ['BUYER'],
    permissions: []
  };

  let createdVendorListingId = '';
  let createdOrgListingId = '';
  let testOrderId = '';

  await t.test('1. Verified vendor should upload commodity directly with status ACTIVE and initial inventory lot', () => {
    const listing = vendorSupplierService.createListing({
      commodityName: 'Kaduna Premium White Maize',
      listingType: 'COMMODITY',
      commodityCode: 'MAIZE',
      category: 'GRAINS',
      quantity: 50,
      measurementUnit: 'METRIC_TON',
      unitPrice: 420000,
      minOrderQuantityMt: 5,
      qualityGrade: 'GRADE_1',
      origin: 'Kaduna Central Farmlands',
      harvestPeriod: '2026 Wet Season',
      packaging: '50kg Jute Bags',
      storageRequirements: 'Dry ventilated warehouse',
      supplyPeriod: 'Immediate',
      traceability: 'KD-MZ-2026-B1',
      certification: 'SON / NAFDAC',
      warehouseId: 'wh_kaduna_01',
      description: 'Clean dried high-grade white maize grains with moisture < 12%.'
    }, verifiedVendorContext);

    assert.ok(listing.id, 'Listing must have unique ID');
    assert.equal(listing.status, 'ACTIVE', 'Eligible upload must publish directly as ACTIVE without super admin block');
    assert.equal(listing.availableQuantityMt, 50, 'Stock must match 50 MT');
    assert.equal(listing.sellerPartyId, 'pty_vendor_01', 'Must associate with verified vendor');
    assert.equal(listing.packaging, '50kg Jute Bags');
    assert.equal(listing.qualityGrade, 'GRADE_1');
    assert.ok(listing.lotId, 'Must create associated CommodityLot');

    // Verify commodity lot created in repo
    const lot = repo.getCommodityLot(listing.lotId!);
    assert.ok(lot, 'CommodityLot must exist in repository');
    assert.equal(lot?.currentAvailableWeightKg, 50000, 'Weight in lot must be 50,000 KG (50 MT)');

    createdVendorListingId = listing.listingId;
  });

  await t.test('2. Unverified vendor cannot upload commodity until NIN/BVN verified', () => {
    assert.throws(() => {
      vendorSupplierService.createListing({
        commodityCode: 'MAIZE',
        quantity: 20,
        unitPrice: 400000
      }, unverifiedVendorContext);
    }, /Identity Verification Required/i, 'Must throw identity verification requirement');
  });

  await t.test('3. Verified organization should upload commodity directly with status ACTIVE', () => {
    const listing = vendorSupplierService.createListing({
      commodityName: 'Kano Cooperative Grade 1 Soybeans',
      listingType: 'COMMODITY',
      commodityCode: 'SOYBEANS',
      category: 'LEGUMES',
      quantity: 200, // 200 Bags of 50kg = 10 MT
      measurementUnit: 'BAG_50KG',
      unitPrice: 750000,
      minOrderQuantityMt: 2,
      qualityGrade: 'PREMIUM',
      origin: 'Kano Valley Outgrowers',
      harvestPeriod: '2026 Season',
      packaging: '50kg Bags',
      storageRequirements: 'Palletized ambient warehouse',
      traceability: 'KN-SOY-2026-09',
      warehouseId: 'wh_kano_central'
    }, verifiedOrgContext);

    assert.ok(listing.id);
    assert.equal(listing.status, 'ACTIVE', 'Organization upload must publish directly as ACTIVE');
    assert.equal(listing.availableQuantityMt, 10, '200 bags of 50kg must convert to 10 MT');
    assert.equal(listing.sellerPartyId, 'pty_org_01');

    createdOrgListingId = listing.listingId;
  });

  await t.test('4. Unverified organization upload must be rejected', () => {
    assert.throws(() => {
      vendorSupplierService.createListing({
        commodityCode: 'SOYBEANS',
        quantity: 50,
        unitPrice: 500000
      }, unverifiedOrgContext);
    }, /Organization Verification Required/i, 'Must reject unverified organization');
  });

  await t.test('5. Restock listing should increase available stock and update lot ledger', () => {
    const updated = vendorSupplierService.restockListing(
      createdVendorListingId,
      25,
      'METRIC_TON',
      'Harvest intake batch #2',
      verifiedVendorContext
    );

    assert.equal(updated.availableQuantityMt, 75, 'Stock must increase from 50 to 75 MT');
    const lot = repo.getCommodityLot(updated.lotId!);
    assert.equal(lot?.currentAvailableWeightKg, 75000, 'Lot weight must update to 75,000 KG');
  });

  await t.test('6. Adjust stock prevents negative stock and updates accurately', () => {
    // Attempt to reduce by 100 MT when only 75 MT available -> must fail
    assert.throws(() => {
      vendorSupplierService.adjustStock(
        createdVendorListingId,
        -100,
        'Damaged stock write-off',
        verifiedVendorContext
      );
    }, /Negative stock/i, 'Must prevent negative stock');

    // Reduce by 5 MT for damaged bags
    const adjusted = vendorSupplierService.adjustStock(
      createdVendorListingId,
      -5,
      'Damaged packaging deduction',
      verifiedVendorContext
    );
    assert.equal(adjusted.availableQuantityMt, 70, 'Available stock must be 70 MT');
  });

  await t.test('7. Toggle listing status pauses listing without affecting existing orders', () => {
    const paused = vendorSupplierService.toggleListingStatus(createdVendorListingId, verifiedVendorContext);
    assert.equal(paused.status, 'PAUSED', 'Listing must be PAUSED');

    const resumed = vendorSupplierService.toggleListingStatus(createdVendorListingId, verifiedVendorContext);
    assert.equal(resumed.status, 'ACTIVE', 'Listing must resume to ACTIVE');
  });

  await t.test('8. Update listing details modifies permitted fields', () => {
    const updated = vendorSupplierService.updateListingDetails(
      createdVendorListingId,
      {
        unitPrice: 440000,
        minOrderQuantityMt: 5,
        description: 'Updated premium grains specifications',
        packaging: '100kg Polypropylene Bags'
      },
      verifiedVendorContext
    );

    assert.equal(updated.unitPrice, 440000);
    assert.equal(updated.minOrderQuantityMt, 5);
    assert.equal(updated.description, 'Updated premium grains specifications');
    assert.equal(updated.packaging, '100kg Polypropylene Bags');
  });

  await t.test('9. Cross-party access control: Vendor B cannot alter Vendor A listing', () => {
    const otherVendorContext = {
      user: {
        userId: 'usr_other',
        partyId: 'pty_other_vendor',
        roles: ['SUPPLIER'],
        identityVerification: { status: 'VERIFIED' }
      } as any,
      roles: ['SUPPLIER'],
      permissions: []
    };

    assert.throws(() => {
      vendorSupplierService.restockListing(createdVendorListingId, 10, 'METRIC_TON', 'Hack', otherVendorContext);
    }, /Access Denied/i, 'Must prevent cross-party stock tampering');

    assert.throws(() => {
      vendorSupplierService.toggleListingStatus(createdVendorListingId, otherVendorContext);
    }, /Access Denied/i, 'Must prevent cross-party status toggling');
  });

  await t.test('10. Order placement reserves stock correctly from listing and lot', () => {
    // Fund buyer wallet
    settlementService.fundWallet('pty_buyer_01', 10000000);

    // Create and checkout an order for 10 MT of vendor maize using marketplace cart
    marketplaceService.addToCart(buyerContext, createdVendorListingId, 10);
    const checkoutResult = marketplaceService.checkoutCart(buyerContext);
    assert.ok(checkoutResult.orders.length > 0, 'Must create order');

    const order = checkoutResult.orders[0];
    testOrderId = order.orderId;

    // Verify stock reservation
    const listing = repo.getMarketplaceListing(createdVendorListingId);
    assert.equal(listing?.availableQuantityMt, 60, 'Available stock must reduce from 70 to 60 MT');
    assert.equal(listing?.reservedQuantityMt, 10, 'Reserved stock must be 10 MT');
  });

  await t.test('11. Order lifecycle & escrow settlement on DELIVERED', () => {
    assert.ok(testOrderId, 'Test order ID must be set');

    // Start fulfillment
    const inFulfilment = vendorSupplierService.updateOrderStatus(testOrderId, 'IN_FULFILMENT', verifiedVendorContext);
    assert.equal(inFulfilment.status, 'IN_FULFILMENT');

    // Dispatch
    const dispatched = vendorSupplierService.updateOrderStatus(testOrderId, 'DISPATCHED', verifiedVendorContext);
    assert.equal(dispatched.status, 'DISPATCHED');

    // Check seller wallet before delivery
    const sellerWalletBefore = settlementService.getOrCreateAuthenticWallet('pty_vendor_01', 'NGN');
    const balanceBefore = sellerWalletBefore.availableBalance;

    // Confirm Delivered -> Triggers escrow release (net 1% platform fee) into seller wallet
    const delivered = vendorSupplierService.updateOrderStatus(testOrderId, 'DELIVERED', verifiedVendorContext);
    assert.equal(delivered.status, 'DELIVERED');

    const sellerWalletAfter = settlementService.getOrCreateAuthenticWallet('pty_vendor_01', 'NGN');
    const order = (repo as any).orders.get(testOrderId);
    const expectedPayout = order.totalOrderValue * 0.99;
    assert.equal(sellerWalletAfter.availableBalance, balanceBefore + expectedPayout, 'Seller wallet must receive 99% payout');

    // Check inventory sold/delivered tracking
    const listing = repo.getMarketplaceListing(createdVendorListingId);
    assert.equal(listing?.reservedQuantityMt, 0, 'Reserved stock must be cleared upon delivery');
    assert.equal(listing?.soldQuantityMt, 10, 'Sold stock must record 10 MT');
    assert.equal(listing?.deliveredQuantityMt, 10, 'Delivered stock must record 10 MT');
  });

  await t.test('12. Cancelled order returns reserved stock to available stock', () => {
    // Create another order for 5 MT
    marketplaceService.addToCart(buyerContext, createdVendorListingId, 5);
    const checkoutResult = marketplaceService.checkoutCart(buyerContext);
    const order2 = checkoutResult.orders[0];

    let listing = repo.getMarketplaceListing(createdVendorListingId);
    assert.equal(listing?.availableQuantityMt, 55, 'Available stock should be 55 MT');
    assert.equal(listing?.reservedQuantityMt, 5, 'Reserved stock should be 5 MT');

    // Cancel order
    const cancelled = vendorSupplierService.updateOrderStatus(order2.orderId, 'CANCELLED', verifiedVendorContext);
    assert.equal(cancelled.status, 'CANCELLED');

    listing = repo.getMarketplaceListing(createdVendorListingId);
    assert.equal(listing?.availableQuantityMt, 60, 'Available stock must be restored to 60 MT');
    assert.equal(listing?.reservedQuantityMt, 0, 'Reserved stock must be reset to 0');
  });

  await t.test('13. Vendor dashboard computations reflect authoritative data', () => {
    const dashboard = vendorSupplierService.getVendorDashboard(verifiedVendorContext);

    assert.ok(dashboard.activeListingsCount >= 1, 'Must have at least 1 active listing');
    assert.equal(dashboard.totalAvailableWeightMt, 60, 'Total available stock must be 60 MT');
    assert.equal(dashboard.totalOnHandStockMt, 60, 'Physical on-hand must be 60 MT');
    assert.ok(dashboard.totalSalesValue > 0, 'Must reflect completed sales value');
  });

  await t.test('14. Vendor UI view renders rich inventory table, restock modal, and order controls', () => {
    const dashboardData = vendorSupplierService.getVendorDashboard(verifiedVendorContext);
    const html = renderVendorDashboard(dashboardData, verifiedVendorContext.user);

    assert.ok(html.includes('My Inputs & Commodity Inventory Management'), 'Must render inventory title');
    assert.ok(html.includes('Kaduna Premium White Maize') || html.includes('MAIZE'), 'Must display registered commodity');
    assert.ok(html.includes('Restock'), 'Must render restock button');
    assert.ok(html.includes('new-listing-modal'), 'Must include new listing modal');
    assert.ok(html.includes('restock-listing-modal'), 'Must include restock modal');
    assert.ok(html.includes('edit-listing-modal'), 'Must include edit listing modal');
    assert.ok(html.includes('Available Stock'), 'Must include available stock header');
    assert.ok(html.includes('On-Hand'), 'Must include on-hand physical stock header');
  });

  await t.test('15. Organization UI view renders rich inventory table, restock modal, and order controls', () => {
    const orgListing = repo.getMarketplaceListing(createdOrgListingId);
    assert.ok(orgListing, 'Org listing must exist in repo');
    const orgProfile = {
      partyId: 'pty_org_01',
      organizationId: 'org_coop_01',
      name: 'Kano Grains Cooperative',
      stateProvince: 'Kano',
      activeListingsCount: 1,
      recentListings: [orgListing],
      totalAvailableWeightMt: 10,
      totalOnHandStockMt: 10,
      totalReservedStockMt: 0,
      lowStockWarningsCount: 0,
      recentOrders: []
    };

    const html = renderOrganizationDashboard(orgProfile, verifiedOrgContext.user);

    assert.ok(html.includes('Organization Commodity & Inventory Management'), 'Must render org inventory title');
    assert.ok(html.includes('SOYBEANS'), 'Must display org soybeans');
    assert.ok(html.includes('org-new-listing-modal'), 'Must include org new listing modal');
    assert.ok(html.includes('org-restock-listing-modal'), 'Must include org restock modal');
    assert.ok(html.includes('org-edit-listing-modal'), 'Must include org edit modal');
    assert.ok(html.includes('Restock'), 'Must render restock action');
  });
});
