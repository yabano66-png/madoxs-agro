import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import type { Server } from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { WarehouseService } from '../src/services/warehouse-service.ts';
import type { RoleCode } from '../src/types/entities.ts';

describe('MAIP Phase 2 — Operational Features Integration & Repair Verification', () => {
  const repo = new MatipRepository();
  const authService = new AuthService(repo);
  const warehouseService = new WarehouseService(repo);
  const treasuryPartyId = 'pty_madox_treasury';

  let server: Server;
  let baseUrl = '';

  // Tokens and IDs
  let adminToken = '';
  let orgAdminToken = '';
  let buyerToken = '';
  let vendorAToken = '';
  let vendorBToken = '';
  let procurementToken = '';
  let warehouseToken = '';
  let fieldOfficerToken = '';
  let farmerToken = '';

  let orgId = '';
  let projectId = '';
  let vendorAPartyId = '';
  let vendorBPartyId = '';
  let farmerPartyId = '';
  let participantId = '';
  let farmId = '';
  let fieldId = '';
  let cropCycleId = '';
  let warehouse1Id = '';
  let warehouse2Id = '';
  let lotAId = '';
  let lotBId = '';
  let listingAId = '';
  let listingBId = '';
  let visitId = '';

  async function registerAndLogin(input: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: RoleCode;
    extraRoles?: RoleCode[];
    organizationId?: string;
  }) {
    const password = 'TestPassword2026!';
    const reg = await authService.register(
      {
        firstName: input.firstName,
        lastName: input.lastName,
        email: input.email,
        phoneNumber: input.phone,
        password,
        confirmPassword: password,
        initialRole: input.role,
        termsAccepted: true
      },
      { allowPrivileged: true }
    );
    const otp = repo.getLatestOtpForUser(reg.user.userId);
    if (otp) authService.verifyOtp(reg.user.userId, otp.code);

    const user = repo.getUser(reg.user.userId)!;
    user.onboardingCompleted = true;
    user.onboardingStep = 'COMPLETED';
    if (input.organizationId) {
      (user as any).organizationId = input.organizationId;
    }
    repo.saveUser(user);

    const party = repo.getParty(reg.party.partyId)!;
    if (input.extraRoles?.length) {
      party.roles = Array.from(new Set([input.role, ...input.extraRoles]));
    }
    party.kycStatus = 'VERIFIED';
    if (input.organizationId) {
      party.parentOrganizationId = input.organizationId;
    }
    repo.saveParty(party);

    const loginRes = authService.login(input.email, password);
    return {
      token: loginRes.session.token,
      user: reg.user,
      party
    };
  }

  async function apiRequest(
    method: string,
    path: string,
    token?: string,
    body?: unknown
  ): Promise<{ status: number; data: any; text: string }> {
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const text = await res.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
    return { status: res.status, data, text };
  }

  before(async () => {
    repo.saveParty({
      partyId: treasuryPartyId,
      partyType: 'ORGANIZATION',
      legalName: 'Madox Treasury',
      phoneNumber: '+2349000000000',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['MADOX_ADMIN'],
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Seed Commodity Master
    repo.saveCommodityMaster({
      commodityCode: 'SOYBEANS',
      commonName: 'Yellow Soybeans',
      standardMoisturePct: 10,
      maxAcceptableMoisturePct: 12,
      maxAcceptableForeignMatterPct: 2,
      foreignMatterPenaltyRate: 1.5,
      pricingUnit: 'MT'
    });
    repo.saveCommodityMaster({
      commodityCode: 'MAIZE',
      commonName: 'White Maize',
      standardMoisturePct: 12,
      maxAcceptableMoisturePct: 14,
      maxAcceptableForeignMatterPct: 2,
      foreignMatterPenaltyRate: 1.2,
      pricingUnit: 'MT'
    });

    const admin = await registerAndLogin({
      firstName: 'Super',
      lastName: 'Admin',
      email: 'p2_admin@madox.com',
      phone: '+2348100000001',
      role: 'MADOX_ADMIN'
    });
    adminToken = admin.token;

    const orgAdmin = await registerAndLogin({
      firstName: 'Amina',
      lastName: 'OrgAdmin',
      email: 'p2_orgadmin@madox.com',
      phone: '+2348100000002',
      role: 'ORGANIZATION_ADMIN',
      extraRoles: ['PROGRAMME_MANAGER']
    });
    orgAdminToken = orgAdmin.token;

    const org = await authService.createOrganizationOnboarding(orgAdmin.user.userId, {
      legalName: 'Kaduna Grain Cooperative',
      orgType: 'COOPERATIVE',
      registrationNumber: 'RC-KD-9988',
      country: 'Nigeria',
      stateProvince: 'Kaduna'
    });
    orgId = org.organization.organizationId;

    // Re-login orgAdmin so session picks up organization context
    const orgAdminRelogin = authService.login('p2_orgadmin@madox.com', 'TestPassword2026!');
    orgAdminToken = orgAdminRelogin.session.token;

    const buyer = await registerAndLogin({
      firstName: 'Tunde',
      lastName: 'Buyer',
      email: 'p2_buyer@madox.com',
      phone: '+2348100000003',
      role: 'BUYER'
    });
    buyerToken = buyer.token;

    const vendorA = await registerAndLogin({
      firstName: 'Grace',
      lastName: 'VendorA',
      email: 'p2_vendora@madox.com',
      phone: '+2348100000004',
      role: 'SUPPLIER'
    });
    vendorAToken = vendorA.token;
    vendorAPartyId = vendorA.party.partyId;

    const vendorB = await registerAndLogin({
      firstName: 'Musa',
      lastName: 'VendorB',
      email: 'p2_vendorb@madox.com',
      phone: '+2348100000005',
      role: 'SUPPLIER'
    });
    vendorBToken = vendorB.token;
    vendorBPartyId = vendorB.party.partyId;

    const procurement = await registerAndLogin({
      firstName: 'Sani',
      lastName: 'Procurement',
      email: 'p2_proc@madox.com',
      phone: '+2348100000006',
      role: 'PROCUREMENT_OFFICER',
      extraRoles: ['PROGRAMME_MANAGER'],
      organizationId: orgId
    });
    procurementToken = procurement.token;

    const whManager = await registerAndLogin({
      firstName: 'Bala',
      lastName: 'Warehouse',
      email: 'p2_warehouse@madox.com',
      phone: '+2348100000007',
      role: 'WAREHOUSEMAN',
      extraRoles: ['PROGRAMME_MANAGER'],
      organizationId: orgId
    });
    warehouseToken = whManager.token;

    const fieldOfficer = await registerAndLogin({
      firstName: 'Lawal',
      lastName: 'FieldOfficer',
      email: 'p2_field@madox.com',
      phone: '+2348100000008',
      role: 'FIELD_OFFICER',
      organizationId: orgId
    });
    fieldOfficerToken = fieldOfficer.token;
    repo.saveFieldOfficer({
      officerId: fieldOfficer.user.userId,
      userId: fieldOfficer.user.userId,
      partyId: fieldOfficer.party.partyId,
      assignedOrganizationId: orgId,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const farmer = await registerAndLogin({
      firstName: 'Ibrahim',
      lastName: 'Farmer',
      email: 'p2_farmer@madox.com',
      phone: '+2348100000009',
      role: 'FARMER',
      organizationId: orgId
    });
    farmerToken = farmer.token;
    farmerPartyId = farmer.party.partyId;

    // Seed 2 Warehouses & Lot Stock for Marketplace/Warehouse testing
    const adminCtx = {
      user: admin.user,
      party: admin.party,
      session: { token: adminToken, userId: admin.user.userId, partyId: admin.party.partyId, roles: ['MADOX_ADMIN'] } as any,
      roles: ['MADOX_ADMIN'] as RoleCode[],
      organization: { organizationId: orgId, role: 'ADMIN' } as any
    };

    const wh1 = warehouseService.createWarehouse(adminCtx, {
      warehouseCode: 'WH-ZARIA-01',
      warehouseName: 'Zaria Central Silo Complex',
      organizationId: orgId,
      operatorPartyId: whManager.party.partyId,
      storageType: 'SILO_COMPLEX',
      totalCapacityMt: 500,
      stateProvince: 'Kaduna',
      lgaDistrict: 'Zaria',
      isLicensedBonded: true
    });
    warehouse1Id = wh1.warehouseId;

    const wh2 = warehouseService.createWarehouse(adminCtx, {
      warehouseCode: 'WH-KANO-02',
      warehouseName: 'Kano North Aggregation Hub',
      organizationId: orgId,
      operatorPartyId: whManager.party.partyId,
      storageType: 'FLAT_WAREHOUSE',
      totalCapacityMt: 400,
      stateProvince: 'Kano',
      lgaDistrict: 'Dala',
      isLicensedBonded: true
    });
    warehouse2Id = wh2.warehouseId;

    lotAId = 'lot_soya_zaria_01';
    repo.saveCommodityLot({
      lotId: lotAId,
      lotCode: 'LOT-2026-SOYA-001',
      commodityCode: 'SOYBEANS',
      organizationId: orgId,
      harvestDate: '2026-10-01',
      initialWeightKg: 80000,
      currentAvailableWeightKg: 80000,
      qualityGrade: 'GRADE_1',
      lotStatus: 'STORED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    warehouseService.receiveCommodity(adminCtx, {
      warehouseId: warehouse1Id,
      lotId: lotAId,
      commodityCode: 'SOYBEANS',
      sourceType: 'SUPPLIER',
      sourceReferenceId: 'SUP-INIT-01',
      ownerPartyId: vendorAPartyId,
      expectedQuantityKg: 80000,
      receivedQuantityKg: 80000,
      acceptedQuantityKg: 80000,
      rejectedQuantityKg: 0,
      qualityStatus: 'ACCEPTED',
      idempotencyKey: 'init_rcv_lot_a'
    });

    lotBId = 'lot_maize_kano_02';
    repo.saveCommodityLot({
      lotId: lotBId,
      lotCode: 'LOT-2026-MAIZE-002',
      commodityCode: 'MAIZE',
      organizationId: orgId,
      harvestDate: '2026-10-02',
      initialWeightKg: 60000,
      currentAvailableWeightKg: 60000,
      qualityGrade: 'GRADE_1',
      lotStatus: 'STORED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    warehouseService.receiveCommodity(adminCtx, {
      warehouseId: warehouse2Id,
      lotId: lotBId,
      commodityCode: 'MAIZE',
      sourceType: 'SUPPLIER',
      sourceReferenceId: 'SUP-INIT-02',
      ownerPartyId: vendorBPartyId,
      expectedQuantityKg: 60000,
      receivedQuantityKg: 60000,
      acceptedQuantityKg: 60000,
      rejectedQuantityKg: 0,
      qualityStatus: 'ACCEPTED',
      idempotencyKey: 'init_rcv_lot_b'
    });

    // Seed Participant, Project, Farm, Field, CropCycle
    participantId = 'prt_ibrahim_01';
    repo.saveParticipant({
      participantId,
      partyId: farmerPartyId,
      participantType: 'FARMER',
      status: 'PENDING_VERIFICATION',
      verificationStatus: 'UNVERIFIED',
      primaryOrganizationId: orgId,
      kycTier: 'TIER_2_BVN_NIN',
      creditRating: 'GROWTH_B',
      financingReadinessScore: 76,
      primaryCrops: ['SOYBEANS'],
      specializedProfile: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    projectId = 'prj_kaduna_soya_2026';
    repo.saveProject({
      projectId,
      organizationId: orgId,
      projectCode: 'PRJ-KD-2026',
      projectName: 'Kaduna Wet Season Soya Expansion',
      projectType: 'OUTGROWER',
      startDate: '2026-05-01',
      targetBudget: 50000000,
      currency: 'NGN',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    });

    farmId = 'frm_ibrahim_zaria_01';
    repo.saveFarm({
      farmId,
      participantId,
      organizationId: orgId,
      projectId,
      operationalRelationship: 'OWNER',
      farmName: 'Ibrahim Soya Farm Zaria',
      country: 'Nigeria',
      stateProvince: 'Kaduna',
      lgaDistrict: 'Zaria',
      calculatedAreaHa: 6.5,
      status: 'PENDING_VERIFICATION',
      verificationStatus: 'PENDING_FIELD_VISIT',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    server = createServer(repo, treasuryPartyId);
    await new Promise<void>(resolve => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });

  // =========================================================================
  // C. SUPPLIER / VENDOR DASHBOARD & LISTING CREATION
  // =========================================================================
  test('C1. Supplier creates Marketplace Listings via POST /api/v1/vendor/listings and validates inputs/RBAC', async () => {
    // Unauthorized role (Buyer) cannot create listing
    const unauthRes = await apiRequest('POST', '/api/v1/vendor/listings', buyerToken, {
      commodityCode: 'SOYBEANS',
      availableQuantityMt: 20,
      unitPrice: 480000,
      stateProvince: 'Kaduna'
    });
    assert.strictEqual(unauthRes.status, 403);

    // Invalid input (negative quantity) rejected
    const invalidRes = await apiRequest('POST', '/api/v1/vendor/listings', vendorAToken, {
      commodityCode: 'SOYBEANS',
      availableQuantityMt: -5,
      unitPrice: 480000,
      stateProvince: 'Kaduna'
    });
    assert.strictEqual(invalidRes.status, 400);

    // Vendor A creates Listing A (linked to lotAId)
    const createARes = await apiRequest('POST', '/api/v1/vendor/listings', vendorAToken, {
      lotId: lotAId,
      commodityCode: 'SOYBEANS',
      availableQuantityMt: 50,
      minOrderQuantityMt: 5,
      unitPrice: 480000,
      deliveryTerms: 'EX_WAREHOUSE',
      stateProvince: 'Kaduna'
    });
    assert.strictEqual(createARes.status, 201);
    assert.ok(createARes.data.listingId);
    listingAId = createARes.data.listingId;

    // Vendor B creates Listing B (linked to lotBId)
    const createBRes = await apiRequest('POST', '/api/v1/vendor/listings', vendorBToken, {
      lotId: lotBId,
      commodityCode: 'MAIZE',
      availableQuantityMt: 40,
      minOrderQuantityMt: 2,
      unitPrice: 320000,
      deliveryTerms: 'DELIVERED',
      stateProvince: 'Kano'
    });
    assert.strictEqual(createBRes.status, 201);
    listingBId = createBRes.data.listingId;

    // Verify GET /vendor HTML renders Phase 1 wallet/earnings summary and new listing modal without alert() placeholders
    const vendorHtml = await apiRequest('GET', '/vendor', vendorAToken);
    assert.strictEqual(vendorHtml.status, 200);
    assert.ok(vendorHtml.text.includes('Available Wallet Balance'));
    assert.ok(vendorHtml.text.includes('Pending Settlement Earnings (Non-Withdrawable)'));
    assert.ok(vendorHtml.text.includes('New Commodity Listing'));
    assert.ok(!vendorHtml.text.includes('alert('));
  });

  // =========================================================================
  // A. MARKETPLACE SEARCH, FILTERING, SORTING, CART & MULTI-VENDOR CHECKOUT
  // =========================================================================
  test('A1. Marketplace search, filter, sort, and enriched listing metadata work via API and HTML', async () => {
    // All listings
    const allRes = await apiRequest('GET', '/api/v1/marketplace/listings', buyerToken);
    assert.strictEqual(allRes.status, 200);
    assert.strictEqual(allRes.data.listings.length, 2);
    assert.ok(allRes.data.listings[0].vendorName);
    assert.ok(allRes.data.listings[0].commodityName);
    assert.strictEqual(allRes.data.listings[0].unit, 'MT');

    // Filter by commodityCode
    const soyaRes = await apiRequest('GET', '/api/v1/marketplace/listings?commodityCode=SOYBEANS', buyerToken);
    assert.strictEqual(soyaRes.data.listings.length, 1);
    assert.strictEqual(soyaRes.data.listings[0].listingId, listingAId);
    assert.strictEqual(soyaRes.data.listings[0].commodityName, 'Yellow Soybeans');

    // Filter by stateProvince
    const kanoRes = await apiRequest('GET', '/api/v1/marketplace/listings?stateProvince=Kano', buyerToken);
    assert.strictEqual(kanoRes.data.listings.length, 1);
    assert.strictEqual(kanoRes.data.listings[0].listingId, listingBId);

    // Filter by maxPrice
    const maxPriceRes = await apiRequest('GET', '/api/v1/marketplace/listings?maxPrice=350000', buyerToken);
    assert.strictEqual(maxPriceRes.data.listings.length, 1);
    assert.strictEqual(maxPriceRes.data.listings[0].listingId, listingBId);

    // Sort by price_asc
    const sortedAsc = await apiRequest('GET', '/api/v1/marketplace/listings?sortBy=price_asc', buyerToken);
    assert.strictEqual(sortedAsc.data.listings[0].listingId, listingBId);
    assert.strictEqual(sortedAsc.data.listings[1].listingId, listingAId);

    // Verify GET /marketplace HTML view renders filter controls, product details modal, and zero alert() placeholders
    const mktHtml = await apiRequest('GET', '/marketplace?commodityCode=SOYBEANS&sortBy=price_asc', buyerToken);
    assert.strictEqual(mktHtml.status, 200);
    assert.ok(mktHtml.text.includes('Yellow Soybeans'));
    assert.ok(mktHtml.text.includes('mp-detail-modal'));
    assert.ok(!mktHtml.text.includes('alert('));
  });

  test('A2. Marketplace Cart validates minOrderQuantityMt, supports item removal, and executes multi-vendor checkout with inventory reservation', async () => {
    // Below minOrderQuantityMt (Listing A min is 5 MT) -> 400
    const belowMin = await apiRequest('POST', '/api/v1/marketplace/cart/items', buyerToken, {
      listingId: listingAId,
      quantityMt: 2
    });
    assert.strictEqual(belowMin.status, 400);
    assert.match(belowMin.data.error, /Minimum order quantity/i);

    // Exceeds available stock (Listing A has 50 MT) -> 400
    const excessQty = await apiRequest('POST', '/api/v1/marketplace/cart/items', buyerToken, {
      listingId: listingAId,
      quantityMt: 65
    });
    assert.strictEqual(excessQty.status, 400);

    // Valid Add to Cart (Vendor A: 10 MT, Vendor B: 5 MT)
    const addA = await apiRequest('POST', '/api/v1/marketplace/cart/items', buyerToken, {
      listingId: listingAId,
      quantityMt: 10
    });
    assert.strictEqual(addA.status, 200);

    const addB = await apiRequest('POST', '/api/v1/marketplace/cart/items', buyerToken, {
      listingId: listingBId,
      quantityMt: 5
    });
    assert.strictEqual(addB.status, 200);
    assert.strictEqual(addB.data.items.length, 2);

    // Test Remove from Cart (remove B, then re-add B)
    const itemBId = addB.data.items.find((i: any) => i.listingId === listingBId).itemId;
    const delB = await apiRequest('DELETE', `/api/v1/marketplace/cart/items/${itemBId}`, buyerToken);
    assert.strictEqual(delB.status, 200);
    assert.strictEqual(delB.data.items.length, 1);

    await apiRequest('POST', '/api/v1/marketplace/cart/items', buyerToken, {
      listingId: listingBId,
      quantityMt: 5
    });

    // Multi-Vendor Checkout
    const checkoutRes = await apiRequest('POST', '/api/v1/marketplace/checkout', buyerToken, {});
    assert.strictEqual(checkoutRes.status, 201);
    assert.strictEqual(checkoutRes.data.orders.length, 2);
    assert.strictEqual(checkoutRes.data.paymentIntents.length, 2);

    // Verify warehouse inventory reservation was recorded for Lot A (10 MT = 10,000 KG reserved)
    const posA = repo.getInventoryPosition(warehouse1Id, lotAId);
    assert.strictEqual(posA.onHandKg, 80000);
    assert.strictEqual(posA.reservedKg, 10000);
    assert.strictEqual(posA.availableKg, 70000);
  });

  // =========================================================================
  // B. BUYER DASHBOARD & DIRECT CHECKOUT + C. VENDOR ORDER FULFILLMENT
  // =========================================================================
  test('B1 & C2. Buyer Dashboard direct Buy Now checkout and Supplier order status progression', async () => {
    const buyerHtml = await apiRequest('GET', '/buyer', buyerToken);
    assert.strictEqual(buyerHtml.status, 200);
    assert.ok(buyerHtml.text.includes('Buyer / Customer Panel'));
    assert.ok(!buyerHtml.text.includes('alert('));

    // Direct checkout for 6 MT of Listing A
    const buyNowRes = await apiRequest('POST', '/api/v1/buyer/checkout', buyerToken, {
      listingId: listingAId,
      quantityMt: 6
    });
    assert.strictEqual(buyNowRes.status, 201);
    const orderId = buyNowRes.data.order.orderId;
    assert.ok(orderId);

    // Vendor B cannot update Vendor A's order
    const crossVendorRes = await apiRequest('POST', `/api/v1/vendor/orders/${orderId}/status`, vendorBToken, {
      status: 'IN_FULFILMENT'
    });
    assert.strictEqual(crossVendorRes.status, 403);

    // Vendor A progresses order to IN_FULFILMENT and DELIVERED
    const fulfilRes = await apiRequest('POST', `/api/v1/vendor/orders/${orderId}/status`, vendorAToken, {
      status: 'IN_FULFILMENT'
    });
    assert.strictEqual(fulfilRes.status, 200);
    assert.strictEqual(fulfilRes.data.status, 'IN_FULFILMENT');

    const deliverRes = await apiRequest('POST', `/api/v1/vendor/orders/${orderId}/status`, vendorAToken, {
      status: 'DELIVERED'
    });
    assert.strictEqual(deliverRes.status, 200);
    assert.strictEqual(deliverRes.data.status, 'DELIVERED');
  });

  // =========================================================================
  // D. ORGANIZATIONAL PROCUREMENT END-TO-END
  // =========================================================================
  test('D1. Organizational Procurement requirement -> approval -> supplier award -> warehouse receiving', async () => {
    // 1. Create Requirement
    const reqRes = await apiRequest('POST', '/api/v1/procurement/requirements', procurementToken, {
      commodityCode: 'SOYBEANS',
      requiredQuantityMt: 25,
      targetUnitPrice: 460000,
      currency: 'NGN',
      deliveryWarehouseId: warehouse1Id,
      requiredByDate: '2026-12-01'
    });
    assert.strictEqual(reqRes.status, 201);
    const requirementId = reqRes.data.requirementId;

    // 2. Approve for Sourcing (Status update)
    const statusRes = await apiRequest('PUT', `/api/v1/procurement/requirements/${requirementId}/status`, procurementToken, {
      status: 'OPEN_FOR_QUOTES'
    });
    assert.strictEqual(statusRes.status, 200);
    assert.strictEqual(statusRes.data.status, 'OPEN_FOR_QUOTES');

    // 3. Direct Supplier Award via POST /api/v1/procurement/awards
    const awardRes = await apiRequest('POST', '/api/v1/procurement/awards', procurementToken, {
      requirementId,
      supplierPartyId: vendorAPartyId,
      quantityMt: 25,
      unitPrice: 455000,
      currency: 'NGN',
      deliveryDate: '2026-11-20'
    });
    assert.strictEqual(awardRes.status, 201);
    const awardId = awardRes.data.award.awardId;
    assert.ok(awardId);

    // 4. Record Receiving against Award (creates TraceableLot + Warehouse INTAKE)
    const receiveRes = await apiRequest('POST', '/api/v1/procurement/receiving', procurementToken, {
      awardId,
      warehouseId: warehouse1Id,
      receivedQuantityMt: 25,
      qualityGrade: 'GRADE_1'
    });
    assert.strictEqual(receiveRes.status, 200);
    assert.strictEqual(receiveRes.data.award.status, 'FULLY_RECEIVED');
    assert.ok(receiveRes.data.lot.lotId);

    // Verify /procurement HTML renders with zero alert() placeholders
    const procHtml = await apiRequest('GET', '/procurement', procurementToken);
    assert.strictEqual(procHtml.status, 200);
    assert.ok(procHtml.text.includes('Organizational Procurement'));
    assert.ok(!procHtml.text.includes('alert('));
  });

  // =========================================================================
  // E. WAREHOUSE MANAGEMENT & SUB-ROUTES
  // =========================================================================
  test('E1. Warehouse sub-routes (/warehouses/receiving, /transfers, /adjustments) and REST operations maintain authoritative ledger truth', async () => {
    for (const route of ['/warehouses', '/warehouses/receiving', '/warehouses/transfers', '/warehouses/adjustments']) {
      const pageRes = await apiRequest('GET', route, warehouseToken);
      assert.strictEqual(pageRes.status, 200, `Expected 200 for ${route}`);
      assert.ok(!pageRes.text.includes('alert('), `No alert() allowed on ${route}`);
    }

    // 1. Receive new goods via POST /api/v1/warehouses/receiving
    const rcvRes = await apiRequest('POST', '/api/v1/warehouses/receiving', warehouseToken, {
      warehouseId: warehouse1Id,
      lotId: lotAId,
      commodityCode: 'SOYBEANS',
      sourceType: 'FARMER_INTAKE',
      sourceReferenceId: 'GRN-2026-101',
      ownerPartyId: orgId,
      expectedQuantityKg: 5000,
      receivedQuantityKg: 5000,
      acceptedQuantityKg: 5000,
      rejectedQuantityKg: 0,
      qualityStatus: 'ACCEPTED',
      idempotencyKey: 'p2_wh_rcv_001'
    });
    assert.strictEqual(rcvRes.status, 201);

    // 2. Initiate Inter-Warehouse Transfer (2,000 KG from Warehouse 1 to Warehouse 2)
    const trfRes = await apiRequest('POST', '/api/v1/warehouses/transfers/inter-warehouse', warehouseToken, {
      sourceWarehouseId: warehouse1Id,
      destinationWarehouseId: warehouse2Id,
      lotId: lotAId,
      commodityCode: 'SOYBEANS',
      quantityKg: 2000,
      waybillNumber: 'WB-KD-KN-01'
    });
    assert.strictEqual(trfRes.status, 201);
    const transferId = trfRes.data.transfer.transferId;

    // Confirm Transfer Receipt at Destination
    const trfRcvRes = await apiRequest('POST', `/api/v1/warehouses/transfers/${transferId}/receive`, warehouseToken, {
      receivedQuantityKg: 2000
    });
    assert.strictEqual(trfRcvRes.status, 200);
    assert.strictEqual(trfRcvRes.data.transfer.status, 'COMPLETED');

    // 3. Request Stock Adjustment & Approve as Admin
    const adjRes = await apiRequest('POST', '/api/v1/warehouses/adjustments', warehouseToken, {
      warehouseId: warehouse1Id,
      lotId: lotAId,
      quantityDeltaKg: -100,
      category: 'MOISTURE_LOSS',
      reason: 'Standard drying moisture shrinkage'
    });
    assert.strictEqual(adjRes.status, 201);
    const adjustmentId = adjRes.data.adjustmentId;

    const approveAdjRes = await apiRequest('POST', `/api/v1/warehouses/adjustments/${adjustmentId}/approve`, adminToken, {});
    assert.strictEqual(approveAdjRes.status, 200);
    assert.strictEqual(approveAdjRes.data.adjustment.status, 'APPROVED');
  });

  // =========================================================================
  // F. FARM, PRODUCTION, FIELD OPERATIONS, FIELD OFFICER, PARTICIPANT & ORG/PROJECT
  // =========================================================================
  test('F1. Farm status, Field creation, Crop Cycle creation, Activity logging, and Harvest recording', async () => {
    // Update Farm Status
    const farmStatusRes = await apiRequest('PUT', `/api/v1/farms/${farmId}/status`, orgAdminToken, {
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED'
    });
    assert.strictEqual(farmStatusRes.status, 200);
    assert.strictEqual(farmStatusRes.data.status, 'ACTIVE');

    // Add Field to Farm
    const fieldRes = await apiRequest('POST', `/api/v1/farms/${farmId}/fields`, orgAdminToken, {
      fieldName: 'North Block A',
      calculatedAreaHa: 4.0
    });
    assert.strictEqual(fieldRes.status, 201);
    fieldId = fieldRes.data.fieldId;

    // Create Crop Cycle on Field
    const cycleRes = await apiRequest('POST', `/api/v1/fields/${fieldId}/crop-cycles`, orgAdminToken, {
      projectId,
      seasonCode: '2026_WET',
      cropCode: 'SOYBEANS',
      varietyName: 'TGx 1448-2E',
      sowingDate: '2026-06-01',
      expectedHarvestDate: '2026-10-15',
      cultivatedAreaHa: 4.0,
      expectedYieldMtPerHa: 2.5
    });
    assert.strictEqual(cycleRes.status, 201);
    cropCycleId = cycleRes.data.cropCycleId;
    assert.strictEqual(cycleRes.data.expectedProductionMt, 10);

    // Log Agronomic Activity
    const actRes = await apiRequest('POST', `/api/v1/crop-cycles/${cropCycleId}/activities`, orgAdminToken, {
      activityType: 'PLANTING',
      activityDate: '2026-06-02',
      observations: 'Mechanized planter used across 4.0 Ha',
      costIncurred: 120000
    });
    assert.strictEqual(actRes.status, 201);

    // Record Harvest Event
    const harvRes = await apiRequest('POST', `/api/v1/crop-cycles/${cropCycleId}/harvests`, orgAdminToken, {
      harvestDate: '2026-10-12',
      recordedNetWeightKg: 9500,
      grossBags: 95,
      fieldMoisturePct: 10.5,
      qualityGrade: 'GRADE_1'
    });
    assert.strictEqual(harvRes.status, 201);

    // Check Farm and Crop Cycle HTML views have zero alert() placeholders
    const farmHtml = await apiRequest('GET', `/farms/${farmId}`, orgAdminToken);
    assert.strictEqual(farmHtml.status, 200);
    assert.ok(!farmHtml.text.includes('alert('));

    const cycleHtml = await apiRequest('GET', `/crop-cycles/${cropCycleId}`, orgAdminToken);
    assert.strictEqual(cycleHtml.status, 200);
    assert.ok(cycleHtml.text.includes('9.5 MT') || cycleHtml.text.includes('9,500'));
    assert.ok(!cycleHtml.text.includes('alert('));
  });

  test('F2. Field Officer Visit Scheduling & Field Visit Execution (Start, Observation, Measurement, Complete)', async () => {
    // Schedule New Visit via Field Officer Workspace endpoint
    const schedRes = await apiRequest('POST', '/api/v1/field/visits', fieldOfficerToken, {
      farmId,
      visitPurpose: 'Pre-harvest moisture and pod density inspection',
      scheduledDate: '2026-10-13'
    });
    assert.strictEqual(schedRes.status, 201);
    visitId = schedRes.data.visitId;
    assert.ok(visitId);

    // Verify /field-officer HTML renders scheduled visit and link to /visits/:id
    const foHtml = await apiRequest('GET', '/field-officer', fieldOfficerToken);
    assert.strictEqual(foHtml.status, 200);
    assert.ok(foHtml.text.includes(`/visits/${visitId}`));
    assert.ok(!foHtml.text.includes('alert('));

    // Start Visit
    const startRes = await apiRequest('POST', `/api/v1/visits/${visitId}/start`, fieldOfficerToken, {
      geoPoint: { latitude: 11.085, longitude: 7.712 }
    });
    assert.strictEqual(startRes.status, 200);
    assert.strictEqual(startRes.data.status, 'STARTED');

    // Record Observation
    const obsRes = await apiRequest('POST', `/api/v1/visits/${visitId}/observations`, fieldOfficerToken, {
      cropCycleId,
      observationType: 'CROP_HEALTH',
      severity: 'LOW',
      description: 'Uniform pod maturity across North Block A'
    });
    assert.strictEqual(obsRes.status, 201);

    // Record Measurement
    const measRes = await apiRequest('POST', `/api/v1/visits/${visitId}/measurements`, fieldOfficerToken, {
      cropCycleId,
      metricType: 'MOISTURE_LEVEL',
      value: 10.8,
      unit: '%'
    });
    assert.strictEqual(measRes.status, 201);

    // Complete Visit
    const compRes = await apiRequest('POST', `/api/v1/visits/${visitId}/complete`, fieldOfficerToken, {
      summaryFindings: 'Ready for harvest aggregation.'
    });
    assert.strictEqual(compRes.status, 200);
    assert.strictEqual(compRes.data.status, 'COMPLETED');

    // Verify /visits/:id HTML view renders observation & measurement and has zero alert() placeholders
    const visitHtml = await apiRequest('GET', `/visits/${visitId}`, fieldOfficerToken);
    assert.strictEqual(visitHtml.status, 200);
    assert.ok(visitHtml.text.includes('Uniform pod maturity across North Block A'));
    assert.ok(visitHtml.text.includes('10.8'));
    assert.ok(!visitHtml.text.includes('alert('));
  });

  test('F3. Participant Verification & Project Enrollment + Organization & Project Views real metrics', async () => {
    // Verify Participant status
    const verRes = await apiRequest('PUT', `/api/v1/participants/${participantId}/status`, orgAdminToken, {
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED'
    });
    assert.strictEqual(verRes.status, 200);
    assert.strictEqual(verRes.data.verificationStatus, 'VERIFIED');

    // Enroll Participant in Project
    const enrollRes = await apiRequest('POST', `/api/v1/participants/${participantId}/enroll`, orgAdminToken, {
      projectId,
      creditLineLimit: 350000
    });
    assert.strictEqual(enrollRes.status, 201);
    assert.strictEqual(enrollRes.data.creditLineLimit, 350000);

    // Update Project Status
    const prjStatusRes = await apiRequest('PUT', `/api/v1/projects/${projectId}/status`, orgAdminToken, {
      status: 'ACTIVE'
    });
    assert.strictEqual(prjStatusRes.status, 200);

    // Verify Participant, Organization, and Project HTML views contain real data and zero "(Planned for ...)" or "alert(" strings
    const partHtml = await apiRequest('GET', `/participants/${participantId}`, orgAdminToken);
    assert.strictEqual(partHtml.status, 200);
    assert.ok(!partHtml.text.includes('alert('));
    assert.ok(!partHtml.text.includes('(Planned for'));

    const orgHtml = await apiRequest('GET', `/organizations/${orgId}`, orgAdminToken);
    assert.strictEqual(orgHtml.status, 200);
    assert.ok(!orgHtml.text.includes('alert('));
    assert.ok(!orgHtml.text.includes('(Planned for'));

    const prjHtml = await apiRequest('GET', `/projects/${projectId}`, orgAdminToken);
    assert.strictEqual(prjHtml.status, 200);
    assert.ok(prjHtml.text.includes('Update Project Status'));
    assert.ok(!prjHtml.text.includes('alert('));
    assert.ok(!prjHtml.text.includes('(Planned for'));
  });
});
