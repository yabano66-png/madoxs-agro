/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Role-Based Dashboard UI View
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements the unified Role Dashboard across all 15 personas:
 * - Real-time KPI Metric cards
 * - SVG volume breakdown chart
 * - Operational action launch items
 * - Verified transaction activity stream
 * - Intelligence risk alerts & warnings
 */

import type { RoleDashboardData } from '../../types/auth-profile-dashboard.ts';
import { renderAppShell } from '../components/shell.ts';
import { renderKpiCard, renderActionCard, renderCard } from '../components/cards.ts';
import { renderTable } from '../components/tables.ts';
import { renderAlert } from '../components/feedback.ts';
import { renderDomainStatusBadge } from '../components/badges.ts';
import { renderBarChart } from '../components/charts.ts';
import { renderButton } from '../components/buttons.ts';

export function renderDashboardPage(data: RoleDashboardData): string {
  // 1. KPI Metric Cards
  const kpiCardsMarkup = `
    <div class="mx-grid-4">
      ${data.metrics.map(m => renderKpiCard({
        label: m.title,
        value: m.value,
        subtitle: m.subtitle,
        status: m.status,
        trend: m.trend ? { value: m.trend, direction: m.trend.startsWith('+') ? 'up' : 'down' } : undefined
      })).join('')}
    </div>
  `;

  // 2. Action Items
  const actionsMarkup = `
    <div>
      ${data.actionItems.map(a => renderActionCard({
        label: a.label,
        description: a.description,
        targetUrl: a.targetUrl,
        priority: a.priority
      })).join('')}
    </div>
  `;

  // 3. Activity Table
  const activityTableMarkup = renderTable({
    columns: [
      { key: 'status', header: 'Status', render: (row: any) => renderDomainStatusBadge(row.status) },
      { key: 'description', header: 'Activity Description' },
      { key: 'timestamp', header: 'Timestamp', align: 'right', render: (row: any) => `<span style="font-size: 0.8125rem; color: var(--mx-text-muted);">${row.timestamp}</span>` }
    ],
    data: data.recentActivity,
    emptyTitle: 'No Recent Activity',
    emptyMessage: 'Zero transaction events recorded for this role yet.'
  });

  // 4. Alerts & Intelligence
  const alertsMarkup = data.alerts.length > 0 ? `
    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
      ${data.alerts.map(al => renderAlert({
        tone: al.severity === 'danger' ? 'danger' : (al.severity === 'warning' ? 'warning' : 'info'),
        title: al.type,
        message: al.message
      })).join('')}
    </div>
  ` : `
    <div style="padding: 1rem; background-color: var(--mx-surface-muted); border-radius: var(--mx-radius-md); text-align: center; color: var(--mx-text-muted); font-size: 0.875rem;">
      Zero active risk flags detected by ACE. All parameters within confidence intervals.
    </div>
  `;

  // 5. Volume Visualizer (Zero-dependency SVG bar chart)
  const volumeChart = renderBarChart([
    { label: 'Week 1', value: 12 },
    { label: 'Week 2', value: 24 },
    { label: 'Week 3', value: 38 },
    { label: 'Week 4', value: 45 },
  ], { unit: ' MT', barColor: 'var(--mx-brand-primary)' });

  // Main Page Content Assembly
  const content = `
    <!-- Top KPI Grid -->
    ${kpiCardsMarkup}

    <!-- 2:1 Main Workspace Split -->
    <div class="mx-grid-2-1">
      <!-- Left Column: Operations & Activity -->
      <div>
        ${renderCard({
          title: 'Priority Operational Actions',
          subtitle: 'Execute high-priority workflows for this role',
          icon: 'shield-check',
          content: actionsMarkup
        })}

        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: 'Verified Transaction Activity Stream',
            subtitle: 'Real-time ledger events recorded from field weighbridges and settlement',
            icon: 'file-text',
            content: activityTableMarkup
          })}
        </div>
      </div>

      <!-- Right Column: Visual Trends & Risk Alerts -->
      <div>
        ${renderCard({
          title: 'Aggregated Monthly Volume',
          subtitle: 'Metric tons processed through platform',
          icon: 'chart-bar',
          content: volumeChart
        })}

        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: 'Intelligence Risk Alerts',
            subtitle: 'Epistemic Level 2 diagnostic warnings',
            icon: 'alert-triangle',
            content: alertsMarkup
          })}
        </div>
      </div>
    </div>
  `;

  // Action Bar with Quick Role Switcher
  const roleActions = `
    <div style="display: flex; align-items: center; gap: 0.5rem;">
      ${renderButton({
        label: 'View Passport',
        href: '/profile',
        variant: 'secondary',
        size: 'sm',
        icon: 'user'
      })}
      ${renderButton({
        label: 'Digital Wallet',
        href: '/wallet',
        variant: 'primary',
        size: 'sm',
        icon: 'credit-card'
      })}
    </div>
  `;

  return renderAppShell({
    title: `${data.persona} Operations Dashboard`,
    description: `${data.greeting}. Active Agricultural Party: ${data.partyId}`,
    activeNavId: 'dashboard',
    breadcrumbs: [
      { label: 'Platform' },
      { label: `${data.persona} Dashboard` }
    ],
    actions: roleActions,
    user: {
      fullName: data.userFullName,
      roles: data.availableRoles,
      activeRole: data.primaryRole,
      partyId: data.partyId
    },
    content
  });
}
