import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { FieldOfficerService } from '../src/services/field-officer-service.ts';
import { FieldOperationsService } from '../src/services/field-operations-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 16 — Field Operations & Monitoring', () => {
  const repo = new MatipRepository();
  const fieldOfficerService = new FieldOfficerService(repo);
  const fieldOpsService = new FieldOperationsService(repo);

  let adminContext: AuthContext;
  let visitId: string;
  let taskId: string;

  test('setup test environment', () => {
    adminContext = {
      user: { userId: 'usr_admin', personId: 'per_admin', partyId: 'pty_admin' } as any,
      party: { partyId: 'pty_admin', legalName: 'Platform Admin' } as any,
      session: { token: 'tok_admin', userId: 'usr_admin', partyId: 'pty_admin', roles: ['MADOX_ADMIN'] } as any,
      roles: ['MADOX_ADMIN'],
      organization: { organizationId: 'org_main', role: 'EXECUTIVE' } as any
    };

    const task = fieldOfficerService.createTask('org_main', {
      taskType: 'CROP_MONITORING',
      officerId: 'fo_123',
      priority: 'HIGH',
      evidenceRequired: true
    }, adminContext);
    taskId = task.taskId;

    const visit = fieldOfficerService.scheduleVisit('org_main', {
      officerId: 'fo_123',
      taskId: taskId,
      visitPurpose: 'Routine crop monitoring'
    }, adminContext);
    visitId = visit.visitId;
  });

  test('A. should allow authorized user to start a visit', () => {
    const visit = fieldOpsService.startVisit(visitId, adminContext);
    assert.strictEqual(visit.status, 'STARTED');
    assert.ok(visit.startedAt);

    // Verify task status also updated
    const task = repo.getFieldTask(taskId);
    assert.strictEqual(task?.status, 'IN_PROGRESS');
  });

  test('B. should allow recording field observations during a visit', () => {
    const obs = fieldOpsService.recordObservation(visitId, {
      observationType: 'PEST_DISEASE',
      severity: 'HIGH',
      description: 'Fall armyworm detected on 20% of plants'
    }, adminContext);

    assert.ok(obs.observationId);
    
    const observations = repo.getObservationsForVisit(visitId);
    assert.strictEqual(observations.length, 1);
    assert.strictEqual(observations[0].severity, 'HIGH');
  });

  test('C. should allow recording field measurements during a visit', () => {
    const meas = fieldOpsService.recordMeasurement(visitId, {
      metricType: 'PLANT_COUNT',
      value: 45000,
      unit: 'plants/ha'
    }, adminContext);

    assert.ok(meas.measurementId);
    
    const measurements = repo.getMeasurementsForVisit(visitId);
    assert.strictEqual(measurements.length, 1);
    assert.strictEqual(measurements[0].value, 45000);
  });

  test('D. should complete a visit and linked task', () => {
    const visit = fieldOpsService.completeVisit(visitId, adminContext);
    assert.strictEqual(visit.status, 'COMPLETED');
    assert.ok(visit.completedAt);

    const task = repo.getFieldTask(taskId);
    assert.strictEqual(task?.status, 'COMPLETED');
  });

  test('E. should allow supervisor to review and approve a submission/visit', () => {
    // For this module, we'll just review a submission. Let's mock a submission first.
    repo.saveFieldSubmission({
      submissionId: 'sub_123',
      visitId,
      officerId: 'fo_123',
      submissionType: 'CROP_MONITORING',
      status: 'SUBMITTED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const reviewed = fieldOpsService.reviewSubmission('sub_123', 'APPROVED', 'Looks good', adminContext);
    assert.strictEqual(reviewed.status, 'APPROVED');
    assert.strictEqual(reviewed.reviewerUserId, 'usr_admin');

    // Also updates the visit status
    const visit = repo.getFieldVisit(visitId);
    assert.strictEqual(visit?.status, 'APPROVED');
  });
});
