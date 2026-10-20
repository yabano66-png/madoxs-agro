/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 26 — Orders, Delivery & Proof of Delivery Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { WarehouseService } from '../src/services/warehouse-service.ts';
import { QualityControlService } from '../src/services/quality-service.ts';
import { LogisticsService } from '../src/services/logistics-service.ts';
import { OrderService } from '../src/services/order-service.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type {
  Warehouse,
  StorageBin,
  CommodityLot,
  CommodityMaster,
  Order
} from '../src/types/entities.ts';

describe('MATIP Module 26 — Orders, Delivery & Proof of Delivery System', { concurrency: 1 }, () => {
  let repo: MatipRepository;
  let authzService: AuthorizationService;
  let warehouseService: WarehouseService;
  let qualityService: QualityControlService;
  let logisticsService: LogisticsService;
  let orderService: OrderService;

  let adminContext: AuthContext;
  let buyerContext: AuthContext;
  let otherBuyerContext: AuthContext;
  let supplierContext: AuthContext;
  let otherSupplierContext: AuthContext;
  let unauthorizedContext: AuthContext;

  let warehouseId: string;
  let storageBinId: string;
  let cleanLotId: string;
  let quarantinedLotId: string;
  let rejectedLotId: string;

  let server: http.Server;
  let serverPort: number;
  let baseUrl: string;

  let createdOrderId: string;
  let activeShipmentId: string;

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    warehouseService = new WarehouseService(repo, authzService);
    qualityService = new QualityControlService(repo, authzService, warehouseService);
    logisticsService = new LogisticsService(repo, authzService, warehouseService);
    orderService = new OrderService(repo);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Register Parties
    repo.saveParty({
      partyId: 'pty_buyer_main',
      partyType: 'ORGANIZATION',
      legalName: 'Flour Mills of Nigeria Plc',
      phoneNumber: '+2348033333333',
      emailAddress: 'procurement@fmn.ng',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_buyer_other',
      partyType: 'ORGANIZATION',
      legalName: 'Olam Agri Nigeria Ltd',
      phoneNumber: '+2348044444444',
      emailAddress: 'grains@olam.ng',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_seller_01',
      partyType: 'ORGANIZATION',
      legalName: 'Premier Sahel Grain Suppliers',
      phoneNumber: '+2348055555555',
      emailAddress: 'sales@sahelgrains.ng',
      status: 'ACTIVE'
    });

    repo.saveParty({
      partyId: 'pty_seller_02',
      partyType: 'ORGANIZATION',
      legalName: 'Savannah Agro Commodities',
      phoneNumber: '+2348066666666',
      emailAddress: 'info@savannahagro.ng',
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
        userId: 'usr_buyer_fmn',
        partyId: 'pty_buyer_main',
        email: 'procurement@fmn.ng',
        phoneNumber: '+2348033333333',
        isEmailVerified: true,
        isPhoneVerified: true,
        status: 'ACTIVE',
        kycStatus: 'VERIFIED',
        profileComplete: true,
        createdAt: now,
        updatedAt: now,
        fullName: 'FMN Procurement Lead'
      },
      roles: ['BUYER'],
      activeRole: 'BUYER',
      sessionToken: 'tok_buyer'
    };

    otherBuyerContext = {
      user: {
        userId: 'usr_buyer_olam',
        partyId: 'pty_buyer_other',
        email: 'grains@olam.ng',
        phoneNumber: '+2348044444444',
        isEmailVerified: true,
        isPhoneVerified: true,
        status: 'ACTIVE',
        kycStatus: 'VERIFIED',
        profileComplete: true,
        createdAt: now,
        updatedAt: now,
        fullName: 'Olam Buyer'
      },
      roles: ['BUYER'],
      activeRole: 'BUYER',
      sessionToken: 'tok_other_buyer'
    };

    supplierContext = {
      user: {
        userId: 'usr_seller_01',
        partyId: 'pty_seller_01',
        email: 'sales@sahelgrains.ng',
        phoneNumber: '+2348055555555',
        isEmailVerified: true,
        isPhoneVerified: true,
        status: 'ACTIVE',
        kycStatus: 'VERIFIED',
        profileComplete: true,
        createdAt: now,
        updatedAt: now,
        fullName: 'Sahel Sales Director'
      },
      roles: ['SUPPLIER'],
      activeRole: 'SUPPLIER',
      sessionToken: 'tok_supplier'
    };

    otherSupplierContext = {
      user: {
        userId: 'usr_seller_02',
        partyId: 'pty_seller_02',
        email: 'info@savannahagro.ng',
        phoneNumber: '+2348066666666',
        isEmailVerified: true,
        isPhoneVerified: true,
        status: 'ACTIVE',
        kycStatus: 'VERIFIED',
        profileComplete: true,
        createdAt: now,
        updatedAt: now,
        fullName: 'Savannah Seller'
      },
      roles: ['SUPPLIER'],
      activeRole: 'SUPPLIER',
      sessionToken: 'tok_other_supplier'
    };

    unauthorizedContext = {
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
        fullName: 'Unregistered Guest'
      },
      roles: ['FARMER'],
      activeRole: 'FARMER',
      sessionToken: 'tok_guest'
    };

    // Save users and sessions in repo
    repo.saveUser(adminContext.user as any);
    repo.saveUser(buyerContext.user as any);
    repo.saveUser(otherBuyerContext.user as any);
    repo.saveUser(supplierContext.user as any);
    repo.saveUser(unauthorizedContext.user as any);

    repo.saveSession({ token: 'tok_admin', userId: adminContext.user.userId, partyId: adminContext.user.partyId, roles: adminContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_buyer', userId: buyerContext.user.userId, partyId: buyerContext.user.partyId, roles: buyerContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_other_buyer', userId: otherBuyerContext.user.userId, partyId: otherBuyerContext.user.partyId, roles: otherBuyerContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_supplier', userId: supplierContext.user.userId, partyId: supplierContext.user.partyId, roles: supplierContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: 'tok_guest', userId: unauthorizedContext.user.userId, partyId: unauthorizedContext.user.partyId, roles: unauthorizedContext.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    // 3. Seed Commodity Master
    const maizeMaster: CommodityMaster = {
      commodityCode: 'MAIZE',
      commodityName: 'White Maize Grains',
      standardMoisturePct: 12.5,
      maxAcceptableMoisturePct: 15.0,
      standardForeignMatterPct: 2.0,
      maxAcceptableForeignMatterPct: 4.0,
      standardAflatoxinPpb: 10,
      maxAcceptableAflatoxinPpb: 20,
      standardBrokenGrainsPct: 3.0,
      maxAcceptableBrokenGrainsPct: 6.0,
      standardDefectiveGrainsPct: 2.0,
      maxAcceptableDefectiveGrainsPct: 5.0,
      densityKgPerM3: 720,
      baseFairPricePerKg: 350
    };
    repo.saveCommodityMaster(maizeMaster);

    // 4. Warehouse & Physical Inventory setup
    const wh: Warehouse = {
      warehouseId: 'wh_kano_hub_01',
      name: 'Kano Central Grain Silos',
      code: 'WH-KNO-01',
      organizationId: 'org_madox_north',
      capacityMt: 10000,
      currentOccupancyMt: 1500,
      status: 'ACTIVE',
      facilityType: 'GRAIN_SILO',
      address: {
        street: 'Plot 10 Industrial Area',
        city: 'Kano',
        state: 'Kano',
        postalCode: '700001',
        country: 'NGA'
      },
      gpsCoordinates: { latitude: 12.0022, longitude: 8.592 },
      climateControl: 'AMBIENT_VENTILATED',
      securityFeatures: ['24_7_CCTV', 'PERIMETER_FENCE'],
      weighbridgeAvailable: true,
      weighbridgeCapacityMt: 80,
      dockDoors: 4,
      managerPartyId: 'pty_manager',
      operatingHours: '06:00 - 22:00',
      activeHoldsCount: 0,
      createdAt: now,
      updatedAt: now
    };
    repo.saveWarehouse(wh);
    warehouseId = wh.warehouseId;

    const bin: StorageBin = {
      binId: 'bin_kno_01',
      warehouseId,
      binCode: 'BIN-KNO-SILO-1',
      capacityKg: 500000,
      currentWeightKg: 100000,
      commodityCode: 'MAIZE',
      status: 'AVAILABLE',
      row: 'A',
      aisle: '1',
      level: '1',
      binType: 'BULK_SILO',
      createdAt: now,
      updatedAt: now
    };
    repo.saveStorageBin(bin);
    storageBinId = bin.binId;

    // Clean Lot with 100,000 kg available
    cleanLotId = 'lot_test_clean_mz';
    const cleanLot: CommodityLot = {
      lotId: cleanLotId,
      lotNumber: 'LOT-KNO-2026-001',
      sourceType: 'COMMERCIAL_SUPPLY',
      organizationId: 'org_madox_north',
      commodityCode: 'MAIZE',
      commodityName: 'White Maize Grains',
      grade: 'GRADE_1',
      initialWeightKg: 100000,
      currentWeightKg: 100000,
      standardMoisturePct: 12.5,
      standardForeignMatterPct: 1.5,
      traceabilityCode: 'TRC-KNO-MZ-001',
      facilityId: warehouseId,
      status: 'COMMERCIALLY_AVAILABLE',
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityLot(cleanLot);

    // Initial physical ledger entry & position
    repo.recordInventoryMovement({
      entryId: 'ent_clean_mz_01',
      warehouseId,
      lotId: cleanLotId,
      binId: storageBinId,
      commodityCode: 'MAIZE',
      movementType: 'INTAKE',
      quantityDeltaKg: 100000,
      runningBalanceKg: 100000,
      reservedDeltaKg: 0,
      allocatedDeltaKg: 0,
      heldDeltaKg: 0,
      quarantinedDeltaKg: 0,
      damagedDeltaKg: 0,
      userId: adminContext.user.userId,
      recordedAt: now
    });

    // Quarantined Lot
    quarantinedLotId = 'lot_test_quarantine_mz';
    const qLot: CommodityLot = {
      lotId: quarantinedLotId,
      lotNumber: 'LOT-KNO-2026-Q01',
      sourceType: 'COMMERCIAL_SUPPLY',
      organizationId: 'org_madox_north',
      commodityCode: 'MAIZE',
      grade: 'GRADE_3',
      initialWeightKg: 20000,
      currentWeightKg: 20000,
      facilityId: warehouseId,
      status: 'QUARANTINED',
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityLot(qLot);

    // Place quarantine hold on qLot
    repo.saveInventoryHold({
      holdId: 'hld_test_q01',
      warehouseId,
      lotId: quarantinedLotId,
      binId: storageBinId,
      holdType: 'QUARANTINE',
      quantityKg: 20000,
      reason: 'High moisture detected',
      status: 'ACTIVE',
      createdByUserId: adminContext.user.userId,
      createdAt: now,
      updatedAt: now
    });

    // Rejected Lot in Quality Control
    rejectedLotId = 'lot_test_rejected_mz';
    const rLot: CommodityLot = {
      lotId: rejectedLotId,
      lotNumber: 'LOT-KNO-2026-R01',
      sourceType: 'COMMERCIAL_SUPPLY',
      organizationId: 'org_madox_north',
      commodityCode: 'MAIZE',
      grade: 'SAMPLE_GRADE',
      initialWeightKg: 15000,
      currentWeightKg: 15000,
      facilityId: warehouseId,
      status: 'REJECTED',
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityLot(rLot);

    // Create rejected inspection record
    repo.saveQualityInspection({
      inspectionId: 'insp_test_rej_01',
      inspectionNumber: 'QA-2026-REJ01',
      lotId: rejectedLotId,
      commodityCode: 'MAIZE',
      inspectorUserId: adminContext.user.userId,
      inspectionType: 'RECEIVING_INTAKE',
      status: 'REJECTED',
      compositeGrade: 'SAMPLE_GRADE',
      compositeAcceptable: false,
      isSubstandardQuarantined: true,
      hasManagerialOverride: false,
      overallConfidenceScore: 98,
      createdAt: now,
      updatedAt: now
    });

    // 5. Start Server for HTTP tests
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
      if (!reqHeaders['Cookie'] && !reqHeaders['cookie']) {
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
          let responseBody = '';
          res.on('data', (chunk) => {
            responseBody += chunk;
          });
          res.on('end', () => {
            let data: any = responseBody;
            try {
              data = JSON.parse(responseBody);
            } catch {
              // HTML string
            }
            resolve({ status: res.statusCode || 500, data, headers: res.headers });
          });
        }
      );
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  }

  // ============================================================
  // UNIT TESTS: AUTOMATIC CALCULATION ENGINE (ACE)
  // ============================================================

  test('1. ACE: calculateOrderTotals determines server-side totals accurately', () => {
    const items = [
      { quantityMt: 10, unitPrice: 300000, subtotalValue: 3000000 },
      { quantityMt: 5, unitPrice: 400000, subtotalValue: 2000000 }
    ];

    const result = AutomaticCalculationEngine.calculateOrderTotals(items, {
      platformFeePct: 0.025, // 2.5%
      deliveryFee: 150000,
      taxPct: 0,
      discountAmount: 50000
    });

    assert.strictEqual(result.subtotal, 5000000);
    assert.strictEqual(result.platformFee, 125000); // 2.5% of 5,000,000
    assert.strictEqual(result.deliveryFee, 150000);
    assert.strictEqual(result.discountAmount, 50000);
    // total = 5,000,000 + 125,000 + 150,000 - 50,000 = 5,225,000
    assert.strictEqual(result.totalOrderValue, 5225000);
  });

  test('2. ACE: calculateOrderFulfillmentProgress tracks dispatched and delivered weights', () => {
    const items: any[] = [
      {
        itemId: 'itm_01',
        quantityKg: 10000,
        dispatchedQuantityKg: 10000,
        deliveredQuantityKg: 6000,
        status: 'DISPATCHED'
      },
      {
        itemId: 'itm_02',
        quantityKg: 5000,
        dispatchedQuantityKg: 5000,
        deliveredQuantityKg: 5000,
        status: 'DELIVERED'
      }
    ];

    const progress = AutomaticCalculationEngine.calculateOrderFulfillmentProgress(items);
    assert.strictEqual(progress.totalOrderedKg, 15000);
    assert.strictEqual(progress.totalDispatchedKg, 15000);
    assert.strictEqual(progress.totalDeliveredKg, 11000);
    assert.strictEqual(progress.fulfillmentPct, 73.33);
    assert.strictEqual(progress.fulfillmentStatus, 'PARTIALLY_DELIVERED');
  });

  test('3. ACE: calculateOrderCycleTime calculates cycle duration in hours', () => {
    const start = '2026-10-01T08:00:00Z';
    const end = '2026-10-02T14:30:00Z'; // 30.5 hours later
    const duration = AutomaticCalculationEngine.calculateOrderCycleTime(start, end);
    assert.strictEqual(duration, 30.5);
  });

  test('4. ACE: calculateVendorFulfillmentMetrics scores vendor SLA and dispute rates', () => {
    const sampleOrders: any[] = [
      { sellerPartyId: 'pty_seller_01', status: 'COMPLETED' },
      { sellerPartyId: 'pty_seller_01', status: 'DELIVERED' },
      { sellerPartyId: 'pty_seller_01', status: 'DISPUTED' },
      { sellerPartyId: 'pty_seller_01', status: 'COMPLETED' }
    ];

    const metrics = AutomaticCalculationEngine.calculateVendorFulfillmentMetrics('pty_seller_01', sampleOrders);
    assert.strictEqual(metrics.totalOrders, 4);
    assert.strictEqual(metrics.fulfilledOrders, 3);
    assert.strictEqual(metrics.fulfillmentRatePct, 75);
    assert.strictEqual(metrics.disputeRatePct, 25);
    // score = 75 - (25 * 2) = 25
    assert.strictEqual(metrics.performanceScore, 25);
  });

  // ============================================================
  // QUALITY CONTROL GATEKEEPER TESTS
  // ============================================================

  test('5. Quality Gatekeeper: Blocks order creation when produce lot has active Quarantine Hold', () => {
    assert.throws(
      () => {
        orderService.createOrder(buyerContext, {
          deliveryAddress: {
            recipientName: 'FMN Mill',
            recipientPhone: '+2348033333333',
            deliveryAddress: 'Industrial Zone',
            city: 'Lagos',
            stateProvince: 'Lagos',
            country: 'NGA'
          },
          items: [
            {
              commodityCode: 'MAIZE',
              lotId: quarantinedLotId,
              warehouseId,
              quantityMt: 10,
              unitPrice: 300000
            }
          ]
        });
      },
      (err: any) => err.message.includes('Quarantine Hold')
    );
  });

  test('6. Quality Gatekeeper: Blocks order creation when produce lot is Rejected by QA inspection', () => {
    assert.throws(
      () => {
        orderService.createOrder(buyerContext, {
          deliveryAddress: {
            recipientName: 'FMN Mill',
            recipientPhone: '+2348033333333',
            deliveryAddress: 'Industrial Zone',
            city: 'Lagos',
            stateProvince: 'Lagos',
            country: 'NGA'
          },
          items: [
            {
              commodityCode: 'MAIZE',
              lotId: rejectedLotId,
              warehouseId,
              quantityMt: 10,
              unitPrice: 300000
            }
          ]
        });
      },
      (err: any) => err.message.includes('rejected by Quality Control')
    );
  });

  // ============================================================
  // INVENTORY RESERVATION & CONCURRENCY OVERSOLD PROTECTION
  // ============================================================

  test('7. Inventory Reservation: Atomically reserves stock and creates order upon sufficient inventory', () => {
    const result = orderService.createOrder(buyerContext, {
      deliveryAddress: {
        recipientName: 'FMN Flour Mills Receiving',
        recipientPhone: '+2348033333333',
        deliveryAddress: 'Old Dock Road, Apapa',
        city: 'Lagos',
        stateProvince: 'Lagos',
        country: 'NGA',
        deliveryInstructions: 'Deliver to Silo Intake 3'
      },
      deliveryFee: 150000,
      items: [
        {
          commodityCode: 'MAIZE',
          lotId: cleanLotId,
          warehouseId,
          quantityMt: 30, // 30,000 kg
          unitPrice: 320000,
          qualityGrade: 'GRADE_1'
        }
      ]
    });

    createdOrderId = result.order.orderId;
    assert.strictEqual(result.order.status, 'CONFIRMED');
    assert.strictEqual(result.order.fulfillmentStatus, 'ALLOCATED');
    assert.strictEqual(result.order.subtotal, 9600000); // 30 * 320,000
    assert.ok(result.items[0].reservationId, 'Must have created an inventory reservation');

    // Verify physical warehouse reservation
    const position = repo.getInventoryPosition(warehouseId, cleanLotId);
    assert.strictEqual(position.onHandKg, 100000); // on-hand untouched until physical dispatch
    assert.strictEqual(position.reservedKg, 30000);
    assert.strictEqual(position.availableKg, 70000); // 100,000 - 30,000
  });

  test('8. Oversell Protection: Rejects order exceeding available inventory', () => {
    // Current available is 70,000 kg (70 MT)
    assert.throws(
      () => {
        orderService.createOrder(buyerContext, {
          deliveryAddress: {
            recipientName: 'FMN Mill',
            recipientPhone: '+2348033333333',
            deliveryAddress: 'Apapa',
            city: 'Lagos',
            stateProvince: 'Lagos',
            country: 'NGA'
          },
          items: [
            {
              commodityCode: 'MAIZE',
              lotId: cleanLotId,
              warehouseId,
              quantityMt: 80, // 80,000 kg requested > 70,000 available
              unitPrice: 320000
            }
          ]
        });
      },
      (err: any) => err.message.includes('Insufficient inventory')
    );
  });

  test('9. Concurrency Protection: Concurrent checkouts prevent over-allocation', () => {
    // Current available is 70,000 kg.
    // Order A requests 50,000 kg (50 MT) -> Succeeds, leaving 20,000 kg.
    // Order B requests 30,000 kg (30 MT) -> Must fail because 30,000 > 20,000 remaining.
    const orderA = orderService.createOrder(buyerContext, {
      deliveryAddress: {
        recipientName: 'FMN Mill A',
        recipientPhone: '+2348033333333',
        deliveryAddress: 'Apapa',
        city: 'Lagos',
        stateProvince: 'Lagos',
        country: 'NGA'
      },
      items: [
        {
          commodityCode: 'MAIZE',
          lotId: cleanLotId,
          warehouseId,
          quantityMt: 50,
          unitPrice: 320000
        }
      ]
    });

    assert.strictEqual(orderA.order.status, 'CONFIRMED');

    // Attempting order B immediately after
    assert.throws(
      () => {
        orderService.createOrder(otherBuyerContext, {
          deliveryAddress: {
            recipientName: 'Olam Depot',
            recipientPhone: '+2348044444444',
            deliveryAddress: 'Ikeja',
            city: 'Lagos',
            stateProvince: 'Lagos',
            country: 'NGA'
          },
          items: [
            {
              commodityCode: 'MAIZE',
              lotId: cleanLotId,
              warehouseId,
              quantityMt: 30, // Exceeds remaining 20,000 kg
              unitPrice: 320000
            }
          ]
        });
      },
      (err: any) => err.message.includes('Insufficient inventory')
    );

    // Cancel order A to free up stock for subsequent lifecycle tests
    orderService.cancelOrder(adminContext, orderA.order.orderId, 'Clean up concurrency test');
    const posAfterCancel = repo.getInventoryPosition(warehouseId, cleanLotId);
    assert.strictEqual(posAfterCancel.availableKg, 70000); // 50,000 restored
  });

  // ============================================================
  // OPERATIONAL WORKFLOW: PICKING & PACKING
  // ============================================================

  test('10. Operational Fulfillment: Start picking transitions status to PROCESSING and logs timeline', () => {
    const res = orderService.startPicking(supplierContext, createdOrderId);
    assert.strictEqual(res.order.status, 'PROCESSING');

    const timeline = repo.getOrderTimeline(createdOrderId);
    const pickEvent = timeline.find(e => e.eventType === 'PICKING_STARTED');
    assert.ok(pickEvent, 'Picking event must be recorded in timeline');
  });

  test('11. Operational Fulfillment: Packing order sets fulfillment state to READY_FOR_DISPATCH', () => {
    const res = orderService.packOrder(supplierContext, createdOrderId, { bagCount: 600, notes: '600x50kg bags packed' });
    assert.strictEqual(res.order.fulfillmentStatus, 'READY_FOR_DISPATCH');

    const timeline = repo.getOrderTimeline(createdOrderId);
    const packEvent = timeline.find(e => e.eventType === 'PACKED');
    assert.ok(packEvent, 'Packed event must be recorded in timeline');
  });

  // ============================================================
  // LOGISTICS & SHIPMENT INTEGRATION (Module 25)
  // ============================================================

  test('12. Logistics Integration: Books waybill and creates shipment via LogisticsService', () => {
    const res = orderService.createShipmentForOrder(supplierContext, createdOrderId, {
      transporterId: 'transporter_01',
      vehicleId: 'veh_01',
      driverId: 'drv_01',
      originWarehouseId: warehouseId,
      originLocationName: 'Kano Central Grain Silos',
      securitySealNumbers: ['SEAL-ORD-2026-01']
    });

    activeShipmentId = res.shipment.shipmentId;
    assert.ok(res.shipment.status === 'SCHEDULED' || res.shipment.status === 'PLANNED');
    assert.ok(res.shipment.waybillNumber.startsWith('WB-'));
    assert.strictEqual(res.fulfillment.waybillNumber, res.shipment.waybillNumber);

    const timeline = repo.getOrderTimeline(createdOrderId);
    const shipEvent = timeline.find(e => e.eventType === 'SHIPMENT_CREATED');
    assert.ok(shipEvent);
  });

  test('13. Dispatch Execution: Dispatches shipment, physically deducts warehouse inventory, and updates order items', () => {
    const res = orderService.dispatchOrderShipment(supplierContext, createdOrderId, activeShipmentId, {
      actualGrossWeightKg: 42000,
      actualTareWeightKg: 12000, // net = 30,000 kg
      verifiedSealNumbers: ['SEAL-ORD-2026-01'],
      scaleTicketReference: 'WB-OUT-0099'
    });

    assert.strictEqual(res.order.status, 'IN_FULFILMENT');
    assert.strictEqual(res.order.fulfillmentStatus, 'DISPATCHED');
    assert.ok(res.shipment.status === 'IN_TRANSIT' || res.shipment.status === 'DISPATCHED');

    // Verify physical warehouse stock deduction
    const pos = repo.getInventoryPosition(warehouseId, cleanLotId);
    assert.strictEqual(pos.onHandKg, 70000); // 100,000 - 30,000 physically deducted
    assert.strictEqual(pos.reservedKg, 0); // reservation consumed into dispatch

    // Verify item dispatched quantity
    const items = repo.getOrderItems(createdOrderId);
    assert.strictEqual(items[0].dispatchedQuantityKg, 30000);
    assert.strictEqual(items[0].status, 'DISPATCHED');
  });

  // ============================================================
  // PROOF OF DELIVERY (POD) & SETTLEMENT ELIGIBILITY
  // ============================================================

  test('14. Proof of Delivery: Confirming delivery records POD, validates shrinkage, and marks order eligible for settlement', () => {
    const deliveryRes = orderService.confirmOrderDelivery(supplierContext, createdOrderId, activeShipmentId, {
      recipientName: 'Alhaji Sani - FMN Head of Stores',
      recipientDesignation: 'Receiving Officer',
      signatureUrl: 'https://cdn.madox.ng/signatures/pod_sani.png',
      otpCode: '889900',
      receivedGrossWeightKg: 41925,
      receivedTareWeightKg: 12000, // received net = 29,925 kg (75 kg transit loss = 0.25% shrinkage)
      notes: 'Delivered in good condition'
    });

    assert.strictEqual(deliveryRes.order.status, 'DELIVERED');
    assert.strictEqual(deliveryRes.order.fulfillmentStatus, 'DELIVERED');
    assert.strictEqual(deliveryRes.pod.status, 'CONFIRMED');
    assert.strictEqual(deliveryRes.pod.shrinkagePct, 0.25);
    assert.strictEqual(deliveryRes.pod.isShrinkageExcessive, false);
    assert.strictEqual(deliveryRes.settlementEligible, true, 'Order must become settlement eligible upon confirmed POD');
    assert.strictEqual(deliveryRes.order.settlementStatus, 'ELIGIBLE');

    const timeline = repo.getOrderTimeline(createdOrderId);
    const podEvent = timeline.find(e => e.eventType === 'POD_CONFIRMED');
    assert.ok(podEvent, 'POD event must be logged in timeline');
  });

  test('15. Order Completion: Finalizing order acceptance transitions status to COMPLETED', () => {
    const completed = orderService.completeOrder(buyerContext, createdOrderId);
    assert.strictEqual(completed.status, 'COMPLETED');
    assert.ok(completed.completedAt);
    assert.strictEqual(completed.settlementEligible, true);
  });

  // ============================================================
  // PARTIAL FULFILLMENT TESTS
  // ============================================================

  test('16. Partial Fulfillment: Multi-shipment order correctly updates fulfillment state to PARTIALLY_FULFILLED', () => {
    const partOrder = orderService.createOrder(buyerContext, {
      deliveryAddress: {
        recipientName: 'FMN Apapa',
        recipientPhone: '+2348033333333',
        deliveryAddress: 'Dock 2',
        city: 'Lagos',
        stateProvince: 'Lagos',
        country: 'NGA'
      },
      items: [
        {
          commodityCode: 'MAIZE',
          lotId: cleanLotId,
          warehouseId,
          quantityMt: 20, // 20,000 kg total
          unitPrice: 320000
        }
      ]
    });

    const items = repo.getOrderItems(partOrder.order.orderId);
    items[0].dispatchedQuantityKg = 10000;
    items[0].deliveredQuantityKg = 10000; // 10 MT delivered, 10 MT remaining
    repo.saveOrderItems(partOrder.order.orderId, items);

    const progress = AutomaticCalculationEngine.calculateOrderFulfillmentProgress(items);
    assert.strictEqual(progress.fulfillmentPct, 50);
    assert.strictEqual(progress.fulfillmentStatus, 'PARTIALLY_DELIVERED');

    orderService.transitionOrderStatus(adminContext, partOrder.order.orderId, 'PARTIALLY_FULFILLED');
    const updated = repo.getOrder(partOrder.order.orderId)!;
    assert.strictEqual(updated.status, 'PARTIALLY_FULFILLED');

    // Clean up
    orderService.cancelOrder(adminContext, partOrder.order.orderId, 'Clean up test');
  });

  // ============================================================
  // ORDER CANCELLATION & RESERVATION RELEASE
  // ============================================================

  test('17. Order Cancellation: Releasing unfulfilled order restores physical inventory availability', () => {
    const cancelOrder = orderService.createOrder(buyerContext, {
      deliveryAddress: {
        recipientName: 'Test Cancel Recipient',
        recipientPhone: '+2348000000000',
        deliveryAddress: 'Airport Road',
        city: 'Kano',
        stateProvince: 'Kano',
        country: 'NGA'
      },
      items: [
        {
          commodityCode: 'MAIZE',
          lotId: cleanLotId,
          warehouseId,
          quantityMt: 10, // 10,000 kg
          unitPrice: 300000
        }
      ]
    });

    const posDuringOrder = repo.getInventoryPosition(warehouseId, cleanLotId);
    const availBeforeCancel = posDuringOrder.availableKg;

    const cancelled = orderService.cancelOrder(buyerContext, cancelOrder.order.orderId, 'Customer changed mind');
    assert.strictEqual(cancelled.status, 'CANCELLED');
    assert.strictEqual(cancelled.fulfillmentStatus, 'CANCELLED');

    const posAfterCancel = repo.getInventoryPosition(warehouseId, cleanLotId);
    assert.strictEqual(posAfterCancel.availableKg, availBeforeCancel + 10000);
  });

  test('18. Order Cancellation: Cannot cancel completed order without return workflow', () => {
    assert.throws(
      () => {
        orderService.cancelOrder(buyerContext, createdOrderId, 'Try cancelling completed order');
      },
      (err: any) => err.message.includes('Cannot cancel order in status COMPLETED')
    );
  });

  // ============================================================
  // REVERSE LOGISTICS & QUARANTINE RETURN
  // ============================================================

  test('19. Reverse Logistics: Returning delivered goods places produce into QUARANTINE hold', () => {
    const retOrder = orderService.createOrder(buyerContext, {
      deliveryAddress: {
        recipientName: 'Damaged Goods Receiver',
        recipientPhone: '+2348033333333',
        deliveryAddress: 'Ikeja Depot',
        city: 'Lagos',
        stateProvince: 'Lagos',
        country: 'NGA'
      },
      items: [
        {
          commodityCode: 'MAIZE',
          lotId: cleanLotId,
          warehouseId,
          quantityMt: 5,
          unitPrice: 320000
        }
      ]
    });

    // Create and dispatch shipment
    const shipRes = orderService.createShipmentForOrder(supplierContext, retOrder.order.orderId, {
      transporterId: 'transporter_01',
      vehicleId: 'veh_01',
      driverId: 'drv_01',
      originWarehouseId: warehouseId,
      originLocationName: 'Kano Silos'
    });

    orderService.dispatchOrderShipment(supplierContext, retOrder.order.orderId, shipRes.shipment.shipmentId, {
      actualGrossWeightKg: 17000,
      actualTareWeightKg: 12000,
      verifiedSealNumbers: ['SEAL-RET-01']
    });

    // Execute reverse return
    const returnRes = orderService.returnOrder(supplierContext, retOrder.order.orderId, {
      shipmentId: shipRes.shipment.shipmentId,
      reason: 'Bags soaked in transit water damage'
    });

    assert.strictEqual(returnRes.order.status, 'RETURNED');
    assert.strictEqual(returnRes.returnShipment?.status, 'RETURNED');
    assert.ok(returnRes.quarantineHold, 'Returned goods must be quarantined');
    assert.strictEqual(returnRes.order.settlementEligible, false);

    // Clean up test quarantine hold so remaining tests can order from cleanLotId
    if (returnRes.quarantineHold) {
      warehouseService.releaseHold(adminContext, returnRes.quarantineHold.holdId, 'Test cleanup release');
    }
  });

  // ============================================================
  // DISPUTES & CUSTOMER CARE
  // ============================================================

  test('20. Commercial Dispute: Opening dispute freezes settlement eligibility', () => {
    const dispOrder = orderService.createOrder(buyerContext, {
      deliveryAddress: {
        recipientName: 'Dispute Depot',
        recipientPhone: '+2348033333333',
        deliveryAddress: 'Apapa',
        city: 'Lagos',
        stateProvince: 'Lagos',
        country: 'NGA'
      },
      items: [
        {
          commodityCode: 'MAIZE',
          lotId: cleanLotId,
          warehouseId,
          quantityMt: 5,
          unitPrice: 320000
        }
      ]
    });

    const disputed = orderService.disputeOrder(buyerContext, dispOrder.order.orderId, 'Quality spec discrepancy: High broken kernels');
    assert.strictEqual(disputed.status, 'DISPUTED');
    assert.strictEqual(disputed.disputeStatus, 'OPEN');
    assert.strictEqual(disputed.settlementEligible, false);

    // Resolve dispute
    const resolved = orderService.resolveDispute(adminContext, dispOrder.order.orderId, {
      outcome: 'COMPLETED',
      notes: 'Price adjustment agreed off-platform'
    });
    assert.strictEqual(resolved.status, 'COMPLETED');
    assert.strictEqual(resolved.disputeStatus, 'RESOLVED');
    assert.strictEqual(resolved.settlementEligible, true);
  });

  // ============================================================
  // MULTI-VENDOR ORDERS
  // ============================================================

  test('21. Multi-Vendor Order: Creates parent order and linked vendor sub-orders', () => {
    const mvRes = orderService.createMultiVendorOrder(buyerContext, {
      deliveryAddress: {
        recipientName: 'Dangote Conglomerate Intake',
        recipientPhone: '+2348033333333',
        deliveryAddress: 'Port Terminal',
        city: 'Lagos',
        stateProvince: 'Lagos',
        country: 'NGA'
      },
      deliveryFee: 250000,
      items: [
        {
          commodityCode: 'MAIZE',
          sellerPartyId: 'pty_seller_01',
          sellerName: 'Sahel Grains',
          quantityMt: 10,
          unitPrice: 300000
        },
        {
          commodityCode: 'MAIZE',
          sellerPartyId: 'pty_seller_02',
          sellerName: 'Savannah Agro',
          quantityMt: 5,
          unitPrice: 310000
        }
      ]
    });

    assert.strictEqual(mvRes.parentOrder.sellerPartyId, 'MULTI_VENDOR');
    assert.strictEqual(mvRes.parentOrder.status, 'CONFIRMED');
    assert.strictEqual(mvRes.vendorOrders.length, 2);
    assert.strictEqual(mvRes.vendorOrders[0].parentOrderId, mvRes.parentOrder.orderId);
    assert.strictEqual(mvRes.vendorOrders[1].parentOrderId, mvRes.parentOrder.orderId);
  });

  // ============================================================
  // SECURITY, RBAC & SCOPED ACCESS
  // ============================================================

  test('22. Security: Unauthorized buyer cannot access another buyer order', () => {
    assert.throws(
      () => {
        orderService.getOrder(otherBuyerContext, createdOrderId);
      },
      (err: any) => err.message.includes('Access Denied')
    );
  });

  test('23. Security: Guest user without permissions denied order creation', () => {
    assert.throws(
      () => {
        orderService.createOrder(unauthorizedContext, {
          deliveryAddress: {
            recipientName: 'Guest',
            recipientPhone: '+2348000000000',
            deliveryAddress: 'Nowhere',
            city: 'Abuja',
            stateProvince: 'FCT',
            country: 'NGA'
          },
          items: [
            { commodityCode: 'MAIZE', quantityMt: 1, unitPrice: 300000 }
          ]
        });
      },
      (err: any) => err.message.includes('Access Denied')
    );
  });

  // ============================================================
  // HTTP REST API ENDPOINTS
  // ============================================================

  test('24. HTTP REST API: GET /api/v1/orders/dashboard', async () => {
    const res = await makeRequest('GET', '/api/v1/orders/dashboard');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.dashboard.totalOrdersCount >= 1);
    assert.ok(typeof res.data.dashboard.averageOrderCycleTimeHours === 'number');
  });

  test('25. HTTP REST API: GET /api/v1/orders lists scoped orders', async () => {
    const res = await makeRequest('GET', '/api/v1/orders');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.orders.length >= 1);
  });

  test('26. HTTP REST API: POST /api/v1/orders creates order over REST', async () => {
    const res = await makeRequest('POST', '/api/v1/orders', {
      deliveryAddress: {
        recipientName: 'REST API Buyer',
        recipientPhone: '+2348033333333',
        deliveryAddress: 'Plot 55 Central Business District',
        city: 'Abuja',
        stateProvince: 'FCT',
        country: 'NGA'
      },
      deliveryFee: 120000,
      items: [
        {
          commodityCode: 'MAIZE',
          lotId: cleanLotId,
          warehouseId,
          quantityMt: 2,
          unitPrice: 320000
        }
      ]
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.order.status, 'CONFIRMED');
  });

  test('27. HTTP REST API: GET /api/v1/orders/:id returns full order details', async () => {
    const res = await makeRequest('GET', `/api/v1/orders/${createdOrderId}`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.order.orderId, createdOrderId);
    assert.ok(res.data.items.length >= 1);
    assert.ok(res.data.timeline.length >= 1);
  });

  // ============================================================
  // HTTP HTML WEB PAGES
  // ============================================================

  test('28. HTTP HTML Web Page: GET /orders renders orders dashboard', async () => {
    const res = await makeRequest('GET', '/orders');
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Commercial Orders & Fulfillment'));
    assert.ok(res.data.includes('Order Records & Fulfillments'));
  });

  test('29. HTTP HTML Web Page: GET /orders/:id renders order detail view', async () => {
    const res = await makeRequest('GET', `/orders/${createdOrderId}`);
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Order Items & Allocation'));
    assert.ok(res.data.includes('Fulfillment Timeline'));
  });

  test('30. HTTP HTML Web Page: GET /vendor/orders renders vendor workspace', async () => {
    const res = await makeRequest('GET', '/vendor/orders', undefined, { Cookie: 'matip_session=tok_supplier' });
    assert.strictEqual(res.status, 200);
    assert.ok(typeof res.data === 'string');
    assert.ok(res.data.includes('Vendor Fulfillment Workspace'));
    assert.ok(res.data.includes('Fulfillment Queue'));
  });

  test('31. Teardown server', async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });
});
