/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 8 — Roles, Permissions & Access Control Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { RoleCode } from './entities.ts';

/**
 * All possible resources in the MATIP platform.
 */
export type ResourceCode =
  | 'platform'
  | 'users'
  | 'organizations'
  | 'projects'
  | 'farms'
  | 'crop_cycles'
  | 'harvests'
  | 'commodity_lots'
  | 'warehouses'
  | 'inventory'
  | 'procurement_tickets'
  | 'marketplace_listings'
  | 'orders'
  | 'contracts'
  | 'wallets'
  | 'settlements'
  | 'audits'
  | 'audit'
  | 'security'
  | 'workflows'
  | 'intelligence'
  | 'quality'
  | 'logistics'
  | 'payments'
  | 'finance'
  | 'financing'
  | 'tickets'
  | 'documents'
  | 'compliance'
  | 'approvals'
  | 'reports'
  | 'analytics'
  | 'notifications'
  | 'communications'
  | 'search'
  | 'settings'
  | 'business_rules'
  | 'integrations'
  | 'jobs'
  | 'backups';

/**
 * Standard CRUD+ actions.
 */
export type ActionCode =
  | 'create'
  | 'read'
  | 'update'
  | 'delete'
  | 'approve'
  | 'reject'
  | 'execute'
  | 'refund'
  | 'manage'
  | 'view'
  | 'adjust'
  | 'export'
  | 'review'
  | 'assign'
  | 'resolve'
  | 'escalate'
  | 'archive'
  | 'verify'
  | 'submit'
  | 'download'
  | 'schedule'
  | 'restore';

/**
 * A discrete permission (e.g., 'users.create', 'inventory.manage')
 */
export type PermissionString = `${ResourceCode}.${ActionCode}`;

/**
 * Defines the geographic, organizational, or hierarchical boundary of a permission.
 */
export type PermissionScope = 
  | 'GLOBAL'        // Across the entire platform (Super Admin)
  | 'ORGANIZATION'  // Within a specific organization
  | 'PROJECT'       // Within a specific project
  | 'SELF'          // Only owned by the user/party
  | 'ASSIGNED';     // Only on entities explicitly assigned to the user (e.g. Field Officer to Farm)

export interface PermissionBinding {
  permission: PermissionString;
  scope: PermissionScope;
  targetId?: string; // Optional: specific Org ID or Project ID if not inferred from context
}

export interface RoleDefinition {
  roleCode: RoleCode;
  roleName: string;
  description: string;
  defaultPermissions: Array<{ permission: PermissionString; defaultScope: PermissionScope }>;
}

export interface AuthorizationContext {
  userId: string;
  partyId: string;
  roles: RoleCode[];
  organizationId?: string;
  projectId?: string;
}

export interface AccessDecision {
  allowed: boolean;
  reason?: string;
  evaluatedScope?: PermissionScope;
}
