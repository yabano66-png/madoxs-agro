/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Application Shell & Navigation System
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * - Enterprise responsive sidebar with role-aware navigation
 * - Sticky top bar with global search, notifications & profile
 * - Breadcrumb hierarchy & page header
 * - Mobile responsive drawer toggle
 */

import { renderIcon, type IconName } from '../icons.ts';
import { getMadoxThemeCss } from '../theme-css.ts';
import type { RoleCode } from '../../types/entities.ts';
import type { PermissionString } from '../../types/authorization.ts';
import { ROLE_REGISTRY } from '../../services/authorization-service.ts';
import { getMadoxI18nScript } from '../i18n.ts';
import { getStaffRoleInfo } from '../../types/auth-profile-dashboard.ts';
export { getStaffRoleInfo };

export function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getIcon(name: string, size = 16): string {
  const iconMap: Record<string, IconName> = {
    'Sprout': 'leaf',
    'layers': 'scale',
    'briefcase': 'building',
    'shopping-cart': 'credit-card',
    'shopping-bag': 'credit-card',
    'tag': 'dollar-sign',
    'landmark': 'building',
    'headset': 'phone',
    'file-check': 'shield-check',
    'bar-chart-3': 'chart-bar',
    'compass': 'search',
    'clock': 'calendar',
    'grid': 'chart-bar',
    'cpu': 'settings',
    'shield': 'shield-check',
    'megaphone': 'bell'
  };
  const resolved = (iconMap[name] || name) as IconName;
  return renderIcon(resolved, { size });
}

export interface NavItemConfig {
  id: string;
  label: string;
  url: string;
  icon: IconName;
  badge?: string | number;
  permissions?: PermissionString[];
  allowedRoles?: RoleCode[];
}

export interface NavGroupConfig {
  title: string;
  items: NavItemConfig[];
}

export interface BreadcrumbItem {
  label: string;
  url?: string;
}

export interface AppShellProps {
  title: string;
  description?: string;
  subtitle?: string;
  breadcrumbs?: Array<BreadcrumbItem | string>;
  actions?: string;
  activeNavId?: string;
  userRole?: string;
  user?: {
    fullName?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    roles?: RoleCode[];
    activeRole?: string;
    role?: string;
    partyId?: string;
    organizationName?: string;
    unreadNotificationsCount?: number;
    accountType?: string;
    identityVerification?: any;
  };
  content?: string;
  contentHtml?: string;
}

export const VENDOR_NAVIGATION_ITEMS: NavItemConfig[] = [
  { id: 'marketplace', label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
  { id: 'vendor_inputs', label: 'My Inputs', url: '/vendor-workspace?tab=inputs', icon: 'leaf' },
  { id: 'vendor_farmer_orders', label: 'Customer Order', url: '/vendor-workspace?tab=customer-orders', icon: 'shopping-bag' },
  { id: 'vendor_help_orders', label: 'Help Orders', url: '/vendor-workspace?tab=help-orders', icon: 'phone' },
  { id: 'vendor_subscription', label: 'Subscription', url: '/vendor-workspace?tab=subscription', icon: 'credit-card' },
  { id: 'vendor_reports', label: 'Reports', url: '/vendor-workspace?tab=reports', icon: 'file-text' },
  { id: 'wallet', label: 'Wallet', url: '/vendor-workspace?tab=wallet', icon: 'dollar-sign' },
  { id: 'vendor_farmers', label: 'Farmers', url: '/vendor-workspace?tab=farmers', icon: 'users' },
  { id: 'financing', label: 'Capital & Grants', url: '/financing', icon: 'trending-up' },
  { id: 'chat', label: 'Customer Support', url: '/chat', icon: 'phone' },
  { id: 'profile', label: 'My Profile & Settings', url: '/profile', icon: 'user' }
];

export const PERSONAL_NAVIGATION_ITEMS: NavItemConfig[] = [
  { id: 'marketplace', label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
  { id: 'personal_dashboard', label: 'Personal Account Dashboard', url: '/buyer-workspace?tab=dashboard', icon: 'chart-bar' },
  { id: 'personal_orders', label: 'Orders', url: '/buyer-workspace?tab=orders', icon: 'shopping-bag' },
  { id: 'personal_transactions', label: 'Transaction History', url: '/buyer-workspace?tab=transactions', icon: 'file-text' },
  { id: 'wallet', label: 'Wallet', url: '/buyer-workspace?tab=wallet', icon: 'dollar-sign' },
  { id: 'financing', label: 'Capital and Grant', url: '/financing', icon: 'trending-up' },
  { id: 'chat', label: 'Customer Support', url: '/chat', icon: 'phone' }
];

export const ORGANIZATION_NAVIGATION_ITEMS: NavItemConfig[] = [
  { id: 'marketplace', label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
  { id: 'org_inputs', label: 'My Inputs', url: '/organization?tab=inputs', icon: 'leaf' },
  { id: 'org_customer_orders', label: 'Customer Order', url: '/organization?tab=customer-orders', icon: 'shopping-bag' },
  { id: 'org_help_orders', label: 'Help Orders', url: '/organization?tab=help-orders', icon: 'phone' },
  { id: 'org_subscription', label: 'Subscription', url: '/organization?tab=subscription', icon: 'credit-card' },
  { id: 'org_reports', label: 'Reports', url: '/organization?tab=reports', icon: 'file-text' },
  { id: 'wallet', label: 'Wallet', url: '/organization?tab=wallet', icon: 'dollar-sign' },
  { id: 'org_farmers', label: 'Farmers', url: '/organization?tab=farmers', icon: 'users' },
  { id: 'financing', label: 'Capital & Grants', url: '/financing', icon: 'trending-up' },
  { id: 'chat', label: 'Customer Support', url: '/chat', icon: 'phone' }
];

/**
 * Master Enterprise Navigation Map across all Madox modules.
 * Strictly maps each workspace to its real route and permitted roles.
 */
export const MADOX_NAVIGATION_GROUPS: NavGroupConfig[] = [
  {
    title: 'Command Center',
    items: [
      { id: 'marketplace', label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
      { id: 'dashboard', label: 'Super Admin Dashboard', url: '/admin', icon: 'chart-bar', allowedRoles: ['MADOX_ADMIN'] },
      { id: 'search', label: 'Global Search & Discovery', url: '/search', icon: 'search' },
      { id: 'notifications', label: 'Notification Center', url: '/notifications', icon: 'bell' },
      { id: 'wallet', label: 'Digital Wallet', url: '/wallet', icon: 'dollar-sign' },
      { id: 'chat', label: 'Customer Support', url: '/chat', icon: 'phone' },
      { id: 'profile', label: 'My Profile & Settings', url: '/profile', icon: 'user' }
    ]
  },
  {
    title: 'Farms & Production',
    items: [
      { id: 'farms', label: 'Farms & Land Registry', url: '/farms', icon: 'map', allowedRoles: ['MADOX_ADMIN', 'FARMER', 'FIELD_OFFICER', 'ORGANIZATION_ADMIN'] },
      { id: 'production', label: 'Crop Cycles & Yields', url: '/production', icon: 'leaf', allowedRoles: ['MADOX_ADMIN', 'FARMER', 'FIELD_OFFICER', 'ORGANIZATION_ADMIN'] }
    ]
  },
  {
    title: 'Accounts & Staff Governance',
    items: [
      { id: 'admin_users', label: 'User Directory & Staff Roles', url: '/admin/users', icon: 'users', allowedRoles: ['MADOX_ADMIN'] },
      { id: 'admin_slideshow', label: 'Auth Slideshow Manager', url: '/admin/slideshow', icon: 'image', allowedRoles: ['MADOX_ADMIN'] },
      { id: 'admin_settings', label: 'System Settings & Config', url: '/admin/settings', icon: 'settings', allowedRoles: ['MADOX_ADMIN'] },
      { id: 'admin_backups', label: 'Backups & Disaster Recovery', url: '/admin/backups', icon: 'database', allowedRoles: ['MADOX_ADMIN'] },
      { id: 'organizations', label: 'Organizations & Partners', url: '/organizations', icon: 'building', allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'PROGRAMME_MANAGER', 'NGO_MANAGER'] },
      { id: 'participants', label: 'Registered Farmers', url: '/participants', icon: 'users', allowedRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'PROGRAMME_MANAGER', 'NGO_MANAGER', 'FIELD_OFFICER'] }
    ]
  },
  {
    title: 'Marketplace & Supply Chain',
    items: [
      { id: 'orders', label: 'Orders & Fulfillment', url: '/orders', icon: 'credit-card', allowedRoles: ['MADOX_ADMIN', 'BUYER', 'PROCESSOR', 'SUPPLIER', 'WAREHOUSEMAN', 'TRANSPORTER', 'CUSTOMER_CARE', 'PROGRAMME_MANAGER', 'ORGANIZATION_ADMIN'] },
      { id: 'warehouse', label: 'Warehouses & Silos', url: '/warehouse', icon: 'warehouse', allowedRoles: ['MADOX_ADMIN', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'PROGRAMME_MANAGER', 'ORGANIZATION_ADMIN', 'QUALITY_INSPECTOR'] },
      { id: 'quality', label: 'Quality Inspections', url: '/quality', icon: 'shield-check', allowedRoles: ['MADOX_ADMIN', 'QUALITY_INSPECTOR', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'FIELD_OFFICER', 'BUYER', 'PROCUREMENT_OFFICER', 'PROGRAMME_MANAGER', 'COMPLIANCE_OFFICER'] },
      { id: 'logistics', label: 'Logistics & Haulage', url: '/logistics', icon: 'truck', allowedRoles: ['MADOX_ADMIN', 'TRANSPORTER', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'BUYER', 'SUPPLIER', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'PROGRAMME_MANAGER'] }
    ]
  },
  {
    title: 'Finance & Capital',
    items: [
      { id: 'settlement', label: 'Settlement & Reconciliation', url: '/settlements', icon: 'credit-card', allowedRoles: ['MADOX_ADMIN', 'FINANCIER'] },
      { id: 'payments', label: 'Payments & Escrow', url: '/payments', icon: 'credit-card', allowedRoles: ['MADOX_ADMIN', 'FINANCIER', 'BUYER', 'PROCESSOR', 'SUPPLIER', 'FARMER', 'CUSTOMER_CARE'] },
      { id: 'financing', label: 'Capital & Grants', url: '/financing', icon: 'trending-up' }
    ]
  },
  {
    title: 'Customer Care & Audit',
    items: [
      { id: 'support_queue', label: 'Support & Helpdesk Queue', url: '/support/workspace', icon: 'phone', allowedRoles: ['MADOX_ADMIN', 'CUSTOMER_CARE', 'FINANCIER'] },
      { id: 'admin_audit', label: 'Cryptographic Audit Trail', url: '/admin/audit', icon: 'shield-check', allowedRoles: ['MADOX_ADMIN', 'COMPLIANCE_OFFICER'] }
    ]
  }
];

export function renderAppShell(
  propsOrActiveId: AppShellProps | string,
  contentArg?: string,
  userArg?: AppShellProps['user']
): string {
  const rawProps: any =
    typeof propsOrActiveId === 'string'
      ? {
          title: propsOrActiveId.replace(/[-_]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
          activeNavId: propsOrActiveId,
          content: contentArg || '',
          user: userArg
        }
      : propsOrActiveId;

  const props: AppShellProps = {
    ...rawProps,
    title: rawProps.title || rawProps.pageTitle || 'Enterprise Workspace'
  };

  const activeId = props.activeNavId || 'dashboard';
  const rawUser = props.user || ({} as any);
  const resolvedRoles: RoleCode[] = Array.isArray(rawUser.roles) && rawUser.roles.length > 0
    ? rawUser.roles
    : (props.userRole ? [props.userRole as RoleCode] : (rawUser.activeRole ? [rawUser.activeRole as RoleCode] : (rawUser.role ? [rawUser.role as RoleCode] : ['FARMER'])));

  const activeRoleLabel = (rawUser.activeRole && resolvedRoles.includes(rawUser.activeRole as RoleCode))
    ? rawUser.activeRole
    : (props.userRole || rawUser.role || resolvedRoles[0] || 'FARMER');

  const displayName =
    rawUser.fullName ||
    `${rawUser.firstName || ''} ${rawUser.lastName || ''}`.trim() ||
    'Platform Participant';

  const userInitials = displayName
    .split(' ')
    .filter(Boolean)
    .map((p: string) => p[0])
    .join('')
    .substring(0, 2)
    .toUpperCase() || 'MP';

  // Filter navigation strictly by active role (or assigned roles)
  const navEvalRoles: RoleCode[] = activeRoleLabel
    ? [activeRoleLabel as RoleCode]
    : resolvedRoles;
  const isSuperAdmin = navEvalRoles.includes('MADOX_ADMIN');

  // Authoritatively resolve account type so non-admin users always preserve their account sidebar
  const resolvedAccountType = rawUser.accountType || (
    resolvedRoles.includes('ORGANIZATION_ADMIN') || resolvedRoles.includes('COOPERATIVE') || resolvedRoles.includes('PROGRAMME_MANAGER') || resolvedRoles.includes('NGO_MANAGER')
      ? 'ORGANIZATION'
      : (resolvedRoles.includes('SUPPLIER') ? 'VENDOR' : (rawUser.accountType || ''))
  );

  const isOrganizationSidebar = !isSuperAdmin && (
    resolvedAccountType === 'ORGANIZATION' ||
    ['ORGANIZATION_ADMIN', 'COOPERATIVE', 'PROGRAMME_MANAGER', 'NGO_MANAGER'].includes(activeRoleLabel) ||
    activeId.startsWith('org_') ||
    activeId === 'organization' ||
    activeId === 'admin_orgs'
  );

  const isVendorSidebar = !isSuperAdmin && !isOrganizationSidebar && (
    resolvedAccountType === 'VENDOR' ||
    activeRoleLabel === 'SUPPLIER' ||
    activeId.startsWith('vendor_')
  );

  const isFarmer = resolvedAccountType === 'FARMER' || activeRoleLabel === 'FARMER' || resolvedRoles.includes('FARMER') || rawUser.accountType === 'FARMER';

  const isPersonalSidebar = !isSuperAdmin && !isOrganizationSidebar && !isVendorSidebar && (
    resolvedAccountType === 'PERSONAL' ||
    resolvedAccountType === 'FARMER' ||
    activeRoleLabel === 'BUYER' ||
    activeRoleLabel === 'FARMER' ||
    activeId.startsWith('personal_') ||
    activeId === 'farm_verification' ||
    activeId === 'apply_vendor'
  );

  const vendorPromoPolicy = (rawUser as any).subscriptionPolicy || {};
  const promoEnabled = vendorPromoPolicy.freePromotionEnabled !== undefined ? Boolean(vendorPromoPolicy.freePromotionEnabled) : true;
  const promoEndDate = vendorPromoPolicy.freePromotionEndDate || '1/13/2027';

  let navGroupsMarkup = '';
  if (isPersonalSidebar) {
    const staffInfo = getStaffRoleInfo(rawUser);
    const navItems = PERSONAL_NAVIGATION_ITEMS.map(item => {
      if (item.id === 'personal_dashboard') {
        return {
          ...item,
          label: isFarmer ? 'Farmer Personal Account' : 'Buyer Personal Account'
        };
      }
      return item;
    });

    if (staffInfo) {
      navItems.push({
        id: 'staff_role',
        label: 'Staff Role',
        url: '/buyer-workspace?tab=staff-role',
        icon: (staffInfo.icon as any) || 'briefcase'
      });
    }

    if (isFarmer) {
      navItems.push({
        id: 'apply_vendor',
        label: 'Apply to Become a Vendor',
        url: '/apply-vendor',
        icon: 'award'
      });
      navItems.push({
        id: 'farm_verification',
        label: 'Farm Verification',
        url: '/farm-verification',
        icon: 'shield-check'
      });
    }

    navGroupsMarkup = `
      <div class="mx-nav-group">
        ${navItems.map(item => {
          const isActive = item.id === activeId ||
            (item.id === 'apply_vendor' && (activeId === 'apply_vendor' || activeId === 'apply-vendor' || activeId === 'vendor_verification')) ||
            (item.id === 'farm_verification' && (activeId === 'farm_verification' || activeId === 'farm-verification')) ||
            (item.id === 'staff_role' && (activeId === 'staff_role' || activeId === 'staff-role')) ||
            (item.id === 'profile' && (activeId === 'profile' || activeId === 'settings')) ||
            (item.id === 'personal_dashboard' && (activeId === 'buyer_workspace' || activeId === 'dashboard' || activeId === 'personal_dashboard')) ||
            (item.id === 'marketplace' && activeId === 'marketplace') ||
            (item.id === 'personal_orders' && activeId === 'orders') ||
            (item.id === 'personal_transactions' && activeId === 'transactions') ||
            (item.id === 'wallet' && activeId === 'wallet') ||
            (item.id === 'financing' && activeId === 'financing') ||
            (item.id === 'chat' && (activeId === 'chat' || activeId === 'ask_ai'));
          const badge = item.badge !== undefined ? `<span class="mx-nav-badge">${item.badge}</span>` : '';
          return `
            <a href="${item.url}" class="mx-nav-item${isActive ? ' active' : ''}" id="nav_${item.id}" data-personal-nav="${item.id}">
              ${renderIcon(item.icon, { size: 19 })}
              <span>${item.label}</span>
              ${badge}
            </a>
          `;
        }).join('')}
      </div>
    `;
  } else if (isOrganizationSidebar) {
    navGroupsMarkup = `
      ${promoEnabled ? `
      <div style="margin: 0.75rem 0.75rem 1rem 0.75rem; padding: 0.9rem 0.95rem; border-radius: 10px; background: rgba(21, 150, 106, 0.14); border: 1px solid rgba(21, 150, 106, 0.35); color: #D1FAE5; font-size: 0.85rem; line-height: 1.5; display: flex; gap: 0.65rem; align-items: flex-start;">
        <span style="color: #34D399; flex-shrink: 0; margin-top: 0.1rem;">${renderIcon('check-circle', { size: 17 })}</span>
        <span>Your listing fee is waived by a promotion until ${escapeHtml(promoEndDate)}. Your commodities are visible to buyers for free.</span>
      </div>
      ` : `
      <div style="margin: 0.75rem 0.75rem 1rem 0.75rem; padding: 0.9rem 0.95rem; border-radius: 10px; background: rgba(217, 164, 65, 0.14); border: 1px solid rgba(217, 164, 65, 0.35); color: #FEF3C7; font-size: 0.85rem; line-height: 1.5; display: flex; gap: 0.65rem; align-items: flex-start;">
        <span style="color: #FBBF24; flex-shrink: 0; margin-top: 0.1rem;">${renderIcon('credit-card', { size: 17 })}</span>
        <span>Standard Organization Subscription: ₦${Number(vendorPromoPolicy.monthlyFeeNgn ?? 1000).toLocaleString()}/month (or ₦${Number(vendorPromoPolicy.annualFeeNgn ?? 8400).toLocaleString()}/year).</span>
      </div>
      `}
      <div class="mx-nav-group">
        ${ORGANIZATION_NAVIGATION_ITEMS.map(item => {
          const isActive = item.id === activeId ||
            (item.id === 'org_inputs' && (activeId === 'organization' || activeId === 'admin_orgs' || activeId === 'org_dashboard')) ||
            (item.id === 'org_customer_orders' && activeId === 'org_orders') ||
            (item.id === 'marketplace' && activeId === 'marketplace') ||
            (item.id === 'wallet' && activeId === 'wallet') ||
            (item.id === 'financing' && activeId === 'financing') ||
            (item.id === 'chat' && (activeId === 'chat' || activeId === 'ask_ai'));
          const badge = item.badge !== undefined ? `<span class="mx-nav-badge">${item.badge}</span>` : '';
          return `
            <a href="${item.url}" class="mx-nav-item${isActive ? ' active' : ''}" id="nav_${item.id}" data-org-nav="${item.id}">
              ${renderIcon(item.icon, { size: 19 })}
              <span>${item.label}</span>
              ${badge}
            </a>
          `;
        }).join('')}
      </div>
    `;
  } else if (isVendorSidebar) {
    navGroupsMarkup = `
      ${promoEnabled ? `
      <div style="margin: 0.75rem 0.75rem 1rem 0.75rem; padding: 0.9rem 0.95rem; border-radius: 10px; background: rgba(21, 150, 106, 0.14); border: 1px solid rgba(21, 150, 106, 0.35); color: #D1FAE5; font-size: 0.85rem; line-height: 1.5; display: flex; gap: 0.65rem; align-items: flex-start;">
        <span style="color: #34D399; flex-shrink: 0; margin-top: 0.1rem;">${renderIcon('check-circle', { size: 17 })}</span>
        <span>Your listing fee is waived by a promotion until ${escapeHtml(promoEndDate)}. Your products are visible to buyers for free.</span>
      </div>
      ` : `
      <div style="margin: 0.75rem 0.75rem 1rem 0.75rem; padding: 0.9rem 0.95rem; border-radius: 10px; background: rgba(217, 164, 65, 0.14); border: 1px solid rgba(217, 164, 65, 0.35); color: #FEF3C7; font-size: 0.85rem; line-height: 1.5; display: flex; gap: 0.65rem; align-items: flex-start;">
        <span style="color: #FBBF24; flex-shrink: 0; margin-top: 0.1rem;">${renderIcon('credit-card', { size: 17 })}</span>
        <span>Standard Vendor Subscription: ₦${Number(vendorPromoPolicy.monthlyFeeNgn ?? 1000).toLocaleString()}/month (or ₦${Number(vendorPromoPolicy.annualFeeNgn ?? 8400).toLocaleString()}/year).</span>
      </div>
      `}
      <div class="mx-nav-group">
        ${VENDOR_NAVIGATION_ITEMS.map(item => {
          const isActive = item.id === activeId || (item.id === 'vendor_inputs' && (activeId === 'vendor_workspace' || activeId === 'vendors' || activeId === 'vendor_dashboard')) || (item.id === 'chat' && (activeId === 'chat' || activeId === 'ask_ai'));
          const badge = item.badge !== undefined ? `<span class="mx-nav-badge">${item.badge}</span>` : '';
          return `
            <a href="${item.url}" class="mx-nav-item${isActive ? ' active' : ''}" id="nav_${item.id}" data-vendor-nav="${item.id}">
              ${renderIcon(item.icon, { size: 19 })}
              <span>${item.label}</span>
              ${badge}
            </a>
          `;
        }).join('')}
      </div>
    `;
  } else {
    navGroupsMarkup = MADOX_NAVIGATION_GROUPS.map(grp => {
        const visibleItems = grp.items.filter(item => {
          if (isSuperAdmin) return true;
          if (item.allowedRoles && item.allowedRoles.length > 0) {
            return navEvalRoles.some(r => item.allowedRoles!.includes(r));
          }
          if (!item.permissions || item.permissions.length === 0) return true;

          return item.permissions.some(requiredPerm => {
            return navEvalRoles.some(roleCode => {
              const roleDef = ROLE_REGISTRY[roleCode as RoleCode];
              if (!roleDef) return false;
              return roleDef.defaultPermissions.some(p => p.permission === requiredPerm);
            });
          });
        });

        if (visibleItems.length === 0) return '';

        return `
          <div class="mx-nav-group">
            <div class="mx-nav-group-title">${grp.title}</div>
            ${visibleItems.map(item => {
              const isActive = item.id === activeId;
              const badge = item.badge !== undefined ? `<span class="mx-nav-badge">${item.badge}</span>` : '';
              return `
                <a href="${item.url}" class="mx-nav-item${isActive ? ' active' : ''}" id="nav_${item.id}">
                  ${renderIcon(item.icon, { size: 18 })}
                  <span>${item.label}</span>
                  ${badge}
                </a>
              `;
            }).join('')}
          </div>
        `;
      }).join('');
  }

  // Breadcrumbs (supports both BreadcrumbItem[] and string[])
  let breadcrumbMarkup = '';
  if (props.breadcrumbs && props.breadcrumbs.length > 0) {
    breadcrumbMarkup = `
      <nav class="mx-breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a>
        ${props.breadcrumbs.map(bc => {
          if (typeof bc === 'string') {
            return `<span>/</span><span aria-current="page">${escapeHtml(bc)}</span>`;
          }
          return `
            <span>/</span>
            ${bc.url ? `<a href="${bc.url}">${escapeHtml(bc.label)}</a>` : `<span aria-current="page">${escapeHtml(bc.label)}</span>`}
          `;
        }).join('')}
      </nav>
    `;
  }

  const pageDescription = props.description || props.subtitle;
  const pageContent = props.content ?? props.contentHtml ?? '';

  // Page Header
  const pageHeaderMarkup = `
    <header class="mx-page-header">
      <div>
        ${breadcrumbMarkup}
        <h1 class="mx-page-title">${escapeHtml(props.title)}</h1>
        ${pageDescription ? `<p class="mx-page-description">${pageDescription}</p>` : ''}
      </div>
      ${props.actions ? `<div class="mx-page-actions" style="display: flex; gap: 0.75rem;">${props.actions}</div>` : ''}
    </header>
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
  <meta name="theme-color" content="#123C32">
  <title>${props.title} | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}
    .mx-search-dropdown {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      min-width: 0;
      width: 100%;
      max-width: min(460px, 92vw);
      max-height: 460px;
      overflow-y: auto;
      background: #ffffff;
      border: 1px solid var(--mx-border, #e2e8f0);
      border-radius: 10px;
      box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
      z-index: 9999;
      display: none;
      padding: 8px;
    }
    .mx-search-dropdown.open {
      display: block;
    }
    .mx-search-dropdown-section {
      font-size: 0.68rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #64748b;
      padding: 6px 10px 4px 10px;
    }
    .mx-search-suggestion-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: 6px;
      text-decoration: none;
      color: #0f172a;
      transition: background 0.12s ease;
    }
    .mx-search-suggestion-item:hover,
    .mx-search-suggestion-item.active {
      background: #f1f5f9;
    }
  </style>
  <script>
    (function() {
      try {
        var savedTheme = localStorage.getItem('madox_theme');
        if (savedTheme === 'dark') {
          document.documentElement.setAttribute('data-theme', 'dark');
          document.documentElement.classList.add('dark');
        }
      } catch (e) {}
    })();
  </script>
</head>
<body>
  <div class="mx-shell">
    <div class="mx-sidebar-backdrop" id="mxSidebarBackdrop" aria-hidden="true"></div>

    <!-- Desktop & Mobile Sidebar -->
    <aside class="mx-sidebar" id="mxSidebar" aria-label="Main Navigation">
      <div class="mx-sidebar-brand">
        <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 0.5rem;">
          <div style="display: flex; align-items: center; gap: 0.75rem; flex: 1; min-width: 0;">
            <img src="/assets/logo.png" alt="Madox Logo" style="height: 36px; width: 36px; object-fit: contain; border-radius: 8px; background: #ffffff; padding: 2px; box-shadow: 0 2px 6px rgba(0,0,0,0.25); flex-shrink: 0;">
            <div style="line-height: 1.15; overflow: hidden;">
              <div style="font-weight: 800; font-size: 1.05rem; letter-spacing: -0.01em; color: #FFFFFF; white-space: nowrap;">
                MADOX <span style="color: #D9A441; font-weight: 700;">AGRI</span>
              </div>
              <div style="font-size: 0.625rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; color: #98A2B3; white-space: nowrap;">
                Transaction Platform
              </div>
            </div>
          </div>
          <button type="button" class="mx-sidebar-close-btn" aria-label="Close navigation" title="Close menu">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      <nav class="mx-sidebar-nav">
        ${navGroupsMarkup}
      </nav>

      <div class="mx-sidebar-footer">
        <a href="/profile" style="display: flex; align-items: center; gap: 0.6rem; overflow: hidden; text-decoration: none; color: inherit; cursor: pointer; flex: 1;" title="View Your Profile &amp; Settings">
          <div class="mx-user-avatar" style="background-color: var(--mx-brand-accent); width: 30px; height: 30px; font-size: 0.75rem; font-weight: 700;">
            ${userInitials}
          </div>
          <div style="line-height: 1.2; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">
            <div style="font-weight: 700; color: #ffffff; font-size: 0.8125rem;">${displayName}</div>
            <div style="font-size: 0.6875rem; color: #98A2B3; font-weight: 500; text-transform: uppercase;">${isFarmer ? 'Farmer Account' : (isPersonalSidebar ? 'Personal Account' : (isOrganizationSidebar ? 'Organization' : (isVendorSidebar ? 'Vendor' : activeRoleLabel)))}</div>
          </div>
        </a>
        <a href="/logout" onclick="handleLogout(event)" class="mx-btn mx-btn-ghost mx-btn-icon-only" aria-label="Sign out" title="Sign out" style="color: #cbd5e1; text-decoration: none; display: inline-flex; align-items: center; justify-content: center;">
          ${renderIcon('logout', { size: 16 })}
        </a>
      </div>
    </aside>

    <!-- Main Workspace Container -->
    <div class="mx-workspace">
      <!-- Sticky Topbar -->
      <header class="mx-topbar" role="banner">
        <div style="display: flex; align-items: center; gap: 1rem;">
          <button type="button" class="mx-mobile-toggle" aria-label="Open navigation menu" aria-controls="mxSidebar" aria-expanded="false">
            ${renderIcon('menu', { size: 22 })}
          </button>
          <div class="mx-topbar-search" style="position: relative;">
            <form action="/search" method="GET" id="mxTopbarSearchForm" style="display:flex; align-items:center; width:100%; margin:0;">
              <span class="mx-topbar-search-icon">${renderIcon('search', { size: 16 })}</span>
              <input type="search" id="mxGlobalSearchInput" name="q" class="mx-input"
                     placeholder="Global Search &amp; Discovery"
                     aria-label="Global Search &amp; Discovery" autocomplete="off">
              <kbd class="mx-search-shortcut">⌘K</kbd>
            </form>
            <div id="mxGlobalSearchDropdown" class="mx-search-dropdown" role="listbox" aria-label="Global search suggestions"></div>
          </div>
        </div>

        <div class="mx-topbar-actions" style="display: flex; align-items: center; gap: 0.85rem;">
          <!-- 1. Notification Center & Popover -->
          <div style="position: relative;">
            <a href="/notifications" id="topbar-notif-btn" title="Notification Center" aria-label="Notifications" style="position: relative; display: inline-flex; align-items: center; justify-content: center; background: transparent; border: none; padding: 0.45rem; color: #5C2E2E; text-decoration: none; border-radius: 8px; transition: color 0.15s ease;">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
              </svg>
              <span id="topbarNotifBadge" style="position: absolute; top: -2px; right: -2px; background: #DC2626; color: #ffffff; font-size: 0.65rem; font-weight: 700; width: 17px; height: 17px; border-radius: 50%; display: none; align-items: center; justify-content: center; line-height: 1;">0</span>
            </a>
            <div id="madoxNotificationPopover" class="mx-notif-popover" style="display: none; position: absolute; right: 0; top: 100%; margin-top: 8px; width: 340px; background: #ffffff; border: 1px solid #E2E8F0; border-radius: 12px; box-shadow: 0 10px 25px rgba(0,0,0,0.1); z-index: 1000; overflow: hidden;">
              <div class="mx-notif-popover-header" style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; border-bottom: 1px solid #F1F5F9; background: #FAFAFA;">
                <h4 class="mx-notif-popover-title" style="margin: 0; font-size: 0.95rem; font-weight: 700; color: #1E293B;">Notifications</h4>
                <button type="button" id="markAllReadBtn" onclick="markAllNotificationsAsRead(event)" style="background: none; border: none; color: #0284C7; font-size: 0.8rem; font-weight: 600; cursor: pointer; padding: 0;">Mark all read</button>
              </div>
              <div id="madoxNotificationList" style="max-height: 360px; overflow-y: auto; padding: 8px 12px;">
                <div class="mx-notif-empty" style="text-align: center; padding: 24px 12px; color: #64748B;">
                  <p style="font-weight: 600; margin-bottom: 4px;">No notifications yet</p>
                  <p style="font-size: 0.85rem; margin: 0;">You're all caught up!</p>
                </div>
              </div>
              <div style="border-top: 1px solid #F1F5F9; padding: 8px 16px; text-align: center; background: #FAFAFA;">
                <a href="/notifications" style="font-size: 0.85rem; color: #5C2E2E; font-weight: 600; text-decoration: none;">View All in Notification Center &rarr;</a>
              </div>
            </div>
          </div>

          <!-- 2. Direct View Profile Navigation Link -->
          <a href="/profile" id="topbarViewProfileLink" class="mx-topbar-profile-btn" title="View Profile &amp; Settings" aria-label="View Profile" style="display: inline-flex; align-items: center; gap: 0.5rem; text-decoration: none; color: #5C2E2E; font-size: 0.92rem; font-weight: 600; padding: 0.45rem 0.95rem; border-radius: 8px; border: 1.5px solid #CBD5E1; background: #ffffff; transition: all 0.15s ease; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <circle cx="12" cy="10" r="3"/>
              <path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"/>
            </svg>
            <span>View Profile</span>
          </a>

          <!-- 3. Direct Sign Out Button -->
          <a href="/logout" onclick="handleLogout(event)" class="mx-topbar-logout-btn" title="Sign Out" aria-label="Sign Out" style="background: transparent; border: none; padding: 0.45rem 0.65rem; color: #64748B; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.88rem; font-weight: 500; border-radius: 6px; transition: color 0.15s ease;">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span>Sign Out</span>
          </a>
        </div>
      </header>

      <!-- Main Content Canvas -->
      <main class="mx-content-body" id="main-content" role="main">
        ${pageHeaderMarkup}
        ${pageContent}
      </main>
    </div>
  </div>

  <!-- Global Floating "Customer Support" Button (Redirects to Dedicated Customer Support Chat) -->
  <button type="button" id="globalAskAiFab" onclick="window.location.href='/chat'" title="Customer Support — Chat with Customer Care" style="${['chat', 'ask_ai', 'support', 'support_portal', 'support_queue'].includes(props.activeNavId || '') ? 'display: none !important;' : ''} position: fixed; bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px)); right: calc(1.25rem + env(safe-area-inset-right, 0px)); z-index: 880; display: inline-flex; align-items: center; gap: 0.55rem; padding: 0.7rem 1.25rem; border-radius: 9999px; background: linear-gradient(135deg, #047857 0%, #065F46 100%); color: #ffffff; font-weight: 700; font-size: 0.92rem; border: none; cursor: pointer; box-shadow: 0 10px 25px -5px rgba(4, 120, 87, 0.45); transition: transform 0.15s ease, box-shadow 0.15s ease;" onmouseover="this.style.transform='scale(1.05)'; this.style.boxShadow='0 14px 28px -4px rgba(4, 120, 87, 0.55)'" onmouseout="this.style.transform='scale(1)'; this.style.boxShadow='0 10px 25px -5px rgba(4, 120, 87, 0.45)'">
    ${renderIcon('phone', { size: 18 })}
    <span>Customer Support</span>
  </button>
  <button type="button" id="globalNeedHelpFab" onclick="window.location.href='/chat'" style="display:none;" aria-hidden="true"></button>

  <!-- Universal Customer Support & Ticket Modal -->
  <div id="askAiModal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.65); z-index: 10002; align-items: center; justify-content: center; padding: 1rem; backdrop-filter: blur(2px);" onclick="if(event.target===this) closeAskAiModal()">
    <div style="background: var(--mx-surface, #ffffff); border-radius: 14px; max-width: 600px; width: 100%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.3); max-height: 90vh; display: flex; flex-direction: column; overflow: hidden; border: 1px solid var(--mx-border, #E2E8F0);">
      
      <!-- Modal Header -->
      <div style="padding: 1rem 1.25rem; background: #065F46; color: #ffffff; display: flex; align-items: center; justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: 0.65rem;">
          <div style="width: 34px; height: 34px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; color: #ffffff;">
            ${renderIcon('phone', { size: 19 })}
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 0.45rem;">
              <h3 style="margin: 0; font-size: 1.1rem; font-weight: 700; color: #ffffff; letter-spacing: -0.01em;">Customer Support</h3>
              <span id="askAiRoleBadge" style="background: rgba(255,255,255,0.25); color: #ffffff; font-size: 0.7rem; font-weight: 700; padding: 2px 8px; border-radius: 9999px; text-transform: uppercase;">CUSTOMER CARE</span>
            </div>
            <div style="font-size: 0.78rem; color: rgba(255,255,255,0.85); margin-top: 2px;">Chat directly with our Customer Care team</div>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 0.5rem;">
          <button type="button" id="askAiViewToggleBtn" onclick="toggleAskAiModalView()" title="Switch between Customer Support Chat &amp; Support Ticket" style="background: rgba(255,255,255,0.18); border: none; color: #ffffff; border-radius: 6px; padding: 0.35rem 0.75rem; font-size: 0.8rem; font-weight: 600; cursor: pointer; transition: background 0.15s ease;">Raise Ticket</button>
          <button type="button" onclick="closeAskAiModal()" style="background: transparent; border: none; color: #ffffff; font-size: 1.5rem; line-height: 1; cursor: pointer; padding: 0 0.35rem;" aria-label="Close">&times;</button>
        </div>
      </div>

      <!-- View 1: Customer Support Chat View -->
      <div id="askAiChatView" style="display: flex; flex-direction: column; flex: 1; height: 470px; max-height: calc(90vh - 120px);">
        <!-- Messages Scroll Area -->
        <div id="askAiChatMessages" style="flex: 1; overflow-y: auto; padding: 1.15rem; padding-bottom: 5.5rem; display: flex; flex-direction: column; gap: 0.85rem; background: var(--mx-surface, #ffffff);">
          <!-- Greeting Bubble -->
          <div style="display: flex; gap: 0.65rem; align-items: flex-start;">
            <div style="width: 30px; height: 30px; border-radius: 50%; background: #047857; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; flex-shrink: 0;">CS</div>
            <div style="background: #F0FDF4; border: 1px solid #DCFCE7; border-radius: 10px; padding: 0.8rem 1rem; font-size: 0.875rem; color: #166534; line-height: 1.5; max-width: 90%;">
              <p style="margin: 0 0 0.4rem 0; font-weight: 700; color: #14532D;">Welcome to Madox Customer Support!</p>
              <p style="margin: 0;">Chat directly with our Customer Care team about orders, payments, wallet funding, and account help. Choose a quick topic below or type your message.</p>
            </div>
          </div>

          <!-- Quick Suggestion Chips -->
          <div id="askAiQuickChips" style="display: flex; flex-wrap: wrap; gap: 0.45rem; padding-left: 2.5rem;">
            <button type="button" class="mx-suggestion-chip" onclick="handleChipClick('Where do I find my orders and their status?')" style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 9999px; padding: 0.3rem 0.75rem; font-size: 0.78rem; font-weight: 600; color: #334155; cursor: pointer; transition: all 0.15s ease;">📦 Track My Orders</button>
            <button type="button" class="mx-suggestion-chip" onclick="handleChipClick('How do I fund my wallet and how does Escrow work?')" style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 9999px; padding: 0.3rem 0.75rem; font-size: 0.78rem; font-weight: 600; color: #334155; cursor: pointer; transition: all 0.15s ease;">💳 Funding &amp; Escrow</button>
            <button type="button" class="mx-suggestion-chip" onclick="handleChipClick('How do I browse commodities and place an order?')" style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 9999px; padding: 0.3rem 0.75rem; font-size: 0.78rem; font-weight: 600; color: #334155; cursor: pointer; transition: all 0.15s ease;">🌾 Marketplace Procurement</button>
            <button type="button" class="mx-suggestion-chip" onclick="handleChipClick('Where are my account settings and security PIN?')" style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 9999px; padding: 0.3rem 0.75rem; font-size: 0.78rem; font-weight: 600; color: #334155; cursor: pointer; transition: all 0.15s ease;">⚙️ Account &amp; Settings</button>
          </div>
        </div>

        <!-- Chat Input Form -->
        <form id="askAiChatForm" onsubmit="handleAskAiSubmit(event)" style="padding: 0.75rem 1rem; border-top: 1px solid var(--mx-border, #E2E8F0); background: #FAF7F2; display: flex; gap: 0.5rem; align-items: center; margin: 0;">
          <input type="text" id="askAiInput" class="mx-input" placeholder="Type your message to Customer Care..." autocomplete="off" style="flex: 1; padding: 0.6rem 0.85rem; font-size: 0.88rem; border-radius: 8px;" />
          <button type="submit" id="askAiSendBtn" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.6rem 1.15rem; font-weight: 700; border-radius: 8px;">
            <span>Send</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          </button>
        </form>
      </div>

      <!-- View 2: Formal Support Ticket / Complaint Form (Integrated) -->
      <div id="askAiTicketView" style="display: none; padding: 1.25rem; overflow-y: auto; max-height: calc(90vh - 120px);">
        <div style="margin-bottom: 0.85rem;">
          <h4 style="margin: 0 0 0.25rem 0; font-size: 1rem; font-weight: 700; color: var(--mx-text-heading);">Submit Support Ticket / Complaint</h4>
          <p style="margin: 0; font-size: 0.825rem; color: var(--mx-text-muted);">Our customer care team reviews all complaints and operational requests.</p>
        </div>

        <form id="needHelpForm" onsubmit="submitNeedHelpComplaint(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="nhCategory" style="display: block; font-weight: 600; margin-bottom: 0.35rem; font-size: 0.85rem;">Complaint / Need Category *</label>
            <select id="nhCategory" class="mx-input" required style="width: 100%;">
              <option value="GENERAL_QUESTIONS">General Platform Inquiry / Guidance</option>
              <option value="PAYMENT_ISSUES">Payment, Wallet Funding &amp; Escrow Transfer</option>
              <option value="ORDERS_DELIVERY">Customer Order, Shipment &amp; Logistics</option>
              <option value="MARKETPLACE_PROCUREMENT">Commodity Lots, Quality &amp; Warehouse Intake</option>
              <option value="ACCOUNT_LOGIN">Account Settings, Transaction PIN &amp; KYC</option>
              <option value="VENDOR_SUPPLIER_ISSUES">Vendor / Input Issue</option>
              <option value="COMPLAINTS_DISPUTES">Other Issue / Feedback</option>
            </select>
          </div>

          <div>
            <label for="nhSubject" style="display: block; font-weight: 600; margin-bottom: 0.35rem; font-size: 0.85rem;">Subject / Brief Summary *</label>
            <input type="text" id="nhSubject" class="mx-input" placeholder="e.g. Wallet deposit not reflecting" required style="width: 100%;" />
          </div>

          <div>
            <label for="nhPriority" style="display: block; font-weight: 600; margin-bottom: 0.35rem; font-size: 0.85rem;">Urgency / Priority</label>
            <select id="nhPriority" class="mx-input" style="width: 100%;">
              <option value="NORMAL">Normal (Standard assistance)</option>
              <option value="HIGH">High (Urgent trade or payment issue)</option>
              <option value="URGENT">Critical / Urgent</option>
            </select>
          </div>

          <div>
            <label for="nhDescription" style="display: block; font-weight: 600; margin-bottom: 0.35rem; font-size: 0.85rem;">Complaint Details / What happened? *</label>
            <textarea id="nhDescription" class="mx-input" rows="3" placeholder="Describe the issue, transaction reference, or any details to help us assist you..." required style="width: 100%; resize: vertical;"></textarea>
          </div>

          <div id="needHelpStatusMsg" style="display: none; padding: 0.65rem 0.85rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="toggleAskAiModalView('chat')">&larr; Back to Customer Support</button>
            <div style="display: flex; gap: 0.5rem; margin-left: auto;">
              <button type="button" class="mx-btn mx-btn-secondary" onclick="closeAskAiModal()">Cancel</button>
              <button type="submit" id="btnSubmitNeedHelp" class="mx-btn mx-btn-primary">Submit Ticket</button>
            </div>
          </div>
        </form>
      </div>

    </div>
  </div>
  <div id="needHelpModal" style="display:none;" aria-hidden="true"></div>

  <!-- Global Design System Interactive Scripts -->
  <script>
    (function initGlobalSearchAutocomplete() {
      const input = document.getElementById('mxGlobalSearchInput');
      const dropdown = document.getElementById('mxGlobalSearchDropdown');
      if (!input || !dropdown) return;

      let debounceTimer = null;
      let activeIndex = -1;

      function escapeClientHtml(s) {
        return String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function renderSuggestions(data, query) {
        const items = (data && data.suggestions) || [];
        const quick = (data && data.quickDestinations) || [];
        let html = '';

        if (items.length > 0) {
          html += '<div class="mx-search-dropdown-section">' + (query ? 'Matching Authorized Records' : 'Recent Searches') + '</div>';
          items.forEach(function(item) {
            html += '<a class="mx-search-suggestion-item" href="' + escapeClientHtml(item.destinationUrl) + '">' +
              '<div style="overflow:hidden;">' +
                '<div style="font-size:0.82rem; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + escapeClientHtml(item.title) + '</div>' +
                '<div style="font-size:0.72rem; color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">' + escapeClientHtml(item.subtitle) + '</div>' +
              '</div>' +
              '<span style="font-size:0.68rem; font-weight:600; padding:2px 6px; border-radius:4px; background:#f1f5f9; color:#123C32; white-space:nowrap;">' +
                escapeClientHtml(item.referenceCode || item.categoryLabel) +
              '</span>' +
            '</a>';
          });
        }

        if (quick.length > 0) {
          html += '<div class="mx-search-dropdown-section">Quick Navigation Workspaces</div>';
          quick.slice(0, 4).forEach(function(nav) {
            html += '<a class="mx-search-suggestion-item" href="' + escapeClientHtml(nav.url) + '">' +
              '<div>' +
                '<div style="font-size:0.8rem; font-weight:600;">' + escapeClientHtml(nav.label) + '</div>' +
                '<div style="font-size:0.7rem; color:#64748b;">' + escapeClientHtml(nav.groupTitle) + '</div>' +
              '</div>' +
              '<span style="font-size:0.7rem; color:#15966A;">Go &rarr;</span>' +
            '</a>';
          });
        }

        if (query) {
          html += '<div style="border-top:1px solid #e2e8f0; margin-top:6px; padding-top:6px;">' +
            '<a class="mx-search-suggestion-item" href="/search?q=' + encodeURIComponent(query) + '" style="color:#123C32; font-weight:600; font-size:0.8rem;">' +
              '<span>View all search results for "' + escapeClientHtml(query) + '"</span>' +
              '<span>&rarr;</span>' +
            '</a>' +
          '</div>';
        }

        if (!html) {
          html = '<div style="padding:12px; font-size:0.8rem; color:#64748b; text-align:center;">Type to search farmers, lots, orders, tickets, or documents...</div>';
        }

        dropdown.innerHTML = html;
        dropdown.classList.add('open');
        activeIndex = -1;
      }

      function fetchSuggestions(q) {
        fetch('/api/v1/search/suggestions?q=' + encodeURIComponent(q || ''))
          .then(function(r) { return r.ok ? r.json() : null; })
          .then(function(data) {
            if (data) renderSuggestions(data, q);
          })
          .catch(function() {});
      }

      input.addEventListener('focus', function() {
        fetchSuggestions(input.value.trim());
      });

      input.addEventListener('input', function() {
        clearTimeout(debounceTimer);
        const val = input.value.trim();
        debounceTimer = setTimeout(function() {
          fetchSuggestions(val);
        }, 180);
      });

      input.addEventListener('keydown', function(e) {
        const links = dropdown.querySelectorAll('.mx-search-suggestion-item');
        if (e.key === 'Escape') {
          dropdown.classList.remove('open');
          activeIndex = -1;
          return;
        }
        if (e.key === 'ArrowDown' && links.length > 0) {
          e.preventDefault();
          activeIndex = (activeIndex + 1) % links.length;
          links.forEach(function(el, idx) { el.classList.toggle('active', idx === activeIndex); });
        } else if (e.key === 'ArrowUp' && links.length > 0) {
          e.preventDefault();
          activeIndex = (activeIndex - 1 + links.length) % links.length;
          links.forEach(function(el, idx) { el.classList.toggle('active', idx === activeIndex); });
        } else if (e.key === 'Enter' && activeIndex >= 0 && links[activeIndex]) {
          e.preventDefault();
          window.location.href = links[activeIndex].getAttribute('href');
        }
      });

      document.addEventListener('click', function(e) {
        if (!input.contains(e.target) && !dropdown.contains(e.target)) {
          dropdown.classList.remove('open');
        }
      });
    })();

    document.addEventListener('keydown', function(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        const search = document.getElementById('mxGlobalSearchInput') || document.querySelector('.mx-topbar-search input');
        if (search) search.focus();
      }
    });

    function togglePasswordVisibility(inputId) {
      const input = document.getElementById(inputId);
      if (!input) return;
      if (input.type === 'password') {
        input.type = 'text';
      } else {
        input.type = 'password';
      }
    }

    function handleOtpInput(current, prefix, idx) {
      if (current.value.length >= 1 && idx < 5) {
        const next = document.getElementById(prefix + '_' + (idx + 1));
        if (next) next.focus();
      }
    }

    function handleOtpBackspace(event, current, prefix, idx) {
      if (event.key === 'Backspace' && current.value === '' && idx > 0) {
        const prev = document.getElementById(prefix + '_' + (idx - 1));
        if (prev) prev.focus();
      }
    }

    function closeModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.remove('open');
    }

    function openModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.add('open');
    }

    window.handleLogout = async function(e) {
      if (e && e.preventDefault) e.preventDefault();
      try {
        const token = localStorage.getItem('matip_token');
        localStorage.removeItem('matip_token');
        sessionStorage.clear();
        document.cookie = 'matip_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
        document.cookie = 'matip_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
        fetch('/api/v1/auth/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': 'Bearer ' + token } : {})
          },
          body: JSON.stringify({ token: token || '' }),
          credentials: 'same-origin'
        }).catch(function() {});
      } catch (err) {
        console.warn('Logout notice:', err);
      }
      window.location.href = '/logout?t=' + Date.now();
    };

    window.handleLogoutAll = async function(e) {
      if (e && e.preventDefault) e.preventDefault();
      try {
        const token = localStorage.getItem('matip_token');
        localStorage.removeItem('matip_token');
        sessionStorage.clear();
        document.cookie = 'matip_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
        document.cookie = 'matip_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
        fetch('/api/v1/auth/logout-all', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': 'Bearer ' + token } : {})
          },
          credentials: 'same-origin'
        }).catch(function() {});
      } catch (err) {
        console.warn('Logout-all notice:', err);
      }
      window.location.href = '/logout-all?t=' + Date.now();
    };

    async function promptAppChangePassword() {
      const cur = prompt('Enter your current password:');
      if (!cur) return;
      const nw = prompt('Enter new password (min. 8 characters):');
      if (!nw) return;

      try {
        const token = localStorage.getItem('matip_token');
        const res = await fetch('/api/v1/profile/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': 'Bearer ' + token } : {})
          },
          body: JSON.stringify({ currentPassword: cur, newPassword: nw }),
          credentials: 'same-origin'
        });
        const data = await res.json();
        if (data.success) {
          if (window.showToast) window.showToast('Password successfully changed.');
          else console.log('Password successfully changed.');
        } else {
          if (window.showToast) window.showToast('Error: ' + (data.error || 'Failed to update password.'));
          else console.log('Error: ' + (data.error || 'Failed to update password.'));
        }
      } catch (ex) {
        if (window.showToast) window.showToast('Network error: ' + ex.message);
        else console.log('Network error: ' + ex.message);
      }
    }

    function toggleAccountMenu(e) {
      if (e) e.stopPropagation();
      const m = document.getElementById('madoxAccountMenu');
      if (m) m.style.display = m.style.display === 'none' ? 'block' : 'none';
      const langMenu = document.getElementById('madoxLangMenu');
      if (langMenu) langMenu.style.display = 'none';
      const popover = document.getElementById('madoxNotificationPopover');
      if (popover) popover.style.display = 'none';
    }

    function toggleLangDropdown(e) {
      if (e) e.stopPropagation();
      const m = document.getElementById('madoxLangMenu');
      if (m) m.style.display = m.style.display === 'none' ? 'block' : 'none';
      const popover = document.getElementById('madoxNotificationPopover');
      if (popover) popover.style.display = 'none';
      const acctMenu = document.getElementById('madoxAccountMenu');
      if (acctMenu) acctMenu.style.display = 'none';
    }

    function openNotificationFromAccount(e) {
      if (e) { e.stopPropagation(); e.preventDefault(); }
      const acctMenu = document.getElementById('madoxAccountMenu');
      if (acctMenu) acctMenu.style.display = 'none';
      const langMenu = document.getElementById('madoxLangMenu');
      if (langMenu) langMenu.style.display = 'none';
      const popover = document.getElementById('madoxNotificationPopover');
      if (popover) {
        popover.style.display = 'block';
        fetchNotifications();
      }
    }

    function openLangFromAccount(e) {
      if (e) { e.stopPropagation(); e.preventDefault(); }
      const acctMenu = document.getElementById('madoxAccountMenu');
      if (acctMenu) acctMenu.style.display = 'none';
      const popover = document.getElementById('madoxNotificationPopover');
      if (popover) popover.style.display = 'none';
      const langMenu = document.getElementById('madoxLangMenu');
      if (langMenu) {
        langMenu.style.display = 'block';
      }
    }

    function selectAppLanguage(langCode) {
      const m = document.getElementById('madoxLangMenu');
      if (m) m.style.display = 'none';
      try { localStorage.setItem('madox_lang', langCode); } catch(e) {}
      document.cookie = 'madox_lang=' + langCode + '; path=/; max-age=31536000; SameSite=Lax';
      const lbl = document.getElementById('mxActiveLangLabel');
      if (lbl) lbl.textContent = langCode.toUpperCase();
      const uid = sessionStorage.getItem('pending_uid') || localStorage.getItem('madox_user_id');
      fetch('/api/v1/auth/set-language', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: langCode, userId: uid || undefined })
      }).catch(function() {});
      if (window.MadoxI18n && typeof window.MadoxI18n.setLanguage === 'function') {
        window.MadoxI18n.setLanguage(langCode, true);
      } else {
        window.location.reload();
      }
    }

    document.addEventListener('click', function(e) {
      const m = document.getElementById('madoxLangMenu');
      if (m && !e.target.closest('.mx-lang-dropdown-wrapper')) m.style.display = 'none';
      const p = document.getElementById('madoxNotificationPopover');
      if (p && !e.target.closest('.mx-notif-popover-wrapper')) p.style.display = 'none';
      const am = document.getElementById('madoxAccountMenu');
      if (am && !e.target.closest('.mx-account-menu-wrapper')) am.style.display = 'none';
    });

    function toggleNotificationPopover(e) {
      if (e) e.stopPropagation();
      const popover = document.getElementById('madoxNotificationPopover');
      if (!popover) return;
      const isOpen = popover.style.display === 'block';
      const langMenu = document.getElementById('madoxLangMenu');
      if (langMenu) langMenu.style.display = 'none';
      const acctMenu = document.getElementById('madoxAccountMenu');
      if (acctMenu) acctMenu.style.display = 'none';
      popover.style.display = isOpen ? 'none' : 'block';
      if (!isOpen) {
        fetchNotifications();
      }
    }

    function formatRelativeTime(isoString) {
      if (!isoString) return 'Just now';
      const diffSec = Math.floor((Date.now() - new Date(isoString).getTime()) / 1000);
      if (diffSec < 60) return 'Just now';
      if (diffSec < 3600) return Math.floor(diffSec / 60) + ' min ago';
      if (diffSec < 86400) {
        const hours = Math.floor(diffSec / 3600);
        return hours === 1 ? '1 hour ago' : hours + ' hours ago';
      }
      const days = Math.floor(diffSec / 86400);
      return days === 1 ? '1 day ago' : days + ' days ago';
    }

    function renderNotifEmptyState() {
      return '<div id="madoxNotifEmptyState" style="padding: 2.25rem 1.5rem; text-align: center; color: #796565;">' +
        '<div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(92, 46, 46, 0.08); color: #5C2E2E; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 0.85rem;">' +
          '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>' +
            '<path d="M13.73 21a2 2 0 0 1-3.46 0"/>' +
          '</svg>' +
        '</div>' +
        '<div style="font-weight: 600; font-size: 0.95rem; color: #3A2323; margin-bottom: 0.35rem;">No notifications yet</div>' +
        '<div style="font-size: 0.82rem; color: #9E8C8C; line-height: 1.45;">You\\'re all caught up! New updates from platform administrators will appear here.</div>' +
      '</div>';
    }

    function updateNotifBadgeCount(delta) {
      const badgeEl = document.getElementById('topbarNotifBadge');
      if (!badgeEl) return;
      let cur = parseInt(badgeEl.textContent || '0', 10);
      if (isNaN(cur)) cur = 0;
      const next = Math.max(0, cur + delta);
      if (next > 0) {
        badgeEl.textContent = next.toString();
        badgeEl.style.display = 'flex';
      } else {
        badgeEl.textContent = '0';
        badgeEl.style.display = 'none';
      }
    }

    async function fetchNotifications() {
      try {
        const token = localStorage.getItem('matip_token');
        const res = await fetch('/api/v1/notifications?limit=25', {
          headers: token ? { 'Authorization': 'Bearer ' + token } : {},
          credentials: 'same-origin'
        });
        if (!res.ok) return;
        const data = await res.json();
        const listEl = document.getElementById('madoxNotificationList');
        const badgeEl = document.getElementById('topbarNotifBadge');

        if (data && data.success && Array.isArray(data.notifications)) {
          if (badgeEl) {
            const unread = typeof data.unreadCount === 'number' ? data.unreadCount : data.notifications.filter(function(x) { return !x.isRead; }).length;
            if (unread > 0) {
              badgeEl.textContent = unread.toString();
              badgeEl.style.display = 'flex';
            } else {
              badgeEl.textContent = '0';
              badgeEl.style.display = 'none';
            }
          }

          if (listEl) {
            if (data.notifications.length === 0) {
              listEl.innerHTML = renderNotifEmptyState();
            } else {
              listEl.innerHTML = data.notifications.map(function(n) {
                const relTime = formatRelativeTime(n.createdAt);
                const notifId = encodeURIComponent(n.notificationId || '');
                const dest = n.destinationRoute || '#';
                const destSafe = encodeURIComponent(dest);
                const isRead = !!n.isRead;

                const unreadDot = !isRead
                  ? '<span class="mx-notif-unread-dot" style="width: 8px; height: 8px; border-radius: 50%; background: #047857; flex-shrink: 0;" title="Unread"></span>'
                  : '';

                const markReadBtn = !isRead
                  ? '<button type="button" class="mx-notif-mark-read-btn" onclick="markSingleNotifRead(event, \\'' + notifId + '\\')" title="Mark as read" style="background: none; border: 1px solid rgba(4, 120, 87, 0.35); color: #047857; padding: 2px 7px; border-radius: 4px; font-size: 0.72rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; transition: all 0.15s ease;">' +
                      '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' +
                      'Mark read' +
                    '</button>'
                  : '<span class="mx-notif-read-label" style="font-size: 0.72rem; color: #9E8C8C; font-weight: 500;">Read</span>';

                const deleteBtn = '<button type="button" class="mx-notif-delete-btn" onclick="deleteSingleNotif(event, \\'' + notifId + '\\')" title="Delete notification" style="background: none; border: none; color: #9E8C8C; padding: 4px; border-radius: 4px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; transition: color 0.15s ease;" onmouseover="this.style.color=\\'#dc2626\\'" onmouseout="this.style.color=\\'#9E8C8C\\'">' +
                    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                      '<polyline points="3 6 5 6 21 6"/>' +
                      '<path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>' +
                      '<line x1="10" y1="11" x2="10" y2="17"/>' +
                      '<line x1="14" y1="11" x2="14" y2="17"/>' +
                    '</svg>' +
                  '</button>';

                return '<div class="mx-notif-item ' + (isRead ? 'is-read' : 'is-unread') + '" data-notif-id="' + notifId + '" data-dest="' + destSafe + '" onclick="handleNotificationItemClick(event, this)" style="display: flex; align-items: flex-start; gap: 0.85rem; padding: 0.95rem 1.15rem; border-bottom: 1px solid rgba(0,0,0,0.06); cursor: pointer; transition: background 0.15s ease; position: relative; background: ' + (isRead ? 'transparent' : 'rgba(4, 120, 87, 0.03)') + ';">' +
                  '<div style="width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(92, 46, 46, 0.08); color: #5C2E2E; flex-shrink: 0; margin-top: 2px;">' +
                    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                      '<circle cx="12" cy="12" r="10"/>' +
                      '<line x1="12" y1="16" x2="12" y2="12"/>' +
                      '<line x1="12" y1="8" x2="12.01" y2="8"/>' +
                    '</svg>' +
                  '</div>' +
                  '<div style="flex: 1; min-width: 0; line-height: 1.35;">' +
                    '<div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.2rem;">' +
                      '<div class="mx-notif-item-title" style="font-size: 0.94rem; font-weight: 600; color: #3A2323; word-break: break-word;">' + (n.title || 'Platform Notification') + '</div>' +
                      '<div style="display: flex; align-items: center; gap: 0.4rem; flex-shrink: 0;">' +
                        unreadDot +
                        deleteBtn +
                      '</div>' +
                    '</div>' +
                    '<div class="mx-notif-item-body" style="font-size: 0.83rem; color: #796565; word-break: break-word;">' + (n.message || '') + '</div>' +
                    '<div style="display: flex; align-items: center; justify-content: space-between; margin-top: 0.45rem;">' +
                      '<div class="mx-notif-item-time" style="font-size: 0.75rem; color: #9E8C8C;">' + relTime + '</div>' +
                      '<div class="mx-notif-action-holder" onclick="event.stopPropagation()">' +
                        markReadBtn +
                      '</div>' +
                    '</div>' +
                  '</div>' +
                '</div>';
              }).join('');
            }
          }
        }
      } catch (err) {
        console.warn('Notifications fetch notice:', err);
      }
    }

    async function markSingleNotifRead(e, encodedNotifId) {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      const notifId = decodeURIComponent(encodedNotifId || '');
      const item = document.querySelector('.mx-notif-item[data-notif-id="' + encodeURIComponent(notifId) + '"]');
      if (item) {
        // As requested: the message does NOT disappear; only mark as read!
        const dot = item.querySelector('.mx-notif-unread-dot');
        const wasUnread = !!dot;
        if (dot) dot.remove();
        item.style.background = 'transparent';
        item.classList.remove('is-unread');
        item.classList.add('is-read');

        const actionHolder = item.querySelector('.mx-notif-action-holder');
        if (actionHolder) {
          actionHolder.innerHTML = '<span class="mx-notif-read-label" style="font-size: 0.72rem; color: #9E8C8C; font-weight: 500;">Read</span>';
        }

        if (wasUnread) {
          updateNotifBadgeCount(-1);
        }
      }

      if (notifId && notifId !== 'notif_default') {
        try {
          const token = localStorage.getItem('matip_token');
          await fetch('/api/v1/notifications/' + encodeURIComponent(notifId) + '/read', {
            method: 'POST',
            headers: token ? { 'Authorization': 'Bearer ' + token } : {},
            credentials: 'same-origin'
          });
        } catch (err) {}
      }
    }

    async function deleteSingleNotif(e, encodedNotifId) {
      if (e) {
        e.stopPropagation();
        e.preventDefault();
      }
      const notifId = decodeURIComponent(encodedNotifId || '');
      const item = document.querySelector('.mx-notif-item[data-notif-id="' + encodeURIComponent(notifId) + '"]');
      if (item) {
        const dot = item.querySelector('.mx-notif-unread-dot');
        if (dot) {
          updateNotifBadgeCount(-1);
        }
        item.remove();
      }

      const listEl = document.getElementById('madoxNotificationList');
      if (listEl && listEl.querySelectorAll('.mx-notif-item').length === 0) {
        listEl.innerHTML = renderNotifEmptyState();
      }

      if (notifId && notifId !== 'notif_default') {
        try {
          const token = localStorage.getItem('matip_token');
          await fetch('/api/v1/notifications/' + encodeURIComponent(notifId), {
            method: 'DELETE',
            headers: token ? { 'Authorization': 'Bearer ' + token } : {},
            credentials: 'same-origin'
          });
        } catch (err) {}
      }
    }

    async function markAllNotificationsRead(e) {
      if (e) e.stopPropagation();
      const badgeEl = document.getElementById('topbarNotifBadge');
      if (badgeEl) {
        badgeEl.textContent = '0';
        badgeEl.style.display = 'none';
      }
      const dots = document.querySelectorAll('.mx-notif-unread-dot');
      dots.forEach(function(d) { d.remove(); });
      const actionHolders = document.querySelectorAll('.mx-notif-action-holder');
      actionHolders.forEach(function(holder) {
        holder.innerHTML = '<span class="mx-notif-read-label" style="font-size: 0.72rem; color: #9E8C8C; font-weight: 500;">Read</span>';
      });
      const items = document.querySelectorAll('.mx-notif-item');
      items.forEach(function(it) {
        it.style.background = 'transparent';
        it.classList.remove('is-unread');
        it.classList.add('is-read');
      });
      try {
        const token = localStorage.getItem('matip_token');
        await fetch('/api/v1/notifications/read-all', {
          method: 'POST',
          headers: token ? { 'Authorization': 'Bearer ' + token } : {},
          credentials: 'same-origin'
        });
      } catch (err) {}
    }

    function handleNotificationItemClick(e, el) {
      if (e) e.stopPropagation();
      const notifId = decodeURIComponent(el.getAttribute('data-notif-id') || '');
      const dest = decodeURIComponent(el.getAttribute('data-dest') || '#');
      handleNotificationClick(e, notifId, dest);
    }

    async function handleNotificationClick(e, notificationId, destRoute) {
      if (e) e.stopPropagation();
      if (notificationId) {
        markSingleNotifRead(null, encodeURIComponent(notificationId));
      }
      if (destRoute && destRoute !== '#' && destRoute !== window.location.pathname) {
        window.location.href = destRoute;
      }
    }

    // Customer Support Modal & Interactive Handlers
    function openAskAiModal(targetView) {
      if (targetView === 'ticket') {
        window.location.href = '/support';
        return;
      }
      window.location.href = '/chat';
    }

    function closeAskAiModal() {
      const modal = document.getElementById('askAiModal');
      if (modal) modal.style.display = 'none';
      const alertEl = document.getElementById('needHelpStatusMsg');
      if (alertEl) alertEl.style.display = 'none';
    }

    function toggleAskAiModalView(targetView) {
      const chatView = document.getElementById('askAiChatView');
      const ticketView = document.getElementById('askAiTicketView');
      const toggleBtn = document.getElementById('askAiViewToggleBtn');
      if (!chatView || !ticketView) return;

      const shouldShowTicket = targetView === 'ticket' || (targetView === undefined && chatView.style.display !== 'none');
      if (shouldShowTicket) {
        chatView.style.display = 'none';
        ticketView.style.display = 'block';
        if (toggleBtn) toggleBtn.textContent = 'Customer Support Chat';
      } else {
        ticketView.style.display = 'none';
        chatView.style.display = 'flex';
        if (toggleBtn) toggleBtn.textContent = 'Raise Ticket';
        const input = document.getElementById('askAiInput');
        if (input) input.focus();
      }
    }

    function openNeedHelpModal() {
      openAskAiModal();
      toggleAskAiModalView('ticket');
    }

    function closeNeedHelpModal() {
      closeAskAiModal();
    }

    function renderAiMarkdown(text) {
      if (!text) return '';
      let safe = String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      safe = safe.replace(/^### (.*$)/gim, '<strong style="display:block; margin: 0.5rem 0 0.25rem 0; font-size: 0.95rem; color: #1e293b;">$1</strong>');
      safe = safe.replace(/\\*\\*(.*?)\\*\\*/g, '<strong>$1</strong>');
      var bt = String.fromCharCode(96);
      safe = safe.replace(new RegExp(bt + '([^' + bt + ']+)' + bt, 'g'), '<code style="background: rgba(0,0,0,0.06); padding: 1px 5px; border-radius: 4px; font-family: monospace; font-size: 0.85em;">$1</code>');
      safe = safe.replace(/^\\s*-\\s+(.*$)/gim, '<div style="margin-left: 0.8rem; display: flex; align-items: flex-start; gap: 0.35rem;"><span style="color: #047857;">•</span> <span>$1</span></div>');
      safe = safe.replace(/\\n\\n+/g, '<div style="height: 0.5rem;"></div>');
      safe = safe.replace(/\\n/g, '<br/>');
      return safe;
    }

    function appendUserBubble(question) {
      const chatContainer = document.getElementById('askAiChatMessages');
      if (!chatContainer) return;
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display: flex; justify-content: flex-end; align-items: flex-start; margin-left: 2rem;';
      wrap.innerHTML = '<div style="background: #047857; color: #ffffff; border-radius: 12px 12px 2px 12px; padding: 0.65rem 0.95rem; font-size: 0.865rem; max-width: 85%; word-break: break-word;">' + escapeHtml(question) + '</div>';
      chatContainer.appendChild(wrap);
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    function appendAiBubble(answer, links, needsSupport) {
      const chatContainer = document.getElementById('askAiChatMessages');
      if (!chatContainer) return;
      const wrap = document.createElement('div');
      wrap.style.cssText = 'display: flex; gap: 0.65rem; align-items: flex-start; margin-right: 1.5rem;';

      let linksHtml = '';
      if (Array.isArray(links) && links.length > 0) {
        linksHtml = '<div style="display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: 0.65rem; padding-top: 0.5rem; border-top: 1px solid rgba(0,0,0,0.06);">';
        links.forEach(function(l) {
          linksHtml += '<a href="' + escapeHtml(l.url) + '" style="background: #047857; color: #ffffff; text-decoration: none; padding: 0.25rem 0.65rem; border-radius: 6px; font-size: 0.76rem; font-weight: 600; display: inline-flex; align-items: center; gap: 0.25rem;">' + escapeHtml(l.label) + ' &rarr;</a>';
        });
        linksHtml += '</div>';
      }

      let supportPrompt = '';
      if (needsSupport) {
        supportPrompt = '<div style="margin-top: 0.6rem; padding: 0.5rem; background: #FEF3C7; border: 1px solid #FDE68A; border-radius: 6px; font-size: 0.78rem; color: #92400E; display: flex; justify-content: space-between; align-items: center;">' +
          '<span>Need dedicated human assistance?</span>' +
          '<button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="toggleAskAiModalView(\\'ticket\\')" style="font-size: 0.75rem; padding: 0.2rem 0.5rem;">Open Ticket</button>' +
        '</div>';
      }

      wrap.innerHTML = '<div style="width: 28px; height: 28px; border-radius: 50%; background: #047857; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 700; flex-shrink: 0;">CS</div>' +
        '<div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 2px 12px 12px 12px; padding: 0.75rem 0.95rem; font-size: 0.865rem; color: #334155; line-height: 1.5; max-width: 88%; word-break: break-word;">' +
          renderAiMarkdown(answer) +
          linksHtml +
          supportPrompt +
        '</div>';
      chatContainer.appendChild(wrap);
      chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    async function sendAskAiMessage(question) {
      const q = (question || '').trim();
      if (!q) return;

      appendUserBubble(q);

      const input = document.getElementById('askAiInput');
      if (input) input.value = '';

      const sendBtn = document.getElementById('askAiSendBtn');
      if (sendBtn) {
        sendBtn.disabled = true;
        sendBtn.innerHTML = '<span>...</span>';
      }

      const chatContainer = document.getElementById('askAiChatMessages');
      const typingEl = document.createElement('div');
      typingEl.id = 'askAiTypingIndicator';
      typingEl.style.cssText = 'display: flex; gap: 0.65rem; align-items: center; color: #64748b; font-size: 0.8rem; font-style: italic;';
      typingEl.innerHTML = '<div style="width: 28px; height: 28px; border-radius: 50%; background: rgba(4, 120, 87, 0.2); color: #047857; display: flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 700;">CS</div><span>Connecting you to Customer Care...</span>';
      if (chatContainer) {
        chatContainer.appendChild(typingEl);
        chatContainer.scrollTop = chatContainer.scrollHeight;
      }

      try {
        const token = localStorage.getItem('matip_token');
        const res = await fetch('/api/v1/ai/ask', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': 'Bearer ' + token } : {})
          },
          body: JSON.stringify({
            question: q,
            currentPath: window.location.pathname
          }),
          credentials: 'same-origin'
        });

        const typing = document.getElementById('askAiTypingIndicator');
        if (typing && typing.parentNode) typing.parentNode.removeChild(typing);

        const data = await res.json().catch(function() { return {}; });

        if (res.ok && data && data.answer) {
          appendAiBubble(data.answer, data.suggestedLinks, data.needsHumanSupport);
          if (data.role) {
            const badge = document.getElementById('askAiRoleBadge');
            if (badge) badge.textContent = data.role;
          }
        } else {
          appendAiBubble(data.error || 'I encountered an issue retrieving that information. You can ask again or submit a support ticket.', [{ label: 'Customer Support', url: '/support' }], true);
        }
      } catch (err) {
        const typing = document.getElementById('askAiTypingIndicator');
        if (typing && typing.parentNode) typing.parentNode.removeChild(typing);
        appendAiBubble('Could not reach the assistant server. Please check your internet connection or submit a support ticket.', [{ label: 'Customer Support', url: '/support' }], true);
      } finally {
        if (sendBtn) {
          sendBtn.disabled = false;
          sendBtn.innerHTML = '<span>Send</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>';
        }
      }
    }

    function handleChipClick(question) {
      sendAskAiMessage(question);
    }

    function handleAskAiSubmit(e) {
      if (e) e.preventDefault();
      const input = document.getElementById('askAiInput');
      if (input) sendAskAiMessage(input.value);
    }

    async function submitNeedHelpComplaint(e) {
      if (e) e.preventDefault();
      const alertEl = document.getElementById('needHelpStatusMsg') || document.getElementById('helpTicketAlert');
      const submitBtn = document.getElementById('btnSubmitNeedHelp') || document.getElementById('helpTicketSubmitBtn');
      const category = (document.getElementById('nhCategory') || document.getElementById('helpTicketCategory') || {}).value || 'GENERAL_QUESTIONS';
      const subject = (document.getElementById('nhSubject') || document.getElementById('helpTicketSubject') || {}).value || '';
      const priority = (document.getElementById('nhPriority') || document.getElementById('helpTicketPriority') || {}).value || 'NORMAL';
      const message = (document.getElementById('nhDescription') || document.getElementById('nhMessage') || document.getElementById('helpTicketMessage') || {}).value || '';

      if (!subject.trim() || !message.trim()) {
        if (alertEl) {
          alertEl.style.display = 'block';
          alertEl.style.background = '#fef2f2';
          alertEl.style.color = '#991b1b';
          alertEl.style.border = '1px solid #fecaca';
          alertEl.textContent = 'Please enter both a subject and details for your complaint.';
        }
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
      }

      try {
        const token = localStorage.getItem('matip_token');
        const res = await fetch('/api/v1/support/tickets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': 'Bearer ' + token } : {})
          },
          body: JSON.stringify({ category, subject, priority, description: message, message }),
          credentials: 'same-origin'
        });

        const data = await res.json().catch(function() { return {}; });

        if (res.ok && data && (data.success || data.ticketId || data.ticket)) {
          const ticketRef = (data.ticket && data.ticket.ticketNumber) || (data.ticket && data.ticket.ticketId) || data.ticketId || ('TIC-' + Date.now().toString().slice(-6));
          if (alertEl) {
            alertEl.style.display = 'block';
            alertEl.style.background = '#ecfdf5';
            alertEl.style.color = '#065f46';
            alertEl.style.border = '1px solid #a7f3d0';
            alertEl.innerHTML = '<strong>Complaint submitted successfully!</strong><br/>Ticket Ref: <span style="font-family: monospace; font-weight: 700;">' + ticketRef + '</span>. Our support team will review it shortly.';
          }
          const form = document.getElementById('needHelpForm');
          if (form) form.reset();
          setTimeout(function() {
            closeNeedHelpModal();
            if (alertEl) alertEl.style.display = 'none';
          }, 3500);
        } else {
          if (alertEl) {
            alertEl.style.display = 'block';
            alertEl.style.background = '#fef2f2';
            alertEl.style.color = '#991b1b';
            alertEl.style.border = '1px solid #fecaca';
            alertEl.textContent = data.error || data.message || 'Unable to submit your complaint at this time. Please try again.';
          }
        }
      } catch (err) {
        if (alertEl) {
          alertEl.style.display = 'block';
          alertEl.style.background = '#fef2f2';
          alertEl.style.color = '#991b1b';
          alertEl.style.border = '1px solid #fecaca';
          alertEl.textContent = 'Connection error. Please try again.';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Ticket';
        }
      }
    }

    function applyAppTheme(theme) {
      const root = document.documentElement;
      const btn = document.getElementById('themeToggleBtn');
      const icon = document.getElementById('themeToggleIcon');
      const text = document.getElementById('themeToggleText');

      if (theme === 'dark') {
        root.setAttribute('data-theme', 'dark');
        root.classList.add('dark');
        try { localStorage.setItem('madox_theme', 'dark'); } catch (e) {}
        if (btn) {
          btn.title = 'Switch to light mode';
          btn.setAttribute('aria-label', 'Switch to light mode');
          btn.style.background = 'transparent';
          btn.style.color = '#F8FAFC';
        }
        if (icon) {
          icon.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>';
        }
        if (text) text.textContent = 'Light';
      } else {
        root.removeAttribute('data-theme');
        root.classList.remove('dark');
        try { localStorage.setItem('madox_theme', 'light'); } catch (e) {}
        if (btn) {
          btn.title = 'Switch to dark mode';
          btn.setAttribute('aria-label', 'Switch to dark mode');
          btn.style.background = 'transparent';
          btn.style.color = '#5C2E2E';
        }
        if (icon) {
          icon.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
        }
        if (text) text.textContent = 'Dark';
      }
    }

    function toggleAppTheme(e) {
      if (e) e.stopPropagation();
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark' || document.documentElement.classList.contains('dark');
      applyAppTheme(isDark ? 'light' : 'dark');
    }

    // Export essential handlers to window
    window.toggleAppTheme = toggleAppTheme;
    window.applyAppTheme = applyAppTheme;
    window.toggleLangDropdown = toggleLangDropdown;
    window.toggleAccountMenu = toggleAccountMenu;
    window.openNotificationFromAccount = openNotificationFromAccount;
    window.openLangFromAccount = openLangFromAccount;
    window.selectAppLanguage = selectAppLanguage;
    window.handleLogout = handleLogout;
    window.handleLogoutAll = handleLogoutAll;
    window.promptAppChangePassword = promptAppChangePassword;
    window.handleNotificationItemClick = handleNotificationItemClick;
    window.handleNotificationClick = handleNotificationClick;
    window.markSingleNotifRead = markSingleNotifRead;
    window.deleteSingleNotif = deleteSingleNotif;
    window.markAllNotificationsRead = markAllNotificationsRead;
    window.fetchNotifications = fetchNotifications;
    window.openAskAiModal = openAskAiModal;
    window.closeAskAiModal = closeAskAiModal;
    window.toggleAskAiModalView = toggleAskAiModalView;
    window.handleChipClick = handleChipClick;
    window.handleAskAiSubmit = handleAskAiSubmit;
    window.sendAskAiMessage = sendAskAiMessage;
    window.openNeedHelpModal = openNeedHelpModal;
    window.closeNeedHelpModal = closeNeedHelpModal;
    window.submitNeedHelpComplaint = submitNeedHelpComplaint;

    document.addEventListener('DOMContentLoaded', function() {
      fetchNotifications();
    });

    try {
      if (localStorage.getItem('madox_theme') === 'dark') {
        applyAppTheme('dark');
      }
      const savedLang = (localStorage.getItem('madox_lang') || 'en').toUpperCase();
      const langLbl = document.getElementById('mxActiveLangLabel');
      if (langLbl) langLbl.textContent = savedLang;
    } catch (e) {}
  </script>
  ${getMadoxI18nScript()}
  <script>
    (function initSidebarController() {
      function getSidebarElements() {
        return {
          sidebar: document.getElementById('mxSidebar'),
          backdrop: document.getElementById('mxSidebarBackdrop')
        };
      }
      function syncSidebarState(isOpen) {
        const toggleBtn = document.querySelector('.mx-mobile-toggle');
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        if (document.body && document.body.classList) {
          if (isOpen) document.body.classList.add('mx-sidebar-open');
          else document.body.classList.remove('mx-sidebar-open');
        }
      }
      function openSidebar() {
        const els = getSidebarElements();
        if (!els.sidebar) return;
        els.sidebar.classList.add('open');
        if (els.backdrop) els.backdrop.classList.add('open');
        syncSidebarState(true);
      }
      function closeSidebar() {
        const els = getSidebarElements();
        if (els.sidebar) els.sidebar.classList.remove('open');
        if (els.backdrop) els.backdrop.classList.remove('open');
        syncSidebarState(false);
      }
      function toggleSidebar() {
        const els = getSidebarElements();
        if (!els.sidebar) return;
        const willOpen = !els.sidebar.classList.contains('open');
        els.sidebar.classList.toggle('open', willOpen);
        if (els.backdrop) els.backdrop.classList.toggle('open', willOpen);
        syncSidebarState(willOpen);
      }

      window.toggleSidebar = toggleSidebar;
      window.openSidebar = openSidebar;
      window.closeSidebar = closeSidebar;

      document.addEventListener('click', function(e) {
        const target = e && e.target;
        if (!target || typeof target.closest !== 'function') return;
        if (target.closest('.mx-mobile-toggle')) {
          toggleSidebar();
          return;
        }
        if (target.closest('.mx-sidebar-close-btn') || target.closest('#mxSidebarBackdrop')) {
          closeSidebar();
          return;
        }
        if (target.closest('#mxSidebar .mx-nav-item')) {
          closeSidebar();
        }
      });

      document.addEventListener('keydown', function(e) {
        if (e && e.key === 'Escape') closeSidebar();
      });
    })();
  </script>
</body>
</html>`;
}

