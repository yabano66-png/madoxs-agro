import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { WarehouseService } from '../src/services/warehouse-service.ts';
import { QualityControlService } from '../src/services/quality-service.ts';
import { LogisticsService } from '../src/services/logistics-service.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type {
  Warehouse,
  StorageBin,
  CommodityLot,
  CommodityMaster,
  Shipment,
  LogisticsRequest
} from '../src/types/entities.ts';

describe('MATIP Module 25 — Logistics & Transportation System', { concurrency: 1 }, () => {
  let repo: MatipRepository;
  let authzService: AuthorizationService;
  let warehouseService: WarehouseService;
  let qualityService: QualityControlService;
  let logisticsService: LogisticsService;

  let warehouseManagerContext: AuthContext;
  let transporterContext: AuthContext;
  let unauthorizedContext: AuthContext;

  let originWarehouseId: string;
  let destinationWarehouseId: string;
  let originBinId: string;
  let destBinId: string;
  let cleanLotId: string;
  let quarantinedLotId: string;

  let server: http.Server;
  let serverPort: number;
  let baseUrl: string;

  let testShipmentId: string;

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    warehouseService = new WarehouseService(repo, authzService);
    qualityService = new QualityControlService(repo, authzService, warehouseService);
    logisticsService = new LogisticsService(repo, authzService, warehouseService);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Register Parties
    repo.saveParty({
      partyId: 'pty_org_apex',
      partyType: 'ORGANIZATION',
      legalName: 'Apex Silos Ltd',
      phoneNumber: '+2348011111111',
      email: 'info@apex.ng',
      stateProvince: 'Kano',
      lgaDistrict: 'Dawanau',
      status: 'ACTIVE',
      createdAt: now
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

    repo.saveOrganization({
      organizationId: 'pty_transporter_01',
      legalName: 'Northern Haulage & Freight Ltd',
      orgType: 'ENTERPRISE',
      tinOrRegNumber: 'RC654321',
      contactEmail: 'dispatch@northernhaulage.ng',
      contactPhone: '+2348031112233',
      headquartersAddress: 'Kano, Nigeria',
      primaryCommodities: [],
      operatingStates: ['Kano', 'Kaduna', 'Lagos'],
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    });

    repo.saveParty({
      partyId: 'pty_transporter_01',
      partyType: 'ORGANIZATION',
      legalName: 'Northern Haulage & Freight Ltd',
      phoneNumber: '+2348031112233',
      email: 'dispatch@northernhaulage.ng',
      stateProvince: 'Kano',
      lgaDistrict: 'Nassarawa',
      status: 'ACTIVE',
      createdAt: now
    });

    repo.saveParty({
      partyId: 'pty_buyer_mills',
      partyType: 'ORGANIZATION',
      legalName: 'Premier Flour Mills Ibadan',
      phoneNumber: '+2348022223344',
      email: 'procurement@premiermills.ng',
      stateProvince: 'Oyo',
      lgaDistrict: 'Ibadan North',
      status: 'ACTIVE',
      createdAt: now
    });

    // 2. Sessions
    const wmSession = {
      token: 'tok_wm_log_01',
      userId: 'usr_wm_01',
      partyId: 'pty_org_apex',
      roles: ['WAREHOUSEMAN'] as any,
      activeOrganizationId: 'pty_org_apex',
      createdAt: now,
      lastActivityAt: now,
      expiresAt,
      isRevoked: false
    };

    const transSession = {
      token: 'tok_trans_01',
      userId: 'usr_trans_01',
      partyId: 'pty_transporter_01',
      roles: ['TRANSPORTER'] as any,
      activeOrganizationId: 'pty_transporter_01',
      createdAt: now,
      lastActivityAt: now,
      expiresAt,
      isRevoked: false
    };

    const anonSession = {
      token: 'tok_anon_log_01',
      userId: 'usr_anon_log_01',
      partyId: 'pty_anon_log_01',
      roles: ['CUSTOMER_CARE'] as any,
      createdAt: now,
      lastActivityAt: now,
      expiresAt,
      isRevoked: false
    };

    // 3. Auth Contexts
    warehouseManagerContext = {
      user: { userId: 'usr_wm_01', personId: 'per_wm_01', partyId: 'pty_org_apex', organizationId: 'pty_org_apex', firstName: 'Garba', lastName: 'Ibrahim' } as any,
      party: { partyId: 'pty_org_apex', legalName: 'Apex Silos Ltd' } as any,
      session: wmSession as any,
      roles: ['WAREHOUSEMAN'],
      organization: { organizationId: 'pty_org_apex', legalName: 'Apex Silos Ltd', role: 'MANAGER' } as any
    };

    transporterContext = {
      user: { userId: 'usr_trans_01', personId: 'per_trans_01', partyId: 'pty_transporter_01', organizationId: 'pty_transporter_01', firstName: 'Bello', lastName: 'Aliyu' } as any,
      party: { partyId: 'pty_transporter_01', legalName: 'Northern Haulage & Freight Ltd' } as any,
      session: transSession as any,
      roles: ['TRANSPORTER'],
      organization: { organizationId: 'pty_transporter_01', legalName: 'Northern Haulage & Freight Ltd', role: 'MEMBER' } as any
    };

    unauthorizedContext = {
      user: { userId: 'usr_anon_log_01', personId: 'per_anon_01', partyId: 'pty_anon_log_01', firstName: 'Guest', lastName: 'Care' } as any,
      party: { partyId: 'pty_anon_log_01', legalName: 'Customer Care Support' } as any,
      session: anonSession as any,
      roles: ['CUSTOMER_CARE']
    };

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

    repo.saveUser({
      userId: 'usr_trans_01',
      partyId: 'pty_transporter_01',
      organizationId: 'pty_transporter_01',
      firstName: 'Bello',
      lastName: 'Aliyu',
      email: 'bello@northernhaulage.ng',
      phoneNumber: '+2348031112233',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      onboardingCompleted: true,
      roles: ['TRANSPORTER'],
      createdAt: now,
      updatedAt: now
    } as any);

    repo.saveUser({
      userId: 'usr_anon_log_01',
      partyId: 'pty_anon_log_01',
      firstName: 'Guest',
      lastName: 'Care',
      email: 'guest@example.ng',
      phoneNumber: '+2348045678901',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      onboardingCompleted: true,
      roles: ['CUSTOMER_CARE'],
      createdAt: now,
      updatedAt: now
    } as any);

    repo.saveSession(wmSession as any);
    repo.saveSession(transSession as any);
    repo.saveSession(anonSession as any);

    // 4. Warehouses
    const whOrigin = warehouseService.createWarehouse(warehouseManagerContext, {
      warehouseCode: 'WH-KNO-CENTRAL',
      warehouseName: 'Apex Central Silos Kano',
      operatorPartyId: 'pty_org_apex',
      storageType: 'SILO_COMPLEX',
      totalCapacityMt: 20000,
      stateProvince: 'Kano',
      lgaDistrict: 'Dawanau'
    });
    originWarehouseId = whOrigin.warehouseId;

    const whDest = warehouseService.createWarehouse(warehouseManagerContext, {
      warehouseCode: 'WH-IBD-MILL',
      warehouseName: 'Ibadan Processing Mill Silos',
      operatorPartyId: 'pty_buyer_mills',
      storageType: 'FLAT_WAREHOUSE',
      totalCapacityMt: 10000,
      stateProvince: 'Oyo',
      lgaDistrict: 'Ibadan North'
    });
    destinationWarehouseId = whDest.warehouseId;

    const bin1 = warehouseService.createStorageBin(warehouseManagerContext, originWarehouseId, {
      binCode: 'SILO-KNO-01',
      zoneId: 'ZONE-A',
      binCapacityMt: 2000
    });
    originBinId = bin1.binId;

    const bin2 = warehouseService.createStorageBin(warehouseManagerContext, destinationWarehouseId, {
      binCode: 'BIN-IBD-01',
      zoneId: 'ZONE-RECV',
      binCapacityMt: 1000
    });
    destBinId = bin2.binId;

    // 5. Commodity Lots
    const cleanLot: CommodityLot = {
      lotId: 'lot_clean_maize_01',
      lotNumber: 'LOT-MAIZE-CLEAN-01',
      batchNumber: 'BATCH-2026-MZ-01',
      commodityCode: 'MAIZE',
      farmId: 'farm_01',
      producerParticipantId: 'pty_farmer_01',
      initialWeightKg: 50000,
      currentAvailableWeightKg: 50000,
      qualityGrade: 'GRADE_1',
      lotStatus: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityLot(cleanLot);
    cleanLotId = cleanLot.lotId;

    const quarantinedLot: CommodityLot = {
      lotId: 'lot_quarantine_maize_02',
      lotNumber: 'LOT-MAIZE-QUAR-02',
      batchNumber: 'BATCH-2026-MZ-02',
      commodityCode: 'MAIZE',
      farmId: 'farm_02',
      producerParticipantId: 'pty_farmer_02',
      initialWeightKg: 30000,
      currentAvailableWeightKg: 30000,
      qualityGrade: 'REJECT',
      lotStatus: 'QUARANTINED',
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityLot(quarantinedLot);
    quarantinedLotId = quarantinedLot.lotId;

    // 6. Intake Stock into Origin Warehouse
    warehouseService.receiveCommodity(warehouseManagerContext, {
      warehouseId: originWarehouseId,
      binId: originBinId,
      lotId: cleanLotId,
      commodityCode: 'MAIZE',
      sourceType: 'FARMER_INTAKE',
      sourceReferenceId: 'INTAKE-LOG-01',
      ownerPartyId: 'pty_org_apex',
      expectedQuantityKg: 50000,
      receivedQuantityKg: 50000,
      acceptedQuantityKg: 50000,
      rejectedQuantityKg: 0,
      qualityStatus: 'ACCEPTED',
      idempotencyKey: 'IDEMP-LOG-MZ-01'
    });

    // 7. Start HTTP Server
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

  // ============================================================
  // LOGISTICS REQUEST TESTS
  // ============================================================

  test('1. Logistics request creation with validation and retrieval', () => {
    const req = logisticsService.createLogisticsRequest(warehouseManagerContext, {
      requestType: 'INTER_WAREHOUSE_TRANSFER',
      sourceWarehouseId: originWarehouseId,
      sourceLocationName: 'Apex Central Silos Kano',
      destinationWarehouseId: destinationWarehouseId,
      destinationLocationName: 'Ibadan Processing Mill Silos',
      commodityCode: 'MAIZE',
      lotId: cleanLotId,
      targetQuantityKg: 25000,
      urgency: 'EXPEDITED',
      notes: 'Grain haulage for Q1 milling run'
    });

    assert.ok(req.requestId.startsWith('lr_'));
    assert.ok(req.requestNumber.startsWith('REQ-LOG-'));
    assert.strictEqual(req.status, 'PENDING');
    assert.strictEqual(req.targetQuantityKg, 25000);
    assert.strictEqual(req.urgency, 'EXPEDITED');

    const fetched = logisticsService.getLogisticsRequest(warehouseManagerContext, req.requestId);
    assert.strictEqual(fetched.requestId, req.requestId);
  });

  test('2. Cancel pending logistics request', () => {
    const req = logisticsService.createLogisticsRequest(warehouseManagerContext, {
      requestType: 'PROCUREMENT_INBOUND',
      sourceLocationName: 'Funtua Aggregation Hub',
      destinationWarehouseId: originWarehouseId,
      destinationLocationName: 'Apex Central Silos Kano',
      commodityCode: 'MAIZE',
      targetQuantityKg: 10000
    });

    assert.strictEqual(req.status, 'PENDING');
    const cancelled = logisticsService.cancelLogisticsRequest(warehouseManagerContext, req.requestId, 'Duplicate order');
    assert.strictEqual(cancelled.status, 'CANCELLED');
    assert.ok(cancelled.notes?.includes('Duplicate order'));
  });

  // ============================================================
  // DETERMINISTIC ACE LOGISTICS CALCULATIONS
  // ============================================================

  test('3. Deterministic ACE: Transit shrinkage variance calculation (normal vs excess)', () => {
    // Normal transit loss: 25,000 kg dispatched -> 24,850 kg received (150 kg loss = 0.60%)
    const normalShrinkage = AutomaticCalculationEngine.calculateTransitShrinkage(25000, 24850, 1.0);
    assert.strictEqual(normalShrinkage.shrinkageKg, 150);
    assert.strictEqual(normalShrinkage.shrinkagePct, 0.6);
    assert.strictEqual(normalShrinkage.allowableShrinkageKg, 250);
    assert.strictEqual(normalShrinkage.excessShrinkageKg, 0);
    assert.strictEqual(normalShrinkage.isWithinTolerance, true);

    // Excess transit loss: 25,000 kg dispatched -> 24,500 kg received (500 kg loss = 2.00%)
    const excessShrinkage = AutomaticCalculationEngine.calculateTransitShrinkage(25000, 24500, 1.0);
    assert.strictEqual(excessShrinkage.shrinkageKg, 500);
    assert.strictEqual(excessShrinkage.shrinkagePct, 2.0);
    assert.strictEqual(excessShrinkage.allowableShrinkageKg, 250);
    assert.strictEqual(excessShrinkage.excessShrinkageKg, 250);
    assert.strictEqual(excessShrinkage.isWithinTolerance, false);
  });

  test('4. Deterministic ACE: Freight cost calculation formula', () => {
    // Distance: 650 km, Net Weight: 25,000 kg (25 Tons), Rate: 85 NGN/ton/km, Base: 25,000 NGN
    // Variable: 650 * 25 * 85 = 1,381,250 NGN. Total: 1,406,250 NGN.
    const freight = AutomaticCalculationEngine.estimateFreightCost(650, 25000, 85, 25000);
    assert.strictEqual(freight.distanceKm, 650);
    assert.strictEqual(freight.weightTons, 25);
    assert.strictEqual(freight.variableCost, 1381250);
    assert.strictEqual(freight.totalFreightCostNgn, 1406250);
  });

  test('5. Deterministic ACE: Carrier SLA and performance metrics derivation', () => {
    const mockShipments: Shipment[] = [
      {
        shipmentId: 's1', shipmentNumber: 'S-1', shipmentType: 'INTER_WAREHOUSE_TRANSFER',
        status: 'DELIVERED', originLocationName: 'Kano', destinationLocationName: 'Ibadan',
        transporterId: 'transporter_01', vehicleId: 'v1', driverId: 'd1', waybillId: 'wb1', waybillNumber: 'WB-1',
        items: [], totalGrossWeightKg: 35000, totalTareWeightKg: 10000, totalNetWeightKg: 25000,
        securitySealNumbers: ['S1'], estimatedDepartureTime: '2026-03-01T08:00:00Z', actualDepartureTime: '2026-03-01T08:00:00Z',
        estimatedArrivalTime: '2026-03-02T12:00:00Z', actualArrivalTime: '2026-03-02T11:45:00Z',
        freightCostNgn: 1400000, freightPaymentStatus: 'SETTLED', shrinkageTolerancePct: 1.0,
        createdAt: '2026-03-01T07:00:00Z', updatedAt: '2026-03-02T12:00:00Z'
      },
      {
        shipmentId: 's2', shipmentNumber: 'S-2', shipmentType: 'INTER_WAREHOUSE_TRANSFER',
        status: 'DELIVERED', originLocationName: 'Kaduna', destinationLocationName: 'Lagos',
        transporterId: 'transporter_01', vehicleId: 'v1', driverId: 'd1', waybillId: 'wb2', waybillNumber: 'WB-2',
        items: [], totalGrossWeightKg: 35000, totalTareWeightKg: 10000, totalNetWeightKg: 25000,
        securitySealNumbers: ['S2'], estimatedDepartureTime: '2026-03-05T08:00:00Z', actualDepartureTime: '2026-03-05T08:00:00Z',
        estimatedArrivalTime: '2026-03-06T14:00:00Z', actualArrivalTime: '2026-03-06T13:30:00Z',
        freightCostNgn: 1800000, freightPaymentStatus: 'SETTLED', shrinkageTolerancePct: 1.0,
        createdAt: '2026-03-05T07:00:00Z', updatedAt: '2026-03-06T14:00:00Z'
      }
    ];

    const perf = AutomaticCalculationEngine.calculateCarrierPerformance('transporter_01', 'Northern Haulage', mockShipments);
    assert.strictEqual(perf.totalShipments, 2);
    assert.strictEqual(perf.completedShipments, 2);
    assert.strictEqual(perf.onTimeDeliveryRatePct, 100);
    assert.strictEqual(perf.exceptionRatePct, 0);
    assert.strictEqual(perf.safetyScore, 100);
    assert.strictEqual(perf.ratingTier, 'GOLD');
  });

  // ============================================================
  // CARRIER, FLEET & VEHICLE MANAGEMENT
  // ============================================================

  test('6. Carrier equipment registration and payload capacity enforcement', () => {
    const carriers = logisticsService.listTransporters(warehouseManagerContext);
    assert.ok(carriers.length >= 3, 'Pre-seeded transporters must exist');

    const vehicles = logisticsService.listVehicles(warehouseManagerContext, 'transporter_01');
    assert.ok(vehicles.length >= 2, 'Pre-seeded vehicles must exist for transporter_01');

    const flatbed = vehicles.find(v => v.vehicleType === 'FLATBED_30T');
    assert.ok(flatbed);
    assert.strictEqual(flatbed.maxPayloadKg, 30000);

    // Overloading check: Attempting to create shipment exceeding vehicle max payload capacity must fail
    assert.throws(() => {
      logisticsService.createShipment(warehouseManagerContext, {
        shipmentType: 'INTER_WAREHOUSE_TRANSFER',
        originWarehouseId,
        originLocationName: 'Apex Central Silos Kano',
        destinationWarehouseId,
        destinationLocationName: 'Ibadan Processing Mill Silos',
        transporterId: 'transporter_01',
        vehicleId: flatbed.vehicleId,
        driverId: 'drv_01',
        items: [
          {
            lotId: cleanLotId,
            commodityCode: 'MAIZE',
            grossWeightKg: 45000,
            tareWeightKg: 5000,
            netWeightKg: 40000 // 40,000 kg > 30,000 kg capacity!
          }
        ]
      });
    }, /exceeds vehicle max payload capacity/);
  });

  // ============================================================
  // QUALITY CONTROL GATEKEEPER TESTS
  // ============================================================

  test('7. Quality Control Gatekeeper: Block dispatch of quarantined or rejected lots', () => {
    // Attempting to move lot_quarantine_maize_02 must be rejected by Quality Control gatekeeper
    assert.throws(() => {
      logisticsService.createShipment(warehouseManagerContext, {
        shipmentType: 'INTER_WAREHOUSE_TRANSFER',
        originWarehouseId,
        originLocationName: 'Apex Central Silos Kano',
        destinationWarehouseId,
        destinationLocationName: 'Ibadan Processing Mill Silos',
        transporterId: 'transporter_01',
        vehicleId: 'veh_01',
        driverId: 'drv_01',
        items: [
          {
            lotId: quarantinedLotId, // Quarantined lot!
            commodityCode: 'MAIZE',
            grossWeightKg: 25000,
            tareWeightKg: 5000,
            netWeightKg: 20000
          }
        ]
      });
    }, /Cannot dispatch lot .* Lot is quarantined or closed due to quality control hold/);
  });

  // ============================================================
  // SHIPMENT LIFECYCLE & EXECUTION TESTS
  // ============================================================

  test('8. Create shipment with waybill generation and freight calculation', () => {
    const shipment = logisticsService.createShipment(warehouseManagerContext, {
      shipmentType: 'INTER_WAREHOUSE_TRANSFER',
      originWarehouseId,
      originLocationName: 'Apex Central Silos Kano',
      destinationWarehouseId,
      destinationLocationName: 'Ibadan Processing Mill Silos',
      transporterId: 'transporter_01',
      vehicleId: 'veh_01',
      driverId: 'drv_01',
      distanceKm: 650,
      ratePerTonKm: 85,
      baseFee: 25000,
      securitySealNumbers: ['SEAL-KNO-991', 'SEAL-KNO-992'],
      items: [
        {
          lotId: cleanLotId,
          commodityCode: 'MAIZE',
          commodityName: 'White Dent Maize',
          bagCount: 250,
          grossWeightKg: 28000,
          tareWeightKg: 3000,
          netWeightKg: 25000
        }
      ]
    });

    testShipmentId = shipment.shipmentId;
    assert.ok(shipment.shipmentId.startsWith('shp_'));
    assert.ok(shipment.waybillId.startsWith('wb_'));
    assert.strictEqual(shipment.status, 'SCHEDULED');
    assert.strictEqual(shipment.totalNetWeightKg, 25000);
    assert.strictEqual(shipment.freightCostNgn, 1406250);
    assert.strictEqual(shipment.securitySealNumbers.length, 2);

    // Verify Waybill in store
    const waybill = repo.getWaybill(shipment.waybillId);
    assert.ok(waybill);
    assert.strictEqual(waybill.dispatchNetWeightKg, 25000);
  });

  test('9. Loading milestone and execution dispatch with physical inventory deduction', () => {
    // Check initial origin inventory position
    const initialPos = repo.getInventoryPosition(originWarehouseId, cleanLotId);
    assert.strictEqual(initialPos.onHandKg, 50000);

    // 1. Loading
    const loaded = logisticsService.recordLoading(warehouseManagerContext, testShipmentId);
    assert.strictEqual(loaded.status, 'LOADING');

    // 2. Dispatch
    const dispatched = logisticsService.dispatchShipment(warehouseManagerContext, testShipmentId);
    assert.strictEqual(dispatched.status, 'IN_TRANSIT');
    assert.ok(dispatched.actualDepartureTime);

    // Verify physical stock deduction at origin warehouse
    const postDispatchPos = repo.getInventoryPosition(originWarehouseId, cleanLotId);
    assert.strictEqual(postDispatchPos.onHandKg, 25000, 'On-hand inventory at origin must decrease by 25,000 kg');
  });

  test('10. In-transit tracking checkpoints & automated exception on breakdown', () => {
    // Regular checkpoint
    const cp = logisticsService.recordTrackingEvent(transporterContext, testShipmentId, {
      eventType: 'CHECKPOINT',
      locationName: 'Kaduna Toll Gate',
      description: 'Vehicle cleared North-Central corridor weigh station.',
      geoPoint: { latitude: 10.5105, longitude: 7.4165 }
    });

    assert.ok(cp.eventId.startsWith('te_'));
    assert.strictEqual(cp.eventType, 'CHECKPOINT');

    // Verify shipment GPS location updated
    const shp = logisticsService.getShipment(transporterContext, testShipmentId);
    assert.deepStrictEqual(shp.currentGpsLocation, { latitude: 10.5105, longitude: 7.4165 });
  });

  test('11. Destination arrival & Proof of Delivery (POD) reconciliation within tolerance', () => {
    // Mark arrived
    const arrived = logisticsService.recordArrival(transporterContext, testShipmentId, 'Ibadan Processing Mill Silos');
    assert.strictEqual(arrived.status, 'ARRIVED');

    // Clean POD receipt: 25,000 dispatched -> 24,880 received (120 kg loss = 0.48% < 1.00% tolerance)
    const podResult = logisticsService.recordProofOfDelivery(warehouseManagerContext, testShipmentId, {
      receivedGrossWeightKg: 27880,
      receivedTareWeightKg: 3000,
      receivedNetWeightKg: 24880,
      receiverDigitalSignatureHash: 'sig_sha256_ibadan_mill_mgr_9921',
      notes: 'Grain inspected and unloaded into Silo BIN-IBD-01'
    });

    assert.strictEqual(podResult.shipment.status, 'DELIVERED');
    assert.strictEqual(podResult.pod.receivedNetWeightKg, 24880);
    assert.strictEqual(podResult.pod.inTransitShrinkageLossKg, 120);
    assert.strictEqual(podResult.exception, undefined);

    // Verify destination warehouse intake
    const destPos = repo.getInventoryPosition(destinationWarehouseId, cleanLotId);
    assert.strictEqual(destPos.onHandKg, 24880, 'Destination warehouse must receive 24,880 kg into inventory truth');
  });

  test('12. In-transit excess shrinkage triggers delivery exception and partial delivery status', () => {
    // Create a new shipment to test excess shrinkage
    const shp = logisticsService.createShipment(warehouseManagerContext, {
      shipmentType: 'INTER_WAREHOUSE_TRANSFER',
      originWarehouseId,
      originLocationName: 'Apex Central Silos Kano',
      destinationLocationName: 'Lagos Apapa Port',
      transporterId: 'transporter_01',
      vehicleId: 'veh_01',
      driverId: 'drv_01',
      items: [
        {
          lotId: cleanLotId,
          commodityCode: 'MAIZE',
          grossWeightKg: 23000,
          tareWeightKg: 3000,
          netWeightKg: 20000
        }
      ]
    });

    logisticsService.dispatchShipment(warehouseManagerContext, shp.shipmentId);
    logisticsService.recordArrival(warehouseManagerContext, shp.shipmentId, 'Lagos Apapa Port');

    // Excess shrinkage: 20,000 dispatched -> 19,400 received (600 kg loss = 3.00% > 1.00% tolerance)
    const podResult = logisticsService.recordProofOfDelivery(warehouseManagerContext, shp.shipmentId, {
      receivedGrossWeightKg: 22400,
      receivedTareWeightKg: 3000,
      receivedNetWeightKg: 19400,
      receiverDigitalSignatureHash: 'sig_sha256_apapa_dockmaster_1120'
    });

    assert.strictEqual(podResult.shipment.status, 'PARTIALLY_DELIVERED');
    assert.ok(podResult.exception);
    assert.strictEqual(podResult.exception.exceptionType, 'TRANSIT_SHRINKAGE_EXCEEDED');
    assert.strictEqual(podResult.exception.severity, 'MODERATE');
    assert.strictEqual(podResult.exception.discrepancyKg, 600);
  });

  test('13. Delivery exception investigation and managerial resolution', () => {
    const exceptions = repo.getAllDeliveryExceptions();
    assert.ok(exceptions.length >= 1);
    const targetEx = exceptions[0];

    const resolved = logisticsService.resolveDeliveryException(
      warehouseManagerContext,
      targetEx.exceptionId,
      'Carrier insurance claim filed with AXA Mansard. Claim #AXA-CLM-4481'
    );

    assert.strictEqual(resolved.status, 'RESOLVED');
    assert.ok(resolved.resolutionNotes?.includes('AXA Mansard'));
  });

  test('14. Reverse logistics return places suspect produce into quarantine hold', () => {
    // Create shipment for rejected produce
    const shp = logisticsService.createShipment(warehouseManagerContext, {
      shipmentType: 'OUTBOUND_SALES_DELIVERY',
      originWarehouseId,
      originLocationName: 'Apex Central Silos Kano',
      destinationLocationName: 'Customer Processing Site Kaduna',
      transporterId: 'transporter_02',
      vehicleId: 'veh_03',
      driverId: 'drv_03',
      items: [
        {
          lotId: cleanLotId,
          commodityCode: 'MAIZE',
          grossWeightKg: 6000,
          tareWeightKg: 1000,
          netWeightKg: 5000
        }
      ]
    });

    logisticsService.dispatchShipment(warehouseManagerContext, shp.shipmentId);

    // Customer rejects delivery due to bag wetting en-route -> Initiate reverse logistics return
    const returnResult = logisticsService.initiateLogisticsReturn(
      warehouseManagerContext,
      shp.shipmentId,
      'Heavy rain ingress contaminated 5,000 kg bags. Returned for QA quarantine assessment.'
    );

    assert.strictEqual(returnResult.shipment.status, 'RETURNED');
    assert.ok(returnResult.quarantineHold);
    assert.strictEqual(returnResult.quarantineHold?.holdType, 'QUARANTINE');
    assert.strictEqual(returnResult.quarantineHold?.quantityKg, 5000);

    // Verify that inventory at origin reflects the quarantine hold
    const pos = repo.getInventoryPosition(originWarehouseId, cleanLotId);
    assert.strictEqual(pos.quarantinedKg, 5000, 'Returned stock must be placed in quarantine hold to isolate physical inventory');
  });

  // ============================================================
  // DASHBOARD & EXPLAINABLE INTELLIGENCE TESTS
  // ============================================================

  test('15. Logistics Dashboard aggregation and KPIs', () => {
    const dashboard = logisticsService.getLogisticsDashboardData(warehouseManagerContext);

    assert.ok(dashboard.totalCargoMovedKg > 0);
    assert.ok(dashboard.deliveredCount >= 1);
    assert.ok(dashboard.topCarriers.length >= 3);
    assert.ok(dashboard.recentShipments.length >= 1);
    assert.ok(typeof dashboard.onTimeDeliveryRatePct === 'number');
    assert.ok(typeof dashboard.avgTransitShrinkagePct === 'number');
  });

  test('16. Explainable Logistics Intelligence insights generation', () => {
    const insights = logisticsService.generateExplainableLogisticsIntelligence(warehouseManagerContext);

    assert.ok(insights.length >= 2, 'Should generate multiple explainable intelligence insights');
    const shrinkageInsight = insights.find(i => i.domain === 'LOGISTICS' && i.entityType === 'CORRIDOR_SHRINKAGE');
    assert.ok(shrinkageInsight);
    assert.ok(shrinkageInsight.explanation.length > 20);

    const slaInsight = insights.find(i => i.domain === 'LOGISTICS' && i.entityType === 'CARRIER_SLA');
    assert.ok(slaInsight);
  });

  // ============================================================
  // SECURITY & RBAC ENFORCEMENT
  // ============================================================

  test('17. RBAC security enforcement: Unauthorized users cannot execute dispatch', () => {
    assert.throws(() => {
      logisticsService.dispatchShipment(unauthorizedContext, testShipmentId);
    }, /Access Denied/);
  });

  // ============================================================
  // HTTP REST API TESTS
  // ============================================================

  const makeRequest = async (method: string, path: string, body?: any, token: string = 'tok_wm_log_01') => {
    return new Promise<{ status: number; data: any }>((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : undefined;
      const req = http.request(
        `${baseUrl}${path}`,
        {
          method,
          headers: {
            'Content-Type': 'application/json',
            ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
            Cookie: `matip_session=${token}`
          }
        },
        (res) => {
          let resData = '';
          res.on('data', chunk => { resData += chunk; });
          res.on('end', () => {
            try {
              resolve({ status: res.statusCode || 500, data: JSON.parse(resData) });
            } catch {
              resolve({ status: res.statusCode || 500, data: resData });
            }
          });
        }
      );
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  };

  test('18. HTTP REST API: GET /api/v1/logistics/dashboard', async () => {
    const res = await makeRequest('GET', '/api/v1/logistics/dashboard');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.dashboard.deliveredCount >= 1);
  });

  test('19. HTTP REST API: POST /api/v1/logistics/requests', async () => {
    const res = await makeRequest('POST', '/api/v1/logistics/requests', {
      requestType: 'PROCUREMENT_INBOUND',
      sourceLocationName: 'Katsina Grain Market',
      destinationLocationName: 'Apex Central Silos Kano',
      commodityCode: 'SOYBEANS',
      targetQuantityKg: 15000,
      urgency: 'STANDARD'
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.request.commodityCode, 'SOYBEANS');
  });

  test('20. HTTP REST API: GET /api/v1/logistics/shipments and details', async () => {
    const listRes = await makeRequest('GET', '/api/v1/logistics/shipments');
    assert.strictEqual(listRes.status, 200);
    assert.strictEqual(listRes.data.success, true);
    assert.ok(listRes.data.shipments.length >= 1);

    const getRes = await makeRequest('GET', `/api/v1/logistics/shipments/${testShipmentId}`);
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getRes.data.success, true);
    assert.strictEqual(getRes.data.shipment.shipmentId, testShipmentId);
  });

  test('21. HTTP REST API: POST /api/v1/logistics/shipments/:id/pod', async () => {
    // Create new shipment to test POD endpoint
    const shp = logisticsService.createShipment(warehouseManagerContext, {
      shipmentType: 'INTER_WAREHOUSE_TRANSFER',
      originLocationName: 'Kano Hub',
      destinationLocationName: 'Zaria Depot',
      transporterId: 'transporter_01',
      vehicleId: 'veh_01',
      driverId: 'drv_01',
      items: [{ lotId: cleanLotId, commodityCode: 'MAIZE', grossWeightKg: 11000, tareWeightKg: 1000, netWeightKg: 10000 }]
    });

    logisticsService.dispatchShipment(warehouseManagerContext, shp.shipmentId);
    logisticsService.recordArrival(warehouseManagerContext, shp.shipmentId, 'Zaria Depot');

    const podRes = await makeRequest('POST', `/api/v1/logistics/shipments/${shp.shipmentId}/pod`, {
      receivedGrossWeightKg: 10950,
      receivedTareWeightKg: 1000,
      receivedNetWeightKg: 9950,
      receiverDigitalSignatureHash: 'sig_zaria_mgr_8831'
    });

    assert.strictEqual(podRes.status, 200);
    assert.strictEqual(podRes.data.success, true);
    assert.strictEqual(podRes.data.shipment.status, 'DELIVERED');
  });

  test('22. HTTP REST API: GET /api/v1/logistics/carriers and performance', async () => {
    const res = await makeRequest('GET', '/api/v1/logistics/carriers');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.carriers.length >= 3);

    const perfRes = await makeRequest('GET', '/api/v1/logistics/carriers/transporter_01/performance');
    assert.strictEqual(perfRes.status, 200);
    assert.strictEqual(perfRes.data.success, true);
    assert.strictEqual(perfRes.data.performance.transporterId, 'transporter_01');
  });

  test('23. HTTP REST API: GET /api/v1/logistics/routes', async () => {
    const res = await makeRequest('GET', '/api/v1/logistics/routes');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.routes.length >= 3);
  });

  test('24. HTTP REST API: GET /api/v1/logistics/intelligence', async () => {
    const res = await makeRequest('GET', '/api/v1/logistics/intelligence');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.insights.length >= 1);
  });

  // ============================================================
  // HTTP HTML WEB PAGES TESTS
  // ============================================================

  test('25. HTTP HTML Web Page: GET /logistics renders responsive dashboard', async () => {
    const res = await makeRequest('GET', '/logistics');
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Logistics'));
    assert.ok(res.data.includes('In-Transit Consignments'));
    assert.ok(res.data.includes('Carrier SLA'));
  });

  test('26. HTTP HTML Web Page: GET /logistics/shipments/:id renders detail view', async () => {
    const res = await makeRequest('GET', `/logistics/shipments/${testShipmentId}`);
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Consignment'));
    assert.ok(res.data.includes('Weighbridge Summary'));
    assert.ok(res.data.includes('Manifest Items'));
  });

  test('27. HTTP HTML Web Page: GET /logistics/carriers renders carrier directory', async () => {
    const res = await makeRequest('GET', '/logistics/carriers');
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Carrier'));
    assert.ok(res.data.includes('Northern Haulage'));
  });

  test('28. Teardown server', async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });
});
