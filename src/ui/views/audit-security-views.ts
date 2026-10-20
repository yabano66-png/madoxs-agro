/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 37 — Audit Trail, System Activity & Security Monitoring UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderAppShell, escapeHtml, getIcon } from '../components/shell.ts';
import { renderBadge } from '../components/badges.ts';
import { AUDIT_CATEGORY_LABELS } from '../../services/audit-security-service.ts';
import type {
  AuditTrailQueryResult,
  AuditQueryFilters,
  AuditEventCategory,
  SecurityDashboardMetrics,
  SecurityAlert,
  AuditTrailEvent,
  AuditRetentionPolicy
} from '../../types/audit-security.ts';

export interface AuditSecurityWorkspaceViewProps {
  activeTab: 'explorer' | 'security' | 'alerts' | 'retention';
  user: {
    userId?: string;
    partyId?: string;
    fullName: string;
    email?: string;
    roles?: any[];
    activeRole?: string;
  };
  queryResult: AuditTrailQueryResult;
  filters: AuditQueryFilters;
  securityDashboard?: SecurityDashboardMetrics;
  alerts?: SecurityAlert[];
  selectedAlertDetail?: {
    alert: SecurityAlert;
    supportingEvents: AuditTrailEvent[];
  };
  retentionPolicies?: AuditRetentionPolicy[];
  canManageSecurity: boolean;
  canExportAudit: boolean;
}

function formatOutcomeBadge(outcome: string): string {
  if (outcome === 'SUCCESS') return renderBadge({ label: 'SUCCESS', tone: 'success' });
  if (outcome === 'DENIED') return renderBadge({ label: 'DENIED', tone: 'danger' });
  return renderBadge({ label: outcome || 'FAILURE', tone: 'warning' });
}

function formatSeverityBadge(severity: string): string {
  if (severity === 'CRITICAL' || severity === 'HIGH') {
    return renderBadge({ label: severity, tone: 'danger' });
  }
  if (severity === 'MEDIUM') {
    return renderBadge({ label: severity, tone: 'warning' });
  }
  return renderBadge({ label: severity || 'LOW', tone: 'info' });
}

function formatAlertStatusBadge(status: string): string {
  if (status === 'OPEN') return renderBadge({ label: 'OPEN SIGNAL', tone: 'danger' });
  if (status === 'UNDER_REVIEW') return renderBadge({ label: 'UNDER REVIEW', tone: 'warning' });
  if (status === 'RESOLVED') return renderBadge({ label: 'RESOLVED', tone: 'success' });
  if (status === 'FALSE_POSITIVE') return renderBadge({ label: 'FALSE POSITIVE', tone: 'neutral' });
  return renderBadge({ label: status, tone: 'info' });
}

export function renderAuditSecurityWorkspaceView(props: AuditSecurityWorkspaceViewProps): string {
  const {
    activeTab,
    user,
    queryResult,
    filters,
    securityDashboard,
    alerts = [],
    selectedAlertDetail,
    retentionPolicies = [],
    canManageSecurity,
    canExportAudit
  } = props;

  const integrity = queryResult.integrityStatus;

  const categoryOptions = (Object.entries(AUDIT_CATEGORY_LABELS) as Array<[AuditEventCategory, string]>)
    .map(
      ([code, label]) =>
        `<option value="${escapeHtml(code)}" ${filters.category === code ? 'selected' : ''}>${escapeHtml(label)}</option>`
    )
    .join('');

  // ── TAB 1: AUDIT TRAIL EXPLORER ──────────────────────────
  const explorerRows = queryResult.events
    .map(evt => {
      const hasDiff = Boolean(evt.beforeState || evt.afterState);
      const diffPayload = escapeHtml(
        JSON.stringify(
          {
            eventId: evt.eventId,
            sequenceIndex: evt.sequenceIndex,
            eventType: evt.eventType,
            category: evt.category,
            action: evt.action,
            outcome: evt.outcome,
            actorUserId: evt.actorUserId,
            actorName: evt.actorName,
            actorRole: evt.actorRole,
            actorType: evt.actorType,
            organizationId: evt.organizationId,
            projectId: evt.projectId,
            targetEntityType: evt.targetEntityType,
            targetEntityId: evt.targetEntityId,
            changedFields: evt.changedFields,
            redactedFields: evt.redactedFields,
            beforeState: evt.beforeState,
            afterState: evt.afterState,
            payload: evt.payload,
            payloadHash: evt.payloadHash,
            previousHash: evt.previousHash,
            blockHash: evt.blockHash
          },
          null,
          2
        )
      );

      return `
        <tr style="border-bottom: 1px solid var(--mx-border);">
          <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-size: 0.75rem; color: var(--mx-text-muted); white-space: nowrap;">
            <div>#${evt.sequenceIndex}</div>
            <div>${escapeHtml(new Date(evt.timestamp).toISOString().replace('T', ' ').slice(0, 19))} UTC</div>
          </td>
          <td style="padding: 0.75rem 1rem;">
            <div style="font-weight: 600; font-size: 0.85rem; color: var(--mx-text-heading);">${escapeHtml(evt.eventType)}</div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${escapeHtml(AUDIT_CATEGORY_LABELS[evt.category] || evt.category)}</div>
          </td>
          <td style="padding: 0.75rem 1rem; font-size: 0.8125rem;">
            <div style="font-weight: 600;">${escapeHtml(evt.actorName || evt.actorUserId)}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">
              ${escapeHtml(evt.actorType)} ${evt.actorRole ? `• ${escapeHtml(String(evt.actorRole))}` : ''}
              ${evt.organizationId ? `• Org: ${escapeHtml(evt.organizationId)}` : ''}
            </div>
          </td>
          <td style="padding: 0.75rem 1rem; font-size: 0.8125rem;">
            <div style="font-family: var(--mx-font-mono); font-size: 0.75rem;">
              ${escapeHtml(evt.targetEntityType)}: ${
                evt.canNavigateToTarget && evt.targetDestinationUrl
                  ? `<a href="${escapeHtml(evt.targetDestinationUrl)}" style="color: var(--mx-gold); text-decoration: underline;">${escapeHtml(evt.targetReferenceCode || evt.targetEntityId)}</a>`
                  : `<span>${escapeHtml(evt.targetReferenceCode || evt.targetEntityId)}</span>`
              }
            </div>
            <div style="font-size: 0.78rem; color: var(--mx-text-secondary); margin-top: 2px;">${escapeHtml(evt.summary)}</div>
            ${
              evt.redactedFields.length > 0
                ? `<div style="font-size: 0.7rem; color: var(--mx-warning-text, #D4A853); margin-top: 2px;">Redacted fields: ${escapeHtml(evt.redactedFields.join(', '))}</div>`
                : ''
            }
          </td>
          <td style="padding: 0.75rem 1rem; white-space: nowrap;">
            ${formatOutcomeBadge(evt.outcome)}
          </td>
          <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-size: 0.7rem; color: var(--mx-success-solid, #22C55E);">
            <span title="Block Hash: ${escapeHtml(evt.blockHash)}&#10;Prev Hash: ${escapeHtml(evt.previousHash)}">
              ${escapeHtml(evt.blockHash.slice(0, 14))}…
            </span>
          </td>
          <td style="padding: 0.75rem 1rem; text-align: right; white-space: nowrap;">
            <button type="button" class="mx-btn mx-btn-ghost" style="padding: 4px 10px; font-size: 0.75rem;" onclick="showAuditEventModal('${escapeHtml(evt.eventId)}')">
              ${hasDiff ? 'Inspect Diff' : 'Details'}
            </button>
            <pre id="audit-json-${escapeHtml(evt.eventId)}" style="display:none;">${diffPayload}</pre>
          </td>
        </tr>
      `;
    })
    .join('');

  const explorerHtml = `
    <div class="mx-card" style="padding: 1.25rem; margin-bottom: 1.25rem;">
      <form method="GET" action="/admin/audit" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem; align-items: end;">
        <input type="hidden" name="tab" value="explorer" />
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--mx-text-muted); margin-bottom:4px;">Search Events</label>
          <input type="search" name="q" value="${escapeHtml(filters.q || '')}" placeholder="Event ID, summary, actor, record..." class="mx-input" style="width:100%;" />
        </div>
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--mx-text-muted); margin-bottom:4px;">Category</label>
          <select name="category" class="mx-input" style="width:100%;">
            <option value="ALL">All Categories (${queryResult.pagination.totalEvents})</option>
            ${categoryOptions}
          </select>
        </div>
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--mx-text-muted); margin-bottom:4px;">Outcome</label>
          <select name="outcome" class="mx-input" style="width:100%;">
            <option value="ALL" ${!filters.outcome || filters.outcome === 'ALL' ? 'selected' : ''}>All Outcomes</option>
            <option value="SUCCESS" ${filters.outcome === 'SUCCESS' ? 'selected' : ''}>SUCCESS</option>
            <option value="FAILURE" ${filters.outcome === 'FAILURE' ? 'selected' : ''}>FAILURE</option>
            <option value="DENIED" ${filters.outcome === 'DENIED' ? 'selected' : ''}>DENIED</option>
          </select>
        </div>
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--mx-text-muted); margin-bottom:4px;">Actor User ID</label>
          <input type="text" name="actorUserId" value="${escapeHtml(filters.actorUserId || '')}" placeholder="e.g. usr_... or SYSTEM" class="mx-input" style="width:100%;" />
        </div>
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--mx-text-muted); margin-bottom:4px;">Affected Record ID</label>
          <input type="text" name="targetEntityId" value="${escapeHtml(filters.targetEntityId || '')}" placeholder="e.g. ORD-2026-10001" class="mx-input" style="width:100%;" />
        </div>
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--mx-text-muted); margin-bottom:4px;">Organization ID</label>
          <input type="text" name="organizationId" value="${escapeHtml(filters.organizationId || '')}" placeholder="org_..." class="mx-input" style="width:100%;" />
        </div>
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--mx-text-muted); margin-bottom:4px;">Start Date</label>
          <input type="date" name="startDate" value="${escapeHtml(filters.startDate || '')}" class="mx-input" style="width:100%;" />
        </div>
        <div>
          <label style="display:block; font-size:0.75rem; color:var(--mx-text-muted); margin-bottom:4px;">End Date</label>
          <input type="date" name="endDate" value="${escapeHtml(filters.endDate || '')}" class="mx-input" style="width:100%;" />
        </div>
        <div style="display:flex; gap:8px;">
          <button type="submit" class="mx-btn mx-btn-primary">Filter Trail</button>
          <a href="/admin/audit?tab=explorer" class="mx-btn mx-btn-ghost">Reset</a>
        </div>
      </form>

      ${
        canExportAudit
          ? `
        <div style="margin-top: 1rem; padding-top: 0.75rem; border-top: 1px solid var(--mx-border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
          <span style="font-size: 0.78rem; color: var(--mx-text-muted);">
            Showing <strong>${queryResult.events.length}</strong> of <strong>${queryResult.pagination.totalEvents}</strong> authorized audit records (Page ${queryResult.pagination.page} of ${queryResult.pagination.totalPages}). All secrets &amp; tokens are automatically redacted.
          </span>
          <div style="display:flex; gap:8px;">
            <button type="button" class="mx-btn mx-btn-ghost" style="font-size:0.78rem;" onclick="exportAuditRecords('CSV')">Export Redacted CSV</button>
            <button type="button" class="mx-btn mx-btn-ghost" style="font-size:0.78rem;" onclick="exportAuditRecords('JSON')">Export Redacted JSON</button>
          </div>
        </div>
      `
          : ''
      }
    </div>

    <div class="mx-card" style="overflow-x: auto;">
      <table style="width: 100%; border-collapse: collapse; text-align: left;">
        <thead>
          <tr style="background: var(--mx-surface-muted); border-bottom: 1px solid var(--mx-border);">
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Seq / Timestamp (UTC)</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Event &amp; Category</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Actor &amp; Scope</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Affected Record &amp; Summary</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Outcome</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Chain Hash</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted); text-align: right;">Inspect</th>
          </tr>
        </thead>
        <tbody>
          ${
            explorerRows ||
            `<tr><td colspan="7" style="padding: 2.5rem; text-align: center; color: var(--mx-text-muted);">No audit events match the selected filters within your authorized boundary.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  // ── TAB 2: SECURITY MONITORING DASHBOARD ─────────────────
  let securityHtml = '';
  if (securityDashboard) {
    const ind = securityDashboard.recordedEventIndicators;
    const alrt = securityDashboard.alertIndicators;

    const rulesRows = securityDashboard.detectionRules
      .map(
        r => `
        <tr style="border-bottom: 1px solid var(--mx-border);">
          <td style="padding: 0.75rem 1rem;">
            <div style="font-weight: 600; font-size: 0.85rem;">${escapeHtml(r.name)}</div>
            <div style="font-family: var(--mx-font-mono); font-size: 0.72rem; color: var(--mx-text-muted);">${escapeHtml(r.ruleCode)}</div>
            <div style="font-size: 0.78rem; color: var(--mx-text-secondary); margin-top: 2px;">${escapeHtml(r.description)}</div>
          </td>
          <td style="padding: 0.75rem 1rem;">${formatSeverityBadge(r.severity)}</td>
          <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-size: 0.8rem;">
            &ge; ${r.thresholdCount} events / ${r.windowMinutes}m
            <div style="font-size: 0.7rem; color: var(--mx-text-muted);">Dedup window: ${r.deduplicationWindowMinutes}m</div>
          </td>
          <td style="padding: 0.75rem 1rem;">
            ${renderBadge({ label: r.enabled ? 'ENABLED' : 'DISABLED', tone: r.enabled ? 'success' : 'neutral' })}
          </td>
        </tr>
      `
      )
      .join('');

    securityHtml = `
      <div style="margin-bottom: 1.25rem;">
        <h3 style="margin: 0 0 0.5rem 0; font-size: 1rem;">Recorded Audit Event Indicators (Factual Journal Counts)</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0.85rem;">
          <div class="mx-card" style="padding: 1rem;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Failed Auth Attempts</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${ind.failedAuthenticationAttempts}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Login &amp; OTP failures recorded</div>
          </div>
          <div class="mx-card" style="padding: 1rem;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Unauthorized Access Events</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${ind.unauthorizedAccessEvents}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">AUTH_DENIED enforcement blocks</div>
          </div>
          <div class="mx-card" style="padding: 1rem;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Role &amp; Permission Changes</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${ind.permissionAndRoleChanges}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Role governance modifications</div>
          </div>
          <div class="mx-card" style="padding: 1rem;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Sensitive Exports</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${ind.sensitiveExportEvents}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Logged report &amp; audit exports</div>
          </div>
          <div class="mx-card" style="padding: 1rem;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Invalid Session/Tokens</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${ind.invalidSessionOrTokenEvents}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Expired/revoked token attempts</div>
          </div>
          <div class="mx-card" style="padding: 1rem;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Audit Processing Failures</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${ind.auditProcessingFailures}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Journal write/listener errors</div>
          </div>
        </div>
      </div>

      <div style="margin-bottom: 1.25rem;">
        <h3 style="margin: 0 0 0.5rem 0; font-size: 1rem;">Security Alert Classification (Signals vs Confirmed Incidents vs False Positives)</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 0.85rem;">
          <div class="mx-card" style="padding: 1rem; border-left: 3px solid #EF4444;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Open Signals (Unreviewed)</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${alrt.openAlerts}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Automated threshold signals awaiting triage</div>
          </div>
          <div class="mx-card" style="padding: 1rem; border-left: 3px solid #F59E0B;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Under Active Investigation</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${alrt.underReviewAlerts}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Assigned to security reviewer</div>
          </div>
          <div class="mx-card" style="padding: 1rem; border-left: 3px solid #10B981;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Confirmed Incidents (Resolved)</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${alrt.resolvedConfirmedIncidents}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Verified by human investigation</div>
          </div>
          <div class="mx-card" style="padding: 1rem; border-left: 3px solid #6B7280;">
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase;">Dismissed False Positives</div>
            <div style="font-size: 1.6rem; font-weight: 700; margin-top: 4px;">${alrt.falsePositiveAlerts}</div>
            <div style="font-size: 0.72rem; color: var(--mx-text-muted);">Reviewed benign operational activity</div>
          </div>
        </div>
      </div>

      <div class="mx-card" style="padding: 1.25rem; margin-bottom: 1.25rem;">
        <h3 style="margin: 0 0 0.75rem 0; font-size: 1rem;">Configured Security Signal Detection Rules &amp; Thresholds</h3>
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; text-align: left;">
            <thead>
              <tr style="background: var(--mx-surface-muted); border-bottom: 1px solid var(--mx-border);">
                <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Rule &amp; Rationale</th>
                <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Severity</th>
                <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Threshold &amp; Window</th>
                <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Status</th>
              </tr>
            </thead>
            <tbody>
              ${rulesRows}
            </tbody>
          </table>
        </div>
      </div>

      <div class="mx-card" style="padding: 1.25rem;">
        <h3 style="margin: 0 0 0.5rem 0; font-size: 1rem;">Architectural Monitoring Capabilities &amp; Documented Limitations</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1rem; font-size: 0.82rem;">
          <div>
            <strong style="color: var(--mx-gold); display:block; margin-bottom:6px;">Implemented Capabilities</strong>
            <ul style="margin:0; padding-left:1.2rem; color:var(--mx-text-secondary); line-height:1.5;">
              ${securityDashboard.monitoringCapabilitiesAndLimitations.implementedCapabilities
                .map(c => `<li style="margin-bottom:4px;">${escapeHtml(c)}</li>`)
                .join('')}
            </ul>
          </div>
          <div>
            <strong style="color: #F59E0B; display:block; margin-bottom:6px;">Documented Architectural Limitations</strong>
            <ul style="margin:0; padding-left:1.2rem; color:var(--mx-text-secondary); line-height:1.5;">
              ${securityDashboard.monitoringCapabilitiesAndLimitations.documentedLimitations
                .map(l => `<li style="margin-bottom:4px;">${escapeHtml(l)}</li>`)
                .join('')}
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  // ── TAB 3: ALERT INVESTIGATION WORKSPACE ─────────────────
  const alertsRows = alerts
    .map(
      a => `
      <tr style="border-bottom: 1px solid var(--mx-border);">
        <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-size: 0.78rem;">
          <a href="/admin/security?tab=alerts&alertId=${encodeURIComponent(a.alertId)}" style="color: var(--mx-gold); font-weight: 600;">
            ${escapeHtml(a.alertNumber)}
          </a>
          <div style="font-size: 0.7rem; color: var(--mx-text-muted);">${escapeHtml(new Date(a.lastObservedAt).toISOString().slice(0, 19).replace('T', ' '))}</div>
        </td>
        <td style="padding: 0.75rem 1rem;">
          <div style="font-weight: 600; font-size: 0.85rem;">${escapeHtml(a.title)}</div>
          <div style="font-size: 0.78rem; color: var(--mx-text-secondary); margin-top: 2px;">${escapeHtml(a.reasonSummary)}</div>
        </td>
        <td style="padding: 0.75rem 1rem;">${formatSeverityBadge(a.severity)}</td>
        <td style="padding: 0.75rem 1rem;">${formatAlertStatusBadge(a.status)}</td>
        <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-size: 0.8rem;">
          ${a.occurrenceCount}x (${a.supportingEventIds.length} events)
        </td>
        <td style="padding: 0.75rem 1rem; font-size: 0.8rem;">
          ${escapeHtml(a.assignedReviewerName || a.assignedReviewerUserId || 'Unassigned')}
        </td>
        <td style="padding: 0.75rem 1rem; text-align: right;">
          <a href="/admin/security?tab=alerts&alertId=${encodeURIComponent(a.alertId)}" class="mx-btn mx-btn-primary" style="padding: 4px 10px; font-size: 0.75rem;">
            Investigate
          </a>
        </td>
      </tr>
    `
    )
    .join('');

  const selectedAlertHtml = selectedAlertDetail
    ? (() => {
        const a = selectedAlertDetail.alert;
        const notesHtml = a.investigationNotes
          .map(
            n => `
            <div style="padding: 0.65rem; border: 1px solid var(--mx-border); border-radius: 6px; margin-bottom: 0.5rem;">
              <div style="font-size: 0.75rem; color: var(--mx-text-muted); display:flex; justify-content:space-between;">
                <strong>${escapeHtml(n.authorName)} (${escapeHtml(n.authorRole)})</strong>
                <span>${escapeHtml(new Date(n.createdAt).toISOString().slice(0, 19).replace('T', ' '))} UTC</span>
              </div>
              <div style="font-size: 0.85rem; margin-top: 4px;">${escapeHtml(n.noteText)}</div>
            </div>
          `
          )
          .join('');

        const supportingHtml = selectedAlertDetail.supportingEvents
          .map(
            e => `
            <div style="padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--mx-border); font-size: 0.78rem; display:flex; justify-content:space-between; gap:12px;">
              <div>
                <span style="font-family:var(--mx-font-mono); color:var(--mx-gold);">#${e.sequenceIndex} (${escapeHtml(e.eventId)})</span>
                <strong>${escapeHtml(e.eventType)}</strong> — ${escapeHtml(e.summary)}
              </div>
              <span style="font-family:var(--mx-font-mono); color:var(--mx-text-muted); white-space:nowrap;">${escapeHtml(e.timestamp.slice(0, 19).replace('T', ' '))}</span>
            </div>
          `
          )
          .join('');

        return `
          <div class="mx-card" style="padding: 1.25rem; margin-bottom: 1.25rem; border: 1px solid var(--mx-gold);">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px; margin-bottom:1rem;">
              <div>
                <div style="font-family:var(--mx-font-mono); font-size:0.78rem; color:var(--mx-gold);">${escapeHtml(a.alertNumber)} • ${escapeHtml(a.ruleCode)} • ${escapeHtml(a.classification)}</div>
                <h3 style="margin:4px 0; font-size:1.15rem;">${escapeHtml(a.title)}</h3>
                <p style="margin:4px 0 0 0; font-size:0.85rem; color:var(--mx-text-secondary);">${escapeHtml(a.reasonSummary)}</p>
              </div>
              <div style="display:flex; gap:8px; align-items:center;">
                ${formatSeverityBadge(a.severity)}
                ${formatAlertStatusBadge(a.status)}
              </div>
            </div>

            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
              <div style="padding: 0.85rem; background: var(--mx-surface-muted); border-radius: 8px;">
                <h4 style="margin:0 0 8px 0; font-size:0.85rem;">Update Alert Status / Resolution</h4>
                <div style="display:flex; flex-direction:column; gap:8px;">
                  <select id="alertStatusSelect" class="mx-input">
                    <option value="UNDER_REVIEW" ${a.status === 'UNDER_REVIEW' ? 'selected' : ''}>UNDER_REVIEW</option>
                    <option value="RESOLVED" ${a.status === 'RESOLVED' ? 'selected' : ''}>RESOLVED</option>
                    <option value="FALSE_POSITIVE" ${a.status === 'FALSE_POSITIVE' ? 'selected' : ''}>FALSE_POSITIVE (Dismiss with reason)</option>
                    <option value="OPEN" ${a.status === 'OPEN' ? 'selected' : ''}>OPEN</option>
                  </select>
                  <input type="text" id="alertStatusReason" class="mx-input" placeholder="Mandatory resolution or false-positive reason..." />
                  <label style="font-size:0.78rem; display:flex; align-items:center; gap:6px;">
                    <input type="checkbox" id="alertConfirmedIncident" ${a.confirmedIncident ? 'checked' : ''} />
                    Mark as Confirmed Security Incident upon resolution
                  </label>
                  <button type="button" class="mx-btn mx-btn-primary" onclick="submitAlertStatus('${escapeHtml(a.alertId)}')">Record Status Decision</button>
                </div>
              </div>

              <div style="padding: 0.85rem; background: var(--mx-surface-muted); border-radius: 8px;">
                <h4 style="margin:0 0 8px 0; font-size:0.85rem;">Assign Reviewer &amp; Add Investigation Note</h4>
                <div style="display:flex; gap:6px; margin-bottom:8px;">
                  <input type="text" id="alertAssigneeInput" class="mx-input" value="${escapeHtml(a.assignedReviewerUserId || user.userId || '')}" placeholder="Reviewer userId..." style="flex:1;" />
                  <button type="button" class="mx-btn mx-btn-ghost" onclick="submitAlertAssign('${escapeHtml(a.alertId)}')">Assign</button>
                </div>
                <div style="display:flex; gap:6px;">
                  <input type="text" id="alertNoteInput" class="mx-input" placeholder="Append immutable investigation note..." style="flex:1;" />
                  <button type="button" class="mx-btn mx-btn-primary" onclick="submitAlertNote('${escapeHtml(a.alertId)}')">Add Note</button>
                </div>
              </div>
            </div>

            <div style="margin-bottom: 1rem;">
              <h4 style="margin:0 0 6px 0; font-size:0.85rem;">Investigation Notes (${a.investigationNotes.length})</h4>
              ${notesHtml || `<div style="font-size:0.8rem; color:var(--mx-text-muted);">No investigation notes recorded yet.</div>`}
            </div>

            <div>
              <h4 style="margin:0 0 6px 0; font-size:0.85rem;">Supporting Audit Events (${selectedAlertDetail.supportingEvents.length})</h4>
              <div style="border: 1px solid var(--mx-border); border-radius: 6px; overflow: hidden;">
                ${supportingHtml || `<div style="padding:0.75rem; font-size:0.8rem; color:var(--mx-text-muted);">No linked audit events.</div>`}
              </div>
            </div>
          </div>
        `;
      })()
    : '';

  const alertsHtml = `
    ${selectedAlertHtml}
    <div class="mx-card" style="overflow-x: auto;">
      <div style="padding: 1rem; border-bottom: 1px solid var(--mx-border); display:flex; justify-content:space-between; align-items:center;">
        <h3 style="margin:0; font-size:1rem;">Security Alerts &amp; Signals Queue (${alerts.length})</h3>
        <span style="font-size:0.78rem; color:var(--mx-text-muted);">Every alert status change and note is recorded in the cryptographic audit trail.</span>
      </div>
      <table style="width: 100%; border-collapse: collapse; text-align: left;">
        <thead>
          <tr style="background: var(--mx-surface-muted); border-bottom: 1px solid var(--mx-border);">
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Alert #</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Signal &amp; Explanation</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Severity</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Status</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Occurrences</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Reviewer</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted); text-align: right;">Action</th>
          </tr>
        </thead>
        <tbody>
          ${
            alertsRows ||
            `<tr><td colspan="7" style="padding: 2.5rem; text-align: center; color: var(--mx-text-muted);">No security alerts currently open or matching filters.</td></tr>`
          }
        </tbody>
      </table>
    </div>
  `;

  // ── TAB 4: RETENTION POLICIES & PRIVACY GOVERNANCE ───────
  const retentionRows = retentionPolicies
    .map(
      p => `
      <tr style="border-bottom: 1px solid var(--mx-border);">
        <td style="padding: 0.75rem 1rem;">
          <div style="font-weight: 600; font-size: 0.85rem;">${escapeHtml(p.categoryLabel)}</div>
          <div style="font-family: var(--mx-font-mono); font-size: 0.72rem; color: var(--mx-text-muted);">${escapeHtml(p.category)}</div>
        </td>
        <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-size: 0.82rem;">
          <strong>${p.retentionDays} days</strong>
          <div style="font-size: 0.7rem; color: var(--mx-text-muted);">Min Floor: ${p.minRequiredDays} days</div>
        </td>
        <td style="padding: 0.75rem 1rem;">
          ${renderBadge({ label: p.legalHoldActive ? 'LEGAL HOLD ACTIVE' : 'STANDARD', tone: p.legalHoldActive ? 'warning' : 'neutral' })}
        </td>
        <td style="padding: 0.75rem 1rem; font-size: 0.78rem; color: var(--mx-text-secondary);">
          ${escapeHtml(p.complianceNote)}
        </td>
      </tr>
    `
    )
    .join('');

  const retentionHtml = `
    <div class="mx-card" style="overflow-x: auto;">
      <div style="padding: 1rem; border-bottom: 1px solid var(--mx-border);">
        <h3 style="margin:0; font-size:1rem;">Category Audit Retention Policies &amp; Operational Floors</h3>
        <p style="margin:4px 0 0 0; font-size:0.8rem; color:var(--mx-text-muted);">
          Historical audit evidence is never automatically deleted without an authorized retention policy. Minimum operational floors protect financial, traceability, and security records.
        </p>
      </div>
      <table style="width: 100%; border-collapse: collapse; text-align: left;">
        <thead>
          <tr style="background: var(--mx-surface-muted); border-bottom: 1px solid var(--mx-border);">
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Audit Category</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Configured Retention</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Legal Hold</th>
            <th style="padding: 0.75rem 1rem; font-size: 0.75rem; text-transform: uppercase; color: var(--mx-text-muted);">Compliance &amp; Privacy Governance Note</th>
          </tr>
        </thead>
        <tbody>
          ${retentionRows}
        </tbody>
      </table>
    </div>
  `;

  const activeContent =
    activeTab === 'security' && securityDashboard
      ? securityHtml
      : activeTab === 'alerts'
        ? alertsHtml
        : activeTab === 'retention'
          ? retentionHtml
          : explorerHtml;

  const content = `
    <!-- Cryptographic Hash-Chain Integrity Banner -->
    <div class="mx-card" style="padding: 1rem 1.25rem; margin-bottom: 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; border-left: 4px solid ${
      integrity.valid ? '#22C55E' : '#EF4444'
    };">
      <div>
        <div style="display:flex; align-items:center; gap:8px;">
          <strong>Cryptographic Audit Journal Integrity: ${integrity.valid ? 'VERIFIED (INTACT)' : 'INTEGRITY ALERT'}</strong>
          ${renderBadge({ label: `${integrity.verifiedBlocks}/${integrity.totalBlocks} Blocks Linked`, tone: integrity.valid ? 'success' : 'danger' })}
        </div>
        <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 4px;">
          ${escapeHtml(integrity.guaranteeDescription)}
        </div>
      </div>
      <div style="font-family: var(--mx-font-mono); font-size: 0.72rem; color: var(--mx-text-muted); text-align: right;">
        <div>Head Hash: <strong style="color: var(--mx-gold);">${escapeHtml(integrity.headBlockHash.slice(0, 24))}…</strong></div>
        <div>Verified At: ${escapeHtml(integrity.verifiedAt.slice(0, 19).replace('T', ' '))} UTC</div>
      </div>
    </div>

    <!-- Workspace Tabs -->
    <div style="display: flex; gap: 8px; margin-bottom: 1.25rem; flex-wrap: wrap;">
      <a href="/admin/audit?tab=explorer" class="mx-btn ${activeTab === 'explorer' ? 'mx-btn-primary' : 'mx-btn-ghost'}">
        Audit Trail Explorer (${queryResult.pagination.totalEvents})
      </a>
      ${
        canManageSecurity
          ? `
        <a href="/admin/security?tab=security" class="mx-btn ${activeTab === 'security' ? 'mx-btn-primary' : 'mx-btn-ghost'}">
          Security Monitoring Dashboard
        </a>
        <a href="/admin/security?tab=alerts" class="mx-btn ${activeTab === 'alerts' ? 'mx-btn-primary' : 'mx-btn-ghost'}">
          Alert Investigation Queue (${alerts.filter(a => a.status === 'OPEN' || a.status === 'UNDER_REVIEW').length})
        </a>
        <a href="/admin/audit?tab=retention" class="mx-btn ${activeTab === 'retention' ? 'mx-btn-primary' : 'mx-btn-ghost'}">
          Retention &amp; Privacy Policies
        </a>
      `
          : ''
      }
    </div>

    ${activeContent}

    <!-- Event Snapshot & Diff Inspection Modal -->
    <div id="auditEventModal" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.75); z-index:9999; align-items:center; justify-content:center; padding:20px;">
      <div class="mx-card" style="max-width:760px; width:100%; max-height:85vh; display:flex; flex-direction:column; padding:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.75rem;">
          <h3 style="margin:0; font-size:1rem;">Audit Event Snapshot &amp; Redacted Diff</h3>
          <button type="button" class="mx-btn mx-btn-ghost" onclick="document.getElementById('auditEventModal').style.display='none'">Close</button>
        </div>
        <pre id="auditEventModalBody" style="flex:1; overflow:auto; background:var(--mx-surface-muted); padding:1rem; border-radius:8px; font-family:var(--mx-font-mono); font-size:0.75rem; margin:0;"></pre>
      </div>
    </div>

    <script>
      function showAuditEventModal(eventId) {
        var el = document.getElementById('audit-json-' + eventId);
        var modal = document.getElementById('auditEventModal');
        var body = document.getElementById('auditEventModalBody');
        if (el && modal && body) {
          body.textContent = el.textContent;
          modal.style.display = 'flex';
        }
      }

      async function exportAuditRecords(format) {
        var url = '/api/v1/audit/export?format=' + encodeURIComponent(format);
        window.open(url, '_blank');
      }

      async function submitAlertStatus(alertId) {
        var status = document.getElementById('alertStatusSelect').value;
        var reason = document.getElementById('alertStatusReason').value;
        var confirmedIncident = document.getElementById('alertConfirmedIncident').checked;
        if (!reason || !reason.trim()) {
          alert('Please enter a resolution or false-positive reason.');
          return;
        }
        var res = await fetch('/api/v1/security/alerts/' + encodeURIComponent(alertId) + '/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: status, reason: reason, confirmedIncident: confirmedIncident })
        });
        if (res.ok) window.location.reload();
        else {
          var data = await res.json().catch(function(){ return {}; });
          alert(data.error || 'Failed to update alert status');
        }
      }

      async function submitAlertAssign(alertId) {
        var reviewerUserId = document.getElementById('alertAssigneeInput').value;
        var res = await fetch('/api/v1/security/alerts/' + encodeURIComponent(alertId) + '/assign', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reviewerUserId: reviewerUserId })
        });
        if (res.ok) window.location.reload();
        else {
          var data = await res.json().catch(function(){ return {}; });
          alert(data.error || 'Failed to assign reviewer');
        }
      }

      async function submitAlertNote(alertId) {
        var noteText = document.getElementById('alertNoteInput').value;
        if (!noteText || !noteText.trim()) return;
        var res = await fetch('/api/v1/security/alerts/' + encodeURIComponent(alertId) + '/notes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ noteText: noteText })
        });
        if (res.ok) window.location.reload();
        else {
          var data = await res.json().catch(function(){ return {}; });
          alert(data.error || 'Failed to add note');
        }
      }
    </script>
  `;

  return renderAppShell({
    title:
      activeTab === 'security' || activeTab === 'alerts'
        ? 'Security Monitoring & Incident Review Center'
        : 'Audit Trail & System Activity Center',
    description:
      'Tamper-evident SHA-256 hash-chained audit trail, threshold-based security signal monitoring, and alert investigation workspace.',
    activeNavId: activeTab === 'security' || activeTab === 'alerts' ? 'admin_security' : 'admin_audit',
    breadcrumbs: ['Administration', 'Audit & Security Monitoring'],
    user,
    content
  });
}
