import { test, describe, before } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { WarehouseService } from '../src/services/warehouse-service.ts';
import { InventoryService } from '../src/services/inventory-service.ts';
import { QualityControlService } from '../src/services/quality-service.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type {
  Warehouse,
  StorageBin,
  CommodityLot,
  CommodityMaster,
  Farm
} from '../src/types/entities.ts';

describe('MATIP Module 24 — Quality Control & Grading System', { concurrency: 1 }, () => {
  let repo: MatipRepository;
  let authzService: AuthorizationService;
  let warehouseService: WarehouseService;
  let inventoryService: InventoryService;
  let qualityService: QualityControlService;

  let warehouseManagerContext: AuthContext;
  let fieldOfficerContext: AuthContext;
  let unauthorizedContext: AuthContext;

  let warehouse1Id: string;
  let bin1Id: string;
  let bin2Id: string;
  let lotAId: string;
  let lotBId: string;

  let server: http.Server;
  let serverPort: number;
  let baseUrl: string;

  let inspectionAId: string;
  let inspectionBId: string;

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    warehouseService = new WarehouseService(repo, authzService);
    inventoryService = new InventoryService(repo, authzService);
    qualityService = new QualityControlService(repo, authzService, warehouseService);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Register Parties & Organizations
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
      partyId: 'pty_farmer_01',
      partyType: 'INDIVIDUAL',
      legalName: 'Balarabe Kano Farms',
      phoneNumber: '+2348055555555',
      email: 'balarabe@farmer.ng',
      kycTier: 'TIER_2_VERIFIED_INDIVIDUAL',
      roles: ['FARMER', 'PRODUCER'],
      settlementAccount: { channel: 'BANK_TRANSFER', accountNumber: '5566778899', bankOrNetworkCode: '058', accountName: 'Balarabe Kano' },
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

    // 2. User Sessions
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

    const foSession = {
      token: 'tok_fo_01',
      userId: 'usr_fo_01',
      partyId: 'pty_org_apex',
      roles: ['FIELD_OFFICER'] as any,
      activeOrganizationId: 'pty_org_apex',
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

    // 3. Auth Contexts
    warehouseManagerContext = {
      user: { userId: 'usr_wm_01', personId: 'per_wm_01', partyId: 'pty_org_apex', organizationId: 'pty_org_apex', firstName: 'Garba', lastName: 'Ibrahim' } as any,
      party: { partyId: 'pty_org_apex', legalName: 'Apex Silos Ltd' } as any,
      session: wmSession as any,
      roles: ['WAREHOUSEMAN'],
      organization: { organizationId: 'pty_org_apex', legalName: 'Apex Silos Ltd', role: 'MANAGER' } as any
    };

    fieldOfficerContext = {
      user: { userId: 'usr_fo_01', personId: 'per_fo_01', partyId: 'pty_org_apex', organizationId: 'pty_org_apex', firstName: 'Amina', lastName: 'Bello' } as any,
      party: { partyId: 'pty_org_apex', legalName: 'Apex Silos Ltd' } as any,
      session: foSession as any,
      roles: ['FIELD_OFFICER'],
      organization: { organizationId: 'pty_org_apex', legalName: 'Apex Silos Ltd', role: 'MEMBER' } as any
    };

    unauthorizedContext = {
      user: { userId: 'usr_anon_01', personId: 'per_anon_01', partyId: 'pty_anon_01', firstName: 'Guest', lastName: 'User' } as any,
      party: { partyId: 'pty_anon_01', legalName: 'External Guest' } as any,
      session: anonSession as any,
      roles: ['CUSTOMER_CARE']
    };

    // 4. Save Users and Sessions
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
      userId: 'usr_fo_01',
      partyId: 'pty_org_apex',
      organizationId: 'pty_org_apex',
      firstName: 'Amina',
      lastName: 'Bello',
      email: 'amina@apex.ng',
      phoneNumber: '+2348023456780',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      onboardingCompleted: true,
      roles: ['FIELD_OFFICER'],
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveSession(foSession as any);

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

    // 5. Commodity Masters
    const maizeMaster: CommodityMaster = {
      commodityCode: 'MAIZE',
      standardName: 'White Maize (Dent)',
      gradeStandardSpecs: {
        standardMoisturePct: 12.5,
        maxAcceptableMoisturePct: 14.5,
        maxForeignMatterPct: 2.0,
        maxDefectiveGrainsPct: 5.0
      },
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityMaster(maizeMaster);

    const soyMaster: CommodityMaster = {
      commodityCode: 'SOYBEANS',
      standardName: 'Yellow Soybeans',
      gradeStandardSpecs: {
        standardMoisturePct: 11.0,
        maxAcceptableMoisturePct: 13.0,
        maxForeignMatterPct: 2.0,
        maxDefectiveGrainsPct: 4.0
      },
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityMaster(soyMaster);

    // 6. Warehouses & Bins
    const wh1 = warehouseService.createWarehouse(warehouseManagerContext, {
      warehouseCode: 'WH-KNO-01',
      warehouseName: 'Apex Central Silos Kano',
      operatorPartyId: 'pty_org_apex',
      storageType: 'SILO',
      totalCapacityMt: 10000,
      stateProvince: 'Kano',
      lgaDistrict: 'Dala',
      supportedCommodityCodes: ['MAIZE', 'SOYBEANS']
    });
    warehouse1Id = wh1.warehouseId;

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

    // 7. Seed Farms & Lots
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
      createdAt: now,
      updatedAt: now
    };
    repo.saveFarm(farm);

    const lotA: CommodityLot = {
      lotId: 'lot_mz_kano_001',
      lotNumber: 'LOT-2026-MZ-001',
      batchNumber: 'BATCH-MZ-001',
      commodityCode: 'MAIZE',
      farmId: 'farm_kano_01',
      producerParticipantId: 'pty_farmer_01',
      initialWeightKg: 50000,
      currentAvailableWeightKg: 50000,
      qualityGrade: 'UNGRADED',
      lotStatus: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityLot(lotA);
    lotAId = lotA.lotId;

    const lotB: CommodityLot = {
      lotId: 'lot_mz_kano_002',
      lotNumber: 'LOT-2026-MZ-002',
      batchNumber: 'BATCH-MZ-002',
      commodityCode: 'MAIZE',
      farmId: 'farm_kano_01',
      producerParticipantId: 'pty_farmer_01',
      initialWeightKg: 40000,
      currentAvailableWeightKg: 40000,
      qualityGrade: 'UNGRADED',
      lotStatus: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    };
    repo.saveCommodityLot(lotB);
    lotBId = lotB.lotId;

    // 8. Intake physical inventory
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
      idempotencyKey: 'IDEMP-QC-MZ-001'
    });

    warehouseService.receiveCommodity(warehouseManagerContext, {
      warehouseId: warehouse1Id,
      binId: bin2Id,
      lotId: lotBId,
      commodityCode: 'MAIZE',
      sourceType: 'FARMER_INTAKE',
      sourceReferenceId: 'INTAKE-TKT-002',
      ownerPartyId: 'pty_farmer_01',
      expectedQuantityKg: 40000,
      receivedQuantityKg: 40000,
      acceptedQuantityKg: 40000,
      rejectedQuantityKg: 0,
      qualityStatus: 'ACCEPTED',
      idempotencyKey: 'IDEMP-QC-MZ-002'
    });

    // 9. Initialize Inspection A for testing
    const inspA = qualityService.requestInspection(fieldOfficerContext, {
      lotId: lotAId,
      warehouseId: warehouse1Id,
      binId: bin1Id,
      inspectionStage: 'RECEIVING',
      notes: 'Initial warehouse intake quality inspection for Danbatta Maize'
    });
    inspectionAId = inspA.inspectionId;

    // 10. Start HTTP Server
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
  // STANDARDS GOVERNANCE TESTS
  // ============================================================

  test('1. Quality standard creation and retrieval', () => {
    // Check that pre-seeded standards exist
    const standards = qualityService.listStandards(warehouseManagerContext);
    assert.ok(standards.length >= 2, 'Should have pre-seeded standards for Maize and Soybeans');
    const maizeStd = qualityService.getActiveStandard(warehouseManagerContext, 'MAIZE');
    assert.strictEqual(maizeStd.standardCode, 'QS-STD-MAIZE-V1');
    assert.strictEqual(maizeStd.commodityCode, 'MAIZE');
    assert.strictEqual(maizeStd.attributes.length, 5);
    assert.strictEqual(maizeStd.gradeRules.length, 4);

    // Create a new versioned standard for Sorghum
    const sorghumStd = qualityService.createStandard(warehouseManagerContext, {
      standardCode: 'QS-STD-SORGHUM-V1',
      standardName: 'National Sorghum Standard (White/Red)',
      commodityCode: 'SORGHUM',
      attributes: [
        {
          attributeCode: 'MOISTURE',
          name: 'Moisture Content',
          dataType: 'NUMERIC',
          unit: '%',
          minValue: 8.0,
          maxValue: 13.5,
          targetValue: 12.0,
          isCritical: true,
          defectWeight: 1.5
        },
        {
          attributeCode: 'PURITY',
          name: 'Grain Purity',
          dataType: 'NUMERIC',
          unit: '%',
          minValue: 95.0,
          maxValue: 100.0,
          targetValue: 98.0,
          isCritical: false,
          defectWeight: 1.0
        }
      ],
      gradeRules: [
        {
          grade: 'GRADE_1',
          minCompositeScore: 85,
          maxDefectScore: 10,
          priceAdjustmentPct: 5.0,
          allowedDefects: [{ attributeCode: 'MOISTURE', maxAcceptable: 12.5 }]
        },
        {
          grade: 'GRADE_2',
          minCompositeScore: 70,
          maxDefectScore: 25,
          priceAdjustmentPct: 0.0,
          allowedDefects: [{ attributeCode: 'MOISTURE', maxAcceptable: 13.5 }]
        }
      ],
      minSampleWeightGrams: 500
    });

    assert.strictEqual(sorghumStd.standardCode, 'QS-STD-SORGHUM-V1');
    assert.strictEqual(sorghumStd.commodityCode, 'SORGHUM');
    assert.strictEqual(sorghumStd.isActive, true);
  });

  // ============================================================
  // INSPECTION REQUEST & SAMPLING LIFECYCLE TESTS
  // ============================================================

  test('2. Inspection request creation (Lot A, Stage: RECEIVING)', () => {
    const inspection = repo.getQualityInspection(inspectionAId);
    assert.ok(inspection);
    assert.strictEqual(inspection.lotId, lotAId);
    assert.strictEqual(inspection.commodityCode, 'MAIZE');
    assert.strictEqual(inspection.standardCode, 'QS-STD-MAIZE-V1');
    assert.strictEqual(inspection.stage, 'RECEIVING');
  });

  test('3. Inspector scheduling (Lot A)', () => {
    const scheduled = qualityService.scheduleInspection(warehouseManagerContext, {
      inspectionId: inspectionAId,
      inspectorPartyId: 'pty_fo_01',
      scheduledDate: new Date().toISOString()
    });

    assert.strictEqual(scheduled.status, 'SCHEDULED');
    assert.strictEqual(scheduled.inspectorPartyId, 'pty_fo_01');
    assert.ok(scheduled.scheduledDate);
  });

  test('4. Sample registration with weight & method validation', () => {
    // Attempt sample below minimum weight should fail
    assert.throws(() => {
      qualityService.recordSample(fieldOfficerContext, {
        inspectionId: inspectionAId,
        sampleCode: 'SMP-INVALID',
        samplingMethod: 'PRIMARY_SAMPLE',
        sampleWeightGrams: 200, // min is 1000g
        sampleLocationDescription: 'Top layer'
      });
    }, /below standard minimum/);

    const sample = qualityService.recordSample(fieldOfficerContext, {
      inspectionId: inspectionAId,
      sampleCode: 'SMP-2026-MZ-A1',
      samplingMethod: 'COMPOSITE_SAMPLE',
      sampleWeightGrams: 1500,
      numberOfSubSamples: 5,
      sampleLocationDescription: 'Truck 3 composite probe sampling (top, middle, bottom)',
      storageContainerId: 'JAR-QC-01'
    });

    assert.strictEqual(sample.sampleCode, 'SMP-2026-MZ-A1');
    assert.strictEqual(sample.sampleWeightGrams, 1500);

    const insp = qualityService.getInspection(warehouseManagerContext, inspectionAId);
    assert.strictEqual(insp.status, 'SAMPLED');
  });

  // ============================================================
  // MEASUREMENTS & DETERMINISTIC ACE EVALUATION
  // ============================================================

  test('5. Record raw measurements for inspection A', () => {
    const measurements = qualityService.recordMeasurements(fieldOfficerContext, {
      inspectionId: inspectionAId,
      measurements: [
        { attributeCode: 'MOISTURE', measuredValue: 12.2, testingDevice: 'DRAMINSKI GMM Pro', notes: 'Optimal moisture' },
        { attributeCode: 'FOREIGN_MATTER', measuredValue: 1.0, testingDevice: 'Standard Sieve Analysis', notes: 'Clean grain' },
        { attributeCode: 'BROKEN_KERNELS', measuredValue: 2.1, notes: 'Within premium bounds' },
        { attributeCode: 'INSECT_DAMAGED', measuredValue: 0.5 },
        { attributeCode: 'AFLATOXIN', measuredValue: 3.5, testingDevice: 'Neogen Reveal Q+ MAX', notes: 'Well below 10ppb limit' }
      ]
    });

    assert.strictEqual(measurements.length, 5);

    const insp = qualityService.getInspection(warehouseManagerContext, inspectionAId);
    assert.strictEqual(insp.status, 'IN_PROGRESS');
  });

  test('6. Complete Inspection A with deterministic ACE evaluation -> Grade 1, Accepted', () => {
    const completed = qualityService.completeInspection(warehouseManagerContext, {
      inspectionId: inspectionAId
    });

    assert.strictEqual(completed.status, 'COMPLETED');
    assert.ok(completed.evaluationResult);
    assert.strictEqual(completed.evaluationResult.assignedGrade, 'GRADE_1');
    assert.strictEqual(completed.evaluationResult.decision, 'ACCEPTED');
    assert.ok(completed.evaluationResult.compositeScore >= 85, `Expected score >= 85, got ${completed.evaluationResult.compositeScore}`);
    assert.strictEqual(completed.evaluationResult.passed, true);
    assert.strictEqual(completed.evaluationResult.pricePenaltyPct, 0);

    // Verify commodity lot was updated with Grade 1
    const lot = repo.getCommodityLot(lotAId);
    assert.ok(lot);
    assert.strictEqual(lot.qualityGrade, 'GRADE_1');
  });

  // ============================================================
  // SUBSTANDARD / QUARANTINE & PHYSICAL INVENTORY INTEGRATION
  // ============================================================

  test('7. Substandard measurements trigger critical defect quarantine on Lot B', () => {
    // 1. Request inspection for Lot B
    const inspB = qualityService.requestInspection(fieldOfficerContext, {
      lotId: lotBId,
      warehouseId: warehouse1Id,
      binId: bin2Id,
      inspectionStage: 'RECEIVING',
      notes: 'Intake test for humid batch from Kano South'
    });
    inspectionBId = inspB.inspectionId;

    // 2. Sample
    qualityService.recordSample(fieldOfficerContext, {
      inspectionId: inspectionBId,
      sampleCode: 'SMP-2026-MZ-B1',
      samplingMethod: 'COMPOSITE_SAMPLE',
      sampleWeightGrams: 1200
    });

    // 3. Record failing measurements: Moisture 17.5% (max allowed 14.5%) and Aflatoxin 25 ppb (critical limit 10 ppb)
    qualityService.recordMeasurements(fieldOfficerContext, {
      inspectionId: inspectionBId,
      measurements: [
        { attributeCode: 'MOISTURE', measuredValue: 17.5, testingDevice: 'DRAMINSKI GMM Pro' },
        { attributeCode: 'FOREIGN_MATTER', measuredValue: 4.8 },
        { attributeCode: 'BROKEN_KERNELS', measuredValue: 6.2 },
        { attributeCode: 'INSECT_DAMAGED', measuredValue: 3.5 },
        { attributeCode: 'AFLATOXIN', measuredValue: 25.0, testingDevice: 'Neogen Reveal Q+' }
      ]
    });

    // 4. Complete inspection
    const evaluatedB = qualityService.completeInspection(warehouseManagerContext, {
      inspectionId: inspectionBId
    });

    assert.strictEqual(evaluatedB.evaluationResult?.assignedGrade, 'REJECT');
    assert.strictEqual(evaluatedB.evaluationResult?.decision, 'QUARANTINED');
    assert.strictEqual(evaluatedB.evaluationResult?.passed, false);
    assert.ok(evaluatedB.evaluationResult?.criticalDefectViolations.length >= 2, 'Should violate moisture and aflatoxin limits');

    // Lot status updated to QUARANTINED
    const lotB = repo.getCommodityLot(lotBId);
    assert.strictEqual(lotB?.lotStatus, 'QUARANTINED');
  });

  test('8. Physical Inventory & Warehouse Custody hold placed automatically upon quarantine', () => {
    // Check inventory position of Lot B: onHand remains 40,000 kg, but availableKg is 0 and quarantinedKg is 40,000 kg!
    const pos = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotBId);
    assert.strictEqual(pos.onHandKg, 40000, 'Physical custody intact');
    assert.strictEqual(pos.quarantinedKg, 40000, 'Full lot quarantined');
    assert.strictEqual(pos.availableKg, 0, 'Commercial availability reduced to zero to prevent unauthorized sale');

    // Verify warehouse active hold exists
    const allHolds = Array.from((repo as any).inventoryHolds.values()) as any[];
    const activeHold = allHolds.find((h: any) => h.lotId === lotBId && h.status === 'ACTIVE');
    assert.ok(activeHold, 'Active warehouse inventory hold must be recorded');
    assert.ok(activeHold.holdType === 'QUARANTINE' || activeHold.holdType === 'HOLD');
  });

  // ============================================================
  // APPROVAL, OVERRIDE, & CONTROLLED QUARANTINE RELEASE
  // ============================================================

  test('9. Authorized review and approval workflow for Inspection A', () => {
    const approved = qualityService.approveInspection(warehouseManagerContext, {
      inspectionId: inspectionAId,
      notes: 'Reviewed by Warehouse Chief. Approved for commercial storage.'
    });

    assert.strictEqual(approved.status, 'APPROVED');
    assert.strictEqual(approved.reviewedByUserId, 'usr_wm_01');
    assert.ok(approved.reviewedAt);
  });

  test('10. Authorized managerial quality override with justification', () => {
    // Manager evaluates Lot B: moisture can be dried at the facility, so override grade to GRADE_3 (CONDITIONAL)
    const overridden = qualityService.overrideInspection(warehouseManagerContext, {
      inspectionId: inspectionBId,
      newGrade: 'GRADE_3',
      newDecision: 'CONDITIONAL',
      reasonCode: 'GRAIN_DRYING_CONDITION',
      justification: 'Grain dryer available in Silo Complex. Conditioned to 12.0% within 24 hours under supervision.'
    });

    assert.strictEqual(overridden.finalGrade, 'GRADE_3');
    assert.strictEqual(overridden.evaluationResult?.decision, 'CONDITIONAL');

    const overrides = qualityService.getInspectionOverrides(warehouseManagerContext, inspectionBId);
    assert.strictEqual(overrides.length, 1);
    assert.strictEqual(overrides[0].previousGrade, 'REJECT');
    assert.strictEqual(overrides[0].newGrade, 'GRADE_3');
    assert.strictEqual(overrides[0].overriddenByPartyId, 'pty_org_apex');
  });

  test('11. Controlled quarantine release restores physical inventory availability', () => {
    const released = qualityService.releaseQuarantine(warehouseManagerContext, {
      inspectionId: inspectionBId,
      releaseReason: 'Mechanical aeration and drying complete. Re-tested moisture at 12.1%.'
    });

    assert.strictEqual(released.status, 'RELEASED');

    // Verify physical inventory is restored!
    const pos = inventoryService.getInventoryPosition(warehouseManagerContext, warehouse1Id, lotBId);
    assert.strictEqual(pos.onHandKg, 40000);
    assert.strictEqual(pos.quarantinedKg, 0, 'Quarantine cleared');
    assert.strictEqual(pos.availableKg, 40000, 'Available stock restored to commercial circulation');
  });

  // ============================================================
  // LOT QUALITY HISTORY & SUPPLIER METRICS
  // ============================================================

  test('12. End-to-end Lot Quality History retrieval', () => {
    const historyA = qualityService.getLotQualityHistory(warehouseManagerContext, lotAId);
    assert.strictEqual(historyA.lot.lotId, lotAId);
    assert.strictEqual(historyA.inspections.length, 1);
    assert.strictEqual(historyA.inspections[0].status, 'APPROVED');
    assert.strictEqual(historyA.samples.length, 1);
    assert.strictEqual(historyA.measurements.length, 5);
    assert.strictEqual(historyA.isUnderQuarantine, false);

    const historyB = qualityService.getLotQualityHistory(warehouseManagerContext, lotBId);
    assert.strictEqual(historyB.inspections.length, 1);
    assert.strictEqual(historyB.overrides.length, 1);
    assert.strictEqual(historyB.isUnderQuarantine, false); // cleared in test 11
  });

  test('13. Supplier quality metrics computation via ACE', () => {
    const perf = qualityService.getSupplierQualityPerformance(warehouseManagerContext, 'pty_farmer_01');
    assert.strictEqual(perf.supplierPartyId, 'pty_farmer_01');
    assert.strictEqual(perf.totalInspections, 2);
    assert.ok(perf.averageCompositeScore > 0);
    assert.strictEqual(perf.gradeDistribution['GRADE_1'], 1);
    assert.strictEqual(perf.gradeDistribution['GRADE_3'], 1);
  });

  test('14. Explainable Quality Intelligence insights generation', () => {
    const insights = qualityService.getQualityIntelligenceInsights(warehouseManagerContext, warehouse1Id);
    assert.ok(insights.length > 0, 'Should generate actionable intelligence insights');
    const hasDefectOrMoistureInsight = insights.some(i => i.headline.includes('Quality') || i.headline.includes('Grade') || i.headline.includes('Moisture'));
    assert.ok(hasDefectOrMoistureInsight);
  });

  // ============================================================
  // SECURITY & RBAC ENFORCEMENT
  // ============================================================

  test('15. Security & RBAC: Customer care / guest denied quality inspection creation', () => {
    assert.throws(() => {
      qualityService.requestInspection(unauthorizedContext, {
        lotId: lotAId,
        warehouseId: warehouse1Id,
        inspectionStage: 'RECEIVING'
      });
    }, /Access denied/i);
  });

  test('16. Security & RBAC: Field officer denied managerial override', () => {
    assert.throws(() => {
      qualityService.overrideInspection(fieldOfficerContext, {
        inspectionId: inspectionAId,
        newGrade: 'GRADE_2',
        newDecision: 'ACCEPTED',
        reasonCode: 'TEST',
        justification: 'Attempted unauthorized downgrade'
      });
    }, /Access denied/i);
  });

  test('17. Quality Dashboard Data Aggregation', () => {
    const dashboard = qualityService.getQualityDashboard(warehouseManagerContext);
    assert.strictEqual(dashboard.totalInspections, 2);
    assert.strictEqual(dashboard.passedInspections, 1);
    assert.ok(dashboard.averageCompositeScore > 50);
    assert.strictEqual(dashboard.recentInspections.length, 2);
  });

  // ============================================================
  // REST API ENDPOINTS
  // ============================================================

  test('18. HTTP REST API: GET /api/v1/quality/standards', async () => {
    const res = await fetch(`${baseUrl}/api/v1/quality/standards`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.standards.length >= 2);
  });

  test('19. HTTP REST API: GET /api/v1/quality/standards/:code', async () => {
    const res = await fetch(`${baseUrl}/api/v1/quality/standards/MAIZE`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.standard.commodityCode, 'MAIZE');
  });

  test('20. HTTP REST API: POST /api/v1/quality/inspections creates new inspection', async () => {
    const res = await fetch(`${baseUrl}/api/v1/quality/inspections`, {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer tok_wm_01',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        lotId: lotAId,
        warehouseId: warehouse1Id,
        binId: bin1Id,
        inspectionStage: 'STORAGE_ROUTINE',
        notes: 'Monthly moisture surveillance'
      })
    });
    assert.strictEqual(res.status, 201);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.inspection.stage, 'STORAGE_ROUTINE');
  });

  test('21. HTTP REST API: GET /api/v1/quality/lots/:lotId/history', async () => {
    const res = await fetch(`${baseUrl}/api/v1/quality/lots/${lotAId}/history`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.history.lot.lotId, lotAId);
  });

  test('22. HTTP REST API: GET /api/v1/quality/suppliers/:supplierPartyId/performance', async () => {
    const res = await fetch(`${baseUrl}/api/v1/quality/suppliers/pty_farmer_01/performance`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.performance.supplierPartyId, 'pty_farmer_01');
  });

  test('23. HTTP REST API: GET /api/v1/quality/dashboard', async () => {
    const res = await fetch(`${baseUrl}/api/v1/quality/dashboard`, {
      headers: { 'Authorization': 'Bearer tok_wm_01' }
    });
    assert.strictEqual(res.status, 200);
    const body: any = await res.json();
    assert.strictEqual(body.success, true);
    assert.ok(body.dashboard.totalInspections >= 2);
  });

  // ============================================================
  // HTML WEB UI VIEWS
  // ============================================================

  test('24. HTTP HTML Web Page: GET /quality renders responsive quality dashboard', async () => {
    const res = await fetch(`${baseUrl}/quality`, {
      headers: {
        'Cookie': 'matip_session=tok_wm_01',
        'Authorization': 'Bearer tok_wm_01'
      }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Quality Control &amp; Grading') || html.includes('Quality Control & Grading'));
    assert.ok(html.includes('Total Inspections'));
    assert.ok(html.includes('Average Quality Score'));
    assert.ok(html.includes('Recent Quality Inspections'));
  });

  test('25. HTTP HTML Web Page: GET /quality/inspections/:id renders inspection detail view', async () => {
    const res = await fetch(`${baseUrl}/quality/inspections/${inspectionAId}`, {
      headers: {
        'Cookie': 'matip_session=tok_wm_01',
        'Authorization': 'Bearer tok_wm_01'
      }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Inspection Detail'));
    assert.ok(html.includes('Raw Lab &amp; Field Measurements') || html.includes('Raw Lab & Field Measurements'));
    assert.ok(html.includes('Automated ACE Quality Evaluation'));
    assert.ok(html.includes('GRADE_1'));
  });

  test('26. HTTP HTML Web Page: GET /quality/lots/:lotId renders lot quality history', async () => {
    const res = await fetch(`${baseUrl}/quality/lots/${lotAId}`, {
      headers: {
        'Cookie': 'matip_session=tok_wm_01',
        'Authorization': 'Bearer tok_wm_01'
      }
    });
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Lot Quality Provenance &amp; History') || html.includes('Lot Quality Provenance & History'));
    assert.ok(html.includes(lotAId));
    assert.ok(html.includes('Inspection Lifecycle Records'));
  });

  // ============================================================
  // TEARDOWN
  // ============================================================

  test('27. Teardown server', async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  });
});
