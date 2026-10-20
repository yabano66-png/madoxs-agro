/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 39 — System Integrations, External Services & API Management Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderBadge } from '../components/badges.ts';
import type {
  IntegrationCategory,
  IntegrationOperationalStatus,
  IntegrationImplementationState,
  IntegrationRegistryEntry,
  IntegrationHealthDashboardSummary
} from '../../types/entities.ts';

export interface SystemIntegrationsWorkspaceViewProps {
  user?: any;
  activeTab?: 'registry' | 'credentials' | 'telemetry' | 'history';
  selectedCategory?: IntegrationCategory | 'ALL';
  dashboard: IntegrationHealthDashboardSummary;
}

function renderStatusBadge(status: IntegrationOperationalStatus): string {
  switch (status) {
    case 'ACTIVE':
      return renderBadge('ACTIVE', 'success');
    case 'SANDBOX_ONLY':
      return renderBadge('HERMETIC SANDBOX', 'info');
    case 'AWAITING_CREDENTIALS':
      return renderBadge('AWAITING CREDENTIALS', 'warning');
    case 'DEGRADED':
      return renderBadge('DEGRADED', 'danger');
    case 'DISABLED':
    default:
      return renderBadge('DISABLED', 'neutral');
  }
}

function renderImplementationStateBadge(state: IntegrationImplementationState): string {
  switch (state) {
    case 'IMPLEMENTED_TESTED':
      return renderBadge('IMPLEMENTED & TESTED', 'success');
    case 'HERMETIC_SANDBOX':
      return renderBadge('SANDBOX / DETERMINISTIC', 'info');
    case 'PREPARED_AWAITING_CREDENTIALS':
    default:
      return renderBadge('PREPARED ADAPTER (AWAITING KEYS)', 'warning');
  }
}

function renderModal(opts: { id: string; title: string; bodyHtml: string }): string {
  return `
    <div id="${escapeHtml(opts.id)}" class="modal-backdrop" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.55); z-index:1000; align-items:center; justify-content:center; padding:16px;">
      <div class="card" style="width:100%; max-width:660px; padding:20px; background:#fff; border-radius:10px; box-shadow:0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1px solid var(--color-border); padding-bottom:10px;">
          <h3 style="margin:0; font-size:16px; font-weight:700;">${escapeHtml(opts.title)}</h3>
          <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('${escapeHtml(opts.id)}').style.display='none'">&times;</button>
        </div>
        <div>${opts.bodyHtml}</div>
      </div>
    </div>
  `;
}

export function renderSystemIntegrationsWorkspaceView(
  props: SystemIntegrationsWorkspaceViewProps
): string {
  const activeTab = props.activeTab || 'registry';
  const selectedCategory = props.selectedCategory || 'ALL';
  const d = props.dashboard;

  const userRoles: string[] = props.user?.roles || [props.user?.activeRole || 'FARMER'];
  const isSuperAdmin = userRoles.includes('MADOX_ADMIN');

  const categories: Array<{ code: IntegrationCategory | 'ALL'; label: string }> = [
    { code: 'ALL', label: 'All Categories' },
    { code: 'PAYMENT_GATEWAY', label: 'Payment Gateways' },
    { code: 'EMAIL_DELIVERY', label: 'Email Delivery' },
    { code: 'SMS_MESSAGING', label: 'SMS & OTP Messaging' },
    { code: 'IDENTITY_VERIFICATION', label: 'Identity & KYC' },
    { code: 'DOCUMENT_STORAGE', label: 'Document Storage Vault' },
    { code: 'GEOSPATIAL_ROUTING', label: 'Geospatial & Corridors' },
    { code: 'MARKET_DATA', label: 'Commodity Market Data' }
  ];

  const filteredIntegrations: IntegrationRegistryEntry[] =
    selectedCategory === 'ALL'
      ? d.integrations
      : d.integrations.filter(i => i.category === selectedCategory);

  const kpiCardsHtml = `
    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:14px; margin-bottom:20px;">
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600; text-transform:uppercase;">Registered Adapters</div>
        <div style="font-size:26px; font-weight:800; margin-top:4px;">${d.totalIntegrations}</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">
          ${d.activeCount} Active &bull; ${d.sandboxCount} Sandbox &bull; ${d.awaitingCredentialsCount} Awaiting Keys
        </div>
      </div>
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600; text-transform:uppercase;">Outbound API Reliability</div>
        <div style="font-size:26px; font-weight:800; color:var(--color-success); margin-top:4px;">${d.overallSuccessRatePct}%</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">
          ${d.totalOutboundCalls} total calls &bull; ${d.degradedCount} degraded
        </div>
      </div>
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600; text-transform:uppercase;">Inbound Webhooks Verified</div>
        <div style="font-size:26px; font-weight:800; margin-top:4px;">${d.totalWebhooksProcessed}</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">
          ${d.totalWebhooksDuplicatesBlocked} duplicate replays safely ignored
        </div>
      </div>
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600; text-transform:uppercase;">Security &amp; SSRF Guardrails</div>
        <div style="font-size:18px; font-weight:800; color:var(--color-primary); margin-top:6px;">ENFORCED</div>
        <div style="font-size:12px; color:var(--color-text-muted); margin-top:4px;">
          Host Allowlists &bull; Secret Redaction &bull; HMAC Replay Window
        </div>
      </div>
    </div>
  `;

  const tabsNavHtml = `
    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px; border-bottom:1px solid var(--color-border); padding-bottom:10px;">
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <a href="/admin/integrations?tab=registry&category=${escapeHtml(selectedCategory)}" class="btn btn-${activeTab === 'registry' ? 'primary' : 'secondary'} btn-sm">
          Integration Registry &amp; Adapters (${d.totalIntegrations})
        </a>
        <a href="/admin/integrations?tab=credentials" class="btn btn-${activeTab === 'credentials' ? 'primary' : 'secondary'} btn-sm">
          Credential References &amp; Rotation
        </a>
        <a href="/admin/integrations?tab=telemetry" class="btn btn-${activeTab === 'telemetry' ? 'primary' : 'secondary'} btn-sm">
          Webhooks &amp; Call Telemetry (${d.recentCallLogs.length})
        </a>
        <a href="/admin/integrations?tab=history" class="btn btn-${activeTab === 'history' ? 'primary' : 'secondary'} btn-sm">
          Governance &amp; Audit History (${d.recentChanges.length})
        </a>
      </div>
      <div style="display:flex; gap:8px; align-items:center;">
        <a href="/admin/settings?category=INTEGRATIONS" class="btn btn-secondary btn-sm">Module 38 Integration Rules</a>
        <a href="/admin/audit?category=SYSTEM_CONFIGURATION" class="btn btn-secondary btn-sm">Audit Trail</a>
      </div>
    </div>
  `;

  // ── TAB 1: REGISTRY & ADAPTERS ──────────────────────────────
  const categoryFilterHtml = `
    <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:16px;">
      ${categories
        .map(
          c => `
        <a href="/admin/integrations?tab=registry&category=${escapeHtml(c.code)}"
           class="btn btn-${selectedCategory === c.code ? 'primary' : 'secondary'} btn-sm">
          ${escapeHtml(c.label)}
        </a>
      `
        )
        .join('')}
    </div>
  `;

  const registryCardsHtml = filteredIntegrations
    .map(item => {
      const m = item.healthMetrics;
      const successRate =
        m.totalRequests > 0 ? Math.round((m.successfulRequests / m.totalRequests) * 100) : 100;
      return `
      <div class="card" style="padding:18px; margin-bottom:14px; border-left:4px solid ${
        item.operationalStatus === 'ACTIVE'
          ? 'var(--color-success)'
          : item.operationalStatus === 'DEGRADED'
            ? 'var(--color-danger)'
            : item.operationalStatus === 'AWAITING_CREDENTIALS'
              ? 'var(--color-warning)'
              : 'var(--color-primary)'
      };">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
          <div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              <h3 style="margin:0; font-size:16px; font-weight:700;">${escapeHtml(item.displayName)}</h3>
              <code>${escapeHtml(item.integrationCode)}</code>
              ${renderStatusBadge(item.operationalStatus)}
              ${renderImplementationStateBadge(item.implementationState)}
              ${renderBadge(item.environment, item.environment === 'PRODUCTION' ? 'warning' : 'neutral')}
              ${item.isDefaultForCategory ? renderBadge('DEFAULT ADAPTER', 'success') : ''}
            </div>
            <div style="font-size:13px; color:var(--color-text-muted); margin-top:4px;">
              <strong>Provider:</strong> ${escapeHtml(item.providerName)} &bull;
              <strong>Adapter Class:</strong> <code>${escapeHtml(item.adapterClassName)}</code> &bull;
              <strong>Category:</strong> <code>${escapeHtml(item.category)}</code>
              ${item.fallbackIntegrationCode ? ` &bull; <strong>Fallback:</strong> <code>${escapeHtml(item.fallbackIntegrationCode)}</code>` : ''}
            </div>
          </div>
          ${
            isSuperAdmin
              ? `
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm"
                onclick="runConnectivityDiagnostic('${escapeHtml(item.integrationCode)}')">
                Test Connectivity
              </button>
              <button type="button" class="btn btn-secondary btn-sm"
                onclick="openIntegrationConfigModal('${escapeHtml(item.integrationCode)}', '${escapeHtml(item.baseUrl)}', ${item.timeoutMs}, ${item.rateLimitPerMinute}, ${item.retryPolicy.maxRetries})">
                Configure
              </button>
              <button type="button" class="btn btn-${item.isEnabled ? 'secondary' : 'primary'} btn-sm"
                onclick="toggleIntegrationActivation('${escapeHtml(item.integrationCode)}', ${!item.isEnabled})">
                ${item.isEnabled ? 'Disable' : 'Enable'}
              </button>
            </div>
          `
              : ''
          }
        </div>

        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-top:14px; padding-top:12px; border-top:1px solid var(--color-border); font-size:12px;">
          <div>
            <div style="color:var(--color-text-muted); font-weight:600;">Endpoint &amp; SSRF Allowlist</div>
            <div style="margin-top:2px;"><strong>Base URL:</strong> <code>${escapeHtml(item.baseUrl)}</code></div>
            <div style="margin-top:2px;"><strong>Allowed Hosts:</strong> ${item.allowedHosts.map(h => `<code>${escapeHtml(h)}</code>`).join(', ')}</div>
          </div>
          <div>
            <div style="color:var(--color-text-muted); font-weight:600;">Timeouts, Retries &amp; Rate Limits</div>
            <div style="margin-top:2px;"><strong>Timeout:</strong> ${item.timeoutMs}ms &bull; <strong>Rate Limit:</strong> ${item.rateLimitPerMinute}/min</div>
            <div style="margin-top:2px;"><strong>Retry Policy:</strong> Max ${item.retryPolicy.maxRetries} retries (${item.retryPolicy.initialDelayMs}ms &rarr; ${item.retryPolicy.maxDelayMs}ms, &times;${item.retryPolicy.backoffMultiplier})</div>
          </div>
          <div>
            <div style="color:var(--color-text-muted); font-weight:600;">Health &amp; Telemetry Metrics</div>
            <div style="margin-top:2px;"><strong>Success Rate:</strong> ${successRate}% (${m.successfulRequests}/${m.totalRequests}) &bull; <strong>Avg Latency:</strong> ${m.avgLatencyMs}ms</div>
            <div style="margin-top:2px;">
              <strong>Consecutive Failures:</strong> ${m.consecutiveFailures}
              ${m.lastErrorCategory && m.lastErrorCategory !== 'NONE' ? ` &bull; <span style="color:var(--color-danger);">${escapeHtml(m.lastErrorCategory)}</span>` : ''}
            </div>
          </div>
          <div>
            <div style="color:var(--color-text-muted); font-weight:600;">Capabilities &amp; Consumers</div>
            <div style="margin-top:2px;">${item.capabilities.slice(0, 3).map(c => escapeHtml(c)).join(' &bull; ')}</div>
            <div style="margin-top:2px; color:var(--color-text-muted);">${item.consumerModules.slice(0, 2).map(mName => escapeHtml(mName)).join(', ')}</div>
          </div>
        </div>
      </div>
    `;
    })
    .join('');

  // ── TAB 2: CREDENTIAL REFERENCES & SECRET ROTATION ──────────
  const credentialRowsHtml = d.integrations
    .flatMap(item =>
      item.secretReferences.map(ref => ({
        integrationCode: item.integrationCode,
        displayName: item.displayName,
        environment: item.environment,
        ref
      }))
    )
    .map(
      ({ integrationCode, displayName, environment, ref }) => `
      <tr>
        <td>
          <strong>${escapeHtml(displayName)}</strong><br/>
          <code style="font-size:11px;">${escapeHtml(integrationCode)}</code>
        </td>
        <td><code>${escapeHtml(ref.envVarName)}</code></td>
        <td>${escapeHtml(ref.description)}</td>
        <td>${renderBadge(environment, environment === 'PRODUCTION' ? 'warning' : 'neutral')}</td>
        <td>
          ${
            ref.statusLabel === 'CONFIGURED'
              ? renderBadge('CONFIGURED (ENV)', 'success')
              : ref.statusLabel === 'USING_SANDBOX_FALLBACK'
                ? renderBadge('SANDBOX FALLBACK', 'info')
                : renderBadge('MISSING SECRET', 'danger')
          }
        </td>
        <td><code>[REDACTED_ENV_SECRET]</code></td>
        <td>
          v${ref.rotationVersion || 1}<br/>
          <span style="font-size:11px; color:var(--color-text-muted);">${escapeHtml(ref.lastRotatedAt || 'Not recorded')}</span>
        </td>
        <td>
          ${
            isSuperAdmin
              ? `<button type="button" class="btn btn-secondary btn-sm"
                   onclick="openSecretRotationModal('${escapeHtml(integrationCode)}', '${escapeHtml(ref.envVarName)}')">
                   Record Rotation
                 </button>`
              : '<span style="font-size:12px; color:var(--color-text-muted);">Read-only</span>'
          }
        </td>
      </tr>
    `
    )
    .join('');

  const credentialsTabHtml = `
    <div class="card" style="padding:18px;">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <div>
          <h3 style="margin:0; font-size:16px; font-weight:700;">External API Credential References &amp; Secret Hygiene</h3>
          <p style="margin:4px 0 0; font-size:13px; color:var(--color-text-muted);">
            Secrets are resolved strictly from server environment variables and are never stored in plain text or exposed to the browser.
          </p>
        </div>
      </div>
      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Integration</th>
              <th>Environment Variable</th>
              <th>Purpose</th>
              <th>Mode</th>
              <th>Credential Status</th>
              <th>Value Exposure</th>
              <th>Rotation Version</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${credentialRowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // ── TAB 3: WEBHOOKS & CALL TELEMETRY ────────────────────────
  const webhookIntegrationsHtml = d.integrations
    .filter(i => i.supportsWebhooks)
    .map(
      i => `
      <div class="card" style="padding:14px; margin-bottom:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <strong>${escapeHtml(i.displayName)}</strong> (<code>${escapeHtml(i.integrationCode)}</code>)
            <div style="font-size:12px; color:var(--color-text-muted); margin-top:2px;">
              Endpoint: <code>${escapeHtml(i.webhookPath || '')}</code> &bull;
              Signature Header: <code>${escapeHtml(i.webhookSignatureHeader || '')}</code> &bull;
              Replay Window: <strong>${i.webhookReplayWindowSeconds || 300}s</strong>
            </div>
          </div>
          <div style="font-size:12px;">
            Received: <strong>${i.healthMetrics.webhooksReceived}</strong> &bull;
            Processed: <strong>${i.healthMetrics.webhooksProcessed}</strong> &bull;
            Duplicates Blocked: <strong>${i.healthMetrics.webhooksDuplicateIgnored}</strong> &bull;
            Rejected/Failed: <strong>${i.healthMetrics.webhooksFailed}</strong>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  const callLogRowsHtml =
    d.recentCallLogs.length === 0
      ? `<tr><td colspan="8" style="text-align:center; padding:24px; color:var(--color-text-muted);">No outbound or webhook calls logged in this session yet.</td></tr>`
      : d.recentCallLogs
          .map(
            log => `
          <tr>
            <td style="font-size:12px;">${escapeHtml(log.timestamp)}</td>
            <td><code>${escapeHtml(log.integrationCode)}</code></td>
            <td>${renderBadge(log.direction, log.direction === 'INBOUND_WEBHOOK' ? 'info' : 'neutral')}</td>
            <td>
              <strong>${escapeHtml(log.operationName)}</strong><br/>
              <code style="font-size:11px;">${escapeHtml(log.httpMethod)} ${escapeHtml(log.endpointPath)}</code>
            </td>
            <td><code style="font-size:11px;">${escapeHtml(log.correlationId)}</code></td>
            <td>
              ${
                log.succeeded
                  ? renderBadge(`HTTP ${log.statusCode || 200} OK`, 'success')
                  : renderBadge(`${log.errorCategory || 'ERROR'} (${log.statusCode || 500})`, 'danger')
              }
            </td>
            <td>${log.latencyMs}ms (Attempt ${log.attemptNumber}/${log.maxAttempts})</td>
            <td style="font-size:12px;">
              ${
                log.sanitizedErrorMessage
                  ? `<span style="color:var(--color-danger);">${escapeHtml(log.sanitizedErrorMessage)}</span>`
                  : `<span style="color:var(--color-text-muted);">Redacted fields: ${
                      log.redactedFields.length > 0 ? escapeHtml(log.redactedFields.join(', ')) : 'None'
                    }</span>`
              }
            </td>
          </tr>
        `
          )
          .join('');

  const telemetryTabHtml = `
    <div style="margin-bottom:18px;">
      <h3 style="margin:0 0 10px; font-size:15px; font-weight:700;">Signed Webhook Ingestion Endpoints</h3>
      ${webhookIntegrationsHtml}
    </div>
    <div class="card" style="padding:18px;">
      <h3 style="margin:0 0 12px; font-size:16px; font-weight:700;">Sanitized Outbound API &amp; Webhook Call Log</h3>
      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Integration</th>
              <th>Direction</th>
              <th>Operation &amp; Endpoint</th>
              <th>Correlation ID</th>
              <th>Outcome</th>
              <th>Latency &amp; Attempts</th>
              <th>Diagnostic / Redaction</th>
            </tr>
          </thead>
          <tbody>
            ${callLogRowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // ── TAB 4: GOVERNANCE & AUDIT HISTORY ──────────────────────
  const historyRowsHtml =
    d.recentChanges.length === 0
      ? `<tr><td colspan="6" style="text-align:center; padding:24px; color:var(--color-text-muted);">No administrative integration changes recorded yet.</td></tr>`
      : d.recentChanges
          .map(
            chg => `
          <tr>
            <td style="font-size:12px;">${escapeHtml(chg.timestamp)}</td>
            <td><code>${escapeHtml(chg.integrationCode)}</code></td>
            <td>${renderBadge(chg.actionType, 'info')}</td>
            <td>v${chg.previousVersion} &rarr; <strong>v${chg.newVersion}</strong></td>
            <td><code>${escapeHtml(chg.changedByUserId)}</code> (${escapeHtml(chg.changedByRole)})</td>
            <td>${escapeHtml(chg.changeReason)}</td>
          </tr>
        `
          )
          .join('');

  const historyTabHtml = `
    <div class="card" style="padding:18px;">
      <h3 style="margin:0 0 12px; font-size:16px; font-weight:700;">Integration Configuration &amp; Credential Rotation Audit History</h3>
      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Integration</th>
              <th>Action</th>
              <th>Version</th>
              <th>Actor</th>
              <th>Change Reason</th>
            </tr>
          </thead>
          <tbody>
            ${historyRowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  `;

  let activeContentHtml = '';
  if (activeTab === 'credentials') {
    activeContentHtml = credentialsTabHtml;
  } else if (activeTab === 'telemetry') {
    activeContentHtml = telemetryTabHtml;
  } else if (activeTab === 'history') {
    activeContentHtml = historyTabHtml;
  } else {
    activeContentHtml = `${categoryFilterHtml}${registryCardsHtml}`;
  }

  // Modals for Admin Management
  const configModalHtml = renderModal({
    id: 'modal-integration-config',
    title: 'Update Integration Non-Secret Configuration & Resilience Policy',
    bodyHtml: `
      <form onsubmit="submitIntegrationConfigUpdate(event)">
        <input type="hidden" id="cfg-integration-code" value="" />
        <div style="margin-bottom:12px;">
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">HTTPS Base URL (Must match SSRF Host Allowlist)</label>
          <input type="text" id="cfg-base-url" class="form-control" required style="width:100%; padding:8px;" />
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; margin-bottom:12px;">
          <div>
            <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Timeout (ms)</label>
            <input type="number" id="cfg-timeout-ms" class="form-control" min="500" max="60000" required style="width:100%; padding:8px;" />
          </div>
          <div>
            <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Rate Limit / Min</label>
            <input type="number" id="cfg-rate-limit" class="form-control" min="1" max="10000" required style="width:100%; padding:8px;" />
          </div>
          <div>
            <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Max Transient Retries</label>
            <input type="number" id="cfg-max-retries" class="form-control" min="0" max="5" required style="width:100%; padding:8px;" />
          </div>
        </div>
        <div style="margin-bottom:14px;">
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Mandatory Governance Reason</label>
          <input type="text" id="cfg-change-reason" class="form-control" required minlength="5" placeholder="Explain why this integration configuration is being updated..." style="width:100%; padding:8px;" />
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('modal-integration-config').style.display='none'">Cancel</button>
          <button type="submit" class="btn btn-primary">Save Integration Configuration</button>
        </div>
      </form>
    `
  });

  const rotationModalHtml = renderModal({
    id: 'modal-secret-rotation',
    title: 'Record Environment Secret Rotation',
    bodyHtml: `
      <form onsubmit="submitSecretRotation(event)">
        <input type="hidden" id="rot-integration-code" value="" />
        <div style="margin-bottom:12px;">
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Environment Variable Reference</label>
          <input type="text" id="rot-env-var" class="form-control" readonly style="width:100%; padding:8px; background:#f8fafc;" />
        </div>
        <div style="margin-bottom:14px;">
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Rotation Audit Reason</label>
          <input type="text" id="rot-reason" class="form-control" required minlength="5" placeholder="e.g., Quarterly API key rotation completed in production vault" style="width:100%; padding:8px;" />
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('modal-secret-rotation').style.display='none'">Cancel</button>
          <button type="submit" class="btn btn-primary">Record Rotation</button>
        </div>
      </form>
    `
  });

  const pageBody = `
    <div class="page-header" style="margin-bottom:20px;">
      <div>
        <div style="font-size:12px; font-weight:700; color:var(--color-primary); text-transform:uppercase; letter-spacing:0.06em;">
          Module 39 &bull; External Services, Webhooks &amp; API Governance
        </div>
        <h1 style="margin:4px 0 6px; font-size:24px; font-weight:800;">
          System Integrations, External Services &amp; API Management
        </h1>
        <p style="margin:0; color:var(--color-text-muted); font-size:14px;">
          Centralized provider adapter registry, masked credential hygiene, SSRF-protected outbound request governance, and idempotent webhook verification.
        </p>
      </div>
    </div>

    <div id="integration-diagnostic-banner" style="display:none; margin-bottom:16px; padding:12px 16px; border-radius:8px; font-size:13px;"></div>

    ${kpiCardsHtml}
    ${tabsNavHtml}
    ${activeContentHtml}
    ${configModalHtml}
    ${rotationModalHtml}

    <script>
      function showIntegrationBanner(msg, isError) {
        var el = document.getElementById('integration-diagnostic-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#f0fdf4';
        el.style.border = isError ? '1px solid #fecaca' : '1px solid #bbf7d0';
        el.style.color = isError ? '#991b1b' : '#166534';
        el.textContent = msg;
      }

      async function runConnectivityDiagnostic(integrationCode) {
        showIntegrationBanner('Running safe connectivity probe for ' + integrationCode + '...', false);
        try {
          var res = await fetch('/api/v1/integrations/' + encodeURIComponent(integrationCode) + '/test-connectivity', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          var data = await res.json();
          if (res.ok && data.result) {
            showIntegrationBanner(
              '[' + integrationCode + '] ' + (data.result.passed ? 'PASSED' : 'FAILED') + ': ' + data.result.diagnosticMessage + ' (Correlation: ' + data.result.correlationId + ')',
              !data.result.passed
            );
          } else {
            showIntegrationBanner(data.error || 'Connectivity diagnostic failed.', true);
          }
        } catch (err) {
          showIntegrationBanner('Network error while testing connectivity.', true);
        }
      }

      function openIntegrationConfigModal(code, baseUrl, timeoutMs, rateLimit, maxRetries) {
        document.getElementById('cfg-integration-code').value = code;
        document.getElementById('cfg-base-url').value = baseUrl;
        document.getElementById('cfg-timeout-ms').value = timeoutMs;
        document.getElementById('cfg-rate-limit').value = rateLimit;
        document.getElementById('cfg-max-retries').value = maxRetries;
        document.getElementById('cfg-change-reason').value = '';
        document.getElementById('modal-integration-config').style.display = 'flex';
      }

      async function submitIntegrationConfigUpdate(e) {
        e.preventDefault();
        var code = document.getElementById('cfg-integration-code').value;
        var payload = {
          baseUrl: document.getElementById('cfg-base-url').value,
          timeoutMs: Number(document.getElementById('cfg-timeout-ms').value),
          rateLimitPerMinute: Number(document.getElementById('cfg-rate-limit').value),
          retryPolicy: { maxRetries: Number(document.getElementById('cfg-max-retries').value) },
          changeReason: document.getElementById('cfg-change-reason').value
        };
        var res = await fetch('/api/v1/integrations/' + encodeURIComponent(code) + '/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        var data = await res.json();
        if (res.ok) {
          window.location.reload();
        } else {
          alert(data.error || 'Failed to update integration configuration');
        }
      }

      async function toggleIntegrationActivation(code, nextEnabled) {
        var reason = prompt('Provide a mandatory governance reason to ' + (nextEnabled ? 'enable' : 'disable') + ' ' + code + ':');
        if (!reason || reason.trim().length < 5) return;
        var res = await fetch('/api/v1/integrations/' + encodeURIComponent(code) + '/activation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isEnabled: nextEnabled, changeReason: reason.trim() })
        });
        var data = await res.json();
        if (res.ok) {
          window.location.reload();
        } else {
          alert(data.error || 'Failed to change integration activation state');
        }
      }

      function openSecretRotationModal(code, envVar) {
        document.getElementById('rot-integration-code').value = code;
        document.getElementById('rot-env-var').value = envVar;
        document.getElementById('rot-reason').value = '';
        document.getElementById('modal-secret-rotation').style.display = 'flex';
      }

      async function submitSecretRotation(e) {
        e.preventDefault();
        var code = document.getElementById('rot-integration-code').value;
        var envVar = document.getElementById('rot-env-var').value;
        var reason = document.getElementById('rot-reason').value;
        var res = await fetch('/api/v1/integrations/' + encodeURIComponent(code) + '/rotate-secret', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ envVarName: envVar, rotationReason: reason, markConfigured: true })
        });
        var data = await res.json();
        if (res.ok) {
          window.location.reload();
        } else {
          alert(data.error || 'Failed to record secret rotation');
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'System Integrations & API Management — MATIP',
    activePath: '/admin/integrations',
    user: props.user,
    breadcrumbs: [
      { label: 'Administration', href: '/admin/settings' },
      { label: 'System Integrations & API Management', href: '/admin/integrations' }
    ],
    content: pageBody
  });
}
