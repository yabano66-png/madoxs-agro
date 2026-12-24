import type { RoleCode } from '../types/entities.ts';
import type { 
  PermissionString, 
  PermissionScope, 
  RoleDefinition, 
  AuthorizationContext, 
  AccessDecision,
  ResourceCode,
  ActionCode
} from '../types/authorization.ts';
import { MatipRepository } from '../database/in-memory-store.ts';

export const ROLE_REGISTRY: Record<RoleCode, RoleDefinition> = {
  MADOX_ADMIN: {
    roleCode: 'MADOX_ADMIN',
    roleName: 'Madox Super Administrator',
    description: 'Full platform access',
    defaultPermissions: [
      { permission: 'platform.manage', defaultScope: 'GLOBAL' },
      { permission: 'users.manage', defaultScope: 'GLOBAL' },
      { permission: 'organizations.manage', defaultScope: 'GLOBAL' },
      { permission: 'audits.read', defaultScope: 'GLOBAL' },
      { permission: 'logistics.manage', defaultScope: 'GLOBAL' },
      { permission: 'logistics.read', defaultScope: 'GLOBAL' },
      { permission: 'orders.manage', defaultScope: 'GLOBAL' },
      { permission: 'orders.read', defaultScope: 'GLOBAL' },
      { permission: 'orders.create', defaultScope: 'GLOBAL' },
      { permission: 'orders.update', defaultScope: 'GLOBAL' },
      { permission: 'orders.approve', defaultScope: 'GLOBAL' },
      { permission: 'settlements.manage', defaultScope: 'GLOBAL' },
      { permission: 'settlements.read', defaultScope: 'GLOBAL' },
      { permission: 'settlements.create', defaultScope: 'GLOBAL' },
      { permission: 'settlements.update', defaultScope: 'GLOBAL' },
      { permission: 'settlements.approve', defaultScope: 'GLOBAL' },
      { permission: 'settlements.execute', defaultScope: 'GLOBAL' },
      { permission: 'finance.read', defaultScope: 'GLOBAL' },
      { permission: 'finance.view', defaultScope: 'GLOBAL' },
      { permission: 'finance.create', defaultScope: 'GLOBAL' },
      { permission: 'finance.update', defaultScope: 'GLOBAL' },
      { permission: 'finance.manage', defaultScope: 'GLOBAL' },
      { permission: 'finance.approve', defaultScope: 'GLOBAL' },
      { permission: 'finance.adjust', defaultScope: 'GLOBAL' },
      { permission: 'finance.export', defaultScope: 'GLOBAL' },
      { permission: 'finance.execute', defaultScope: 'GLOBAL' },
      { permission: 'financing.read', defaultScope: 'GLOBAL' },
      { permission: 'financing.view', defaultScope: 'GLOBAL' },
      { permission: 'financing.create', defaultScope: 'GLOBAL' },
      { permission: 'financing.update', defaultScope: 'GLOBAL' },
      { permission: 'financing.manage', defaultScope: 'GLOBAL' },
      { permission: 'financing.approve', defaultScope: 'GLOBAL' },
      { permission: 'financing.review', defaultScope: 'GLOBAL' },
      { permission: 'financing.export', defaultScope: 'GLOBAL' },
      { permission: 'financing.execute', defaultScope: 'GLOBAL' },
      { permission: 'documents.manage', defaultScope: 'GLOBAL' },
      { permission: 'documents.read', defaultScope: 'GLOBAL' },
      { permission: 'documents.create', defaultScope: 'GLOBAL' },
      { permission: 'documents.update', defaultScope: 'GLOBAL' },
      { permission: 'documents.delete', defaultScope: 'GLOBAL' },
      { permission: 'documents.verify', defaultScope: 'GLOBAL' },
      { permission: 'documents.review', defaultScope: 'GLOBAL' },
      { permission: 'documents.archive', defaultScope: 'GLOBAL' },
      { permission: 'compliance.manage', defaultScope: 'GLOBAL' },
      { permission: 'compliance.read', defaultScope: 'GLOBAL' },
      { permission: 'compliance.create', defaultScope: 'GLOBAL' },
      { permission: 'compliance.update', defaultScope: 'GLOBAL' },
      { permission: 'compliance.review', defaultScope: 'GLOBAL' },
      { permission: 'approvals.manage', defaultScope: 'GLOBAL' },
      { permission: 'approvals.read', defaultScope: 'GLOBAL' },
      { permission: 'approvals.create', defaultScope: 'GLOBAL' },
      { permission: 'approvals.approve', defaultScope: 'GLOBAL' },
      { permission: 'approvals.reject', defaultScope: 'GLOBAL' },
      { permission: 'approvals.review', defaultScope: 'GLOBAL' },
      { permission: 'approvals.assign', defaultScope: 'GLOBAL' },
      { permission: 'reports.read', defaultScope: 'GLOBAL' },
      { permission: 'reports.view', defaultScope: 'GLOBAL' },
      { permission: 'reports.export', defaultScope: 'GLOBAL' },
      { permission: 'reports.manage', defaultScope: 'GLOBAL' },
      { permission: 'reports.schedule', defaultScope: 'GLOBAL' },
      { permission: 'analytics.read', defaultScope: 'GLOBAL' },
      { permission: 'analytics.view', defaultScope: 'GLOBAL' },
      { permission: 'notifications.read', defaultScope: 'GLOBAL' },
      { permission: 'notifications.update', defaultScope: 'GLOBAL' },
      { permission: 'notifications.manage', defaultScope: 'GLOBAL' },
      { permission: 'communications.read', defaultScope: 'GLOBAL' },
      { permission: 'communications.create', defaultScope: 'GLOBAL' },
      { permission: 'communications.update', defaultScope: 'GLOBAL' },
      { permission: 'communications.manage', defaultScope: 'GLOBAL' },
      { permission: 'communications.execute', defaultScope: 'GLOBAL' },
      { permission: 'search.read', defaultScope: 'GLOBAL' },
      { permission: 'audits.view', defaultScope: 'GLOBAL' },
      { permission: 'audits.manage', defaultScope: 'GLOBAL' },
      { permission: 'audits.export', defaultScope: 'GLOBAL' },
      { permission: 'security.read', defaultScope: 'GLOBAL' },
      { permission: 'security.view', defaultScope: 'GLOBAL' },
      { permission: 'security.manage', defaultScope: 'GLOBAL' },
      { permission: 'security.review', defaultScope: 'GLOBAL' },
      { permission: 'security.assign', defaultScope: 'GLOBAL' },
      { permission: 'security.resolve', defaultScope: 'GLOBAL' },
      { permission: 'settings.read', defaultScope: 'GLOBAL' },
      { permission: 'settings.view', defaultScope: 'GLOBAL' },
      { permission: 'settings.update', defaultScope: 'GLOBAL' },
      { permission: 'settings.manage', defaultScope: 'GLOBAL' },
      { permission: 'settings.approve', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.read', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.view', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.create', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.update', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.manage', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.approve', defaultScope: 'GLOBAL' },
      { permission: 'integrations.read', defaultScope: 'GLOBAL' },
      { permission: 'integrations.view', defaultScope: 'GLOBAL' },
      { permission: 'integrations.create', defaultScope: 'GLOBAL' },
      { permission: 'integrations.update', defaultScope: 'GLOBAL' },
      { permission: 'integrations.manage', defaultScope: 'GLOBAL' },
      { permission: 'integrations.execute', defaultScope: 'GLOBAL' },
      { permission: 'jobs.read', defaultScope: 'GLOBAL' },
      { permission: 'jobs.view', defaultScope: 'GLOBAL' },
      { permission: 'jobs.create', defaultScope: 'GLOBAL' },
      { permission: 'jobs.update', defaultScope: 'GLOBAL' },
      { permission: 'jobs.manage', defaultScope: 'GLOBAL' },
      { permission: 'jobs.execute', defaultScope: 'GLOBAL' },
      { permission: 'workflows.read', defaultScope: 'GLOBAL' },
      { permission: 'workflows.view', defaultScope: 'GLOBAL' },
      { permission: 'workflows.create', defaultScope: 'GLOBAL' },
      { permission: 'workflows.update', defaultScope: 'GLOBAL' },
      { permission: 'workflows.manage', defaultScope: 'GLOBAL' },
      { permission: 'workflows.execute', defaultScope: 'GLOBAL' },
      { permission: 'backups.read', defaultScope: 'GLOBAL' },
      { permission: 'backups.view', defaultScope: 'GLOBAL' },
      { permission: 'backups.create', defaultScope: 'GLOBAL' },
      { permission: 'backups.verify', defaultScope: 'GLOBAL' },
      { permission: 'backups.manage', defaultScope: 'GLOBAL' },
      { permission: 'backups.restore', defaultScope: 'GLOBAL' }
    ]
  },
  FINANCIER: {
    roleCode: 'FINANCIER',
    roleName: 'Financier',
    description: 'Manages settlements, wallets, and financing operations',
    defaultPermissions: [
      { permission: 'settlements.read', defaultScope: 'GLOBAL' },
      { permission: 'settlements.create', defaultScope: 'GLOBAL' },
      { permission: 'settlements.update', defaultScope: 'GLOBAL' },
      { permission: 'settlements.approve', defaultScope: 'GLOBAL' },
      { permission: 'settlements.execute', defaultScope: 'GLOBAL' },
      { permission: 'settlements.manage', defaultScope: 'GLOBAL' },
      { permission: 'finance.read', defaultScope: 'GLOBAL' },
      { permission: 'finance.view', defaultScope: 'GLOBAL' },
      { permission: 'finance.create', defaultScope: 'GLOBAL' },
      { permission: 'finance.update', defaultScope: 'GLOBAL' },
      { permission: 'finance.manage', defaultScope: 'GLOBAL' },
      { permission: 'finance.approve', defaultScope: 'GLOBAL' },
      { permission: 'finance.adjust', defaultScope: 'GLOBAL' },
      { permission: 'finance.export', defaultScope: 'GLOBAL' },
      { permission: 'finance.execute', defaultScope: 'GLOBAL' },
      { permission: 'financing.read', defaultScope: 'GLOBAL' },
      { permission: 'financing.view', defaultScope: 'GLOBAL' },
      { permission: 'financing.create', defaultScope: 'GLOBAL' },
      { permission: 'financing.update', defaultScope: 'GLOBAL' },
      { permission: 'financing.manage', defaultScope: 'GLOBAL' },
      { permission: 'financing.approve', defaultScope: 'GLOBAL' },
      { permission: 'financing.review', defaultScope: 'GLOBAL' },
      { permission: 'financing.export', defaultScope: 'GLOBAL' },
      { permission: 'financing.execute', defaultScope: 'GLOBAL' },
      { permission: 'wallets.read', defaultScope: 'GLOBAL' },
      { permission: 'wallets.manage', defaultScope: 'GLOBAL' },
      { permission: 'payments.read', defaultScope: 'GLOBAL' },
      { permission: 'payments.execute', defaultScope: 'GLOBAL' },
      { permission: 'payments.manage', defaultScope: 'GLOBAL' },
      { permission: 'payments.refund', defaultScope: 'GLOBAL' },
      { permission: 'procurement_tickets.read', defaultScope: 'GLOBAL' },
      { permission: 'tickets.read', defaultScope: 'GLOBAL' },
      { permission: 'tickets.create', defaultScope: 'GLOBAL' },
      { permission: 'tickets.update', defaultScope: 'GLOBAL' },
      { permission: 'tickets.escalate', defaultScope: 'GLOBAL' },
      { permission: 'tickets.resolve', defaultScope: 'GLOBAL' },
      { permission: 'documents.read', defaultScope: 'GLOBAL' },
      { permission: 'documents.view', defaultScope: 'GLOBAL' },
      { permission: 'documents.create', defaultScope: 'GLOBAL' },
      { permission: 'documents.verify', defaultScope: 'GLOBAL' },
      { permission: 'documents.download', defaultScope: 'GLOBAL' },
      { permission: 'compliance.read', defaultScope: 'GLOBAL' },
      { permission: 'compliance.view', defaultScope: 'GLOBAL' },
      { permission: 'approvals.read', defaultScope: 'GLOBAL' },
      { permission: 'approvals.view', defaultScope: 'GLOBAL' },
      { permission: 'approvals.approve', defaultScope: 'GLOBAL' },
      { permission: 'approvals.reject', defaultScope: 'GLOBAL' },
      { permission: 'approvals.review', defaultScope: 'GLOBAL' },
      { permission: 'reports.read', defaultScope: 'GLOBAL' },
      { permission: 'reports.view', defaultScope: 'GLOBAL' },
      { permission: 'reports.export', defaultScope: 'GLOBAL' },
      { permission: 'analytics.read', defaultScope: 'GLOBAL' },
      { permission: 'analytics.view', defaultScope: 'GLOBAL' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' },
      { permission: 'audits.read', defaultScope: 'GLOBAL' },
      { permission: 'audits.view', defaultScope: 'GLOBAL' },
      { permission: 'audits.export', defaultScope: 'GLOBAL' },
      { permission: 'settings.read', defaultScope: 'GLOBAL' },
      { permission: 'settings.view', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.read', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.view', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.update', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.approve', defaultScope: 'GLOBAL' },
      { permission: 'integrations.read', defaultScope: 'GLOBAL' },
      { permission: 'integrations.view', defaultScope: 'GLOBAL' },
      { permission: 'jobs.read', defaultScope: 'GLOBAL' },
      { permission: 'jobs.view', defaultScope: 'GLOBAL' },
      { permission: 'workflows.read', defaultScope: 'GLOBAL' },
      { permission: 'workflows.view', defaultScope: 'GLOBAL' },
      { permission: 'backups.read', defaultScope: 'GLOBAL' },
      { permission: 'backups.view', defaultScope: 'GLOBAL' }
    ]
  },
  CUSTOMER_CARE: {
    roleCode: 'CUSTOMER_CARE',
    roleName: 'Customer Care',
    description: 'Supports users and resolves issues',
    defaultPermissions: [
      { permission: 'users.read', defaultScope: 'GLOBAL' },
      { permission: 'organizations.read', defaultScope: 'GLOBAL' },
      { permission: 'orders.read', defaultScope: 'GLOBAL' },
      { permission: 'orders.update', defaultScope: 'GLOBAL' },
      { permission: 'payments.read', defaultScope: 'GLOBAL' },
      { permission: 'finance.read', defaultScope: 'GLOBAL' },
      { permission: 'tickets.read', defaultScope: 'GLOBAL' },
      { permission: 'tickets.create', defaultScope: 'GLOBAL' },
      { permission: 'tickets.update', defaultScope: 'GLOBAL' },
      { permission: 'tickets.manage', defaultScope: 'GLOBAL' },
      { permission: 'tickets.assign', defaultScope: 'GLOBAL' },
      { permission: 'tickets.resolve', defaultScope: 'GLOBAL' },
      { permission: 'tickets.escalate', defaultScope: 'GLOBAL' },
      { permission: 'tickets.view', defaultScope: 'GLOBAL' },
      { permission: 'documents.read', defaultScope: 'GLOBAL' },
      { permission: 'documents.view', defaultScope: 'GLOBAL' },
      { permission: 'documents.download', defaultScope: 'GLOBAL' },
      { permission: 'compliance.read', defaultScope: 'GLOBAL' },
      { permission: 'compliance.view', defaultScope: 'GLOBAL' },
      { permission: 'approvals.read', defaultScope: 'GLOBAL' },
      { permission: 'approvals.create', defaultScope: 'GLOBAL' },
      { permission: 'approvals.view', defaultScope: 'GLOBAL' },
      { permission: 'reports.read', defaultScope: 'GLOBAL' },
      { permission: 'reports.view', defaultScope: 'GLOBAL' },
      { permission: 'analytics.read', defaultScope: 'GLOBAL' },
      { permission: 'analytics.view', defaultScope: 'GLOBAL' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'communications.read', defaultScope: 'GLOBAL' },
      { permission: 'search.read', defaultScope: 'SELF' },
      { permission: 'audits.read', defaultScope: 'GLOBAL' },
      { permission: 'audits.view', defaultScope: 'GLOBAL' }
    ]
  },
  PROGRAMME_MANAGER: {
    roleCode: 'PROGRAMME_MANAGER',
    roleName: 'Programme Manager',
    description: 'Manages specific agricultural projects',
    defaultPermissions: [
      { permission: 'organizations.read', defaultScope: 'ORGANIZATION' },
      { permission: 'projects.read', defaultScope: 'ORGANIZATION' },
      { permission: 'projects.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'users.read', defaultScope: 'ORGANIZATION' },
      { permission: 'users.create', defaultScope: 'ORGANIZATION' },
      { permission: 'users.update', defaultScope: 'ORGANIZATION' },
      { permission: 'users.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.read', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.create', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.update', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'crop_cycles.read', defaultScope: 'ORGANIZATION' },
      { permission: 'crop_cycles.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'harvests.read', defaultScope: 'ORGANIZATION' },
      { permission: 'harvests.create', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.create', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.read', defaultScope: 'ORGANIZATION' },
      { permission: 'warehouses.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.approve', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'orders.read', defaultScope: 'ORGANIZATION' },
      { permission: 'orders.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'orders.create', defaultScope: 'ORGANIZATION' },
      { permission: 'orders.update', defaultScope: 'ORGANIZATION' },
      { permission: 'payments.read', defaultScope: 'ORGANIZATION' },
      { permission: 'payments.create', defaultScope: 'ORGANIZATION' },
      { permission: 'payments.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'settlements.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.export', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.read', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.view', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.create', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.update', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.review', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.create', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.update', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.escalate', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.view', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.create', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.download', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.verify', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.review', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.review', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.read', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.view', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.create', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.approve', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.reject', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.review', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.read', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.view', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.export', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.schedule', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.view', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'communications.read', defaultScope: 'ORGANIZATION' },
      { permission: 'search.read', defaultScope: 'SELF' },
      { permission: 'audits.read', defaultScope: 'ORGANIZATION' },
      { permission: 'audits.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.read', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.update', defaultScope: 'ORGANIZATION' },
      { permission: 'business_rules.read', defaultScope: 'ORGANIZATION' },
      { permission: 'business_rules.view', defaultScope: 'ORGANIZATION' },
      { permission: 'jobs.read', defaultScope: 'ORGANIZATION' },
      { permission: 'jobs.view', defaultScope: 'ORGANIZATION' },
      { permission: 'workflows.read', defaultScope: 'ORGANIZATION' },
      { permission: 'workflows.view', defaultScope: 'ORGANIZATION' },
      { permission: 'workflows.execute', defaultScope: 'ORGANIZATION' }
    ]
  },
  WAREHOUSEMAN: {
    roleCode: 'WAREHOUSEMAN',
    roleName: 'Warehouse Manager',
    description: 'Manages inventory and warehouse operations',
    defaultPermissions: [
      { permission: 'warehouses.read', defaultScope: 'ORGANIZATION' },
      { permission: 'warehouses.create', defaultScope: 'ORGANIZATION' },
      { permission: 'warehouses.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.manage', defaultScope: 'ORGANIZATION' },   // reserve / allocate / release
      { permission: 'inventory.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.create', defaultScope: 'ORGANIZATION' },   // receive
      { permission: 'orders.read', defaultScope: 'ORGANIZATION' },
      { permission: 'orders.update', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.execute', defaultScope: 'ORGANIZATION' },  // move / pick / pack / dispatch
      { permission: 'inventory.update', defaultScope: 'ORGANIZATION' },   // count / hold / adjustment request
      { permission: 'inventory.approve', defaultScope: 'ORGANIZATION' },  // adjustments, quarantine release, over-receipt
      { permission: 'commodity_lots.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'procurement_tickets.approve', defaultScope: 'ORGANIZATION' }, // intake stored
      { permission: 'quality.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.create', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.update', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.approve', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.create', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.update', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.execute', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.create', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.update', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.view', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.create', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.download', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.read', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.create', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.approve', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.reject', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.view', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  WAREHOUSE_OPERATOR: {
    roleCode: 'WAREHOUSE_OPERATOR',
    roleName: 'Warehouse Staff',
    description: 'Receives, moves, picks, packs, dispatches and counts stock. No approval rights.',
    defaultPermissions: [
      { permission: 'warehouses.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.create', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.execute', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.update', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.create', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.update', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.execute', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.create', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.update', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  FIELD_OFFICER: {
    roleCode: 'FIELD_OFFICER',
    roleName: 'Field Officer',
    description: 'Registers farmers and captures harvest/field data',
    defaultPermissions: [
      { permission: 'projects.read', defaultScope: 'ORGANIZATION' },
      { permission: 'users.read', defaultScope: 'ORGANIZATION' },
      { permission: 'users.create', defaultScope: 'ORGANIZATION' }, // Can register farmers
      { permission: 'users.update', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.read', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.create', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.update', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'crop_cycles.read', defaultScope: 'ORGANIZATION' },
      { permission: 'crop_cycles.manage', defaultScope: 'ASSIGNED' },
      { permission: 'harvests.read', defaultScope: 'ORGANIZATION' },
      { permission: 'harvests.create', defaultScope: 'ASSIGNED' },
      { permission: 'quality.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.create', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.update', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.create', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.update', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.view', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.create', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.download', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.verify', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.review', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.read', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.create', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.approve', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.reject', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.review', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.view', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.read', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.view', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  FARMER: {
    roleCode: 'FARMER',
    roleName: 'Farmer',
    description: 'Primary agricultural producer',
    defaultPermissions: [
      { permission: 'users.read', defaultScope: 'SELF' },
      { permission: 'users.update', defaultScope: 'SELF' },
      { permission: 'farms.read', defaultScope: 'SELF' },
      { permission: 'farms.update', defaultScope: 'SELF' },
      { permission: 'crop_cycles.read', defaultScope: 'SELF' },
      { permission: 'harvests.read', defaultScope: 'SELF' },
      { permission: 'wallets.read', defaultScope: 'SELF' },
      { permission: 'procurement_tickets.read', defaultScope: 'SELF' },
      { permission: 'logistics.read', defaultScope: 'SELF' },
      { permission: 'payments.read', defaultScope: 'SELF' },
      { permission: 'settlements.read', defaultScope: 'SELF' },
      { permission: 'finance.read', defaultScope: 'SELF' },
      { permission: 'finance.view', defaultScope: 'SELF' },
      { permission: 'financing.read', defaultScope: 'SELF' },
      { permission: 'financing.view', defaultScope: 'SELF' },
      { permission: 'financing.create', defaultScope: 'SELF' },
      { permission: 'financing.update', defaultScope: 'SELF' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'documents.read', defaultScope: 'SELF' },
      { permission: 'documents.view', defaultScope: 'SELF' },
      { permission: 'documents.create', defaultScope: 'SELF' },
      { permission: 'documents.download', defaultScope: 'SELF' },
      { permission: 'compliance.read', defaultScope: 'SELF' },
      { permission: 'compliance.view', defaultScope: 'SELF' },
      { permission: 'approvals.read', defaultScope: 'SELF' },
      { permission: 'approvals.create', defaultScope: 'SELF' },
      { permission: 'approvals.view', defaultScope: 'SELF' },
      { permission: 'reports.read', defaultScope: 'SELF' },
      { permission: 'reports.view', defaultScope: 'SELF' },
      { permission: 'analytics.read', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' },
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'marketplace_listings.create', defaultScope: 'SELF' },
      { permission: 'marketplace_listings.manage', defaultScope: 'SELF' },
      { permission: 'orders.read', defaultScope: 'SELF' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'orders.update', defaultScope: 'SELF' }
    ]
  },
  AGGREGATOR: {
    roleCode: 'AGGREGATOR',
    roleName: 'Aggregator',
    description: 'Aggregates produce from multiple farmers',
    defaultPermissions: [
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'marketplace_listings.create', defaultScope: 'SELF' },
      { permission: 'marketplace_listings.manage', defaultScope: 'SELF' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'orders.read', defaultScope: 'SELF' },
      { permission: 'orders.update', defaultScope: 'SELF' },
      { permission: 'payments.create', defaultScope: 'SELF' },
      { permission: 'users.read', defaultScope: 'ORGANIZATION' },
      { permission: 'procurement_tickets.create', defaultScope: 'SELF' },
      { permission: 'procurement_tickets.read', defaultScope: 'SELF' },
      { permission: 'wallets.read', defaultScope: 'SELF' },
      { permission: 'logistics.read', defaultScope: 'SELF' },
      { permission: 'payments.read', defaultScope: 'SELF' },
      { permission: 'settlements.read', defaultScope: 'SELF' },
      { permission: 'finance.read', defaultScope: 'SELF' },
      { permission: 'finance.view', defaultScope: 'SELF' },
      { permission: 'financing.read', defaultScope: 'SELF' },
      { permission: 'financing.view', defaultScope: 'SELF' },
      { permission: 'financing.create', defaultScope: 'SELF' },
      { permission: 'financing.update', defaultScope: 'SELF' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'documents.read', defaultScope: 'SELF' },
      { permission: 'documents.view', defaultScope: 'SELF' },
      { permission: 'documents.create', defaultScope: 'SELF' },
      { permission: 'documents.download', defaultScope: 'SELF' },
      { permission: 'compliance.read', defaultScope: 'SELF' },
      { permission: 'compliance.view', defaultScope: 'SELF' },
      { permission: 'approvals.read', defaultScope: 'SELF' },
      { permission: 'approvals.create', defaultScope: 'SELF' },
      { permission: 'approvals.view', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  BUYER: {
    roleCode: 'BUYER',
    roleName: 'Buyer',
    description: 'Purchases commodities on the marketplace',
    defaultPermissions: [
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'orders.read', defaultScope: 'SELF' },
      { permission: 'orders.update', defaultScope: 'SELF' },
      { permission: 'contracts.read', defaultScope: 'SELF' },
      { permission: 'logistics.read', defaultScope: 'SELF' },
      { permission: 'quality.read', defaultScope: 'GLOBAL' },
      { permission: 'inventory.manage', defaultScope: 'GLOBAL' },
      { permission: 'payments.create', defaultScope: 'SELF' },
      { permission: 'payments.read', defaultScope: 'SELF' },
      { permission: 'settlements.read', defaultScope: 'SELF' },
      { permission: 'finance.read', defaultScope: 'SELF' },
      { permission: 'finance.view', defaultScope: 'SELF' },
      { permission: 'financing.read', defaultScope: 'SELF' },
      { permission: 'financing.view', defaultScope: 'SELF' },
      { permission: 'financing.create', defaultScope: 'SELF' },
      { permission: 'financing.update', defaultScope: 'SELF' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'documents.read', defaultScope: 'SELF' },
      { permission: 'documents.view', defaultScope: 'SELF' },
      { permission: 'documents.create', defaultScope: 'SELF' },
      { permission: 'documents.download', defaultScope: 'SELF' },
      { permission: 'compliance.read', defaultScope: 'SELF' },
      { permission: 'compliance.view', defaultScope: 'SELF' },
      { permission: 'approvals.read', defaultScope: 'SELF' },
      { permission: 'approvals.create', defaultScope: 'SELF' },
      { permission: 'approvals.view', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  SUPPLIER: {
    roleCode: 'SUPPLIER',
    roleName: 'Supplier',
    description: 'Supplies inputs or general goods',
    defaultPermissions: [
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'marketplace_listings.create', defaultScope: 'SELF' },
      { permission: 'marketplace_listings.manage', defaultScope: 'SELF' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'orders.read', defaultScope: 'SELF' },
      { permission: 'orders.update', defaultScope: 'SELF' },
      { permission: 'logistics.read', defaultScope: 'SELF' },
      { permission: 'logistics.create', defaultScope: 'SELF' },
      { permission: 'logistics.update', defaultScope: 'SELF' },
      { permission: 'logistics.execute', defaultScope: 'SELF' },
      { permission: 'inventory.update', defaultScope: 'GLOBAL' },
      { permission: 'inventory.manage', defaultScope: 'GLOBAL' },
      { permission: 'payments.create', defaultScope: 'SELF' },
      { permission: 'payments.read', defaultScope: 'SELF' },
      { permission: 'settlements.read', defaultScope: 'SELF' },
      { permission: 'finance.read', defaultScope: 'SELF' },
      { permission: 'finance.view', defaultScope: 'SELF' },
      { permission: 'financing.read', defaultScope: 'SELF' },
      { permission: 'financing.view', defaultScope: 'SELF' },
      { permission: 'financing.create', defaultScope: 'SELF' },
      { permission: 'financing.update', defaultScope: 'SELF' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'documents.read', defaultScope: 'SELF' },
      { permission: 'documents.view', defaultScope: 'SELF' },
      { permission: 'documents.create', defaultScope: 'SELF' },
      { permission: 'documents.download', defaultScope: 'SELF' },
      { permission: 'compliance.read', defaultScope: 'SELF' },
      { permission: 'compliance.view', defaultScope: 'SELF' },
      { permission: 'approvals.read', defaultScope: 'SELF' },
      { permission: 'approvals.create', defaultScope: 'SELF' },
      { permission: 'approvals.view', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  VENDOR: {
    roleCode: 'VENDOR' as any,
    roleName: 'Vendor',
    description: 'Vendor supplying agricultural commodities and produce',
    defaultPermissions: [
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'marketplace_listings.create', defaultScope: 'SELF' },
      { permission: 'marketplace_listings.manage', defaultScope: 'SELF' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'orders.read', defaultScope: 'SELF' },
      { permission: 'orders.update', defaultScope: 'SELF' },
      { permission: 'logistics.read', defaultScope: 'SELF' },
      { permission: 'logistics.create', defaultScope: 'SELF' },
      { permission: 'logistics.update', defaultScope: 'SELF' },
      { permission: 'logistics.execute', defaultScope: 'SELF' },
      { permission: 'inventory.update', defaultScope: 'GLOBAL' },
      { permission: 'inventory.manage', defaultScope: 'GLOBAL' },
      { permission: 'payments.create', defaultScope: 'SELF' },
      { permission: 'payments.read', defaultScope: 'SELF' },
      { permission: 'settlements.read', defaultScope: 'SELF' },
      { permission: 'finance.read', defaultScope: 'SELF' },
      { permission: 'finance.view', defaultScope: 'SELF' },
      { permission: 'financing.read', defaultScope: 'SELF' },
      { permission: 'financing.view', defaultScope: 'SELF' },
      { permission: 'financing.create', defaultScope: 'SELF' },
      { permission: 'financing.update', defaultScope: 'SELF' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'documents.read', defaultScope: 'SELF' },
      { permission: 'documents.view', defaultScope: 'SELF' },
      { permission: 'documents.create', defaultScope: 'SELF' },
      { permission: 'documents.download', defaultScope: 'SELF' },
      { permission: 'compliance.read', defaultScope: 'SELF' },
      { permission: 'compliance.view', defaultScope: 'SELF' },
      { permission: 'approvals.read', defaultScope: 'SELF' },
      { permission: 'approvals.create', defaultScope: 'SELF' },
      { permission: 'approvals.view', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  PROCESSOR: {
    roleCode: 'PROCESSOR',
    roleName: 'Processor',
    description: 'Transforms raw commodities',
    defaultPermissions: [
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'logistics.read', defaultScope: 'SELF' },
      { permission: 'inventory.manage', defaultScope: 'GLOBAL' },
      { permission: 'payments.create', defaultScope: 'SELF' },
      { permission: 'payments.read', defaultScope: 'SELF' },
      { permission: 'settlements.read', defaultScope: 'SELF' },
      { permission: 'finance.read', defaultScope: 'SELF' },
      { permission: 'finance.view', defaultScope: 'SELF' },
      { permission: 'financing.read', defaultScope: 'SELF' },
      { permission: 'financing.view', defaultScope: 'SELF' },
      { permission: 'financing.create', defaultScope: 'SELF' },
      { permission: 'financing.update', defaultScope: 'SELF' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'documents.read', defaultScope: 'SELF' },
      { permission: 'documents.view', defaultScope: 'SELF' },
      { permission: 'documents.create', defaultScope: 'SELF' },
      { permission: 'documents.download', defaultScope: 'SELF' },
      { permission: 'compliance.read', defaultScope: 'SELF' },
      { permission: 'compliance.view', defaultScope: 'SELF' },
      { permission: 'approvals.read', defaultScope: 'SELF' },
      { permission: 'approvals.create', defaultScope: 'SELF' },
      { permission: 'approvals.view', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  TRANSPORTER: {
    roleCode: 'TRANSPORTER',
    roleName: 'Transporter',
    description: 'Handles logistics and haulage',
    defaultPermissions: [
      { permission: 'logistics.read', defaultScope: 'SELF' },
      { permission: 'logistics.update', defaultScope: 'SELF' },
      { permission: 'logistics.execute', defaultScope: 'SELF' },
      { permission: 'payments.read', defaultScope: 'SELF' },
      { permission: 'settlements.read', defaultScope: 'SELF' },
      { permission: 'finance.read', defaultScope: 'SELF' },
      { permission: 'finance.view', defaultScope: 'SELF' },
      { permission: 'financing.read', defaultScope: 'SELF' },
      { permission: 'financing.view', defaultScope: 'SELF' },
      { permission: 'financing.create', defaultScope: 'SELF' },
      { permission: 'financing.update', defaultScope: 'SELF' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'documents.read', defaultScope: 'SELF' },
      { permission: 'documents.view', defaultScope: 'SELF' },
      { permission: 'documents.create', defaultScope: 'SELF' },
      { permission: 'documents.download', defaultScope: 'SELF' },
      { permission: 'compliance.read', defaultScope: 'SELF' },
      { permission: 'compliance.view', defaultScope: 'SELF' },
      { permission: 'approvals.read', defaultScope: 'SELF' },
      { permission: 'approvals.create', defaultScope: 'SELF' },
      { permission: 'approvals.view', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  COOPERATIVE: {
    roleCode: 'COOPERATIVE',
    roleName: 'Cooperative',
    description: 'Farmer cooperative organization',
    defaultPermissions: [
      { permission: 'users.read', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.read', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.view', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.create', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.update', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.review', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.create', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.update', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.view', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.create', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.download', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.read', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.create', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.view', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.read', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.view', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.export', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.view', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' },
      { permission: 'audits.read', defaultScope: 'ORGANIZATION' },
      { permission: 'audits.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.read', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.update', defaultScope: 'ORGANIZATION' },
      { permission: 'business_rules.read', defaultScope: 'ORGANIZATION' },
      { permission: 'business_rules.view', defaultScope: 'ORGANIZATION' },
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'orders.read', defaultScope: 'SELF' },
      { permission: 'payments.create', defaultScope: 'ORGANIZATION' },
      { permission: 'payments.read', defaultScope: 'ORGANIZATION' },
      { permission: 'wallets.read', defaultScope: 'ORGANIZATION' }
    ]
  },
  NGO_MANAGER: {
    roleCode: 'NGO_MANAGER',
    roleName: 'NGO Manager',
    description: 'Manages NGO initiatives',
    defaultPermissions: [
      { permission: 'projects.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.read', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.view', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.create', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.update', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.review', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.create', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.update', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.view', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.create', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.download', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.read', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.create', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.view', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' },
      { permission: 'audits.read', defaultScope: 'ORGANIZATION' },
      { permission: 'audits.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.read', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.update', defaultScope: 'ORGANIZATION' },
      { permission: 'business_rules.read', defaultScope: 'ORGANIZATION' },
      { permission: 'business_rules.view', defaultScope: 'ORGANIZATION' }
    ]
  },
  ORGANIZATION_ADMIN: {
    roleCode: 'ORGANIZATION_ADMIN',
    roleName: 'Organization Administrator',
    description: 'Manages a cooperative, agribusiness, or partner organization within organizational boundaries',
    defaultPermissions: [
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'marketplace_listings.create', defaultScope: 'SELF' },
      { permission: 'marketplace_listings.manage', defaultScope: 'SELF' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'organizations.read', defaultScope: 'ORGANIZATION' },
      { permission: 'organizations.update', defaultScope: 'ORGANIZATION' },
      { permission: 'organizations.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'projects.read', defaultScope: 'ORGANIZATION' },
      { permission: 'projects.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'users.read', defaultScope: 'ORGANIZATION' },
      { permission: 'users.create', defaultScope: 'ORGANIZATION' },
      { permission: 'users.update', defaultScope: 'ORGANIZATION' },
      { permission: 'users.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.read', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.create', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.update', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'crop_cycles.read', defaultScope: 'ORGANIZATION' },
      { permission: 'crop_cycles.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'harvests.read', defaultScope: 'ORGANIZATION' },
      { permission: 'harvests.create', defaultScope: 'ORGANIZATION' },
      { permission: 'warehouses.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.read', defaultScope: 'ORGANIZATION' },
      { permission: 'procurement_tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'orders.read', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settlements.read', defaultScope: 'ORGANIZATION' },
      { permission: 'payments.read', defaultScope: 'ORGANIZATION' },
      { permission: 'payments.create', defaultScope: 'ORGANIZATION' },
      { permission: 'payments.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'wallets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'wallets.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.read', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.view', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.create', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.update', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.review', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.create', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.update', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.view', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.create', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.verify', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.download', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.review', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.read', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.view', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.create', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.approve', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.reject', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.review', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.read', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.view', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.export', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.view', defaultScope: 'ORGANIZATION' },
      { permission: 'audits.read', defaultScope: 'ORGANIZATION' },
      { permission: 'audits.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.read', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settings.update', defaultScope: 'ORGANIZATION' },
      { permission: 'business_rules.read', defaultScope: 'ORGANIZATION' },
      { permission: 'business_rules.view', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  PROCUREMENT_OFFICER: {
    roleCode: 'PROCUREMENT_OFFICER',
    roleName: 'Procurement Officer',
    description: 'Manages commodity sourcing, weighbridge intake, and supplier collections',
    defaultPermissions: [
      { permission: 'marketplace_listings.read', defaultScope: 'GLOBAL' },
      { permission: 'projects.read', defaultScope: 'ORGANIZATION' },
      { permission: 'projects.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'users.read', defaultScope: 'ORGANIZATION' },
      { permission: 'procurement_tickets.create', defaultScope: 'SELF' },
      { permission: 'procurement_tickets.read', defaultScope: 'SELF' },
      { permission: 'procurement_tickets.update', defaultScope: 'SELF' },
      { permission: 'procurement_tickets.approve', defaultScope: 'ORGANIZATION' },
      { permission: 'commodity_lots.read', defaultScope: 'ORGANIZATION' },
      { permission: 'commodity_lots.create', defaultScope: 'ORGANIZATION' },
      { permission: 'commodity_lots.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.create', defaultScope: 'ORGANIZATION' },
      { permission: 'warehouses.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.create', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'orders.read', defaultScope: 'SELF' },
      { permission: 'orders.create', defaultScope: 'SELF' },
      { permission: 'orders.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.read', defaultScope: 'SELF' },
      { permission: 'wallets.read', defaultScope: 'SELF' },
      { permission: 'payments.read', defaultScope: 'SELF' },
      { permission: 'payments.create', defaultScope: 'SELF' },
      { permission: 'settlements.read', defaultScope: 'SELF' },
      { permission: 'finance.read', defaultScope: 'SELF' },
      { permission: 'finance.view', defaultScope: 'SELF' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'documents.read', defaultScope: 'SELF' },
      { permission: 'documents.view', defaultScope: 'SELF' },
      { permission: 'documents.create', defaultScope: 'SELF' },
      { permission: 'documents.download', defaultScope: 'SELF' },
      { permission: 'compliance.read', defaultScope: 'SELF' },
      { permission: 'compliance.view', defaultScope: 'SELF' },
      { permission: 'approvals.read', defaultScope: 'SELF' },
      { permission: 'approvals.create', defaultScope: 'SELF' },
      { permission: 'approvals.view', defaultScope: 'SELF' },
      { permission: 'reports.read', defaultScope: 'SELF' },
      { permission: 'reports.view', defaultScope: 'SELF' },
      { permission: 'analytics.read', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  QUALITY_INSPECTOR: {
    roleCode: 'QUALITY_INSPECTOR',
    roleName: 'Quality Inspector',
    description: 'Executes commodity sampling, moisture/grade testing, and quality certification',
    defaultPermissions: [
      { permission: 'quality.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.create', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.update', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.approve', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.manage', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.verify', defaultScope: 'ORGANIZATION' },
      { permission: 'commodity_lots.read', defaultScope: 'ORGANIZATION' },
      { permission: 'warehouses.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.update', defaultScope: 'ORGANIZATION' },
      { permission: 'procurement_tickets.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.view', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.create', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.verify', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.download', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.review', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.read', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.view', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.create', defaultScope: 'ORGANIZATION' },
      { permission: 'approvals.review', defaultScope: 'ORGANIZATION' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'tickets.update', defaultScope: 'SELF' },
      { permission: 'tickets.view', defaultScope: 'SELF' },
      { permission: 'reports.read', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.view', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  COMPLIANCE_OFFICER: {
    roleCode: 'COMPLIANCE_OFFICER',
    roleName: 'Compliance & Audit Officer',
    description: 'Reviews KYC/KYB documents, compliance assessments, approval workflows, and audit trails',
    defaultPermissions: [
      { permission: 'compliance.read', defaultScope: 'GLOBAL' },
      { permission: 'compliance.view', defaultScope: 'GLOBAL' },
      { permission: 'compliance.create', defaultScope: 'GLOBAL' },
      { permission: 'compliance.update', defaultScope: 'GLOBAL' },
      { permission: 'compliance.review', defaultScope: 'GLOBAL' },
      { permission: 'compliance.manage', defaultScope: 'GLOBAL' },
      { permission: 'documents.read', defaultScope: 'GLOBAL' },
      { permission: 'documents.view', defaultScope: 'GLOBAL' },
      { permission: 'documents.verify', defaultScope: 'GLOBAL' },
      { permission: 'documents.review', defaultScope: 'GLOBAL' },
      { permission: 'documents.download', defaultScope: 'GLOBAL' },
      { permission: 'documents.archive', defaultScope: 'GLOBAL' },
      { permission: 'approvals.read', defaultScope: 'GLOBAL' },
      { permission: 'approvals.view', defaultScope: 'GLOBAL' },
      { permission: 'approvals.review', defaultScope: 'GLOBAL' },
      { permission: 'approvals.approve', defaultScope: 'GLOBAL' },
      { permission: 'approvals.reject', defaultScope: 'GLOBAL' },
      { permission: 'audits.read', defaultScope: 'GLOBAL' },
      { permission: 'audits.view', defaultScope: 'GLOBAL' },
      { permission: 'audits.export', defaultScope: 'GLOBAL' },
      { permission: 'security.read', defaultScope: 'GLOBAL' },
      { permission: 'security.view', defaultScope: 'GLOBAL' },
      { permission: 'security.review', defaultScope: 'GLOBAL' },
      { permission: 'reports.read', defaultScope: 'GLOBAL' },
      { permission: 'reports.view', defaultScope: 'GLOBAL' },
      { permission: 'reports.export', defaultScope: 'GLOBAL' },
      { permission: 'analytics.read', defaultScope: 'GLOBAL' },
      { permission: 'analytics.view', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.read', defaultScope: 'GLOBAL' },
      { permission: 'business_rules.view', defaultScope: 'GLOBAL' },
      { permission: 'settings.read', defaultScope: 'GLOBAL' },
      { permission: 'settings.view', defaultScope: 'GLOBAL' },
      { permission: 'tickets.read', defaultScope: 'SELF' },
      { permission: 'tickets.create', defaultScope: 'SELF' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  },
  ANALYST: {
    roleCode: 'ANALYST',
    roleName: 'Executive Analyst',
    description: 'Read-only analytical and intelligence visibility across permitted scopes',
    defaultPermissions: [
      { permission: 'reports.read', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.view', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.export', defaultScope: 'ORGANIZATION' },
      { permission: 'reports.schedule', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'analytics.view', defaultScope: 'ORGANIZATION' },
      { permission: 'intelligence.read', defaultScope: 'ORGANIZATION' },
      { permission: 'farms.read', defaultScope: 'ORGANIZATION' },
      { permission: 'crop_cycles.read', defaultScope: 'ORGANIZATION' },
      { permission: 'harvests.read', defaultScope: 'ORGANIZATION' },
      { permission: 'warehouses.read', defaultScope: 'ORGANIZATION' },
      { permission: 'inventory.read', defaultScope: 'ORGANIZATION' },
      { permission: 'quality.read', defaultScope: 'ORGANIZATION' },
      { permission: 'orders.read', defaultScope: 'ORGANIZATION' },
      { permission: 'logistics.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'finance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'settlements.read', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.read', defaultScope: 'ORGANIZATION' },
      { permission: 'financing.view', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.read', defaultScope: 'ORGANIZATION' },
      { permission: 'documents.view', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.read', defaultScope: 'ORGANIZATION' },
      { permission: 'compliance.view', defaultScope: 'ORGANIZATION' },
      { permission: 'notifications.read', defaultScope: 'SELF' },
      { permission: 'notifications.update', defaultScope: 'SELF' },
      { permission: 'search.read', defaultScope: 'SELF' }
    ]
  }
};

export interface TargetResourceContext {
  targetPartyId?: string;
  targetOrganizationId?: string;
  targetProjectId?: string;
  targetAssignedIds?: string[]; // IDs explicitly assigned to the user
}

export class AuthorizationService {
  private readonly repo: MatipRepository;
  
  constructor(repo: MatipRepository) {
    this.repo = repo;
  }

  /**
   * The Central Authorization Engine.
   * Evaluates if a user (via AuthContext) can perform an Action on a Resource,
   * taking into account their Roles and the Target Scope.
   */
  public can(
    context: AuthorizationContext, 
    action: ActionCode, 
    resource: ResourceCode, 
    targetContext?: TargetResourceContext
  ): AccessDecision {
    const normalizedResource: ResourceCode = resource === 'audit' ? 'audits' : resource;
    const requiredPermission: PermissionString = `${normalizedResource}.${action}`;

    // 1. Super Admin bypass (Global Access)
    if (context.roles.includes('MADOX_ADMIN')) {
      return { allowed: true, evaluatedScope: 'GLOBAL', reason: 'MADOX_ADMIN override' };
    }

    // 2. Universal Self-Service for Personal & Organizational Wallet Operations:
    // Every registered user in the platform has a digital wallet and is authorized to view, fund, and manage their own wallet
    if (
      (resource === 'wallets' || resource === 'payments') &&
      (action === 'read' || action === 'create' || action === 'view' || action === 'update')
    ) {
      const isSelf = !targetContext?.targetPartyId || targetContext.targetPartyId === context.partyId;
      const org = context.organizationId ? this.repo.getOrganization(context.organizationId) : undefined;
      const isOwnOrg = org && (org.partyId === targetContext?.targetPartyId || org.organizationId === targetContext?.targetPartyId);
      if (isSelf || isOwnOrg) {
        return { allowed: true, evaluatedScope: isOwnOrg ? 'ORGANIZATION' : 'SELF', reason: 'Universal self-wallet authorization' };
      }
    }

    // 3. Iterate through user's roles to find the permission and check scopes
    let allowedByScope: PermissionScope | undefined;
    let fallbackReason = 'Missing required permission';

    for (const roleCode of context.roles) {
      const roleDef = ROLE_REGISTRY[roleCode];
      if (!roleDef) continue;

      const permBinding = roleDef.defaultPermissions.find(p => p.permission === requiredPermission);
      if (!permBinding) continue;
      
      const allowedScope = permBinding.defaultScope;

      // 3. Evaluate Scope constraints against the Target Context for this role's scope
      if (allowedScope === 'GLOBAL') {
        allowedByScope = 'GLOBAL';
        break;
      }

      if (allowedScope === 'SELF') {
        const isSelfParty = context.partyId === targetContext?.targetPartyId;
        const org = context.organizationId ? this.repo.getOrganization(context.organizationId) : undefined;
        const isOwnOrgParty = org && (org.partyId === targetContext?.targetPartyId || org.organizationId === targetContext?.targetPartyId);
        if (!targetContext?.targetPartyId) {
          fallbackReason = `SELF scope requires targetPartyId for evaluation`;
        } else if (isSelfParty || isOwnOrgParty) {
          allowedByScope = 'SELF';
          break;
        } else {
          fallbackReason = `SELF scope violation: User partyId ${context.partyId} != Target ${targetContext.targetPartyId}`;
        }
      }

      if (allowedScope === 'ORGANIZATION') {
        if (!context.organizationId) {
          fallbackReason = `User has no organization context for ORGANIZATION scoped permission`;
        } else if (!targetContext?.targetOrganizationId) {
          // SECURITY: ORGANIZATION scope must be positively evaluated against a concrete target;
          // omitting the target must not silently grant access.
          fallbackReason = `ORGANIZATION scope requires targetOrganizationId for evaluation`;
        } else if (context.organizationId === targetContext.targetOrganizationId) {
          allowedByScope = 'ORGANIZATION';
          break;
        } else {
          fallbackReason = `ORGANIZATION scope violation`;
        }
      }

      if (allowedScope === 'PROJECT') {
         if (!context.projectId) {
           fallbackReason = 'No project context';
         } else if (context.projectId === targetContext?.targetProjectId) {
           allowedByScope = 'PROJECT';
           break;
         } else {
           fallbackReason = 'PROJECT scope violation';
         }
      }

      if (allowedScope === 'ASSIGNED') {
        // SECURITY: ASSIGNED scope only grants access when the target explicitly lists this user.
        const assignedIds = targetContext?.targetAssignedIds || [];
        if (!targetContext || !Array.isArray(assignedIds) || assignedIds.length === 0) {
          fallbackReason = `ASSIGNED scope requires targetAssignedIds for evaluation`;
        } else if (assignedIds.includes(context.userId) || assignedIds.includes(context.partyId)) {
          allowedByScope = 'ASSIGNED';
          break;
        } else {
          fallbackReason = `ASSIGNED scope violation: target is not assigned to the user`;
        }
      }
    }

    if (allowedByScope) {
      return { allowed: true, evaluatedScope: allowedByScope };
    }

    return { allowed: false, reason: fallbackReason };

  }

  /**
   * Helper to strictly enforce permissions, throwing an error if denied.
   */
  public enforce(
    context: AuthorizationContext, 
    action: ActionCode, 
    resource: ResourceCode, 
    targetContext?: TargetResourceContext
  ): void {
    const decision = this.can(context, action, resource, targetContext);
    
    // Audit the check (especially failures)
    if (!decision.allowed) {
      this.repo.recordAudit('AUTH_DENIED', context.userId, {
        action,
        resource,
        roles: context.roles,
        partyId: context.partyId,
        organizationId: context.organizationId,
        projectId: context.projectId,
        targetOrganizationId: targetContext?.targetOrganizationId,
        targetProjectId: targetContext?.targetProjectId,
        targetPartyId: targetContext?.targetPartyId,
        reason: decision.reason
      });
      throw new Error(`Access Denied: ${decision.reason}`);
    }
  }

  /**
   * Converts an AuthContext to AuthorizationContext
   */
  public buildContext(userId: string, partyId: string, roles: RoleCode[], organizationId?: string): AuthorizationContext {
    return {
      userId,
      partyId,
      roles,
      organizationId
    };
  }
}
