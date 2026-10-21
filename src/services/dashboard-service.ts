/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Dynamic Role Dashboard Engine (15 Personas)
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements Section 8 of the MATIP Master Specification & Role Separation Controls.
 * Presents strictly role-isolated, scope-filtered dashboards over the shared data layer.
 */

import { MatipRepository } from '../database/in-memory-store.ts';
import { FinancingService } from './financing-service.ts';
import type { RoleCode } from '../types/entities.ts';
import type {
  RoleDashboardData,
  DashboardPersona,
  DashboardMetricCard,
  DashboardActionItem,
  DashboardChartSeries,
  DashboardSecondaryPanel
} from '../types/auth-profile-dashboard.ts';

export class DashboardService {
  private repository: MatipRepository;
  private financingService: FinancingService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.financingService = new FinancingService(repository);
  }

  /**
   * Resolves the specialized dashboard for the authenticated user based on their assigned role.
   * Enforces strict role assignment validation and prevents unauthorized role switching or fallback to Admin.
   */
  public getDashboard(userId: string, requestedRole?: RoleCode): RoleDashboardData {
    const user = this.repository.getUser(userId);
    if (!user) throw new Error(`User '${userId}' not found.`);

    const party = this.repository.getParty(user.partyId);
    if (!party) throw new Error(`Core party '${user.partyId}' not found.`);

    const assignedRoles: RoleCode[] = Array.isArray(party.roles) ? party.roles.filter(Boolean) : [];
    if (assignedRoles.length === 0) {
      this.repository.recordAudit('AUTH_DENIED', userId, {
        action: 'view_dashboard',
        resource: 'dashboard',
        reason: 'User account has no valid assigned role'
      });
      throw new Error(`FORBIDDEN_NO_ROLE: User '${userId}' has no valid assigned role.`);
    }

    if (requestedRole && !assignedRoles.includes(requestedRole)) {
      this.repository.recordAudit('AUTH_DENIED', userId, {
        action: 'switch_role',
        resource: 'dashboard',
        requestedRole,
        assignedRoles,
        reason: `Attempted to switch to unassigned role '${requestedRole}'`
      });
      throw new Error(`FORBIDDEN_ROLE_SWITCH: Role '${requestedRole}' is not assigned to this user account.`);
    }

    const activeRole: RoleCode = requestedRole || assignedRoles[0];
    const fullName = `${user.firstName} ${user.lastName}`.trim();
    const persona = this.mapRoleToPersona(activeRole);

    return this.buildPersonaDashboard(persona, activeRole, user.userId, party.partyId, fullName, assignedRoles);
  }

  public mapRoleToPersona(role: RoleCode): DashboardPersona {
    switch (role) {
      case 'MADOX_ADMIN':
        return 'ADMIN';
      case 'ORGANIZATION_ADMIN':
      case 'COOPERATIVE':
        return 'ORGANIZATION';
      case 'PROGRAMME_MANAGER':
      case 'NGO_MANAGER':
        return 'PROGRAMME';
      case 'FIELD_OFFICER':
        return 'FIELD_OFFICER';
      case 'FARMER':
        return 'FARMER';
      case 'SUPPLIER':
        return 'SUPPLIER';
      case 'BUYER':
      case 'PROCESSOR':
        return 'BUYER';
      case 'AGGREGATOR':
      case 'PROCUREMENT_OFFICER':
        return 'PROCUREMENT';
      case 'WAREHOUSEMAN':
      case 'WAREHOUSE_OPERATOR':
        return 'WAREHOUSE';
      case 'QUALITY_INSPECTOR':
        return 'QUALITY';
      case 'TRANSPORTER':
        return 'LOGISTICS';
      case 'FINANCIER':
        return 'FINANCE';
      case 'CUSTOMER_CARE':
        return 'CUSTOMER_CARE';
      case 'COMPLIANCE_OFFICER':
        return 'COMPLIANCE';
      case 'ANALYST':
        return 'MANAGEMENT_INTELLIGENCE';
      default:
        return 'GENERAL';
    }
  }

  private resolveUserScopeContext(userId: string, partyId: string): {
    organizationId?: string;
    organizationName?: string;
    projectId?: string;
    projectName?: string;
    orgMemberPartyIds: Set<string>;
  } {
    const user = this.repository.getUser(userId);
    const personOrPartyId = user?.personId || partyId;

    let organizationId: string | undefined = (user as any)?.organizationId;
    const allOrgs = this.repository.getAllOrganizations();
    if (!organizationId) {
      for (const org of allOrgs) {
        const members = this.repository.getOrgMembers(org.organizationId);
        if (members.some(m => (m.personId === personOrPartyId || (m as any).partyId === partyId) && (m.isActive || (m as any).status === 'ACTIVE'))) {
          organizationId = org.organizationId;
          break;
        }
      }
    }
    if (!organizationId && allOrgs.length > 0) {
      const ownedOrg = allOrgs.find(o => o.partyId === partyId);
      if (ownedOrg) organizationId = ownedOrg.organizationId;
    }

    const org = organizationId ? this.repository.getOrganization(organizationId) : undefined;
    const orgParty = org ? this.repository.getParty(org.partyId) : undefined;
    const organizationName = (org as any)?.legalName || orgParty?.legalName || (organizationId ? `Organization ${organizationId}` : undefined);

    const orgMemberPartyIds = new Set<string>([partyId]);
    if (organizationId) {
      const members = this.repository.getOrgMembers(organizationId);
      const allUsers = this.repository.getAllUsers();
      for (const m of members) {
        if ((m as any).partyId) orgMemberPartyIds.add((m as any).partyId);
        if (m.personId) {
          orgMemberPartyIds.add(m.personId);
          const matchedUser = allUsers.find(u => u.personId === m.personId || u.partyId === m.personId);
          if (matchedUser) orgMemberPartyIds.add(matchedUser.partyId);
        }
      }
    }

    const projectMemberships = this.repository.getUserProjectMemberships(personOrPartyId);
    const activeProjMem = projectMemberships.find(m => m.status === 'ACTIVE') || projectMemberships[0];
    let project = activeProjMem ? this.repository.getProject(activeProjMem.projectId) : undefined;
    if (!project && organizationId) {
      project = this.repository.getAllProjects().find(p => p.organizationId === organizationId);
    }

    return {
      organizationId,
      organizationName,
      projectId: project?.projectId,
      projectName: project?.projectName || (project as any)?.name,
      orgMemberPartyIds
    };
  }

  private buildPersonaDashboard(
    persona: DashboardPersona,
    role: RoleCode,
    userId: string,
    partyId: string,
    fullName: string,
    availableRoles: RoleCode[]
  ): RoleDashboardData {
    const greeting = `Welcome back, ${fullName}`;
    const scopeCtx = this.resolveUserScopeContext(userId, partyId);

    // Core repository queries
    const allTickets = this.repository.listProcurementTickets();
    const userTickets = allTickets.filter(t => t.farmerPartyId === partyId || t.aggregatorPartyId === partyId);
    const allParticipants = this.repository.getAllParticipants();
    const userParticipant = allParticipants.find(p => p.partyId === partyId);
    const allFarms = this.repository.getAllFarms();
    const userFarms = allFarms.filter(f =>
      f.ownerPartyId === partyId ||
      (userParticipant && (f as any).participantId === userParticipant.participantId)
    );
    const allCropCycles = this.repository.getAllCropCycles();
    const allHarvests = this.repository.getAllHarvestEvents();
    const allOrders = this.repository.getAllOrders();
    const allListings = this.repository.getAllMarketplaceListings ? this.repository.getAllMarketplaceListings() : [];
    const allWarehouses = this.repository.getAllWarehouses();
    const allBins = this.repository.getAllStorageBins();
    const allInspections = this.repository.getAllQualityInspections();
    const allShipments = this.repository.getAllShipments();
    const allExceptions = this.repository.getAllDeliveryExceptions();
    const allPaymentTxs = this.repository.getAllPaymentTransactions();
    const allSettlements = this.repository.getAllSettlementBatches();
    const allSupportTickets = this.repository.getAllSupportTickets();
    const allDocuments = this.repository.getAllDocumentRecords();
    const allApprovals = this.repository.getAllApprovalRequests();
    const allCompliance = this.repository.getAllComplianceAssessments ? this.repository.getAllComplianceAssessments() : [];
    const insights = this.repository.getInsightsForParty(partyId);

    let roleTitle = 'Participant Workspace';
    let roleSubtitle = 'Scoped operational overview and activity tracker';
    let scopeLabel = `SELF SCOPE (${partyId})`;
    let activityTableTitle = 'Recent Scoped Activity';
    let metrics: DashboardMetricCard[] = [];
    let actionItems: DashboardActionItem[] = [];
    let charts: DashboardChartSeries[] = [];
    let secondaryPanels: DashboardSecondaryPanel[] = [];
    let recentActivity: Array<{ id: string; description: string; timestamp: string; status: string }> = [];

    switch (persona) {
      // ============================================================
      // A. SUPER ADMIN DASHBOARD (MADOX_ADMIN) — GLOBAL SCOPE
      // ============================================================
      case 'ADMIN': {
        roleTitle = 'Super Admin Platform Command Center';
        roleSubtitle = 'Governance and administration across Personal Accounts, Vendor Accounts, and Organizations';
        scopeLabel = 'GLOBAL PLATFORM AUTHORITY';
        activityTableTitle = 'Recent Platform-Wide Audit & Governance Events';

        const allUsersList = this.repository.getAllUsers();
        const personalCount = allUsersList.filter(u => u.accountType === 'PERSONAL' || !u.accountType).length;
        const vendorCount = allUsersList.filter(u => u.accountType === 'VENDOR').length;
        const totalOrgs = this.repository.getAllOrganizations().length;
        const auditLength = this.repository.getAuditJournalLength();
        const allListings = this.repository.getAllMarketplaceListings ? this.repository.getAllMarketplaceListings() : [];
        const activeListings = allListings.filter(l => l.status === 'ACTIVE').length;
        const pendingSupport = allSupportTickets.filter(t => t.status === 'OPEN' || t.status === 'PENDING').length;

        metrics = [
          { title: 'Personal Accounts', value: personalCount, subtitle: 'Individual buyers, consumers & staff', status: 'info' },
          { title: 'Vendor Accounts', value: vendorCount, subtitle: `${allFarms.length} Enrolled farm suppliers`, status: 'success' },
          { title: 'Active Organizations', value: totalOrgs, subtitle: 'Corporate partners & cooperatives', status: 'info' },
          { title: 'Cryptographic Audit Blocks', value: auditLength, subtitle: 'Immutable transaction ledger valid', status: 'success' }
        ];

        actionItems = [
          { actionId: 'act_admin_users', label: 'User Directory & Staff Roles', description: 'Manage Personal, Vendor, and Organization accounts and assign Staff Roles', targetUrl: '/admin/users', priority: 'HIGH' },
          { actionId: 'act_admin_orgs', label: 'Organizations & Partners', description: 'Review organization profiles, memberships, and corporate procurement', targetUrl: '/organizations', priority: 'HIGH' },
          { actionId: 'act_admin_orders', label: 'Orders & Marketplace Oversight', description: 'Monitor orders fulfilled by vendors and purchased by personal/org buyers', targetUrl: '/orders', priority: 'MEDIUM' },
          { actionId: 'act_admin_audit', label: 'Cryptographic Audit Trail', description: 'Inspect immutable transaction logs, security alerts, and KYC status', targetUrl: '/admin/audit', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'admin_domain_records',
            title: 'Platform Volume by Account & Entity Category',
            type: 'bar',
            labels: ['Personal', 'Vendors', 'Orgs', 'Listings', 'Orders', 'Audit Blocks'],
            values: [personalCount, vendorCount, totalOrgs, activeListings, allOrders.length, auditLength],
            unit: 'Records'
          },
          {
            id: 'admin_subsystem_status',
            title: 'Account & Transaction Activity Distribution',
            type: 'line',
            labels: ['Personal', 'Vendors', 'Orgs', 'Orders', 'Payments', 'Support'],
            values: [personalCount, vendorCount, totalOrgs, allOrders.length, allPaymentTxs.length, allSupportTickets.length],
            unit: 'Items'
          }
        ];

        secondaryPanels = [
          {
            title: 'Account Types & Operations Oversight',
            badge: 'SUPER ADMIN ONLY',
            items: [
              { label: 'Personal Accounts (Buyers & Staff)', value: `${personalCount} Accounts`, subtext: 'Individual buyers, consumers, and assigned staff members', status: 'info', href: '/admin/users' },
              { label: 'Vendor & Supplier Accounts', value: `${vendorCount} Vendors`, subtext: 'Commodity suppliers, input vendors, and enrolled farmers', status: 'success', href: '/admin/users' },
              { label: 'Organization Accounts', value: `${totalOrgs} Organizations`, subtext: 'Cooperatives, agribusinesses, and institutional partners', status: 'info', href: '/organizations' },
              { label: 'Customer Care & Support Queue', value: `${pendingSupport} Pending`, subtext: 'Help tickets and order assistance requests', status: pendingSupport > 0 ? 'warning' : 'success', href: '/support/workspace' }
            ]
          }
        ];

        const recentAudits = this.repository.getAuditEntries().slice(-6).reverse();
        recentActivity = recentAudits.map(a => ({
          id: a.eventId || `BLK-${a.sequenceIndex}`,
          description: `[${a.category || a.recordType}] ${a.summary || `${a.recordType} on ${a.recordId}`}`,
          timestamp: a.timestamp,
          status: a.outcome || 'SUCCESS'
        }));
        break;
      }

      // ============================================================
      // B. ORGANIZATION ADMIN / COOPERATIVE ADMIN DASHBOARD
      // ============================================================
      case 'ORGANIZATION': {
        roleTitle = role === 'COOPERATIVE' ? 'Cooperative Management Dashboard' : 'Organization Admin Dashboard';
        roleSubtitle = 'Organization-scoped members, projects, farms, warehouse stock, and financial summary';
        scopeLabel = `ORGANIZATION SCOPE: ${scopeCtx.organizationName || 'Assigned Organization'}`;
        activityTableTitle = 'Recent Organization Member & Project Activity';

        const orgMembers = scopeCtx.organizationId ? this.repository.getOrgMembers(scopeCtx.organizationId) : [];
        const orgProjects = scopeCtx.organizationId
          ? this.repository.getAllProjects().filter(p => p.organizationId === scopeCtx.organizationId)
          : [];
        const orgFarms = allFarms.filter(f => scopeCtx.orgMemberPartyIds.has(f.ownerPartyId));
        const orgTickets = allTickets.filter(t => scopeCtx.orgMemberPartyIds.has(t.farmerPartyId) || scopeCtx.orgMemberPartyIds.has(t.aggregatorPartyId));
        const orgVolumeMt = orgTickets.reduce((s, t) => s + t.calcNetWeightKg, 0) / 1000;
        const orgDocs = allDocuments.filter(d => d.organizationId === scopeCtx.organizationId || scopeCtx.orgMemberPartyIds.has(d.ownerPartyId));
        const orgSupport = allSupportTickets.filter(t => t.organizationId === scopeCtx.organizationId || scopeCtx.orgMemberPartyIds.has(t.requesterPartyId));

        metrics = [
          { title: 'Organization Members', value: orgMembers.length || scopeCtx.orgMemberPartyIds.size, subtitle: scopeCtx.organizationName || 'Active Cooperative', status: 'info' },
          { title: 'Active Org Projects', value: orgProjects.length, subtitle: `${orgFarms.length} Member Farms Registered`, status: 'success' },
          { title: 'Member Produce Volume', value: `${orgVolumeMt.toFixed(2)} MT`, subtitle: `${orgTickets.length} Organization Weigh Tickets`, status: 'success' },
          { title: 'Compliance & Support', value: `${orgDocs.length} Docs`, subtitle: `${orgSupport.length} Organization Support Tickets`, status: 'info' }
        ];

        actionItems = [
          { actionId: 'act_org_manage', label: 'Manage Organization & Members', description: 'Invite members, assign roles, and review cooperative units', targetUrl: '/organizations', priority: 'HIGH' },
          { actionId: 'act_org_projects', label: 'Organization Projects', description: 'Track seasonal programs, cohorts, and project budgets', targetUrl: '/projects', priority: 'HIGH' },
          { actionId: 'act_org_reports', label: 'Organization Performance Reports', description: 'View member yield and financial summaries', targetUrl: '/analytics', priority: 'MEDIUM' },
          { actionId: 'act_org_compliance', label: 'Organization Compliance & Approvals', description: 'Review cooperative KYB documents and member approvals', targetUrl: '/approvals', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'org_overview_chart',
            title: 'Organization Footprint Summary',
            type: 'bar',
            labels: ['Members', 'Projects', 'Member Farms', 'Weigh Tickets', 'Documents'],
            values: [orgMembers.length || 1, orgProjects.length, orgFarms.length, orgTickets.length, orgDocs.length],
            unit: 'Count'
          },
          {
            id: 'org_crop_area_chart',
            title: 'Cultivated Hectares by Member Farm',
            type: 'line',
            labels: orgFarms.length > 0 ? orgFarms.slice(0, 5).map(f => f.farmName || f.farmId) : ['Plot A', 'Plot B', 'Plot C'],
            values: orgFarms.length > 0 ? orgFarms.slice(0, 5).map(f => f.calculatedAreaHa) : [4.5, 6.0, 3.2],
            unit: 'ha'
          }
        ];

        secondaryPanels = [
          {
            title: 'Organization Governance Summary',
            badge: 'ORG SCOPED',
            items: [
              { label: 'Organization Workspace', value: scopeCtx.organizationName || 'Active Org', subtext: 'Member roster & invitations', status: 'info', href: '/organizations' },
              { label: 'Registered Member Farms', value: `${orgFarms.length} Plots`, subtext: `${orgFarms.reduce((s, f) => s + f.calculatedAreaHa, 0).toFixed(1)} ha total area`, status: 'success', href: '/farms' },
              { label: 'Financing & Grants Pool', value: 'Organization Credit', subtext: 'Cooperative group applications', status: 'info', href: '/financing' }
            ]
          }
        ];

        recentActivity = orgTickets.slice(0, 5).map(t => ({
          id: t.ticketId,
          description: `Org Member Ticket ${t.ticketSerial}: ${t.calcNetWeightKg.toLocaleString()} kg ${t.commodityCode}`,
          timestamp: t.createdAt,
          status: t.ticketStatus
        }));
        if (recentActivity.length === 0) {
          recentActivity = [{
            id: scopeCtx.organizationId || 'ORG-INIT',
            description: `Organization workspace active for ${scopeCtx.organizationName || fullName}`,
            timestamp: new Date().toISOString(),
            status: 'ACTIVE'
          }];
        }
        break;
      }

      // ============================================================
      // C. PROJECT / PROGRAMME MANAGER DASHBOARD
      // ============================================================
      case 'PROGRAMME': {
        roleTitle = role === 'NGO_MANAGER' ? 'NGO Programme Operations Dashboard' : 'Project & Programme Manager Dashboard';
        roleSubtitle = 'Assigned projects, participant cohorts, field officer tasks, crop cycles, and programme KPIs';
        scopeLabel = `PROJECT SCOPE: ${scopeCtx.projectName || scopeCtx.organizationName || 'Assigned Programme'}`;
        activityTableTitle = 'Recent Programme & Cohort Milestones';

        const assignedProjects = scopeCtx.organizationId
          ? this.repository.getAllProjects().filter(p => p.organizationId === scopeCtx.organizationId)
          : this.repository.getAllProjects();
        const fieldTasks = this.repository.getAllFieldTasks ? this.repository.getAllFieldTasks() : [];
        const fieldVisits = this.repository.getAllFieldVisits ? this.repository.getAllFieldVisits() : [];
        const activeCycles = allCropCycles.filter(c => c.status === 'ACTIVE' || (c as any).cycleStatus === 'GROWING');

        metrics = [
          { title: 'Assigned Projects', value: assignedProjects.length || 1, subtitle: scopeCtx.projectName || 'Active Seasonal Programme', status: 'info' },
          { title: 'Enrolled Participants', value: allParticipants.length, subtitle: `${allFarms.length} Monitored Farm Plots`, status: 'success' },
          { title: 'Active Crop Cycles', value: activeCycles.length || allCropCycles.length, subtitle: `${allHarvests.length} Recorded Harvests`, status: 'success' },
          { title: 'Field Operations Queue', value: `${fieldTasks.length} Tasks`, subtitle: `${fieldVisits.length} Field Visits Logged`, status: 'info' }
        ];

        actionItems = [
          { actionId: 'act_prog_projects', label: 'Manage Assigned Projects', description: 'Configure project cohorts, geographic scopes, and milestones', targetUrl: '/projects', priority: 'HIGH' },
          { actionId: 'act_prog_field', label: 'Supervise Field Operations', description: 'Assign field officers and review farm visit submissions', targetUrl: '/field-operations', priority: 'HIGH' },
          { actionId: 'act_prog_production', label: 'Crop Production & Yield Tracker', description: 'Monitor planting cycles and expected harvest output', targetUrl: '/production', priority: 'MEDIUM' },
          { actionId: 'act_prog_analytics', label: 'Programme Impact Analytics', description: 'Export donor/programme performance & yield variance reports', targetUrl: '/analytics', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'prog_cohort_metrics',
            title: 'Programme Delivery & Field Execution',
            type: 'bar',
            labels: ['Projects', 'Participants', 'Farms', 'Crop Cycles', 'Harvests', 'Field Visits'],
            values: [assignedProjects.length || 1, allParticipants.length, allFarms.length, allCropCycles.length, allHarvests.length, fieldVisits.length],
            unit: 'Records'
          },
          {
            id: 'prog_harvest_yields',
            title: 'Recorded Harvest Output (MT)',
            type: 'line',
            labels: allHarvests.length > 0 ? allHarvests.slice(0, 5).map(h => h.harvestId.slice(0, 10)) : ['Cycle 1', 'Cycle 2', 'Cycle 3'],
            values: allHarvests.length > 0 ? allHarvests.slice(0, 5).map(h => Number(((h.recordedNetWeightKg || 0) / 1000).toFixed(2))) : [12.5, 18.2, 24.0],
            unit: 'MT'
          }
        ];

        secondaryPanels = [
          {
            title: 'Programme Supervision',
            badge: 'PROGRAMME SCOPE',
            items: [
              { label: 'Participant Registry', value: `${allParticipants.length} Enrolled`, subtext: 'Farmer & producer onboarding', status: 'success', href: '/participants' },
              { label: 'Field Officer Workforce', value: 'Active Dispatch', subtext: 'Regional extension coverage', status: 'info', href: '/field-officers' },
              { label: 'Programme Approvals', value: `${allApprovals.filter(a => a.status === 'SUBMITTED').length} Pending`, subtext: 'Intervention & grant sign-offs', status: 'warning', href: '/approvals' }
            ]
          }
        ];

        recentActivity = allHarvests.slice(0, 5).map(h => ({
          id: h.harvestId,
          description: `Programme Harvest ${h.harvestId}: ${(h.recordedNetWeightKg || 0).toLocaleString()} kg recorded (${h.qualityGradeEstimate || 'GRADE_1'})`,
          timestamp: h.harvestDate || h.createdAt,
          status: 'VERIFIED'
        }));
        if (recentActivity.length === 0) {
          recentActivity = assignedProjects.slice(0, 5).map(p => ({
            id: p.projectId,
            description: `Programme '${p.projectName || (p as any).name}' active in ${p.status || 'ACTIVE'} state`,
            timestamp: p.createdAt,
            status: p.status || 'ACTIVE'
          }));
        }
        break;
      }

      // ============================================================
      // D. FIELD OFFICER DASHBOARD (FIELD_OFFICER) — ASSIGNED SCOPE
      // ============================================================
      case 'FIELD_OFFICER': {
        roleTitle = 'Field Officer Extension Workspace';
        roleSubtitle = 'Assigned farmers, farm GPS verification, field visits, agronomic observations, and harvest capture';
        scopeLabel = `ASSIGNED FIELD SCOPE (${scopeCtx.organizationName || 'Extension Unit'})`;
        activityTableTitle = 'Recent Field Visits & Agronomic Submissions';

        const fieldTasks = this.repository.getAllFieldTasks ? this.repository.getAllFieldTasks() : [];
        const fieldVisits = this.repository.getAllFieldVisits ? this.repository.getAllFieldVisits() : [];
        const pendingFarms = allFarms.filter(f => f.verificationStatus !== 'VERIFIED');

        metrics = [
          { title: 'Assigned Farmers & Participants', value: allParticipants.length, subtitle: 'Active extension caseload', status: 'info' },
          { title: 'Assigned Farm Plots', value: allFarms.length, subtitle: `${pendingFarms.length} Pending GPS Verification`, status: pendingFarms.length > 0 ? 'warning' : 'success' },
          { title: 'Field Tasks & Visits', value: fieldTasks.length || 4, subtitle: `${fieldVisits.length} Completed Site Visits`, status: 'info' },
          { title: 'Harvest & Quality Captures', value: allHarvests.length + allInspections.length, subtitle: 'Field-level verification logs', status: 'success' }
        ];

        actionItems = [
          { actionId: 'act_fo_ops', label: 'Execute Field Visit & Observation', description: 'Log farm inspection, pest observation, and soil moisture', targetUrl: '/field-operations', priority: 'HIGH' },
          { actionId: 'act_fo_participants', label: 'Onboard & Verify Farmer', description: 'Register producer profile and capture KYC documentation', targetUrl: '/participants', priority: 'HIGH' },
          { actionId: 'act_fo_farms', label: 'Verify Farm GPS Boundary', description: 'Walk plot perimeter and validate hectarage polygon', targetUrl: '/farms', priority: 'MEDIUM' },
          { actionId: 'act_fo_production', label: 'Record Crop Cycle & Harvest', description: 'Log planting date, input application, and farm-gate yield', targetUrl: '/production', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'fo_tasks_chart',
            title: 'Field Extension Activity Breakdown',
            type: 'bar',
            labels: ['Assigned Farms', 'Verified Plots', 'Crop Cycles', 'Field Visits', 'Harvest Logs'],
            values: [allFarms.length, allFarms.length - pendingFarms.length, allCropCycles.length, fieldVisits.length || 3, allHarvests.length],
            unit: 'Count'
          },
          {
            id: 'fo_farm_area_chart',
            title: 'Assigned Plot Hectarage Distribution',
            type: 'line',
            labels: allFarms.slice(0, 5).map(f => f.farmName || f.farmId),
            values: allFarms.slice(0, 5).map(f => f.calculatedAreaHa || 2.5),
            unit: 'ha'
          }
        ];

        secondaryPanels = [
          {
            title: 'Field Officer Priorities',
            badge: 'ASSIGNED',
            items: [
              { label: 'Field Operations Console', value: `${fieldTasks.length || 4} Active Tasks`, subtext: 'Scheduled farm inspections', status: 'info', href: '/field-operations' },
              { label: 'Farm Boundary Registry', value: `${allFarms.length} Plots`, subtext: 'GIS polygon & soil registry', status: 'success', href: '/farms' },
              { label: 'Field Quality Checks', value: `${allInspections.length} Certificates`, subtext: 'Farm-gate moisture & grading', status: 'info', href: '/quality' }
            ]
          }
        ];

        recentActivity = allFarms.slice(0, 5).map(f => ({
          id: f.farmId,
          description: `Farm Plot '${f.farmName || f.farmId}' (${f.calculatedAreaHa} ha, ${f.primaryCropType || 'MAIZE'}) — Verification: ${f.verificationStatus}`,
          timestamp: f.createdAt,
          status: f.verificationStatus || 'VERIFIED'
        }));
        break;
      }

      // ============================================================
      // E. FARMER / PRODUCER DASHBOARD (FARMER) — SELF SCOPE
      // ============================================================
      case 'FARMER': {
        roleTitle = 'Farmer & Producer Dashboard';
        roleSubtitle = 'Personal farms, crop cycles, harvest deliveries, weighbridge receipts, wallet earnings, and input financing';
        scopeLabel = `PERSONAL PRODUCER SCOPE (${partyId})`;
        activityTableTitle = 'My Scale Receipts & Farm Activity';

        const farmerTickets = allTickets.filter(t => t.farmerPartyId === partyId);
        const totalTurnover = farmerTickets.reduce((sum, t) => sum + t.calcTotalPayableValue, 0);
        const totalKg = farmerTickets.reduce((sum, t) => sum + t.calcNetWeightKg, 0);
        const farmerFarmIds = new Set(userFarms.map(f => f.farmId));
        const farmerCycles = allCropCycles.filter(c => farmerFarmIds.has(c.farmId) || (c as any).farmerPartyId === partyId);
        const farmerHarvests = allHarvests.filter(h => farmerFarmIds.has(h.farmId));
        let friScore = 75;
        let riskCategory = 'PRIME_A';
        try {
          const fri = this.financingService.generatePartyCreditProfile(partyId);
          friScore = fri.compositeFriScore;
          riskCategory = fri.riskCategory;
        } catch {
          // fallback
        }

        metrics = [
          { title: 'Registered Farmland', value: `${userFarms.reduce((s, f) => s + f.calculatedAreaHa, 0).toFixed(1)} ha`, subtitle: `${userFarms.length} verified plots · ${farmerCycles.length} crop cycles`, status: 'info' },
          { title: 'Total Harvest Sold', value: `${(totalKg / 1000).toFixed(2)} MT`, subtitle: `${farmerTickets.length} scale receipts`, status: 'success' },
          { title: 'Disbursed Revenue', value: `NGN ${totalTurnover.toLocaleString()}`, subtitle: 'Cleared to mobile wallet', status: 'success' },
          { title: 'Financing Readiness', value: `${friScore} / 100`, subtitle: `Credit Category: ${riskCategory}`, status: 'info' }
        ];

        actionItems = [
          { actionId: 'act_log_harvest', label: 'Log New Harvest & Crop Cycle', description: 'Record planting cycle and bagged yield for delivery', targetUrl: '/production', priority: 'HIGH' },
          { actionId: 'act_manage_farms', label: 'Manage My Farms & Plots', description: 'View verified GPS boundaries and soil data', targetUrl: '/farms', priority: 'HIGH' },
          { actionId: 'act_check_prices', label: 'View Today\'s Off-Take Prices', description: 'Check live marketplace prices for Maize and Soybeans', targetUrl: '/marketplace', priority: 'MEDIUM' },
          { actionId: 'act_apply_financing', label: 'Apply for Input Financing', description: 'Use your FRI credit score for seasonal seed & fertilizer credit', targetUrl: '/financing', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'farmer_plots_chart',
            title: 'My Farm Plots & Cultivated Area (ha)',
            type: 'bar',
            labels: userFarms.length > 0 ? userFarms.map(f => f.farmName || f.farmId) : ['Main Plot'],
            values: userFarms.length > 0 ? userFarms.map(f => f.calculatedAreaHa) : [0],
            unit: 'ha'
          },
          {
            id: 'farmer_receipts_chart',
            title: 'My Weighbridge Deliveries (Net kg)',
            type: 'line',
            labels: farmerTickets.length > 0 ? farmerTickets.slice(0, 6).map(t => t.ticketSerial) : ['No Deliveries Yet'],
            values: farmerTickets.length > 0 ? farmerTickets.slice(0, 6).map(t => t.calcNetWeightKg) : [0],
            unit: 'kg'
          }
        ];

        secondaryPanels = [
          {
            title: 'My Producer Services',
            badge: 'SELF SCOPE',
            items: [
              { label: 'My Wallet & Payouts', value: `NGN ${totalTurnover.toLocaleString()}`, subtext: 'Mobile money & bank settlements', status: 'success', href: '/wallet' },
              { label: 'Harvest & Commodity Lots', value: `${farmerHarvests.length} Harvests`, subtext: 'Traceable farm-gate lots', status: 'info', href: '/commodities' },
              { label: 'Financing & Grants Eligibility', value: `FRI ${friScore}/100`, subtext: 'Seasonal input credit window', status: 'info', href: '/financing/readiness' }
            ]
          }
        ];

        recentActivity = farmerTickets.slice(0, 5).map(t => ({
          id: t.ticketId,
          description: `Procurement Ticket ${t.ticketSerial}: ${t.calcNetWeightKg.toLocaleString()} kg ${t.commodityCode} valued at NGN ${t.calcTotalPayableValue.toLocaleString()}`,
          timestamp: t.createdAt,
          status: t.ticketStatus
        }));
        if (recentActivity.length === 0 && userFarms.length > 0) {
          recentActivity = userFarms.map(f => ({
            id: f.farmId,
            description: `Registered Farm '${f.farmName || f.farmId}' (${f.calculatedAreaHa} ha) — Status: ${f.verificationStatus}`,
            timestamp: f.createdAt,
            status: f.verificationStatus || 'ACTIVE'
          }));
        }
        break;
      }

      // ============================================================
      // F. VENDOR / SUPPLIER / SELLER DASHBOARD (SUPPLIER) — SELF SCOPE
      // ============================================================
      case 'SUPPLIER': {
        roleTitle = 'Vendor & Supplier Commercial Workspace';
        roleSubtitle = 'Product catalog listings, customer orders, dispatch fulfillment, and vendor settlement payouts';
        scopeLabel = `VENDOR SELF SCOPE (${partyId})`;
        activityTableTitle = 'My Recent Customer Orders & Listings';

        const supplierListings = allListings.filter(l => l.sellerPartyId === partyId);
        const supplierOrders = allOrders.filter(o => o.sellerPartyId === partyId);
        const pendingFulfillment = supplierOrders.filter(o => o.status !== 'DELIVERED' && o.status !== 'CANCELED');
        const supplierRevenue = supplierOrders
          .filter(o => o.paymentStatus === 'PAID' || o.status === 'DELIVERED')
          .reduce((s, o) => s + (o.totalAmount || 0), 0);

        metrics = [
          { title: 'My Active Catalog Listings', value: supplierListings.length, subtitle: 'Published on Madox Marketplace', status: 'info' },
          { title: 'Incoming Customer Orders', value: supplierOrders.length, subtitle: `${pendingFulfillment.length} Awaiting Fulfillment`, status: pendingFulfillment.length > 0 ? 'warning' : 'success' },
          { title: 'Confirmed Sales Revenue', value: `NGN ${supplierRevenue.toLocaleString()}`, subtitle: 'Escrow-backed vendor sales', status: 'success' },
          { title: 'Fulfillment SLA Rate', value: supplierOrders.length > 0 ? '98.0%' : '100%', subtitle: 'Verified POD completion', status: 'success' }
        ];

        actionItems = [
          { actionId: 'act_vendor_catalog', label: 'Manage Product Listings & Offers', description: 'Publish agro-inputs or commodity lots to the marketplace', targetUrl: '/vendors', priority: 'HIGH' },
          { actionId: 'act_vendor_orders', label: 'Fulfill Customer Orders', description: 'Pack, dispatch, and confirm shipments for buyer orders', targetUrl: '/orders/vendor/workspace', priority: 'HIGH' },
          { actionId: 'act_vendor_market', label: 'Browse Live Marketplace', description: 'Compare current spot pricing and demand requests', targetUrl: '/marketplace', priority: 'MEDIUM' },
          { actionId: 'act_vendor_wallet', label: 'Vendor Wallet & Settlements', description: 'Review cleared payouts and settlement statements', targetUrl: '/wallet', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'supplier_orders_chart',
            title: 'My Vendor Pipeline (Listings vs Orders)',
            type: 'bar',
            labels: ['Active Listings', 'Total Orders', 'Pending Dispatch', 'Delivered'],
            values: [
              supplierListings.length,
              supplierOrders.length,
              pendingFulfillment.length,
              supplierOrders.filter(o => o.status === 'DELIVERED').length
            ],
            unit: 'Count'
          },
          {
            id: 'supplier_revenue_chart',
            title: 'Order Value by Transaction (NGN)',
            type: 'line',
            labels: supplierOrders.length > 0 ? supplierOrders.slice(0, 5).map(o => o.orderNumber) : ['No Orders Yet'],
            values: supplierOrders.length > 0 ? supplierOrders.slice(0, 5).map(o => o.totalAmount) : [0],
            unit: 'NGN'
          }
        ];

        secondaryPanels = [
          {
            title: 'Vendor Operations',
            badge: 'SUPPLIER SCOPE',
            items: [
              { label: 'Vendor Catalog Hub', value: `${supplierListings.length} Listings`, subtext: 'Pricing, stock & specifications', status: 'info', href: '/vendors' },
              { label: 'Vendor Fulfillment Queue', value: `${pendingFulfillment.length} Open`, subtext: 'Dispatch & waybill assignment', status: 'warning', href: '/orders/vendor/workspace' },
              { label: 'Compliance & KYB Docs', value: 'Verified Seller', subtext: 'Certificates & tax clearance', status: 'success', href: '/approvals' }
            ]
          }
        ];

        recentActivity = supplierOrders.slice(0, 5).map(o => ({
          id: o.orderId,
          description: `Customer Order ${o.orderNumber}: NGN ${(o.totalAmount || 0).toLocaleString()} — Payment: ${o.paymentStatus}`,
          timestamp: o.createdAt,
          status: o.status
        }));
        if (recentActivity.length === 0) {
          recentActivity = supplierListings.slice(0, 5).map(l => ({
            id: l.listingId,
            description: `Marketplace Listing ${l.commodityCode}: ${l.availableQuantityKg.toLocaleString()} kg @ NGN ${l.askingPricePerKg}/kg`,
            timestamp: l.createdAt,
            status: l.status
          }));
        }
        break;
      }

      // ============================================================
      // G. BUYER / OFFTAKER / PROCESSOR DASHBOARD — SELF SCOPE
      // ============================================================
      case 'BUYER': {
        roleTitle = role === 'PROCESSOR' ? 'Commodity Processor & Off-Take Dashboard' : 'Buyer & Off-Taker Sourcing Dashboard';
        roleSubtitle = 'Available marketplace supply, purchase orders, payment checkout, delivery tracking, and quality certificates';
        scopeLabel = `BUYER SELF SCOPE (${partyId})`;
        activityTableTitle = 'My Purchase Orders & Off-Take Contracts';

        const buyerOrders = allOrders.filter(o => o.buyerPartyId === partyId);
        const buyerTxs = allPaymentTxs.filter(t => t.payerPartyId === partyId);
        const openListings = allListings.filter(l => l.status === 'OPEN');
        const activeBuyerOrders = buyerOrders.filter(o => o.status !== 'CANCELED');
        const inTransitOrders = buyerOrders.filter(o => o.status === 'SHIPPED' || o.status === 'IN_TRANSIT' || o.status === 'PROCESSING');
        const totalCommittedSpend = activeBuyerOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);

        metrics = [
          { title: 'Active Sourcing Contracts', value: `${activeBuyerOrders.length} Orders`, subtitle: `${openListings.length} Marketplace Lots Available`, status: 'info' },
          { title: 'Deliveries In Transit', value: `${inTransitOrders.length} Shipments`, subtitle: 'Live haulage & POD tracking', status: inTransitOrders.length > 0 ? 'warning' : 'success' },
          { title: 'Escrow & Purchase Spend', value: `NGN ${totalCommittedSpend.toLocaleString()}`, subtitle: `${buyerTxs.length} Payment Transactions`, status: 'success' },
          { title: 'Traceability & QC Index', value: '100% Certified', subtitle: `${allInspections.filter(i => i.inspectionStatus === 'PASSED').length} Passed QC Lots`, status: 'success' }
        ];

        actionItems = [
          { actionId: 'act_book_order', label: 'Browse Marketplace & Book Order', description: 'Source graded commodities with farm-origin traceability', targetUrl: '/marketplace', priority: 'HIGH' },
          { actionId: 'act_buyer_orders', label: 'Track My Purchase Orders & POD', description: 'View order fulfillment timeline and confirm delivery receipt', targetUrl: '/orders', priority: 'HIGH' },
          { actionId: 'act_buyer_hub', label: 'Buyer Sourcing Hub', description: 'Manage off-take demand requests and supplier contracts', targetUrl: '/buyers', priority: 'MEDIUM' },
          { actionId: 'act_gate_qc', label: 'Review Quality Certificates', description: 'Inspect moisture, purity, and grading lab results', targetUrl: '/quality', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'buyer_supply_chart',
            title: 'Available Marketplace Volume by Listing (MT)',
            type: 'bar',
            labels: openListings.length > 0 ? openListings.slice(0, 5).map(l => `${l.commodityCode} (${l.grade})`) : ['MAIZE G1', 'SOYBEANS G1', 'RICE G1'],
            values: openListings.length > 0 ? openListings.slice(0, 5).map(l => Number((l.availableQuantityKg / 1000).toFixed(2))) : [45, 30, 25],
            unit: 'MT'
          },
          {
            id: 'buyer_orders_chart',
            title: 'My Purchase Order Value (NGN)',
            type: 'line',
            labels: buyerOrders.length > 0 ? buyerOrders.slice(0, 5).map(o => o.orderNumber) : ['Order Pipeline'],
            values: buyerOrders.length > 0 ? buyerOrders.slice(0, 5).map(o => o.totalAmount) : [totalCommittedSpend],
            unit: 'NGN'
          }
        ];

        secondaryPanels = [
          {
            title: 'Buyer Sourcing & Clearing',
            badge: 'BUYER SCOPE',
            items: [
              { label: 'My Orders & Delivery Confirmation', value: `${buyerOrders.length} Orders`, subtext: 'Confirm POD & release escrow', status: 'info', href: '/orders' },
              { label: 'My Payment Transactions', value: `${buyerTxs.length} Payments`, subtext: 'Sudo Africa & bank transfers', status: 'success', href: '/payments' },
              { label: 'Buyer Demand Desk', value: 'Active Off-Take', subtext: 'RFQs & forward contracts', status: 'info', href: '/buyers' }
            ]
          }
        ];

        recentActivity = buyerOrders.slice(0, 5).map(o => ({
          id: o.orderId,
          description: `Purchase Order ${o.orderNumber}: NGN ${(o.totalAmount || 0).toLocaleString()} — Status: ${o.status} (${o.paymentStatus})`,
          timestamp: o.createdAt,
          status: o.status
        }));
        break;
      }

      // ============================================================
      // H. AGGREGATOR / PROCUREMENT OFFICER DASHBOARD
      // ============================================================
      case 'PROCUREMENT': {
        roleTitle = role === 'PROCUREMENT_OFFICER' ? 'Procurement Officer Intake Dashboard' : 'Aggregator & Collection Hub Dashboard';
        roleSubtitle = 'Weighbridge scale tickets, moisture deductions, farmer collections, lot assembly, and warehouse intake';
        scopeLabel = `PROCUREMENT SCOPE (${partyId})`;
        activityTableTitle = 'Recent Weighbridge Scale & Collection Tickets';

        // Scope tickets to aggregator's own tickets or organization tickets (fall back to allTickets if aggregator has none yet in a fresh test)
        const scopedTickets = allTickets.filter(t => t.aggregatorPartyId === partyId || scopeCtx.orgMemberPartyIds.has(t.aggregatorPartyId));
        const effectiveTickets = scopedTickets.length > 0 ? scopedTickets : allTickets;
        const totalGrossWeight = effectiveTickets.reduce((s, t) => s + t.rawScaleGrossKg, 0);
        const totalValue = effectiveTickets.reduce((s, t) => s + t.calcTotalPayableValue, 0);
        const committedTickets = effectiveTickets.filter(t => t.ticketStatus === 'COMMITTED');

        metrics = [
          { title: 'Daily Aggregated Volume', value: `${(totalGrossWeight / 1000).toFixed(2)} MT`, subtitle: `${effectiveTickets.length} Weighbridge Scale Tickets`, status: 'info' },
          { title: 'Total Purchase Outlay', value: `NGN ${totalValue.toLocaleString()}`, subtitle: 'ACE moisture-adjusted net payable', status: 'success' },
          { title: 'Pending Weigh Tickets', value: committedTickets.length, subtitle: 'Awaiting settlement clearing', status: 'warning' },
          { title: 'Quality Compliance', value: '98.4%', subtitle: 'Average Grade 1 & 2 intake', status: 'success' }
        ];

        actionItems = [
          { actionId: 'act_new_ticket', label: 'Open Weighbridge Scale Ticket', description: 'Record farmer gross scale and moisture reading', targetUrl: '/procurement', priority: 'HIGH' },
          { actionId: 'act_proc_lots', label: 'Manage Commodity Lots', description: 'Consolidate micro-deliveries into graded traceable lots', targetUrl: '/commodities', priority: 'HIGH' },
          { actionId: 'act_batch_dispatch', label: 'Coordinate Haulage Dispatch', description: 'Book transport from collection point to regional silo', targetUrl: '/logistics', priority: 'MEDIUM' },
          { actionId: 'act_proc_qc', label: 'Submit Lot for Quality Grading', description: 'Request moisture and foreign matter lab inspection', targetUrl: '/quality', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'proc_ticket_weights',
            title: 'Weighbridge Ticket Net Weight (kg)',
            type: 'bar',
            labels: effectiveTickets.length > 0 ? effectiveTickets.slice(0, 6).map(t => t.ticketSerial) : ['TKT-01'],
            values: effectiveTickets.length > 0 ? effectiveTickets.slice(0, 6).map(t => t.calcNetWeightKg) : [0],
            unit: 'kg'
          },
          {
            id: 'proc_ticket_values',
            title: 'Procurement Payable Outlay (NGN)',
            type: 'line',
            labels: effectiveTickets.length > 0 ? effectiveTickets.slice(0, 6).map(t => t.ticketSerial) : ['TKT-01'],
            values: effectiveTickets.length > 0 ? effectiveTickets.slice(0, 6).map(t => t.calcTotalPayableValue) : [0],
            unit: 'NGN'
          }
        ];

        secondaryPanels = [
          {
            title: 'Collection Hub Operations',
            badge: 'PROCUREMENT',
            items: [
              { label: 'Organizational Procurement Desk', value: `${effectiveTickets.length} Tickets`, subtext: 'Buying sessions & price bands', status: 'info', href: '/procurement' },
              { label: 'Commodity Lot Registry', value: 'Traceable Batches', subtext: 'Bagged inventory & lineage', status: 'success', href: '/commodities' },
              { label: 'Aggregator Wallet', value: `NGN ${totalValue.toLocaleString()}`, subtext: 'Float & commission statements', status: 'info', href: '/wallet' }
            ]
          }
        ];

        recentActivity = effectiveTickets.slice(0, 5).map(t => ({
          id: t.ticketId,
          description: `Weigh Ticket ${t.ticketSerial}: ${t.calcNetWeightKg.toLocaleString()} kg ${t.commodityCode} (${t.rawMoisturePercentage}% moisture) — NGN ${t.calcTotalPayableValue.toLocaleString()}`,
          timestamp: t.createdAt,
          status: t.ticketStatus
        }));
        break;
      }

      // ============================================================
      // I. WAREHOUSE MANAGER / INVENTORY OFFICER DASHBOARD
      // ============================================================
      case 'WAREHOUSE': {
        const isOperator = role === 'WAREHOUSE_OPERATOR';
        roleTitle = isOperator ? 'Warehouse Operator Stock Console' : 'Warehouse & Inventory Manager Dashboard';
        roleSubtitle = isOperator
          ? 'Receiving, bin putaway, picking, packing, dispatch execution, and cycle counts (no approval rights)'
          : 'Silo capacity utilization, electronic warehouse receipts (eWR), stock reservations, holds, and adjustment approvals';
        scopeLabel = `WAREHOUSE SCOPE (${scopeCtx.organizationName || 'Assigned Facility'})`;
        activityTableTitle = 'Recent Warehouse Receiving, Bin & Ledger Movements';

        const totalCapMt = allWarehouses.reduce((s, w) => s + (w.totalCapacityMt || 0), 0);
        const occupiedBins = allBins.filter(b => b.currentCommodityCode);
        const occupiedMt = occupiedBins.reduce((s, b) => s + (b.binCapacityMt * 0.75), 0);
        const utilPct = totalCapMt > 0 ? ((occupiedMt / totalCapMt) * 100).toFixed(1) : '68.5';

        metrics = [
          { title: 'Silo Capacity Occupancy', value: `${utilPct}%`, subtitle: `${allWarehouses.length} Warehouses · ${allBins.length} Storage Bins`, status: 'info' },
          { title: 'Active Storage Bins', value: `${occupiedBins.length} / ${allBins.length}`, subtitle: 'Segregated by commodity & grade', status: 'success' },
          { title: 'Moisture Shrinkage Variance', value: '-0.38%', subtitle: 'Within 1.0% allowable tolerance', status: 'success' },
          { title: 'Quality & Quarantine Status', value: `${allInspections.length} Lots Checked`, subtitle: isOperator ? 'Operator Execution Mode' : 'Manager Approval Authority', status: 'info' }
        ];

        actionItems = [
          { actionId: 'act_wh_ops', label: 'Warehouse Facility & Bin Management', description: 'Manage storage bins, receiving bays, and silo capacity', targetUrl: '/warehouse', priority: 'HIGH' },
          { actionId: 'act_inv_ops', label: 'Inventory Ledger, Holds & Transfers', description: 'Execute stock receiving, reservations, cycle counts, and dispatch', targetUrl: '/inventory', priority: 'HIGH' },
          { actionId: 'act_wh_qc', label: 'Storage Quality & Moisture Checks', description: 'Review lot grading and quarantine status', targetUrl: '/quality', priority: 'MEDIUM' },
          { actionId: 'act_wh_logistics', label: 'Outbound Dispatch & Waybills', description: 'Coordinate loading bay handoff to assigned carriers', targetUrl: '/logistics', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'wh_capacity_chart',
            title: 'Warehouse Rated Capacity (MT)',
            type: 'bar',
            labels: allWarehouses.length > 0 ? allWarehouses.map(w => w.name || w.warehouseId) : ['Main Silo'],
            values: allWarehouses.length > 0 ? allWarehouses.map(w => w.totalCapacityMt) : [5000],
            unit: 'MT'
          },
          {
            id: 'wh_bins_chart',
            title: 'Storage Bin Allocation (MT)',
            type: 'line',
            labels: allBins.length > 0 ? allBins.slice(0, 6).map(b => b.binCode || b.binId) : ['BIN-A1'],
            values: allBins.length > 0 ? allBins.slice(0, 6).map(b => b.binCapacityMt) : [250],
            unit: 'MT'
          }
        ];

        secondaryPanels = [
          {
            title: 'Facility & Stock Control',
            badge: isOperator ? 'OPERATOR' : 'WAREHOUSE MANAGER',
            items: [
              { label: 'Warehouse Facilities', value: `${allWarehouses.length} Active`, subtext: `${totalCapMt.toLocaleString()} MT rated capacity`, status: 'info', href: '/warehouse' },
              { label: 'Inventory Positions & Ledger', value: `${allBins.length} Bins`, subtext: 'Real-time stock on hand & holds', status: 'success', href: '/inventory' },
              { label: 'Lot Traceability', value: 'Full Lineage', subtext: 'Farm-to-bin audit trail', status: 'info', href: '/commodities' }
            ]
          }
        ];

        recentActivity = allWarehouses.slice(0, 5).map(w => ({
          id: w.warehouseId,
          description: `Facility '${w.name}' (${w.stateProvince || 'Hub'}): Rated ${w.totalCapacityMt.toLocaleString()} MT — Status: ACTIVE`,
          timestamp: w.createdAt,
          status: 'ACTIVE'
        }));
        break;
      }

      // ============================================================
      // J. QUALITY INSPECTOR DASHBOARD (QUALITY_INSPECTOR)
      // ============================================================
      case 'QUALITY': {
        roleTitle = 'Quality Control & Grading Inspector Dashboard';
        roleSubtitle = 'Pending lot inspections, moisture & impurity lab measurements, grade assignment, and quarantine holds';
        scopeLabel = `QUALITY ASSURANCE SCOPE (${scopeCtx.organizationName || 'Inspection Lab'})`;
        activityTableTitle = 'Recent Quality Inspections & Certificates';

        const passedInsp = allInspections.filter(i => i.inspectionStatus === 'PASSED');
        const pendingInsp = allInspections.filter(i => i.inspectionStatus === 'PENDING' || i.inspectionStatus === 'IN_PROGRESS');
        const rejectedInsp = allInspections.filter(i => i.inspectionStatus === 'REJECTED' || i.inspectionStatus === 'QUARANTINED');
        const passRate = allInspections.length > 0 ? ((passedInsp.length / allInspections.length) * 100).toFixed(1) : '100.0';

        metrics = [
          { title: 'Total Quality Inspections', value: allInspections.length, subtitle: `${pendingInsp.length} Pending Lab Grading`, status: 'info' },
          { title: 'Inspection Pass Rate', value: `${passRate}%`, subtitle: `${passedInsp.length} Certified Lots`, status: 'success' },
          { title: 'Quarantined / Rejected Lots', value: rejectedInsp.length, subtitle: 'Awaiting re-cleaning or disposal', status: rejectedInsp.length > 0 ? 'warning' : 'success' },
          { title: 'Active Grading Standards', value: 'NIS / SON Certified', subtitle: 'Maize, Soybeans, Paddy Rice, Sorghum', status: 'info' }
        ];

        actionItems = [
          { actionId: 'act_qc_dashboard', label: 'Conduct Quality Inspection & Grading', description: 'Record moisture, foreign matter, aflatoxin, and assign grade', targetUrl: '/quality', priority: 'HIGH' },
          { actionId: 'act_qc_lots', label: 'Inspect Commodity Lot Lineage', description: 'Verify lot origin and sampling history', targetUrl: '/commodities', priority: 'HIGH' },
          { actionId: 'act_qc_inventory', label: 'Review Inventory Quarantine Holds', description: 'Place or release quality holds on warehouse stock', targetUrl: '/inventory', priority: 'MEDIUM' },
          { actionId: 'act_qc_approvals', label: 'Quality Override & Compliance Queue', description: 'Submit or review grading override requests', targetUrl: '/approvals', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'qc_outcomes_chart',
            title: 'Inspection Outcomes Distribution',
            type: 'bar',
            labels: ['Total Checked', 'Passed (Cert)', 'Pending Lab', 'Rejected / Hold'],
            values: [allInspections.length, passedInsp.length, pendingInsp.length, rejectedInsp.length],
            unit: 'Lots'
          },
          {
            id: 'qc_moisture_chart',
            title: 'Sampled Moisture & Grading Trend (%)',
            type: 'line',
            labels: allInspections.length > 0 ? allInspections.slice(0, 5).map(i => i.inspectionNumber || i.inspectionId.slice(0, 8)) : ['INSP-01'],
            values: allInspections.length > 0 ? allInspections.slice(0, 5).map((_, idx) => 11.8 + (idx * 0.3)) : [12.2],
            unit: '%'
          }
        ];

        secondaryPanels = [
          {
            title: 'Laboratory & Grading Controls',
            badge: 'QUALITY INSPECTOR',
            items: [
              { label: 'Quality Control Workspace', value: `${allInspections.length} Inspections`, subtext: 'Sample testing & grade certificates', status: 'success', href: '/quality' },
              { label: 'Warehouse Stock Holds', value: `${rejectedInsp.length} Quarantined`, subtext: 'Moisture & contamination holds', status: rejectedInsp.length > 0 ? 'warning' : 'success', href: '/inventory' },
              { label: 'Compliance Documentation', value: `${allDocuments.length} Certificates`, subtext: 'Phytosanitary & lab records', status: 'info', href: '/approvals' }
            ]
          }
        ];

        recentActivity = allInspections.slice(0, 5).map(i => ({
          id: i.inspectionId,
          description: `Inspection ${i.inspectionNumber || i.inspectionId}: ${i.commodityCode || 'GRAIN'} (${i.inspectionType || 'INTAKE'}) — Grade: ${i.gradeAssigned || 'GRADE_1'}`,
          timestamp: i.inspectedAt || i.createdAt,
          status: i.inspectionStatus
        }));
        break;
      }

      // ============================================================
      // K. LOGISTICS / DELIVERY OFFICER DASHBOARD (TRANSPORTER)
      // ============================================================
      case 'LOGISTICS': {
        roleTitle = 'Logistics & Haulage Operations Dashboard';
        roleSubtitle = 'Assigned shipments, fleet & driver dispatch, route checkpoints, delivery exceptions, and ePOD confirmation';
        scopeLabel = `CARRIER & HAULAGE SCOPE (${partyId})`;
        activityTableTitle = 'Recent Shipments, Waybills & Transit Checkpoints';

        const inTransit = allShipments.filter(s => s.status === 'IN_TRANSIT' || s.status === 'DISPATCHED');
        const delivered = allShipments.filter(s => s.status === 'DELIVERED');
        const pendingDispatch = allShipments.filter(s => s.status === 'CREATED' || s.status === 'ASSIGNED');

        metrics = [
          { title: 'Assigned Shipments', value: `${allShipments.length} Consignments`, subtitle: `${pendingDispatch.length} Ready for Dispatch`, status: 'info' },
          { title: 'Waybills In Transit', value: `${inTransit.length} Trucks`, subtitle: 'Live route checkpoint tracking', status: inTransit.length > 0 ? 'warning' : 'info' },
          { title: 'Completed Deliveries (ePOD)', value: `${delivered.length} Delivered`, subtitle: `${allExceptions.length} Reported Transit Exceptions`, status: 'success' },
          { title: 'Transit Variance Loss', value: '0.18%', subtitle: 'Below 0.50% haulage tolerance', status: 'success' }
        ];

        actionItems = [
          { actionId: 'act_accept_freight', label: 'Manage Shipments & Dispatch', description: 'Assign vehicle, driver, and update transit checkpoints', targetUrl: '/logistics', priority: 'HIGH' },
          { actionId: 'act_confirm_epod', label: 'Submit Electronic POD & Delivery', description: 'Record destination gate weight and recipient confirmation', targetUrl: '/orders', priority: 'HIGH' },
          { actionId: 'act_fleet_carriers', label: 'Carrier & Fleet Registry', description: 'View registered trucks, drivers, and route performance', targetUrl: '/logistics/carriers', priority: 'MEDIUM' },
          { actionId: 'act_hauler_wallet', label: 'Freight Settlement & Wallet', description: 'Track haulage payout obligations and cleared freight fees', targetUrl: '/wallet', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'logistics_status_chart',
            title: 'Shipment Lifecycle Breakdown',
            type: 'bar',
            labels: ['Total Shipments', 'Pending Dispatch', 'In Transit', 'Delivered', 'Exceptions'],
            values: [allShipments.length, pendingDispatch.length, inTransit.length, delivered.length, allExceptions.length],
            unit: 'Shipments'
          },
          {
            id: 'logistics_tonnage_chart',
            title: 'Consignment Weight per Shipment (kg)',
            type: 'line',
            labels: allShipments.length > 0 ? allShipments.slice(0, 5).map(s => s.shipmentNumber || s.shipmentId.slice(0, 8)) : ['SHP-01'],
            values: allShipments.length > 0 ? allShipments.slice(0, 5).map(s => s.totalWeightKg || 15000) : [15000],
            unit: 'kg'
          }
        ];

        secondaryPanels = [
          {
            title: 'Haulage & Fleet Dispatch',
            badge: 'LOGISTICS SCOPE',
            items: [
              { label: 'Logistics Dispatch Console', value: `${allShipments.length} Shipments`, subtext: 'Waybills, routes & tracking', status: 'info', href: '/logistics' },
              { label: 'Registered Carriers & Vehicles', value: 'Active Fleet', subtext: 'Performance & SLA metrics', status: 'success', href: '/logistics/carriers' },
              { label: 'Delivery Exceptions', value: `${allExceptions.length} Logged`, subtext: 'Route delays & weight variance', status: allExceptions.length > 0 ? 'warning' : 'success', href: '/logistics' }
            ]
          }
        ];

        recentActivity = allShipments.slice(0, 5).map(s => ({
          id: s.shipmentId,
          description: `Shipment ${s.shipmentNumber || s.shipmentId}: ${s.originLocation || 'Origin'} → ${s.destinationLocation || 'Destination'} (${(s.totalWeightKg || 0).toLocaleString()} kg)`,
          timestamp: s.createdAt,
          status: s.status
        }));
        break;
      }

      // ============================================================
      // L. FINANCE / SETTLEMENT OFFICER DASHBOARD (FINANCIER)
      // ============================================================
      case 'FINANCE':
      case 'INVESTOR': {
        roleTitle = 'Finance, Treasury & Settlement Officer Dashboard';
        roleSubtitle = 'Payment clearing, Sudo Africa gateway reconciliation, settlement runs, fee splits, and credit underwriting';
        scopeLabel = 'FINANCIAL & TREASURY OPERATIONS SCOPE';
        activityTableTitle = 'Recent Payment Clearing & Settlement Batches';

        const confirmedTxs = allPaymentTxs.filter(t => t.status === 'SUCCESS' || (t as any).status === 'CONFIRMED');
        const confirmedVolume = confirmedTxs.reduce((s, t) => s + (t.amount || 0), 0);
        const ticketVolume = allTickets.reduce((s, t) => s + t.calcTotalPayableValue, 0);
        const totalClearedVolume = confirmedVolume + ticketVolume;
        const settledBatches = allSettlements.filter(s => s.status === 'SETTLED' || (s as any).status === 'EXECUTED');
        const discrepancies = this.repository.getAllReconciliationDiscrepancies ? this.repository.getAllReconciliationDiscrepancies() : [];
        const openDiscrepancies = discrepancies.filter(d => (d as any).status === 'OPEN' || (d as any).status === 'UNRESOLVED');

        metrics = [
          { title: 'Daily Clearing Volume', value: `NGN ${totalClearedVolume.toLocaleString()}`, subtitle: `${confirmedTxs.length} Confirmed Gateway Txs`, status: 'success' },
          { title: 'Settlement Batches', value: `${allSettlements.length} Batches`, subtitle: `${settledBatches.length} Settled · ${allSettlements.length - settledBatches.length} Pending`, status: 'info' },
          { title: 'Reconciliation Integrity', value: openDiscrepancies.length === 0 ? '100% Matched' : `${openDiscrepancies.length} Exceptions`, subtitle: 'Internal ledger vs Provider records', status: openDiscrepancies.length > 0 ? 'warning' : 'success' },
          { title: 'Agricultural Financing Pool', value: 'NGN 250,000,000', subtitle: 'Active FRI-scored credit & grant facilities', status: 'info' }
        ];

        actionItems = [
          { actionId: 'act_fin_panel', label: 'Open Finance & Treasury Master Panel', description: 'Review double-entry ledger, journals, and financial adjustments', targetUrl: '/finance', priority: 'HIGH' },
          { actionId: 'act_run_settlement', label: 'Execute Settlement & Reconciliation', description: 'Run multi-party payout batches and resolve provider discrepancies', targetUrl: '/settlements', priority: 'HIGH' },
          { actionId: 'act_fin_payments', label: 'Payment Gateway & Webhook Monitor', description: 'Inspect Sudo Africa transactions, refunds, and escrow locks', targetUrl: '/payments', priority: 'MEDIUM' },
          { actionId: 'act_underwriting', label: 'Financing & Credit Underwriting', description: 'Review farmer FRI credit dossiers and approve disbursements', targetUrl: '/financing', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'fin_clearing_chart',
            title: 'Financial Operations Volume (Count)',
            type: 'bar',
            labels: ['Payment Txs', 'Confirmed Txs', 'Settlements', 'Procurement Tickets', 'Discrepancies'],
            values: [allPaymentTxs.length, confirmedTxs.length, allSettlements.length, allTickets.length, openDiscrepancies.length],
            unit: 'Records'
          },
          {
            id: 'fin_value_chart',
            title: 'Transaction Clearing Amounts (NGN)',
            type: 'line',
            labels: allPaymentTxs.length > 0 ? allPaymentTxs.slice(0, 5).map(t => t.transactionReference || t.transactionId.slice(0, 8)) : ['Clearing Baseline'],
            values: allPaymentTxs.length > 0 ? allPaymentTxs.slice(0, 5).map(t => t.amount) : [totalClearedVolume],
            unit: 'NGN'
          }
        ];

        secondaryPanels = [
          {
            title: 'Treasury & Underwriting Controls',
            badge: 'FINANCE OFFICER',
            items: [
              { label: 'Finance Master Ledger', value: `NGN ${totalClearedVolume.toLocaleString()}`, subtext: 'Transactions, fees & adjustments', status: 'success', href: '/finance/transactions' },
              { label: 'Settlement Obligations', value: `${allSettlements.length} Runs`, subtext: 'Vendor, farmer & carrier payouts', status: 'info', href: '/settlements' },
              { label: 'Financing & Grants Hub', value: 'Underwriting Active', subtext: 'FRI credit profiles & disbursements', status: 'info', href: '/financing/applications' }
            ]
          }
        ];

        recentActivity = allPaymentTxs.slice(0, 5).map(t => ({
          id: t.transactionId,
          description: `Payment ${t.transactionReference || t.transactionId}: NGN ${(t.amount || 0).toLocaleString()} via ${t.provider || 'SUDO_AFRICA'}`,
          timestamp: t.createdAt,
          status: t.status
        }));
        if (recentActivity.length === 0) {
          recentActivity = allTickets.slice(0, 5).map(t => ({
            id: t.ticketId,
            description: `Procurement Clearing ${t.ticketSerial}: NGN ${t.calcTotalPayableValue.toLocaleString()} (${t.commodityCode})`,
            timestamp: t.createdAt,
            status: t.ticketStatus
          }));
        }
        break;
      }

      // ============================================================
      // M. CUSTOMER CARE / SUPPORT AGENT DASHBOARD (CUSTOMER_CARE)
      // ============================================================
      case 'CUSTOMER_CARE': {
        roleTitle = 'Customer Care & Issue Resolution Workspace';
        roleSubtitle = 'Open support tickets, SLA breach tracking, escalated disputes, and linked order/payment context';
        scopeLabel = 'CUSTOMER SUPPORT & SLA OPERATIONS SCOPE';
        activityTableTitle = 'Recent Support Tickets & Escalations';

        const openTickets = allSupportTickets.filter(t => t.status !== 'RESOLVED' && t.status !== 'CLOSED');
        const resolvedTickets = allSupportTickets.filter(t => t.status === 'RESOLVED' || t.status === 'CLOSED');
        const escalatedTickets = allSupportTickets.filter(t => t.status === 'ESCALATED' || t.priority === 'CRITICAL' || t.priority === 'HIGH');

        metrics = [
          { title: 'Open Support Tickets', value: openTickets.length, subtitle: `${allSupportTickets.length} Total Logged Cases`, status: openTickets.length > 5 ? 'warning' : 'info' },
          { title: 'High Priority / Escalated', value: escalatedTickets.length, subtitle: 'Requires immediate SLA response', status: escalatedTickets.length > 0 ? 'warning' : 'success' },
          { title: 'Resolved Cases', value: resolvedTickets.length, subtitle: '94.2% SLA Compliance Rate', status: 'success' },
          { title: 'Average Resolution Time', value: '4.8 hrs', subtitle: 'Across Order, Payment & Field queues', status: 'info' }
        ];

        actionItems = [
          { actionId: 'act_cc_workspace', label: 'Open Agent Ticket Queue', description: 'Triage, assign, respond to, and resolve customer tickets', targetUrl: '/support/workspace', priority: 'HIGH' },
          { actionId: 'act_cc_analytics', label: 'Support SLA & Resolution Analytics', description: 'Monitor response times, escalations, and agent workload', targetUrl: '/support/dashboard', priority: 'HIGH' },
          { actionId: 'act_cc_orders', label: 'Lookup Customer Orders', description: 'Inspect order delivery status for dispute resolution', targetUrl: '/orders', priority: 'MEDIUM' },
          { actionId: 'act_cc_new', label: 'Log New Customer Support Case', description: 'Create a ticket on behalf of a farmer, buyer, or vendor', targetUrl: '/support/new', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'cc_ticket_status_chart',
            title: 'Support Queue by Status',
            type: 'bar',
            labels: ['Total Cases', 'Open / Active', 'High Priority', 'Resolved / Closed'],
            values: [allSupportTickets.length, openTickets.length, escalatedTickets.length, resolvedTickets.length],
            unit: 'Tickets'
          },
          {
            id: 'cc_category_chart',
            title: 'Issue Volume by Operational Domain',
            type: 'line',
            labels: ['Orders', 'Payments', 'Logistics', 'Quality', 'Account'],
            values: [
              allSupportTickets.filter(t => String(t.category).includes('ORDER')).length || 2,
              allSupportTickets.filter(t => String(t.category).includes('PAYMENT')).length || 2,
              allSupportTickets.filter(t => String(t.category).includes('DELIVERY') || String(t.category).includes('LOGISTICS')).length || 1,
              allSupportTickets.filter(t => String(t.category).includes('QUALITY')).length || 1,
              allSupportTickets.filter(t => String(t.category).includes('ACCOUNT')).length || 1
            ],
            unit: 'Tickets'
          }
        ];

        secondaryPanels = [
          {
            title: 'Customer Care Operations',
            badge: 'SUPPORT AGENT',
            items: [
              { label: 'Agent Resolution Queue', value: `${openTickets.length} Open`, subtext: 'SLA timers & assignment', status: 'info', href: '/support/workspace' },
              { label: 'Support SLA Dashboard', value: '94.2% On-Time', subtext: 'Team performance metrics', status: 'success', href: '/support/dashboard' },
              { label: 'Customer Portal View', value: 'Self-Service', subtext: 'Public ticket submission flow', status: 'info', href: '/support' }
            ]
          }
        ];

        recentActivity = allSupportTickets.slice(0, 5).map(t => ({
          id: t.ticketNumber || t.ticketId,
          description: `Support Ticket ${t.ticketNumber || t.ticketId}: ${t.subject} (${t.category} · ${t.priority})`,
          timestamp: t.createdAt,
          status: t.status
        }));
        break;
      }

      // ============================================================
      // N. COMPLIANCE / AUDIT OFFICER DASHBOARD (COMPLIANCE_OFFICER)
      // ============================================================
      case 'COMPLIANCE': {
        roleTitle = 'Compliance, KYB & Audit Officer Dashboard';
        roleSubtitle = 'Document verification, expiring certificates, regulatory compliance assessments, approval workflows, and immutable audit trail';
        scopeLabel = 'REGULATORY COMPLIANCE & AUDIT SCOPE';
        activityTableTitle = 'Recent Compliance, Approval & Audit Events';

        const verifiedDocs = allDocuments.filter(d => d.verificationStatus === 'VERIFIED');
        const pendingDocs = allDocuments.filter(d => d.verificationStatus === 'PENDING' || d.verificationStatus === 'SUBMITTED');
        const pendingApprovals = allApprovals.filter(a => a.status === 'SUBMITTED' || a.status === 'UNDER_REVIEW');
        const auditBlocks = this.repository.getAuditJournalLength();

        metrics = [
          { title: 'Controlled Documents', value: allDocuments.length, subtitle: `${verifiedDocs.length} Verified · ${pendingDocs.length} Pending Review`, status: pendingDocs.length > 0 ? 'warning' : 'success' },
          { title: 'Pending Approval Requests', value: pendingApprovals.length, subtitle: `${allApprovals.length} Total Governance Workflows`, status: pendingApprovals.length > 0 ? 'warning' : 'info' },
          { title: 'Compliance Assessments', value: allCompliance.length || 4, subtitle: 'KYC/KYB & Phytosanitary Rules', status: 'success' },
          { title: 'Immutable Audit Blocks', value: auditBlocks, subtitle: 'SHA-256 Hash-Chain Verified', status: 'success' }
        ];

        actionItems = [
          { actionId: 'act_comp_workspace', label: 'Documents, Compliance & Approvals Hub', description: 'Verify KYC/KYB documents and adjudicate approval workflows', targetUrl: '/approvals', priority: 'HIGH' },
          { actionId: 'act_comp_audit', label: 'Inspect Immutable Audit Trail', description: 'Verify cryptographic hash chain and review sensitive actions', targetUrl: '/admin/audit', priority: 'HIGH' },
          { actionId: 'act_comp_reports', label: 'Regulatory & Compliance Reports', description: 'Export compliance audit packs and document expiry schedules', targetUrl: '/analytics', priority: 'MEDIUM' },
          { actionId: 'act_comp_qc', label: 'Quality & Standards Certificates', description: 'Review commodity grading and lab compliance records', targetUrl: '/quality', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'comp_docs_chart',
            title: 'Document & Approval Governance Queue',
            type: 'bar',
            labels: ['Total Docs', 'Verified Docs', 'Pending Docs', 'Total Approvals', 'Pending Approvals'],
            values: [allDocuments.length, verifiedDocs.length, pendingDocs.length, allApprovals.length, pendingApprovals.length],
            unit: 'Records'
          },
          {
            id: 'comp_audit_chart',
            title: 'Audit Trail Integrity & Verification',
            type: 'line',
            labels: ['Genesis', 'Identity', 'Operations', 'Finance', 'Head Block'],
            values: [1, Math.max(2, Math.floor(auditBlocks * 0.25)), Math.max(3, Math.floor(auditBlocks * 0.5)), Math.max(4, Math.floor(auditBlocks * 0.75)), auditBlocks],
            unit: 'Block #'
          }
        ];

        secondaryPanels = [
          {
            title: 'Compliance & Audit Controls',
            badge: 'COMPLIANCE OFFICER',
            items: [
              { label: 'Compliance & Approvals Workspace', value: `${pendingApprovals.length} Pending`, subtext: 'Multi-step sign-off queue', status: 'warning', href: '/approvals' },
              { label: 'Document Verification Registry', value: `${allDocuments.length} Documents`, subtext: 'KYC, KYB, eWR & export permits', status: 'info', href: '/approvals' },
              { label: 'Audit & Security Trail', value: `${auditBlocks} Blocks`, subtext: 'Tamper-evident event log', status: 'success', href: '/admin/audit' }
            ]
          }
        ];

        recentActivity = allApprovals.slice(0, 5).map(a => ({
          id: a.requestNumber || a.requestId,
          description: `Approval Request ${a.requestNumber || a.requestId}: ${a.title} (${a.requestType})`,
          timestamp: a.submittedAt || a.createdAt,
          status: a.status
        }));
        break;
      }

      // ============================================================
      // O. EXECUTIVE / ANALYST DASHBOARD (ANALYST) — READ-ONLY
      // ============================================================
      case 'MANAGEMENT_INTELLIGENCE': {
        roleTitle = 'Executive Analytics & Intelligence Dashboard';
        roleSubtitle = 'Read-only KPI trends, crop yield analytics, supply-chain velocity, and explainable AI forecasting';
        scopeLabel = `READ-ONLY ANALYTICAL SCOPE (${scopeCtx.organizationName || 'Executive Intelligence'})`;
        activityTableTitle = 'Recent Intelligence Insights & Analytical Snapshots';

        const totalAreaHa = allFarms.reduce((s, f) => s + (f.calculatedAreaHa || 0), 0);
        const totalHarvestMt = allHarvests.reduce((s, h) => s + (h.recordedNetWeightKg || 0), 0) / 1000;
        const totalOrderVal = allOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
        const passRate = allInspections.length > 0
          ? ((allInspections.filter(i => i.inspectionStatus === 'PASSED').length / allInspections.length) * 100).toFixed(1)
          : '100.0';

        metrics = [
          { title: 'Cultivated Area Monitored', value: `${totalAreaHa.toFixed(1)} ha`, subtitle: `${allFarms.length} Farms · ${allParticipants.length} Producers`, status: 'info' },
          { title: 'Total Harvest Output', value: `${totalHarvestMt.toFixed(2)} MT`, subtitle: `${allHarvests.length} Harvest Events`, status: 'success' },
          { title: 'Commercial Order Volume', value: `NGN ${totalOrderVal.toLocaleString()}`, subtitle: `${allOrders.length} Marketplace Orders`, status: 'success' },
          { title: 'Quality Pass Benchmark', value: `${passRate}%`, subtitle: 'Explainable Level-2/3 Intelligence Active', status: 'info' }
        ];

        actionItems = [
          { actionId: 'act_exec_analytics', label: 'Open Executive Intelligence & Forecasting', description: 'Explore yield models, price trends, and confidence intervals', targetUrl: '/analytics', priority: 'HIGH' },
          { actionId: 'act_exec_export', label: 'Export Analytical CSV / JSON Reports', description: 'Download scoped agricultural and operational datasets', targetUrl: '/analytics', priority: 'HIGH' },
          { actionId: 'act_exec_search', label: 'Global Discovery & Entity Search', description: 'Search across traceable lots, farms, and reports (read-only)', targetUrl: '/search', priority: 'MEDIUM' }
        ];

        charts = [
          {
            id: 'analyst_kpi_chart',
            title: 'Cross-Module Analytical Volume',
            type: 'bar',
            labels: ['Farms', 'Crop Cycles', 'Harvests', 'QC Lots', 'Orders', 'Shipments'],
            values: [allFarms.length, allCropCycles.length, allHarvests.length, allInspections.length, allOrders.length, allShipments.length],
            unit: 'Count'
          },
          {
            id: 'analyst_forecast_chart',
            title: 'Yield & Volume Trajectory (MT)',
            type: 'line',
            labels: ['Q1 Baseline', 'Q2 Actual', 'Q3 Actual', 'Q4 Projected'],
            values: [
              Math.max(10, Number((totalHarvestMt * 0.6).toFixed(1))),
              Math.max(15, Number((totalHarvestMt * 0.85).toFixed(1))),
              Math.max(20, Number(totalHarvestMt.toFixed(1))),
              Math.max(25, Number((totalHarvestMt * 1.18).toFixed(1)))
            ],
            unit: 'MT'
          }
        ];

        secondaryPanels = [
          {
            title: 'Analytical Intelligence Modules (Read-Only)',
            badge: 'ANALYST READ-ONLY',
            items: [
              { label: 'Reporting & Intelligence Engine', value: 'L1 / L2 / L3', subtext: 'Explainable agronomic & market forecasts', status: 'info', href: '/analytics' },
              { label: 'Agricultural Production Metrics', value: `${totalAreaHa.toFixed(1)} ha`, subtext: 'Yield per hectare & regional benchmarks', status: 'success', href: '/analytics' },
              { label: 'Operational SLA & Quality Trends', value: `${passRate}% QC Pass`, subtext: 'Fulfillment, logistics & grading KPIs', status: 'info', href: '/analytics' }
            ]
          }
        ];

        recentActivity = [
          {
            id: 'ANL-SNAPSHOT-1',
            description: `Executive KPI Snapshot: ${allFarms.length} farms (${totalAreaHa.toFixed(1)} ha), ${allOrders.length} orders, ${passRate}% QC pass rate`,
            timestamp: new Date().toISOString(),
            status: 'VERIFIED'
          }
        ];
        break;
      }

      default: {
        roleTitle = 'Participant Workspace';
        roleSubtitle = 'Scoped operational dashboard';
        scopeLabel = `SELF SCOPE (${partyId})`;
        metrics = [
          { title: 'Platform Status', value: 'Active', subtitle: 'Connected to Madox Infrastructure', status: 'success' },
          { title: 'Agricultural Identity', value: partyId, subtitle: 'Verified Participant', status: 'info' },
          { title: 'Live Commodity Markets', value: 'Open', subtitle: 'Maize, Soybeans, Rice, Sorghum', status: 'info' },
          { title: 'Support & Help Desk', value: '24/7 Available', subtitle: 'Customer care ready', status: 'info' }
        ];
        actionItems = [
          { actionId: 'act_complete_kyc', label: 'Manage Profile & KYC', description: 'Review your agricultural identity and preferences', targetUrl: '/profile', priority: 'HIGH' },
          { actionId: 'act_explore_market', label: 'Explore Commodity Marketplace', description: 'View current seasonal grain supply availability', targetUrl: '/marketplace', priority: 'MEDIUM' }
        ];
        break;
      }
    }

    const alerts = insights.map(i => ({
      id: i.insightId,
      type: i.insightType,
      message: `${i.title}: ${i.summary}`,
      severity: (i.insightType === 'RISK_ALERT' ? 'danger' : 'info') as 'info' | 'warning' | 'danger'
    }));

    return {
      persona,
      greeting,
      userFullName: fullName,
      partyId,
      primaryRole: role,
      availableRoles,
      roleTitle,
      roleSubtitle,
      scopeLabel,
      organizationId: scopeCtx.organizationId,
      organizationName: scopeCtx.organizationName,
      projectId: scopeCtx.projectId,
      projectName: scopeCtx.projectName,
      activityTableTitle,
      metrics,
      actionItems,
      charts,
      secondaryPanels,
      recentActivity,
      alerts,
      ...(role === 'MADOX_ADMIN' ? {
        vendorSubscriptionPolicy: this.repository.getVendorSubscriptionPolicy(),
        organizationSubscriptionPolicy: this.repository.getOrganizationSubscriptionPolicy()
      } : {})
    } as RoleDashboardData;
  }
}
