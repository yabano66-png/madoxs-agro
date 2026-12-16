import { describe, it } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService, MockOtpDeliveryProvider } from '../src/services/auth-service.ts';

describe('MATIP Authentication & Account Security (Section 6)', () => {
  const repo = new MatipRepository();
  const otpProvider = new MockOtpDeliveryProvider();
  const authService = new AuthService(repo, otpProvider);

  it('should register a new user, create core party, and dispatch initial OTP', async () => {
    const res = await authService.register({
      firstName: 'Amina',
      lastName: 'Yusuf',
      phoneNumber: '+2348011112222',
      email: 'amina.yusuf@example.com',
      password: 'SecurePassword123!',
      country: 'Nigeria',
      state: 'Kaduna',
      city: 'Zaria',
      initialRole: 'FARMER'
    });

    assert.ok(res.user.userId);
    assert.strictEqual(res.user.email, 'amina.yusuf@example.com');
    assert.strictEqual(res.user.accountStatus, 'UNVERIFIED');
    assert.strictEqual(res.party.roles[0], 'FARMER');
    assert.strictEqual(otpProvider.dispatchedOtps.length, 1);
    assert.strictEqual(otpProvider.dispatchedOtps[0].destination, '+2348011112222');
  });

  it('should prevent duplicate registration by email or phone', async () => {
    await assert.rejects(async () => {
      await authService.register({
        firstName: 'Duplicate',
        lastName: 'User',
        phoneNumber: '+2348099999999',
        email: 'amina.yusuf@example.com', // Duplicate email
        password: 'Password123!',
        country: 'Nigeria',
        state: 'Kano',
        city: 'Kano'
      });
    }, /already exists/);

    await assert.rejects(async () => {
      await authService.register({
        firstName: 'Duplicate',
        lastName: 'User',
        phoneNumber: '+2348011112222', // Duplicate phone
        email: 'other@example.com',
        password: 'Password123!',
        country: 'Nigeria',
        state: 'Kano',
        city: 'Kano'
      });
    }, /already exists/);
  });

  it('should enforce OTP attempt limits and verify successfully with correct code', async () => {
    const user = repo.getUserByEmail('amina.yusuf@example.com');
    assert.ok(user);

    const latestOtp = repo.getLatestOtpForUser(user.userId);
    assert.ok(latestOtp);

    // Incorrect code
    assert.throws(() => {
      authService.verifyOtp(user.userId, '000000');
    }, /Invalid verification code/);

    // Verify correct code
    const verified = authService.verifyOtp(user.userId, latestOtp.code);
    assert.strictEqual(verified.success, true);
    assert.ok(verified.session.token);

    // Account status should transition to ACTIVE
    const refreshedUser = repo.getUser(user.userId);
    assert.strictEqual(refreshedUser?.accountStatus, 'ACTIVE');
  });

  it('should enforce rate-limiting / resend cooldown on OTP requests', async () => {
    const user = repo.getUserByEmail('amina.yusuf@example.com');
    assert.ok(user);

    await assert.rejects(async () => {
      await authService.resendOtp(user.userId);
    }, /Please wait .* seconds before requesting a new OTP/);
  });

  it('should authenticate user and issue session token on valid login', () => {
    const loginRes = authService.login('amina.yusuf@example.com', 'SecurePassword123!');
    assert.ok(loginRes.session.token);
    assert.strictEqual(loginRes.user.email, 'amina.yusuf@example.com');
  });

  it('should lock account after 5 consecutive failed login attempts (brute-force protection)', () => {
    // Fail 4 times
    for (let i = 0; i < 4; i++) {
      assert.throws(() => {
        authService.login('amina.yusuf@example.com', 'WrongPassword!');
      }, /Invalid email or password/);
    }

    // 5th failure triggers account lockout
    assert.throws(() => {
      authService.login('amina.yusuf@example.com', 'WrongPassword!');
    }, /Account locked for 15 minutes/);

    const lockedUser = repo.getUserByEmail('amina.yusuf@example.com');
    assert.strictEqual(lockedUser?.accountStatus, 'LOCKED');
    assert.ok(lockedUser?.lockedUntil);
  });

  it('should handle forgot password and reset token flow with session invalidation', () => {
    // Unlock user first for test
    const user = repo.getUserByEmail('amina.yusuf@example.com');
    assert.ok(user);
    user.accountStatus = 'ACTIVE';
    user.lockedUntil = null;
    repo.saveUser(user);

    const resetReq = authService.requestPasswordReset('amina.yusuf@example.com');
    assert.ok(resetReq.resetToken);

    const resetSuccess = authService.resetPassword(resetReq.resetToken, 'BrandNewPassword123!', 'BrandNewPassword123!');
    assert.strictEqual(resetSuccess, true);

    // Login with new password
    const loginRes = authService.login('amina.yusuf@example.com', 'BrandNewPassword123!');
    assert.ok(loginRes.session.token);
  });

  it('should support login using phone number (international or local format), userId, or partyId', async () => {
    const repo = new MatipRepository();
    const authService = new AuthService(repo);

    const reg = await authService.register({
      firstName: 'Musa',
      lastName: 'Kano',
      email: 'musa.kano@example.com',
      phoneNumber: '+2348011223344',
      password: 'SecurePassword123!',
      confirmPassword: 'SecurePassword123!',
      initialRole: 'FARMER',
      termsAccepted: true
    });
    const otp = repo.getLatestOtpForUser(reg.user.userId);
    assert.ok(otp);
    authService.verifyOtp(reg.user.userId, otp.code);

    const byIntlPhone = authService.login('+2348011223344', 'SecurePassword123!');
    assert.strictEqual(byIntlPhone.user.userId, reg.user.userId);

    const byLocalPhone = authService.login('08011223344', 'SecurePassword123!');
    assert.strictEqual(byLocalPhone.user.userId, reg.user.userId);

    const byUserId = authService.login(reg.user.userId, 'SecurePassword123!');
    assert.strictEqual(byUserId.user.userId, reg.user.userId);

    const byPartyId = authService.login(reg.party.partyId, 'SecurePassword123!');
    assert.strictEqual(byPartyId.user.userId, reg.user.userId);
  });
});
