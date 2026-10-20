import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { ProductionService } from '../src/services/production-service.ts';
import { HarvestCommodityService } from '../src/services/harvest-commodity-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 17 — Harvest & Commodity Lots', () => {
  const repo = new MatipRepository();
  const prodService = new ProductionService(repo);
  const hcService = new HarvestCommodityService(repo);

  let adminContext: AuthContext;
  let harvestEventId: string;
  let lotId: string;

  test('setup test environment', () => {
    adminContext = {
      user: { userId: 'usr_admin', personId: 'per_admin', partyId: 'pty_admin' } as any,
      party: { partyId: 'pty_admin', legalName: 'Platform Admin' } as any,
      session: { token: 'tok_admin', userId: 'usr_admin', partyId: 'pty_admin', roles: ['MADOX_ADMIN'] } as any,
      roles: ['MADOX_ADMIN'],
      organization: { organizationId: 'org_main', role: 'EXECUTIVE' } as any
    };

    // Pre-create a crop cycle for the harvest
    repo.saveCropCycle({
      cropCycleId: 'cyc_test1',
      fieldId: 'fld_test1',
      cropName: 'Maize',
      status: 'HARVESTING',
      cultivatedAreaHa: 10,
      expectedYieldMtPerHa: 2,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as any);

    // Create a harvest event
    const harvest = prodService.recordHarvest('cyc_test1', 'org_main', {
      harvestDate: new Date().toISOString(),
      recordedNetWeightKg: 5000, // 5 MT
    }, adminContext);

    harvestEventId = harvest.harvestEventId;
  });

  test('A. should allow authorized user to verify a harvest', () => {
    const harvest = hcService.verifyHarvest(harvestEventId, 'VERIFIED', adminContext);
    assert.strictEqual(harvest.verificationStatus, 'VERIFIED');
  });

  test('B. should prevent creating lot from UNVERIFIED harvest', () => {
    // Create another harvest that is unverified
    const unverifiedHarvest = prodService.recordHarvest('cyc_test1', 'org_main', {
      harvestDate: new Date().toISOString(),
      recordedNetWeightKg: 1000,
    }, adminContext);

    assert.throws(() => {
      hcService.createCommodityLotFromHarvest(unverifiedHarvest.harvestEventId, 'MZ_01', adminContext);
    }, /Harvest must be verified before lot creation/);
  });

  test('C. should allow authorized user to create a commodity lot from a VERIFIED harvest', () => {
    const lot = hcService.createCommodityLotFromHarvest(harvestEventId, 'MZ_01', adminContext);
    assert.ok(lot.lotId);
    assert.ok(lot.lotCode.startsWith('LOT-'));
    assert.strictEqual(lot.initialWeightKg, 5000);
    assert.strictEqual(lot.lotStatus, 'CREATED');
    lotId = lot.lotId;
  });

  test('D. should allow recording an inspection and upgrading lot grade', () => {
    const inspection = hcService.recordInspection(lotId, {
      testedMoisturePct: 12.5,
      testedForeignMatterPct: 1.2,
      assignedGrade: 'GRADE_1',
      decision: 'ACCEPTED'
    }, adminContext);

    assert.ok(inspection.inspectionId);

    const lot = repo.getCommodityLot(lotId);
    assert.strictEqual(lot?.qualityGrade, 'GRADE_1');
    assert.strictEqual(lot?.lotStatus, 'VERIFIED');
  });

  test('E. should render harvest dashboard aggregates correctly', () => {
    const dashboard = hcService.getHarvestCommodityDashboard(adminContext);
    assert.strictEqual(dashboard.totalLots, 1);
    assert.strictEqual(dashboard.totalWeightMt, 5); // 5000kg
    assert.strictEqual(dashboard.verifiedLots, 1);
  });
});
