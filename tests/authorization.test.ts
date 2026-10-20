import { describe, it, before } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthorizationService, ROLE_REGISTRY } from '../src/services/authorization-service.ts';
import type { AuthorizationContext, TargetResourceContext } from '../src/types/authorization.ts';

describe('MATIP Module 8 — Roles, Permissions & Access Control', () => {
  let repo: MatipRepository;
  let authzService: AuthorizationService;

  before(() => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
  });

  // ============================================================
  // Scenario A: Centralized Role Registry Validation
  // ============================================================
  it('A. should validate the structure and content of the centralized ROLE_REGISTRY', () => {
    assert.ok(ROLE_REGISTRY.MADOX_ADMIN);
    assert.ok(ROLE_REGISTRY.FARMER);
    assert.ok(ROLE_REGISTRY.AGGREGATOR);
    assert.ok(ROLE_REGISTRY.FINANCIER);

    // MADOX_ADMIN has global overrides
    assert.ok(ROLE_REGISTRY.MADOX_ADMIN.defaultPermissions.some(p => p.permission === 'platform.manage'));
    
    // FARMER has self-scoped permissions
    assert.ok(ROLE_REGISTRY.FARMER.defaultPermissions.some(p => p.permission === 'farms.update' && p.defaultScope === 'SELF'));
  });

  // ============================================================
  // Scenario B: Context Building
  // ============================================================
  it('B. should build AuthorizationContext from user data', () => {
    const context = authzService.buildContext('user-1', 'party-1', ['FARMER'], 'org-1');
    assert.strictEqual(context.userId, 'user-1');
    assert.strictEqual(context.partyId, 'party-1');
    assert.deepStrictEqual(context.roles, ['FARMER']);
    assert.strictEqual(context.organizationId, 'org-1');
  });

  // ============================================================
  // Scenario C: Super Admin Access
  // ============================================================
  it('C. should automatically allow MADOX_ADMIN role access to any resource (Global override)', () => {
    const context: AuthorizationContext = { userId: 'admin', partyId: 'pty_admin', roles: ['MADOX_ADMIN'] };
    const decision = authzService.can(context, 'manage', 'platform');
    assert.strictEqual(decision.allowed, true);
    assert.strictEqual(decision.evaluatedScope, 'GLOBAL');
    
    // Even if target context is missing or irrelevant
    const decision2 = authzService.can(context, 'delete', 'users', { targetOrganizationId: 'some_other_org' });
    assert.strictEqual(decision2.allowed, true);
  });

  // ============================================================
  // Scenario D: Deny by Default
  // ============================================================
  it('D. should deny access when user roles lack the required permission', () => {
    const context: AuthorizationContext = { userId: 'farmer', partyId: 'pty_farmer', roles: ['FARMER'] };
    // Farmers cannot execute settlements
    const decision = authzService.can(context, 'execute', 'settlements');
    assert.strictEqual(decision.allowed, false);
    assert.ok(decision.reason?.includes('Missing required permission'));
  });

  // ============================================================
  // Scenario E: SELF Scope Enforcement
  // ============================================================
  it('E. should enforce SELF scope requiring the targetPartyId to match the context partyId', () => {
    const context: AuthorizationContext = { userId: 'farmer', partyId: 'pty_farmer123', roles: ['FARMER'] };
    
    // Attempting to read their own farm
    const decision1 = authzService.can(context, 'read', 'farms', { targetPartyId: 'pty_farmer123' });
    assert.strictEqual(decision1.allowed, true);
    assert.strictEqual(decision1.evaluatedScope, 'SELF');

    // Attempting to read someone else's farm
    const decision2 = authzService.can(context, 'read', 'farms', { targetPartyId: 'pty_other_guy' });
    assert.strictEqual(decision2.allowed, false);
    assert.ok(decision2.reason?.includes('SELF scope violation'));

    // Missing target context
    const decision3 = authzService.can(context, 'read', 'farms');
    assert.strictEqual(decision3.allowed, false);
    assert.ok(decision3.reason?.includes('targetPartyId for evaluation'));
  });

  // ============================================================
  // Scenario F: ORGANIZATION Scope Enforcement
  // ============================================================
  it('F. should enforce ORGANIZATION scope requiring the context and target to share organizationId', () => {
    const context: AuthorizationContext = { userId: 'manager', partyId: 'pty_mgr', roles: ['WAREHOUSEMAN'], organizationId: 'org_madox_warehouse' };
    
    // Attempting to read inventory in their own org
    const decision1 = authzService.can(context, 'read', 'warehouses', { targetOrganizationId: 'org_madox_warehouse' });
    assert.strictEqual(decision1.allowed, true);
    assert.strictEqual(decision1.evaluatedScope, 'ORGANIZATION');

    // Attempting to read inventory in a different org
    const decision2 = authzService.can(context, 'read', 'warehouses', { targetOrganizationId: 'org_other' });
    assert.strictEqual(decision2.allowed, false);
    assert.ok(decision2.reason?.includes('ORGANIZATION scope violation'));
  });

  // ============================================================
  // Scenario G: Enforce Throws Error & Audits Denials
  // ============================================================
  it('G. should throw an error and audit the attempt when enforce() fails', () => {
    const context: AuthorizationContext = { userId: 'user-hacker', partyId: 'pty_hacker', roles: ['FARMER'] };
    
    assert.throws(
      () => authzService.enforce(context, 'delete', 'users'),
      (err: Error) => {
        assert.match(err.message, /Access Denied/);
        return true;
      }
    );

    // Verify audit log
    const auditEntries = repo.getAuditJournal();
    const deniedAudit = auditEntries.find(e => e.recordType === 'AUTH_DENIED' && e.recordId === 'user-hacker');
    assert.ok(deniedAudit, 'Audit journal must record AUTH_DENIED event');
  });

  // ============================================================
  // Scenario H: Multiple Roles Compilation
  // ============================================================
  it('H. should compile permissions from multiple roles to grant access', () => {
    // User is both a Farmer and an Aggregator
    const context: AuthorizationContext = { userId: 'hybrid', partyId: 'pty_hybrid', roles: ['FARMER', 'AGGREGATOR'], organizationId: 'org_agg' };
    
    // As an Aggregator, they can read users within their org
    const decision1 = authzService.can(context, 'read', 'users', { targetOrganizationId: 'org_agg' });
    assert.strictEqual(decision1.allowed, true);
    
    // As a Farmer, they can read their own farm
    const decision2 = authzService.can(context, 'read', 'farms', { targetPartyId: 'pty_hybrid' });
    assert.strictEqual(decision2.allowed, true);
  });
});
