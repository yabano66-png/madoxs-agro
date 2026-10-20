import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { WarehouseService } from '../src/services/warehouse-service.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { CommodityLot } from '../src/types/entities.ts';

describe('MATIP Module 22 — Warehouse Management & Authoritative Inventory', () => {
  const repo = new MatipRepository();
  repo.seedCommodityMaster();
  const whService = new WarehouseService(repo);

  let adminContext: AuthContext;
  let managerContext: AuthContext;
  let operatorContext: AuthContext;
  let unauthorizedContext: AuthContext;

  let warehouseAId: string;
  let warehouseBId: string;
  let binA1Id: string;
  let binA2Id: string;
  let lot1Id: string;
  let lot2Id: string;

  test('setup test environment and seed baseline entities', () => {
    adminContext = {
      user: { userId: 'usr_admin', personId: 'per_admin', partyId: 'pty_admin' } as any,
      party: { partyId: 'pty_admin', legalName: 'Madox Global Admin' } as any,
      session: { token: 'tok_admin', userId: 'usr_admin', partyId: 'pty_admin', roles: ['MADOX_ADMIN'] } as any,
      roles: ['MADOX_ADMIN'],
      organization: { organizationId: 'org_madox', role: 'EXECUTIVE' } as any
    };

    managerContext = {
      user: { userId: 'usr_mgr', personId: 'per_mgr', partyId: 'pty_mgr' } as any,
      party: { partyId: 'pty_mgr', legalName: 'Kaduna Central Silo Ltd' } as any,
      session: { token: 'tok_mgr', userId: 'usr_mgr', partyId: 'pty_mgr', roles: ['WAREHOUSEMAN'] } as any,
      roles: ['WAREHOUSEMAN'],
      organization: { organizationId: 'org_silo_kd', role: 'MANAGER' } as any
    };

    operatorContext = {
      user: { userId: 'usr_op', personId: 'per_op', partyId: 'pty_op' } as any,
      party: { partyId: 'pty_op', legalName: 'Kaduna Silo Staff' } as any,
      session: { token: 'tok_op', userId: 'usr_op', partyId: 'pty_op', roles: ['WAREHOUSE_OPERATOR'] } as any,
      roles: ['WAREHOUSE_OPERATOR'],
      organization: { organizationId: 'org_silo_kd', role: 'STAFF' } as any
    };

    unauthorizedContext = {
      user: { userId: 'usr_outsider', personId: 'per_out', partyId: 'pty_out' } as any,
      party: { partyId: 'pty_out', legalName: 'External Visitor' } as any,
      session: { token: 'tok_out', userId: 'usr_outsider', partyId: 'pty_out', roles: ['FARMER'] } as any,
      roles: ['FARMER'],
      organization: { organizationId: 'org_other', role: 'MEMBER' } as any
    };

    // Seed commodity lots
    lot1Id = 'lot_test_maize_001';
    lot2Id = 'lot_test_soy_002';

    repo.saveCommodityLot({
      lotId: lot1Id,
      lotCode: 'LOT-2026-MZ-001',
      commodityCode: 'MAIZE',
      cropCycleId: 'cc_01',
      originFarmId: 'farm_01',
      harvestDate: '2026-09-01',
      initialWeightKg: 100000,
      currentAvailableWeightKg: 100000,
      qualityGrade: 'GRADE_A',
      lotStatus: 'RECEIVED',
      createdAt: new Date().toISOString()
    } as any);

    repo.saveCommodityLot({
      lotId: lot2Id,
      lotCode: 'LOT-2026-SY-002',
      commodityCode: 'SOYBEANS',
      cropCycleId: 'cc_02',
      originFarmId: 'farm_02',
      harvestDate: '2026-09-05',
      initialWeightKg: 50000,
      currentAvailableWeightKg: 50000,
      qualityGrade: 'GRADE_A',
      lotStatus: 'RECEIVED',
      createdAt: new Date().toISOString()
    } as any);
  });

  // ============================================================
  // 1. WAREHOUSE CREATION & HIERARCHICAL STORAGE LOCATIONS
  // ============================================================

  test('A. should create warehouse facility and storage bins', () => {
    const whA = whService.createWarehouse(managerContext, {
      warehouseCode: 'WH-KD-01',
      warehouseName: 'Kaduna Regional Grain Silo',
      organizationId: 'org_silo_kd',
      storageType: 'SILO_COMPLEX',
      totalCapacityMt: 5000,
      supportedCommodityCodes: ['MAIZE', 'SOYBEANS', 'SORGHUM'],
      stateProvince: 'Kaduna',
      lgaDistrict: 'Chikun',
      address: 'KM 14 Kachia Road, Kaduna',
      isLicensedBonded: true
    });

    assert.ok(whA.warehouseId);
    assert.strictEqual(whA.operatingStatus, 'ACTIVE');
    assert.strictEqual(whA.totalCapacityMt, 5000);
    warehouseAId = whA.warehouseId;

    const whB = whService.createWarehouse(adminContext, {
      warehouseCode: 'WH-KN-02',
      warehouseName: 'Kano Distribution Hub',
      storageType: 'FLAT_WAREHOUSE',
      totalCapacityMt: 3000,
      supportedCommodityCodes: ['MAIZE', 'SESAME'],
      stateProvince: 'Kano',
      lgaDistrict: 'Dala'
    });

    assert.ok(whB.warehouseId);
    warehouseBId = whB.warehouseId;

    // Create Bins in Warehouse A
    const bin1 = whService.createStorageBin(managerContext, warehouseAId, {
      zoneId: 'ZONE-SILO-NORTH',
      binCode: 'SILO-01',
      binCapacityMt: 2500,
      currentCommodityCode: 'MAIZE'
    });
    const bin2 = whService.createStorageBin(managerContext, warehouseAId, {
      zoneId: 'ZONE-SILO-NORTH',
      binCode: 'SILO-02',
      binCapacityMt: 2500,
      currentCommodityCode: 'MAIZE'
    });

    assert.ok(bin1.binId);
    assert.ok(bin2.binId);
    binA1Id = bin1.binId;
    binA2Id = bin2.binId;

    const bins = whService.listStorageBins(managerContext, warehouseAId);
    assert.strictEqual(bins.length, 2);
  });

  test('B. should prevent unauthorized user from creating warehouse', () => {
    assert.throws(() => {
      whService.createWarehouse(unauthorizedContext, {
        warehouseCode: 'WH-FAIL',
        warehouseName: 'Unauthorized Warehouse',
        totalCapacityMt: 100,
        stateProvince: 'Abuja',
        lgaDistrict: 'Municipal'
      });
    }, /Access Denied/);
  });

  // ============================================================
  // 2. AUTHORITATIVE PHYSICAL RECEIVING & IDEMPOTENCY
  // ============================================================

  test('C. should physically receive goods with immutable ledger entry and provenance', () => {
    const res = whService.receiveCommodity(operatorContext, {
      warehouseId: warehouseAId,
      binId: binA1Id,
      lotId: lot1Id,
      commodityCode: 'MAIZE',
      sourceType: 'PROCUREMENT',
      sourceReferenceId: 'PO-2026-9901',
      ownerPartyId: 'pty_mgr',
      expectedQuantityKg: 50000,
      receivedQuantityKg: 50000,
      acceptedQuantityKg: 50000,
      rejectedQuantityKg: 0,
      idempotencyKey: 'rcv_idemp_key_001'
    });

    assert.ok(res.receiving.receivingId);
    assert.strictEqual(res.receiving.acceptedQuantityKg, 50000);
    assert.strictEqual(res.ledger.movementType, 'INTAKE');
    assert.strictEqual(res.ledger.quantityDeltaKg, 50000);
    assert.strictEqual(res.ledger.runningBalanceKg, 50000);

    // Verify derived position
    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 50000);
    assert.strictEqual(pos.availableKg, 50000);
    assert.strictEqual(pos.reservedKg, 0);
  });

  test('D. should enforce idempotency on duplicate receiving submissions', () => {
    // Exact same idempotency key submitted again
    const res2 = whService.receiveCommodity(operatorContext, {
      warehouseId: warehouseAId,
      binId: binA1Id,
      lotId: lot1Id,
      commodityCode: 'MAIZE',
      sourceType: 'PROCUREMENT',
      sourceReferenceId: 'PO-2026-9901',
      ownerPartyId: 'pty_mgr',
      expectedQuantityKg: 50000,
      receivedQuantityKg: 50000,
      acceptedQuantityKg: 50000,
      rejectedQuantityKg: 0,
      idempotencyKey: 'rcv_idemp_key_001' // Duplicate key
    });

    // Must return existing receiving without duplicating stock in ledger
    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 50000, 'Physical inventory must NOT double on idempotent repeat!');
  });

  test('E. should support partial receiving with accepted and rejected quantities', () => {
    const res = whService.receiveCommodity(operatorContext, {
      warehouseId: warehouseAId,
      binId: binA1Id,
      lotId: lot2Id,
      commodityCode: 'SOYBEANS',
      sourceType: 'SUPPLIER',
      sourceReferenceId: 'SUP-WAYBILL-77',
      ownerPartyId: 'pty_mgr',
      expectedQuantityKg: 30000,
      receivedQuantityKg: 30000,
      acceptedQuantityKg: 28000,
      rejectedQuantityKg: 2000, // Quality rejected at weighbridge
      idempotencyKey: 'rcv_idemp_key_002'
    });

    assert.strictEqual(res.receiving.acceptedQuantityKg, 28000);
    assert.strictEqual(res.receiving.rejectedQuantityKg, 2000);
    assert.strictEqual(res.ledger.quantityDeltaKg, 28000, 'Only accepted stock enters inventory!');

    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot2Id);
    assert.strictEqual(pos.onHandKg, 28000);
  });

  test('F. should reject unauthorized over-receiving', () => {
    assert.throws(() => {
      whService.receiveCommodity(operatorContext, {
        warehouseId: warehouseAId,
        lotId: lot1Id,
        commodityCode: 'MAIZE',
        sourceType: 'SUPPLIER',
        sourceReferenceId: 'SUP-002',
        ownerPartyId: 'pty_mgr',
        expectedQuantityKg: 10000,
        receivedQuantityKg: 15000, // +50% excess!
        acceptedQuantityKg: 15000,
        idempotencyKey: 'rcv_over_unauth'
      });
    }, /UNAUTHORIZED OVER-RECEIVING/);
  });

  test('G. should allow authorized over-receiving with explicit audit authorization', () => {
    const res = whService.receiveCommodity(operatorContext, {
      warehouseId: warehouseAId,
      lotId: lot1Id,
      commodityCode: 'MAIZE',
      sourceType: 'SUPPLIER',
      sourceReferenceId: 'SUP-002-AUTHORIZED',
      ownerPartyId: 'pty_mgr',
      expectedQuantityKg: 10000,
      receivedQuantityKg: 12000,
      acceptedQuantityKg: 12000,
      overReceiptAuthorizedBy: managerContext.user.userId,
      overReceiptReason: 'Approved bumper harvest delivery allowance by Regional Director',
      idempotencyKey: 'rcv_over_auth_01'
    });

    assert.ok(res.receiving.overReceipt);
    assert.strictEqual(res.receiving.overReceipt.excessKg, 2000);
    assert.strictEqual(res.ledger.quantityDeltaKg, 12000);
  });

  // ============================================================
  // 3. QUALITY CHECK, QUARANTINE & ISOLATION
  // ============================================================

  test('H. should place quarantine at receipt and isolate goods from available stock', () => {
    const res = whService.receiveCommodity(operatorContext, {
      warehouseId: warehouseAId,
      lotId: lot2Id,
      commodityCode: 'SOYBEANS',
      sourceType: 'SUPPLIER',
      sourceReferenceId: 'SUP-QUARANTINE-01',
      ownerPartyId: 'pty_mgr',
      expectedQuantityKg: 10000,
      receivedQuantityKg: 10000,
      acceptedQuantityKg: 10000,
      qualityStatus: 'QUARANTINED',
      idempotencyKey: 'rcv_quarantine_01'
    });

    assert.ok(res.hold);
    assert.strictEqual(res.hold.holdType, 'QUARANTINE');

    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot2Id);
    assert.strictEqual(pos.onHandKg, 38000); // 28000 + 10000
    assert.strictEqual(pos.quarantinedKg, 10000);
    assert.strictEqual(pos.availableKg, 28000, 'Quarantined stock must be deducted from available!');
  });

  test('I. should release quarantine after QA inspection passes', () => {
    const holds = repo.listInventoryHolds().filter(h => h.lotId === lot2Id && h.status === 'ACTIVE');
    assert.strictEqual(holds.length, 1);
    const holdId = holds[0].holdId;

    const res = whService.releaseHold(managerContext, holdId, 'Laboratory testing confirms aflatoxin < 4 ppb; released to active stock');
    assert.strictEqual(res.hold.status, 'RELEASED');

    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot2Id);
    assert.strictEqual(pos.quarantinedKg, 0);
    assert.strictEqual(pos.availableKg, 38000, 'Released stock restored to available!');
  });

  // ============================================================
  // 4. RESERVATIONS & ALLOCATIONS
  // ============================================================

  test('J. should reserve inventory for orders without altering physical on-hand', () => {
    const res = whService.createReservation(managerContext, {
      warehouseId: warehouseAId,
      lotId: lot1Id,
      quantityKg: 20000,
      kind: 'RESERVATION',
      referenceType: 'ORDER',
      referenceId: 'ORD-MKT-8801'
    });

    assert.strictEqual(res.reservation.quantityKg, 20000);
    assert.strictEqual(res.reservation.status, 'ACTIVE');

    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 62000, 'Physical on-hand remains unchanged during reservation!');
    assert.strictEqual(pos.reservedKg, 20000);
    assert.strictEqual(pos.availableKg, 42000);
  });

  test('K. should prevent over-reserving when available inventory is insufficient', () => {
    assert.throws(() => {
      whService.createReservation(managerContext, {
        warehouseId: warehouseAId,
        lotId: lot1Id,
        quantityKg: 50000, // Available is only 42,000 kg
        kind: 'RESERVATION',
        referenceType: 'ORDER',
        referenceId: 'ORD-MKT-EXCESS'
      });
    }, /INSUFFICIENT AVAILABLE INVENTORY/);
  });

  test('L. should release reservation and restore available quantity', () => {
    const res1 = whService.createReservation(managerContext, {
      warehouseId: warehouseAId,
      lotId: lot1Id,
      quantityKg: 5000,
      kind: 'RESERVATION',
      referenceType: 'ORDER',
      referenceId: 'ORD-TEMP'
    });

    let pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.reservedKg, 25000);
    assert.strictEqual(pos.availableKg, 37000);

    whService.releaseReservation(managerContext, res1.reservation.reservationId);
    pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.reservedKg, 20000);
    assert.strictEqual(pos.availableKg, 42000);
  });

  // ============================================================
  // 5. INTERNAL STORAGE RELOCATION (BINS)
  // ============================================================

  test('M. should move stock between bins in same facility without changing total on-hand', () => {
    const res = whService.moveInternal(operatorContext, {
      warehouseId: warehouseAId,
      lotId: lot1Id,
      fromBinId: binA1Id,
      toBinId: binA2Id,
      quantityKg: 15000,
      reason: 'Rebalancing silo loading for fumigation'
    });

    assert.strictEqual(res.ledger.movementType, 'INTERNAL_TRANSFER');
    assert.strictEqual(res.ledger.quantityDeltaKg, 0, 'No net quantity change!');
    assert.strictEqual(res.ledger.movedQuantityKg, 15000);

    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 62000, 'Total warehouse physical inventory unchanged!');
  });

  // ============================================================
  // 6. INTER-WAREHOUSE TRANSFERS & IN-TRANSIT INTEGRITY
  // ============================================================

  let transferId: string;

  test('N. should initiate inter-warehouse transfer deducting source into in-transit', () => {
    const res = whService.initiateTransfer(managerContext, {
      sourceWarehouseId: warehouseAId,
      destinationWarehouseId: warehouseBId,
      lotId: lot1Id,
      quantityKg: 10000,
      reason: 'Regional balance transfer to Kano Hub'
    });

    assert.strictEqual(res.transfer.status, 'IN_TRANSIT');
    assert.strictEqual(res.sourceLedger.movementType, 'TRANSFER_OUT');
    assert.strictEqual(res.sourceLedger.quantityDeltaKg, -10000);
    transferId = res.transfer.transferId;

    // Check source warehouse
    const sourcePos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(sourcePos.onHandKg, 52000); // 62,000 - 10,000

    // Check destination warehouse: NOT credited yet!
    const destPos = whService.getInventoryPosition(adminContext, warehouseBId, lot1Id);
    assert.strictEqual(destPos.onHandKg, 0, 'Goods in-transit must not be credited to destination before receipt!');
  });

  test('O. should confirm transfer receipt at destination with transit variance calculation', () => {
    // 10,000 kg sent, 9,980 kg received (20 kg transport shrinkage)
    const res = whService.receiveTransfer(adminContext, transferId, 9980);

    assert.strictEqual(res.transfer.status, 'COMPLETED');
    assert.strictEqual(res.transfer.receivedQuantityKg, 9980);
    assert.strictEqual(res.transfer.transitVarianceKg, -20);
    assert.strictEqual(res.destLedger.movementType, 'TRANSFER_IN');
    assert.strictEqual(res.destLedger.quantityDeltaKg, 9980);

    // Destination now has 9,980 kg
    const destPos = whService.getInventoryPosition(adminContext, warehouseBId, lot1Id);
    assert.strictEqual(destPos.onHandKg, 9980);
  });

  // ============================================================
  // 7. ORDER FULFILLMENT, PICK, PACK & DISPATCH
  // ============================================================

  test('P. should execute end-to-end dispatch consuming reservation and physically deducting stock', () => {
    // We already have a 20,000 kg active reservation from test J on lot1 in warehouseA
    const reservations = repo.listInventoryReservations().filter(r => r.lotId === lot1Id && r.status === 'ACTIVE');
    assert.ok(reservations.length > 0);
    const activeRes = reservations[0];

    const dispatch = whService.createDispatch(
      managerContext,
      activeRes.referenceId,
      warehouseAId,
      'pty_buyer_corp',
      [{ reservationId: activeRes.reservationId, lotId: lot1Id, quantityKg: 20000, packageCount: 400, packagingType: '50KG_PP_BAGS' }]
    );
    assert.strictEqual(dispatch.status, 'PENDING');

    // Pick & Pack
    whService.recordPicking(operatorContext, dispatch.dispatchId, [{ lotId: lot1Id, pickedFromBinId: binA1Id }]);
    assert.strictEqual(repo.getWarehouseDispatch(dispatch.dispatchId)!.status, 'PICKING');

    whService.recordPacking(operatorContext, dispatch.dispatchId);
    assert.strictEqual(repo.getWarehouseDispatch(dispatch.dispatchId)!.status, 'PACKED');

    // Confirm dispatch
    const result = whService.confirmDispatch(managerContext, dispatch.dispatchId, undefined, 'WAYBILL-DISP-001');
    assert.strictEqual(result.dispatch.status, 'DISPATCHED');
    assert.strictEqual(result.ledgers[0].movementType, 'DISPATCH');
    assert.strictEqual(result.ledgers[0].quantityDeltaKg, -20000);

    // Verify reservation consumed
    assert.strictEqual(repo.getInventoryReservation(activeRes.reservationId)!.status, 'CONSUMED');

    // Verify warehouse A stock: onHand 52,000 - 20,000 = 32,000 kg
    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 32000);
    assert.strictEqual(pos.reservedKg, 0);
    assert.strictEqual(pos.availableKg, 32000);
  });

  // ============================================================
  // 8. RETURNS, DAMAGE, LOSS & SHRINKAGE
  // ============================================================

  test('Q. should process customer return into quarantine isolation without polluting available inventory', () => {
    const res = whService.processReturn(operatorContext, {
      warehouseId: warehouseAId,
      lotId: lot1Id,
      commodityCode: 'MAIZE',
      orderId: 'ORD-MKT-8801',
      returnQuantityKg: 1000,
      reason: 'Transit packaging tear reported by customer'
    });

    assert.strictEqual(res.ledger.movementType, 'RETURN');
    assert.strictEqual(res.ledger.quantityDeltaKg, 1000);
    assert.strictEqual(res.ledger.quarantinedDeltaKg, 1000);
    assert.strictEqual(res.hold.status, 'ACTIVE');

    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 33000); // 32,000 + 1,000
    assert.strictEqual(pos.quarantinedKg, 1000);
    assert.strictEqual(pos.availableKg, 32000, 'Returned stock must NOT be available until QA cleared!');
  });

  test('R. should record physical damage / loss with cryptographic audit trail', () => {
    const res = whService.recordLossOrDamage(managerContext, {
      warehouseId: warehouseAId,
      lotId: lot1Id,
      quantityKg: 200,
      category: 'SPOILAGE',
      reason: 'Minor moisture condensation in bottom aerator vent'
    });

    assert.strictEqual(res.ledger.movementType, 'LOSS_DAMAGE');
    assert.strictEqual(res.ledger.quantityDeltaKg, -200);

    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 32800); // 33,000 - 200
  });

  // ============================================================
  // 9. CONTROLLED STOCK ADJUSTMENTS & WORKFLOW APPROVAL
  // ============================================================

  let adjId: string;

  test('S. should require approval workflow for manual stock adjustments', () => {
    const adj = whService.requestStockAdjustment(operatorContext, {
      warehouseId: warehouseAId,
      lotId: lot1Id,
      quantityDeltaKg: -100,
      category: 'NATURAL_LOSS',
      reason: 'Quarterly dust extraction shrinkage'
    });

    assert.strictEqual(adj.status, 'PENDING_APPROVAL');
    assert.ok(adj.workflowInstanceId);
    adjId = adj.adjustmentId;

    // Physical stock must NOT change until approved!
    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 32800);
  });

  test('T. should reject adjustment approval by unauthorized operator', () => {
    assert.throws(() => {
      whService.approveStockAdjustment(operatorContext, adjId, 'Self approval');
    }, /Access Denied/);
  });

  test('U. should apply physical stock adjustment upon manager approval', () => {
    const res = whService.approveStockAdjustment(managerContext, adjId, 'Verified dust extraction weight slips');
    assert.strictEqual(res.adjustment.status, 'APPROVED');
    assert.strictEqual(res.ledger.movementType, 'ADJUSTMENT');
    assert.strictEqual(res.ledger.quantityDeltaKg, -100);

    const pos = whService.getInventoryPosition(managerContext, warehouseAId, lot1Id);
    assert.strictEqual(pos.onHandKg, 32700); // 32,800 - 100
  });

  // ============================================================
  // 10. CYCLE COUNTING & AUTOMATED RECONCILIATION
  // ============================================================

  test('V. should perform cycle count and auto-initiate adjustment on variance', () => {
    // System expected is 32,700 kg. Physical scale count is 32,650 kg (-50 kg variance)
    const result = whService.recordCycleCount(operatorContext, {
      warehouseId: warehouseAId,
      lotId: lot1Id,
      countedQuantityKg: 32650
    });

    assert.strictEqual(result.cycleCount.expectedQuantityKg, 32700);
    assert.strictEqual(result.cycleCount.countedQuantityKg, 32650);
    assert.strictEqual(result.cycleCount.varianceKg, -50);
    assert.strictEqual(result.adjustmentRequired, true);
    assert.ok(result.adjustment);
    assert.strictEqual(result.adjustment.status, 'PENDING_APPROVAL');
  });

  // ============================================================
  // 11. SECURITY, RBAC & NEGATIVE INVENTORY PROTECTION
  // ============================================================

  test('W. should enforce non-negative inventory protection at repo level', () => {
    assert.throws(() => {
      // Trying to physically deduct 1,000,000 kg when only 32,700 kg exists
      whService.recordLossOrDamage(managerContext, {
        warehouseId: warehouseAId,
        lotId: lot1Id,
        quantityKg: 1000000,
        category: 'THEFT',
        reason: 'Impossible loss'
      });
    }, /Cannot record loss exceeding on-hand inventory/);
  });

  // ============================================================
  // 12. DASHBOARD & EXPLAINABLE AGRICULTURAL INTELLIGENCE
  // ============================================================

  test('X. should generate comprehensive warehouse dashboard metrics', () => {
    const dash = whService.getWarehouseDashboardData(managerContext, warehouseAId);
    assert.ok(dash.warehouse);
    assert.strictEqual(dash.warehouse.warehouseCode, 'WH-KD-01');
    assert.ok(dash.kpis.totalOnHandKg > 0);
    assert.ok(dash.kpis.totalAvailableKg > 0);
    assert.ok(dash.positions.length >= 2);
    assert.ok(dash.recentLedgers.length > 0);
  });

  test('Y. should generate explainable intelligence insights with audit lineage', () => {
    const insights = whService.generateWarehouseIntelligence(adminContext, warehouseAId);
    assert.ok(Array.isArray(insights));
    for (const ins of insights) {
      assert.ok(ins.explainability);
      assert.ok(ins.explainability.confidenceScore > 0);
      assert.ok(ins.explainability.lineageSources.length > 0);
    }
  });
});
