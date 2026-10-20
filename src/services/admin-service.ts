import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { RoleCode } from '../types/entities.ts';
import { ROLE_REGISTRY } from './authorization-service.ts';

export class AdminService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // ==========================================
  // SECTION 6 & 7: USER ADMINISTRATION & SEARCH
  // ==========================================
  
  public searchUsers(query: string, page: number = 1, limit: number = 20, context: AuthContext) {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'read', 'users');
    
    let users = this.repository.getAllUsers();
    
    // Authorization-aware filtering: If they only have organization-level access, filter by organization
    // Since 'read users' might be scoped to GLOBAL or ORGANIZATION.
    // Our in-memory store doesn't inherently enforce query constraints automatically without a robust query builder.
    // So we manually filter based on context if they are not global admins.
    const isGlobal = context.roles.includes('MADOX_ADMIN') || context.roles.includes('CUSTOMER_CARE');
    if (!isGlobal && context.organization) {
      const orgMembers = this.repository.getOrgMembers(context.organization.organizationId);
      const memberPersonIds = new Set(orgMembers.map(m => m.personId));
      users = users.filter(u => memberPersonIds.has(u.personId) || memberPersonIds.has(u.partyId));
    } else if (!isGlobal) {
      users = []; // No access
    }

    if (query) {
      const q = query.toLowerCase();
      users = users.filter(u => 
        u.email.toLowerCase().includes(q) || 
        (u.firstName + ' ' + u.lastName).toLowerCase().includes(q) ||
        u.phoneNumber.includes(q) ||
        u.accountStatus.toLowerCase().includes(q)
      );
    }

    const start = (page - 1) * limit;
    const paginated = users.slice(start, start + limit);

    return {
      total: users.length,
      page,
      limit,
      users: paginated.map(u => {
        const party = this.repository.getParty(u.partyId);
        return {
          userId: u.userId,
          partyId: u.partyId,
          personId: u.personId,
          name: `${u.firstName} ${u.lastName}`,
          email: u.email,
          phoneNumber: u.phoneNumber,
          status: u.accountStatus,
          roles: party ? party.roles : [],
          staffAssignment: (u as any).staffAssignment || this.repository.getStaffAssignment(u.userId),
          createdAt: u.createdAt
        };
      })
    };
  }

  public getUserDetails(targetUserId: string, context: AuthContext) {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'read', 'users');
    
    const targetUser = this.repository.getUser(targetUserId);
    if (!targetUser) throw new Error('User not found');
    
    const targetParty = this.repository.getParty(targetUser.partyId);
    
    // Check if within boundary
    const isGlobal = context.roles.includes('MADOX_ADMIN') || context.roles.includes('CUSTOMER_CARE');
    if (!isGlobal && context.organization) {
      const orgMembers = this.repository.getOrgMembers(context.organization.organizationId);
      const isMember = orgMembers.some(m => m.personId === (targetUser.personId || targetUser.partyId));
      if (!isMember) throw new Error('Access Denied: User is outside your authorized organization boundary.');
    } else if (!isGlobal) {
       throw new Error('Access Denied');
    }

    // Omit sensitive data like passwordHash, salt
    const { passwordHash, salt, ...safeUser } = targetUser as any;
    
    return {
      ...safeUser,
      roles: targetParty?.roles || []
    };
  }

  // ==========================================
  // SECTION 10: ROLE MANAGEMENT
  // ==========================================
  
  public updateUserRoles(targetUserId: string, roles: RoleCode[], context: AuthContext) {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'manage', 'users');
    
    // Protect MADOX_ADMIN role
    const isAssigningAdmin = roles.includes('MADOX_ADMIN');
    if (isAssigningAdmin) {
      this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'manage', 'platform');
    }

    const targetUser = this.repository.getUser(targetUserId);
    if (!targetUser) throw new Error('User not found');

    const targetParty = this.repository.getParty(targetUser.partyId);
    if (!targetParty) throw new Error('Party not found');

    // Protect removal of MADOX_ADMIN
    const wasAdmin = targetParty.roles.includes('MADOX_ADMIN');
    if (wasAdmin && !isAssigningAdmin) {
      this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'manage', 'platform');
      
      // Prevent removing the last admin
      const allUsers = this.repository.getAllUsers();
      let adminCount = 0;
      for (const u of allUsers) {
        const p = this.repository.getParty(u.partyId);
        if (p && p.roles.includes('MADOX_ADMIN')) adminCount++;
      }
      if (adminCount <= 1) {
        throw new Error('Cannot remove the last platform administrator.');
      }
    }

    const previousRoles = [...(targetParty.roles || [])];
    targetParty.roles = roles;
    this.repository.saveParty(targetParty);
    this.repository.recordAudit(
      'Party',
      targetParty.partyId,
      {
        action: 'UPDATE_ROLES',
        targetUserId,
        previousRoles,
        newRoles: roles,
        performedBy: context.user.userId
      },
      {
        eventType: 'Role.Updated',
        category: 'ROLE_PERMISSION_ACCESS',
        action: 'ROLE_CHANGE',
        outcome: 'SUCCESS',
        actorUserId: context.user.userId,
        actorPartyId: context.user.partyId,
        actorRole: context.roles[0],
        targetEntityType: 'USER_ACCOUNT',
        targetEntityId: targetUserId,
        beforeState: { roles: previousRoles },
        afterState: { roles },
        summary: `Updated roles for user '${targetUser.email}' from [${previousRoles.join(', ')}] to [${roles.join(', ')}]`,
        isRestrictedSecurityEvent: true
      }
    );
    
    return targetParty.roles;
  }

  public getRoleRegistry(context: AuthContext) {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'read', 'platform');
    return ROLE_REGISTRY;
  }

  // ==========================================
  // SECTION 19: AUDIT & ACTIVITY CENTER
  // ==========================================
  
  public getAuditLogs(limit: number = 100, context: AuthContext) {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'read', 'audits');
    let allLogs = this.repository.getAuditJournal();
    const isGlobalAdmin = context.roles.includes('MADOX_ADMIN');
    if (!isGlobalAdmin) {
      const orgId = context.organization?.organizationId;
      allLogs = allLogs.filter(e => !e.isRestrictedSecurityEvent && (!orgId || e.organizationId === orgId));
    }
    return allLogs.slice(Math.max(allLogs.length - limit, 0));
  }

  // ==========================================
  // SECTION 21: SYSTEM HEALTH
  // ==========================================
  
  public getSystemHealth(context: AuthContext) {
    this.authService.enforce({ userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId }, 'read', 'platform');
    
    return {
      status: 'OPERATIONAL',
      uptime: process.uptime(),
      version: '2.0.0',
      database: {
        status: 'CONNECTED',
        usersCount: this.repository.getAllUsers().length,
        organizationsCount: this.repository.getAllOrganizations().length,
        auditLength: this.repository.getAuditJournalLength()
      },
      integrations: [
        { provider: 'Sudo Africa', status: 'ACTIVE', lastSync: new Date().toISOString() },
        { provider: 'SendGrid', status: 'ACTIVE', lastSync: new Date().toISOString() }
      ]
    };
  }
}
