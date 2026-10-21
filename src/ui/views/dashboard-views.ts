/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Role-Based Dashboard UI View
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements the unified Role Dashboard across all 15 personas:
 * - Role-isolated header, scope badge, and authorized multi-role switcher
 * - Real-time role-scoped KPI Metric cards
 * - Dynamic role-specific SVG charts & operational panels
 * - Role-specific priority action launch items
 * - Scoped transaction activity stream
 * - Intelligence risk alerts & warnings
 */

import type { RoleDashboardData } from '../../types/auth-profile-dashboard.ts';
import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderKpiCard, renderActionCard, renderCard } from '../components/cards.ts';
import { renderTable } from '../components/tables.ts';
import { renderAlert } from '../components/feedback.ts';
import { renderDomainStatusBadge } from '../components/badges.ts';
import { renderBarChart, renderDonutChart } from '../components/charts.ts';
import { renderButton } from '../components/buttons.ts';
import { renderSuperAdminVendorSubscriptionControls } from './vendor-views.ts';
import { renderSuperAdminOrgSubscriptionControls } from './org-project-views.ts';

export function renderDashboardPage(data: RoleDashboardData): string {
  const roleTitle = data.roleTitle || `${data.persona} Operations Dashboard`;
  const roleSubtitle =
    data.roleSubtitle ||
    `Authoritative ${data.persona} Operations & Intelligence Workspace`;
  const scopeLabel = data.scopeLabel || `ROLE SCOPE: ${data.primaryRole}`;
  const activityTitle = data.activityTableTitle || 'Recent Scoped Activity Stream';

  // Authorized Multi-Role Switcher (ONLY rendered when the user holds > 1 assigned role in the backend)
  const roleSwitcherMarkup =
    Array.isArray(data.availableRoles) && data.availableRoles.length > 1
      ? `
      <div style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px dashed var(--mx-border); display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
        <span style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-muted); text-transform: uppercase; letter-spacing: 0.04em;">
          Switch Assigned Role:
        </span>
        ${data.availableRoles
          .map(r => {
            const isActive = r === data.primaryRole;
            return `<a href="/dashboard?role=${encodeURIComponent(r)}"
                       style="text-decoration: none; padding: 0.25rem 0.65rem; border-radius: 999px; font-size: 0.75rem; font-weight: 700; border: 1px solid ${
                         isActive ? 'var(--mx-brand-primary)' : 'var(--mx-border)'
                       }; background: ${isActive ? 'var(--mx-brand-primary)' : '#FFFFFF'}; color: ${
                         isActive ? '#FFFFFF' : 'var(--mx-text-secondary)'
                       };">
                      ${escapeHtml(r)}
                    </a>`;
          })
          .join('')}
      </div>
    `
      : '';

  // 0. Role-Specific Operational Banner
  const welcomeHero = `
    <div style="background: linear-gradient(135deg, #FFFFFF 0%, #F1F5F2 100%); border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem 1.75rem; margin-bottom: 1.75rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.35rem; flex-wrap: wrap;">
            <span style="font-size: 1.25rem;">🌾</span>
            <h2 style="margin: 0; font-size: 1.25rem; font-weight: 800; color: var(--mx-text-heading); letter-spacing: -0.015em;">
              ${escapeHtml(data.greeting)} — ${escapeHtml(roleTitle)}
            </h2>
            <span class="mx-badge mx-badge-primary" style="margin-left: 0.25rem;">${escapeHtml(data.primaryRole)}</span>
            <span class="mx-badge" style="background: #E2E8F0; color: #1E293B; font-weight: 700;">${escapeHtml(scopeLabel)}</span>
          </div>
          <p style="margin: 0; font-size: 0.84375rem; color: var(--mx-text-secondary);">
            ${escapeHtml(roleSubtitle)} · Party ID: <code style="font-weight: 600; color: var(--mx-brand-primary);">${escapeHtml(data.partyId)}</code>
            ${data.organizationName ? ` · Org: <strong>${escapeHtml(data.organizationName)}</strong>` : ''}
            ${data.projectName ? ` · Project: <strong>${escapeHtml(data.projectName)}</strong>` : ''}
          </p>
        </div>

        <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 0.4rem; padding: 0.45rem 0.85rem; background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.75rem; color: var(--mx-text-secondary); font-weight: 600;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background-color: var(--mx-brand-accent);"></span>
            RBAC Persona: ${escapeHtml(data.persona)}
          </div>
          <div style="display: flex; align-items: center; gap: 0.4rem; padding: 0.45rem 0.85rem; background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.75rem; color: var(--mx-text-secondary); font-weight: 600;">
            <span style="width: 7px; height: 7px; border-radius: 50%; background-color: var(--mx-brand-gold);"></span>
            Data Scope Enforced
          </div>
        </div>
      </div>
      ${roleSwitcherMarkup}
    </div>
  `;

  // 1. KPI Metric Cards
  const kpiCardsMarkup = `
    <div class="mx-grid-4">
      ${data.metrics
        .map(m =>
          renderKpiCard({
            label: m.title,
            value: m.value,
            subtitle: m.subtitle,
            status: m.status,
            trend: m.trend ? { value: m.trend, direction: m.trend.startsWith('+') ? 'up' : 'down' } : undefined
          })
        )
        .join('')}
    </div>
  `;

  // 2. Action Items
  const actionsMarkup = `
    <div>
      ${data.actionItems
        .map(a =>
          renderActionCard({
            label: a.label,
            description: a.description,
            targetUrl: a.targetUrl,
            priority: a.priority
          })
        )
        .join('')}
    </div>
  `;

  // 3. Secondary Role-Specific Operational Panels
  const secondaryPanelsMarkup =
    Array.isArray(data.secondaryPanels) && data.secondaryPanels.length > 0
      ? data.secondaryPanels
          .map(panel => {
            const rowsHtml = panel.items
              .map(
                item => `
              <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 0; border-bottom: 1px solid var(--mx-border);">
                <div>
                  <div style="font-weight: 700; font-size: 0.875rem; color: var(--mx-text-heading);">
                    ${item.href ? `<a href="${escapeHtml(item.href)}" style="color: var(--mx-brand-primary); text-decoration: none;">${escapeHtml(item.label)} &rarr;</a>` : escapeHtml(item.label)}
                  </div>
                  ${item.subtext ? `<div style="font-size: 0.75rem; color: var(--mx-text-muted);">${escapeHtml(item.subtext)}</div>` : ''}
                </div>
                <span class="mx-badge mx-badge-${item.status || 'info'}">${escapeHtml(item.value)}</span>
              </div>
            `
              )
              .join('');

            return `
            <div style="margin-top: 1.5rem;">
              ${renderCard({
                title: panel.title,
                subtitle: panel.badge ? `Authorized Scope: ${panel.badge}` : undefined,
                icon: 'layers',
                content: `<div>${rowsHtml}</div>`
              })}
            </div>
          `;
          })
          .join('')
      : '';

  // 4. Activity Table
  const activityTableMarkup = renderTable({
    columns: [
      { key: 'status', header: 'Status', render: (row: any) => renderDomainStatusBadge(row.status) },
      { key: 'description', header: 'Activity Description' },
      {
        key: 'timestamp',
        header: 'Timestamp',
        align: 'right',
        render: (row: any) =>
          `<span style="font-size: 0.8125rem; color: var(--mx-text-muted); font-family: var(--mx-font-mono);">${escapeHtml(row.timestamp)}</span>`
      }
    ],
    data: data.recentActivity,
    emptyTitle: 'No Scoped Activity Recorded',
    emptyMessage: `Zero activity events recorded within your ${data.primaryRole} scope yet.`
  });

  // 5. Alerts & Intelligence
  const alertsMarkup =
    data.alerts.length > 0
      ? `
    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
      ${data.alerts
        .map(al =>
          renderAlert({
            tone: al.severity === 'danger' ? 'danger' : al.severity === 'warning' ? 'warning' : 'info',
            title: al.type,
            message: al.message
          })
        )
        .join('')}
    </div>
  `
      : `
    <div style="padding: 1.25rem 1rem; background-color: var(--mx-surface-muted); border-radius: var(--mx-radius-md); text-align: center; color: var(--mx-text-muted); font-size: 0.84375rem; border: 1px dashed var(--mx-border);">
      Zero active risk flags detected for your ${escapeHtml(data.primaryRole)} scope. All parameters within confidence intervals.
    </div>
  `;

  // 6. Role-Specific Dynamic Charts
  const primaryChartDef = data.charts && data.charts[0];
  const secondaryChartDef = data.charts && data.charts[1];

  const primaryChartHtml = primaryChartDef
    ? renderBarChart(
        primaryChartDef.labels.map((label, idx) => ({
          label,
          value: primaryChartDef.values[idx] ?? 0
        })),
        { unit: primaryChartDef.unit ? ` ${primaryChartDef.unit}` : '', barColor: 'var(--mx-brand-accent)' }
      )
    : renderBarChart(
        data.metrics.map(m => ({
          label: m.title.slice(0, 14),
          value: Number(String(m.value).replace(/[^0-9.]/g, '')) || 1
        })),
        { unit: '', barColor: 'var(--mx-brand-accent)' }
      );

  const palette = ['var(--mx-brand-accent)', 'var(--mx-brand-gold)', 'var(--mx-brand-blue)', 'var(--mx-brand-orange)', '#6366F1', '#14B8A6'];
  const secondaryChartHtml = secondaryChartDef
    ? renderDonutChart(
        secondaryChartDef.labels.map((label, idx) => ({
          label,
          value: Math.max(1, secondaryChartDef.values[idx] ?? 1),
          color: palette[idx % palette.length]
        })),
        { unit: secondaryChartDef.unit ? ` ${secondaryChartDef.unit}` : '', totalLabel: data.primaryRole }
      )
    : '';

  // Main Page Content Assembly
  const content = `
    <!-- Operational Welcome Banner -->
    ${welcomeHero}

    <!-- Top KPI Grid -->
    ${kpiCardsMarkup}

    ${data.primaryRole === 'MADOX_ADMIN' ? `
      <div style="display: flex; flex-direction: column; gap: 1.5rem; margin-bottom: 1.75rem;">
        ${renderSuperAdminVendorSubscriptionControls((data as any).vendorSubscriptionPolicy)}
        ${renderSuperAdminOrgSubscriptionControls((data as any).organizationSubscriptionPolicy)}
      </div>
    ` : ''}

    <!-- 2:1 Main Workspace Split -->
    <div class="mx-grid-2-1">
      <!-- Left Column: Role Operations, Secondary Panels & Scoped Activity -->
      <div>
        ${renderCard({
          title: `${data.primaryRole} Priority Actions`,
          subtitle: `Authorized operational workflows for ${roleTitle}`,
          icon: 'shield-check',
          content: actionsMarkup
        })}

        ${secondaryPanelsMarkup}

        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: activityTitle,
            subtitle: `Scoped records for ${scopeLabel}`,
            icon: 'file-text',
            content: activityTableMarkup
          })}
        </div>
      </div>

      <!-- Right Column: Role-Specific Visual Trends & Risk Alerts -->
      <div>
        ${renderCard({
          title: primaryChartDef ? primaryChartDef.title : `${data.primaryRole} Operational Metrics`,
          subtitle: primaryChartDef?.subtitle || `Live repository telemetry for ${data.primaryRole}`,
          icon: 'chart-bar',
          content: primaryChartHtml
        })}

        ${
          secondaryChartHtml
            ? `
          <div style="margin-top: 1.5rem;">
            ${renderCard({
              title: secondaryChartDef!.title,
              subtitle: secondaryChartDef?.subtitle || `Breakdown within ${scopeLabel}`,
              icon: 'leaf',
              content: secondaryChartHtml
            })}
          </div>
        `
            : ''
        }

        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: 'Scoped Intelligence & Risk Alerts',
            subtitle: 'Epistemic Level 2 diagnostic warnings',
            icon: 'alert-triangle',
            content: alertsMarkup
          })}
        </div>
      </div>
    </div>
  `;

  // Action Bar
  const roleActions = `
    <div style="display: flex; align-items: center; gap: 0.5rem;">
      ${renderButton({
        label: 'View Profile',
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
    title: roleTitle,
    description: `${data.greeting}. Active Role: ${data.primaryRole} · Party: ${data.partyId}`,
    activeNavId: 'dashboard',
    breadcrumbs: [{ label: 'Platform' }, { label: roleTitle }],
    actions: roleActions,
    user: {
      fullName: data.userFullName,
      roles: data.availableRoles,
      activeRole: data.primaryRole,
      partyId: data.partyId,
      organizationName: data.organizationName
    },
    content
  });
}
