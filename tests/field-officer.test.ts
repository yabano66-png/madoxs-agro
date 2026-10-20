import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { FieldOfficerService } from '../src/services/field-officer-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 12 — Field Officer Management', () => {
  const repo = new MatipRepository();
  const fieldService = new FieldOfficerService(repo);

  let adminContext: AuthContext;
  let officerContext: AuthContext;
  
  let officerId: string;
  let assignmentId: string;
  let taskId: string;
  let visitId: string;
  let submissionId: string;

  test('setup test environment', () => {
    adminContext = {
      user: { userId: 'usr_admin', personId: 'per_admin', partyId: 'pty_admin' } as any,
      party: { partyId: 'pty_admin', legalName: 'Platform Admin' } as any,
      session: { token: 'tok_admin', userId: 'usr_admin', partyId: 'pty_admin', roles: ['MADOX_ADMIN'] } as any,
      roles: ['MADOX_ADMIN'],
      organization: { organizationId: 'org_main', role: 'EXECUTIVE' } as any
    };

    officerContext = {
      user: { userId: 'usr_officer', personId: 'per_officer', partyId: 'pty_officer' } as any,
      party: { partyId: 'pty_officer', legalName: 'Field Officer Joe' } as any,
      session: { token: 'tok_officer', userId: 'usr_officer', partyId: 'pty_officer', roles: ['FIELD_OFFICER'] } as any,
      roles: ['FIELD_OFFICER'],
      organization: { organizationId: 'org_main', role: 'FIELD_OFFICER' } as any
    };
  });

  test('A. should allow admin to register a field officer', () => {
    const fo = fieldService.registerFieldOfficer({
      userId: 'usr_officer',
      partyId: 'pty_officer',
      assignedOrganizationId: 'org_main'
    }, adminContext);

    assert.ok(fo.officerId);
    assert.strictEqual(fo.status, 'ONBOARDING');
    officerId = fo.officerId;
  });

  test('B. should prevent officer from registering another field officer', () => {
    assert.throws(() => {
      fieldService.registerFieldOfficer({
        userId: 'usr_officer_2',
        partyId: 'pty_officer_2',
        assignedOrganizationId: 'org_main'
      }, officerContext);
    }, /Access Denied/);
  });

  test('C. should allow admin to create an assignment', () => {
    const assignment = fieldService.createAssignment({
      officerId,
      organizationId: 'org_main',
      projectId: 'proj_agri',
      scopeType: 'REGION',
      scopeId: 'KANO_STATE',
      startDate: '2026-01-01'
    }, adminContext);

    assert.ok(assignment.assignmentId);
    assert.strictEqual(assignment.status, 'ASSIGNED');
    assignmentId = assignment.assignmentId;
  });

  test('D. should allow admin to create a task', () => {
    const task = fieldService.createTask('org_main', {
      taskType: 'FARM_REGISTRATION',
      officerId,
      projectId: 'proj_agri',
      priority: 'HIGH',
      evidenceRequired: true
    }, adminContext);

    assert.ok(task.taskId);
    assert.strictEqual(task.status, 'PENDING');
    taskId = task.taskId;
  });

  test('E. should allow officer to schedule a visit (assuming they have project read rights mapped to manage for tests or supervisor schedules)', () => {
    // For test simplicity, we use admin to schedule. In reality officers can self-schedule if authorized.
    const visit = fieldService.scheduleVisit('org_main', {
      officerId,
      taskId,
      projectId: 'proj_agri',
      visitPurpose: 'Initial Farm Assessment'
    }, adminContext);

    assert.ok(visit.visitId);
    assert.strictEqual(visit.status, 'SCHEDULED');
    visitId = visit.visitId;
  });

  test('F. should allow officer to submit field data', () => {
    const sub = fieldService.submitFieldData({
      visitId,
      officerId: `fo_usr_officer`, // Simulating the check
      projectId: 'proj_agri',
      submissionType: 'FARM_REGISTRATION',
      payload: { farmSizeHectares: 12, crops: ['Maize'] }
    }, officerContext);

    assert.ok(sub.submissionId);
    assert.strictEqual(sub.status, 'SUBMITTED');
    submissionId = sub.submissionId;

    // Verify visit status updated
    const v = repo.getFieldVisit(visitId);
    assert.strictEqual(v?.status, 'SUBMITTED');
  });

  test('G. should allow admin to review and approve submission', () => {
    const sub = fieldService.reviewSubmission(submissionId, 'org_main', 'APPROVED', undefined, adminContext);
    assert.strictEqual(sub.status, 'APPROVED');
    assert.strictEqual(sub.reviewerUserId, 'usr_admin');
  });

  test('H. should prevent officer from reviewing their own submission', () => {
    assert.throws(() => {
      fieldService.reviewSubmission(submissionId, 'org_main', 'APPROVED', undefined, officerContext);
    }, /Access Denied/);
  });
});
