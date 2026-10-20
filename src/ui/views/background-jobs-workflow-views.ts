/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 40 — Background Jobs, Scheduled Tasks & Workflow Automation Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderBadge } from '../components/badges.ts';
import type {
  BackgroundJobStatus,
  BackgroundJobsDashboardSummary
} from '../../types/entities.ts';

export interface BackgroundJobsWorkspaceViewProps {
  user?: any;
  activeTab?: 'queue' | 'schedules' | 'workflows' | 'deadletter';
  selectedStatus?: BackgroundJobStatus | 'ALL';
  dashboard: BackgroundJobsDashboardSummary;
}

function renderJobStatusBadge(status: BackgroundJobStatus, isDeadLettered?: boolean): string {
  if (isDeadLettered && status === 'FAILED') {
    return renderBadge('DEAD-LETTERED (FAILED)', 'danger');
  }
  switch (status) {
    case 'COMPLETED':
      return renderBadge('COMPLETED', 'success');
    case 'PROCESSING':
      return renderBadge('PROCESSING (LEASED)', 'info');
    case 'QUEUED':
    case 'PENDING':
      return renderBadge(status, 'neutral');
    case 'RETRYING':
      return renderBadge('RETRYING (BACKOFF)', 'warning');
    case 'FAILED':
      return renderBadge('FAILED', 'danger');
    case 'CANCELLED':
    default:
      return renderBadge('CANCELLED', 'neutral');
  }
}

export function renderBackgroundJobsWorkspaceView(
  props: BackgroundJobsWorkspaceViewProps
): string {
  const activeTab = props.activeTab || 'queue';
  const selectedStatus = props.selectedStatus || 'ALL';
  const d = props.dashboard;

  const userRoles: string[] = props.user?.roles || [props.user?.activeRole || 'FARMER'];
  const isSuperAdmin = userRoles.includes('MADOX_ADMIN');

  const filteredJobs =
    selectedStatus === 'ALL'
      ? d.recentJobs
      : d.recentJobs.filter(j => j.status === selectedStatus);

  const kpiCardsHtml = `
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:14px; margin-bottom:20px;">
      <div class="card" style="padding:16px; border-left:4px solid var(--color-primary);">
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--color-text-muted);">Total Tracked Jobs</div>
        <div style="font-size:24px; font-weight:800; margin-top:4px;">${d.totalJobs}</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">${d.completedCount} completed &bull; ${d.pendingOrQueuedCount} queued</div>
      </div>
      <div class="card" style="padding:16px; border-left:4px solid #0284c7;">
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--color-text-muted);">Active Worker Leases</div>
        <div style="font-size:24px; font-weight:800; margin-top:4px; color:#0284c7;">${d.processingCount}</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">${d.retryingCount} in exponential backoff</div>
      </div>
      <div class="card" style="padding:16px; border-left:4px solid ${d.deadLetterCount > 0 ? '#dc2626' : '#16a34a'};">
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--color-text-muted);">Dead-Letter Queue</div>
        <div style="font-size:24px; font-weight:800; margin-top:4px; color:${d.deadLetterCount > 0 ? '#dc2626' : '#16a34a'};">${d.deadLetterCount}</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">${d.cancelledCount} cancelled jobs</div>
      </div>
      <div class="card" style="padding:16px; border-left:4px solid #7c3aed;">
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--color-text-muted);">Scheduled Cron Tasks</div>
        <div style="font-size:24px; font-weight:800; margin-top:4px; color:#7c3aed;">${d.activeSchedulesCount} / ${d.scheduledTasks.length}</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">Overlap-protected &bull; Africa/Lagos &amp; UTC</div>
      </div>
      <div class="card" style="padding:16px; border-left:4px solid #0d9488;">
        <div style="font-size:11px; font-weight:700; text-transform:uppercase; color:var(--color-text-muted);">Workflow Automation</div>
        <div style="font-size:24px; font-weight:800; margin-top:4px; color:#0d9488;">${d.workflowDefinitionsCount} Workflows</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">${d.activeWorkflowInstancesCount} tracked instances &bull; ${d.automationRules.length} rules</div>
      </div>
    </div>
  `;

  const tabsHtml = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px; border-bottom:1px solid var(--color-border); padding-bottom:10px;">
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <a href="/admin/jobs?tab=queue" class="btn ${activeTab === 'queue' ? 'btn-primary' : 'btn-secondary'} btn-sm">
          Background Job Queue (${d.totalJobs})
        </a>
        <a href="/admin/jobs?tab=schedules" class="btn ${activeTab === 'schedules' ? 'btn-primary' : 'btn-secondary'} btn-sm">
          Scheduled Tasks &amp; Cron (${d.scheduledTasks.length})
        </a>
        <a href="/admin/jobs?tab=workflows" class="btn ${activeTab === 'workflows' ? 'btn-primary' : 'btn-secondary'} btn-sm">
          Business Workflow Automation (${d.workflowDefinitionsCount})
        </a>
        <a href="/admin/jobs?tab=deadletter" class="btn ${activeTab === 'deadletter' ? 'btn-primary' : 'btn-secondary'} btn-sm">
          Dead-Letter &amp; Failure Recovery (${d.deadLetterCount})
        </a>
      </div>
      ${
        isSuperAdmin
          ? `<div style="display:flex; gap:8px;">
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.matipProcessQueueBatch()">
                Process Next Queue Batch
              </button>
              <button type="button" class="btn btn-secondary btn-sm" onclick="window.matipRecoverStaleJobs()">
                Recover Abandoned Leases
              </button>
            </div>`
          : ''
      }
    </div>
  `;

  let tabContentHtml = '';

  if (activeTab === 'queue') {
    const statuses: Array<BackgroundJobStatus | 'ALL'> = [
      'ALL',
      'QUEUED',
      'PROCESSING',
      'RETRYING',
      'COMPLETED',
      'FAILED',
      'CANCELLED'
    ];

    tabContentHtml = `
      <div class="card" style="padding:18px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
          <div>
            <h3 style="margin:0; font-size:16px; font-weight:700;">Background Job Queue &amp; Execution Lifecycle</h3>
            <p style="margin:4px 0 0; font-size:12px; color:var(--color-text-muted);">
              Idempotent background processing with correlation tracing, bounded exponential backoff, and sanitized payloads.
            </p>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${statuses
              .map(
                st => `
              <a href="/admin/jobs?tab=queue&status=${st}" class="btn ${selectedStatus === st ? 'btn-primary' : 'btn-secondary'} btn-sm" style="font-size:11px;">
                ${st}
              </a>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Job ID / Correlation</th>
                <th>Job Type &amp; Name</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Attempts / Backoff</th>
                <th>Timestamps</th>
                <th>Result / Sanitized Error</th>
                ${isSuperAdmin ? '<th>Admin Controls</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${
                filteredJobs.length === 0
                  ? `<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--color-text-muted);">No background jobs match the selected filter.</td></tr>`
                  : filteredJobs
                      .map(
                        j => `
                  <tr>
                    <td style="font-family:monospace; font-size:11px;">
                      <div style="font-weight:700;">${escapeHtml(j.jobId)}</div>
                      <div style="color:var(--color-text-muted);">Corr: ${escapeHtml(j.correlationId)}</div>
                      <div style="color:var(--color-text-muted);">Idem: ${escapeHtml(j.idempotencyKey.slice(0, 22))}</div>
                    </td>
                    <td>
                      <div style="font-weight:700; font-size:13px;">${escapeHtml(j.jobName)}</div>
                      <div style="font-size:11px; color:var(--color-text-muted); margin-top:2px;">
                        <code>${escapeHtml(j.jobType)}</code>
                        ${j.scheduledTaskCode ? ` &bull; Schedule: <code>${escapeHtml(j.scheduledTaskCode)}</code>` : ''}
                        ${j.isNonIdempotentFinancial ? ` &bull; <span style="color:#b45309; font-weight:700;">FINANCIAL LOCK GUARD</span>` : ''}
                      </div>
                    </td>
                    <td>${renderBadge(j.priority, j.priority === 'CRITICAL' ? 'danger' : j.priority === 'HIGH' ? 'warning' : 'neutral')}</td>
                    <td>${renderJobStatusBadge(j.status, j.isDeadLettered)}</td>
                    <td style="font-size:12px;">
                      <div><strong>${j.attemptCount}</strong> / ${j.maxAttempts} attempts</div>
                      ${j.nextRetryAt ? `<div style="font-size:11px; color:#b45309;">Next retry: ${escapeHtml(j.nextRetryAt.slice(11, 19))} UTC</div>` : ''}
                    </td>
                    <td style="font-size:11px; color:var(--color-text-muted);">
                      <div>Created: ${escapeHtml(j.createdAt.slice(0, 19).replace('T', ' '))}</div>
                      ${j.completedAt ? `<div>Done: ${escapeHtml(j.completedAt.slice(0, 19).replace('T', ' '))}</div>` : ''}
                    </td>
                    <td style="font-size:11px; max-width:260px;">
                      ${
                        j.sanitizedErrorSummary
                          ? `<div style="color:#dc2626; font-weight:600;">[${escapeHtml(j.lastErrorCode || 'ERR')}] ${escapeHtml(j.sanitizedErrorSummary)}</div>`
                          : j.resultSummary
                            ? `<code style="font-size:11px;">${escapeHtml(JSON.stringify(j.resultSummary).slice(0, 120))}</code>`
                            : '<span style="color:var(--color-text-muted);">Queued for execution</span>'
                      }
                    </td>
                    ${
                      isSuperAdmin
                        ? `<td>
                            <div style="display:flex; gap:6px; flex-wrap:wrap;">
                              ${
                                j.status === 'FAILED' || j.status === 'RETRYING' || j.status === 'QUEUED'
                                  ? `<button type="button" class="btn btn-primary btn-sm" style="font-size:11px;" onclick="window.matipRetryJob('${escapeHtml(j.jobId)}')">Run / Retry</button>`
                                  : ''
                              }
                              ${
                                j.status !== 'COMPLETED' && j.status !== 'CANCELLED'
                                  ? `<button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;" onclick="window.matipCancelJob('${escapeHtml(j.jobId)}')">Cancel</button>`
                                  : ''
                              }
                            </div>
                          </td>`
                        : ''
                    }
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (activeTab === 'schedules') {
    tabContentHtml = `
      <div class="card" style="padding:18px; margin-bottom:18px;">
        <h3 style="margin:0 0 6px; font-size:16px; font-weight:700;">Scheduled Tasks &amp; Cron Governance</h3>
        <p style="margin:0 0 14px; font-size:12px; color:var(--color-text-muted);">
          Recurring operational tasks with overlap prevention (<code>SKIP_IF_RUNNING</code>), timezone validation, and Module 38 configuration bindings.
        </p>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Task Code &amp; Name</th>
                <th>Schedule &amp; Timezone</th>
                <th>Overlap &amp; Catch-Up</th>
                <th>Module 38 Config / Flag</th>
                <th>Status &amp; Last Run</th>
                ${isSuperAdmin ? '<th>Actions</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${d.scheduledTasks
                .map(
                  s => `
                <tr>
                  <td>
                    <div style="font-weight:700; font-size:13px;">${escapeHtml(s.taskName)}</div>
                    <div style="font-family:monospace; font-size:11px; color:var(--color-text-muted);">${escapeHtml(s.taskCode)}</div>
                    <div style="font-size:11px; color:var(--color-text-muted); margin-top:3px;">${escapeHtml(s.description)}</div>
                  </td>
                  <td style="font-size:12px;">
                    <div><code>${escapeHtml(s.cronExpression)}</code> (${s.intervalMinutes}m)</div>
                    <div style="font-size:11px; color:var(--color-text-muted); margin-top:2px;">TZ: <strong>${escapeHtml(s.timezone)}</strong></div>
                  </td>
                  <td style="font-size:11px;">
                    <div>Overlap: <code>${escapeHtml(s.overlapPolicy)}</code></div>
                    <div>Catch-up: <code>${escapeHtml(s.catchUpPolicy)}</code></div>
                  </td>
                  <td style="font-size:11px;">
                    ${s.configRuleKey ? `<div>Rule: <code>${escapeHtml(s.configRuleKey)}</code></div>` : ''}
                    ${s.featureFlagKey ? `<div>Flag: <code>${escapeHtml(s.featureFlagKey)}</code></div>` : ''}
                    ${!s.configRuleKey && !s.featureFlagKey ? '<span style="color:var(--color-text-muted);">Platform Core</span>' : ''}
                  </td>
                  <td style="font-size:11px;">
                    <div style="margin-bottom:4px;">
                      ${s.isEnabled ? renderBadge('ENABLED', 'success') : renderBadge('DISABLED', 'neutral')}
                      ${s.isRunning ? renderBadge('RUNNING LOCK', 'info') : ''}
                    </div>
                    <div>Last: ${escapeHtml(s.lastRunAt ? s.lastRunAt.slice(0, 19).replace('T', ' ') : 'Never')} (${escapeHtml(s.lastRunStatus || 'N/A')})</div>
                    <div style="color:var(--color-text-muted);">${escapeHtml(s.lastRunSummary || '')}</div>
                  </td>
                  ${
                    isSuperAdmin
                      ? `<td>
                          <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button type="button" class="btn btn-primary btn-sm" style="font-size:11px;" onclick="window.matipRunSchedule('${escapeHtml(s.taskCode)}')">Run Now</button>
                            <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;" onclick="window.matipToggleSchedule('${escapeHtml(s.taskCode)}', ${!s.isEnabled})">
                              ${s.isEnabled ? 'Disable' : 'Enable'}
                            </button>
                          </div>
                        </td>`
                      : ''
                  }
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card" style="padding:18px;">
        <h3 style="margin:0 0 10px; font-size:15px; font-weight:700;">Recent Scheduled Task Execution Audit Log</h3>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Execution ID</th>
                <th>Task Code</th>
                <th>Trigger Source</th>
                <th>Status</th>
                <th>Items / Jobs Enqueued</th>
                <th>Summary</th>
                <th>Started At</th>
              </tr>
            </thead>
            <tbody>
              ${
                d.recentScheduleExecutions.length === 0
                  ? `<tr><td colspan="7" style="text-align:center; padding:18px; color:var(--color-text-muted);">No recent schedule executions recorded in this session yet.</td></tr>`
                  : d.recentScheduleExecutions
                      .map(
                        ex => `
                  <tr>
                    <td style="font-family:monospace; font-size:11px;">${escapeHtml(ex.executionId)}</td>
                    <td><code>${escapeHtml(ex.taskCode)}</code></td>
                    <td style="font-size:11px;">${escapeHtml(ex.triggerSource)}</td>
                    <td>${renderBadge(ex.status, ex.status === 'SUCCEEDED' ? 'success' : ex.status === 'FAILED' ? 'danger' : 'warning')}</td>
                    <td style="font-size:12px;">${ex.itemsProcessed} items &bull; ${ex.jobsEnqueued.length} jobs</td>
                    <td style="font-size:11px;">${escapeHtml(ex.summaryMessage)}</td>
                    <td style="font-size:11px;">${escapeHtml(ex.startedAt.slice(0, 19).replace('T', ' '))}</td>
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (activeTab === 'workflows') {
    tabContentHtml = `
      <div class="card" style="padding:18px; margin-bottom:18px;">
        <h3 style="margin:0 0 6px; font-size:16px; font-weight:700;">Business Workflow Automation Rules &amp; Financial/Compliance Guards</h3>
        <p style="margin:0 0 14px; font-size:12px; color:var(--color-text-muted);">
          Rule-governed workflow automation reuses <code>WorkflowDefinition</code> &amp; <code>WorkflowInstance</code>. Never auto-approves payments, financing applications, compliance decisions, or releases settlements without verified business conditions.
        </p>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Rule Code &amp; Name</th>
                <th>Target Workflow</th>
                <th>Trigger Event</th>
                <th>State Transition</th>
                <th>Automated Side Effects</th>
                <th>Financial / Compliance Guard</th>
              </tr>
            </thead>
            <tbody>
              ${d.automationRules
                .map(
                  r => `
                <tr>
                  <td>
                    <div style="font-weight:700; font-size:13px;">${escapeHtml(r.ruleName)}</div>
                    <div style="font-family:monospace; font-size:11px; color:var(--color-text-muted);">${escapeHtml(r.ruleCode)}</div>
                    <div style="font-size:11px; color:var(--color-text-muted); margin-top:2px;">${escapeHtml(r.description)}</div>
                  </td>
                  <td><code>${escapeHtml(r.workflowCode)}</code></td>
                  <td><code>${escapeHtml(r.triggerEvent)}</code></td>
                  <td style="font-size:11px;">
                    ${
                      r.targetNextState
                        ? `<code>${escapeHtml(r.requiredCurrentState || '*')}</code> &rarr; <code>${escapeHtml(r.targetNextState)}</code>`
                        : '<span style="color:var(--color-text-muted);">Side-Effect Only (No State Mutation)</span>'
                    }
                  </td>
                  <td style="font-size:11px;">
                    ${r.automatedSideEffects.map(se => `<code>${escapeHtml(se)}</code>`).join(', ')}
                  </td>
                  <td>
                    ${
                      r.requiresHumanApprovalForFinancialOrCompliance
                        ? renderBadge('HUMAN SIGNOFF ENFORCED', 'success')
                        : renderBadge('STANDARD', 'neutral')
                    }
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card" style="padding:18px;">
        <h3 style="margin:0 0 10px; font-size:15px; font-weight:700;">Active Workflow Instances &amp; Transition Lineage</h3>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Instance ID</th>
                <th>Workflow Code</th>
                <th>Linked Entity</th>
                <th>Current State</th>
                <th>Transition History</th>
                <th>Updated At</th>
              </tr>
            </thead>
            <tbody>
              ${d.workflowInstances
                .map(
                  inst => `
                <tr>
                  <td style="font-family:monospace; font-size:11px;">${escapeHtml(inst.instanceId)}</td>
                  <td><code>${escapeHtml(inst.workflowId)}</code></td>
                  <td style="font-size:12px;"><strong>${escapeHtml(inst.entityTable)}</strong>: <code>${escapeHtml(inst.entityId)}</code></td>
                  <td>${renderBadge(inst.currentState, 'info')}</td>
                  <td style="font-size:11px;">
                    ${inst.history
                      .map(
                        h =>
                          `<div><code>${escapeHtml(h.from)} &rarr; ${escapeHtml(h.to)}</code> by ${escapeHtml(h.actorPartyId)}</div>`
                      )
                      .join('')}
                  </td>
                  <td style="font-size:11px;">${escapeHtml(inst.updatedAt.slice(0, 19).replace('T', ' '))}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (activeTab === 'deadletter') {
    tabContentHtml = `
      <div class="card" style="padding:18px;">
        <h3 style="margin:0 0 6px; font-size:16px; font-weight:700;">Dead-Letter Queue &amp; Exhausted Failure Recovery</h3>
        <p style="margin:0 0 14px; font-size:12px; color:var(--color-text-muted);">
          Jobs that exhausted bounded retries or encountered permanent/non-idempotent financial lock violations are isolated here for administrative inspection.
        </p>

        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Job ID</th>
                <th>Job Type &amp; Name</th>
                <th>Failure Classification</th>
                <th>Error Code &amp; Sanitized Summary</th>
                <th>Attempts</th>
                ${isSuperAdmin ? '<th>Recovery Actions</th>' : ''}
              </tr>
            </thead>
            <tbody>
              ${
                d.deadLetterJobs.length === 0
                  ? `<tr><td colspan="6" style="text-align:center; padding:24px; color:#16a34a; font-weight:600;">Zero dead-lettered jobs — all background queues are healthy.</td></tr>`
                  : d.deadLetterJobs
                      .map(
                        j => `
                  <tr>
                    <td style="font-family:monospace; font-size:11px;">${escapeHtml(j.jobId)}</td>
                    <td>
                      <div style="font-weight:700;">${escapeHtml(j.jobName)}</div>
                      <div style="font-size:11px; color:var(--color-text-muted);"><code>${escapeHtml(j.jobType)}</code></div>
                    </td>
                    <td>${renderBadge(j.lastFailureClassification || 'PERMANENT', 'danger')}</td>
                    <td style="font-size:11px; color:#dc2626;">
                      <strong>[${escapeHtml(j.lastErrorCode || 'ERROR')}]</strong> ${escapeHtml(j.sanitizedErrorSummary || 'Failed')}
                    </td>
                    <td style="font-size:12px;">${j.attemptCount} / ${j.maxAttempts}</td>
                    ${
                      isSuperAdmin
                        ? `<td>
                            <div style="display:flex; gap:6px;">
                              <button type="button" class="btn btn-primary btn-sm" style="font-size:11px;" onclick="window.matipRetryJob('${escapeHtml(j.jobId)}')">Manual Retry</button>
                              <button type="button" class="btn btn-secondary btn-sm" style="font-size:11px;" onclick="window.matipCancelJob('${escapeHtml(j.jobId)}')">Cancel</button>
                            </div>
                          </td>`
                        : ''
                    }
                  </tr>
                `
                      )
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  const clientScript = `
    <script>
      window.matipProcessQueueBatch = async function() {
        const res = await fetch('/api/v1/jobs/process-next', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ maxBatchSize: 10 })
        });
        if (res.ok) window.location.reload();
        else alert('Failed to process queue batch');
      };

      window.matipRecoverStaleJobs = async function() {
        const res = await fetch('/api/v1/jobs/recover-stale', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        if (res.ok) window.location.reload();
        else alert('Failed to recover stale job leases');
      };

      window.matipRetryJob = async function(jobId) {
        const res = await fetch('/api/v1/jobs/' + encodeURIComponent(jobId) + '/retry', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: 'Administrative manual retry from UI', confirmFinancialIdempotency: true })
        });
        if (res.ok) window.location.reload();
        else {
          const data = await res.json().catch(() => ({}));
          alert(data.error || 'Failed to retry job');
        }
      };

      window.matipCancelJob = async function(jobId) {
        const reason = prompt('Enter cancellation reason (min 5 chars):', 'Cancelled by administrator');
        if (!reason) return;
        const res = await fetch('/api/v1/jobs/' + encodeURIComponent(jobId) + '/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason })
        });
        if (res.ok) window.location.reload();
        else {
          const data = await res.json().catch(() => ({}));
          alert(data.error || 'Failed to cancel job');
        }
      };

      window.matipRunSchedule = async function(taskCode) {
        const res = await fetch('/api/v1/schedules/' + encodeURIComponent(taskCode) + '/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });
        if (res.ok) window.location.reload();
        else {
          const data = await res.json().catch(() => ({}));
          alert(data.error || 'Failed to run scheduled task');
        }
      };

      window.matipToggleSchedule = async function(taskCode, isEnabled) {
        const res = await fetch('/api/v1/schedules/' + encodeURIComponent(taskCode), {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isEnabled })
        });
        if (res.ok) window.location.reload();
        else {
          const data = await res.json().catch(() => ({}));
          alert(data.error || 'Failed to update schedule');
        }
      };
    </script>
  `;

  const bodyHtml = `
    <div style="margin-bottom:18px;">
      <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
        <div>
          <span class="badge badge-info" style="margin-bottom:6px;">MODULE 40 &bull; BACKGROUND JOBS, SCHEDULED TASKS &amp; WORKFLOW AUTOMATION</span>
          <h1 style="margin:0; font-size:22px; font-weight:800;">Background Processing, Cron Scheduler &amp; Workflow Automation</h1>
          <p style="margin:4px 0 0; font-size:13px; color:var(--color-text-muted);">
            Centralized job lifecycle orchestration, exponential backoff retries, dead-letter recovery, overlap-safe cron tasks, and rule-governed workflow state machines.
          </p>
        </div>
      </div>
    </div>
    ${kpiCardsHtml}
    ${tabsHtml}
    ${tabContentHtml}
    ${clientScript}
  `;

  return renderAppShell({
    title: 'Background Jobs & Workflow Automation — Madox MAIP',
    activeNav: '/admin/jobs',
    user: props.user,
    content: bodyHtml
  });
}
