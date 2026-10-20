import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AdminService } from '../src/services/admin-service.ts';
import type { UserAccount, SessionToken, AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 10 — Platform Administration', () => {
  const repo = new MatipRepository();
  const adminService = new AdminService(repo);

  let platformAdmin: UserAccount;
  let adminSession: SessionToken;
  let adminContext: AuthContext;

  let normalUser: UserAccount;
  let normalSession: SessionToken;
  let normalContext: AuthContext;

  test('setup test environment', () => {
    // 1. Create Platform Admin
    platformAdmin = {
      userId: 'usr_admin',
      email: 'sysadmin@test.com',
      phoneNumber: '+234000000010',
      passwordHash: 'hash',
      salt: 'salt',
      firstName: 'System',
      lastName: 'Admin',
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
    repo.saveUser(platformAdmin);

    repo.saveParty({
      partyId: 'pty_admin',
      partyType: 'INDIVIDUAL',
      legalName: 'System Admin',
      phoneNumber: '+234000000010',
      kycTier: 'TIER_2_GOVT_ID',
      roles: ['MADOX_ADMIN'],
      settlementAccount: { channel: 'BANK_TRANSFER', accountNumber: '123', bankOrNetworkCode: '033', accountName: 'Admin' },
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    adminSession = {
      token: 'tok_admin',
      userId: platformAdmin.userId,
      partyId: platformAdmin.partyId,
      roles: ['MADOX_ADMIN'],
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString()
    };

    adminContext = {
      user: platformAdmin,
      party: repo.getParty(platformAdmin.partyId)!,
      session: adminSession,
      roles: adminSession.roles
    };

    // 2. Create Normal User
    normalUser = {
      ...platformAdmin,
      userId: 'usr_normal',
      partyId: 'pty_normal',
      personId: 'per_normal',
      email: 'normal@test.com',
      roles: ['FARMER']
    } as unknown as UserAccount;
    repo.saveUser(normalUser);

    repo.saveParty({
      ...repo.getParty('pty_admin')!,
      partyId: 'pty_normal',
      roles: ['FARMER']
    });

    normalSession = {
      ...adminSession,
      token: 'tok_normal',
      userId: normalUser.userId,
      partyId: normalUser.partyId,
      roles: ['FARMER']
    };

    normalContext = {
      user: normalUser,
      party: repo.getParty(normalUser.partyId)!,
      session: normalSession,
      roles: normalSession.roles
    };

    // Generate some audit logs
    repo.recordAudit('Platform', 'sys', { event: 'Startup' });
    repo.recordAudit('User', 'usr_normal', { event: 'Login' });
  });

  test('A. should allow platform admin to list all users', () => {
    const result = adminService.searchUsers('', 1, 10, adminContext);
    assert.strictEqual(result.users.length, 2);
    assert.strictEqual(result.users.some((u: any) => u.userId === 'usr_normal'), true);
  });

  test('B. should deny normal user from listing all users', () => {
    assert.throws(() => {
      adminService.searchUsers('', 1, 10, normalContext);
    }, /Access Denied/);
  });

  test('C. should allow platform admin to update user roles', () => {
    const updatedRoles = adminService.updateUserRoles('usr_normal', ['FARMER', 'AGGREGATOR'], adminContext);
    assert.deepStrictEqual(updatedRoles, ['FARMER', 'AGGREGATOR']);
    
    const u = adminService.getUserDetails('usr_normal', adminContext);
    assert.deepStrictEqual(u.roles, ['FARMER', 'AGGREGATOR']);
  });

  test('D. should protect MADOX_ADMIN role assignment', () => {
    assert.throws(() => {
      adminService.updateUserRoles('usr_normal', ['MADOX_ADMIN'], normalContext);
    }, /Access Denied/);
  });

  test('E. should prevent removing the last platform administrator', () => {
    assert.throws(() => {
      adminService.updateUserRoles('usr_admin', ['FARMER'], adminContext);
    }, /Cannot remove the last platform administrator/);
  });

  test('F. should allow admin to read audit journal', () => {
    const logs = adminService.getAuditLogs(10, adminContext);
    assert.ok(logs.length >= 2);
  });

  test('G. should deny normal user from reading audit journal', () => {
    assert.throws(() => {
      adminService.getAuditLogs(10, normalContext);
    }, /Access Denied/);
  });

  test('H. should return system health metrics for platform admin', () => {
    const health = adminService.getSystemHealth(adminContext);
    assert.strictEqual(health.status, 'OPERATIONAL');
    assert.ok(health.database.usersCount >= 2);
  });
});
