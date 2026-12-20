import { describe, it, before } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { DashboardService } from '../src/services/dashboard-service.ts';
import { renderAppShell } from '../src/ui/components/shell.ts';
import { renderDashboardPage } from '../src/ui/views/dashboard-views.ts';
import type { RoleCode } from '../src/types/entities.ts';

describe('MAIP Role-Specific Dashboards, Navigation, and Access Control (15 Roles & 12 Scenarios)', () => {
  const repo = new MatipRepository();
  const authService = new AuthService(repo);
  const dashboardService = new DashboardService(repo);

  const roleUsers: Record<string, string> = {};
  let multiRoleUserId: string;
  let noRoleUserId: string;

  const ALL_15_ROLES: Array<{ role: RoleCode; expectedPersona: string; expectedTitleSubstring: string }> = [
    { role: 'MADOX_ADMIN', expectedPersona: 'ADMIN', expectedTitleSubstring: 'Super Admin' },
    { role: 'ORGANIZATION_ADMIN', expectedPersona: 'ORGANIZATION', expectedTitleSubstring: 'Organization' },
    { role: 'PROGRAMME_MANAGER', expectedPersona: 'PROGRAMME', expectedTitleSubstring: 'Programme' },
    { role: 'FIELD_OFFICER', expectedPersona: 'FIELD_OFFICER', expectedTitleSubstring: 'Field Officer' },
    { role: 'FARMER', expectedPersona: 'FARMER', expectedTitleSubstring: 'Farmer' },
    { role: 'SUPPLIER', expectedPersona: 'SUPPLIER', expectedTitleSubstring: 'Supplier' },
    { role: 'BUYER', expectedPersona: 'BUYER', expectedTitleSubstring: 'Buyer' },
    { role: 'AGGREGATOR', expectedPersona: 'PROCUREMENT', expectedTitleSubstring: 'Aggregator' },
    { role: 'WAREHOUSEMAN', expectedPersona: 'WAREHOUSE', expectedTitleSubstring: 'Warehouse' },
    { role: 'QUALITY_INSPECTOR', expectedPersona: 'QUALITY', expectedTitleSubstring: 'Quality' },
    { role: 'TRANSPORTER', expectedPersona: 'LOGISTICS', expectedTitleSubstring: 'Logistics' },
    { role: 'FINANCIER', expectedPersona: 'FINANCE', expectedTitleSubstring: 'Finance' },
    { role: 'CUSTOMER_CARE', expectedPersona: 'CUSTOMER_CARE', expectedTitleSubstring: 'Customer Care' },
    { role: 'COMPLIANCE_OFFICER', expectedPersona: 'COMPLIANCE', expectedTitleSubstring: 'Compliance' },
    { role: 'ANALYST', expectedPersona: 'MANAGEMENT_INTELLIGENCE', expectedTitleSubstring: 'Executive' }
  ];

  before(async () => {
    let idx = 10;
    for (const item of ALL_15_ROLES) {
      idx++;
      const reg = await authService.register(
        {
          firstName: `Role${idx}`,
          lastName: item.role,
          phoneNumber: `+23480990000${idx}`,
          email: `role.${item.role.toLowerCase()}@madox.test`,
          password: 'Password123!',
          country: 'Nigeria',
          state: 'Kaduna',
          city: 'Zaria',
          initialRole: item.role
        },
        { allowPrivileged: true }
      );
      roleUsers[item.role] = reg.user.userId;
    }

    // Multi-role user (FARMER + AGGREGATOR)
    const multiReg = await authService.register({
      firstName: 'Multi',
      lastName: 'RoleUser',
      phoneNumber: '+2348099000098',
      email: 'multirole@madox.test',
      password: 'Password123!',
      country: 'Nigeria',
      state: 'Kaduna',
      city: 'Zaria',
      initialRole: 'FARMER'
    });
    multiRoleUserId = multiReg.user.userId;
    const multiParty = repo.getParty(multiReg.party.partyId)!;
    multiParty.roles = ['FARMER', 'AGGREGATOR'];
    repo.saveParty(multiParty);

    // Role-less user (roles: [])
    const noRoleReg = await authService.register({
      firstName: 'NoRole',
      lastName: 'Account',
      phoneNumber: '+2348099000099',
      email: 'norole@madox.test',
      password: 'Password123!',
      country: 'Nigeria',
      state: 'Kaduna',
      city: 'Zaria',
      initialRole: 'FARMER'
    });
    noRoleUserId = noRoleReg.user.userId;
    const noRoleParty = repo.getParty(noRoleReg.party.partyId)!;
    noRoleParty.roles = [];
    repo.saveParty(noRoleParty);
    const noRoleUser = repo.getUser(noRoleUserId)!;
    noRoleUser.accountStatus = 'ACTIVE';
    noRoleUser.isPhoneVerified = true;
    noRoleUser.onboardingCompleted = true;
    repo.saveUser(noRoleUser);
  });

  it('1. should generate distinct, role-isolated dashboards for all 15 roles with role-specific titles, scopes, metrics, charts, and panels', () => {
    for (const item of ALL_15_ROLES) {
      const userId = roleUsers[item.role];
      const dashboard = dashboardService.getDashboard(userId);

      assert.strictEqual(dashboard.persona, item.expectedPersona, `Role ${item.role} should map to persona ${item.expectedPersona}`);
      assert.strictEqual(dashboard.primaryRole, item.role);
      assert.ok(dashboard.roleTitle?.includes(item.expectedTitleSubstring), `Role ${item.role} title "${dashboard.roleTitle}" should include "${item.expectedTitleSubstring}"`);
      assert.ok(dashboard.scopeLabel && dashboard.scopeLabel.length > 0, `Role ${item.role} must have a scopeLabel`);
      assert.ok(dashboard.metrics.length >= 4, `Role ${item.role} must have at least 4 KPI metrics`);
      assert.ok(dashboard.charts && dashboard.charts.length >= 2, `Role ${item.role} must have role-specific charts`);
      assert.ok(dashboard.secondaryPanels && dashboard.secondaryPanels.length >= 1, `Role ${item.role} must have secondary operational panels`);
      assert.ok(dashboard.actionItems.length >= 2, `Role ${item.role} must have role-specific quick actions`);

      // Non-admin roles must never receive Super Admin persona or global platform admin actions
      if (item.role !== 'MADOX_ADMIN') {
        assert.notStrictEqual(dashboard.persona, 'ADMIN', `Ordinary role ${item.role} must never receive ADMIN persona`);
        assert.ok(
          !dashboard.actionItems.some(a => a.targetUrl === '/admin/settings' || a.targetUrl === '/admin/backups' || a.targetUrl === '/admin/users'),
          `Role ${item.role} must not have Super Admin user/config/backup action links`
        );
      }
    }
  });

  it('2. should reject unauthorized role switching (?role=MADOX_ADMIN by a FARMER) and record AUTH_DENIED audit event', () => {
    const farmerUserId = roleUsers['FARMER'];
    assert.throws(
      () => dashboardService.getDashboard(farmerUserId, 'MADOX_ADMIN'),
      (err: Error) => {
        assert.match(err.message, /FORBIDDEN_ROLE_SWITCH/);
        return true;
      }
    );

    const auditEntries = repo.getAuditJournal();
    const denied = auditEntries.find(e => e.recordType === 'AUTH_DENIED' && e.recordId === farmerUserId);
    assert.ok(denied, 'Unauthorized role switch must log AUTH_DENIED in the audit journal');
  });

  it('3. should allow authorized multi-role switching when user holds multiple roles (FARMER + AGGREGATOR)', () => {
    const asFarmer = dashboardService.getDashboard(multiRoleUserId, 'FARMER');
    assert.strictEqual(asFarmer.persona, 'FARMER');
    assert.strictEqual(asFarmer.primaryRole, 'FARMER');
    assert.deepStrictEqual(asFarmer.availableRoles, ['FARMER', 'AGGREGATOR']);

    const asAggregator = dashboardService.getDashboard(multiRoleUserId, 'AGGREGATOR');
    assert.strictEqual(asAggregator.persona, 'PROCUREMENT');
    assert.strictEqual(asAggregator.primaryRole, 'AGGREGATOR');

    // Render HTML and verify multi-role switcher is present
    const html = renderDashboardPage(asFarmer);
    assert.ok(html.includes('Switch Assigned Role:'), 'Multi-role user dashboard HTML should include the role switcher');
  });

  it('4. should reject dashboard access and redirect to /unauthorized?reason=no_role when user has no assigned roles', async () => {
    assert.throws(
      () => dashboardService.getDashboard(noRoleUserId),
      (err: Error) => {
        assert.match(err.message, /FORBIDDEN_NO_ROLE/);
        return true;
      }
    );

    const loginRes = authService.login({
      email: 'norole@madox.test',
      password: 'Password123!'
    });
    assert.strictEqual(loginRes.redirectUrl, '/unauthorized?reason=no_role');
  });

  it('5. should validate returnUrl against the user roles during post-login redirection', () => {
    // Farmer attempting to use returnUrl=/admin/users or /finance must be redirected to /dashboard
    assert.strictEqual(AuthService.resolveAuthorizedReturnUrl('/admin/users', ['FARMER']), '/dashboard');
    assert.strictEqual(AuthService.resolveAuthorizedReturnUrl('/finance', ['FARMER']), '/dashboard');
    assert.strictEqual(AuthService.resolveAuthorizedReturnUrl('/farms', ['FARMER']), '/farms');

    // Super Admin can use returnUrl=/admin/users
    assert.strictEqual(AuthService.resolveAuthorizedReturnUrl('/admin/users', ['MADOX_ADMIN']), '/admin/users');
  });

  it('6. should enforce role-isolated sidebar navigation in renderAppShell and remove broken #hash links', () => {
    const farmerShell = renderAppShell('dashboard', '<div>Content</div>', {
      fullName: 'Fatima Garba',
      roles: ['FARMER'],
      activeRole: 'FARMER'
    });
    // Farmer sees Farmer Personal Account navigation, Marketplace, and Farm Verification
    assert.ok(farmerShell.includes('Farmer Personal Account') || farmerShell.includes('href="/farms"'));
    assert.ok(farmerShell.includes('href="/marketplace"') || farmerShell.includes('Commodity Marketplace'));
    // Farmer does NOT see Platform Administration links
    assert.ok(!farmerShell.includes('href="/admin/users"'), 'Farmer sidebar must not contain /admin/users');
    assert.ok(!farmerShell.includes('href="/admin/settings"'), 'Farmer sidebar must not contain /admin/settings');
    assert.ok(!farmerShell.includes('href="/admin/backups"'), 'Farmer sidebar must not contain /admin/backups');
    assert.ok(!farmerShell.includes('/dashboard#'), 'Sidebar must not contain broken /dashboard# anchor links');

    const adminShell = renderAppShell('dashboard', '<div>Admin Content</div>', {
      fullName: 'Madox SuperAdmin',
      roles: ['MADOX_ADMIN'],
      activeRole: 'MADOX_ADMIN'
    });
    assert.ok(adminShell.includes('href="/admin/users"'), 'Super Admin sidebar must include /admin/users');
    assert.ok(adminShell.includes('href="/admin/settings"'), 'Super Admin sidebar must include /admin/settings');
    assert.ok(adminShell.includes('href="/admin/backups"'), 'Super Admin sidebar must include /admin/backups');
  });
});
