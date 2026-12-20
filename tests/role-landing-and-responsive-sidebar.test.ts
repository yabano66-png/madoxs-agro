import { test, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import {
  renderAppShell,
  PERSONAL_NAVIGATION_ITEMS,
  VENDOR_NAVIGATION_ITEMS,
  ORGANIZATION_NAVIGATION_ITEMS,
  MADOX_NAVIGATION_GROUPS
} from '../src/ui/components/shell.ts';
import { getMadoxThemeCss } from '../src/ui/theme-css.ts';
import { DESIGN_TOKENS } from '../src/ui/tokens.ts';

describe('Madoxs Agro — Role-Based Post-Login Landing Pages, Sidebar Order & Mobile Responsiveness', () => {
  const repo = new MatipRepository();
  const authService = new AuthService(repo);

  // =========================================================================
  // 1. ROLE-BASED POST-LOGIN LANDING PAGES
  // =========================================================================
  describe('1. Role-Based Post-Login Landing Pages', () => {
    it('Customer (Personal Account) lands on Commodity Marketplace (/marketplace)', async () => {
      const reg = await authService.register({
        firstName: 'Chidi',
        lastName: 'Okafor',
        email: 'customer.test@madox.com',
        phoneNumber: '+2348033000001',
        password: 'RolePassword2026!',
        confirmPassword: 'RolePassword2026!',
        initialRole: 'BUYER',
        accountType: 'PERSONAL',
        termsAccepted: true
      }, { allowPrivileged: true });

      const user = repo.getUser(reg.user.userId)!;
      user.accountStatus = 'ACTIVE';
      user.onboardingCompleted = true;
      repo.saveUser(user);

      const loginRes = authService.login('customer.test@madox.com', 'RolePassword2026!');
      assert.ok(loginRes.token);
      assert.equal(loginRes.redirectUrl, '/marketplace', 'Customer must land on Commodity Marketplace');
    });

    it('Farmer lands on Commodity Marketplace (/marketplace)', async () => {
      const reg = await authService.register({
        firstName: 'Haruna',
        lastName: 'Musa',
        email: 'farmer.test@madox.com',
        phoneNumber: '+2348033000002',
        password: 'RolePassword2026!',
        confirmPassword: 'RolePassword2026!',
        initialRole: 'FARMER',
        accountType: 'PERSONAL',
        termsAccepted: true
      }, { allowPrivileged: true });

      const user = repo.getUser(reg.user.userId)!;
      user.accountStatus = 'ACTIVE';
      user.accountType = 'FARMER';
      user.onboardingCompleted = true;
      repo.saveUser(user);

      const loginRes = authService.login('farmer.test@madox.com', 'RolePassword2026!');
      assert.ok(loginRes.token);
      assert.equal(loginRes.redirectUrl, '/marketplace', 'Farmer must land on Commodity Marketplace');
    });

    it('Vendor lands on Vendor Dashboard (/vendor-workspace)', async () => {
      const reg = await authService.register({
        firstName: 'Fola',
        lastName: 'Adeleke',
        email: 'vendor.test@madox.com',
        phoneNumber: '+2348033000003',
        password: 'RolePassword2026!',
        confirmPassword: 'RolePassword2026!',
        initialRole: 'SUPPLIER',
        accountType: 'VENDOR',
        termsAccepted: true
      }, { allowPrivileged: true });

      const user = repo.getUser(reg.user.userId)!;
      user.accountStatus = 'ACTIVE';
      user.accountType = 'VENDOR';
      user.onboardingCompleted = true;
      repo.saveUser(user);

      const loginRes = authService.login('vendor.test@madox.com', 'RolePassword2026!');
      assert.ok(loginRes.token);
      assert.equal(loginRes.redirectUrl, '/vendor-workspace', 'Vendor must land on Vendor Workspace');
    });

    it('Organization lands on Organization Dashboard (/organization)', async () => {
      const reg = await authService.register({
        firstName: 'Emeka',
        lastName: 'Eze',
        email: 'org.test@madox.com',
        phoneNumber: '+2348033000004',
        password: 'RolePassword2026!',
        confirmPassword: 'RolePassword2026!',
        initialRole: 'ORGANIZATION_ADMIN',
        accountType: 'ORGANIZATION',
        termsAccepted: true
      }, { allowPrivileged: true });

      const user = repo.getUser(reg.user.userId)!;
      user.accountStatus = 'ACTIVE';
      user.accountType = 'ORGANIZATION';
      user.onboardingCompleted = true;
      repo.saveUser(user);

      const loginRes = authService.login('org.test@madox.com', 'RolePassword2026!');
      assert.ok(loginRes.token);
      assert.equal(loginRes.redirectUrl, '/organization', 'Organization must land on Organization Dashboard');
    });

    it('Super Admin lands on Super Admin Dashboard (/admin)', async () => {
      const reg = await authService.register({
        firstName: 'System',
        lastName: 'Admin',
        email: 'admin.test@madox.com',
        phoneNumber: '+2348033000005',
        password: 'RolePassword2026!',
        confirmPassword: 'RolePassword2026!',
        initialRole: 'MADOX_ADMIN',
        accountType: 'STAFF',
        termsAccepted: true
      }, { allowPrivileged: true });

      const user = repo.getUser(reg.user.userId)!;
      user.accountStatus = 'ACTIVE';
      user.onboardingCompleted = true;
      repo.saveUser(user);

      const loginRes = authService.login('admin.test@madox.com', 'RolePassword2026!');
      assert.ok(loginRes.token);
      assert.equal(loginRes.redirectUrl, '/admin', 'Super Admin must land on Super Admin Dashboard');
    });
  });

  // =========================================================================
  // 2. SIDEBAR NAVIGATION ORDER ACROSS ALL ROLES
  // =========================================================================
  describe('2. Sidebar Navigation Order Across All Roles', () => {
    it('Personal Navigation: Commodity Marketplace is item #1 at top above Personal Account Dashboard', () => {
      assert.strictEqual(PERSONAL_NAVIGATION_ITEMS[0].id, 'marketplace');
      assert.strictEqual(PERSONAL_NAVIGATION_ITEMS[0].url, '/marketplace');
      assert.strictEqual(PERSONAL_NAVIGATION_ITEMS[0].label, 'Commodity Marketplace');
      assert.strictEqual(PERSONAL_NAVIGATION_ITEMS[1].id, 'personal_dashboard');
    });

    it('Vendor Navigation: Commodity Marketplace is item #1 at top above My Inputs', () => {
      assert.strictEqual(VENDOR_NAVIGATION_ITEMS[0].id, 'marketplace');
      assert.strictEqual(VENDOR_NAVIGATION_ITEMS[0].url, '/marketplace');
      assert.strictEqual(VENDOR_NAVIGATION_ITEMS[0].label, 'Commodity Marketplace');
      assert.strictEqual(VENDOR_NAVIGATION_ITEMS[1].id, 'vendor_inputs');
    });

    it('Organization Navigation: Commodity Marketplace is item #1 at top above My Inputs', () => {
      assert.strictEqual(ORGANIZATION_NAVIGATION_ITEMS[0].id, 'marketplace');
      assert.strictEqual(ORGANIZATION_NAVIGATION_ITEMS[0].url, '/marketplace');
      assert.strictEqual(ORGANIZATION_NAVIGATION_ITEMS[0].label, 'Commodity Marketplace');
      assert.strictEqual(ORGANIZATION_NAVIGATION_ITEMS[1].id, 'org_inputs');
    });

    it('Command Center / Super Admin: Commodity Marketplace is item #1 at top above Super Admin Dashboard', () => {
      const commandCenter = MADOX_NAVIGATION_GROUPS[0];
      assert.strictEqual(commandCenter.title, 'Command Center');
      assert.strictEqual(commandCenter.items[0].id, 'marketplace');
      assert.strictEqual(commandCenter.items[0].url, '/marketplace');
      assert.strictEqual(commandCenter.items[0].label, 'Commodity Marketplace');
      assert.strictEqual(commandCenter.items[1].id, 'dashboard');
      assert.strictEqual(commandCenter.items[1].url, '/admin');
    });

    it('Personal rendered sidebar markup places Commodity Marketplace before Personal Dashboard', () => {
      const html = renderAppShell({
        title: 'Personal Workspace',
        activeNavId: 'marketplace',
        user: {
          fullName: 'Halima Sani',
          accountType: 'PERSONAL',
          roles: ['BUYER']
        },
        content: '<div>Content</div>'
      });

      const mpIndex = html.indexOf('id="nav_marketplace"');
      const dashIndex = html.indexOf('id="nav_personal_dashboard"');
      assert.ok(mpIndex > 0, 'Must contain nav_marketplace');
      assert.ok(dashIndex > 0, 'Must contain nav_personal_dashboard');
      assert.ok(mpIndex < dashIndex, 'Commodity Marketplace must appear before Personal Dashboard in sidebar HTML');
    });

    it('Farmer rendered sidebar markup places Commodity Marketplace before Farmer Personal Account', () => {
      const html = renderAppShell({
        title: 'Farmer Workspace',
        activeNavId: 'marketplace',
        user: {
          fullName: 'Bello Danjuma',
          accountType: 'FARMER',
          roles: ['FARMER']
        },
        content: '<div>Content</div>'
      });

      const mpIndex = html.indexOf('id="nav_marketplace"');
      const dashIndex = html.indexOf('id="nav_personal_dashboard"');
      assert.ok(mpIndex > 0, 'Must contain nav_marketplace');
      assert.ok(dashIndex > 0, 'Must contain nav_personal_dashboard');
      assert.ok(mpIndex < dashIndex, 'Commodity Marketplace must appear before Farmer Personal Account in sidebar HTML');
      assert.ok(html.includes('Apply to Become a Vendor'), 'Farmer sidebar must still include Apply to Become a Vendor');
    });
  });

  // =========================================================================
  // 3. RESPONSIVE NAVIGATION & CSS
  // =========================================================================
  describe('3. Responsive Navigation & Mobile/Tablet Support', () => {
    it('Theme CSS contains tablet & mobile off-canvas drawer media queries for <= 1024px', () => {
      const css = getMadoxThemeCss();
      assert.ok(css.includes(`@media (max-width: ${DESIGN_TOKENS.breakpoints.lg})`), 'Must include max-width breakpoint for 1024px');
      assert.ok(css.includes('.mx-sidebar.open'), 'Must style open sidebar drawer');
      assert.ok(css.includes('.mx-sidebar-backdrop'), 'Must include sidebar backdrop');
      assert.ok(css.includes('.mx-mobile-toggle'), 'Must include mobile toggle');
    });

    it('Theme CSS contains universal table horizontal scroll responsiveness', () => {
      const css = getMadoxThemeCss();
      assert.ok(css.includes('.mx-table-responsive'), 'Must define .mx-table-responsive');
      assert.ok(css.includes('overflow-x: auto'), 'Must enable horizontal overflow auto');
      assert.ok(css.includes('-webkit-overflow-scrolling: touch'), 'Must include momentum scrolling');
    });

    it('Theme CSS enforces accessible 44px minimum touch targets on mobile', () => {
      const css = getMadoxThemeCss();
      assert.ok(css.includes('min-height: 44px'), 'Must enforce minimum touch height 44px');
    });

    it('Rendered shell contains mobile drawer toggle and close button', () => {
      const html = renderAppShell({
        title: 'Test Responsive Shell',
        activeNavId: 'marketplace',
        user: { fullName: 'Test User', accountType: 'PERSONAL', roles: ['BUYER'] },
        content: '<div>Content</div>'
      });

      assert.ok(html.includes('class="mx-mobile-toggle"'), 'Must include mobile toggle button in topbar');
      assert.ok(html.includes('class="mx-sidebar-close-btn"'), 'Must include mobile close button in sidebar header');
      assert.ok(html.includes('class="mx-sidebar-backdrop"'), 'Must include backdrop for off-canvas drawer');
    });
  });
});
