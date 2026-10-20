import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { WarehouseService } from '../src/services/warehouse-service.ts';
import { InventoryService } from '../src/services/inventory-service.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type {
  Warehouse,
  StorageBin,
  CommodityLot,
  InventoryLedgerEntry,
  CommodityMaster,
  Farm
} from '../src/types/entities.ts';

describe('MATIP Module 23 — Physical Inventory System & Authoritative Stock Truth', () => {
  let repo: MatipRepository;
  let authzService: AuthorizationService;
  let warehouseService: WarehouseService;
  let inventoryService: InventoryService;

  let warehouseManagerContext: AuthContext;
  let warehouseOperatorContext: AuthContext;
  let buyerContext: AuthContext;
  let unauthorizedContext: AuthContext;

  let warehouse1Id: string;
  let warehouse2Id: string;
  let lotAId: string;
  let lotBId: string;
  let bin1Id: string;
  let bin2Id: string;

  let server: http.Server;
  let serverPort: number;
  let baseUrl: string;

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    warehouseService = new WarehouseService(repo);
    inventoryService = new InventoryService(repo, authzService);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // Register organization and parties
    repo.saveParty({
      partyId: 'pty_org_apex',
      partyType: 'ORGANIZATION',
      legalName: 'Apex Silos Ltd',
      phoneNumber: '+2348011111111',
      email: 'info@apex.ng',
      kycTier: 'TIER_3_ENTERPRISE',
      roles: ['WAREHOUSEMAN', 'AGGREGATOR'],
      settlementAccount: { channel: 'BANK_TRANSFER', accountNumber: '0123456789', bankOrNetworkCode: '058', accountName: 'Apex Silos Ltd' },
      isActive: true,
      createdAt: now,
      updatedAt: now
    });

    repo.saveOrganization({
      organizationId: 'pty_org_apex',
      legalName: 'Apex Silos Ltd',
      orgType: 'ENTERPRISE',
      tinOrRegNumber: 'RC123456',
      contactEmail: 'info@apex.ng',
      contactPhone: '+2348011111111',
      headquartersAddress: 'Kano, Nigeria',
      primaryCommodities: ['MAIZE', 'SOYBEANS'],
      operatingStates: ['Kano', 'Kaduna'],
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    });

    repo.saveParty({
      partyId: 'pty_buyer_01',
      partyType: 'ORGANIZATION',
      legalName: 'Prime Flour Mills',
      phoneNumber: '+2348022222222',
      email: 'info@primeflour.ng',
      kycTier: 'TIER_3_ENTERPRISE',
      roles: ['BUYER'],
      settlementAccount: { channel: 'BANK_TRANSFER', accountNumber: '9876543210', bankOrNetworkCode: '058', accountName: 'Prime Flour Mills' },
      isActive: true,
      createdAt: now,
      updatedAt: now
    });

    repo.saveParty({
      partyId: 'pty_anon_01',
      partyType: 'INDIVIDUAL',
      legalName: 'External Guest',
      phoneNumber: '+2348033333333',
      email: 'guest@example.ng',
      kycTier: 'TIER_1_BASIC_PHONE',
      roles: ['CUSTOMER_CARE'],
      settlementAccount: { channel: 'BANK_TRANSFER', accountNumber: '1122334455', bankOrNetworkCode: '058', accountName: 'Guest' },
      isActive: true,
      createdAt: now,
      updatedAt: now
    });

    // Sessions
    const wmSession = {
      token: 'tok_wm_01',
      userId: 'usr_wm_01',
      partyId: 'pty_org_apex',
      roles: ['WAREHOUSEMAN'] as any,
      activeOrganizationId: 'pty_org_apex',
      createdAt: now,
      lastActivityAt: now,
      expiresAt,
      isRevoked: false
    };

    const woSession = {
      token: 'tok_wo_01',
      userId: 'usr_wo_01',
      partyId: 'pty_org_apex',
      roles: ['WAREHOUSE_OPERATOR'] as any,
      activeOrganizationId: 'pty_org_apex',
      createdAt: now,
      lastActivityAt: now,
      expiresAt,
      isRevoked: false
    };

    const buyerSession = {
      token: 'tok_buyer_01',
      userId: 'usr_buyer_01',
      partyId: 'pty_buyer_01',
      roles: ['BUYER'] as any,
      createdAt: now,
      lastActivityAt: now,
      expiresAt,
      isRevoked: false
    };

    const anonSession = {
      token: 'tok_anon_01',
      userId: 'usr_anon_01',
      partyId: 'pty_anon_01',
      roles: ['CUSTOMER_CARE'] as any,
      createdAt: now,
      lastActivityAt: now,
      expiresAt,
      isRevoked: false
    };

    // Contexts
    warehouseManagerContext = {
      user: { userId: 'usr_wm_01', personId: 'per_wm_01', partyId: 'pty_org_apex', organizationId: 'pty_org_apex', firstName: 'Garba', lastName: 'Ibrahim' } as any,
      party: { partyId: 'pty_org_apex', legalName: 'Apex Silos Ltd' } as any,
      session: wmSession as any,
      roles: ['WAREHOUSEMAN'],
      organization: { organizationId: 'pty_org_apex', legalName: 'Apex Silos Ltd', role: 'MANAGER' } as any
    };

    warehouseOperatorContext = {
      user: { userId: 'usr_wo_01', personId: 'per_wo_01', partyId: 'pty_org_apex', organizationId: 'pty_org_apex', firstName: 'Musa', lastName: 'Aliyu' } as any,
      party: { partyId: 'pty_org_apex', legalName: 'Apex Silos Ltd' } as any,
      session: woSession as any,
      roles: ['WAREHOUSE_OPERATOR'],
      organization: { organizationId: 'pty_org_apex', legalName: 'Apex Silos Ltd', role: 'MEMBER' } as any
    };

    buyerContext = {
      user: { userId: 'usr_buyer_01', personId: 'per_buyer_01', partyId: 'pty_buyer_01', firstName: 'Folake', lastName: 'Adeyemi' } as any,
      party: { partyId: 'pty_buyer_01', legalName: 'Prime Flour Mills' } as any,
      session: buyerSession as any,
      roles: ['BUYER']
    };

    unauthorizedContext = {
      user: { userId: 'usr_anon_01', personId: 'per_anon_01', partyId: 'pty_anon_01', firstName: 'Guest', lastName: 'User' } as any,
      party: { partyId: 'pty_anon_01', legalName: 'External Guest' } as any,
      session: anonSession as any,
      roles: ['CUSTOMER_CARE']
    };

    // Save users and sessions in repository
    repo.saveUser({
      userId: 'usr_wm_01',
      partyId: 'pty_org_apex',
      organizationId: 'pty_org_apex',
      firstName: 'Garba',
      lastName: 'Ibrahim',
      email: 'garba@apex.ng',
      phoneNumber: '+2348012345678',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      onboardingCompleted: true,
      roles: ['WAREHOUSEMAN'],
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveSession(wmSession as any);

    repo.saveUser({
      userId: 'usr_wo_01',
      partyId: 'pty_org_apex',
      organizationId: 'pty_org_apex',
      firstName: 'Musa',
      lastName: 'Aliyu',
      email: 'musa@apex.ng',
      phoneNumber: '+2348023456789',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      onboardingCompleted: true,
      roles: ['WAREHOUSE_OPERATOR'],
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveSession(woSession as any);

    repo.saveUser({
      userId: 'usr_buyer_01',
      partyId: 'pty_buyer_01',
      firstName: 'Folake',
      lastName: 'Adeyemi',
      email: 'folake@primeflour.ng',
      phoneNumber: '+2348034567890',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      onboardingCompleted: true,
      roles: ['BUYER'],
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveSession(buyerSession as any);

    repo.saveUser({
      userId: 'usr_anon_01',
      partyId: 'pty_anon_01',
      firstName: 'Guest',
      lastName: 'User',
      email: 'guest@example.ng',
      phoneNumber: '+2348045678901',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      onboardingCompleted: true,
      roles: ['CUSTOMER_CARE'],
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveSession(anonSession as any);

    // Seed commodity master
    const maizeMaster: CommodityMaster = {
      commodityCode: 'MAIZE',
      standardName: 'White Maize (Dent)',
      gradeStandardSpecs: {
        standardMoisturePct: 12.5,
        maxAcceptableMoisturePct: 14.5,
        maxAcceptableForeignMatterPct: 2.0,
        foreignMatterPenaltyRate: 0.01
      },
      standardBagWeightKg: 100,
      reportingUnit: 'MT',
      priceBenchmarkNgnPerMt: 320000,
      isActive: true
    };
    (repo as any).commodityMaster.set('MAIZE', maizeMaster);

    const soybeanMaster: CommodityMaster = {
      commodityCode: 'SOYBEANS',
      standardName: 'Yellow Soybeans',
      gradeStandardSpecs: {
        standardMoisturePct: 11.0,
        maxAcceptableMoisturePct: 13.0,
        maxAcceptableForeignMatterPct: 2.0,
        foreignMatterPenaltyRate: 0.015
      },
      standardBagWeightKg: 100,
      reportingUnit: 'MT',
      priceBenchmarkNgnPerMt: 580000,
      isActive: true
    };
    (repo as any).commodityMaster.set('SOYBEANS', soybeanMaster);

    // Seed Warehouse 1 (Apex Silo Kano)
    const wh1 = warehouseService.createWarehouse(warehouseManagerContext, {
      warehouseCode: 'WH-KAN-01',
      warehouseName: 'Apex Silo Complex Kano',
      operatorPartyId: 'pty_org_apex',
      storageType: 'SILO_COMPLEX',
      totalCapacityMt: 10000,
      stateProvince: 'Kano',
      lgaDistrict: 'Dala',
      supportedCommodityCodes: ['MAIZE', 'SOYBEANS']
    });
    warehouse1Id = wh1.warehouseId;

    // Seed Warehouse 2 (Apex Depot Kaduna)
    const wh2 = warehouseService.createWarehouse(warehouseManagerContext, {
      warehouseCode: 'WH-KAD-01',
      warehouseName: 'Apex Transit Depot Kaduna',
      operatorPartyId: 'pty_org_apex',
      storageType: 'FLAT_WAREHOUSE',
      totalCapacityMt: 5000,
      stateProvince: 'Kaduna',
      lgaDistrict: 'Chikun',
      supportedCommodityCodes: ['MAIZE']
    });
    warehouse2Id = wh2.warehouseId;

    // Bins
    const b1 = warehouseService.createStorageBin(warehouseManagerContext, warehouse1Id, {
      binCode: 'SILO-A1',
      zoneId: 'ZONE-NORTH',
      binCapacityMt: 2500,
      currentCommodityCode: 'MAIZE'
    });
    bin1Id = b1.binId;

    const b2 = warehouseService.createStorageBin(warehouseManagerContext, warehouse1Id, {
      binCode: 'SILO-A2',
      zoneId: 'ZONE-NORTH',
      binCapacityMt: 2500,
      currentCommodityCode: 'MAIZE'
    });
    bin2Id = b2.binId;

    // Seed Farm and Participant for traceability
    const farm: Farm = {
      farmId: 'farm_kano_01',
      participantId: 'part_farmer_01',
      operationalRelationship: 'OWNER',
      farmName: 'Danbatta Grains Estate',
      country: 'NIGERIA',
      stateProvince: 'Kano',
      lgaDistrict: 'Danbatta',
      calculatedAreaHa: 45.5,
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED'
    };
    repo.saveFarm(farm);

    (repo as any).participants.set('part_farmer_01', {
      participantId: 'part_farmer_01',
      partyId: 'pty_farmer_01',
      participantType: 'INDIVIDUAL_FARMER',
      firstName: 'Aliyu',
      lastName: 'Danbatta',
      status: 'ACTIVE',
      kycTier: 'TIER_2_GOVT_ID',
      enrolledProjects: []
    });

    // Seed Lot A (Maize - 50,000 kg)
    const lotA: CommodityLot = {
      lotId: 'lot_mz_kano_001',
      lotCode: 'LOT-2026-MZ-001',
      commodityCode: 'MAIZE',
      originFarmId: 'farm_kano_01',
      participantId: 'part_farmer_01',
      harvestDate: '2026-08-15',
      initialWeightKg: 50000,
      currentAvailableWeightKg: 50000,
      qualityGrade: 'GRADE_1',
      lotStatus: 'STORED',
      createdAt: '2026-08-20T08:00:00.000Z',
      updatedAt: '2026-08-20T08:00:00.000Z'
    };
    repo.saveCommodityLot(lotA);
    lotAId = lotA.lotId;

    // Seed Lot B (Soybeans - 30,000 kg)
    const lotB: CommodityLot = {
      lotId: 'lot_sy_kano_002',
      lotCode: 'LOT-2026-SY-002',
      commodityCode: 'SOYBEANS',
      harvestDate: '2026-07-10',
      initialWeightKg: 30000,
      currentAvailableWeightKg: 30000,
      qualityGrade: 'GRADE_1',
      lotStatus: 'STORED',
      createdAt: '2026-07-15T09:00:00.000Z',
      updatedAt: '2026-07-15T09:00:00.000Z'
    };
    repo.saveCommodityLot(lotB);
    lotBId = lotB.lotId;

    // Intake transactions into Warehouse 1 via authoritative warehouse receiving
    warehouseService.receiveCommodity(warehouseManagerContext, {
      warehouseId: warehouse1Id,
      binId: bin1Id,
      lotId: lotAId,
      commodityCode: 'MAIZE',
      sourceType: 'FARMER_INTAKE',
      sourceReferenceId: 'INTAKE-TKT-001',
      ownerPartyId: 'pty_farmer_01',
      expectedQuantityKg: 50000,
      receivedQuantityKg: 50000,
      acceptedQuantityKg: 50000,
      rejectedQuantityKg: 0,
      qualityStatus: 'ACCEPTED',
      idempotencyKey: 'IDEMP-INTAKE-MZ-001'
    });

    warehouseService.receiveCommodity(warehouseManagerContext, {
      warehouseId: warehouse1Id,
      binId: bin2Id,
      lotId: lotBId,
      commodityCode: 'SOYBEANS',
      sourceType: 'AGGREGATOR',
      sourceReferenceId: 'INTAKE-TKT-002',
      ownerPartyId: 'pty_org_apex',
      expectedQuantityKg: 30000,
      receivedQuantityKg: 30000,
      acceptedQuantityKg: 30000,
      rejectedQuantityKg: 0,
      qualityStatus: 'ACCEPTED',
      idempotencyKey: 'IDEMP-INTAKE-SY-001'
    });

    // Start HTTP server for API endpoint verification
    server = createServer(repo, 'pty_platform_treasury');
    await new Promise<void>((resolve) => {
      server.listen(0, () => {
        const addr = server.address() as any;
        serverPort = addr.port;
        baseUrl = `http://localhost:${serverPort}`;
        resolve();
      });
    });
  });

  test('1. Authoritative Inventory Position derivation via ACE', () => {
    const posA = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotAId);
    assert.strictEqual(posA.warehouseId, warehouse1Id);
    assert.strictEqual(posA.lotId, lotAId);
    assert.strictEqual(posA.commodityCode, 'MAIZE');
    assert.strictEqual(posA.onHandKg, 50000);
    assert.strictEqual(posA.reservedKg, 0);
    assert.strictEqual(posA.allocatedKg, 0);
    assert.strictEqual(posA.heldKg, 0);
    assert.strictEqual(posA.quarantinedKg, 0);
    assert.strictEqual(posA.availableKg, 50000);

    const posB = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotBId);
    assert.strictEqual(posB.onHandKg, 30000);
    assert.strictEqual(posB.availableKg, 30000);
  });

  test('2. Availability calculation formula: AVAILABLE = ON_HAND - RESERVED - ALLOCATED - HELD - QUARANTINED - DAMAGED', () => {
    const calc = AutomaticCalculationEngine.calculateAvailableInventory(
      50000, // onHand
      5000,  // reserved
      3000,  // allocated
      2000,  // held
      1500,  // quarantined
      500    // damaged
    );
    // 50000 - (5000 + 3000 + 2000 + 1500 + 500) = 50000 - 12000 = 38000
    assert.strictEqual(calc, 38000);

    // Never goes below zero
    const negativeCheck = AutomaticCalculationEngine.calculateAvailableInventory(10000, 15000, 0, 0, 0, 0);
    assert.strictEqual(negativeCheck, 0);
  });

  test('3. Multi-unit conversion and normalization using central ACE engine', () => {
    // 5 MT to KG
    const res1 = inventoryService.convertQuantity(5, 'METRIC_TON', 'KG');
    assert.strictEqual(res1.convertedQuantity, 5000);
    assert.strictEqual(res1.quantityKg, 5000);

    // 100 bags of 50kg to MT
    const res2 = inventoryService.convertQuantity(100, 'BAG_50KG', 'METRIC_TON');
    assert.strictEqual(res2.convertedQuantity, 5); // 100 * 50kg = 5000kg = 5 MT
    assert.strictEqual(res2.quantityKg, 5000);

    // 25 bags of 100kg to BAG_50KG
    const res3 = inventoryService.convertQuantity(25, 'BAG_100KG', 'BAG_50KG');
    assert.strictEqual(res3.convertedQuantity, 50); // 2500kg / 50kg = 50 bags
    assert.strictEqual(res3.quantityKg, 2500);
  });

  test('4. Global commodity availability aggregation across facilities', () => {
    const availMaize = inventoryService.getGlobalCommodityAvailability(warehouseManagerContext, 'MAIZE');
    assert.strictEqual(availMaize.commodityCode, 'MAIZE');
    assert.strictEqual(availMaize.totalOnHandKg, 50000);
    assert.strictEqual(availMaize.totalOnHandMt, 50);
    assert.strictEqual(availMaize.totalAvailableKg, 50000);
    assert.strictEqual(availMaize.totalAvailableMt, 50);
    assert.strictEqual(availMaize.warehouseCount, 1);
    assert.strictEqual(availMaize.lotCount, 1);

    const authStock = inventoryService.getAuthoritativeAvailableStock('MAIZE');
    assert.strictEqual(authStock, 50000);
  });

  test('5. Reservations isolate free available stock without mutating physical on-hand weight', () => {
    // Place 10,000 kg reservation for an Order
    const { reservation } = warehouseService.createReservation(warehouseManagerContext, {
      warehouseId: warehouse1Id,
      lotId: lotAId,
      commodityCode: 'MAIZE',
      quantityKg: 10000,
      kind: 'RESERVATION',
      referenceType: 'ORDER',
      referenceId: 'ORD-2026-0901',
      expiresAt: new Date(Date.now() + 3600 * 1000).toISOString() // 1 hour TTL
    });

    assert.ok(reservation.reservationId);
    assert.strictEqual(reservation.status, 'ACTIVE');

    // Position check
    const pos = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotAId);
    assert.strictEqual(pos.onHandKg, 50000, 'Physical on-hand remains unchanged');
    assert.strictEqual(pos.reservedKg, 10000, 'Reserved stock registered in ledger');
    assert.strictEqual(pos.availableKg, 40000, 'Available stock reduced by reservation');

    // Commercial authoritative stock check reflects deduction
    assert.strictEqual(inventoryService.getAuthoritativeAvailableStock('MAIZE'), 40000);
  });

  test('6. Over-reservation protection rejects orders exceeding available stock', () => {
    assert.throws(() => {
      // Free available is 40,000 kg; attempting to reserve 45,000 kg must throw
      warehouseService.createReservation(warehouseManagerContext, {
        warehouseId: warehouse1Id,
        lotId: lotAId,
        commodityCode: 'MAIZE',
        quantityKg: 45000,
        kind: 'RESERVATION',
        referenceType: 'ORDER',
        referenceId: 'ORD-2026-EXCESS'
      });
    }, /insufficient available inventory/i);
  });

  test('7. Reservation release restores free available quantity', () => {
    // Make a 5,000 kg allocation
    const { reservation: alloc } = warehouseService.createReservation(warehouseManagerContext, {
      warehouseId: warehouse1Id,
      lotId: lotAId,
      commodityCode: 'MAIZE',
      quantityKg: 5000,
      kind: 'ALLOCATION',
      referenceType: 'PROJECT',
      referenceId: 'PRJ-FOOD-SECURITY'
    });

    let pos = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotAId);
    assert.strictEqual(pos.allocatedKg, 5000);
    assert.strictEqual(pos.availableKg, 35000); // 50k - 10k - 5k = 35k

    // Release allocation
    warehouseService.releaseReservation(warehouseManagerContext, alloc.reservationId, 'Project cancelled');

    pos = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotAId);
    assert.strictEqual(pos.allocatedKg, 0);
    assert.strictEqual(pos.availableKg, 40000); // 40k restored
  });

  test('8. Automated reservation expiration TTL releases locked capacity', () => {
    // Create an expired reservation with past TTL
    const pastDate = new Date(Date.now() - 3600 * 1000).toISOString();
    const { reservation: expRes } = warehouseService.createReservation(warehouseManagerContext, {
      warehouseId: warehouse1Id,
      lotId: lotAId,
      commodityCode: 'MAIZE',
      quantityKg: 4000,
      kind: 'RESERVATION',
      referenceType: 'ORDER',
      referenceId: 'ORD-EXPIRED-99',
      expiresAt: pastDate
    });

    let pos = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotAId);
    assert.strictEqual(pos.reservedKg, 14000); // 10k + 4k

    // Run automated expiration cleanup
    const cleanup = inventoryService.cleanupExpiredReservations(warehouseManagerContext);
    assert.strictEqual(cleanup.releasedCount, 1);
    assert.strictEqual(cleanup.releasedReservations[0].reservationId, expRes.reservationId);
    assert.strictEqual(cleanup.releasedReservations[0].status, 'EXPIRED');

    pos = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotAId);
    assert.strictEqual(pos.reservedKg, 10000, 'Expired reservation released from locked pool');
    assert.strictEqual(pos.availableKg, 40000);
  });

  test('9. Quality Hold / Quarantine isolates stock from available marketplace capacity', () => {
    // Place 8,000 kg of Soybeans into quarantine hold
    const { hold } = warehouseService.placeHold(warehouseManagerContext, {
      warehouseId: warehouse1Id,
      lotId: lotBId,
      quantityKg: 8000,
      holdType: 'QUARANTINE',
      reason: 'Suspected moisture ingress in silo zone'
    });

    assert.ok(hold.holdId);
    assert.strictEqual(hold.status, 'ACTIVE');

    const posB = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotBId);
    assert.strictEqual(posB.onHandKg, 30000);
    assert.strictEqual(posB.quarantinedKg, 8000);
    assert.strictEqual(posB.availableKg, 22000, '30k - 8k = 22k available');

    // Marketplace availability check
    assert.strictEqual(inventoryService.getAuthoritativeAvailableStock('SOYBEANS'), 22000);
  });

  test('10. End-to-end Lot Traceability and Provenance verification', () => {
    const trace = inventoryService.getLotTraceability(warehouseManagerContext, lotAId);
    assert.strictEqual(trace.lotId, lotAId);
    assert.strictEqual(trace.lotCode, 'LOT-2026-MZ-001');
    assert.strictEqual(trace.commodityCode, 'MAIZE');
    assert.strictEqual(trace.harvestDate, '2026-08-15');
    assert.ok(trace.originFarm);
    assert.strictEqual(trace.originFarm?.farmName, 'Danbatta Grains Estate');
    assert.strictEqual(trace.originFarm?.state, 'Kano');
    assert.strictEqual(trace.producerParty?.partyId, 'pty_farmer_01');
    assert.ok(trace.currentPositions.length >= 1);
    assert.ok(trace.ledgerHistory.length >= 2, 'Has intake and reservation records');
    assert.ok(trace.reservations.length >= 1);
  });

  test('11. Physical Stock Reconciliation compares physical count vs authoritative ledger', () => {
    // System on-hand is 50,000 kg. Physical cycle count shows 49,850 kg (150 kg variance)
    const recon = inventoryService.reconcilePhysicalStock(
      warehouseManagerContext,
      warehouse1Id,
      lotAId,
      49850,
      'pty_org_apex',
      'Monthly Wall-to-Wall Physical Audit'
    );

    assert.strictEqual(recon.position.onHandKg, 50000);
    assert.strictEqual(recon.varianceKg, -150); // Loss of 150 kg
    assert.strictEqual(recon.requiresAdjustment, true);
    assert.ok(recon.adjustmentSuggested);
    assert.strictEqual(recon.adjustmentSuggested?.direction, 'DECREASE');
    assert.strictEqual(recon.adjustmentSuggested?.deltaKg, 150);
  });

  test('12. Inventory Valuation Report computation based on market benchmarks', () => {
    const valReport = inventoryService.getInventoryValuationReport(warehouseManagerContext);
    assert.ok(valReport.asOfDate);
    assert.strictEqual(valReport.totalQuantityKg, 80000); // 50,000 maize + 30,000 soybeans
    assert.strictEqual(valReport.totalQuantityMt, 80);

    // Maize 50 MT @ 320,000 = 16,000,000 NGN; Soybeans 30 MT @ 580,000 = 17,400,000 NGN. Total = 33,400,000 NGN
    assert.strictEqual(valReport.totalValueNgn, 33400000);
    assert.strictEqual(valReport.currency, 'NGN');
    assert.strictEqual(valReport.items.length, 2);
  });

  test('13. Stock Aging Analysis classifies inventory into standard age buckets', () => {
    const aging = inventoryService.getInventoryAgingReport(warehouseManagerContext, warehouse1Id, '2026-09-01T00:00:00.000Z');
    assert.ok(aging.buckets.length > 0);
    assert.ok(aging.totalQuantityKg > 0);
    assert.strictEqual(aging.totalQuantityKg, 80000);
    // All buckets sum to 100%
    const totalPct = aging.buckets.reduce((sum, b) => sum + b.percentage, 0);
    assert.strictEqual(Math.round(totalPct), 100);
  });

  test('14. Explainable Inventory Intelligence Insights with traceable lineage', () => {
    const insights = inventoryService.generateExplainableInventoryIntelligence(warehouseManagerContext);
    assert.ok(insights.length >= 1, 'Generates at least non-available stock alert due to quarantine');

    const isoAlert = insights.find(i => i.insightType === 'INVENTORY_HEALTH');
    assert.ok(isoAlert);
    assert.strictEqual(isoAlert?.epistemicLevel, 'INTERPRETATION_L2');
    assert.ok(isoAlert?.explainability);
    assert.strictEqual(isoAlert?.explainability.targetMetric, 'Non-Available Stock Sum');
    assert.strictEqual(isoAlert?.explainability.calculatedValue, 8000);
    assert.strictEqual(isoAlert?.explainability.unit, 'KG');
    assert.strictEqual(isoAlert?.lineageNodes[0].referenceId, 'ACE.calculateAvailableInventory');
  });

  test('15. Ledger Audit Trail provides filtered chronological history', () => {
    const ledger = inventoryService.getLedgerAuditTrail(warehouseManagerContext, { warehouseId: warehouse1Id });
    assert.ok(ledger.length >= 3);
    for (const entry of ledger) {
      assert.strictEqual(entry.warehouseId, warehouse1Id);
      assert.ok(entry.entryId);
      assert.ok(entry.recordedAt);
      assert.ok(entry.runningBalanceKg >= 0);
    }
  });

  test('16. Security: Unauthorized role is blocked from managing inventory or accessing restricted endpoints', () => {
    assert.throws(() => {
      inventoryService.reconcilePhysicalStock(
        unauthorizedContext,
        warehouse1Id,
        lotAId,
        50000,
        'pty_anon_01',
        'Unauthorized count attempt'
      );
    }, /Access Denied/);

    assert.throws(() => {
      inventoryService.cleanupExpiredReservations(unauthorizedContext);
    }, /Access Denied/);
  });

  test('17. Dashboard Data Aggregation compiles comprehensive metrics', () => {
    const dash = inventoryService.getInventoryDashboardData(warehouseManagerContext);
    assert.strictEqual(dash.totalOnHandKg, 80000);
    assert.strictEqual(dash.totalOnHandMt, 80);
    assert.strictEqual(dash.totalReservedKg, 10000);
    assert.strictEqual(dash.totalQuarantinedKg, 8000);
    assert.strictEqual(dash.totalAvailableKg, 62000); // 80k - 10k - 8k = 62k
    assert.strictEqual(dash.totalValuationNgn, 33400000);
    assert.strictEqual(dash.activeWarehouseCount, 1);
    assert.strictEqual(dash.activeLotCount, 2);
    assert.strictEqual(dash.commodityBreakdown.length, 2);
    assert.ok(dash.recentMovements.length > 0);
  });

  test('18. HTTP REST API: GET /api/v1/inventory/positions', async () => {
    const res = await fetch(`${baseUrl}/api/v1/inventory/positions`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.count, 2);
    assert.strictEqual(body.positions.length, 2);
  });

  test('19. HTTP REST API: GET /api/v1/inventory/availability/:commodityCode', async () => {
    const res = await fetch(`${baseUrl}/api/v1/inventory/availability/MAIZE`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.availability.commodityCode, 'MAIZE');
    assert.strictEqual(body.availability.totalOnHandKg, 50000);
    assert.strictEqual(body.availability.totalAvailableKg, 40000);
  });

  test('20. HTTP REST API: POST /api/v1/inventory/convert-unit', async () => {
    const res = await fetch(`${baseUrl}/api/v1/inventory/convert-unit`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer tok_wm_01',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        quantity: 10,
        fromUnit: 'METRIC_TON',
        toUnit: 'BAG_50KG'
      })
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.conversion.convertedQuantity, 200); // 10,000 kg / 50 kg = 200 bags
    assert.strictEqual(body.conversion.quantityKg, 10000);
  });

  test('21. HTTP REST API: GET /api/v1/inventory/valuation', async () => {
    const res = await fetch(`${baseUrl}/api/v1/inventory/valuation`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.report.totalValueNgn, 33400000);
  });

  test('22. HTTP REST API: GET /api/v1/inventory/dashboard', async () => {
    const res = await fetch(`${baseUrl}/api/v1/inventory/dashboard`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.dashboard.totalOnHandKg, 80000);
    assert.strictEqual(body.dashboard.totalAvailableKg, 62000);
  });

  test('23. HTTP HTML Web Page: GET /inventory returns responsive rendered dashboard', async () => {
    const res = await fetch(`${baseUrl}/inventory`, {
      headers: {
        'Cookie': 'matip_session=tok_wm_01',
        'Authorization': 'Bearer tok_wm_01'
      }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Centralized Physical Inventory'));
    assert.ok(html.includes('AUTHORITATIVE SINGLE TRUTH'));
    assert.ok(html.includes('Total Physical On-Hand'));
    assert.ok(html.includes('Stock Aging Profile'));
  });

  test('24. HTTP HTML Web Page: GET /inventory/traceability/:lotId returns lot provenance view', async () => {
    const res = await fetch(`${baseUrl}/inventory/traceability/${lotAId}`, {
      headers: {
        'Cookie': 'matip_session=tok_wm_01',
        'Authorization': 'Bearer tok_wm_01'
      }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Lot Provenance &amp; Traceability') || html.includes('Lot Provenance & Traceability'));
    assert.ok(html.includes('Danbatta Grains Estate'));
    assert.ok(html.includes('Current Physical Custody Positions'));
  });

  test('25. Teardown server', async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  });
});
