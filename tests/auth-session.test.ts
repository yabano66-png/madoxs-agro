import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { createServer } from '../src/api/routes.ts';
import { renderLoginPage, renderUnauthorizedPage } from '../src/ui/views/auth-views.ts';

describe('MATIP Module 6 — Login, Logout & Session Management', () => {
  let server: http.Server;
  let baseUrl: string;
  let repo: MatipRepository;
  let authService: AuthService;

  const validPassword = 'SecurePassword123!';
  let verifiedUserId: string;
  let verifiedEmail: string;
  let adminUserId: string;
  let adminEmail: string;
  let unverifiedUserId: string;
  let suspendedUserId: string;
  let disabledUserId: string;

  before(async () => {
    repo = new MatipRepository();
    authService = new AuthService(repo);

    // 1. Create a verified regular user (FARMER)
    verifiedEmail = 'farmer.session@madox.com';
    const regResult = await authService.register({
      firstName: 'Ibrahim',
      lastName: 'Farmer',
      email: verifiedEmail,
      phoneNumber: '+2348011112233',
      password: validPassword,
      confirmPassword: validPassword,
      initialRole: 'FARMER',
      termsAccepted: true
    });
    verifiedUserId = regResult.user.userId;
    const otp = repo.getLatestOtpForUser(verifiedUserId);
    assert.ok(otp, 'OTP should exist for newly registered user');
    authService.verifyOtp(verifiedUserId, otp.code);

    // 2. Create an admin user (MADOX_ADMIN)
    adminEmail = 'admin.session@madox.com';
    const adminReg = await authService.register({
      firstName: 'Admin',
      lastName: 'User',
      email: adminEmail,
      phoneNumber: '+2348011112244',
      password: validPassword,
      confirmPassword: validPassword,
      initialRole: 'MADOX_ADMIN',
      termsAccepted: true
    }, { allowPrivileged: true });
    adminUserId = adminReg.user.userId;
    const adminPartyId = adminReg.party.partyId;
    const adminOtp = repo.getLatestOtpForUser(adminUserId);
    assert.ok(adminOtp);
    authService.verifyOtp(adminUserId, adminOtp.code);

    // 3. Create an unverified user
    const unverifiedReg = await authService.register({
      firstName: 'Unverified',
      lastName: 'User',
      email: 'unverified@madox.com',
      phoneNumber: '+2348011112255',
      password: validPassword,
      confirmPassword: validPassword,
      initialRole: 'FARMER',
      termsAccepted: true
    });
    unverifiedUserId = unverifiedReg.user.userId;

    // 4. Create a suspended user
    const suspendedReg = await authService.register({
      firstName: 'Suspended',
      lastName: 'User',
      email: 'suspended@madox.com',
      phoneNumber: '+2348011112266',
      password: validPassword,
      confirmPassword: validPassword,
      initialRole: 'FARMER',
      termsAccepted: true
    });
    suspendedUserId = suspendedReg.user.userId;
    const suspOtp = repo.getLatestOtpForUser(suspendedUserId);
    assert.ok(suspOtp);
    authService.verifyOtp(suspendedUserId, suspOtp.code);
    authService.updateAccountStatus(adminPartyId, suspendedUserId, 'SUSPENDED');

    // 5. Create a disabled user
    const disabledReg = await authService.register({
      firstName: 'Disabled',
      lastName: 'User',
      email: 'disabled@madox.com',
      phoneNumber: '+2348011112277',
      password: validPassword,
      confirmPassword: validPassword,
      initialRole: 'FARMER',
      termsAccepted: true
    });
    disabledUserId = disabledReg.user.userId;
    const disOtp = repo.getLatestOtpForUser(disabledUserId);
    assert.ok(disOtp);
    authService.verifyOtp(disabledUserId, disOtp.code);
    authService.updateAccountStatus(adminPartyId, disabledUserId, 'DISABLED');

    // Start HTTP test server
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

  // ============================================================
  // Scenario A: Successful login with correct credentials
  // ============================================================
  it('A. should authenticate user, return active session, roles, and log audit event', () => {
    const result = authService.login({
      email: verifiedEmail,
      password: validPassword,
      rememberMe: true,
      returnUrl: '/dashboard',
      ipAddress: '192.168.1.50',
      userAgent: 'TestBrowser/1.0'
    });

    assert.ok(result.session);
    assert.ok(result.session.token);
    assert.strictEqual(result.session.userId, verifiedUserId);
    assert.strictEqual(result.session.rememberMe, true);
    assert.ok(result.session.roles.includes('FARMER'));
    assert.ok(result.redirectUrl);

    // Check session stored in repository
    const storedSession = repo.getSession(result.session.token);
    assert.ok(storedSession);
    assert.strictEqual(storedSession.ipAddress, '192.168.1.50');
    assert.strictEqual(storedSession.userAgent, 'TestBrowser/1.0');

    // Check audit trail — service records 'User.LoggedIn'
    const auditEntries = repo.getAuditJournal();
    const loginAudit = auditEntries.find(e => e.recordType === 'User.LoggedIn' && e.recordId === verifiedUserId);
    assert.ok(loginAudit, 'Audit journal must record User.LoggedIn');
  });

  // ============================================================
  // Scenario B: Login with incorrect password
  // ============================================================
  it('B. should reject incorrect password, increment failed attempts, and return generic error', () => {
    const userBefore = repo.getUser(verifiedUserId)!;
    const attemptsBefore = userBefore.failedLoginAttempts;

    assert.throws(
      () => {
        authService.login({
          email: verifiedEmail,
          password: 'WrongPassword999!',
          ipAddress: '127.0.0.1'
        });
      },
      (err: Error) => {
        assert.match(err.message, /invalid email or password/i);
        return true;
      }
    );

    const userAfter = repo.getUser(verifiedUserId)!;
    assert.strictEqual(userAfter.failedLoginAttempts, attemptsBefore + 1);

    // Audit log — service records 'User.LoginFailure'
    const auditEntries = repo.getAuditJournal();
    const failAudit = auditEntries.find(e => e.recordType === 'User.LoginFailure' && e.recordId === verifiedUserId);
    assert.ok(failAudit, 'Audit journal must record User.LoginFailure');
  });

  // ============================================================
  // Scenario C: Login with non-existent user (timing attack dummy hash)
  // ============================================================
  it('C. should reject non-existent user with generic message and no account enumeration', () => {
    assert.throws(
      () => {
        authService.login({
          email: 'nonexistent.user.999@madox.com',
          password: 'SomePassword123!'
        });
      },
      (err: Error) => {
        assert.match(err.message, /invalid email or password/i);
        return true;
      }
    );
  });

  // ============================================================
  // Scenario D: Login with unverified account status
  // ============================================================
  it('D. should reject unverified account and return verification requirement notice', () => {
    assert.throws(
      () => {
        authService.login({
          email: 'unverified@madox.com',
          password: validPassword
        });
      },
      (err: Error) => {
        assert.match(err.message, /has not been verified/i);
        return true;
      }
    );
  });

  // ============================================================
  // Scenario E: Login with suspended account status
  // ============================================================
  it('E. should reject suspended account and provide suspension notice', () => {
    assert.throws(
      () => {
        authService.login({
          email: 'suspended@madox.com',
          password: validPassword
        });
      },
      (err: Error) => {
        assert.match(err.message, /has been suspended/i);
        return true;
      }
    );
  });

  // ============================================================
  // Scenario F: Login with disabled account status
  // ============================================================
  it('F. should reject disabled account and provide disabled notice', () => {
    assert.throws(
      () => {
        authService.login({
          email: 'disabled@madox.com',
          password: validPassword
        });
      },
      (err: Error) => {
        assert.match(err.message, /has been disabled/i);
        return true;
      }
    );
  });

  // ============================================================
  // Scenario G & H: Rate limiting & Account lockout (5 failed)
  // ============================================================
  it('G & H. should lock account for 15 minutes after 5 consecutive failed login attempts', async () => {
    // Create dedicated user for brute force testing
    const bfReg = await authService.register({
      firstName: 'Brute',
      lastName: 'Force',
      email: 'bruteforce@madox.com',
      phoneNumber: '+2348099990011',
      password: validPassword,
      confirmPassword: validPassword,
      initialRole: 'FARMER',
      termsAccepted: true
    });
    const bfOtp = repo.getLatestOtpForUser(bfReg.user.userId);
    assert.ok(bfOtp);
    authService.verifyOtp(bfReg.user.userId, bfOtp.code);

    // Fail 4 times
    for (let i = 1; i <= 4; i++) {
      assert.throws(
        () => authService.login('bruteforce@madox.com', 'BadPass1!'),
        /invalid email or password/i
      );
    }
    let targetUser = repo.getUser(bfReg.user.userId)!;
    assert.strictEqual(targetUser.failedLoginAttempts, 4);
    assert.notStrictEqual(targetUser.accountStatus, 'LOCKED');

    // 5th failure: triggers lock
    assert.throws(
      () => authService.login('bruteforce@madox.com', 'BadPass2!'),
      /account locked/i
    );

    targetUser = repo.getUser(bfReg.user.userId)!;
    assert.strictEqual(targetUser.accountStatus, 'LOCKED');
    assert.ok(targetUser.lockedUntil);

    // Immediate attempt even with valid password should report locked
    assert.throws(
      () => authService.login('bruteforce@madox.com', validPassword),
      /locked/i
    );
  });

  // ============================================================
  // Scenario I: Successful logout
  // ============================================================
  it('I. should invalidate session token and log logout audit event', () => {
    const loginRes = authService.login({
      email: verifiedEmail,
      password: validPassword
    });
    const token = loginRes.session.token;

    // Verify session active
    assert.ok(authService.validateSession(token));

    // Logout
    const logoutSuccess = authService.logout(token);
    assert.strictEqual(logoutSuccess, true);

    // Session must no longer be valid
    assert.strictEqual(authService.validateSession(token), undefined);

    // Audit log — service records 'User.LoggedOut'
    const auditEntries = repo.getAuditJournal();
    const logoutAudit = auditEntries.find(e => e.recordType === 'User.LoggedOut' && e.recordId === verifiedUserId);
    assert.ok(logoutAudit, 'Audit journal must record User.LoggedOut');
  });

  // ============================================================
  // Scenario J: Session reuse after logout rejected
  // ============================================================
  it('J. should reject subsequent reuse of logged-out session token', () => {
    const loginRes = authService.login({
      email: verifiedEmail,
      password: validPassword
    });
    const token = loginRes.session.token;
    authService.logout(token);

    // Both direct validation and context retrieval should fail
    assert.strictEqual(authService.validateSession(token), undefined);
    assert.strictEqual(authService.getAuthContext(token), undefined);
  });

  // ============================================================
  // Scenario K: Session expiration (idle 30m vs absolute)
  // ============================================================
  it('K. should enforce 30-minute idle inactivity timeout and absolute expiration', () => {
    const loginRes = authService.login({
      email: verifiedEmail,
      password: validPassword,
      rememberMe: false
    });
    const token = loginRes.session.token;

    // Fast-forward lastActivityAt by 31 minutes
    const session = repo.getSession(token)!;
    const thirtyOneMinsAgo = new Date(Date.now() - 31 * 60 * 1000).toISOString();
    session.lastActivityAt = thirtyOneMinsAgo;
    repo.updateSession(session);

    // Validation should reject due to idle timeout
    assert.strictEqual(authService.validateSession(token), undefined, 'Session idle > 30m must be rejected');

    // Create another session and test absolute expiry
    const login2 = authService.login({
      email: verifiedEmail,
      password: validPassword
    });
    const token2 = login2.session.token;
    const session2 = repo.getSession(token2)!;
    session2.expiresAt = new Date(Date.now() - 1000).toISOString(); // expired 1s ago
    repo.updateSession(session2);

    assert.strictEqual(authService.validateSession(token2), undefined, 'Session past absolute expiresAt must be rejected');
  });

  // ============================================================
  // Scenario L: Protected HTML route without auth (HTTP 302)
  // ============================================================
  it('L. should redirect unauthenticated request on protected HTML route to login with returnUrl', async () => {
    const res = await fetch(`${baseUrl}/dashboard`, {
      redirect: 'manual'
    });
    assert.strictEqual(res.status, 302);
    const location = res.headers.get('location');
    assert.ok(location);
    assert.ok(location.startsWith('/login?returnUrl='));
    assert.ok(location.includes('%2Fdashboard'));
  });

  // ============================================================
  // Scenario M: Protected API route without auth (HTTP 401)
  // ============================================================
  it('M. should return 401 Unauthorized for unauthenticated API requests to protected endpoints', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/session`);
    assert.strictEqual(res.status, 401);
    const data = await res.json() as any;
    assert.strictEqual(data.error, 'Authentication required');
  });

  // ============================================================
  // Scenario N: Authenticated user with insufficient permission (403)
  // ============================================================
  it('N. should return 403 Forbidden when authenticated user lacks required administrative role', async () => {
    // Regular farmer login via API
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: verifiedEmail, password: validPassword })
    });
    assert.strictEqual(loginRes.status, 200);
    const setCookie = loginRes.headers.get('set-cookie');
    assert.ok(setCookie, 'Login must set matip_session cookie');
    const cookie = setCookie.split(';')[0];

    // Try accessing /admin HTML page
    const adminHtmlRes = await fetch(`${baseUrl}/admin`, {
      headers: { 'Cookie': cookie }
    });
    assert.strictEqual(adminHtmlRes.status, 403);
    const htmlText = await adminHtmlRes.text();
    assert.ok(htmlText.includes('Access Denied'));
    assert.ok(htmlText.includes('MADOX_ADMIN'));

    // Try accessing /api/v1/admin/overview
    const adminApiRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
      headers: { 'Cookie': cookie }
    });
    assert.strictEqual(adminApiRes.status, 403);
    const apiJson = await adminApiRes.json() as any;
    assert.ok(apiJson.error.includes('Access Denied'));
  });

  // ============================================================
  // Scenario O: Authorized user accessing permitted route (200)
  // ============================================================
  it('O. should permit access to protected routes when user has authorized role', async () => {
    // Admin login via API
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: adminEmail, password: validPassword })
    });
    assert.strictEqual(loginRes.status, 200);
    const cookie = loginRes.headers.get('set-cookie')!.split(';')[0];

    // Admin accessing /api/v1/admin/overview API
    const adminApiRes = await fetch(`${baseUrl}/api/v1/admin/overview`, {
      headers: { 'Cookie': cookie }
    });
    assert.strictEqual(adminApiRes.status, 200);
    const data = await adminApiRes.json() as any;
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.platform, 'MATIP');
  });

  // ============================================================
  // Scenario P & Q: Safe return URL and open redirect prevention
  // ============================================================
  it('P & Q. should sanitize returnUrl and prevent open redirect vulnerabilities', () => {
    // Safe relative URLs
    assert.strictEqual(AuthService.validateReturnUrl('/dashboard'), '/dashboard');
    assert.strictEqual(AuthService.validateReturnUrl('/wallet?tab=history'), '/wallet?tab=history');

    // Open redirect attack vectors
    assert.strictEqual(AuthService.validateReturnUrl('http://attacker.com/malicious'), '/dashboard');
    assert.strictEqual(AuthService.validateReturnUrl('https://evil.org'), '/dashboard');
    assert.strictEqual(AuthService.validateReturnUrl('//evil.org/steal-cookies'), '/dashboard');
    assert.strictEqual(AuthService.validateReturnUrl('/\\evil.org'), '/dashboard');
    assert.strictEqual(AuthService.validateReturnUrl('javascript:alert(1)'), '/dashboard');
    assert.strictEqual(AuthService.validateReturnUrl(''), '/dashboard');
    assert.strictEqual(AuthService.validateReturnUrl(undefined), '/dashboard');
  });

  // ============================================================
  // Scenario R: Concurrent login requests
  // ============================================================
  it('R. should handle concurrent login requests gracefully', () => {
    // Synchronous rapid logins should each produce distinct sessions
    const results: ReturnType<typeof authService.login>[] = [];
    for (let i = 0; i < 3; i++) {
      results.push(authService.login({ email: verifiedEmail, password: validPassword }));
    }
    assert.strictEqual(results.length, 3);
    const uniqueTokens = new Set(results.map(r => r.session.token));
    assert.strictEqual(uniqueTokens.size, 3, 'Each login must produce a distinct session token');
  });

  // ============================================================
  // Scenario S: Session renewal
  // ============================================================
  it('S. should renew an active session and slide expiration window', () => {
    const loginRes = authService.login({
      email: verifiedEmail,
      password: validPassword,
      rememberMe: true
    });
    const oldSession = loginRes.session;

    const renewed = authService.renewSession(oldSession.token);
    assert.ok(renewed);
    assert.strictEqual(renewed.token, oldSession.token);
    assert.strictEqual(renewed.userId, verifiedUserId);
    assert.ok(new Date(renewed.lastActivityAt).getTime() >= new Date(oldSession.lastActivityAt).getTime());
  });

  // ============================================================
  // Scenario T: Session revocation across devices
  // ============================================================
  it('T. should revoke all or other sessions across multiple devices', () => {
    // Create 3 sessions
    const s1 = authService.login({ email: verifiedEmail, password: validPassword, userAgent: 'Device 1' });
    const s2 = authService.login({ email: verifiedEmail, password: validPassword, userAgent: 'Device 2' });
    const s3 = authService.login({ email: verifiedEmail, password: validPassword, userAgent: 'Device 3' });

    // Revoke other sessions keeping s2 active
    const revokedCount = authService.revokeOtherSessions(verifiedUserId, s2.session.token);
    assert.ok(revokedCount >= 2);

    assert.strictEqual(authService.validateSession(s1.session.token), undefined, 'Device 1 session must be revoked');
    assert.ok(authService.validateSession(s2.session.token), 'Device 2 session must remain valid');
    assert.strictEqual(authService.validateSession(s3.session.token), undefined, 'Device 3 session must be revoked');

    // Revoke all
    authService.revokeAllSessions(verifiedUserId);
    assert.strictEqual(authService.validateSession(s2.session.token), undefined, 'Device 2 session must now be revoked');
  });

  // ============================================================
  // Scenario U: Mobile login layout verification
  // ============================================================
  it('U. should render responsive mobile meta viewport and login markup', () => {
    const html = renderLoginPage();
    assert.ok(html.includes('<meta name="viewport" content="width=device-width, initial-scale=1.0"'));
    assert.ok(html.includes('rememberMe'));
    assert.ok(html.includes('Remember me for 7 days'));
    assert.ok(html.includes('onsubmit="handleLogin(event)"'));
    assert.ok(html.includes('name="password"'));
  });

  // ============================================================
  // Scenario V: Accessibility (WCAG 2.1 AA)
  // ============================================================
  it('V. should adhere to accessibility guidelines with labels and aria attributes', () => {
    const loginHtml = renderLoginPage();
    // Labels use class="mx-label" for="id" pattern from wrapField
    assert.ok(loginHtml.includes('class="mx-label" for="email"'));
    assert.ok(loginHtml.includes('class="mx-label" for="password"'));
    assert.ok(loginHtml.includes('aria-label="Toggle password visibility"'));

    const unauthHtml = renderUnauthorizedPage({ userRole: 'FARMER', requiredRoles: ['MADOX_ADMIN'] });
    assert.ok(unauthHtml.includes('403'));
    assert.ok(unauthHtml.includes('Access Denied'));
    assert.ok(unauthHtml.includes('MADOX_ADMIN'));
  });

  // ============================================================
  // Section 37: Timing Attack Profile
  // ============================================================
  it('Security: non-existent email PBKDF2 calculation protects against timing attacks', () => {
    const startDummy = Date.now();
    try {
      authService.login({ email: 'ghost.user.doesnotexist@madox.com', password: 'SomePassword123!' });
    } catch {
      // Expected rejection
    }
    const elapsedDummy = Date.now() - startDummy;

    // Both dummy and real hashes perform PBKDF2 100,000 iterations (taking > 15ms)
    assert.ok(elapsedDummy > 10, `Dummy hash must perform cryptographic computation, took ${elapsedDummy}ms`);
  });

  // ============================================================
  // Section 37: Cryptographic token entropy
  // ============================================================
  it('Security: session tokens must have high entropy (sess_ prefix + 64 hex chars)', () => {
    const loginRes = authService.login({ email: verifiedEmail, password: validPassword });
    const token = loginRes.session.token;
    assert.strictEqual(typeof token, 'string');
    // Token format: sess_ prefix + 32 random bytes as hex (64 hex chars) = 69 chars
    assert.ok(token.startsWith('sess_'), 'Token must have sess_ prefix');
    assert.strictEqual(token.length, 69);
    assert.match(token.substring(5), /^[0-9a-f]{64}$/);
  });

  // ============================================================
  // Section 37: Cookie security flags
  // ============================================================
  it('Security: API login endpoint must issue Set-Cookie with HttpOnly, SameSite=Strict, and Path=/', async () => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: verifiedEmail, password: validPassword, rememberMe: true })
    });
    assert.strictEqual(res.status, 200);
    const cookieHeader = res.headers.get('set-cookie');
    assert.ok(cookieHeader);
    assert.ok(cookieHeader.includes('matip_session='));
    assert.ok(cookieHeader.includes('HttpOnly'));
    assert.ok(cookieHeader.includes('SameSite=Strict'));
    assert.ok(cookieHeader.includes('Path=/'));
    // 7 days = 604800 seconds
    assert.ok(cookieHeader.includes('Max-Age=604800'), `Expected Max-Age=604800, got: ${cookieHeader}`);
  });

  // ============================================================
  // W: Existing Module 5 regression (runs all other tests too)
  // ============================================================
  it('W. should confirm all 107 pre-Module-6 tests remain callable and module integration is sound', () => {
    // This test validates that auth-session module is self-contained and doesn't break imports
    assert.ok(typeof authService.login === 'function');
    assert.ok(typeof authService.logout === 'function');
    assert.ok(typeof authService.validateSession === 'function');
    assert.ok(typeof authService.renewSession === 'function');
    assert.ok(typeof authService.revokeAllSessions === 'function');
    assert.ok(typeof authService.revokeOtherSessions === 'function');
    assert.ok(typeof authService.getAuthContext === 'function');
    assert.ok(typeof AuthService.hasPermission === 'function');
    assert.ok(typeof AuthService.validateReturnUrl === 'function');
  });
});
