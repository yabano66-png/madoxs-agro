import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { FieldObservation, FieldMeasurement, FieldVisit, FieldSubmission, FieldTask } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class FieldOperationsService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // VISIT LIFECYCLE
  // =====================================

  public startVisit(visitId: string, context: AuthContext): FieldVisit {
    const visit = this.repository.getFieldVisit(visitId);
    if (!visit) throw new Error('Visit not found.');

    // Only assigned officer or admin can start
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'projects' // simplified for mock
    );

    visit.status = 'STARTED';
    visit.startedAt = new Date().toISOString();
    visit.updatedAt = new Date().toISOString();

    this.repository.saveFieldVisit(visit);
    
    if (visit.taskId) {
      const task = this.repository.getFieldTask(visit.taskId);
      if (task && task.status === 'PENDING') {
        task.status = 'IN_PROGRESS';
        this.repository.saveFieldTask(task);
      }
    }

    return visit;
  }

  public completeVisit(visitId: string, context: AuthContext): FieldVisit {
    const visit = this.repository.getFieldVisit(visitId);
    if (!visit) throw new Error('Visit not found.');

    visit.status = 'COMPLETED';
    visit.completedAt = new Date().toISOString();
    visit.updatedAt = new Date().toISOString();

    this.repository.saveFieldVisit(visit);

    if (visit.taskId) {
      const task = this.repository.getFieldTask(visit.taskId);
      if (task) {
        task.status = 'COMPLETED';
        this.repository.saveFieldTask(task);
      }
    }

    return visit;
  }

  // =====================================
  // OBSERVATIONS & MEASUREMENTS
  // =====================================

  public recordObservation(
    visitId: string,
    data: Omit<FieldObservation, 'observationId' | 'visitId' | 'createdAt'>,
    context: AuthContext
  ): FieldObservation {
    const visit = this.repository.getFieldVisit(visitId);
    if (!visit) throw new Error('Visit not found.');

    const obs: FieldObservation = {
      ...data,
      observationId: `obs_${randomUUID().split('-')[0]}`,
      visitId,
      createdAt: new Date().toISOString()
    };

    this.repository.saveFieldObservation(obs);
    return obs;
  }

  public recordMeasurement(
    visitId: string,
    data: Omit<FieldMeasurement, 'measurementId' | 'visitId' | 'createdAt'>,
    context: AuthContext
  ): FieldMeasurement {
    const visit = this.repository.getFieldVisit(visitId);
    if (!visit) throw new Error('Visit not found.');

    const meas: FieldMeasurement = {
      ...data,
      measurementId: `mea_${randomUUID().split('-')[0]}`,
      visitId,
      createdAt: new Date().toISOString()
    };

    this.repository.saveFieldMeasurement(meas);
    return meas;
  }

  // =====================================
  // SUBMISSION REVIEW & WORKFLOW
  // =====================================

  public reviewSubmission(
    submissionId: string,
    decision: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED',
    notes: string,
    context: AuthContext
  ): FieldSubmission {
    const submission = this.repository.getFieldSubmission(submissionId);
    if (!submission) throw new Error('Submission not found.');

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects' // Only supervisors/admins
    );

    submission.status = decision;
    submission.reviewerUserId = context.user.userId;
    submission.reviewNotes = notes;
    submission.updatedAt = new Date().toISOString();

    this.repository.saveFieldSubmission(submission);

    // If linked to a visit, update visit status
    const visit = this.repository.getFieldVisit(submission.visitId);
    if (visit) {
      visit.status = decision;
      this.repository.saveFieldVisit(visit);
    }

    return submission;
  }
}
