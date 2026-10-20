import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { FarmService } from '../src/services/farm-service.ts';
import { ParticipantService } from '../src/services/participant-service.ts';
import { ProductionService } from '../src/services/production-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 15 — Production & Crop Management', () => {
  const repo = new MatipRepository();
  const farmService = new FarmService(repo);
  const participantService = new ParticipantService(repo);
  const productionService = new ProductionService(repo);

  let adminContext: AuthContext;
  let unauthorizedContext: AuthContext;
  
  let participantId: string;
  let farmId: string;
  let fieldId: string;
  let cropCycleId: string;

  test('setup test environment', () => {
    adminContext = {
      user: { userId: 'usr_admin', personId: 'per_admin', partyId: 'pty_admin' } as any,
      party: { partyId: 'pty_admin', legalName: 'Platform Admin' } as any,
      session: { token: 'tok_admin', userId: 'usr_admin', partyId: 'pty_admin', roles: ['MADOX_ADMIN'] } as any,
      roles: ['MADOX_ADMIN'],
      organization: { organizationId: 'org_main', role: 'EXECUTIVE' } as any
    };

    unauthorizedContext = {
      user: { userId: 'usr_stranger', personId: 'per_stranger', partyId: 'pty_stranger' } as any,
      party: { partyId: 'pty_stranger', legalName: 'Stranger' } as any,
      session: { token: 'tok_stranger', userId: 'usr_stranger', partyId: 'pty_stranger', roles: ['GUEST'] } as any,
      roles: ['GUEST']
    };

    const participant = participantService.registerParticipant('org_main', {
      firstName: 'Isa',
      lastName: 'Producer',
      nationalIdentityNumber: 'NIN-PROD',
      city: 'Kano',
      stateProvince: 'Kano',
      country: 'Nigeria'
    }, {
      participantType: 'FARMER',
      farmingStatus: 'FULL_TIME',
      specializedProfile: {}
    }, adminContext);

    participantId = participant.participantId;

    const farm = farmService.registerFarm(participantId, 'org_main', {
      farmName: 'Isa Farms',
      operationalRelationship: 'OWNER',
      country: 'Nigeria',
      stateProvince: 'Kano',
      calculatedAreaHa: 10
    }, adminContext);
    farmId = farm.farmId;

    const field = farmService.registerField(farmId, 'org_main', {
      fieldName: 'East Plot',
      calculatedAreaHa: 4
    }, adminContext);
    fieldId = field.fieldId;

    const cycle = farmService.addCropCycle(fieldId, 'org_main', {
      seasonCode: 'WET_2026',
      cropCode: 'MAIZE',
      cultivatedAreaHa: 4,
      expectedYieldMtPerHa: 3 // Expected 12 MT total
    }, adminContext);
    cropCycleId = cycle.cropCycleId;
  });

  test('A. should calculate expected production correctly', () => {
    const cycle = repo.getCropCycle(cropCycleId);
    assert.strictEqual(cycle?.expectedProductionMt, 12);
  });

  test('B. should allow authorized user to record planting activity and update cycle status', () => {
    const activity = productionService.recordActivity(cropCycleId, 'org_main', {
      activityType: 'PLANTING',
      activityDate: '2026-06-01',
      inputsUsed: [
        { inputType: 'SEED', quantity: 100, unit: 'kg' }
      ]
    }, adminContext);

    assert.ok(activity.activityId);
    assert.strictEqual(activity.inputsUsed?.[0].quantity, 100);

    const cycle = repo.getCropCycle(cropCycleId);
    assert.strictEqual(cycle?.status, 'PLANTED');
  });

  test('C. should prevent unauthorized user from recording activity', () => {
    assert.throws(() => {
      productionService.recordActivity(cropCycleId, 'org_main', {
        activityType: 'WEEDING',
        activityDate: '2026-07-01'
      }, unauthorizedContext);
    }, /Access Denied/);
  });

  test('D. should allow recording harvest and auto-calculate actual production and variance', () => {
    const harvest = productionService.recordHarvest(cropCycleId, 'org_main', {
      harvestDate: '2026-10-15',
      recordedNetWeightKg: 10500 // 10.5 MT
    }, adminContext);

    assert.ok(harvest.harvestEventId);

    const cycle = repo.getCropCycle(cropCycleId);
    assert.strictEqual(cycle?.status, 'HARVESTING');
    assert.strictEqual(cycle?.actualProductionMt, 10.5);

    const dashboard = productionService.getProductionDashboard(cropCycleId, adminContext);
    assert.strictEqual(dashboard.metrics.varianceMt, 10.5 - 12); // -1.5 MT variance
    assert.strictEqual(dashboard.metrics.achievementPct, (10.5 / 12) * 100);
  });

  test('E. should accumulate multiple harvests correctly', () => {
    productionService.recordHarvest(cropCycleId, 'org_main', {
      harvestDate: '2026-10-16',
      recordedNetWeightKg: 1500 // 1.5 MT
    }, adminContext);

    const dashboard = productionService.getProductionDashboard(cropCycleId, adminContext);
    assert.strictEqual(dashboard.metrics.actualProductionMt, 12); // 10.5 + 1.5
    assert.strictEqual(dashboard.metrics.varianceMt, 0);
    assert.strictEqual(dashboard.metrics.achievementPct, 100);
  });
});
