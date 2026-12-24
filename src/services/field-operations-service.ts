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

  /**
   * Derive the concrete organization that owns a field visit / submission from its
   * linked records. Organization-scoped permissions must be evaluated against this
   * target (never silently granted when the target is omitted).
   */
  private resolveFieldTargetOrganizationId(input: {
    projectId?: string;
    farmId?: string;
    cropCycleId?: string;
    participantId?: string;
    taskId?: string;
    officerId?: string;
  }): string | undefined {
    const orgFromProject = (projectId?: string): string | undefined =>
      projectId ? this.repository.getProject(projectId)?.organizationId : undefined;

    let organizationId = orgFromProject(input.projectId);
    if (!organizationId && input.cropCycleId) {
      const cycle = this.repository.getCropCycle(input.cropCycleId);
      organizationId = cycle?.organizationId || orgFromProject(cycle?.projectId);
    }
    if (!organizationId && input.farmId) {
      const farm = this.repository.getFarm(input.farmId);
      organizationId = farm?.organizationId || orgFromProject(farm?.projectId);
    }
    if (!organizationId && input.taskId) {
      const task = this.repository.getFieldTask(input.taskId);
      if (task) {
        organizationId = orgFromProject(task.projectId);
        if (!organizationId && task.cropCycleId) {
          const cycle = this.repository.getCropCycle(task.cropCycleId);
          organizationId = cycle?.organizationId || orgFromProject(cycle?.projectId);
        }
        if (!organizationId && task.farmId) {
          const farm = this.repository.getFarm(task.farmId);
          organizationId = farm?.organizationId || orgFromProject(farm?.projectId);
        }
      }
    }
    if (!organizationId && input.participantId) {
      organizationId = this.repository.getParticipant(input.participantId)?.primaryOrganizationId;
    }
    if (!organizationId && input.officerId) {
      const officer =
        this.repository.getFieldOfficer(input.officerId) ||
        this.repository.getFieldOfficerByUser(input.officerId);
      organizationId = officer?.assignedOrganizationId;
    }
    return organizationId;
  }

  private toAuthorizationContext(context: AuthContext) {
    return {
      userId: context.user.userId,
      partyId: context.user.partyId,
      roles: context.roles,
      organizationId: context.organization?.organizationId
    };
  }

  public startVisit(visitId: string, context: AuthContext): FieldVisit {
    const visit = this.repository.getFieldVisit(visitId);
    if (!visit) throw new Error('Visit not found.');

    // Only assigned officer or admin can start; evaluate ORGANIZATION/ASSIGNED scope
    // against the visit's concrete organization/project/assignee target.
    const targetOrganizationId =
      this.resolveFieldTargetOrganizationId(visit) ||
      context.organization?.organizationId ||
      context.user.organizationId;
    this.authService.enforce(
      this.toAuthorizationContext(context),
      'read',
      'projects',
      {
        targetOrganizationId,
        targetProjectId: visit.projectId,
        targetAssignedIds: [visit.officerId, context.user.userId, context.user.partyId]
      }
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

    const visit = submission.visitId ? this.repository.getFieldVisit(submission.visitId) : undefined;
    const targetOrganizationId =
      this.resolveFieldTargetOrganizationId({
        projectId: submission.projectId || visit?.projectId,
        farmId: visit?.farmId,
        cropCycleId: visit?.cropCycleId,
        participantId: visit?.participantId,
        taskId: visit?.taskId,
        officerId: submission.officerId
      }) || context.organization?.organizationId;
    this.authService.enforce(
      this.toAuthorizationContext(context),
      'manage',
      'projects',
      {
        targetOrganizationId,
        targetProjectId: submission.projectId || visit?.projectId
      }
    );

    submission.status = decision;
    submission.reviewerUserId = context.user.userId;
    submission.reviewNotes = notes;
    submission.updatedAt = new Date().toISOString();

    this.repository.saveFieldSubmission(submission);

    // If linked to a visit, update visit status
    if (visit) {
      visit.status = decision;
      this.repository.saveFieldVisit(visit);
    }

    return submission;
  }
}
