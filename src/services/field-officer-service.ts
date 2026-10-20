import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { FieldOfficer, FieldAssignment, FieldTask, FieldVisit, FieldSubmission } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class FieldOfficerService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // FIELD OFFICER MANAGEMENT
  // =====================================

  public registerFieldOfficer(
    data: Omit<FieldOfficer, 'officerId' | 'status' | 'createdAt' | 'updatedAt'>,
    context: AuthContext
  ): FieldOfficer {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'users', { targetOrganizationId: data.assignedOrganizationId }
    );

    const officer: FieldOfficer = {
      ...data,
      officerId: `fo_${randomUUID().split('-')[0]}`,
      status: 'ONBOARDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveFieldOfficer(officer);
    this.repository.recordAudit('FieldOfficer', officer.officerId, { action: 'CREATED', performedBy: context.user.userId });
    return officer;
  }

  // =====================================
  // ASSIGNMENT MANAGEMENT
  // =====================================

  public createAssignment(
    data: Omit<FieldAssignment, 'assignmentId' | 'status' | 'createdAt' | 'updatedAt' | 'assignedByUserId'>,
    context: AuthContext
  ): FieldAssignment {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: data.organizationId, targetProjectId: data.projectId }
    );

    const assignment: FieldAssignment = {
      ...data,
      assignmentId: `fao_${randomUUID().split('-')[0]}`,
      status: 'ASSIGNED',
      assignedByUserId: context.user.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveFieldAssignment(assignment);
    this.repository.recordAudit('FieldAssignment', assignment.assignmentId, { action: 'CREATED', performedBy: context.user.userId });
    return assignment;
  }

  // =====================================
  // TASK MANAGEMENT
  // =====================================

  public createTask(
    orgId: string,
    data: Omit<FieldTask, 'taskId' | 'status' | 'createdAt' | 'updatedAt' | 'assignedByUserId'>,
    context: AuthContext
  ): FieldTask {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: orgId, targetProjectId: data.projectId }
    );

    const task: FieldTask = {
      ...data,
      taskId: `tsk_${randomUUID().split('-')[0]}`,
      status: 'PENDING',
      assignedByUserId: context.user.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveFieldTask(task);
    this.repository.recordAudit('FieldTask', task.taskId, { action: 'CREATED', performedBy: context.user.userId });
    return task;
  }

  // =====================================
  // VISIT MANAGEMENT
  // =====================================

  public scheduleVisit(
    orgId: string,
    data: Omit<FieldVisit, 'visitId' | 'status' | 'startedAt' | 'completedAt' | 'createdAt' | 'updatedAt'>,
    context: AuthContext
  ): FieldVisit {
    if (context.roles.includes('FIELD_OFFICER') && !context.roles.includes('MADOX_ADMIN')) {
      this.authService.enforce(
        { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
        'create', 'farms', { targetOrganizationId: orgId }
      );
    } else {
      this.authService.enforce(
        { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
        'manage', 'projects', { targetOrganizationId: orgId, targetProjectId: data.projectId }
      );
    }

    const resolvedOfficerId =
      data.officerId ||
      this.repository.getFieldOfficerByUser(context.user.userId)?.officerId ||
      `fo_${context.user.userId}`;

    const visit: FieldVisit = {
      ...data,
      officerId: resolvedOfficerId,
      visitId: `vis_${randomUUID().split('-')[0]}`,
      status: 'SCHEDULED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveFieldVisit(visit);
    this.repository.recordAudit('FieldVisit', visit.visitId, { action: 'SCHEDULED', performedBy: context.user.userId });
    return visit;
  }

  // =====================================
  // SUBMISSION & REVIEW
  // =====================================

  public submitFieldData(
    data: Omit<FieldSubmission, 'submissionId' | 'status' | 'reviewerUserId' | 'rejectionReason' | 'createdAt' | 'updatedAt'>,
    context: AuthContext
  ): FieldSubmission {
    // A field officer submits their own data. They must at least have 'read' on projects in the org, 
    // or we check if they are the assigned officer.
    if (data.officerId !== `fo_${context.user.userId}` && data.officerId !== context.user.partyId) {
      // In a real app we'd map userId to officerId more cleanly. Let's assume the officerId is derived from the user.
      // But let's just use enforce.
      this.authService.enforce(
        { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
        'read', 'projects' 
      );
    }

    const sub: FieldSubmission = {
      ...data,
      submissionId: `sub_${randomUUID().split('-')[0]}`,
      status: 'SUBMITTED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveFieldSubmission(sub);

    // If linked to a visit, update visit status
    const visit = this.repository.getFieldVisit(sub.visitId);
    if (visit) {
      visit.status = 'SUBMITTED';
      this.repository.saveFieldVisit(visit);
    }

    this.repository.recordAudit('FieldSubmission', sub.submissionId, { action: 'SUBMITTED', performedBy: context.user.userId });
    return sub;
  }

  public reviewSubmission(
    submissionId: string,
    orgId: string,
    status: 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED',
    rejectionReason: string | undefined,
    context: AuthContext
  ): FieldSubmission {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: orgId } // Requires manager/supervisor rights
    );

    const sub = this.repository.getFieldSubmission(submissionId);
    if (!sub) throw new Error('Submission not found');

    sub.status = status;
    sub.reviewerUserId = context.user.userId;
    sub.rejectionReason = rejectionReason;
    sub.updatedAt = new Date().toISOString();

    this.repository.saveFieldSubmission(sub);
    this.repository.recordAudit('FieldSubmission', sub.submissionId, { action: 'REVIEWED', status, performedBy: context.user.userId });
    return sub;
  }
}
