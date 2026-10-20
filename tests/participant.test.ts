import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { ParticipantService } from '../src/services/participant-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 13 — Farmer & Participant Management', () => {
  const repo = new MatipRepository();
  const participantService = new ParticipantService(repo);

  let adminContext: AuthContext;
  let unauthorizedContext: AuthContext;
  
  let participantId: string;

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
  });

  test('A. should allow authorized user to register a new participant', () => {
    const participant = participantService.registerParticipant('org_main', {
      firstName: 'John',
      lastName: 'Doe',
      nationalIdentityNumber: 'NIN-123456789',
      city: 'Kano',
      stateProvince: 'Kano',
      country: 'Nigeria'
    }, {
      participantType: 'FARMER',
      farmingStatus: 'FULL_TIME',
      primaryCrops: ['Maize', 'Sorghum'],
      specializedProfile: {}
    }, adminContext);

    assert.ok(participant.participantId);
    assert.strictEqual(participant.status, 'PENDING_VERIFICATION');
    participantId = participant.participantId;
  });

  test('B. should prevent duplicate participant registration (same NIN)', () => {
    assert.throws(() => {
      participantService.registerParticipant('org_main', {
        firstName: 'Johnny',
        lastName: 'Doe',
        nationalIdentityNumber: 'NIN-123456789', // Duplicate!
        city: 'Kano',
        stateProvince: 'Kano',
        country: 'Nigeria'
      }, {
        participantType: 'FARMER',
        specializedProfile: {}
      }, adminContext);
    }, /A participant with this identity already exists/);
  });

  test('C. should prevent unauthorized user from registering participant', () => {
    assert.throws(() => {
      participantService.registerParticipant('org_main', {
        firstName: 'Jane',
        lastName: 'Smith',
        city: 'Lagos',
        stateProvince: 'Lagos',
        country: 'Nigeria'
      }, {
        participantType: 'FARMER',
        specializedProfile: {}
      }, unauthorizedContext);
    }, /Access Denied/);
  });

  test('D. should allow authorized user to update participant status to ACTIVE and VERIFIED', () => {
    const updated = participantService.updateParticipantStatus(participantId, 'org_main', 'ACTIVE', 'VERIFIED', adminContext);
    assert.strictEqual(updated.status, 'ACTIVE');
    assert.strictEqual(updated.verificationStatus, 'VERIFIED');
  });

  test('E. should allow authorized user to enroll participant in a project', () => {
    const enrollment = participantService.enrollInProject(participantId, 'proj_kano_01', 'org_main', adminContext);
    assert.ok(enrollment.enrollmentId);
    assert.strictEqual(enrollment.projectId, 'proj_kano_01');
    assert.strictEqual(enrollment.enrollmentStatus, 'ACTIVE');
  });

  test('F. should fetch participant profile with unified relationships', () => {
    const profile = participantService.getParticipantProfile(participantId, adminContext);
    assert.ok(profile.participant);
    assert.strictEqual(profile.participant.participantId, participantId);
    assert.ok(profile.party);
    assert.strictEqual(profile.party.legalName, 'John Doe');
    assert.strictEqual(profile.enrollments.length, 1);
    assert.strictEqual(profile.metrics.activeProjects, 1);
  });
});
