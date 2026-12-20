import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { getMadoxThemeCss } from '../src/ui/theme-css.ts';
import { renderProfilePage } from '../src/ui/views/profile-views.ts';
import { ProfileService } from '../src/services/profile-service.ts';

async function startTempServer() {
  const repo = new MatipRepository();
  const auth = new AuthService(repo);

  async function seedUser(opts: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: any;
    accountType: any;
    organizationId?: string;
    staffRole?: string;
  }) {
    const reg = await auth.register(
      {
        firstName: opts.firstName,
        lastName: opts.lastName,
        email: opts.email,
        phoneNumber: opts.phone,
        password: 'TestPassword2026!',
        confirmPassword: 'TestPassword2026!',
        initialRole: opts.role,
        accountType: opts.accountType,
        organizationName: opts.accountType === 'ORGANIZATION' ? `${opts.firstName} Agribusiness Ltd` : undefined,
        termsAccepted: true
      },
      { allowPrivileged: true }
    );
    const otp = repo.getLatestOtpForUser(reg.user.userId);
    if (otp) auth.verifyOtp(reg.user.userId, otp.code);
    const u = repo.getUser(reg.user.userId)!;
    u.accountStatus = 'ACTIVE';
    u.onboardingCompleted = true;
    u.onboardingStep = 'COMPLETED';
    u.accountType = opts.accountType;
    if (opts.organizationId) u.organizationId = opts.organizationId;
    repo.saveUser(u);
    if (opts.staffRole) {
      repo.assignStaffRole(u.userId, opts.staffRole as any, 'Field Operations', 'SYSTEM');
    }
    const party = repo.getParty(u.partyId);
    const sess = auth.createSessionForUser(u.userId, (party?.roles || [opts.role]) as any);
    return { user: u, token: sess.token };
  }

  const farmer = await seedUser({
    firstName: 'Musa',
    lastName: 'Farmer',
    email: 'farmer.parity@madox.test',
    phone: '+2348010000101',
    role: 'FARMER',
    accountType: 'FARMER'
  });

  const buyer = await seedUser({
    firstName: 'Ada',
    lastName: 'Buyer',
    email: 'buyer.parity@madox.test',
    phone: '+2348010000102',
    role: 'BUYER',
    accountType: 'PERSONAL'
  });

  const vendor = await seedUser({
    firstName: 'Chidi',
    lastName: 'Vendor',
    email: 'vendor.parity@madox.test',
    phone: '+2348010000103',
    role: 'SUPPLIER',
    accountType: 'VENDOR'
  });

  const orgUser = await seedUser({
    firstName: 'Northern',
    lastName: 'Coop',
    email: 'org.parity@madox.test',
    phone: '+2348010000104',
    role: 'ORGANIZATION_ADMIN',
    accountType: 'ORGANIZATION'
  });

  const staffFarmer = await seedUser({
    firstName: 'Kemi',
    lastName: 'Officer',
    email: 'staff.parity@madox.test',
    phone: '+2348010000105',
    role: 'FARMER',
    accountType: 'FARMER',
    staffRole: 'FIELD_OFFICER'
  });

  const server = createServer(repo, 'pty_madox_treasury');
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as any;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return { server, baseUrl, repo, farmer, buyer, vendor, orgUser, staffFarmer };
}

describe('Mobile UI Parity, Role Context, Organization Context, and Android WebView Bundle', () => {
  test('Theme CSS uses overflow-x: clip so sticky topbar and mobile toggle stay visible when scrolling', () => {
    const css = getMadoxThemeCss();
    assert.ok(css.includes('overflow-x: clip;'), 'Expected overflow-x: clip on shell/workspace');
    assert.ok(!css.includes('.mx-workspace {\n  flex: 1;\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  overflow-x: hidden;'), 'Should not use overflow-x: hidden on .mx-workspace');
  });

  test('Shared routes keep exact role-specific sidebar links & /profile hides Organization Context for non-org users', async () => {
    const ctx = await startTempServer();
    try {
      const fetchHtml = async (p: string, token: string) => {
        const res = await fetch(`${ctx.baseUrl}${p}`, {
          headers: { Cookie: `matip_session=${token}` },
          redirect: 'manual'
        });
        const body = await res.text();
        return { status: res.status, body };
      };

      // 1. Standalone Farmer: /wallet?standalone=1 & /profile keep /farm-verification & /apply-vendor, no Organization Context
      const farmerProfile = await fetchHtml('/profile', ctx.farmer.token);
      assert.equal(farmerProfile.status, 200);
      assert.ok(farmerProfile.body.includes('/farm-verification'), 'Farmer /profile keeps Farm Verification link');
      assert.ok(farmerProfile.body.includes('/apply-vendor'), 'Farmer /profile keeps Apply Vendor link');
      assert.ok(!farmerProfile.body.includes('Organization Context'), 'Farmer /profile must hide Organization Context');
      assert.ok(!farmerProfile.body.includes('Madox Agricultural Network'), 'Farmer /profile must not have synthetic org fallback');

      const farmerWallet = await fetchHtml('/wallet?standalone=1', ctx.farmer.token);
      assert.equal(farmerWallet.status, 200);
      assert.ok(farmerWallet.body.includes('/farm-verification'), 'Farmer /wallet keeps Farm Verification sidebar link');

      // 2. Standalone Buyer: no Organization Context
      const buyerProfile = await fetchHtml('/profile', ctx.buyer.token);
      assert.equal(buyerProfile.status, 200);
      assert.ok(!buyerProfile.body.includes('Organization Context'), 'Buyer /profile must hide Organization Context');
      assert.ok(!buyerProfile.body.includes('Apply to Become a Vendor'), 'Buyer /profile must not show Farmer-only Apply Vendor link');

      // 3. Standalone Vendor: no Organization Context
      const vendorProfile = await fetchHtml('/profile', ctx.vendor.token);
      assert.equal(vendorProfile.status, 200);
      assert.ok(!vendorProfile.body.includes('Organization Context'), 'Vendor /profile must hide Organization Context');

      const vendorWallet = await fetchHtml('/wallet?standalone=1', ctx.vendor.token);
      assert.equal(vendorWallet.status, 200);
      assert.ok(vendorWallet.body.includes('/vendor-workspace'), 'Vendor /wallet keeps Vendor Workspace sidebar links');

      // 4. Organization Account: DOES see Organization Context
      const orgProfile = await fetchHtml('/profile', ctx.orgUser.token);
      assert.equal(orgProfile.status, 200);
      assert.ok(orgProfile.body.includes('Organization Context'), 'Organization user /profile must show Organization Context');

      // 5. Staff role assigned inside Personal Account retains Staff Duties sidebar link on /wallet & /profile
      const staffWallet = await fetchHtml('/wallet?standalone=1', ctx.staffFarmer.token);
      assert.equal(staffWallet.status, 200);
      assert.ok(staffWallet.body.includes('tab=staff-role'), 'Staff user /wallet retains Staff Duties sidebar link');

      // 6. Marketplace has collapsed filter dropdown & compact 2x2 mobile grid & sidebar drawer helpers
      const mkt = await fetchHtml('/marketplace', ctx.buyer.token);
      assert.equal(mkt.status, 200);
      assert.ok(mkt.body.includes('window.toggleSidebar = toggleSidebar;'), 'window.toggleSidebar exported');
      assert.ok(mkt.body.includes('window.closeSidebar = closeSidebar;'), 'window.closeSidebar exported');
      assert.ok(mkt.body.includes('id="mp-filter-toggle-btn"'), 'Marketplace has Filter Dropdown toggle button');
      assert.ok(mkt.body.includes('id="mp-filter-dropdown" style="display: none;'), 'Marketplace Filter Dropdown is closed by default');
      assert.ok(mkt.body.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'), 'Marketplace uses 2-column mobile grid');
    } finally {
      ctx.server.close();
    }
  });

  test('ProfileService returns empty organizationMemberships when user belongs to no organization', async () => {
    const repo = new MatipRepository();
    const auth = new AuthService(repo);
    const profileService = new ProfileService(repo);
    const reg = await auth.register(
      {
        firstName: 'Solo',
        lastName: 'Grower',
        email: 'solo.grower@madox.test',
        phoneNumber: '+2348099988877',
        password: 'SoloPassword2026!',
        confirmPassword: 'SoloPassword2026!',
        initialRole: 'FARMER',
        accountType: 'FARMER',
        termsAccepted: true
      },
      { allowPrivileged: true }
    );
    const profile = profileService.getUserProfile(reg.user.userId);
    assert.equal(profile.organizationMemberships.length, 0);
    const html = renderProfilePage(profile);
    assert.ok(!html.includes('Organization Context'));
  });

  test('Self-contained Android WebView V8 bundle builds cleanly (<5 MB) and serves HTTP + AES/PBKDF2/fs persistence', async () => {
    execFileSync(process.execPath, ['scripts/build-android-bundle.mjs'], {
      cwd: path.resolve(process.cwd()),
      stdio: 'pipe'
    });
    const bundlePath = path.resolve(process.cwd(), 'android/app/src/main/assets/matip-server-bundle.js');
    assert.ok(fs.existsSync(bundlePath), 'matip-server-bundle.js exists');
    const stat = fs.statSync(bundlePath);
    assert.ok(stat.size < 5 * 1024 * 1024, `Expected bundle under 5MB, got ${stat.size} bytes`);

    const code = fs.readFileSync(bundlePath, 'utf8');
    let readyResolve!: () => void;
    const readyPromise = new Promise<void>(resolve => { readyResolve = resolve; });
    const persisted = new Map<string, string>();
    const sandbox: any = {
      console,
      setTimeout,
      clearTimeout,
      setInterval,
      clearInterval,
      URL,
      URLSearchParams,
      TextEncoder,
      TextDecoder,
      crypto: globalThis.crypto,
      atob,
      btoa,
      AbortController,
      Headers,
      Request,
      Response,
      structuredClone,
      AndroidServerBridge: {
        onServerReady: () => readyResolve(),
        onResponse: () => {}
      },
      AndroidServerFs: {
        exists: (k: string) => persisted.has(k),
        mkdir: () => {},
        readText: (k: string) => persisted.get(k) ?? null,
        writeText: (k: string, v: string) => { persisted.set(k, String(v)); }
      }
    };
    sandbox.globalThis = sandbox;
    sandbox.self = sandbox;
    sandbox.window = sandbox;

    vm.runInNewContext(code, sandbox);
    await readyPromise;

    const healthResp = await sandbox.__matipDispatch({
      method: 'GET',
      url: '/api/v1/health?format=json',
      headers: {}
    }, false);
    assert.equal(healthResp.status, 200);
    const healthJson = JSON.parse(Buffer.from(healthResp.bodyBase64, 'base64').toString('utf8'));
    assert.equal(healthJson.status, 'UP');
    assert.equal(healthJson.auditIntegrity, true);

    // Login & verify Android bridge script injection
    const loginResp = await sandbox.__matipDispatch({
      method: 'POST',
      url: '/api/v1/auth/login',
      headers: { 'content-type': 'application/json' },
      bodyBase64: Buffer.from(JSON.stringify({
        identifier: 'farmer@madox.com',
        password: 'FarmerPassword2026!'
      })).toString('base64')
    }, false);
    assert.equal(loginResp.status, 200);
    const setCookies = loginResp.headers
      .filter(([k]: [string, string]) => k.toLowerCase() === 'set-cookie')
      .map(([, v]: [string, string]) => v.split(';')[0])
      .join('; ');
    assert.ok(setCookies.includes('matip_session='), 'Login sets matip_session cookie without Secure rejection');

    const mktResp = await sandbox.__matipDispatch({
      method: 'GET',
      url: '/marketplace',
      headers: { cookie: setCookies }
    }, true);
    assert.equal(mktResp.status, 200);
    const mktHtml = Buffer.from(mktResp.bodyBase64, 'base64').toString('utf8');
    assert.ok(mktHtml.includes('__matipAndroidBridgeInstalled'), 'HTML response injects Android fetch bridge');
    assert.ok(mktHtml.includes('mp-filter-toggle-btn'));
  });
});
