import { describe, it, before } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { ProfileService } from '../src/services/profile-service.ts';
import type { Farm } from '../src/types/entities.ts';

describe('MATIP User Profile & Security (Section 7)', () => {
  const repo = new MatipRepository();
  const authService = new AuthService(repo);
  const profileService = new ProfileService(repo);
  let userId: string;
  let partyId: string;

  before(async () => {
    const reg = await authService.register({
      firstName: 'Kabir',
      lastName: 'Sanusi',
      phoneNumber: '+2348055556666',
      email: 'kabir.sanusi@example.com',
      password: 'InitialPassword123!',
      country: 'Nigeria',
      state: 'Kano',
      city: 'Dambatta',
      initialRole: 'FARMER'
    });
    userId = reg.user.userId;
    partyId = reg.party.partyId;

    // Verify user
    const otp = repo.getLatestOtpForUser(userId);
    if (otp) authService.verifyOtp(userId, otp.code);

    // Register a farm under this party
    // Get automatically created participant
    const participant = repo.getAllParticipants().find(p => p.partyId === partyId);
    if (!participant) throw new Error('Participant not auto-created');

    const farm: Farm = {
      farmId: 'frm_kabir_01',
      participantId: participant.participantId,
      farmName: 'Sanusi Rice Fields',
      country: 'Nigeria',
      stateProvince: 'Kano',
      lgaDistrict: 'Dambatta',
      operationalRelationship: 'OWNER',
      boundaryCoordinates: [
        { lat: 12.431, lon: 8.512 },
        { lat: 12.435, lon: 8.512 },
        { lat: 12.435, lon: 8.518 },
        { lat: 12.431, lon: 8.518 }
      ],
      calculatedAreaHa: 5.2,
      status: 'ACTIVE',
      verificationStatus: 'UNVERIFIED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveFarm(farm);
  });

  it('should compile a complete profile view with agricultural identity and farm summary', () => {
    const profile = profileService.getUserProfile(userId);
    assert.strictEqual(profile.userId, userId);
    assert.strictEqual(profile.personalInfo.fullName, 'Kabir Sanusi');
    assert.strictEqual(profile.personalInfo.city, 'Dambatta');
    assert.strictEqual(profile.agriculturalIdentity.registeredFarmsCount, 1);
    assert.strictEqual(profile.agriculturalIdentity.totalHectares, 5.2);
    assert.strictEqual(profile.accountStatus, 'ACTIVE');
  });

  it('should update permitted personal fields and preserve protected administrative fields', () => {
    const updated = profileService.updateProfile(userId, {
      city: 'Kano Municipal',
      state: 'Kano'
    });
    assert.strictEqual(updated.personalInfo.city, 'Kano Municipal');
    assert.strictEqual(updated.agriculturalIdentity.kycTier, 'TIER_1_BASIC_PHONE');
  });

  it('should allow in-session password updates with current password verification', () => {
    assert.throws(() => {
      profileService.changePassword(userId, 'WrongCurrentPassword', 'NewSecurePassword999!');
    }, /Current password does not match/);

    const success = profileService.changePassword(userId, 'InitialPassword123!', 'NewSecurePassword999!');
    assert.strictEqual(success, true);

    // Verify login with new password
    const loginRes = authService.login('kabir.sanusi@example.com', 'NewSecurePassword999!');
    assert.ok(loginRes.session.token);
  });
});
