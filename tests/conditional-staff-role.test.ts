import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { renderAppShell, PERSONAL_NAVIGATION_ITEMS } from '../src/ui/components/shell.ts';
import { renderBuyerDashboard } from '../src/ui/views/buyer-views.ts';
import { getStaffRoleInfo, getStaffRoleDetails } from '../src/types/auth-profile-dashboard.ts';

describe('Madoxs Agro / MATIP — Conditional Staff Role Sidebar & Role-Specific Duties', () => {
  let repo: MatipRepository;
  let authService: AuthService;
  let authzService: AuthorizationService;

  beforeEach(() => {
    repo = new MatipRepository();
    authService = new AuthService(repo);
    authzService = new AuthorizationService(repo);
  });

  // =========================================================================
  // REQUIREMENT 1 & 2: PRESERVE PERSONAL ACCOUNT UI & CONDITIONAL SIDEBAR
  // =========================================================================

  it('Ordinary customer never sees Staff Role in sidebar (7 items including Marketplace and Customer Support)', () => {
    assert.strictEqual(PERSONAL_NAVIGATION_ITEMS.length, 7, 'Base personal navigation must have 7 items');
    assert.ok(PERSONAL_NAVIGATION_ITEMS.some(i => i.label === 'Customer Support' && i.url === '/chat'), 'Personal navigation must include Customer Support');

    const customerUser = {
      userId: 'usr_cust_01',
      partyId: 'pty_cust_01',
      fullName: 'Bello Danjuma',
      accountType: 'PERSONAL' as const,
      roles: ['BUYER'] as any
    };

    // getStaffRoleInfo must return null
    const staffInfo = getStaffRoleInfo(customerUser);
    assert.strictEqual(staffInfo, null, 'Ordinary customer must have no staff info');

    const html = renderAppShell({
      title: 'Customer Dashboard',
      activeNavId: 'personal_dashboard',
      user: customerUser,
      content: '<div>Customer Content</div>'
    });

    const sidebar = html.split('<main')[0];
    assert.ok(!sidebar.includes('Staff Role'), 'Ordinary customer must NEVER see Staff Role in sidebar');
    assert.ok(html.includes('Personal Account Dashboard'), 'Must include Personal Account Dashboard');
    assert.ok(html.includes('Commodity Marketplace'), 'Must include Commodity Marketplace');
    assert.ok(html.includes('Orders'), 'Must include Orders');
    assert.ok(html.includes('Transaction History'), 'Must include Transaction History');
    assert.ok(html.includes('Wallet'), 'Must include Wallet');
    assert.ok(html.includes('Capital and Grant'), 'Must include Capital and Grant');
  });

  it('Ordinary vendor never sees Staff Role in sidebar', () => {
    const vendorUser = {
      userId: 'usr_vend_01',
      partyId: 'pty_vend_01',
      fullName: 'Amina Sani',
      accountType: 'VENDOR' as const,
      roles: ['SUPPLIER'] as any
    };

    const staffInfo = getStaffRoleInfo(vendorUser);
    assert.strictEqual(staffInfo, null, 'Ordinary vendor must have no staff info');

    const html = renderAppShell({
      title: 'Vendor Dashboard',
      activeNavId: 'marketplace',
      user: vendorUser,
      content: '<div>Vendor Content</div>'
    });

    const sidebar = html.split('<main')[0];
    assert.ok(!sidebar.includes('Staff Role'), 'Ordinary vendor must NEVER see Staff Role in sidebar');
  });

  it('Ordinary customer requesting ?tab=staff-role defaults back to dashboard and does not render duties', () => {
    const customerUser = {
      userId: 'usr_cust_02',
      partyId: 'pty_cust_02',
      fullName: 'Ifeoma Okon',
      accountType: 'PERSONAL' as const,
      roles: ['BUYER'] as any
    };

    const html = renderBuyerDashboard(
      { activeTab: 'staff-role', wallet: { availableBalance: 25000 } },
      customerUser
    );

    assert.ok(!html.includes('id="ptab_panel_staff_role"'), 'Customer must not have staff role panel rendered');
    assert.ok(!html.includes('Staff Role &rarr;'), 'Customer must not see Staff Role header');
    assert.ok(html.includes('id="ptab_panel_dashboard" class="personal-tab-panel" style="display: flex;'), 'Must default to dashboard tab');
  });

  // =========================================================================
  // REQUIREMENT 3: ASSIGNED STAFF MEMBERS SEE STAFF ROLE SIDEBAR
  // =========================================================================

  it('Assigned staff member sees Staff Role in Personal Account sidebar', () => {
    const staffUser = {
      userId: 'usr_staff_01',
      partyId: 'pty_staff_01',
      fullName: 'Sani Lawal',
      accountType: 'PERSONAL' as const,
      roles: ['FIELD_OFFICER'] as any,
      staffAssignment: {
        userId: 'usr_staff_01',
        staffId: 'STF-FO-01',
        role: 'FIELD_OFFICER' as const,
        status: 'ACTIVE' as const,
        assignedBy: 'usr_admin',
        assignedAt: '2026-10-18T00:00:00Z',
        department: 'Agronomy & Field Operations'
      }
    };

    const staffInfo = getStaffRoleInfo(staffUser);
    assert.ok(staffInfo !== null, 'Assigned staff must return staff info');
    assert.strictEqual(staffInfo?.roleCode, 'FIELD_OFFICER');

    const html = renderAppShell({
      title: 'Personal Account',
      activeNavId: 'staff_role',
      user: staffUser,
      content: '<div>Staff Content</div>'
    });

    assert.ok(html.includes('Staff Role'), 'Assigned staff member must see Staff Role in sidebar');
    assert.ok(html.includes('/buyer-workspace?tab=staff-role'), 'Staff Role link must route to tab=staff-role');
  });

  // =========================================================================
  // REQUIREMENT 4: ROLE-SPECIFIC DUTIES & STRICT ISOLATION (ALL 6 ROLES)
  // =========================================================================

  it('Field Officer sees Field Officer duties and NOT warehouse or finance duties', () => {
    const foUser = {
      userId: 'usr_fo',
      partyId: 'pty_fo',
      fullName: 'Sani Lawal',
      accountType: 'PERSONAL' as const,
      roles: ['FIELD_OFFICER'] as any,
      staffAssignment: {
        userId: 'usr_fo',
        staffId: 'STF-FO-01',
        role: 'FIELD_OFFICER' as const,
        status: 'ACTIVE' as const,
        assignedBy: 'usr_admin',
        assignedAt: '2026-10-18T00:00:00Z',
        department: 'Agronomy & Field Operations'
      }
    };

    const html = renderBuyerDashboard({ activeTab: 'staff-role' }, foUser);

    assert.ok(html.includes('Staff Role &rarr; Field Officer'), 'Must render Field Officer heading');
    assert.ok(html.includes('STF-FO-01'), 'Must render Staff ID');
    assert.ok(html.includes('Agronomy &amp; Field Operations'), 'Must render department');
    assert.ok(html.includes('Scheduled Farm Inspections'), 'Must render farm visits module');
    assert.ok(html.includes('Schedule Farm Visit'), 'Must render schedule visit action');

    // Strict Duty Isolation
    assert.ok(!html.includes('Silo & Storage Bay Inventory Levels'), 'Field officer must not see warehouse silo inventory');
    assert.ok(!html.includes('Laboratory Testing Queue'), 'Field officer must not see quality testing queue');
    assert.ok(!html.includes('Active Freight Shipments'), 'Field officer must not see logistics waybills');
    assert.ok(!html.includes('Settlement & Escrow Payout Clearance Queue'), 'Field officer must not see finance clearance');
    assert.ok(!html.includes('Support Inquiry & Dispute Resolution Queue'), 'Field officer must not see support ticket queue');
  });

  it('Warehouse Manager sees Warehouse duties and NOT field or quality duties', () => {
    const wmUser = {
      userId: 'usr_wm',
      partyId: 'pty_wm',
      fullName: 'Bala Usman',
      accountType: 'PERSONAL' as const,
      roles: ['WAREHOUSEMAN'] as any,
      staffAssignment: {
        userId: 'usr_wm',
        staffId: 'STF-WM-02',
        role: 'WAREHOUSEMAN' as const,
        status: 'ACTIVE' as const,
        assignedBy: 'usr_admin',
        assignedAt: '2026-10-18T00:00:00Z',
        department: 'Storage, Silos & Physical Inventory'
      }
    };

    const html = renderBuyerDashboard({ activeTab: 'staff-role' }, wmUser);

    assert.ok(html.includes('Staff Role &rarr; Warehouse Manager'), 'Must render Warehouse Manager heading');
    assert.ok(html.includes('STF-WM-02'), 'Must render Staff ID');
    assert.ok(html.includes('Storage, Silos &amp; Physical Inventory'), 'Must render department');
    assert.ok(html.includes('Silo & Storage Bay Inventory Levels'), 'Must render warehouse silo inventory');
    assert.ok(html.includes('Record Commodity Intake'), 'Must render commodity intake action');

    // Strict Duty Isolation
    assert.ok(!html.includes('Scheduled Farm Inspections'), 'Warehouse manager must not see farm inspections');
    assert.ok(!html.includes('Laboratory Testing Queue'), 'Warehouse manager must not see quality testing queue');
    assert.ok(!html.includes('Settlement & Escrow Payout Clearance Queue'), 'Warehouse manager must not see finance clearance');
  });

  it('Quality Inspector sees Quality Inspection duties and NOT logistics or finance', () => {
    const qiUser = {
      userId: 'usr_qi',
      partyId: 'pty_qi',
      fullName: 'Halima Suleiman',
      accountType: 'PERSONAL' as const,
      roles: ['QUALITY_INSPECTOR'] as any,
      staffAssignment: {
        userId: 'usr_qi',
        staffId: 'STF-QI-03',
        role: 'QUALITY_INSPECTOR' as const,
        status: 'ACTIVE' as const,
        assignedBy: 'usr_admin',
        assignedAt: '2026-10-18T00:00:00Z',
        department: 'Quality Assurance & Grading Lab'
      }
    };

    const html = renderBuyerDashboard({ activeTab: 'staff-role' }, qiUser);

    assert.ok(html.includes('Staff Role &rarr; Quality Inspector'), 'Must render Quality Inspector heading');
    assert.ok(html.includes('STF-QI-03'), 'Must render Staff ID');
    assert.ok(html.includes('Laboratory Testing Queue & Certifications'), 'Must render quality testing queue');
    assert.ok(html.includes('Record Quality Test'), 'Must render quality test action');

    // Strict Duty Isolation
    assert.ok(!html.includes('Scheduled Farm Inspections'), 'Quality inspector must not see farm inspections');
    assert.ok(!html.includes('Active Freight Shipments'), 'Quality inspector must not see logistics shipments');
    assert.ok(!html.includes('Settlement & Escrow Payout Clearance Queue'), 'Quality inspector must not see finance clearance');
  });

  it('Logistics / Transporter sees Logistics duties and NOT warehouse or support', () => {
    const lgUser = {
      userId: 'usr_lg',
      partyId: 'pty_lg',
      fullName: 'Emeka Eze',
      accountType: 'PERSONAL' as const,
      roles: ['TRANSPORTER'] as any,
      staffAssignment: {
        userId: 'usr_lg',
        staffId: 'STF-TR-04',
        role: 'TRANSPORTER' as const,
        status: 'ACTIVE' as const,
        assignedBy: 'usr_admin',
        assignedAt: '2026-10-18T00:00:00Z',
        department: 'Fleet Operations & Waybill Dispatch'
      }
    };

    const html = renderBuyerDashboard({ activeTab: 'staff-role' }, lgUser);

    assert.ok(html.includes('Staff Role &rarr; Logistics / Transporter'), 'Must render Logistics heading');
    assert.ok(html.includes('STF-TR-04'), 'Must render Staff ID');
    assert.ok(html.includes('Active Freight Shipments & Waybill Queue'), 'Must render waybills table');
    assert.ok(html.includes('Confirm Proof of Delivery'), 'Must render POD action');

    // Strict Duty Isolation
    assert.ok(!html.includes('Silo & Storage Bay Inventory Levels'), 'Transporter must not see silo inventory');
    assert.ok(!html.includes('Support Inquiry & Dispute Resolution Queue'), 'Transporter must not see support tickets');
  });

  it('Finance Officer sees Settlement Clearance duties and NOT field operations', () => {
    const fnUser = {
      userId: 'usr_fn',
      partyId: 'pty_fn',
      fullName: 'Fatima Mohammed',
      accountType: 'PERSONAL' as const,
      roles: ['FINANCIER'] as any,
      staffAssignment: {
        userId: 'usr_fn',
        staffId: 'STF-FO-05',
        role: 'FINANCIER' as const,
        status: 'ACTIVE' as const,
        assignedBy: 'usr_admin',
        assignedAt: '2026-10-18T00:00:00Z',
        department: 'Settlement, Escrow & Treasury Operations'
      }
    };

    const html = renderBuyerDashboard({ activeTab: 'staff-role' }, fnUser);

    assert.ok(html.includes('Staff Role &rarr; Finance Officer'), 'Must render Finance Officer heading');
    assert.ok(html.includes('STF-FO-05'), 'Must render Staff ID');
    assert.ok(html.includes('Settlement & Escrow Payout Clearance Queue'), 'Must render settlement clearance table');
    assert.ok(html.includes('Authorize Payout Clearance'), 'Must render payout clearance action');

    // Strict Duty Isolation
    assert.ok(!html.includes('Scheduled Farm Inspections'), 'Finance officer must not see farm inspections');
    assert.ok(!html.includes('Laboratory Testing Queue'), 'Finance officer must not see lab quality tests');
  });

  it('Customer Support sees Support Case duties and NOT finance clearance', () => {
    const csUser = {
      userId: 'usr_cs',
      partyId: 'pty_cs',
      fullName: 'Kemi Adebayo',
      accountType: 'PERSONAL' as const,
      roles: ['CUSTOMER_CARE'] as any,
      staffAssignment: {
        userId: 'usr_cs',
        staffId: 'STF-CS-06',
        role: 'CUSTOMER_CARE' as const,
        status: 'ACTIVE' as const,
        assignedBy: 'usr_admin',
        assignedAt: '2026-10-18T00:00:00Z',
        department: 'User Advocacy & Customer Care Operations'
      }
    };

    const html = renderBuyerDashboard({ activeTab: 'staff-role' }, csUser);

    assert.ok(html.includes('Staff Role &rarr; Customer Support'), 'Must render Customer Support heading');
    assert.ok(html.includes('STF-CS-06'), 'Must render Staff ID');
    assert.ok(html.includes('Support Inquiry & Dispute Resolution Queue'), 'Must render support queue');
    assert.ok(html.includes('+ Open Support Case'), 'Must render open ticket action');

    // Strict Duty Isolation
    assert.ok(!html.includes('Settlement & Escrow Payout Clearance Queue'), 'Customer support must not see settlement clearance');
    assert.ok(!html.includes('Silo & Storage Bay Inventory Levels'), 'Customer support must not see warehouse silos');
  });

  // =========================================================================
  // REQUIREMENT 5: SUPER ADMIN ASSIGNMENT, TOGGLE, AND REMOVAL
  // =========================================================================

  it('Super Admin can assign, toggle status, and remove staff roles', () => {
    const user = {
      userId: 'usr_dynamic_01',
      partyId: 'pty_dynamic_01',
      firstName: 'Yakubu',
      lastName: 'Gowon',
      email: 'yakubu@madox.com',
      phoneNumber: '+2348033333333',
      accountType: 'PERSONAL' as const,
      accountStatus: 'ACTIVE' as const,
      authMethod: 'LOCAL_PASSWORD' as const,
      isEmailVerified: true,
      roles: ['BUYER'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(user as any);

    const party = {
      partyId: 'pty_dynamic_01',
      partyType: 'INDIVIDUAL' as const,
      legalName: 'Yakubu Gowon',
      phoneNumber: '+2348033333333',
      roles: ['BUYER'],
      kycTier: 'TIER_1_BASIC' as const,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(party as any);

    // Initial state: not a staff member
    let assignment = repo.getStaffAssignment(user.userId);
    assert.strictEqual(assignment, undefined, 'Initially no staff assignment');

    // 1. Super Admin assigns staff role
    const assignedUser = repo.assignStaffRole(user.userId, 'FIELD_OFFICER', 'usr_admin', {
      department: 'Agronomy & Field Operations'
    });
    assert.strictEqual(assignedUser.staffAssignment?.role, 'FIELD_OFFICER');
    assert.strictEqual(assignedUser.staffAssignment?.status, 'ACTIVE');

    // Party roles should now include FIELD_OFFICER
    const updatedParty = repo.getParty(user.partyId);
    assert.ok(updatedParty?.roles.includes('FIELD_OFFICER'), 'Party roles must include staff role');

    // Check staff info
    let updatedUser = repo.getUser(user.userId);
    let staffInfo = getStaffRoleInfo(updatedUser);
    assert.strictEqual(staffInfo?.roleCode, 'FIELD_OFFICER');

    // 2. Super Admin toggles to INACTIVE
    const deactivatedUser = repo.updateStaffStatus(user.userId, 'INACTIVE', 'usr_admin');
    assert.strictEqual(deactivatedUser.staffAssignment?.status, 'INACTIVE');

    updatedUser = repo.getUser(user.userId);
    staffInfo = getStaffRoleInfo(updatedUser);
    assert.strictEqual(staffInfo, null, 'Inactive staff must NOT have active staffInfo (sidebar item hidden)');

    // 3. Super Admin removes staff role completely
    const removedUser = repo.removeStaffRole(user.userId, 'usr_admin');
    assert.strictEqual(removedUser.staffAssignment, undefined, 'Staff role removed successfully');

    assignment = repo.getStaffAssignment(user.userId);
    assert.strictEqual(assignment, undefined, 'Staff assignment is deleted');

    const cleanParty = repo.getParty(user.partyId);
    assert.strictEqual(cleanParty?.roles.includes('FIELD_OFFICER'), false, 'Staff role removed from party roles');
  });

  // =========================================================================
  // REQUIREMENT 6: BACKEND ROLE AUTHORIZATION ENFORCEMENT
  // =========================================================================

  it('Backend Authorization: Customer cannot perform staff actions (e.g. create field tasks)', () => {
    assert.throws(() => {
      authzService.enforce(
        { userId: 'usr_cust_01', partyId: 'pty_cust_01', roles: ['BUYER'] as any },
        'manage', 'tasks', { targetOrganizationId: 'org_01' }
      );
    }, (err: any) => {
      return err.message.includes('Access Denied');
    });
  });

  it('Backend Authorization: Transporter cannot record quality test standards', () => {
    assert.throws(() => {
      authzService.enforce(
        { userId: 'usr_lg_01', partyId: 'pty_lg_01', roles: ['TRANSPORTER'] as any },
        'quality.standard.create' as any
      );
    }, (err: any) => {
      return err.message.includes('Access Denied');
    });
  });
});
