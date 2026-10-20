import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { FarmService } from '../src/services/farm-service.ts';
import { ParticipantService } from '../src/services/participant-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 14 — Farm & Land Management', () => {
  const repo = new MatipRepository();
  const farmService = new FarmService(repo);
  const participantService = new ParticipantService(repo);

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
      firstName: 'Farooq',
      lastName: 'Farmer',
      nationalIdentityNumber: 'NIN-FARMER',
      city: 'Kano',
      stateProvince: 'Kano',
      country: 'Nigeria'
    }, {
      participantType: 'FARMER',
      farmingStatus: 'FULL_TIME',
      specializedProfile: {}
    }, adminContext);

    participantId = participant.participantId;
  });

  test('A. should allow authorized user to register a farm', () => {
    const farm = farmService.registerFarm(participantId, 'org_main', {
      farmName: 'Green Acres',
      operationalRelationship: 'OWNER',
      country: 'Nigeria',
      stateProvince: 'Kano',
      calculatedAreaHa: 10,
      projectId: 'proj_01'
    }, adminContext);

    assert.ok(farm.farmId);
    assert.strictEqual(farm.participantId, participantId);
    assert.strictEqual(farm.status, 'PENDING_VERIFICATION');
    farmId = farm.farmId;
  });

  test('B. should prevent unauthorized user from registering a farm', () => {
    assert.throws(() => {
      farmService.registerFarm(participantId, 'org_main', {
        farmName: 'Stolen Acres',
        operationalRelationship: 'TENANT',
        country: 'Nigeria',
        stateProvince: 'Kano',
        calculatedAreaHa: 5
      }, unauthorizedContext);
    }, /Access Denied/);
  });

  test('C. should allow authorized user to add a field to the farm', () => {
    const field = farmService.registerField(farmId, 'org_main', {
      fieldName: 'North Plot',
      calculatedAreaHa: 4
    }, adminContext);

    assert.ok(field.fieldId);
    assert.strictEqual(field.farmId, farmId);
    fieldId = field.fieldId;
  });

  test('D. should allow authorized user to add a crop cycle to a field', () => {
    const cycle = farmService.addCropCycle(fieldId, 'org_main', {
      seasonCode: 'WET_2026',
      cropCode: 'MAIZE',
      sowingDate: '2026-06-01',
      cultivatedAreaHa: 4,
      expectedYieldMtPerHa: 3
    }, adminContext);

    assert.ok(cycle.cropCycleId);
    assert.strictEqual(cycle.fieldId, fieldId);
    assert.strictEqual(cycle.status, 'PLANNED');
    cropCycleId = cycle.cropCycleId;
  });

  test('E. should assemble farm dashboard aggregating fields and crop cycles', () => {
    const dashboard = farmService.getFarmDashboard(farmId, adminContext);
    assert.strictEqual(dashboard.farm.farmId, farmId);
    assert.strictEqual(dashboard.fields.length, 1);
    assert.strictEqual(dashboard.cropCycles.length, 1);
    assert.strictEqual(dashboard.metrics.totalFields, 1);
    assert.strictEqual(dashboard.metrics.totalAreaHa, 4);
    assert.strictEqual(dashboard.metrics.activeCrops, 1);
  });
});
