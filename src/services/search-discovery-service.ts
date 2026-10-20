/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 36 — Search, Discovery & Global Navigation Service
 *
 * Provides a unified, fast, context-aware global search, autocomplete,
 * discovery filtering, and navigation catalog across Modules 1–35.
 * Strictly enforces RBAC, organization/project boundaries, and record ownership.
 *
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { MatipRepository } from '../database/in-memory-store.ts';
import type { AuthorizationContext } from '../types/authorization.ts';
import type {
  SearchRecordCategory,
  SearchSortOption,
  GlobalSearchQuery,
  SearchResultItem,
  SearchCategoryFacet,
  SearchStatusFacet,
  GlobalSearchResponse,
  SearchSuggestionItem,
  SearchSuggestionsResponse,
  RecentSearchEntry,
  RecentRecordVisit,
  NavigationDestinationItem
} from '../types/search-discovery.ts';

export const SEARCH_CATEGORY_META: Record<
  SearchRecordCategory,
  { label: string; icon: string; order: number }
> = {
  FARMERS_PARTICIPANTS: { label: 'Farmers & Participants', icon: 'users', order: 1 },
  ORGANIZATIONS_PROJECTS: { label: 'Organizations & Projects', icon: 'building', order: 2 },
  FARMS_LAND: { label: 'Farms & Land Records', icon: 'map-pin', order: 3 },
  PRODUCTION_FIELD_OPS: { label: 'Production & Field Operations', icon: 'Sprout', order: 4 },
  HARVESTS_COMMODITY_LOTS: { label: 'Harvests & Commodity Lots', icon: 'layers', order: 5 },
  VENDORS_SUPPLIERS: { label: 'Vendors & Suppliers', icon: 'briefcase', order: 6 },
  BUYERS_CUSTOMERS: { label: 'Buyers & Customers', icon: 'shopping-cart', order: 7 },
  MARKETPLACE_LISTINGS: { label: 'Marketplace Listings', icon: 'tag', order: 8 },
  PROCUREMENT_RECORDS: { label: 'Procurement & Weighbridge', icon: 'scale', order: 9 },
  WAREHOUSES_INVENTORY: { label: 'Warehouses & Inventory', icon: 'warehouse', order: 10 },
  QUALITY_INSPECTIONS: { label: 'Quality Control & Grading', icon: 'shield-check', order: 11 },
  ORDERS_DELIVERIES: { label: 'Orders, Logistics & Delivery', icon: 'truck', order: 12 },
  PAYMENTS_SETTLEMENTS: { label: 'Payments, Settlements & Finance', icon: 'credit-card', order: 13 },
  FINANCING_GRANTS: { label: 'Financing, Grants & Capital', icon: 'landmark', order: 14 },
  CUSTOMER_CARE_TICKETS: { label: 'Customer Care & Support Tickets', icon: 'headset', order: 15 },
  DOCUMENTS_COMPLIANCE: { label: 'Documents & Compliance', icon: 'file-check', order: 16 },
  APPROVAL_REQUESTS: { label: 'Approval Workflows', icon: 'check-circle', order: 17 },
  REPORTS_INTELLIGENCE: { label: 'Reports, Analytics & Intelligence', icon: 'bar-chart-3', order: 18 },
  NAVIGATION_DESTINATIONS: { label: 'Platform Navigation & Workspaces', icon: 'compass', order: 19 }
};

interface PlatformNavCatalogEntry extends NavigationDestinationItem {
  allowedRoles?: string[]; // undefined = all authenticated roles
}

const PLATFORM_NAVIGATION_CATALOG: PlatformNavCatalogEntry[] = [
  {
    id: 'nav_dashboard',
    label: 'Executive & Role Dashboard',
    groupTitle: 'Core Workspaces',
    description: 'Real-time operational telemetry, KPIs, and role-aware activity summary.',
    url: '/dashboard',
    icon: 'chart-bar',
    keywords: ['dashboard', 'home', 'overview', 'executive', 'summary', 'kpi']
  },
  {
    id: 'nav_search',
    label: 'Global Search & Discovery',
    groupTitle: 'Core Workspaces',
    description: 'Unified cross-module search, entity lookup, and filtered record discovery.',
    url: '/search',
    icon: 'search',
    keywords: ['search', 'find', 'discover', 'lookup', 'directory', 'navigation']
  },
  {
    id: 'nav_notifications',
    label: 'Notification Center',
    groupTitle: 'Core Workspaces',
    description: 'In-app notifications, workflow alerts, and communication preferences.',
    url: '/notifications',
    icon: 'bell',
    keywords: ['notifications', 'inbox', 'alerts', 'messages', 'preferences']
  },
  {
    id: 'nav_profile',
    label: 'Agricultural Passport & Profile',
    groupTitle: 'Core Workspaces',
    description: 'Manage personal identity, organization memberships, security, and sessions.',
    url: '/profile',
    icon: 'shield-check',
    keywords: ['profile', 'account', 'settings', 'security', 'password', 'sessions', 'passport']
  },
  {
    id: 'nav_wallet',
    label: 'Digital Wallet & Ledger',
    groupTitle: 'Core Workspaces',
    description: 'View wallet balances, escrow holds, and transaction history.',
    url: '/wallet',
    icon: 'credit-card',
    keywords: ['wallet', 'balance', 'ledger', 'escrow', 'funds']
  },
  {
    id: 'nav_farms',
    label: 'Farms & Polygons',
    groupTitle: 'Production & Field',
    description: 'Farm plots, GPS boundary polygons, soil profiles, and land records.',
    url: '/farms',
    icon: 'map-pin',
    keywords: ['farms', 'land', 'plots', 'gps', 'polygons', 'hectares', 'geographies', 'farmers', 'participants'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'FIELD_OFFICER', 'FARMER', 'ANALYST']
  },
  {
    id: 'nav_production',
    label: 'Crop Cycles & Yields',
    groupTitle: 'Production & Field',
    description: 'Seasonal crop cycles, agronomic field operations, and harvest events.',
    url: '/production',
    icon: 'leaf',
    keywords: ['production', 'crops', 'cycles', 'harvests', 'agronomy', 'field', 'yield'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'FIELD_OFFICER', 'FARMER', 'ANALYST']
  },
  {
    id: 'nav_procurement',
    label: 'Weighbridge Intake & Procurement',
    groupTitle: 'Production & Field',
    description: 'Field aggregation intake, electronic weighbridge tickets, and moisture deductions.',
    url: '/procurement',
    icon: 'scale',
    keywords: ['procurement', 'weighbridge', 'tickets', 'intake', 'aggregation', 'suppliers'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'SUPPLIER', 'BUYER', 'PROCESSOR', 'ANALYST']
  },
  {
    id: 'nav_warehouses',
    label: 'Warehouses & Silos',
    groupTitle: 'Supply Chain & Storage',
    description: 'Physical storage silos, storage bins, and warehouse capacity.',
    url: '/warehouse',
    icon: 'warehouse',
    keywords: ['warehouses', 'silos', 'storage', 'bins', 'capacity'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'QUALITY_INSPECTOR', 'ANALYST']
  },
  {
    id: 'nav_inventory',
    label: 'Physical Inventory & Lots',
    groupTitle: 'Supply Chain & Storage',
    description: 'Authoritative physical stock positions, reservations, warehouse receipts, and lot traceability.',
    url: '/inventory',
    icon: 'scale',
    keywords: ['inventory', 'stock', 'lots', 'receipts', 'traceability', 'movements'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'SUPPLIER', 'BUYER', 'PROCESSOR', 'QUALITY_INSPECTOR', 'FINANCIER', 'ANALYST']
  },
  {
    id: 'nav_quality',
    label: 'Quality Control & Grading',
    groupTitle: 'Supply Chain & Storage',
    description: 'Commodity grading standards, laboratory inspections, moisture & aflatoxin testing.',
    url: '/quality',
    icon: 'shield-check',
    keywords: ['quality', 'grading', 'inspections', 'standards', 'moisture', 'aflatoxin', 'qc'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'QUALITY_INSPECTOR', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'SUPPLIER', 'BUYER', 'PROCESSOR', 'COMPLIANCE_OFFICER', 'ANALYST']
  },
  {
    id: 'nav_logistics',
    label: 'Logistics & Haulage',
    groupTitle: 'Supply Chain & Storage',
    description: 'Fleet transporters, shipments, electronic waybills, and corridor transit tracking.',
    url: '/logistics',
    icon: 'truck',
    keywords: ['logistics', 'shipments', 'waybills', 'transporters', 'fleet', 'dispatch', 'tracking'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'TRANSPORTER', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'SUPPLIER', 'BUYER', 'PROCESSOR', 'CUSTOMER_CARE', 'ANALYST']
  },
  {
    id: 'nav_orders',
    label: 'Orders & Fulfillment',
    groupTitle: 'Supply Chain & Storage',
    description: 'Commercial marketplace orders, multi-vendor fulfillment, and Proof of Delivery (POD).',
    url: '/orders',
    icon: 'credit-card',
    keywords: ['orders', 'marketplace', 'fulfillment', 'delivery', 'pod', 'checkout', 'trade'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'SUPPLIER', 'BUYER', 'PROCESSOR', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'TRANSPORTER', 'CUSTOMER_CARE', 'FINANCIER', 'ANALYST']
  },
  {
    id: 'nav_finance',
    label: 'Finance & Treasury Panel',
    groupTitle: 'Financial & Compliance',
    description: 'Platform revenue, escrow clearing, financial ledger, and approved adjustments.',
    url: '/finance',
    icon: 'dollar-sign',
    keywords: ['finance', 'treasury', 'ledger', 'revenue', 'adjustments', 'escrow'],
    allowedRoles: ['MADOX_ADMIN', 'FINANCIER']
  },
  {
    id: 'nav_financing',
    label: 'Capital & Grants',
    groupTitle: 'Financial & Compliance',
    description: 'Working capital facilities, catalytic grants, credit underwriting, and disbursements.',
    url: '/financing',
    icon: 'credit-card',
    keywords: ['financing', 'grants', 'loans', 'capital', 'credit', 'applications', 'boa', 'nirsal'],
    allowedRoles: ['MADOX_ADMIN', 'FINANCIER', 'PROGRAMME_MANAGER', 'NGO_MANAGER', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'FARMER', 'SUPPLIER', 'AGGREGATOR', 'BUYER', 'PROCESSOR', 'ANALYST']
  },
  {
    id: 'nav_payments',
    label: 'Payments & Escrow',
    groupTitle: 'Financial & Compliance',
    description: 'Verified payment intents, Sudo Africa virtual accounts, and gateway transactions.',
    url: '/payments',
    icon: 'credit-card',
    keywords: ['payments', 'escrow', 'transactions', 'sudo africa', 'gateway', 'receipts'],
    allowedRoles: ['MADOX_ADMIN', 'FINANCIER', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'FARMER', 'SUPPLIER', 'BUYER', 'PROCESSOR', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'CUSTOMER_CARE']
  },
  {
    id: 'nav_settlements',
    label: 'Settlement Pipeline',
    groupTitle: 'Financial & Compliance',
    description: 'Vendor settlement batches, fee schedules, commissions, and bank reconciliation.',
    url: '/settlements',
    icon: 'credit-card',
    keywords: ['settlements', 'fees', 'commissions', 'payouts', 'reconciliation'],
    allowedRoles: ['MADOX_ADMIN', 'FINANCIER', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'FARMER', 'SUPPLIER', 'BUYER', 'PROCESSOR', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'CUSTOMER_CARE']
  },
  {
    id: 'nav_intelligence',
    label: 'Financing Dossier (FRI)',
    groupTitle: 'Financial & Compliance',
    description: 'Financing Readiness Index (FRI) underwriting and creditworthiness dossier.',
    url: '/financing/readiness',
    icon: 'file-text',
    keywords: ['intelligence', 'fri', 'readiness', 'scoring', 'dossier', 'risk'],
    allowedRoles: ['MADOX_ADMIN', 'FINANCIER', 'PROGRAMME_MANAGER', 'NGO_MANAGER', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'FARMER', 'SUPPLIER', 'AGGREGATOR', 'ANALYST']
  },
  {
    id: 'nav_approvals',
    label: 'Documents, Compliance & Approvals',
    groupTitle: 'Financial & Compliance',
    description: 'Secure document vault, regulatory compliance checklists, and multi-step approval workflows.',
    url: '/approvals',
    icon: 'shield-check',
    keywords: ['documents', 'compliance', 'approvals', 'workflows', 'kyc', 'verification', 'vault']
  },
  {
    id: 'nav_analytics',
    label: 'Platform Analytics & Reports',
    groupTitle: 'Intelligence & Analytics',
    description: 'Centralized operational reports, CSV/JSON exports, and scheduled report digests.',
    url: '/analytics',
    icon: 'chart-bar',
    keywords: ['reports', 'analytics', 'exports', 'csv', 'scheduled', 'metrics', 'insights'],
    allowedRoles: ['MADOX_ADMIN', 'FINANCIER', 'PROGRAMME_MANAGER', 'NGO_MANAGER', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'COMPLIANCE_OFFICER', 'ANALYST', 'CUSTOMER_CARE']
  },
  {
    id: 'nav_support',
    label: 'Support & Tickets',
    groupTitle: 'Customer Care & Support',
    description: 'Raise and track support tickets, dispute resolution, and SLA escalations.',
    url: '/support',
    icon: 'file-text',
    keywords: ['support', 'tickets', 'help', 'customer care', 'disputes', 'issues']
  },
  {
    id: 'nav_admin_dashboard',
    label: 'Admin Workspace',
    groupTitle: 'Platform Administration',
    description: 'Executive platform administration and system health overview.',
    url: '/admin',
    icon: 'settings',
    keywords: ['admin', 'system', 'platform', 'workspace'],
    allowedRoles: ['MADOX_ADMIN']
  },
  {
    id: 'nav_admin_users',
    label: 'User Directory & Access Control',
    groupTitle: 'Platform Administration',
    description: 'Platform user directory, role assignments, and RBAC permission governance.',
    url: '/admin/users',
    icon: 'users',
    keywords: ['users', 'admin', 'roles', 'permissions', 'rbac', 'accounts'],
    allowedRoles: ['MADOX_ADMIN']
  },
  {
    id: 'nav_organizations',
    label: 'Organizations & Projects',
    groupTitle: 'Organization & Programme',
    description: 'Manage cooperatives, corporate buyers, sponsors, and agricultural projects.',
    url: '/organizations',
    icon: 'building',
    keywords: ['organizations', 'projects', 'cooperatives', 'partners', 'members'],
    allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER']
  },
  {
    id: 'nav_communications_admin',
    label: 'Communications & Broadcasts',
    groupTitle: 'Platform Administration',
    description: 'Manage notification templates, broadcast announcements, and delivery logs.',
    url: '/admin/communications',
    icon: 'mail',
    keywords: ['communications', 'broadcasts', 'announcements', 'templates', 'delivery logs'],
    allowedRoles: ['MADOX_ADMIN']
  },
  {
    id: 'nav_admin_settings',
    label: 'System Configuration & Business Rules',
    groupTitle: 'Platform Administration',
    description: 'Manage hierarchical platform settings, fee rules, approval thresholds, and feature flags.',
    url: '/admin/settings',
    icon: 'settings',
    keywords: ['settings', 'configuration', 'business rules', 'fee rules', 'feature flags', 'thresholds', 'rollback'],
    allowedRoles: ['MADOX_ADMIN']
  },
  {
    id: 'nav_admin_integrations',
    label: 'System Integrations & API Management',
    groupTitle: 'Platform Administration',
    description: 'Manage external service adapters, Sudo Africa payment gateway, webhooks, credentials, and API telemetry.',
    url: '/admin/integrations',
    icon: 'settings',
    keywords: ['integrations', 'api', 'webhooks', 'sudo africa', 'adapters', 'credentials', 'secrets', 'ssrf', 'health'],
    allowedRoles: ['MADOX_ADMIN']
  },
  {
    id: 'nav_admin_jobs',
    label: 'Background Jobs, Scheduled Tasks & Workflow Automation',
    groupTitle: 'Platform Administration',
    description: 'Monitor background job queues, retry/dead-letter recovery, cron schedules, and workflow automation rules.',
    url: '/admin/jobs',
    icon: 'settings',
    keywords: ['jobs', 'background', 'queues', 'workers', 'schedules', 'cron', 'workflows', 'automation', 'dead letter', 'retries'],
    allowedRoles: ['MADOX_ADMIN']
  },
  {
    id: 'nav_admin_backups',
    label: 'Data Backup, Disaster Recovery & Business Continuity',
    groupTitle: 'Platform Administration',
    description: 'Manage AES-256-GCM encrypted backups, 7-point integrity verification, isolated sandbox restore drills, and DR runbooks.',
    url: '/admin/backups',
    icon: 'shield-check',
    keywords: ['backups', 'disaster recovery', 'restore', 'continuity', 'rpo', 'rto', 'snapshots', 'encryption', 'runbooks'],
    allowedRoles: ['MADOX_ADMIN']
  }
];

export class GlobalSearchService {
  private repo: MatipRepository;
  private rateLimitBuckets = new Map<string, { count: number; windowStartMs: number }>();
  private readonly MAX_QUERY_LENGTH = 200;
  private readonly RATE_LIMIT_MAX_PER_MINUTE = 120;

  constructor(repo: MatipRepository) {
    this.repo = repo;
  }

  /**
   * Normalizes and sanitizes search input safely.
   * Strips control characters and HTML tags, caps length, and collapses whitespace.
   */
  public normalizeQuery(raw?: string): string {
    if (!raw || typeof raw !== 'string') return '';
    return raw
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/<[^>]*>/g, ' ')
      .trim()
      .slice(0, this.MAX_QUERY_LENGTH)
      .replace(/\s+/g, ' ');
  }

  /**
   * Checks whether a query string looks like a sensitive credential or secret
   * that should never be stored in recent search history.
   */
  private isSensitiveQuery(q: string): boolean {
    if (!q) return true;
    const lower = q.toLowerCase();
    const sensitivePatterns = [
      'password',
      'passwd',
      'secret',
      'bearer ',
      'apikey',
      'api_key',
      'private_key',
      'reset_token',
      'session_token'
    ];
    if (sensitivePatterns.some(p => lower.includes(p))) return true;
    // 6-digit OTP pattern or long hex hash
    if (/^\d{6}$/.test(q) || /^[a-f0-9]{32,64}$/i.test(q)) return true;
    return false;
  }

  /**
   * Enforces per-user search rate limiting to prevent enumeration abuse.
   */
  private checkRateLimit(userId: string): void {
    const now = Date.now();
    const bucket = this.rateLimitBuckets.get(userId);
    if (!bucket || now - bucket.windowStartMs > 60_000) {
      this.rateLimitBuckets.set(userId, { count: 1, windowStartMs: now });
      return;
    }
    bucket.count += 1;
    if (bucket.count > this.RATE_LIMIT_MAX_PER_MINUTE) {
      throw new Error('SEARCH_RATE_LIMIT_EXCEEDED: Too many search requests. Please wait a moment.');
    }
  }

  /**
   * Normalizes either an AuthorizationContext or an AuthService session context
   * into a canonical AuthorizationContext.
   */
  public normalizeAuthContext(raw: any): AuthorizationContext {
    if (!raw || typeof raw !== 'object') {
      throw new Error('UNAUTHORIZED: Authentication is required to perform global search.');
    }
    const partyId =
      raw.partyId ||
      raw.party?.partyId ||
      raw.user?.partyId ||
      raw.session?.partyId;
    const userId =
      raw.userId ||
      raw.user?.userId ||
      raw.session?.userId ||
      partyId;
    if (!userId || !partyId) {
      throw new Error('UNAUTHORIZED: Authentication is required to perform global search.');
    }
    const roles = Array.isArray(raw.roles) ? raw.roles : [];
    const organizationId =
      raw.organizationId ||
      raw.organization?.organizationId ||
      raw.session?.activeOrganizationId ||
      raw.user?.organizationId;
    const projectId =
      raw.projectId ||
      raw.project?.projectId ||
      raw.session?.projectId;

    return {
      userId,
      partyId,
      roles,
      organizationId,
      projectId,
      assignedScopes: raw.assignedScopes
    };
  }

  /**
   * Resolves effective authorization scope for the current user.
   */
  private resolveUserAccessProfile(rawContext: AuthorizationContext | any) {
    const authContext = this.normalizeAuthContext(rawContext);
    const roles = new Set<string>(authContext.roles || []);
    const isGlobalAdmin = roles.has('MADOX_ADMIN');
    const isFinancier = roles.has('FINANCIER') || roles.has('FINANCE_OFFICER') || roles.has('AUDITOR');
    const isCustomerCare = roles.has('CUSTOMER_CARE');
    const isProgrammeManager = roles.has('PROGRAMME_MANAGER');
    const isCooperativeOrAggregator = roles.has('COOPERATIVE') || roles.has('AGGREGATOR') || roles.has('PROCUREMENT_OFFICER');
    const isWarehouseman = roles.has('WAREHOUSEMAN');
    const isFieldOfficer = roles.has('FIELD_OFFICER');

    const allowedOrgIds = new Set<string>();
    if (authContext.organizationId) {
      allowedOrgIds.add(authContext.organizationId);
    }

    // Check organization memberships for user's partyId or personId
    const person = this.repo.getPersonByPartyId(authContext.partyId);
    for (const org of this.repo.getAllOrganizations()) {
      if (org.partyId === authContext.partyId) {
        allowedOrgIds.add(org.organizationId);
      }
    }
    for (const member of this.repo.getAllOrgMembers()) {
      if (
        (person && member.personId === person.personId) ||
        (member as any).partyId === authContext.partyId
      ) {
        allowedOrgIds.add(member.organizationId);
      }
    }

    // Check participant record for user's partyId
    const ownParticipants = this.repo
      .getAllParticipants()
      .filter(p => p.partyId === authContext.partyId);
    const ownParticipantIds = new Set<string>(ownParticipants.map(p => p.participantId));
    for (const p of ownParticipants) {
      if (p.primaryOrganizationId) {
        allowedOrgIds.add(p.primaryOrganizationId);
      }
      if ((p as any).organizationId) {
        allowedOrgIds.add((p as any).organizationId);
      }
      if ((p as any).primaryCooperativeId) {
        allowedOrgIds.add((p as any).primaryCooperativeId);
      }
    }

    const allowedProjectIds = new Set<string>();
    if (authContext.projectId) {
      allowedProjectIds.add(authContext.projectId);
    }
    for (const proj of this.repo.getAllProjects()) {
      const projOrgId = proj.organizationId || (proj as any).sponsorOrganizationId;
      if (projOrgId && allowedOrgIds.has(projOrgId)) {
        allowedProjectIds.add(proj.projectId);
      }
    }
    if (person) {
      for (const pm of this.repo.getUserProjectMemberships(person.personId)) {
        allowedProjectIds.add(pm.projectId);
      }
    }
    for (const pp of this.repo.getAllProjectParticipants()) {
      if (
        pp.partyId === authContext.partyId ||
        ownParticipantIds.has((pp as any).participantId)
      ) {
        allowedProjectIds.add(pp.projectId);
      }
    }

    // Own farms & assigned farms (for Field Officers)
    const ownFarmIds = new Set<string>();
    for (const farm of this.repo.getAllFarms()) {
      if (
        ownParticipantIds.has(farm.participantId) ||
        farm.participantId === authContext.partyId ||
        (farm as any).ownerPartyId === authContext.partyId
      ) {
        ownFarmIds.add(farm.farmId);
      }
    }

    const assignedFarmIds = new Set<string>();
    const assignedParticipantIds = new Set<string>();
    if (isFieldOfficer) {
      for (const fa of this.repo.getAllFieldAssignments()) {
        if ((fa as any).officerPartyId === authContext.partyId || fa.officerId === authContext.userId) {
          if (fa.scopeType === 'FARM' && fa.scopeId) assignedFarmIds.add(fa.scopeId);
          if (fa.scopeType === 'PARTICIPANT' && fa.scopeId) assignedParticipantIds.add(fa.scopeId);
          if ((fa as any).farmId) assignedFarmIds.add((fa as any).farmId);
          if ((fa as any).participantId) assignedParticipantIds.add((fa as any).participantId);
        }
      }
      for (const fv of this.repo.getAllFieldVisits()) {
        if ((fv as any).officerPartyId === authContext.partyId || fv.officerId === authContext.userId) {
          if (fv.farmId) assignedFarmIds.add(fv.farmId);
          if (fv.participantId) assignedParticipantIds.add(fv.participantId);
        }
      }
    }

    return {
      userId: authContext.userId,
      partyId: authContext.partyId,
      roles,
      isGlobalAdmin,
      isFinancier,
      isCustomerCare,
      isProgrammeManager,
      isCooperativeOrAggregator,
      isWarehouseman,
      isFieldOfficer,
      allowedOrgIds,
      allowedProjectIds,
      ownParticipantIds,
      ownFarmIds,
      assignedFarmIds,
      assignedParticipantIds
    };
  }

  /**
   * Builds the complete list of SearchResultItems authorized for the current user.
   * Never includes unauthorized records or sensitive fields.
   */
  private collectAuthorizedSearchIndex(rawContext: AuthorizationContext | any): SearchResultItem[] {
    let authContext: AuthorizationContext;
    try {
      authContext = this.normalizeAuthContext(rawContext);
    } catch {
      return [];
    }

    const access = this.resolveUserAccessProfile(authContext);
    const items: SearchResultItem[] = [];

    // Helper maps for organization & project names
    const orgMap = new Map<string, string>();
    for (const org of this.repo.getAllOrganizations()) {
      orgMap.set(org.organizationId, org.legalName || (org as any).name || org.organizationId);
      orgMap.set(org.partyId, org.legalName || (org as any).name || org.organizationId);
    }
    const projMap = new Map<string, string>();
    for (const proj of this.repo.getAllProjects()) {
      projMap.set(proj.projectId, proj.projectName || proj.projectCode || proj.projectId);
    }
    const partyMap = new Map<string, string>();
    for (const p of this.repo.getAllParties()) {
      partyMap.set(p.partyId, p.legalName || p.displayName || p.partyId);
    }

    // Helper to check organization boundary when an entity has an organizationId
    const matchesOrgScope = (entityOrgId?: string, entityProjectId?: string): boolean => {
      if (entityProjectId && access.allowedProjectIds.has(entityProjectId)) return true;
      if (!entityOrgId) return access.allowedOrgIds.size === 0;
      return access.allowedOrgIds.has(entityOrgId);
    };

    // 1. FARMERS & PARTICIPANTS
    for (const part of this.repo.getAllParticipants()) {
      const party = this.repo.getParty(part.partyId);
      const person = this.repo.getPersonByPartyId(part.partyId);
      const orgId = part.primaryOrganizationId || (part as any).organizationId || (part as any).primaryCooperativeId;
      const projId = (part as any).projectId;
      const isOwn = part.partyId === access.partyId || access.ownParticipantIds.has(part.participantId);
      const isInOrg = matchesOrgScope(orgId, projId);
      const isAssigned = access.assignedParticipantIds.has(part.participantId);

      const canView =
        access.isGlobalAdmin ||
        access.isCustomerCare ||
        access.isFinancier ||
        isOwn ||
        isAssigned ||
        ((access.isProgrammeManager || access.roles.has('COOPERATIVE')) && isInOrg) ||
        (access.isFieldOfficer && (isAssigned || isInOrg));

      if (!canView) continue;

      const fullName = person
        ? `${person.firstName} ${person.lastName}`.trim()
        : party?.displayName || party?.legalName || (part as any).fullName || part.participantId;
      const stateLga = [party?.stateProvince || (part as any).state, party?.lgaDistrict || (part as any).lga]
        .filter(Boolean)
        .join(', ');
      const kycVal = part.verificationStatus || (part as any).kycStatus || 'UNVERIFIED';
      const statusVal = part.status || (part as any).onboardingStatus || kycVal || 'ACTIVE';

      items.push({
        id: `PARTICIPANT:${part.participantId}`,
        recordId: part.participantId,
        entityType: part.participantType === 'FARMER' ? 'FARMER' : 'PARTICIPANT',
        category: 'FARMERS_PARTICIPANTS',
        categoryLabel: SEARCH_CATEGORY_META.FARMERS_PARTICIPANTS.label,
        title: fullName,
        referenceCode: (part as any).participantCode || part.participantId,
        summary: `${part.participantType || 'FARMER'} • Verification: ${kycVal} • Tier: ${part.kycTier || 'TIER_1'}${stateLga ? ` • ${stateLga}` : ''}`,
        status: statusVal,
        organizationId: orgId,
        organizationName: orgId ? orgMap.get(orgId) : undefined,
        projectId: projId,
        projectName: projId ? projMap.get(projId) : undefined,
        location: stateLga || undefined,
        timestamp: part.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/dashboard#farms`,
        relevanceScore: 0,
        matchedFields: [],
        metadata: {
          participantType: part.participantType || 'FARMER',
          verificationStatus: kycVal,
          creditRating: part.creditRating || 'UNRATED'
        }
      });
    }

    // 2. VENDORS, SUPPLIERS & BUYERS (from Parties & Organizations)
    for (const party of this.repo.getAllParties()) {
      const pType = (party.partyType || '').toUpperCase();
      const roles = ((party as any).roles || []) as string[];
      const display = party.displayName || party.legalName || party.partyId;
      const isSelf = party.partyId === access.partyId;
      const partyOrgId = (party as any).organizationId;

      const isVendorOrSupplier =
        party.partyId.includes('vendor') ||
        party.partyId.includes('supplier') ||
        party.partyId.includes('agg') ||
        roles.includes('VENDOR') ||
        roles.includes('SUPPLIER') ||
        roles.includes('AGGREGATOR');

      const isBuyer =
        party.partyId.includes('buyer') ||
        roles.includes('BUYER') ||
        roles.includes('OFFTAKER');

      if (isVendorOrSupplier) {
        const canView =
          access.isGlobalAdmin ||
          access.isFinancier ||
          access.isCustomerCare ||
          isSelf ||
          (access.isProgrammeManager && matchesOrgScope(partyOrgId));
        if (canView) {
          items.push({
            id: `VENDOR:${party.partyId}`,
            recordId: party.partyId,
            entityType: 'VENDOR',
            category: 'VENDORS_SUPPLIERS',
            categoryLabel: SEARCH_CATEGORY_META.VENDORS_SUPPLIERS.label,
            title: display,
            referenceCode: party.partyId.toUpperCase(),
            summary: `Registered Agricultural Supplier / Aggregator${party.stateProvince ? ` • ${party.stateProvince}` : ''}`,
            status: party.status || 'ACTIVE',
            organizationId: partyOrgId,
            location: party.stateProvince,
            timestamp: party.createdAt || '2026-10-01T00:00:00Z',
            destinationUrl: `/dashboard#weighbridge`,
            relevanceScore: 0,
            matchedFields: []
          });
        }
      }

      if (isBuyer) {
        const canView =
          access.isGlobalAdmin ||
          access.isFinancier ||
          access.isCustomerCare ||
          isSelf ||
          (access.isProgrammeManager && matchesOrgScope(partyOrgId));
        if (canView) {
          items.push({
            id: `BUYER:${party.partyId}`,
            recordId: party.partyId,
            entityType: 'BUYER',
            category: 'BUYERS_CUSTOMERS',
            categoryLabel: SEARCH_CATEGORY_META.BUYERS_CUSTOMERS.label,
            title: display,
            referenceCode: party.partyId.toUpperCase(),
            summary: `Commercial Off-Taker / Institutional Buyer (${pType || 'CORPORATE'})${party.stateProvince ? ` • ${party.stateProvince}` : ''}`,
            status: party.status || 'ACTIVE',
            organizationId: partyOrgId,
            location: party.stateProvince,
            timestamp: party.createdAt || '2026-10-01T00:00:00Z',
            destinationUrl: `/orders`,
            relevanceScore: 0,
            matchedFields: []
          });
        }
      }
    }

    // 3. ORGANIZATIONS & PROJECTS
    for (const org of this.repo.getAllOrganizations()) {
      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        access.allowedOrgIds.has(org.organizationId) ||
        org.partyId === access.partyId;

      if (!canView) continue;

      const orgName = org.legalName || (org as any).name || org.organizationId;
      items.push({
        id: `ORGANIZATION:${org.organizationId}`,
        recordId: org.organizationId,
        entityType: 'ORGANIZATION',
        category: 'ORGANIZATIONS_PROJECTS',
        categoryLabel: SEARCH_CATEGORY_META.ORGANIZATIONS_PROJECTS.label,
        title: orgName,
        referenceCode: org.registrationNumber || org.organizationId,
        summary: `${org.organizationType || 'COOPERATIVE'} Organization${org.taxId ? ` • TIN: ${org.taxId}` : ''}`,
        status: (org as any).verificationStatus || (org as any).status || 'VERIFIED',
        organizationId: org.organizationId,
        organizationName: orgName,
        timestamp: (org as any).createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: access.isGlobalAdmin ? `/admin/organizations` : `/dashboard`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const proj of this.repo.getAllProjects()) {
      const projOrgId = proj.organizationId || (proj as any).sponsorOrganizationId;
      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        access.allowedProjectIds.has(proj.projectId) ||
        Boolean(projOrgId && access.allowedOrgIds.has(projOrgId));

      if (!canView) continue;

      const budget = proj.targetBudget ?? (proj as any).totalBudget ?? 0;
      const currency = proj.currency || (proj as any).budgetCurrency || 'NGN';
      const projStatus = proj.status || (proj as any).projectStatus || 'ACTIVE';

      items.push({
        id: `PROJECT:${proj.projectId}`,
        recordId: proj.projectId,
        entityType: 'PROJECT',
        category: 'ORGANIZATIONS_PROJECTS',
        categoryLabel: SEARCH_CATEGORY_META.ORGANIZATIONS_PROJECTS.label,
        title: proj.projectName || proj.projectCode,
        referenceCode: proj.projectCode || proj.projectId,
        summary: `Agricultural Programme${proj.description ? ` — ${proj.description}` : ''} • Budget: ${currency} ${budget.toLocaleString()}`,
        status: projStatus,
        organizationId: projOrgId,
        organizationName: projOrgId ? orgMap.get(projOrgId) : undefined,
        projectId: proj.projectId,
        projectName: proj.projectName,
        timestamp: proj.startDate || proj.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: access.isGlobalAdmin ? `/admin/organizations` : `/dashboard`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 4. FARMS & LAND RECORDS
    for (const farm of this.repo.getAllFarms()) {
      const part = this.repo.getParticipant(farm.participantId);
      const orgId =
        farm.organizationId ||
        part?.primaryOrganizationId ||
        (part as any)?.organizationId ||
        (part as any)?.primaryCooperativeId;
      const projId = farm.projectId || (part as any)?.projectId;
      const isOwn =
        access.ownFarmIds.has(farm.farmId) ||
        access.ownParticipantIds.has(farm.participantId) ||
        farm.participantId === access.partyId ||
        (farm as any).ownerPartyId === access.partyId;
      const isAssigned = access.assignedFarmIds.has(farm.farmId);
      const isInOrg = matchesOrgScope(orgId, projId);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isOwn ||
        isAssigned ||
        ((access.isProgrammeManager || access.roles.has('COOPERATIVE')) && isInOrg) ||
        (access.isFieldOfficer && (isAssigned || isInOrg));

      if (!canView) continue;

      const areaHa = farm.calculatedAreaHa ?? (farm as any).totalAreaHectares ?? 0;
      const soilType = farm.soilProfile?.texture || (farm as any).soilType || 'LOAM';
      const loc = [farm.village || (farm as any).villageCommunity, farm.lgaDistrict, farm.stateProvince]
        .filter(Boolean)
        .join(', ');
      items.push({
        id: `FARM:${farm.farmId}`,
        recordId: farm.farmId,
        entityType: 'FARM',
        category: 'FARMS_LAND',
        categoryLabel: SEARCH_CATEGORY_META.FARMS_LAND.label,
        title: farm.farmName || `Farm Plot ${(farm as any).farmCode || farm.farmId}`,
        referenceCode: (farm as any).farmCode || farm.farmId,
        summary: `${areaHa} Ha • Soil: ${soilType} • Verification: ${farm.verificationStatus || 'VERIFIED'}${loc ? ` • ${loc}` : ''}`,
        status: farm.status || farm.verificationStatus || 'ACTIVE',
        organizationId: orgId,
        organizationName: orgId ? orgMap.get(orgId) : undefined,
        projectId: projId,
        projectName: projId ? projMap.get(projId) : undefined,
        location: loc || undefined,
        timestamp: farm.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/dashboard#farms`,
        relevanceScore: 0,
        matchedFields: [],
        metadata: {
          hectares: areaHa,
          soilType
        }
      });
    }

    // 5. PRODUCTION & FIELD OPERATIONS (Crop Cycles & Field Visits)
    for (const cycle of this.repo.getAllCropCycles()) {
      const field = this.repo.getField(cycle.fieldId);
      const farmId = field?.farmId || (cycle as any).farmId;
      const farm = farmId ? this.repo.getFarm(farmId) : undefined;
      const orgId = cycle.organizationId || farm?.organizationId;
      const projId = cycle.projectId || farm?.projectId;
      const isOwn = Boolean(farmId && access.ownFarmIds.has(farmId));
      const isAssigned = Boolean(farmId && access.assignedFarmIds.has(farmId));
      const isInOrg = matchesOrgScope(orgId, projId);

      const canView =
        access.isGlobalAdmin ||
        isOwn ||
        isAssigned ||
        ((access.isProgrammeManager || access.roles.has('COOPERATIVE')) && isInOrg) ||
        (access.isFieldOfficer && (isAssigned || isInOrg));

      if (!canView) continue;

      const cropCode = cycle.cropCode || (cycle as any).commodityCode || 'CROP';
      const season = cycle.seasonCode || (cycle as any).seasonName || '2026 Season';
      const planted = cycle.sowingDate || (cycle as any).plantingDate || cycle.createdAt || '2026-10-01T00:00:00Z';

      items.push({
        id: `CROP_CYCLE:${cycle.cropCycleId}`,
        recordId: cycle.cropCycleId,
        entityType: 'CROP_CYCLE',
        category: 'PRODUCTION_FIELD_OPS',
        categoryLabel: SEARCH_CATEGORY_META.PRODUCTION_FIELD_OPS.label,
        title: `${cropCode} Crop Cycle (${season})`,
        referenceCode: cycle.cropCycleId,
        summary: `Commodity: ${cropCode} • Area: ${cycle.cultivatedAreaHa || 0} Ha • Expected Yield: ${cycle.expectedYieldMtPerHa || 0} MT/Ha • Planted: ${planted}`,
        status: cycle.status || (cycle as any).cycleStatus || 'ACTIVE',
        organizationId: orgId,
        projectId: projId,
        timestamp: planted,
        destinationUrl: `/dashboard#production`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const visit of this.repo.getAllFieldVisits()) {
      const farm = visit.farmId ? this.repo.getFarm(visit.farmId) : undefined;
      const orgId = (visit as any).organizationId || farm?.organizationId;
      const projId = visit.projectId || farm?.projectId;
      const isOwn = Boolean(visit.farmId && access.ownFarmIds.has(visit.farmId));
      const isAssigned =
        Boolean(visit.farmId && access.assignedFarmIds.has(visit.farmId)) ||
        visit.officerId === access.userId ||
        (visit as any).officerPartyId === access.partyId;
      const isInOrg = matchesOrgScope(orgId, projId);

      const canView =
        access.isGlobalAdmin ||
        isOwn ||
        isAssigned ||
        (access.isProgrammeManager && isInOrg) ||
        (access.isFieldOfficer && (isAssigned || isInOrg));

      if (!canView) continue;

      items.push({
        id: `FIELD_VISIT:${visit.visitId}`,
        recordId: visit.visitId,
        entityType: 'FIELD_VISIT',
        category: 'PRODUCTION_FIELD_OPS',
        categoryLabel: SEARCH_CATEGORY_META.PRODUCTION_FIELD_OPS.label,
        title: `Field Monitoring Visit — ${visit.farmId ? `Farm ${visit.farmId}` : visit.visitPurpose}`,
        referenceCode: visit.visitId,
        summary: `${visit.visitPurpose || 'AGRONOMIC_INSPECTION'} • Findings: ${visit.summaryFindings || (visit as any).summaryNotes || 'Routine monitoring'}`,
        status: visit.status || 'COMPLETED',
        organizationId: orgId,
        projectId: projId,
        timestamp: visit.completedAt || visit.scheduledDate || visit.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/dashboard#production`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 6. HARVESTS, COMMODITIES & COMMODITY LOTS
    for (const comm of this.repo.getAllCommodities()) {
      items.push({
        id: `COMMODITY:${comm.commodityCode}`,
        recordId: comm.commodityCode,
        entityType: 'COMMODITY',
        category: 'HARVESTS_COMMODITY_LOTS',
        categoryLabel: SEARCH_CATEGORY_META.HARVESTS_COMMODITY_LOTS.label,
        title: `${comm.commonName} (${comm.commodityCode})`,
        referenceCode: comm.commodityCode,
        summary: `Standard Moisture: ${comm.standardMoisturePct}% (Max ${comm.maxAcceptableMoisturePct}%) • Max Foreign Matter: ${comm.maxAcceptableForeignMatterPct}% • Unit: ${comm.pricingUnit}`,
        status: 'ACTIVE',
        timestamp: '2026-01-01T00:00:00Z',
        destinationUrl: `/inventory`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const harvest of this.repo.getAllHarvestEvents()) {
      const cycle = this.repo.getCropCycle(harvest.cropCycleId);
      const field = cycle ? this.repo.getField(cycle.fieldId) : undefined;
      const farmId = field?.farmId || (harvest as any).farmId;
      const orgId = cycle?.organizationId || (harvest as any).organizationId;
      const projId = cycle?.projectId;
      const isOwn =
        (harvest as any).farmerPartyId === access.partyId ||
        harvest.recordedByUserId === access.userId ||
        Boolean(farmId && access.ownFarmIds.has(farmId));
      const isAssigned = Boolean(farmId && access.assignedFarmIds.has(farmId));
      const isInOrg = matchesOrgScope(orgId, projId);

      const canView =
        access.isGlobalAdmin ||
        isOwn ||
        isAssigned ||
        ((access.isProgrammeManager || access.roles.has('COOPERATIVE')) && isInOrg) ||
        (access.isFieldOfficer && (isAssigned || isInOrg));

      if (!canView) continue;

      const weightKg = harvest.recordedNetWeightKg ?? (harvest as any).grossHarvestedWeightKg ?? 0;
      const moisturePct = harvest.fieldMoisturePct ?? (harvest as any).initialMoistureContentPct ?? 0;

      items.push({
        id: `HARVEST_EVENT:${harvest.harvestEventId}`,
        recordId: harvest.harvestEventId,
        entityType: 'HARVEST_EVENT',
        category: 'HARVESTS_COMMODITY_LOTS',
        categoryLabel: SEARCH_CATEGORY_META.HARVESTS_COMMODITY_LOTS.label,
        title: `Harvest Event ${harvest.harvestEventId} (${weightKg.toLocaleString()} kg)`,
        referenceCode: harvest.harvestEventId,
        summary: `Crop Cycle: ${harvest.cropCycleId} • Net Weight: ${weightKg.toLocaleString()} kg • Moisture: ${moisturePct}%`,
        status: harvest.verificationStatus || 'RECORDED',
        organizationId: orgId,
        projectId: projId,
        timestamp: harvest.harvestDate || harvest.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/dashboard#production`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const lot of this.repo.getAllCommodityLots()) {
      const orgId = lot.organizationId;
      const projId = lot.projectId;
      const isOwner =
        Boolean(lot.participantId && access.ownParticipantIds.has(lot.participantId)) ||
        (lot as any).currentOwnerPartyId === access.partyId ||
        (lot as any).producerPartyId === access.partyId ||
        Boolean(lot.originFarmId && access.ownFarmIds.has(lot.originFarmId));
      const isInOrg = matchesOrgScope(orgId, projId);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isOwner ||
        ((access.isProgrammeManager || access.isWarehouseman || access.roles.has('COOPERATIVE')) && isInOrg);

      if (!canView) continue;

      const lotCode = lot.lotCode || (lot as any).lotNumber || lot.lotId;
      const weightKg = lot.currentAvailableWeightKg ?? lot.initialWeightKg ?? (lot as any).netWeightKg ?? 0;

      items.push({
        id: `COMMODITY_LOT:${lot.lotId}`,
        recordId: lot.lotId,
        entityType: 'COMMODITY_LOT',
        category: 'HARVESTS_COMMODITY_LOTS',
        categoryLabel: SEARCH_CATEGORY_META.HARVESTS_COMMODITY_LOTS.label,
        title: `${lot.commodityCode} Lot — ${lotCode}`,
        referenceCode: lotCode,
        summary: `Grade: ${lot.qualityGrade || 'UNGRADED'} • Available Weight: ${weightKg.toLocaleString()} kg • Initial: ${(lot.initialWeightKg || weightKg).toLocaleString()} kg`,
        status: lot.lotStatus || 'STORED',
        organizationId: orgId,
        projectId: projId,
        timestamp: lot.createdAt || lot.harvestDate || '2026-10-01T00:00:00Z',
        destinationUrl: `/inventory/lots/${encodeURIComponent(lot.lotId)}/traceability`,
        relevanceScore: 0,
        matchedFields: [],
        metadata: {
          commodity: lot.commodityCode,
          grade: lot.qualityGrade || 'UNGRADED',
          netWeightKg: weightKg
        }
      });
    }

    // 7. MARKETPLACE LISTINGS
    for (const listing of this.repo.getAllMarketplaceListings()) {
      const isSeller = listing.sellerPartyId === access.partyId;
      const isActive = listing.status === 'ACTIVE';
      const canView = access.isGlobalAdmin || access.isFinancier || access.isCustomerCare || isSeller || isActive;
      if (!canView) continue;

      const sellerName = partyMap.get(listing.sellerPartyId) || listing.sellerPartyId;
      const qtyLabel =
        listing.availableQuantityMt !== undefined
          ? `${listing.availableQuantityMt.toLocaleString()} MT`
          : `${((listing as any).availableQuantityKg || 0).toLocaleString()} kg`;
      const unitPrice = listing.unitPrice ?? (listing as any).askingPricePerMetricTon ?? 0;

      items.push({
        id: `MARKETPLACE_LISTING:${listing.listingId}`,
        recordId: listing.listingId,
        entityType: 'MARKETPLACE_LISTING',
        category: 'MARKETPLACE_LISTINGS',
        categoryLabel: SEARCH_CATEGORY_META.MARKETPLACE_LISTINGS.label,
        title: `${listing.commodityCode} Marketplace Offer (${qtyLabel})`,
        referenceCode: listing.listingId,
        summary: `Seller: ${sellerName} • Price: ${listing.currency || 'NGN'} ${unitPrice.toLocaleString()}/MT${listing.lotId ? ` • Lot: ${listing.lotId}` : ''}`,
        status: listing.status,
        location: listing.stateProvince,
        timestamp: listing.createdAt || (listing as any).listedAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/orders`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 8. PROCUREMENT RECORDS (Weighbridge Tickets)
    for (const ticket of this.repo.listProcurementTickets()) {
      const orgId = (ticket as any).organizationId;
      const isOwn =
        ticket.farmerPartyId === access.partyId ||
        ticket.aggregatorPartyId === access.partyId ||
        ticket.capturedByPartyId === access.partyId;
      const isInOrg = matchesOrgScope(orgId);
      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isOwn ||
        ((access.isProgrammeManager || access.isWarehouseman || access.roles.has('PROCUREMENT_OFFICER')) && isInOrg);

      if (!canView) continue;

      const netWeightKg = ticket.calcNetWeightKg ?? (ticket as any).netPayableWeightKg ?? ticket.rawScaleGrossKg ?? 0;
      const payableVal = ticket.calcTotalPayableValue ?? (ticket as any).totalPayableAmount ?? 0;

      items.push({
        id: `PROCUREMENT_TICKET:${ticket.ticketId}`,
        recordId: ticket.ticketId,
        entityType: 'PROCUREMENT_TICKET',
        category: 'PROCUREMENT_RECORDS',
        categoryLabel: SEARCH_CATEGORY_META.PROCUREMENT_RECORDS.label,
        title: `Weighbridge Ticket ${ticket.ticketSerial} (${ticket.commodityCode})`,
        referenceCode: ticket.ticketSerial || ticket.ticketId,
        summary: `Net Weight: ${netWeightKg.toLocaleString()} kg • Payable Value: ${ticket.currency || 'NGN'} ${payableVal.toLocaleString()} • Moisture: ${ticket.rawMoisturePct || 0}%`,
        status: ticket.ticketStatus || 'COMPLETED',
        organizationId: orgId,
        timestamp: ticket.capturedAt || ticket.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/dashboard#weighbridge`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 9. WAREHOUSES & PHYSICAL INVENTORY
    for (const wh of this.repo.getAllWarehouses()) {
      const orgId = wh.organizationId;
      const projId = wh.projectId;
      const isOperator = wh.operatorPartyId === access.partyId || wh.ownerPartyId === access.partyId;
      const isInOrg = matchesOrgScope(orgId, projId);
      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isOperator ||
        ((access.isProgrammeManager || access.isWarehouseman || access.isCooperativeOrAggregator) && isInOrg);

      if (!canView) continue;

      const loc = [wh.lgaDistrict, wh.stateProvince].filter(Boolean).join(', ');
      const capMt = wh.totalCapacityMt ?? (wh as any).totalCapacityMetricTons ?? 0;

      items.push({
        id: `WAREHOUSE:${wh.warehouseId}`,
        recordId: wh.warehouseId,
        entityType: 'WAREHOUSE',
        category: 'WAREHOUSES_INVENTORY',
        categoryLabel: SEARCH_CATEGORY_META.WAREHOUSES_INVENTORY.label,
        title: wh.warehouseName,
        referenceCode: wh.warehouseCode || wh.warehouseId,
        summary: `Type: ${wh.storageType || 'SILO_COMPLEX'} • Capacity: ${capMt.toLocaleString()} MT${loc ? ` • Location: ${loc}` : ''}`,
        status: wh.operatingStatus || (wh.isActive ? 'ACTIVE' : 'INACTIVE'),
        organizationId: orgId,
        projectId: projId,
        location: loc || undefined,
        timestamp: wh.createdAt || '2026-01-01T00:00:00Z',
        destinationUrl: `/inventory`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const receipt of this.repo.getAllWarehouseReceipts()) {
      const orgId = (receipt as any).organizationId;
      const isDepositor = receipt.depositorPartyId === access.partyId;
      const isInOrg = matchesOrgScope(orgId);
      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        isDepositor ||
        ((access.isProgrammeManager || access.isWarehouseman) && isInOrg);

      if (!canView) continue;

      items.push({
        id: `WAREHOUSE_RECEIPT:${receipt.receiptId}`,
        recordId: receipt.receiptId,
        entityType: 'WAREHOUSE_RECEIPT',
        category: 'WAREHOUSES_INVENTORY',
        categoryLabel: SEARCH_CATEGORY_META.WAREHOUSES_INVENTORY.label,
        title: `Warehouse Receipt ${receipt.receiptNumber}`,
        referenceCode: receipt.receiptNumber || receipt.receiptId,
        summary: `Warehouse: ${receipt.warehouseId} • Lot: ${receipt.lotId} • Stored Weight: ${(receipt.storedWeightKg || 0).toLocaleString()} kg`,
        status: receipt.status || (receipt as any).receiptStatus || 'ACTIVE',
        organizationId: orgId,
        timestamp: receipt.issuedAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/inventory`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 10. QUALITY INSPECTIONS & GRADING STANDARDS
    for (const std of this.repo.getAllQualityStandards()) {
      if (std.organizationId && !access.isGlobalAdmin && !access.allowedOrgIds.has(std.organizationId)) {
        continue;
      }
      items.push({
        id: `QUALITY_STANDARD:${std.standardId}`,
        recordId: std.standardId,
        entityType: 'QUALITY_STANDARD',
        category: 'QUALITY_INSPECTIONS',
        categoryLabel: SEARCH_CATEGORY_META.QUALITY_INSPECTIONS.label,
        title: std.standardName,
        referenceCode: std.standardCode,
        summary: `Commodity: ${std.commodityCode} • Sampling: ${std.defaultSamplingMethod} • Version v${std.version}`,
        status: std.isActive ? 'ACTIVE' : 'ARCHIVED',
        organizationId: std.organizationId,
        timestamp: std.createdAt || '2026-01-01T00:00:00Z',
        destinationUrl: `/quality/standards`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const insp of this.repo.getAllQualityInspections()) {
      const lot = this.repo.getCommodityLot(insp.lotId);
      const isLotOwner =
        Boolean(lot?.participantId && access.ownParticipantIds.has(lot.participantId)) ||
        (lot as any)?.currentOwnerPartyId === access.partyId ||
        (lot as any)?.producerPartyId === access.partyId ||
        insp.inspectorPartyId === access.partyId;
      const isInOrg = matchesOrgScope(insp.organizationId, insp.projectId);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isLotOwner ||
        ((access.isProgrammeManager || access.isWarehouseman) && isInOrg);

      if (!canView) continue;

      const grade = insp.finalGrade || insp.evaluation?.calculatedGrade || 'PENDING';
      items.push({
        id: `QUALITY_INSPECTION:${insp.inspectionId}`,
        recordId: insp.inspectionId,
        entityType: 'QUALITY_INSPECTION',
        category: 'QUALITY_INSPECTIONS',
        categoryLabel: SEARCH_CATEGORY_META.QUALITY_INSPECTIONS.label,
        title: `Quality Inspection ${insp.inspectionNumber || insp.inspectionId} (${insp.commodityCode})`,
        referenceCode: insp.inspectionNumber || insp.inspectionId,
        summary: `Lot: ${insp.lotId} • Grade: ${grade} • Stage: ${insp.inspectionStage || 'INTAKE'} • Score: ${insp.evaluation?.compositeScore ?? 'N/A'}`,
        status: insp.status,
        organizationId: insp.organizationId,
        projectId: insp.projectId,
        timestamp: insp.inspectedAt || insp.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/quality/inspections/${encodeURIComponent(insp.inspectionId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 11. ORDERS, LOGISTICS & DELIVERY RECORDS
    for (const order of this.repo.getAllOrders()) {
      const orderItems = this.repo.getOrderItems(order.orderId);
      const orgId = (order as any).organizationId;
      const isBuyerOrSeller =
        order.buyerPartyId === access.partyId ||
        order.sellerPartyId === access.partyId ||
        orderItems.some(i => i.sellerPartyId === access.partyId);
      const isInOrg = matchesOrgScope(orgId);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isBuyerOrSeller ||
        ((access.isProgrammeManager || access.isWarehouseman) && isInOrg);

      if (!canView) continue;

      const commoditySummary = orderItems.map(i => `${i.quantityMt} MT ${i.commodityName}`).join(', ') || 'Agricultural Commodities';
      items.push({
        id: `ORDER:${order.orderId}`,
        recordId: order.orderId,
        entityType: 'ORDER',
        category: 'ORDERS_DELIVERIES',
        categoryLabel: SEARCH_CATEGORY_META.ORDERS_DELIVERIES.label,
        title: `Order ${order.orderNumber} — ${commoditySummary}`,
        referenceCode: order.orderNumber || order.orderId,
        summary: `Total: ${order.currency} ${(order.totalOrderValue || 0).toLocaleString()} • Payment: ${order.paymentStatus} • Fulfillment: ${order.fulfillmentStatus} • Destination: ${order.deliveryAddress?.city || 'N/A'}`,
        status: order.status,
        organizationId: orgId,
        location: order.deliveryAddress?.stateProvince,
        timestamp: order.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/orders/${encodeURIComponent(order.orderId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const shipment of this.repo.getAllShipments()) {
      const transporter = shipment.transporterId ? this.repo.getTransporter(shipment.transporterId) : undefined;
      const order = shipment.orderId ? this.repo.getOrder(shipment.orderId) : undefined;
      const orgId = (shipment as any).organizationId || (order as any)?.organizationId;
      const isInvolved =
        (shipment as any).buyerPartyId === access.partyId ||
        (shipment as any).sellerPartyId === access.partyId ||
        order?.buyerPartyId === access.partyId ||
        order?.sellerPartyId === access.partyId ||
        transporter?.partyId === access.partyId;
      const isInOrg = matchesOrgScope(orgId);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isInvolved ||
        ((access.isProgrammeManager || access.isWarehouseman) && isInOrg);

      if (!canView) continue;

      items.push({
        id: `SHIPMENT:${shipment.shipmentId}`,
        recordId: shipment.shipmentId,
        entityType: 'SHIPMENT',
        category: 'ORDERS_DELIVERIES',
        categoryLabel: SEARCH_CATEGORY_META.ORDERS_DELIVERIES.label,
        title: `Shipment ${shipment.shipmentNumber || shipment.shipmentId}`,
        referenceCode: shipment.shipmentNumber || shipment.waybillNumber || shipment.shipmentId,
        summary: `Origin: ${shipment.originName || shipment.originWarehouseId || 'Warehouse'} → Destination: ${shipment.destinationName || 'Buyer'} • Carrier: ${transporter?.companyName || shipment.transporterId || 'Assigned Carrier'}`,
        status: shipment.status,
        organizationId: orgId,
        timestamp: shipment.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/logistics/shipments/${encodeURIComponent(shipment.shipmentId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const waybill of this.repo.getAllWaybills()) {
      const vehicle = waybill.vehicleId ? this.repo.getVehicle(waybill.vehicleId) : undefined;
      const transporterId = (waybill as any).transporterId || vehicle?.transporterId;
      const transporter = transporterId ? this.repo.getTransporter(transporterId) : undefined;
      const orgId = (waybill as any).organizationId;
      const isInvolved =
        waybill.destinationPartyId === access.partyId ||
        transporter?.partyId === access.partyId;
      const isInOrg = matchesOrgScope(orgId);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isInvolved ||
        ((access.isProgrammeManager || access.isWarehouseman) && isInOrg);

      if (!canView) continue;

      const weightKg = waybill.dispatchNetWeightKg ?? (waybill as any).dispatchedWeightKg ?? 0;

      items.push({
        id: `WAYBILL:${waybill.waybillId}`,
        recordId: waybill.waybillId,
        entityType: 'WAYBILL',
        category: 'ORDERS_DELIVERIES',
        categoryLabel: SEARCH_CATEGORY_META.ORDERS_DELIVERIES.label,
        title: `Electronic Waybill ${waybill.waybillNumber}`,
        referenceCode: waybill.waybillNumber || waybill.waybillId,
        summary: `Origin Warehouse: ${waybill.originWarehouseId} • Dispatched Weight: ${weightKg.toLocaleString()} kg • Consignment: ${waybill.consignmentId || (waybill as any).lotId || 'N/A'}`,
        status: waybill.status || (waybill as any).waybillStatus || 'IN_TRANSIT',
        organizationId: orgId,
        timestamp: waybill.dispatchedAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/logistics`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const trn of this.repo.getAllTransporters()) {
      const isSelf = trn.partyId === access.partyId;
      const canView =
        access.isGlobalAdmin ||
        access.isCustomerCare ||
        access.isProgrammeManager ||
        access.isWarehouseman ||
        isSelf;

      if (!canView) continue;

      items.push({
        id: `TRANSPORTER:${trn.transporterId}`,
        recordId: trn.transporterId,
        entityType: 'TRANSPORTER',
        category: 'ORDERS_DELIVERIES',
        categoryLabel: SEARCH_CATEGORY_META.ORDERS_DELIVERIES.label,
        title: trn.companyName,
        referenceCode: trn.transporterId.toUpperCase(),
        summary: `Fleet Size: ${trn.fleetSize} vehicles • Tier: ${trn.ratingTier || 'STANDARD'} • GIT Policy: ${trn.gitInsurancePolicyNumber}`,
        status: trn.isActive ? 'ACTIVE' : 'INACTIVE',
        location: trn.stateProvince,
        timestamp: trn.createdAt || '2026-01-10T08:00:00Z',
        destinationUrl: `/logistics`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 12. PAYMENTS, SETTLEMENTS & RECONCILIATION RECORDS
    for (const tx of this.repo.getAllPaymentTransactions()) {
      const order = tx.orderId ? this.repo.getOrder(tx.orderId) : undefined;
      const isCounterparty =
        tx.buyerPartyId === access.partyId ||
        order?.buyerPartyId === access.partyId ||
        order?.sellerPartyId === access.partyId;

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isCounterparty;

      if (!canView) continue;

      items.push({
        id: `PAYMENT_TRANSACTION:${tx.transactionId}`,
        recordId: tx.transactionId,
        entityType: 'PAYMENT_TRANSACTION',
        category: 'PAYMENTS_SETTLEMENTS',
        categoryLabel: SEARCH_CATEGORY_META.PAYMENTS_SETTLEMENTS.label,
        title: `Payment ${tx.paymentReference} (${tx.currency} ${(tx.amount || 0).toLocaleString()})`,
        referenceCode: tx.paymentReference || tx.transactionId,
        summary: `Provider: ${tx.provider} (${tx.paymentMethodType}) • Order: ${tx.orderId || 'N/A'} • Net: ${tx.currency} ${(tx.netAmount || 0).toLocaleString()}`,
        status: tx.status,
        timestamp: tx.verifiedAt || tx.createdAt || '2026-10-01T00:00:00Z',
        destinationUrl: `/payments/${encodeURIComponent(tx.intentId || tx.transactionId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const stl of this.repo.getAllSettlementBatches()) {
      const isCounterparty =
        stl.beneficiaryPartyId === access.partyId ||
        stl.payerPartyId === access.partyId;

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        isCounterparty;

      if (!canView) continue;

      items.push({
        id: `SETTLEMENT_OBLIGATION:${stl.settlementId}`,
        recordId: stl.settlementId,
        entityType: 'SETTLEMENT_OBLIGATION',
        category: 'PAYMENTS_SETTLEMENTS',
        categoryLabel: SEARCH_CATEGORY_META.PAYMENTS_SETTLEMENTS.label,
        title: `Settlement ${stl.settlementReference} — ${stl.beneficiaryName}`,
        referenceCode: stl.settlementReference || stl.settlementId,
        summary: `Net Payable: ${stl.currency} ${(stl.netPayableAmount || 0).toLocaleString()} (Gross: ${(stl.grossAmount || 0).toLocaleString()}) • Order: ${stl.orderNumber || stl.sourceId}`,
        status: stl.status,
        timestamp: stl.updatedAt || stl.createdAt || '2026-10-05T11:00:00Z',
        destinationUrl: `/settlements/${encodeURIComponent(stl.settlementId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const adj of this.repo.listFinancialAdjustments()) {
      const canView = access.isGlobalAdmin || access.isFinancier;
      if (!canView) continue;

      items.push({
        id: `FINANCIAL_ADJUSTMENT:${adj.adjustmentId}`,
        recordId: adj.adjustmentId,
        entityType: 'FINANCIAL_ADJUSTMENT',
        category: 'PAYMENTS_SETTLEMENTS',
        categoryLabel: SEARCH_CATEGORY_META.PAYMENTS_SETTLEMENTS.label,
        title: `Financial Adjustment ${adj.adjustmentReference} (${adj.adjustmentType})`,
        referenceCode: adj.adjustmentReference || adj.adjustmentId,
        summary: `${adj.direction} ${adj.currency} ${(adj.amount || 0).toLocaleString()} • Reason: ${adj.reason}`,
        status: adj.status,
        timestamp: adj.createdAt || '2026-10-05T13:00:00Z',
        destinationUrl: `/finance/adjustments`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 13. FINANCING & GRANT APPLICATIONS
    for (const opp of this.repo.listFinancingOpportunities()) {
      const isPublished = opp.status === 'PUBLISHED';
      const canView = access.isGlobalAdmin || access.isFinancier || isPublished;
      if (!canView) continue;

      items.push({
        id: `FINANCING_OPPORTUNITY:${opp.opportunityId}`,
        recordId: opp.opportunityId,
        entityType: 'FINANCING_OPPORTUNITY',
        category: 'FINANCING_GRANTS',
        categoryLabel: SEARCH_CATEGORY_META.FINANCING_GRANTS.label,
        title: opp.title,
        referenceCode: opp.opportunityId.toUpperCase(),
        summary: `${opp.opportunityType} by ${opp.providerName} • Range: ${opp.currency} ${(opp.minAmount || 0).toLocaleString()} – ${(opp.maxAmount || 0).toLocaleString()}`,
        status: opp.status,
        timestamp: opp.createdAt || '2026-10-06T10:00:00Z',
        destinationUrl: `/financing/opportunities/${encodeURIComponent(opp.opportunityId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const app of this.repo.listFinancingApplications()) {
      const isApplicant =
        app.partyId === access.partyId ||
        access.ownParticipantIds.has(app.participantId);
      const isInOrg = Boolean(app.organizationId && access.allowedOrgIds.has(app.organizationId));

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        isApplicant ||
        ((access.isProgrammeManager || access.roles.has('COOPERATIVE')) && isInOrg);

      if (!canView) continue;

      items.push({
        id: `FINANCING_APPLICATION:${app.applicationId}`,
        recordId: app.applicationId,
        entityType: 'FINANCING_APPLICATION',
        category: 'FINANCING_GRANTS',
        categoryLabel: SEARCH_CATEGORY_META.FINANCING_GRANTS.label,
        title: `${app.applicationReference} — ${app.applicantName} (${app.opportunityTitle})`,
        referenceCode: app.applicationReference || app.applicationId,
        summary: `Requested: ${app.currency} ${(app.requestedAmount || 0).toLocaleString()} • Provider: ${app.providerName} • Purpose: ${app.purpose}`,
        status: app.status,
        organizationId: app.organizationId,
        organizationName: app.organizationId ? orgMap.get(app.organizationId) : undefined,
        timestamp: app.submittedAt || app.createdAt || '2026-10-02T09:30:00Z',
        destinationUrl: `/financing/applications/${encodeURIComponent(app.applicationId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 14. CUSTOMER CARE TICKETS
    for (const ticket of this.repo.getAllSupportTickets()) {
      const isRequester =
        ticket.raisedByPartyId === access.partyId ||
        ticket.raisedByUserId === access.userId;
      const isAssignedAgent = ticket.assignedAgentUserId === access.userId;
      const isInOrg = Boolean(ticket.organizationId && access.allowedOrgIds.has(ticket.organizationId));

      const canView =
        access.isGlobalAdmin ||
        access.isCustomerCare ||
        access.isFinancier ||
        isRequester ||
        isAssignedAgent ||
        (access.isProgrammeManager && isInOrg);

      if (!canView) continue;

      items.push({
        id: `SUPPORT_TICKET:${ticket.ticketId}`,
        recordId: ticket.ticketId,
        entityType: 'SUPPORT_TICKET',
        category: 'CUSTOMER_CARE_TICKETS',
        categoryLabel: SEARCH_CATEGORY_META.CUSTOMER_CARE_TICKETS.label,
        title: `${ticket.ticketNumber}: ${ticket.subject}`,
        referenceCode: ticket.ticketNumber || ticket.ticketId,
        summary: `Category: ${ticket.category} • Priority: ${ticket.priority} • Raised by: ${ticket.raisedByName}${ticket.relatedEntityReference ? ` • Ref: ${ticket.relatedEntityReference}` : ''}`,
        status: ticket.ticketStatus,
        organizationId: ticket.organizationId,
        organizationName: ticket.organizationId ? orgMap.get(ticket.organizationId) : undefined,
        timestamp: ticket.updatedAt || ticket.createdAt || '2026-10-04T09:15:00Z',
        destinationUrl: `/support/tickets/${encodeURIComponent(ticket.ticketId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 15. DOCUMENTS & COMPLIANCE RECORDS (Metadata only — never raw binary contents)
    for (const doc of this.repo.getAllDocumentRecords()) {
      if (doc.documentStatus === 'ARCHIVED' && !access.isGlobalAdmin) continue;

      const isUploader = doc.uploadedByPartyId === access.partyId;
      const isInOrg = matchesOrgScope(doc.organizationId);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isUploader ||
        ((access.isProgrammeManager || access.isFieldOfficer) && isInOrg);

      if (!canView) continue;

      items.push({
        id: `DOCUMENT_RECORD:${doc.documentId}`,
        recordId: doc.documentId,
        entityType: 'DOCUMENT_RECORD',
        category: 'DOCUMENTS_COMPLIANCE',
        categoryLabel: SEARCH_CATEGORY_META.DOCUMENTS_COMPLIANCE.label,
        title: doc.title,
        referenceCode: doc.documentId,
        summary: `Type: ${doc.documentType} (${doc.category}) • File: ${doc.originalFilename} • Linked: ${doc.linkedEntityTable} (${doc.linkedEntityId})`,
        status: doc.documentStatus,
        organizationId: doc.organizationId,
        organizationName: doc.organizationId ? orgMap.get(doc.organizationId) : undefined,
        projectId: doc.projectId,
        projectName: doc.projectId ? projMap.get(doc.projectId) : undefined,
        timestamp: doc.updatedAt || doc.createdAt || '2026-10-01T09:00:00Z',
        destinationUrl: `/documents/${encodeURIComponent(doc.documentId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    for (const cmp of this.repo.getAllComplianceAssessments()) {
      const isInOrg = matchesOrgScope(cmp.organizationId);
      const isOwnEntity =
        cmp.entityId === access.partyId ||
        access.ownParticipantIds.has(cmp.entityId) ||
        access.ownFarmIds.has(cmp.entityId);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        access.isCustomerCare ||
        isOwnEntity ||
        ((access.isProgrammeManager || access.isFieldOfficer) && isInOrg);

      if (!canView) continue;

      items.push({
        id: `COMPLIANCE_ASSESSMENT:${cmp.assessmentId}`,
        recordId: cmp.assessmentId,
        entityType: 'COMPLIANCE_ASSESSMENT',
        category: 'DOCUMENTS_COMPLIANCE',
        categoryLabel: SEARCH_CATEGORY_META.DOCUMENTS_COMPLIANCE.label,
        title: `${cmp.requirementName} — ${cmp.entityType} (${cmp.entityId})`,
        referenceCode: cmp.assessmentId,
        summary: `Compliance Status: ${cmp.status} • Entity: ${cmp.entityType} ${cmp.entityId}${cmp.reviewNotes ? ` • Notes: ${cmp.reviewNotes}` : ''}`,
        status: cmp.status,
        organizationId: cmp.organizationId,
        projectId: cmp.projectId,
        timestamp: cmp.updatedAt || cmp.createdAt || '2026-10-01T09:00:00Z',
        destinationUrl: `/compliance`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 16. APPROVAL REQUESTS
    for (const appr of this.repo.getAllApprovalRequests()) {
      const isRequester = appr.requestingPartyId === access.partyId;
      const isInOrg = matchesOrgScope(appr.organizationId);
      const isAssignedApprover =
        appr.assignedApproverPartyId === access.partyId ||
        Boolean(appr.assignedApproverRole && access.roles.has(appr.assignedApproverRole) && isInOrg);

      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        isRequester ||
        isAssignedApprover ||
        (access.isProgrammeManager && isInOrg);

      if (!canView) continue;

      items.push({
        id: `APPROVAL_REQUEST:${appr.requestId}`,
        recordId: appr.requestId,
        entityType: 'APPROVAL_REQUEST',
        category: 'APPROVAL_REQUESTS',
        categoryLabel: SEARCH_CATEGORY_META.APPROVAL_REQUESTS.label,
        title: appr.title,
        referenceCode: appr.requestId,
        summary: `${appr.requestType} • Step ${appr.currentStepIndex}/${appr.totalSteps} • ${appr.description}`,
        status: appr.status,
        organizationId: appr.organizationId,
        projectId: appr.projectId,
        timestamp: appr.updatedAt || appr.submissionDate || '2026-10-05T08:30:00Z',
        destinationUrl: `/approvals/requests/${encodeURIComponent(appr.requestId)}`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 17. REPORTS & INTELLIGENCE RECORDS
    for (const sched of this.repo.getAllScheduledReports()) {
      const isCreator = sched.createdByPartyId === access.partyId;
      const isInOrg = Boolean(sched.organizationId && access.allowedOrgIds.has(sched.organizationId));
      const canView =
        access.isGlobalAdmin ||
        access.isFinancier ||
        isCreator ||
        (access.isProgrammeManager && isInOrg);

      if (!canView) continue;

      items.push({
        id: `SCHEDULED_REPORT:${sched.configId}`,
        recordId: sched.configId,
        entityType: 'SCHEDULED_REPORT',
        category: 'REPORTS_INTELLIGENCE',
        categoryLabel: SEARCH_CATEGORY_META.REPORTS_INTELLIGENCE.label,
        title: sched.name,
        referenceCode: sched.configId,
        summary: `Report Type: ${sched.reportType} • Frequency: ${sched.frequency} (${sched.format}) • Active: ${sched.isActive ? 'Yes' : 'No'}`,
        status: sched.isActive ? 'ACTIVE' : 'PAUSED',
        organizationId: sched.organizationId,
        organizationName: sched.organizationId ? orgMap.get(sched.organizationId) : undefined,
        projectId: sched.projectId,
        timestamp: sched.updatedAt || sched.createdAt || '2026-10-06T00:00:00Z',
        destinationUrl: `/analytics`,
        relevanceScore: 0,
        matchedFields: []
      });
    }

    // 18. PLATFORM NAVIGATION DESTINATIONS
    for (const nav of this.getAuthorizedNavigationCatalog(authContext)) {
      items.push({
        id: `NAVIGATION:${nav.id}`,
        recordId: nav.id,
        entityType: 'NAVIGATION_ITEM',
        category: 'NAVIGATION_DESTINATIONS',
        categoryLabel: SEARCH_CATEGORY_META.NAVIGATION_DESTINATIONS.label,
        title: nav.label,
        referenceCode: nav.url,
        summary: `${nav.groupTitle} — ${nav.description}`,
        status: 'AVAILABLE',
        timestamp: '2026-10-01T00:00:00Z',
        destinationUrl: nav.url,
        relevanceScore: 0,
        matchedFields: [],
        metadata: {
          group: nav.groupTitle,
          keywords: nav.keywords.join(', ')
        }
      });
    }

    return items;
  }

  /**
   * Computes relevance score and matched fields for a candidate item against a normalized query.
   */
  private scoreItem(item: SearchResultItem, normalizedQuery: string): { score: number; matchedFields: string[] } {
    if (!normalizedQuery) {
      return { score: 1, matchedFields: [] };
    }

    const qLower = normalizedQuery.toLowerCase();
    const tokens = qLower.split(' ').filter(Boolean);

    const refLower = (item.referenceCode || '').toLowerCase();
    const idLower = (item.recordId || '').toLowerCase();
    const titleLower = (item.title || '').toLowerCase();
    const summaryLower = (item.summary || '').toLowerCase();
    const entityLower = (item.entityType || '').toLowerCase();
    const catLower = (item.categoryLabel || '').toLowerCase();
    const locLower = (item.location || '').toLowerCase();
    const orgLower = (item.organizationName || '').toLowerCase();
    const metaStr = item.metadata ? Object.values(item.metadata).join(' ').toLowerCase() : '';

    let score = 0;
    const matchedFields = new Set<string>();

    // Exact or prefix match on referenceCode or recordId (highest priority)
    if (refLower === qLower || idLower === qLower) {
      score += 120;
      matchedFields.add('referenceCode');
    } else if (refLower.startsWith(qLower) || idLower.startsWith(qLower)) {
      score += 85;
      matchedFields.add('referenceCode');
    } else if (refLower.includes(qLower) || idLower.includes(qLower)) {
      score += 60;
      matchedFields.add('referenceCode');
    }

    // Full query match in title
    if (titleLower === qLower) {
      score += 100;
      matchedFields.add('title');
    } else if (titleLower.startsWith(qLower)) {
      score += 75;
      matchedFields.add('title');
    } else if (titleLower.includes(qLower)) {
      score += 50;
      matchedFields.add('title');
    }

    // Full query match in summary, location, organization, or metadata
    if (summaryLower.includes(qLower)) {
      score += 30;
      matchedFields.add('summary');
    }
    if (locLower && locLower.includes(qLower)) {
      score += 25;
      matchedFields.add('location');
    }
    if (orgLower && orgLower.includes(qLower)) {
      score += 25;
      matchedFields.add('organizationName');
    }
    if (metaStr && metaStr.includes(qLower)) {
      score += 20;
      matchedFields.add('metadata');
    }
    if (entityLower.includes(qLower) || catLower.includes(qLower)) {
      score += 15;
      matchedFields.add('category');
    }

    // Multi-token matching: require all tokens to appear somewhere in the combined searchable text
    if (tokens.length > 1) {
      const combined = `${refLower} ${idLower} ${titleLower} ${summaryLower} ${locLower} ${orgLower} ${entityLower} ${catLower} ${metaStr}`;
      const allTokensPresent = tokens.every(tok => combined.includes(tok));
      if (!allTokensPresent) {
        return { score: 0, matchedFields: [] };
      }
      for (const tok of tokens) {
        if (refLower.includes(tok) || idLower.includes(tok)) {
          score += 25;
          matchedFields.add('referenceCode');
        }
        if (titleLower.includes(tok)) {
          score += 20;
          matchedFields.add('title');
        }
        if (summaryLower.includes(tok)) {
          score += 10;
          matchedFields.add('summary');
        }
        if (metaStr.includes(tok)) {
          score += 10;
          matchedFields.add('metadata');
        }
      }
    }

    return { score, matchedFields: Array.from(matchedFields) };
  }

  /**
   * Executes an authorized global search with filtering, faceting, sorting, and pagination.
   */
  public search(
    params: GlobalSearchQuery,
    rawContext: AuthorizationContext | any,
    options: { recordHistory?: boolean } = { recordHistory: true }
  ): GlobalSearchResponse {
    const startMs = Date.now();
    const authContext = this.normalizeAuthContext(rawContext);

    this.checkRateLimit(authContext.userId);

    const normalizedQuery = this.normalizeQuery(params.q);
    const selectedCategory = params.category || 'ALL';
    const selectedCategories = params.categories && params.categories.length > 0 ? new Set(params.categories) : null;
    const statusFilter = params.status ? params.status.trim().toUpperCase() : undefined;
    const entityTypeFilter = params.entityType ? params.entityType.trim().toUpperCase() : undefined;
    const orgFilter = params.organizationId ? params.organizationId.trim() : undefined;
    const projFilter = params.projectId ? params.projectId.trim() : undefined;
    const startDateMs = params.startDate ? Date.parse(params.startDate) : NaN;
    const endDateMs = params.endDate ? Date.parse(params.endDate) : NaN;
    const sortBy: SearchSortOption = params.sortBy || (normalizedQuery ? 'RELEVANCE' : 'NEWEST');

    const page = Math.max(1, Math.floor(Number(params.page) || 1));
    const pageSize = Math.min(100, Math.max(1, Math.floor(Number(params.pageSize) || 20)));

    // 1. Collect authorized candidate items
    const allAuthorized = this.collectAuthorizedSearchIndex(authContext);

    // 2. Filter by query text & non-category filters first so category facets reflect the query!
    const queryMatched: SearchResultItem[] = [];
    for (const candidate of allAuthorized) {
      if (entityTypeFilter && candidate.entityType.toUpperCase() !== entityTypeFilter) continue;
      if (statusFilter && candidate.status.toUpperCase() !== statusFilter) continue;
      if (orgFilter && candidate.organizationId !== orgFilter) continue;
      if (projFilter && candidate.projectId !== projFilter) continue;

      if (!Number.isNaN(startDateMs) || !Number.isNaN(endDateMs)) {
        const itemMs = Date.parse(candidate.timestamp);
        if (!Number.isNaN(startDateMs) && (Number.isNaN(itemMs) || itemMs < startDateMs)) continue;
        if (!Number.isNaN(endDateMs) && (Number.isNaN(itemMs) || itemMs > endDateMs + 86_399_999)) continue;
      }

      const { score, matchedFields } = this.scoreItem(candidate, normalizedQuery);
      if (score <= 0) continue;

      queryMatched.push({
        ...candidate,
        relevanceScore: score,
        matchedFields
      });
    }

    // 3. Compute authorized facets from queryMatched
    const categoryCounts = new Map<SearchRecordCategory, number>();
    const statusCounts = new Map<string, number>();
    const orgCounts = new Map<string, { name: string; count: number }>();
    const projCounts = new Map<string, { name: string; count: number }>();

    for (const item of queryMatched) {
      categoryCounts.set(item.category, (categoryCounts.get(item.category) || 0) + 1);
      if (item.status) {
        statusCounts.set(item.status, (statusCounts.get(item.status) || 0) + 1);
      }
      if (item.organizationId) {
        const cur = orgCounts.get(item.organizationId) || {
          name: item.organizationName || item.organizationId,
          count: 0
        };
        cur.count += 1;
        orgCounts.set(item.organizationId, cur);
      }
      if (item.projectId) {
        const cur = projCounts.get(item.projectId) || {
          name: item.projectName || item.projectId,
          count: 0
        };
        cur.count += 1;
        projCounts.set(item.projectId, cur);
      }
    }

    const categoriesFacet: SearchCategoryFacet[] = (Object.keys(SEARCH_CATEGORY_META) as SearchRecordCategory[])
      .map(cat => ({
        category: cat,
        label: SEARCH_CATEGORY_META[cat].label,
        icon: SEARCH_CATEGORY_META[cat].icon,
        count: categoryCounts.get(cat) || 0
      }))
      .filter(f => f.count > 0 || f.category === selectedCategory);

    const statusesFacet: SearchStatusFacet[] = Array.from(statusCounts.entries())
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count);

    // 4. Apply category filter
    const filteredResults = queryMatched.filter(item => {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
      if (selectedCategories && !selectedCategories.has(item.category)) return false;
      return true;
    });

    // 5. Sort results
    filteredResults.sort((a, b) => {
      if (sortBy === 'RELEVANCE') {
        if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
        return b.timestamp.localeCompare(a.timestamp);
      }
      if (sortBy === 'NEWEST') {
        return b.timestamp.localeCompare(a.timestamp);
      }
      if (sortBy === 'OLDEST') {
        return a.timestamp.localeCompare(b.timestamp);
      }
      if (sortBy === 'TITLE_ASC') {
        return a.title.localeCompare(b.title);
      }
      if (sortBy === 'TITLE_DESC') {
        return b.title.localeCompare(a.title);
      }
      return 0;
    });

    // 6. Paginate
    const totalResults = filteredResults.length;
    const totalPages = Math.max(1, Math.ceil(totalResults / pageSize));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * pageSize;
    const paginatedResults = filteredResults.slice(startIdx, startIdx + pageSize);

    // Group paginated results by category
    const groupedResults: Record<string, SearchResultItem[]> = {};
    for (const r of paginatedResults) {
      if (!groupedResults[r.category]) {
        groupedResults[r.category] = [];
      }
      groupedResults[r.category].push(r);
    }

    // 7. Record privacy-safe recent search entry for the user
    if (
      options.recordHistory !== false &&
      normalizedQuery.length >= 2 &&
      !this.isSensitiveQuery(normalizedQuery)
    ) {
      this.repo.recordRecentSearch({
        searchId: `srch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        partyId: authContext.partyId,
        query: normalizedQuery,
        category: selectedCategory,
        resultCount: totalResults,
        searchedAt: new Date().toISOString()
      });
    }

    return {
      query: params.q || '',
      normalizedQuery,
      appliedFilters: {
        category: selectedCategory,
        entityType: entityTypeFilter,
        status: statusFilter,
        organizationId: orgFilter,
        projectId: projFilter,
        startDate: params.startDate,
        endDate: params.endDate,
        sortBy
      },
      results: paginatedResults,
      groupedResults,
      facets: {
        categories: categoriesFacet,
        statuses: statusesFacet,
        organizations: Array.from(orgCounts.entries()).map(([organizationId, info]) => ({
          organizationId,
          name: info.name,
          count: info.count
        })),
        projects: Array.from(projCounts.entries()).map(([projectId, info]) => ({
          projectId,
          name: info.name,
          count: info.count
        }))
      },
      pagination: {
        page: safePage,
        pageSize,
        totalResults,
        totalPages,
        hasNextPage: safePage < totalPages,
        hasPreviousPage: safePage > 1
      },
      executionTimeMs: Math.max(1, Date.now() - startMs)
    };
  }

  /**
   * Provides fast autocomplete suggestions, matching categories, recent searches,
   * and quick navigation destinations strictly scoped to the user's permissions.
   */
  public getSuggestions(query: string | undefined, rawContext: AuthorizationContext | any, limit = 8): SearchSuggestionsResponse {
    const authContext = this.normalizeAuthContext(rawContext);

    const normalized = this.normalizeQuery(query);
    const recentSearches = this.repo.getRecentSearchesForParty(authContext.partyId).slice(0, 5);
    const navCatalog = this.getAuthorizedNavigationCatalog(authContext);

    if (!normalized) {
      const defaultSuggestions: SearchSuggestionItem[] = recentSearches.map(rs => ({
        id: rs.searchId,
        type: 'RECENT_SEARCH',
        title: rs.query,
        subtitle: `Recent search (${rs.resultCount} results)`,
        category: rs.category && rs.category !== 'ALL' ? rs.category : 'NAVIGATION_DESTINATIONS',
        categoryLabel: 'Recent Search',
        destinationUrl: `/search?q=${encodeURIComponent(rs.query)}${rs.category && rs.category !== 'ALL' ? `&category=${encodeURIComponent(rs.category)}` : ''}`,
        relevanceScore: 50
      }));

      return {
        query: '',
        suggestions: defaultSuggestions,
        categories: [],
        recentSearches,
        quickDestinations: navCatalog.slice(0, 6)
      };
    }

    const searchRes = this.search(
      { q: normalized, page: 1, pageSize: limit, sortBy: 'RELEVANCE' },
      authContext,
      { recordHistory: false }
    );

    const suggestions: SearchSuggestionItem[] = searchRes.results.map(item => ({
      id: item.id,
      type: item.category === 'NAVIGATION_DESTINATIONS' ? 'NAVIGATION' : 'RECORD',
      title: item.title,
      subtitle: item.summary,
      category: item.category,
      categoryLabel: item.categoryLabel,
      referenceCode: item.referenceCode,
      status: item.status,
      destinationUrl: item.destinationUrl,
      relevanceScore: item.relevanceScore
    }));

    return {
      query: normalized,
      suggestions: suggestions.slice(0, limit),
      categories: searchRes.facets.categories.filter(c => c.count > 0).slice(0, 6),
      recentSearches,
      quickDestinations: navCatalog
        .filter(
          n =>
            n.label.toLowerCase().includes(normalized.toLowerCase()) ||
            n.keywords.some(k => k.toLowerCase().includes(normalized.toLowerCase()))
        )
        .slice(0, 4)
    };
  }

  /**
   * Returns the list of navigation workspaces & quick destinations authorized for the user's roles.
   */
  public getAuthorizedNavigationCatalog(rawContext: AuthorizationContext | any): NavigationDestinationItem[] {
    let authContext: AuthorizationContext;
    try {
      authContext = this.normalizeAuthContext(rawContext);
    } catch {
      return [];
    }
    const userRoles = new Set<string>(authContext.roles || []);

    return PLATFORM_NAVIGATION_CATALOG.filter(entry => {
      if (!entry.allowedRoles || entry.allowedRoles.length === 0) return true;
      return entry.allowedRoles.some(r => userRoles.has(r));
    }).map(({ allowedRoles: _ignored, ...rest }) => ({ ...rest }));
  }

  /**
   * Records a user visit to an authorized record for quick access.
   */
  public recordRecentVisit(
    input: {
      recordId: string;
      entityType: string;
      category?: SearchRecordCategory;
      title?: string;
      referenceCode?: string;
      destinationUrl?: string;
    },
    rawContext: AuthorizationContext | any
  ): RecentRecordVisit {
    const authContext = this.normalizeAuthContext(rawContext);

    // Verify the record is actually in the user's authorized index before recording
    const authorized = this.collectAuthorizedSearchIndex(authContext);
    const match = authorized.find(
      i => i.recordId === input.recordId && i.entityType.toUpperCase() === input.entityType.toUpperCase()
    );
    if (!match) {
      throw new Error('FORBIDDEN: Cannot record recent visit for an unauthorized or non-existent record.');
    }

    return this.repo.recordRecentRecordVisit({
      visitId: `rv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      partyId: authContext.partyId,
      recordId: match.recordId,
      entityType: match.entityType,
      category: match.category,
      categoryLabel: match.categoryLabel,
      title: match.title,
      referenceCode: match.referenceCode,
      destinationUrl: match.destinationUrl,
      visitedAt: new Date().toISOString()
    });
  }

  /**
   * Returns the user's private recent searches and recently visited records,
   * re-filtering recent visits against current authorization so revoked records never appear.
   */
  public getRecentActivity(rawContext: AuthorizationContext | any): {
    recentSearches: RecentSearchEntry[];
    recentVisits: RecentRecordVisit[];
    quickDestinations: NavigationDestinationItem[];
  } {
    const authContext = this.normalizeAuthContext(rawContext);

    const authorizedIds = new Set(
      this.collectAuthorizedSearchIndex(authContext).map(i => `${i.entityType}:${i.recordId}`)
    );

    const recentVisits = this.repo
      .getRecentRecordVisitsForParty(authContext.partyId)
      .filter(v => authorizedIds.has(`${v.entityType}:${v.recordId}`));

    return {
      recentSearches: this.repo.getRecentSearchesForParty(authContext.partyId),
      recentVisits,
      quickDestinations: this.getAuthorizedNavigationCatalog(authContext).slice(0, 8)
    };
  }

  /**
   * Clears recent search and visit history for the authenticated user.
   */
  public clearRecentActivity(rawContext: AuthorizationContext | any): void {
    const authContext = this.normalizeAuthContext(rawContext);
    this.repo.clearRecentSearchesForParty(authContext.partyId);
    this.repo.clearRecentRecordVisitsForParty(authContext.partyId);
  }
}
