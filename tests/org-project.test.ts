import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { OrganizationService } from '../src/services/organization-service.ts';
import { ProjectService } from '../src/services/project-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 11 — Organization & Project Management', () => {
  const repo = new MatipRepository();
  const orgService = new OrganizationService(repo);
  const projectService = new ProjectService(repo);

  let adminContext: AuthContext;
  let normalContext: AuthContext;
  let createdOrgId: string;
  let createdProjectId: string;

  test('setup test environment', () => {
    adminContext = {
      user: { userId: 'usr_admin', personId: 'per_admin', partyId: 'pty_admin' } as any,
      party: { partyId: 'pty_admin', legalName: 'Platform Admin' } as any,
      session: { token: 'tok_admin', userId: 'usr_admin', partyId: 'pty_admin', roles: ['MADOX_ADMIN'] } as any,
      roles: ['MADOX_ADMIN']
    };

    normalContext = {
      user: { userId: 'usr_normal', personId: 'per_normal', partyId: 'pty_normal' } as any,
      party: { partyId: 'pty_normal', legalName: 'Normal User' } as any,
      session: { token: 'tok_normal', userId: 'usr_normal', partyId: 'pty_normal', roles: ['FARMER'] } as any,
      roles: ['FARMER']
    };
  });

  test('A. should allow platform admin to create an organization', () => {
    const org = orgService.createOrganization({
      partyId: 'pty_new_org',
      displayName: 'AgriCorp',
      orgType: 'AGGREGATOR',
      country: 'Nigeria',
      stateProvince: 'Kano',
      registrationNumber: 'RC123456'
    }, adminContext);

    assert.ok(org.organizationId);
    assert.strictEqual(org.status, 'PENDING');
    createdOrgId = org.organizationId;
  });

  test('B. should prevent normal user from creating an organization', () => {
    assert.throws(() => {
      orgService.createOrganization({
        partyId: 'pty_bad_org',
        orgType: 'COOPERATIVE',
        country: 'Nigeria',
        stateProvince: 'Lagos'
      }, normalContext);
    }, /Access Denied/);
  });

  test('C. should prevent creating duplicate organization (same registration number)', () => {
    assert.throws(() => {
      orgService.createOrganization({
        partyId: 'pty_new_org_2',
        orgType: 'COOPERATIVE',
        country: 'Nigeria',
        stateProvince: 'Kano',
        registrationNumber: 'RC123456' // Duplicate
      }, adminContext);
    }, /An organization with this identity or registration number already exists/);
  });

  test('D. should allow platform admin to update organization status to ACTIVE', () => {
    const org = orgService.updateOrganizationStatus(createdOrgId, 'ACTIVE', adminContext);
    assert.strictEqual(org.status, 'ACTIVE');
  });

  test('E. should allow admin to create a project within the organization', () => {
    // Inject the organization into admin's context for testing authorization bounds if needed
    // The admin has MADOX_ADMIN so they bypass the org-level check
    const project = projectService.createProject(createdOrgId, {
      projectCode: 'KANO-01',
      projectName: 'Kano Maize Aggregation',
      projectType: 'AGGREGATION',
      startDate: '2026-01-01',
      targetBudget: 5000000,
      currency: 'NGN',
      geography: { state: 'Kano' }
    }, adminContext);

    assert.ok(project.projectId);
    assert.strictEqual(project.status, 'DRAFT');
    createdProjectId = project.projectId;
  });

  test('F. should prevent creating duplicate project code in the same organization', () => {
    assert.throws(() => {
      projectService.createProject(createdOrgId, {
        projectCode: 'KANO-01',
        projectName: 'Another Kano Project',
        startDate: '2026-02-01',
        targetBudget: 100000,
        currency: 'NGN'
      }, adminContext);
    }, /A project with code 'KANO-01' already exists in this organization/);
  });

  test('G. should allow admin to update project status', () => {
    const project = projectService.updateProjectStatus(createdProjectId, 'ACTIVE', adminContext);
    assert.strictEqual(project.status, 'ACTIVE');
  });

  test('H. should fetch project dashboard context and respect cross-organization barriers', () => {
    const p = projectService.getProject(createdProjectId, adminContext);
    assert.strictEqual(p.projectCode, 'KANO-01');

    assert.throws(() => {
      projectService.getProject(createdProjectId, normalContext);
    }, /Access Denied/);
  });
});
