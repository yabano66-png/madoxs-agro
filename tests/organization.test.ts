import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { OrganizationService } from '../src/services/organization-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import type { UserAccount, SessionToken, AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { Organization, OrganizationMember } from '../src/types/entities.ts';

describe('MATIP Module 9 — Organizations, Profiles & Membership', () => {
  const repo = new MatipRepository();
  const orgService = new OrganizationService(repo);
  const authzService = new AuthorizationService(repo);

  let adminUser: UserAccount;
  let adminSession: SessionToken;
  let adminContext: AuthContext;

  let memberUser: UserAccount;
  let memberSession: SessionToken;
  let memberContext: AuthContext;

  let testOrg: Organization;

  test('setup test environment', () => {
    // 1. Create Admin
    adminUser = {
      userId: 'usr_admin',
      email: 'admin@test.com',
      phoneNumber: '+234000000001',
      passwordHash: 'hash',
      salt: 'salt',
      firstName: 'Admin',
      lastName: 'User',
      country: 'Nigeria',
      state: 'FCT',
      city: 'Abuja',
      partyId: 'pty_admin',
      personId: 'per_admin',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(adminUser);

    repo.saveParty({
      partyId: 'pty_admin',
      partyType: 'INDIVIDUAL',
      legalName: 'Admin User',
      phoneNumber: '+234000000001',
      kycTier: 'TIER_2_GOVT_ID',
      roles: ['MADOX_ADMIN'],
      settlementAccount: { channel: 'BANK_TRANSFER', accountNumber: '123', bankOrNetworkCode: '033', accountName: 'Admin' },
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    testOrg = {
      organizationId: 'org_test_1',
      partyId: 'pty_org_1',
      orgType: 'AGRIBUSINESS',
      legalName: 'Test Agribusiness Ltd',
      country: 'Nigeria',
      stateProvince: 'Kano',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as unknown as Organization;
    repo.saveOrganization(testOrg);

    const adminMem: OrganizationMember = {
      membershipId: 'mem_admin_1',
      organizationId: testOrg.organizationId,
      personId: adminUser.personId,
      membershipRole: 'EXECUTIVE',
      sharesOrPatronageUnits: 1,
      joinedDate: new Date().toISOString(),
      status: 'ACTIVE',
      isActive: true,
      createdAt: new Date().toISOString()
    };
    repo.saveOrgMember(adminMem);

    adminSession = {
      token: 'tok_admin',
      userId: adminUser.userId,
      partyId: adminUser.partyId,
      roles: ['MADOX_ADMIN'],
      activeOrganizationId: testOrg.organizationId,
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString()
    };

    adminContext = {
      user: adminUser,
      party: repo.getParty(adminUser.partyId)!,
      session: adminSession,
      roles: adminSession.roles,
      organization: testOrg,
      membership: adminMem
    };

    // 2. Create Member
    memberUser = {
      ...adminUser,
      userId: 'usr_mem',
      partyId: 'pty_mem',
      personId: 'per_mem',
      email: 'mem@test.com',
      roles: ['FARMER']
    } as unknown as UserAccount;
    repo.saveUser(memberUser);

    repo.saveParty({
      ...repo.getParty('pty_admin')!,
      partyId: 'pty_mem',
      roles: ['FARMER']
    });

    const memMem: OrganizationMember = {
      membershipId: 'mem_user_1',
      organizationId: testOrg.organizationId,
      personId: memberUser.personId,
      membershipRole: 'MEMBER_FARMER',
      sharesOrPatronageUnits: 1,
      joinedDate: new Date().toISOString(),
      status: 'ACTIVE',
      isActive: true,
      createdAt: new Date().toISOString()
    };
    repo.saveOrgMember(memMem);

    memberSession = {
      ...adminSession,
      token: 'tok_mem',
      userId: memberUser.userId,
      partyId: memberUser.partyId,
      roles: ['FARMER']
    };

    memberContext = {
      user: memberUser,
      party: repo.getParty(memberUser.partyId)!,
      session: memberSession,
      roles: memberSession.roles,
      organization: testOrg,
      membership: memMem
    };
  });

  test('A. should allow authorized user to view organization profile', () => {
    const profile = orgService.getOrganizationProfile(testOrg.organizationId, adminContext);
    assert.strictEqual(profile.organizationId, testOrg.organizationId);
    assert.strictEqual(profile.orgType, 'AGRIBUSINESS');
    assert.strictEqual(profile.activeMembersCount, 2);
  });

  test('B. should deny viewing organization profile if user lacks permission', () => {
    // memberUser with FARMER role doesn't have read org permissions by default unless scoped to SELF
    // Wait, let's see if FARMER can read their own organization.
    // In Module 8, what permissions does FARMER have?
    // Let's test the error throwing mechanism explicitly for an unrelated user.
    const unrelatedContext = {
      ...memberContext,
      organization: undefined,
      membership: undefined,
      session: { ...memberSession, activeOrganizationId: undefined }
    };
    
    assert.throws(() => {
      orgService.getOrganizationProfile(testOrg.organizationId, unrelatedContext);
    }, /Access Denied/);
  });

  test('C. should allow admin to list organization members', () => {
    const members = orgService.listOrganizationMembers(testOrg.organizationId, adminContext);
    assert.strictEqual(members.length, 2);
    assert.strictEqual(members[0].role, 'EXECUTIVE');
  });

  test('D. should allow admin to update member status', () => {
    const updated = orgService.updateMemberStatus(testOrg.organizationId, 'mem_user_1', 'SUSPENDED', adminContext);
    assert.strictEqual(updated.status, 'SUSPENDED');
    
    const members = orgService.listOrganizationMembers(testOrg.organizationId, adminContext);
    const m = members.find(x => x.membershipId === 'mem_user_1');
    assert.strictEqual(m!.status, 'SUSPENDED');
  });

  test('E. should deny non-admin from updating member status', () => {
    assert.throws(() => {
      orgService.updateMemberStatus(testOrg.organizationId, 'mem_admin_1', 'SUSPENDED', memberContext);
    }, /Access Denied/);
  });

  test('F. should prevent admin from removing themselves', () => {
    assert.throws(() => {
      orgService.updateMemberStatus(testOrg.organizationId, 'mem_admin_1', 'REMOVED', adminContext);
    }, /cannot remove yourself/);
  });

  test('G. should assign project access to a member', () => {
    repo.saveProject({
      projectId: 'proj_1',
      organizationId: testOrg.organizationId,
      projectCode: 'P1',
      projectName: 'Project 1',
      startDate: new Date().toISOString(),
      targetBudget: 1000,
      currency: 'NGN',
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    });

    const pm = orgService.assignProjectAccess('proj_1', memberUser.personId!, 'FIELD_OFFICER', adminContext);
    assert.strictEqual(pm.projectId, 'proj_1');
    assert.strictEqual(pm.assignedRole, 'FIELD_OFFICER');
    assert.strictEqual(pm.status, 'ACTIVE');

    const projectMembers = repo.getProjectMembers('proj_1');
    assert.strictEqual(projectMembers.length, 1);
  });
});
