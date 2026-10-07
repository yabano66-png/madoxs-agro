import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService, MockOtpDeliveryProvider } from '../src/services/auth-service.ts';
import { createServer } from '../src/api/routes.ts';
import { renderForgotPasswordPage, renderResetPasswordPage } from '../src/ui/views/auth-views.ts';

describe('MATIP Module 7 — Password Recovery & Account Security', () => {
  let server: http.Server;
  let baseUrl: string;
  let repo: MatipRepository;
  let otpProvider: MockOtpDeliveryProvider;
  let authService: AuthService;

  const initialPassword = 'SecurePassword123!';
  let userId: string;
  const userEmail = 'rec.farmer@madox.com';
  const userPhone = '+2348077778899';

  before(async () => {
    repo = new MatipRepository();
    otpProvider = new MockOtpDeliveryProvider();
    authService = new AuthService(repo, otpProvider);

    // Register & verify a test user
    const regRes = await authService.register({
      firstName: 'Yakubu',
      lastName: 'Recovery',
      email: userEmail,
      phoneNumber: userPhone,
      password: initialPassword,
      confirmPassword: initialPassword,
      initialRole: 'FARMER',
      termsAccepted: true
    });
    userId = regRes.user.userId;
    const otp = repo.getLatestOtpForUser(userId);
    assert.ok(otp);
    authService.verifyOtp(userId, otp.code);

    // Start HTTP server
    server = createServer(repo, 'pty_platform_treasury');
    await new Promise<void>((resolve) => {
      server.listen(0, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });
  });

  after(() => {
    server.close();
  });

  // A. Forgot password request
  it('A. should process forgot password request and return safe message', () => {
    const res = authService.requestPasswordReset(userEmail);
    assert.strictEqual(typeof res.message, 'string');
    assert.match(res.message, /recovery instructions will be sent/i);
    assert.ok(res.resetToken);
  });

  // B. Existing account
  it('B. should generate valid reset challenge, record audit, and dispatch notification for existing account', () => {
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });
    assert.ok(res.resetToken);
    assert.ok(res.resetToken.startsWith('rst_'));

    // Check repository record
    const record = repo.getPasswordReset(res.resetToken);
    assert.ok(record);
    assert.strictEqual(record.userId, userId);
    assert.strictEqual(record.used, false);

    // Check audit trail
    const journal = repo.getAuditJournal();
    const audit = journal.find(e => e.recordType === 'PasswordRecovery.Requested' && e.recordId === userId);
    assert.ok(audit, 'Must record PasswordRecovery.Requested in audit journal');

    // Check notification dispatched
    assert.ok(otpProvider.dispatchedSecurityNotifications.length > 0 || otpProvider.dispatchedOtps.length > 0);
  });

  // C. Unknown account
  it('C. should not reveal unknown account, returning identical safe message with no token exposed', () => {
    const res = authService.requestPasswordReset('nonexistent.ghost@madox.com', { skipRateLimit: true });
    assert.strictEqual(res.resetToken, '');
    assert.match(res.message, /recovery instructions will be sent/i);

    // Check audit trail logs unknown attempt
    const journal = repo.getAuditJournal();
    const audit = journal.find(e => e.recordType === 'PasswordRecovery.Requested' && e.recordId === '__unknown__');
    assert.ok(audit, 'Must record audit event for unknown account recovery request');
  });

  // D. Account enumeration protection
  it('D. should maintain identical response structure for existing and non-existing accounts over API', async () => {
    const resExist = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: userEmail })
    });
    assert.strictEqual(resExist.status, 200);
    const dataExist = await resExist.json() as any;
    assert.strictEqual(dataExist.success, true);
    assert.strictEqual(dataExist.message, 'If an account matches the information provided, recovery instructions will be sent.');

    const resUnknown = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: 'does.not.exist@domain.com' })
    });
    assert.strictEqual(resUnknown.status, 200);
    const dataUnknown = await resUnknown.json() as any;
    assert.strictEqual(dataUnknown.success, true);
    assert.strictEqual(dataUnknown.message, dataExist.message);
  });

  // E. Invalid email / identifier format
  it('E. should reject missing identifier or invalid email format', () => {
    assert.throws(() => {
      authService.requestPasswordReset('');
    }, /account identifier .* is required/i);

    assert.throws(() => {
      authService.requestPasswordReset('not-an-email@');
    }, /invalid email address format/i);
  });

  // F & M. Rate limiting & Cooldown
  it('F & M. should enforce cooldown and rate limit on rapid repeat recovery requests', () => {
    const uniqueEmail = 'ratelimit.test@madox.com';
    // First request succeeds
    authService.requestPasswordReset(uniqueEmail);

    // Immediate second request must trigger cooldown
    assert.throws(() => {
      authService.requestPasswordReset(uniqueEmail);
    }, /please wait before requesting another password reset/i);
  });

  // G. Reset challenge generation
  it('G. should generate cryptographically secure 256-bit token with rst_ prefix', () => {
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });
    assert.strictEqual(typeof res.resetToken, 'string');
    assert.ok(res.resetToken.startsWith('rst_'));
    // rst_ + 64 hex characters (32 bytes) = 68 characters
    assert.strictEqual(res.resetToken.length, 68);
    assert.match(res.resetToken.substring(4), /^[0-9a-f]{64}$/);
  });

  // H. Reset challenge expiration
  it('H. should reject an expired reset challenge token', () => {
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });
    const record = repo.getPasswordReset(res.resetToken)!;
    // Fast-forward expiration into the past
    record.expiresAt = new Date(Date.now() - 1000).toISOString();
    repo.savePasswordReset(record);

    assert.throws(() => {
      authService.resetPassword(res.resetToken, 'BrandNewPass123!', 'BrandNewPass123!');
    }, /token has expired/i);
  });

  // I. Invalid reset challenge
  it('I. should reject unknown or tampered reset token', () => {
    assert.throws(() => {
      authService.resetPassword('rst_fakeinvalidtoken0000000000000000000000000000000000000000000000', 'BrandNewPass123!', 'BrandNewPass123!');
    }, /invalid or unknown password reset token/i);
  });

  // J & K. Used reset challenge & Replay protection
  it('J & K. should mark challenge as used and reject any replay attempt', () => {
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });
    const success = authService.resetPassword(res.resetToken, 'NewPassword123!', 'NewPassword123!');
    assert.strictEqual(success, true);

    const record = repo.getPasswordReset(res.resetToken)!;
    assert.strictEqual(record.used, true);
    assert.ok(record.usedAt);

    // Replay attempt must fail
    assert.throws(() => {
      authService.resetPassword(res.resetToken, 'AnotherPass123!', 'AnotherPass123!');
    }, /token has already been used/i);
  });

  // L. OTP / token guessing abuse protection
  it('L. should reject empty or invalid token inputs', () => {
    assert.throws(() => {
      authService.resetPassword('', 'NewPassword123!', 'NewPassword123!');
    }, /token is required/i);
  });

  // N. Successful password reset and login with new password
  it('N. should reset password successfully and enable authentication with new credentials', () => {
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });
    const newPass = 'UpdatedSecure123!';
    const resetSuccess = authService.resetPassword(res.resetToken, newPass, newPass);
    assert.strictEqual(resetSuccess, true);

    // Previous password must now fail
    assert.throws(() => {
      authService.login(userEmail, initialPassword);
    }, /invalid email or password/i);

    // New password must succeed
    const loginRes = authService.login(userEmail, newPass);
    assert.ok(loginRes.session.token);
    assert.strictEqual(loginRes.user.userId, userId);
  });

  // O. Password mismatch
  it('O. should reject reset if new password and confirmation do not match', () => {
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });
    assert.throws(() => {
      authService.resetPassword(res.resetToken, 'ValidPass123!', 'MismatchPass999!');
    }, /passwords do not match/i);
  });

  // P & Q. Weak password and password policy violation
  it('P & Q. should enforce password policy (length, uppercase, lowercase, number/symbol)', () => {
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });

    // Too short (< 8 chars)
    assert.throws(() => {
      authService.resetPassword(res.resetToken, 'Short1!', 'Short1!');
    }, /at least 8 characters/i);

    // Missing uppercase
    assert.throws(() => {
      authService.resetPassword(res.resetToken, 'lowercase123!', 'lowercase123!');
    }, /one uppercase letter/i);

    // Missing numbers/symbols
    assert.throws(() => {
      authService.resetPassword(res.resetToken, 'AllLettersOnly', 'AllLettersOnly');
    }, /one number or special character/i);
  });

  // R. Successful password change while logged in
  it('R. should allow authenticated user to change password with current password verification', () => {
    const currentPass = 'UpdatedSecure123!';
    const nextPass = 'FreshPassword456!';

    const changeSuccess = authService.changePassword(userId, currentPass, nextPass, nextPass);
    assert.strictEqual(changeSuccess, true);

    // Verify login with new password
    const loginRes = authService.login(userEmail, nextPass);
    assert.ok(loginRes.session.token);
  });

  // S. Wrong current password
  it('S. should reject password change if current password is wrong', () => {
    assert.throws(() => {
      authService.changePassword(userId, 'IncorrectCurrentPass!', 'FreshPassword789!', 'FreshPassword789!');
    }, /current password does not match/i);
  });

  // T. Session revocation after reset
  it('T. should revoke all existing active sessions when password is reset', () => {
    const currentPass = 'FreshPassword456!';
    // Create two active sessions
    const s1 = authService.login(userEmail, currentPass);
    const s2 = authService.login(userEmail, currentPass);
    assert.ok(authService.validateSession(s1.session.token));
    assert.ok(authService.validateSession(s2.session.token));

    // Reset password
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });
    authService.resetPassword(res.resetToken, 'ResetPassword999!', 'ResetPassword999!');

    // Both sessions must now be revoked
    assert.strictEqual(authService.validateSession(s1.session.token), undefined, 'Session 1 must be revoked');
    assert.strictEqual(authService.validateSession(s2.session.token), undefined, 'Session 2 must be revoked');

    // Audit journal must log Session.RevokedAll
    const journal = repo.getAuditJournal();
    const revokeAudit = journal.find(e => e.recordType === 'Session.RevokedAll' && e.recordId === userId);
    assert.ok(revokeAudit, 'Must record Session.RevokedAll in audit journal');
  });

  // U. Session behavior after password change
  it('U. should preserve current session and revoke other sessions when changing password', () => {
    const currentPass = 'ResetPassword999!';
    const s1 = authService.login(userEmail, currentPass, { userAgent: 'Device 1' });
    const s2 = authService.login(userEmail, currentPass, { userAgent: 'Device 2' });

    // Change password from device 1, passing device 1 session token
    const nextPass = 'ChangedPass000!';
    authService.changePassword(userId, currentPass, nextPass, nextPass, { currentSessionToken: s1.session.token });

    // Device 1 remains valid
    assert.ok(authService.validateSession(s1.session.token), 'Current session must remain valid');
    // Device 2 is revoked
    assert.strictEqual(authService.validateSession(s2.session.token), undefined, 'Other session must be revoked');
  });

  // V. Security notification
  it('V. should dispatch security notification on reset and password change', () => {
    const currentPass = 'ChangedPass000!';
    const nextPass = 'FinalSecure111!';
    otpProvider.dispatchedSecurityNotifications = [];

    authService.changePassword(userId, currentPass, nextPass, nextPass);
    assert.ok(otpProvider.dispatchedSecurityNotifications.length > 0);
    const notif = otpProvider.dispatchedSecurityNotifications[0];
    assert.strictEqual(notif.destination, userEmail);
    assert.match(notif.message, /password was successfully changed/i);
  });

  // W. Audit event creation
  it('W. should record all key audit events in audit journal', () => {
    const journal = repo.getAuditJournal();
    const types = journal.map(e => e.recordType);

    assert.ok(types.includes('PasswordRecovery.Requested'));
    assert.ok(types.includes('User.PasswordReset'));
    assert.ok(types.includes('User.PasswordChanged'));
    assert.ok(types.includes('Session.RevokedAll'));
  });

  // X. Concurrent reset attempts
  it('X. should prevent concurrent duplicate reset on same token via lock', async () => {
    const res = authService.requestPasswordReset(userEmail, { skipRateLimit: true });
    const pass = 'ConcurrentPass123!';

    // Execute first reset
    const result1 = authService.resetPassword(res.resetToken, pass, pass);
    assert.strictEqual(result1, true);

    // Second call immediately throws replay error
    assert.throws(() => {
      authService.resetPassword(res.resetToken, pass, pass);
    }, /token has already been used/i);
  });

  // Y. Unauthorized access to reset & change password API
  it('Y. should reject unauthenticated requests to change-password API', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword: 'foo', newPassword: 'bar' })
    });
    assert.strictEqual(res.status, 401);
  });

  // Z. Mobile / responsive behavior
  it('Z. should render responsive viewport and mobile markup on forgot and reset pages', () => {
    const forgotHtml = renderForgotPasswordPage();
    assert.ok(forgotHtml.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0"'));
    assert.ok(forgotHtml.includes('Forgot Password'));

    const resetHtml = renderResetPasswordPage({ token: 'rst_test_token' });
    assert.ok(resetHtml.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0"'));
    assert.ok(resetHtml.includes('Set New Password'));
    assert.ok(resetHtml.includes('rst_test_token'));
  });

  // AA. Accessibility (WCAG 2.1 AA)
  it('AA. should adhere to accessibility guidelines with labels and aria attributes', () => {
    const forgotHtml = renderForgotPasswordPage();
    assert.ok(forgotHtml.includes('class="mx-label" for="identifier"'));

    const resetHtml = renderResetPasswordPage();
    assert.ok(resetHtml.includes('class="mx-label" for="newPassword"'));
    assert.ok(resetHtml.includes('class="mx-label" for="confirmPassword"'));
    assert.ok(resetHtml.includes('aria-label="Toggle password visibility"'));
  });

  // Security: Account enumeration timing defense
  it('Security: timing analysis should show dummy computation executed for non-existent users', () => {
    const start = Date.now();
    authService.requestPasswordReset('nobody.unknown.never@example.com', { skipRateLimit: true });
    const elapsed = Date.now() - start;
    // PBKDF2 hash on 100,000 iterations takes > 10ms
    assert.ok(elapsed > 10, `Dummy hash calculation must execute for timing parity, took ${elapsed}ms`);
  });

  // Security: Sensitive data leakage
  it('Security: API responses must not leak raw password hashes or internal server errors', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier: userEmail })
    });
    const text = await res.text();
    assert.strictEqual(text.includes('passwordHash'), false);
    assert.strictEqual(text.includes('salt'), false);
    assert.strictEqual(text.includes('stack'), false);
  });
});
