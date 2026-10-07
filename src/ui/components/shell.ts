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

export interface NavItemConfig {
  id: string;
  label: string;
  url: string;
  icon: IconName;
  badge?: string | number;
  roles?: RoleCode[];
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
  breadcrumbs?: BreadcrumbItem[];
  actions?: string;
  activeNavId?: string;
  user?: {
    fullName: string;
    email?: string;
    roles?: RoleCode[];
    activeRole?: string;
    partyId?: string;
  };
  content: string;
}

/**
 * Master Enterprise Navigation Map across all Madox modules
 */
export const MADOX_NAVIGATION_GROUPS: NavGroupConfig[] = [
  {
    title: 'Core Workspaces',
    items: [
      { id: 'dashboard', label: 'Role Dashboard', url: '/dashboard', icon: 'chart-bar' },
      { id: 'profile', label: 'Agricultural Passport', url: '/profile', icon: 'shield-check' },
      { id: 'wallet', label: 'Digital Wallet', url: '/wallet', icon: 'credit-card' },
    ]
  },
  {
    title: 'Production & Field',
    items: [
      { id: 'farms', label: 'Farms & Polygons', url: '/dashboard#farms', icon: 'map-pin', roles: ['FARMER', 'FIELD_OFFICER', 'MADOX_ADMIN'] },
      { id: 'production', label: 'Crop Cycles & Yields', url: '/dashboard#production', icon: 'leaf', roles: ['FARMER', 'FIELD_OFFICER', 'MADOX_ADMIN'] },
      { id: 'weighbridge', label: 'Weighbridge Intake', url: '/dashboard#weighbridge', icon: 'scale', roles: ['AGGREGATOR', 'MADOX_ADMIN'] },
    ]
  },
  {
    title: 'Supply Chain & Storage',
    items: [
      { id: 'warehouse', label: 'Warehouses & Silos', url: '/dashboard#warehouse', icon: 'warehouse', roles: ['WAREHOUSEMAN', 'AGGREGATOR', 'MADOX_ADMIN'] },
      { id: 'logistics', label: 'Logistics & Haulage', url: '/dashboard#logistics', icon: 'truck', roles: ['TRANSPORTER', 'AGGREGATOR', 'MADOX_ADMIN'] },
      { id: 'marketplace', label: 'Commodity Trading', url: '/#marketplace', icon: 'dollar-sign' },
    ]
  },
  {
    title: 'Financial & Compliance',
    items: [
      { id: 'settlement', label: 'Multi-Party Clearing', url: '/dashboard#settlement', icon: 'credit-card', roles: ['FINANCIER', 'MADOX_ADMIN', 'AGGREGATOR'] },
      { id: 'intelligence', label: 'Financing Dossier (FRI)', url: '/dashboard#fri', icon: 'file-text' },
      { id: 'audit', label: 'Audit Journal', url: '/dashboard#audit', icon: 'lock', roles: ['MADOX_ADMIN'] },
    ]
  }
];

export function renderAppShell(props: AppShellProps): string {
  const activeId = props.activeNavId || 'dashboard';
  const user = props.user || {
    fullName: 'Platform User',
    email: 'user@madox.ng',
    roles: ['FARMER'] as RoleCode[],
    activeRole: 'FARMER',
    partyId: 'pty_current'
  };

  const userInitials = user.fullName
    .split(' ')
    .map(p => p[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();

  // Filter navigation by active user roles
  const userRoles = user.roles || ['FARMER'];
  const isSuperAdmin = userRoles.includes('MADOX_ADMIN');

  const navGroupsMarkup = MADOX_NAVIGATION_GROUPS.map(grp => {
    const visibleItems = grp.items.filter(item => {
      if (isSuperAdmin) return true;
      if (!item.roles || item.roles.length === 0) return true;
      return item.roles.some(r => userRoles.includes(r));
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

  // Breadcrumbs
  let breadcrumbMarkup = '';
  if (props.breadcrumbs && props.breadcrumbs.length > 0) {
    breadcrumbMarkup = `
      <nav class="mx-breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a>
        ${props.breadcrumbs.map(bc => `
          <span>/</span>
          ${bc.url ? `<a href="${bc.url}">${bc.label}</a>` : `<span aria-current="page">${bc.label}</span>`}
        `).join('')}
      </nav>
    `;
  }

  // Page Header
  const pageHeaderMarkup = `
    <header class="mx-page-header">
      <div>
        ${breadcrumbMarkup}
        <h1 class="mx-page-title">${props.title}</h1>
        ${props.description ? `<p class="mx-page-description">${props.description}</p>` : ''}
      </div>
      ${props.actions ? `<div class="mx-page-actions" style="display: flex; gap: 0.75rem;">${props.actions}</div>` : ''}
    </header>
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#143d2b">
  <title>${props.title} | Madox Agricultural Infrastructure</title>
  <style>
    ${getMadoxThemeCss()}
  </style>
</head>
<body>
  <div class="mx-shell">
    <!-- Desktop & Mobile Sidebar -->
    <aside class="mx-sidebar" id="mxSidebar" aria-label="Main Navigation">
      <div class="mx-sidebar-brand" style="display: flex; align-items: center; gap: 0.65rem;">
        <img src="/assets/logo.png" alt="Madox Logo" style="height: 32px; width: auto; object-fit: contain; border-radius: 4px; background: #ffffff; padding: 2px;">
        <div>MADOX <span>AGRI</span></div>
      </div>

      <nav class="mx-sidebar-nav">
        ${navGroupsMarkup}
      </nav>

      <div class="mx-sidebar-footer">
        <div style="display: flex; align-items: center; gap: 0.5rem; overflow: hidden;">
          <div class="mx-user-avatar" style="background-color: var(--mx-brand-accent); width: 28px; height: 28px; font-size: 0.7rem;">
            ${userInitials}
          </div>
          <div style="line-height: 1.2; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;">
            <div style="font-weight: 700; color: #ffffff; font-size: 0.8125rem;">${user.fullName}</div>
            <div style="font-size: 0.7rem; color: #94a3b8;">${user.activeRole || 'FARMER'}</div>
          </div>
        </div>
        <button type="button" onclick="handleLogout()" class="mx-btn mx-btn-ghost mx-btn-icon-only" aria-label="Sign out" style="color: #cbd5e1;">
          ${renderIcon('logout', { size: 16 })}
        </button>
      </div>
    </aside>

    <!-- Main Workspace Container -->
    <div class="mx-workspace">
      <!-- Sticky Topbar -->
      <header class="mx-topbar" role="banner">
        <div style="display: flex; align-items: center; gap: 1rem;">
          <button type="button" class="mx-mobile-toggle" onclick="toggleSidebar()" aria-label="Open navigation menu">
            ${renderIcon('menu', { size: 24 })}
          </button>
          <div class="mx-topbar-search">
            <span class="mx-topbar-search-icon">${renderIcon('search', { size: 16 })}</span>
            <input type="search" class="mx-input" placeholder="Search farmers, lots, waybills, weigh tickets..." aria-label="Global search">
          </div>
        </div>

        <div class="mx-topbar-actions">
          <a href="/dashboard" class="mx-btn mx-btn-ghost mx-btn-sm" title="Active Role">
            <span class="mx-badge mx-badge-primary">${user.activeRole || 'FARMER'}</span>
          </a>

          <a href="/profile" class="mx-user-pill" title="View Profile">
            <div class="mx-user-avatar">${userInitials}</div>
            <span style="font-weight: 600; font-size: 0.875rem;">${user.fullName}</span>
          </a>
        </div>
      </header>

      <!-- Main Content Canvas -->
      <main class="mx-content-body" id="main-content" role="main">
        ${pageHeaderMarkup}
        ${props.content}
      </main>
    </div>
  </div>

  <!-- Global Design System Interactive Scripts -->
  <script>
    function toggleSidebar() {
      const sb = document.getElementById('mxSidebar');
      if (sb) sb.classList.toggle('open');
    }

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

    function handleLogout() {
      localStorage.removeItem('matip_token');
      window.location.href = '/login';
    }
  </script>
</body>
</html>`;
}
