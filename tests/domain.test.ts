/**
 * MATIP — Module 3 Domain Model Tests
 * Tests the full 131-entity repository layer:
 *  - Identity, Organizations, Participants
 *  - Farm, Crop Cycles, Harvest Events
 *  - Commodity Master (dynamic ACE loading)
 *  - Warehouse & Inventory (negative balance guard)
 *  - Marketplace Listings & Trade Contracts
 *  - Procurement Ticket Immutability
 *  - Wallet & Ledger
 *  - Logistics (Waybill → Proof of Delivery)
 *  - Orders
 *  - Support Tickets & Workflow Instances
 *  - Audit Journal integrity
 */
import { describe, it } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import type {
  Party, Farm, CropCycle, HarvestEvent, CommodityMaster,
  CommodityLot, Warehouse, InventoryLedgerEntry, MarketplaceListing,
  TradeContract, ProcurementTicket, Wallet, WalletLedgerEntry,
  Waybill, ProofOfDelivery, Order, OrderItem, SupportTicket, WorkflowInstance,
  Organization, Participant,
} from '../src/types/entities.ts';

// ── Shared repo seeded once across describe blocks ──────────────
const repo = new MatipRepository();
repo.seedCommodityMaster();

const now = new Date().toISOString();

// ── Helpers ──────────────────────────────────────────────────────
function makeParty(id: string, name: string): Party {
  return {
    partyId: id, partyType: 'INDIVIDUAL', legalName: name,
    phoneNumber: `+234${id}`, kycTier: 'TIER_2_GOVT_ID',
    roles: ['FARMER'], isActive: true,
    settlementAccount: { channel: 'MOBILE_MONEY', accountNumber: '08012345', bankOrNetworkCode: 'MTN', accountName: name },
    createdAt: now, updatedAt: now,
  };
}

describe('MATIP Module 3 — Identity & Organization Domain', () => {
  it('should save and retrieve a Party', () => {
    const party = repo.saveParty(makeParty('pty_m3_001', 'Abubakar Suleiman'));
    const found = repo.getParty('pty_m3_001');
    assert.ok(found);
    assert.strictEqual(found.legalName, 'Abubakar Suleiman');
  });

  it('should save and retrieve an Organization with linked partyId', () => {
    repo.saveParty(makeParty('pty_org_001', 'Kano Coop Ltd'));
    const org: Organization = {
      organizationId: 'org_001', partyId: 'pty_org_001', orgType: 'COOPERATIVE',
      registrationNumber: 'CAC-COO-001', stateProvince: 'Kano', country: 'NG',
      createdAt: now, updatedAt: now,
    };
    repo.saveOrganization(org);
    const found = repo.getOrganization('org_001');
    assert.ok(found);
    assert.strictEqual(found.orgType, 'COOPERATIVE');
    assert.strictEqual(found.partyId, 'pty_org_001');
  });

  it('should save and retrieve a Participant with FRI fields', () => {
    repo.saveParty(makeParty('pty_part_001', 'Fatima Bello'));
    const participant: Participant = {
      participantId: 'part_001', partyId: 'pty_part_001',
      participantType: 'FARMER', kycTier: 'TIER_2_GOVT_ID',
      creditRating: 'GROWTH_B', financingReadinessScore: 72.5,
      isActive: true, specializedProfile: { totalFarmsHa: 4.5 }, createdAt: now,
    };
    repo.saveParticipant(participant);
    const found = repo.getParticipant('part_001');
    assert.ok(found);
    assert.strictEqual(found.creditRating, 'GROWTH_B');
    assert.strictEqual(found.financingReadinessScore, 72.5);
  });

  it('should look up participant by partyId', () => {
    const found = repo.getParticipantByPartyId('pty_part_001');
    assert.ok(found);
    assert.strictEqual(found.participantId, 'part_001');
  });
});

describe('MATIP Module 3 — Agriculture Domain', () => {
  const farmId = 'farm_m3_001';
  const fieldId = 'fld_m3_001';
  const cropId = 'cycle_m3_001';
  const participantId = 'part_m3_001';

  it('should save and retrieve a Farm', () => {
    const farm: Farm = {
      farmId, participantId, farmName: 'North Plot',
      country: 'Nigeria',
      stateProvince: 'Kaduna', lgaDistrict: 'Soba', village: 'Ikulu',
      operationalRelationship: 'OWNER',
      boundaryCoordinates: [{ lat: 10.5, lon: 7.4 }],
      calculatedAreaHa: 3.2, 
      status: 'ACTIVE',
      verificationStatus: 'UNVERIFIED',
      createdAt: now, updatedAt: now
    };
    repo.saveFarm(farm);
    const found = repo.getFarm(farmId);
    assert.ok(found);
    assert.strictEqual(found.calculatedAreaHa, 3.2);
  });

  it('should list farms by participant', () => {
    const farms = repo.getFarmsByParticipant(participantId);
    assert.strictEqual(farms.length, 1);
    assert.strictEqual(farms[0].farmId, farmId);
  });

  it('should save and retrieve a CropCycle (via Field)', () => {
    repo.saveField({ fieldId, farmId, fieldName: 'Plot 1', calculatedAreaHa: 3.2, status: 'ACTIVE', verificationStatus: 'UNVERIFIED', createdAt: now, updatedAt: now });

    const cycle: CropCycle = {
      cropCycleId: cropId, fieldId, seasonCode: '2025A', cropCode: 'MAIZE',
      varietyName: 'DKXL-01', sowingDate: '2025-04-01',
      expectedHarvestDate: '2025-08-15', cultivatedAreaHa: 3.2, expectedYieldMtPerHa: 3, expectedProductionMt: 9.6,
      status: 'PLANTED', verificationStatus: 'UNVERIFIED', createdAt: now, updatedAt: now
    };
    repo.saveCropCycle(cycle);
    const cycles = repo.getCropCyclesForField(fieldId);
    assert.strictEqual(cycles.length, 1);
    assert.strictEqual(cycles[0].cropCode, 'MAIZE');
  });

  it('should save and retrieve a HarvestEvent and link it to the cycle', () => {
    const harvest: HarvestEvent = {
      harvestEventId: 'hvt_m3_001', cropCycleId: cropId,
      harvestDate: '2025-08-20', grossBags: 120, tareBagWeightKg: 2.0,
      fieldMoisturePct: 14.2, recordedNetWeightKg: 5760,
      recordedByUserId: 'usr_m3_001', verificationStatus: 'UNVERIFIED',
      geoPoint: { lat: 10.5, lon: 7.4 }, createdAt: now, updatedAt: now
    };
    repo.saveHarvestEvent(harvest);
    const found = repo.getHarvestEventsForCycle(cropId);
    assert.strictEqual(found.length, 1);
    assert.strictEqual(found[0].recordedNetWeightKg, 5760);
  });
});

describe('MATIP Module 3 — Commodity Engine (DB-backed ACE)', () => {
  it('should retrieve commodity master seeded at startup', () => {
    const maize = repo.getCommodityMaster('MAIZE');
    assert.ok(maize);
    assert.strictEqual(maize.standardMoisturePct, 12.5);
    assert.strictEqual(maize.foreignMatterPenaltyRate, 0.01);
  });

  it('should retrieve all 6 seeded commodity standards', () => {
    const all = repo.getAllCommodities();
    assert.ok(all.length >= 6, `Expected at least 6 commodity standards, got ${all.length}`);
    const codes = all.map(c => c.commodityCode).sort();
    // Core 6 seeded commodities must be present
    for (const code of ['COWPEA', 'MAIZE', 'PADDY_RICE', 'SESAME', 'SORGHUM', 'SOYBEANS']) {
      assert.ok(codes.includes(code), `Expected commodity code ${code} to be present`);
    }
  });

  it('should use repository commodity rule when ACE has a repo injected', () => {
    // Inject custom commodity master (overrides static fallback)
    const customCommodity: CommodityMaster = {
      commodityCode: 'GROUNDNUT', commonName: 'Groundnut / Peanut',
      standardMoisturePct: 8.0, maxAcceptableMoisturePct: 10.0,
      maxAcceptableForeignMatterPct: 1.5, foreignMatterPenaltyRate: 0.025,
      pricingUnit: 'METRIC_TON',
    };
    repo.saveCommodityMaster(customCommodity);

    const ace = new AutomaticCalculationEngine(repo);
    // Net: 2000 kg at 9% moisture (> 8% standard) → adjustment applied
    // Factor: (100-9)/(100-8) = 91/92 = 0.98913...
    // Adjusted: 2000 * 0.98913 = 1978.26 kg
    const result = ace.calculateAdjustedStandardWeight(2000, 9.0, 'GROUNDNUT');
    assert.strictEqual(result.standardMoisturePct, 8.0);
    assert.ok(result.adjustedWeightKg < 2000);
    assert.strictEqual(result.adjustedWeightKg, AutomaticCalculationEngine.round2(2000 * (91 / 92)));
  });
});

describe('MATIP Module 3 — Warehouse & Inventory (Authoritative Physical Inventory)', () => {
  const warehouseId = 'wh_m3_001';
  const lotId = 'lot_m3_001';

  it('should save and retrieve a Warehouse', () => {
    const wh: Warehouse = {
      warehouseId, warehouseCode: 'KD-WH-001', warehouseName: 'Kaduna Central Store',
      operatorPartyId: 'pty_m3_001', storageType: 'FLAT_WAREHOUSE',
      totalCapacityMt: 5000, stateProvince: 'Kaduna', lgaDistrict: 'Kaduna North',
      geoPoint: { lat: 10.52, lon: 7.44 }, isLicensedBonded: true,
      isActive: true, createdAt: now,
    };
    repo.saveWarehouse(wh);
    const found = repo.getWarehouse(warehouseId);
    assert.ok(found);
    assert.strictEqual(found.totalCapacityMt, 5000);
  });

  it('should record an INTAKE inventory movement and update running balance', () => {
    const lot: CommodityLot = {
      lotId, lotCode: 'LOT-KD-001', cropCycleId: 'cycle_m3_001',
      commodityCode: 'MAIZE', harvestDate: '2025-08-20',
      initialWeightKg: 5000, currentAvailableWeightKg: 5000,
      qualityGrade: 'GRADE_1', lotStatus: 'ACTIVE', createdAt: now,
    };
    repo.saveCommodityLot(lot);

    const entry: InventoryLedgerEntry = {
      entryId: 'inv_001', warehouseId, lotId,
      movementType: 'INTAKE', quantityDeltaKg: 5000,
      runningBalanceKg: 5000, recordedAt: now,
    };
    repo.recordInventoryMovement(entry);

    const currentStock = repo.getCurrentStockKg(warehouseId, lotId);
    assert.strictEqual(currentStock, 5000);
  });

  it('should record a DISPATCH and reflect reduced balance', () => {
    const dispatch: InventoryLedgerEntry = {
      entryId: 'inv_002', warehouseId, lotId,
      movementType: 'DISPATCH', quantityDeltaKg: -1000,
      runningBalanceKg: 4000, recordedAt: now,
    };
    repo.recordInventoryMovement(dispatch);

    const currentStock = repo.getCurrentStockKg(warehouseId, lotId);
    assert.strictEqual(currentStock, 4000);
  });

  it('should REJECT an inventory movement that would yield a negative balance', () => {
    const badEntry: InventoryLedgerEntry = {
      entryId: 'inv_bad_001', warehouseId, lotId,
      movementType: 'DISPATCH', quantityDeltaKg: -9999,
      runningBalanceKg: -5999, recordedAt: now,
    };
    assert.throws(() => {
      repo.recordInventoryMovement(badEntry);
    }, /INVENTORY VIOLATION.*negative stock/);
  });
});

describe('MATIP Module 3 — Marketplace & Trade', () => {
  it('should save a Marketplace Listing and retrieve active listings by commodity', () => {
    const listing: MarketplaceListing = {
      listingId: 'lst_001', sellerPartyId: 'pty_m3_001',
      listingType: 'SPOT_SELL', commodityCode: 'MAIZE',
      availableQuantityMt: 4.0, unitPrice: 320000, currency: 'NGN',
      deliveryTerms: 'EX_WAREHOUSE', stateProvince: 'Kaduna',
      status: 'ACTIVE', createdAt: now,
    };
    repo.saveMarketplaceListing(listing);

    const active = repo.getActiveListings('MAIZE');
    assert.ok(active.length >= 1);
    assert.ok(active.every(l => l.commodityCode === 'MAIZE' && l.status === 'ACTIVE'));
  });

  it('should save and retrieve a Trade Contract', () => {
    const contract: TradeContract = {
      contractId: 'ctr_001', contractNumber: 'MX-CTR-20250001',
      buyerPartyId: 'pty_org_001', sellerPartyId: 'pty_m3_001',
      commodityCode: 'MAIZE', contractType: 'SPOT',
      totalQuantityMt: 4.0, agreedUnitPrice: 320000,
      totalContractValue: 1280000, currency: 'NGN',
      contractStatus: 'SIGNED',
      signedAt: now, fulfillmentDeadline: '2025-09-30',
    };
    repo.saveTradeContract(contract);
    const found = repo.getTradeContract('ctr_001');
    assert.ok(found);
    assert.strictEqual(found.totalContractValue, 1280000);
  });
});

describe('MATIP Module 3 — Procurement Ticket Immutability', () => {
  const ticket: ProcurementTicket = {
    ticketId: 'tkt_imm_001', ticketSerial: 'MX-TKT-IMMUT-001',
    farmerPartyId: 'pty_m3_001', aggregatorPartyId: 'pty_org_001',
    commodityCode: 'MAIZE',
    rawScaleGrossKg: 5200, rawScaleTareKg: 200,
    rawMoisturePct: 13.5, rawForeignMatterPct: 1.5,
    rawBaseUnitPrice: 310000, currency: 'NGN',
    capturedByPartyId: 'pty_m3_001', captureDeviceId: 'DEVICE_001',
    capturedAt: now,
    calcNetWeightKg: 5000, calcAdjustedStdWeightKg: 4940,
    calcQualityDiscountFactor: 1.0, calcEffectiveUnitPrice: 310000,
    calcTotalPayableValue: 1531400,
    ticketStatus: 'COMMITTED', digitalSignatureHash: 'abc123',
    createdAt: now, updatedAt: now,
  };

  it('should save a procurement ticket successfully', () => {
    repo.saveProcurementTicket(ticket);
    const found = repo.getProcurementTicket('tkt_imm_001');
    assert.ok(found);
    assert.strictEqual(found.ticketSerial, 'MX-TKT-IMMUT-001');
  });

  it('should REJECT any attempt to overwrite an existing procurement ticket (immutability)', () => {
    assert.throws(() => {
      repo.saveProcurementTicket({ ...ticket, calcTotalPayableValue: 999 });
    }, /IMMUTABILITY VIOLATION/);
  });

  it('should allow ticket status transition without violating immutability', () => {
    const updated = repo.updateTicketStatus('tkt_imm_001', 'DISBURSED');
    assert.strictEqual(updated.ticketStatus, 'DISBURSED');
    // Original calc values must not have changed
    assert.strictEqual(updated.calcTotalPayableValue, 1531400);
  });
});

describe('MATIP Module 3 — Wallet & Ledger', () => {
  const walletId = 'wlt_001';

  it('should create a wallet with zero balance', () => {
    const wallet: Wallet = {
      walletId, partyId: 'pty_m3_001', currency: 'NGN',
      availableBalance: 0, escrowLockedBalance: 0,
      isFrozen: false, createdAt: now, updatedAt: now,
    };
    repo.saveWallet(wallet);
    const found = repo.getWalletByPartyId('pty_m3_001');
    assert.ok(found);
    assert.strictEqual(found.availableBalance, 0);
  });

  it('should credit the wallet and record a ledger entry', () => {
    const wallet = repo.getWallet(walletId)!;
    const credit = 1531400;
    const updated: Wallet = {
      ...wallet, availableBalance: wallet.availableBalance + credit, updatedAt: now,
    };
    repo.updateWallet(updated);

    const entry: WalletLedgerEntry = {
      entryId: 'wle_001', walletId, entryType: 'CREDIT', amount: credit,
      balanceBefore: 0, balanceAfter: credit,
      narration: 'Procurement payout TICKET-001', createdAt: now,
    };
    repo.recordWalletLedgerEntry(entry);

    const ledger = repo.getWalletLedger(walletId);
    assert.strictEqual(ledger.length, 1);
    assert.strictEqual(ledger[0].balanceAfter, 1531400);

    const refreshed = repo.getWallet(walletId)!;
    assert.strictEqual(refreshed.availableBalance, 1531400);
  });
});

describe('MATIP Module 3 — Logistics: Waybill → Proof of Delivery', () => {
  it('should create and link a waybill to a proof of delivery', () => {
    const waybill: Waybill = {
      waybillId: 'wbl_001', waybillNumber: 'MX-WBL-001',
      consignmentId: 'cons_001', vehicleId: 'veh_001', driverId: 'drv_001',
      originWarehouseId: 'wh_m3_001', destinationPartyId: 'pty_org_001',
      dispatchGrossWeightKg: 5200, dispatchTareWeightKg: 200,
      dispatchNetWeightKg: 5000, securitySealNumbers: ['SL-001', 'SL-002'],
      dispatchedAt: now, status: 'IN_TRANSIT',
    };
    repo.saveWaybill(waybill);

    const pod: ProofOfDelivery = {
      podId: 'pod_001', waybillId: 'wbl_001',
      receivedGrossWeightKg: 5180, receivedTareWeightKg: 200,
      receivedNetWeightKg: 4980, inTransitShrinkageLossKg: 20,
      receiverPartyId: 'pty_org_001', receiverDigitalSignatureHash: 'sig_abc',
      deliveryTimestamp: now,
    };
    repo.saveProofOfDelivery(pod);

    const foundWaybill = repo.getWaybill('wbl_001');
    const foundPod = repo.getProofOfDelivery('pod_001');

    assert.ok(foundWaybill);
    assert.ok(foundPod);
    assert.strictEqual(foundPod.inTransitShrinkageLossKg, 20);

    // Verify ACE shrinkage calculation matches
    const shrinkageRate = AutomaticCalculationEngine.calculateInventoryShrinkageRate(
      foundPod.receivedGrossWeightKg,
      foundPod.receivedNetWeightKg
    );
    assert.strictEqual(shrinkageRate, AutomaticCalculationEngine.round2((200 / 5180) * 100));
  });
});

describe('MATIP Module 3 — Orders', () => {
  it('should create an order with line items and retrieve them', () => {
    const order: Order = {
      orderId: 'ord_001', orderNumber: 'MX-ORD-001',
      contractId: 'ctr_001', buyerPartyId: 'pty_org_001',
      sellerPartyId: 'pty_m3_001', totalOrderValue: 1280000,
      currency: 'NGN', status: 'CONFIRMED', createdAt: now,
    };
    repo.saveOrder(order);

    const items: OrderItem[] = [{
      itemId: 'itm_001', orderId: 'ord_001', commodityCode: 'MAIZE',
      lotId: 'lot_m3_001', quantityMt: 4.0, unitPrice: 320000,
      qualityGrade: 'GRADE_1', subtotalValue: 1280000,
    }];
    repo.saveOrderItems('ord_001', items);

    const found = repo.getOrder('ord_001');
    const foundItems = repo.getOrderItems('ord_001');
    assert.ok(found);
    assert.strictEqual(found.status, 'CONFIRMED');
    assert.strictEqual(foundItems.length, 1);
    assert.strictEqual(foundItems[0].subtotalValue, 1280000);
  });
});

describe('MATIP Module 3 — Support Tickets & Workflow', () => {
  it('should create and update a support ticket', () => {
    const ticket: SupportTicket = {
      ticketId: 'sup_001', ticketNumber: 'MX-SUP-001',
      raisedByPartyId: 'pty_m3_001', category: 'PAYMENT_DISPUTE',
      subject: 'Incorrect disbursement amount', priority: 'HIGH',
      ticketStatus: 'OPEN', createdAt: now,
    };
    repo.saveSupportTicket(ticket);

    const found = repo.getSupportTicket('sup_001');
    assert.ok(found);
    assert.strictEqual(found.priority, 'HIGH');

    const updated = repo.updateSupportTicket({ ...ticket, ticketStatus: 'IN_PROGRESS', assignedToPartyId: 'pty_org_001' });
    assert.strictEqual(updated.ticketStatus, 'IN_PROGRESS');
  });

  it('should track a workflow instance through state transitions', () => {
    const instance: WorkflowInstance = {
      instanceId: 'wfi_001', workflowId: 'wf_procurement',
      entityTable: 'procurement_tickets', entityId: 'tkt_imm_001',
      currentState: 'DISBURSED',
      history: [
        { from: 'DRAFT', to: 'COMMITTED', actorPartyId: 'pty_m3_001', timestamp: now },
        { from: 'COMMITTED', to: 'DISBURSED', actorPartyId: 'pty_org_001', timestamp: now },
      ],
      updatedAt: now,
    };
    repo.saveWorkflowInstance(instance);

    const found = repo.getWorkflowInstanceForEntity('procurement_tickets', 'tkt_imm_001');
    assert.ok(found);
    assert.strictEqual(found.currentState, 'DISBURSED');
    assert.strictEqual(found.history.length, 2);
  });
});

describe('MATIP Module 3 — Audit Journal Integrity', () => {
  it('should have recorded audit blocks for all domain operations in this session', () => {
    const len = repo.getAuditJournalLength();
    // Should have many blocks from Party, Farm, HarvestEvent, Lot, Warehouse, Inventory, Ticket...
    assert.ok(len >= 10, `Expected at least 10 audit blocks, got ${len}`);
  });

  it('should verify audit journal structural integrity', () => {
    const valid = repo.verifyAuditJournalIntegrity();
    assert.strictEqual(valid, true);
  });

  it('should have audit entries for key domain types', () => {
    const journal = repo.getAuditJournal();
    const types = new Set(journal.map(e => e.recordType));
    assert.ok(types.has('Party'));
    assert.ok(types.has('Farm'));
    assert.ok(types.has('HarvestEvent'));
    assert.ok(types.has('CommodityLot'));
    assert.ok(types.has('Warehouse'));
    assert.ok(types.has('InventoryLedger'));
    assert.ok(types.has('ProcurementTicket'));
    assert.ok(types.has('WalletLedger'));
  });

  it('should correctly report repository stats across all domains', () => {
    const stats = repo.getStats();
    assert.ok(stats.parties >= 3);
    assert.ok(stats.farms >= 1);
    assert.ok(stats.harvestEvents >= 1);
    assert.ok(stats.commodityLots >= 1);
    assert.ok(stats.warehouses >= 1);
    assert.ok(stats.inventoryLedgerEntries >= 2);
    assert.ok(stats.procurementTickets >= 1);
    assert.ok(stats.auditBlocks >= 10);
  });
});
