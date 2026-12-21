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

  test('Bundled APK WebView runtime keeps website parity: native forms, exports, unauthorized pages, deep links and inline handlers', async () => {
    const bundlePath = ensureFreshBundle();
    const code = fs.readFileSync(bundlePath, 'utf8');
    const harness = createBundleSandbox();
    vm.runInNewContext(code, harness.sandbox, { filename: 'matip-server-bundle.js' });
    await harness.readyPromise;

    const dispatch = harness.dispatch;
    const accounts: Record<string, [string, string]> = {
      admin: ['admin@madox.com', 'AdminPassword2026!'],
      superadmin: ['Madoxconsult@gmail.com', 'AdminPassword2026!'],
      farmer: ['farmer@madox.com', 'FarmerPassword2026!'],
      analyst: ['analyst@madox.com', 'RolePassword2026!'],
      finance: ['finance@madox.com', 'RolePassword2026!'],
      buyer: ['buyer@madox.com', 'RolePassword2026!']
    };
    const cookies: Record<string, string> = {};
    for (const [role, [identifier, password]] of Object.entries(accounts)) {
      const res = await dispatch('POST', '/api/v1/auth/login', {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ identifier, password })
      });
      assert.equal(res.status, 200, `${role} login must succeed inside the bundled app`);
      cookies[role] = res.setCookies.map(c => c.split(';')[0]).join('; ');
      assert.ok(cookies[role].includes('matip_session='), `${role} login must set matip_session cookie`);
    }

    // 1. Slideshow page scripts must parse in the WebView V8 runtime.
    //    Regression: over-escaped onerror handler broke the whole page script.
    const slideshow = await dispatch('GET', '/admin/slideshow', { headers: { cookie: cookies.admin } });
    assert.equal(slideshow.status, 200);
    assert.ok(!slideshow.text.includes('Unexpected identifier'), 'slideshow page must not embed broken script');
    const slideshowScripts = [...slideshow.text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    assert.ok(slideshowScripts.length >= 2, 'slideshow page includes inline scripts');
    slideshowScripts.forEach((body, idx) => {
      if (!body.trim()) return;
      assert.doesNotThrow(() => new vm.Script(body, { filename: `slideshow#${idx}.js` }), `slideshow inline script ${idx} must parse`);
    });
    assert.ok(slideshow.text.includes('this.parentElement.textContent='), 'image preview uses safe textContent fallback');

    // 2. Unauthorized HTML pages render the 403 page, not a JSON 400 from an
    //    undefined renderUnauthorizedView helper.
    for (const [page, role] of [
      ['/vendor/orders', 'analyst'],
      ['/orders/vendor/workspace', 'analyst'],
      ['/logistics', 'analyst'],
      ['/orders/ord_baseline_01', 'farmer']
    ] as Array<[string, string]>) {
      const res = await dispatch('GET', page, { headers: { cookie: cookies[role] } });
      assert.equal(res.status, 403, `${page} must return 403 for ${role}`);
      assert.match(String(res.headerMap['content-type']), /text\/html/, `${page} unauthorized response must be HTML`);
      assert.ok(res.text.includes('<!DOCTYPE html'), `${page} unauthorized response must render HTML page`);
      assert.ok(!res.text.includes('renderUnauthorizedView is not defined'), `${page} must not leak helper ReferenceError`);
    }

    // 3. Native HTML form posts (application/x-www-form-urlencoded) must be
    //    parsed by readBody and follow the same redirect contract as the site.
    const formHeaders = { 'content-type': 'application/x-www-form-urlencoded' };
    const form = (obj: Record<string, string>) => new URLSearchParams(obj).toString();

    const recon = await dispatch('POST', '/api/v1/finance/reconciliations/run', {
      headers: { cookie: cookies.finance, ...formHeaders },
      body: ''
    });
    assert.equal(recon.status, 302, 'finance reconciliation form must redirect');
    assert.equal(recon.headerMap['location'], '/finance');

    const adjustment = await dispatch('POST', '/api/v1/finance/adjustments', {
      headers: { cookie: cookies.finance, ...formHeaders },
      body: form({
        relatedEntityType: 'ORDER', relatedEntityId: 'ord_baseline_01',
        adjustmentType: 'FEE_REBATE', direction: 'DEBIT',
        targetAccount: 'PLATFORM_FEE_REVENUE', amount: '1000', currency: 'NGN',
        reason: 'APK parity regression form post'
      })
    });
    assert.equal(adjustment.status, 302, 'finance adjustment form must redirect');
    assert.equal(adjustment.headerMap['location'], '/finance/adjustments');

    // Regression: /admin/backups form actions previously threw "redirect is not defined".
    const backup = await dispatch('POST', '/admin/backups', {
      headers: { cookie: cookies.admin, ...formHeaders },
      body: form({ action: 'CREATE_BACKUP', scope: 'FULL_SYSTEM', triggerType: 'MANUAL_ADMIN', description: 'Parity regression backup' })
    });
    assert.equal(backup.status, 302, '/admin/backups form must redirect after creating backup');
    assert.ok(String(backup.headerMap['location'] || '').startsWith('/admin/backups'), '/admin/backups redirects back to the workspace');
    assert.ok(!backup.text.includes('redirect is not defined'), 'backup form must not leak redirect ReferenceError');

    // submitDirectly lives on the clicked submit button; the bridge forwards e.submitter.
    const financing = await dispatch('POST', '/api/v1/financing/applications', {
      headers: { cookie: cookies.farmer, ...formHeaders },
      body: form({
        opportunityId: 'fop_kano_maize_01', participantId: 'part_bello_01',
        requestedAmount: '500000', currency: 'NGN',
        purpose: 'APK parity regression', submitDirectly: 'true'
      })
    });
    assert.equal(financing.status, 302, 'financing application form must redirect');
    const applicationId = String(financing.headerMap['location'] || '').split('/').pop();
    assert.ok(applicationId && applicationId.startsWith('fapp_'), 'financing application redirect includes application id');
    const application = await dispatch('GET', `/api/v1/financing/applications/${applicationId}`, { headers: { cookie: cookies.admin } });
    assert.equal(application.status, 200);
    assert.equal(application.json().application.status, 'SUBMITTED', 'submitDirectly=true must be honored');

    // 4. Export/download endpoints must be attachment responses so MainActivity
    //    can save them into the device Downloads folder.
    const financeExport = await dispatch('GET', '/api/v1/finance/export?reportType=TRANSACTIONS&format=CSV', { headers: { cookie: cookies.finance } });
    assert.equal(financeExport.status, 200);
    assert.match(String(financeExport.headerMap['content-disposition']), /attachment/i, 'finance export must be an attachment');

    const reportExport = await dispatch('GET', '/api/v1/reports/export?reportType=EXECUTIVE_OVERVIEW&format=CSV', { headers: { cookie: cookies.admin } });
    assert.equal(reportExport.status, 200);
    assert.match(String(reportExport.headerMap['content-disposition']), /attachment/i, 'report export must be an attachment');

    const auditExport = await dispatch('GET', '/api/v1/audit/export?format=CSV', { headers: { cookie: cookies.admin } });
    assert.equal(auditExport.status, 200, 'audit export must be available');

    const documentDownload = await dispatch('GET', '/api/v1/documents/doc_seed_nin_01/download', { headers: { cookie: cookies.admin } });
    assert.equal(documentDownload.status, 200);
    assert.match(String(documentDownload.headerMap['content-disposition']), /attachment/i, 'document download must be an attachment');

    // 5. Android deep-link session exchange and unconfigured Google login must
    //    redirect cleanly instead of crashing inside the WebView.
    const sessionToken = cookies.farmer.replace(/^matip_session=/, '');
    const deepLink = await dispatch('GET', `/api/v1/auth/android-session?token=${encodeURIComponent(sessionToken)}&redirectUrl=${encodeURIComponent('/dashboard')}`);
    assert.equal(deepLink.status, 200);
    assert.ok(deepLink.text.includes('window.location.replace') && deepLink.text.includes('"/dashboard"'), 'android-session deep link renders the redirect page');
    const badDeepLink = await dispatch('GET', '/api/v1/auth/android-session?token=invalid&redirectUrl=/dashboard');
    assert.equal(badDeepLink.status, 302);
    assert.match(String(badDeepLink.headerMap['location']), /\/login\?error=invalid_oauth_session/);
    const google = await dispatch('GET', '/api/v1/auth/google/initiate?platform=android');
    assert.equal(google.status, 302);
    assert.match(String(google.headerMap['location']), /^\/login/);
    assert.match(String(google.headerMap['location']), /google_oauth_unconfigured/);

    // 6. The injected bridge must forward the clicked submitter and surface
    //    failed form submissions instead of silently reloading the page.
    const bridgePage = await dispatch('GET', '/marketplace', { headers: { cookie: cookies.farmer }, injectBridge: true });
    assert.equal(bridgePage.status, 200);
    assert.ok(bridgePage.text.includes('__matipAndroidBridgeInstalled'), 'HTML responses inject the Android bridge');
    assert.ok(bridgePage.text.includes('e.submitter'), 'bridge form interception forwards the clicked submit button');
    assert.ok(bridgePage.text.includes('new FormData(form, e.submitter)'), 'bridge builds FormData with the submitter');
    assert.ok(bridgePage.text.includes('alert(msg ||'), 'bridge alerts on failed form submissions');
    const bridgeScripts = [...bridgePage.text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
    bridgeScripts.forEach((body, idx) => {
      if (!body.trim()) return;
      assert.doesNotThrow(() => new vm.Script(body, { filename: `marketplace#${idx}.js` }), `marketplace inline script ${idx} must parse`);
    });

    // 7. Inline handlers referenced by rendered pages must exist in page scripts.
    //    Regressions fixed: closeNewListingModal, submitFarmVerification,
    //    submitOrgSubscriptionPolicy and markAllNotificationsRead.
    const handlerPages: Array<[string, string, string[]]> = [
      ['/vendor-workspace', 'admin', ['closeNewListingModal', 'openNewListingModal']],
      ['/farm-verification', 'farmer', ['submitFarmVerification']],
      ['/profile', 'farmer', ['markAllNotificationsRead']],
      ['/dashboard', 'superadmin', ['submitOrgSubscriptionPolicy']]
    ];
    for (const [page, role, handlers] of handlerPages) {
      const res = await dispatch('GET', page, { headers: { cookie: cookies[role] } });
      assert.equal(res.status, 200, `${page} must render for ${role}`);
      for (const handler of handlers) {
        assert.ok(res.text.includes(`function ${handler}(`), `${page} must define inline handler ${handler}`);
      }
    }

    // 8. MainActivity must route both /download and /export URLs to the
    //    native download manager (Content-Disposition: attachment).
    const mainActivity = fs.readFileSync(
      path.resolve(process.cwd(), 'android/app/src/main/java/com/madox/agro/MainActivity.kt'),
      'utf8'
    );
    assert.ok(mainActivity.includes('path.contains("/download"'), 'MainActivity treats /download endpoints as downloads');
    assert.ok(mainActivity.includes('path.contains("/export"'), 'MainActivity treats /export endpoints as downloads');
  });
});

function newestMtime(dir: string): number {
  let newest = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) newest = Math.max(newest, newestMtime(full));
    else newest = Math.max(newest, fs.statSync(full).mtimeMs);
  }
  return newest;
}

function ensureFreshBundle(): string {
  const root = path.resolve(process.cwd());
  const bundlePath = path.join(root, 'android/app/src/main/assets/matip-server-bundle.js');
  const sources = ['src', 'scripts/webview-shims', 'scripts/build-android-bundle.mjs'];
  let newest = 0;
  for (const source of sources) {
    const full = path.join(root, source);
    const stat = fs.statSync(full);
    newest = Math.max(newest, stat.isDirectory() ? newestMtime(full) : stat.mtimeMs);
  }
  if (!fs.existsSync(bundlePath) || fs.statSync(bundlePath).mtimeMs < newest) {
    execFileSync(process.execPath, ['scripts/build-android-bundle.mjs'], { cwd: root, stdio: 'pipe' });
  }
  assert.ok(fs.existsSync(bundlePath), 'matip-server-bundle.js exists');
  return bundlePath;
}

function createBundleSandbox() {
  let readyResolve!: () => void;
  const readyPromise = new Promise<void>(resolve => { readyResolve = resolve; });
  const persisted = new Map<string, string>();
  const sandbox: any = {
    console: { log() {}, info() {}, warn() {}, error() {}, debug() {} },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    queueMicrotask,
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

  return {
    sandbox,
    readyPromise,
    async dispatch(method: string, url: string, opts: { headers?: Record<string, string>; body?: string; injectBridge?: boolean } = {}) {
      const headers: Record<string, string> = {};
      for (const [k, v] of Object.entries(opts.headers || {})) headers[k.toLowerCase()] = String(v);
      const res = await sandbox.__matipDispatch({
        method: method.toUpperCase(),
        url,
        headers,
        bodyBase64: opts.body !== undefined ? Buffer.from(opts.body, 'utf8').toString('base64') : ''
      }, opts.injectBridge !== false);
      const text = Buffer.from(res.bodyBase64 || '', 'base64').toString('utf8');
      const headerMap: Record<string, string> = {};
      const setCookies: string[] = [];
      for (const [k, v] of res.headers || []) {
        const lk = String(k).toLowerCase();
        if (lk === 'set-cookie') setCookies.push(v);
        else headerMap[lk] = v;
      }
      return {
        status: res.status,
        headerMap,
        setCookies,
        text,
        json: () => JSON.parse(text)
      };
    }
  };
}
