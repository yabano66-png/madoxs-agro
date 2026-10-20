import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { Project } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class ProjectService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  public createProject(
    organizationId: string,
    data: Omit<Project, 'projectId' | 'organizationId' | 'status' | 'createdAt' | 'updatedAt' | 'createdBy'>,
    context: AuthContext
  ): Project {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: organizationId }
    );

    const existing = this.repository.getAllProjects();
    if (existing.some(p => p.organizationId === organizationId && p.projectCode === data.projectCode)) {
      throw new Error(`A project with code '${data.projectCode}' already exists in this organization.`);
    }

    const project: Project = {
      projectId: `proj_${randomUUID().split('-')[0]}`,
      organizationId,
      projectCode: data.projectCode,
      projectName: data.projectName,
      projectType: data.projectType,
      description: data.description,
      startDate: data.startDate,
      endDate: data.endDate,
      targetBudget: data.targetBudget,
      currency: data.currency,
      geography: data.geography,
      managerId: data.managerId,
      configuration: data.configuration,
      status: 'DRAFT',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: context.user.userId
    };

    this.repository.saveProject(project);

    this.repository.recordAudit('Project', project.projectId, {
      action: 'CREATED',
      performedBy: context.user.userId
    });

    return project;
  }

  public updateProjectStatus(projectId: string, status: Project['status'], context: AuthContext): Project {
    const project = this.repository.getProject(projectId);
    if (!project) throw new Error(`Project '${projectId}' not found.`);

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: project.organizationId, targetProjectId: projectId }
    );

    const oldStatus = project.status;
    project.status = status;
    project.updatedAt = new Date().toISOString();
    project.updatedBy = context.user.userId;

    // We can't really update the project in the mock DB if we don't have a saveProject method that replaces it,
    // but saveProject in in-memory-store uses a map, so it overrides.
    this.repository.saveProject(project);

    this.repository.recordAudit('Project', project.projectId, {
      action: 'STATUS_CHANGED',
      oldStatus,
      newStatus: status,
      performedBy: context.user.userId
    });

    return project;
  }

  public getProject(projectId: string, context: AuthContext): Project {
    const project = this.repository.getProject(projectId);
    if (!project) throw new Error(`Project '${projectId}' not found.`);

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'projects', { targetOrganizationId: project.organizationId, targetProjectId: projectId }
    );

    return project;
  }

  public listOrganizationProjects(organizationId: string, context: AuthContext): Project[] {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'projects', { targetOrganizationId: organizationId }
    );

    const all = this.repository.getAllProjects();
    return all.filter(p => p.organizationId === organizationId);
  }
}
