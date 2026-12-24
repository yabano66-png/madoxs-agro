import { MatipRepository } from '../database/in-memory-store.ts';
import type { Organization, OrganizationMember, Project, ProjectMember, RoleCode, UserAccount } from '../types/entities.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';

export class OrganizationService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  /**
   * Lists organizations visible to the caller. Non-admin callers only see their own
   * organization(s); every candidate is authorized through the central RBAC engine.
   */
  public listOrganizations(context: AuthContext): Array<Record<string, any>> {
    if (!context?.user?.userId) {
      throw new Error('Authentication required to list organizations.');
    }
    const roles = context.roles || [];
    const callerOrgId = context.organization?.organizationId;
    const authzContext = {
      userId: context.user.userId,
      partyId: context.user.partyId,
      roles,
      organizationId: callerOrgId
    };
    return this.repository.listOrganizations()
      .filter(org => {
        if (roles.includes('MADOX_ADMIN')) return true;
        if (callerOrgId && org.organizationId === callerOrgId) return true;
        if (org.partyId && org.partyId === context.user.partyId) return true;
        return this.authService.can(authzContext, 'read', 'organizations', {
          targetOrganizationId: org.organizationId
        }).allowed;
      })
      .map(org => ({
        organizationId: org.organizationId,
        partyId: org.partyId,
        displayName: org.displayName,
        orgType: org.orgType,
        registrationNumber: org.registrationNumber,
        country: org.country,
        stateProvince: org.stateProvince,
        status: org.status,
        websiteUrl: org.websiteUrl,
        createdAt: org.createdAt
      }));
  }

  /**
   * Section 20 - View Organization Profile
   */
  public getOrganizationProfile(orgId: string, context: AuthContext) {
    const org = this.repository.getOrganization(orgId);
    if (!org) throw new Error(`Organization '${orgId}' not found.`);

    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'read', 'organizations', { targetOrganizationId: orgId });

    const members = this.repository.getOrgMembers(orgId);
    const activeMembersCount = members.filter(m => m.status === 'ACTIVE' || m.isActive).length;
    
    const projects = this.repository.getAllProjects ? this.repository.getAllProjects().filter(p => p.organizationId === orgId) : [];

    return {
      organizationId: org.organizationId,
      party: this.repository.getParty(org.partyId),
      displayName: org.displayName,
      orgType: org.orgType,
      registrationNumber: org.registrationNumber,
      country: org.country,
      stateProvince: org.stateProvince,
      status: org.status,
      websiteUrl: org.websiteUrl,
      activeMembersCount,
      projectsCount: projects.length,
      createdAt: org.createdAt
    };
  }

  public createOrganization(
    data: Omit<Organization, 'organizationId' | 'status' | 'createdAt' | 'updatedAt' | 'createdBy' | 'ownerPersonId'>,
    context: AuthContext
  ): Organization {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'manage', 'platform');

    // Duplicate detection
    const existingOrgs = this.repository.getAllOrganizations ? this.repository.getAllOrganizations() : [];
    const isDuplicate = existingOrgs.some(o => 
      o.partyId === data.partyId || 
      (data.registrationNumber && o.registrationNumber === data.registrationNumber)
    );
    if (isDuplicate) {
      throw new Error('An organization with this identity or registration number already exists.');
    }

    const orgId = `org_${Math.random().toString(36).substring(2, 9)}`;
    const org: Organization = {
      ...data,
      organizationId: orgId,
      status: 'PENDING',
      ownerPersonId: context.user.personId || context.user.partyId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: context.user.userId
    };

    this.repository.saveOrganization(org);

    this.repository.saveOrgMember({
      membershipId: `mem_${Math.random().toString(36).substring(2, 9)}`,
      organizationId: orgId,
      personId: context.user.personId || context.user.partyId,
      membershipRole: 'EXECUTIVE',
      sharesOrPatronageUnits: 0,
      joinedDate: new Date().toISOString(),
      isActive: true,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    });

    this.repository.recordAudit('Organization', orgId, { action: 'CREATED', performedBy: context.user.userId });
    return org;
  }

  public updateOrganizationStatus(orgId: string, status: Organization['status'], context: AuthContext): Organization {
    const org = this.repository.getOrganization(orgId);
    if (!org) throw new Error(`Organization '${orgId}' not found.`);

    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'manage', 'platform');

    const oldStatus = org.status;
    org.status = status;
    org.updatedAt = new Date().toISOString();
    org.updatedBy = context.user.userId;

    this.repository.saveOrganization(org);

    this.repository.recordAudit('Organization', orgId, { action: 'STATUS_CHANGED', oldStatus, newStatus: status, performedBy: context.user.userId });
    return org;
  }

  /**
   * Section 21 - List Members
   */
  public listOrganizationMembers(orgId: string, context: AuthContext) {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'read', 'users', { targetOrganizationId: orgId });

    const members = this.repository.getOrgMembers(orgId);
    return members.map(m => {
      const userList = this.repository.getAllUsers ? this.repository.getAllUsers().filter(u => u.personId === m.personId || u.partyId === m.personId) : [];
      const user = userList[0];
      return {
        membershipId: m.membershipId,
        personId: m.personId,
        name: user ? `${user.firstName} ${user.lastName}` : 'Unknown',
        email: user ? user.email : '',
        role: m.membershipRole,
        status: m.status || (m.isActive ? 'ACTIVE' : 'SUSPENDED'),
        joinedDate: m.joinedDate
      };
    });
  }

  /**
   * Section 21 - Update Member Status (Activate, Suspend, Remove)
   */
  public updateMemberStatus(orgId: string, membershipId: string, newStatus: 'ACTIVE' | 'SUSPENDED' | 'REMOVED', context: AuthContext) {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'manage', 'users', { targetOrganizationId: orgId });

    const members = this.repository.getOrgMembers(orgId);
    const member = members.find(m => m.membershipId === membershipId);
    if (!member) throw new Error(`Membership '${membershipId}' not found.`);

    if (member.status === newStatus) return member; // No change

    // Ensure they don't remove themselves unless they are leaving
    if (newStatus === 'REMOVED' && member.personId === (context.user.personId || context.user.partyId)) {
      throw new Error('You cannot remove yourself using this API. Use the leave organization workflow.');
    }

    member.status = newStatus;
    member.isActive = newStatus === 'ACTIVE'; // For backward compatibility
    this.repository.saveOrgMember(member);

    return member;
  }

  /**
   * Section 15 & 16 - Assign Project Access
   */
  public assignProjectAccess(projectId: string, personId: string, assignedRole: RoleCode, context: AuthContext) {
    const project = this.repository.getProject(projectId);
    if (!project) throw new Error(`Project '${projectId}' not found.`);

    // Enforce authorization
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'manage', 'projects', { 
      targetOrganizationId: project.organizationId, 
      targetProjectId: projectId 
    });

    const existingMembers = this.repository.getProjectMembers(projectId);
    const existing = existingMembers.find(m => m.personId === personId);

    if (existing) {
      existing.assignedRole = assignedRole;
      existing.status = 'ACTIVE';
      this.repository.saveProjectMember(existing);
      return existing;
    }

    const newMember: ProjectMember = {
      projectMembershipId: `pm_${Date.now()}_${Math.floor(Math.random()*1000)}`,
      projectId,
      personId,
      assignedRole,
      status: 'ACTIVE',
      assignedDate: new Date().toISOString()
    };

    return this.repository.saveProjectMember(newMember);
  }

  /**
   * Section 13 - Switch Active Organization Context
   */
  public switchActiveOrganization(userId: string, targetOrgId: string, currentSessionToken: string) {
    const user = this.repository.getUser(userId);
    if (!user) throw new Error('User not found');

    const orgMembers = this.repository.getOrgMembers(targetOrgId);
    const membership = orgMembers.find(m => m.personId === (user.personId || user.partyId));
    
    if (!membership || (membership.status !== 'ACTIVE' && !membership.isActive)) {
      throw new Error('Cannot switch to this organization. You do not have an active membership.');
    }

    // Update the session token
    const session = this.repository.getSession(currentSessionToken);
    if (!session) throw new Error('Session not found');

    session.activeOrganizationId = targetOrgId;
    this.repository.saveSession(session);

    return {
      success: true,
      activeOrganizationId: targetOrgId
    };
  }
}
