/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 38 — System Configuration, Business Rules & Platform Settings Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import {
  renderAppShell,
  escapeHtml
} from '../components/shell.ts';
import { renderBadge } from '../components/badges.ts';
import { renderSuperAdminVendorSubscriptionControls } from './vendor-views.ts';
import { renderSuperAdminOrgSubscriptionControls } from './org-project-views.ts';
import type {
  EffectiveConfigurationResolution,
  ConfigurationVersionRecord,
  FeatureFlagRecord,
  ConfigurationCategory,
  ConfigurationScope
} from '../../types/entities.ts';
import type { BusinessRulesRegistryOverview } from '../../services/system-configuration-service.ts';

function renderButton(opts: { label: string; href?: string; variant?: string; size?: string }): string {
  const cls = `btn btn-${opts.variant || 'primary'}${opts.size ? ' btn-' + opts.size : ''}`;
  if (opts.href) {
    return `<a href="${escapeHtml(opts.href)}" class="${cls}">${escapeHtml(opts.label)}</a>`;
  }
  return `<button type="button" class="${cls}">${escapeHtml(opts.label)}</button>`;
}

function renderModal(opts: { id: string; title: string; bodyHtml: string }): string {
  return `
    <div id="${escapeHtml(opts.id)}" class="modal-backdrop" style="display:none; position:fixed; inset:0; background:rgba(15,23,42,0.55); z-index:1000; align-items:center; justify-content:center; padding:16px;">
      <div class="card" style="width:100%; max-width:640px; padding:20px; background:#fff; border-radius:10px; box-shadow:0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px; border-bottom:1px solid var(--color-border); padding-bottom:10px;">
          <h3 style="margin:0; font-size:16px; font-weight:700;">${escapeHtml(opts.title)}</h3>
          <button type="button" class="btn btn-secondary btn-sm" onclick="document.getElementById('${escapeHtml(opts.id)}').style.display='none'">&times;</button>
        </div>
        <div>${opts.bodyHtml}</div>
      </div>
    </div>
  `;
}

export interface SystemConfigurationWorkspaceViewProps {
  user?: any;
  activeTab?: 'settings' | 'business_rules' | 'feature_flags' | 'history';
  selectedCategory?: ConfigurationCategory | 'ALL';
  contextScope?: {
    organizationId?: string;
    projectId?: string;
    operationalContextId?: string;
  };
  effectiveConfigurations: EffectiveConfigurationResolution[];
  businessRules: BusinessRulesRegistryOverview;
  featureFlags: FeatureFlagRecord[];
  versionHistory: ConfigurationVersionRecord[];
  organizations?: Array<{ organizationId: string; legalName: string }>;
  projects?: Array<{ projectId: string; projectName: string; organizationId: string }>;
  vendorSubscriptionPolicy?: any;
}

function renderScopeBadge(scope: ConfigurationScope): string {
  switch (scope) {
    case 'OPERATIONAL_CONTEXT':
      return renderBadge('OPERATIONAL CONTEXT (T4)', 'warning');
    case 'PROJECT':
      return renderBadge('PROJECT OVERRIDE (T3)', 'info');
    case 'ORGANIZATION':
      return renderBadge('ORGANIZATION OVERRIDE (T2)', 'success');
    case 'PLATFORM_DEFAULT':
    default:
      return renderBadge('PLATFORM DEFAULT (T1)', 'neutral');
  }
}

export function renderSystemConfigurationWorkspaceView(
  props: SystemConfigurationWorkspaceViewProps
): string {
  const activeTab = props.activeTab || 'settings';
  const selectedCategory = props.selectedCategory || 'ALL';
  const ctxOrg = props.contextScope?.organizationId || '';
  const ctxProj = props.contextScope?.projectId || '';
  const ctxOp = props.contextScope?.operationalContextId || '';

  const userRoles: string[] = props.user?.roles || [props.user?.activeRole || 'FARMER'];
  const isSuperAdmin = userRoles.includes('MADOX_ADMIN');
  const isFinancier = userRoles.includes('FINANCIER');

  const totalSettings = props.effectiveConfigurations.length;
  const overriddenCount = props.effectiveConfigurations.filter(c => c.isOverridden).length;
  const protectedCount = props.effectiveConfigurations.filter(c => c.isProtectedPlatformRule).length;
  const activeFeeRulesCount = props.businessRules.feeRules.filter(r => r.isActive).length;
  const enabledFlagsCount = props.featureFlags.filter(f => f.globalEnabled).length;

  const categories: Array<{ code: ConfigurationCategory | 'ALL'; label: string }> = [
    { code: 'ALL', label: 'All Categories' },
    { code: 'GENERAL', label: 'General Platform' },
    { code: 'AGRICULTURE', label: 'Agriculture & Inventory' },
    { code: 'ORGANIZATION_PROJECT', label: 'Organization & Project' },
    { code: 'WORKFLOW', label: 'Workflow & Approvals' },
    { code: 'NOTIFICATIONS', label: 'Notifications & Alerts' },
    { code: 'REPORTING', label: 'Reporting & Analytics' },
    { code: 'BUSINESS_RULES', label: 'Business & Financial Rules' },
    { code: 'SECURITY', label: 'Security & Guardrails' }
  ];

  // Tab 1: Hierarchical Settings Table
  const settingsRowsHtml = props.effectiveConfigurations
    .map(cfg => {
      const valStr =
        typeof cfg.effectiveValue === 'boolean'
          ? cfg.effectiveValue
            ? 'Enabled (true)'
            : 'Disabled (false)'
          : String(cfg.effectiveValue) + (cfg.validation.unit ? ` ${cfg.validation.unit}` : '');

      const defaultStr =
        typeof cfg.platformDefaultValue === 'boolean'
          ? cfg.platformDefaultValue
            ? 'true'
            : 'false'
          : String(cfg.platformDefaultValue) + (cfg.validation.unit ? ` ${cfg.validation.unit}` : '');

      const chainSummary = cfg.inheritanceChain
        .map(
          step =>
            `<span style="font-size:11px; padding:2px 6px; border-radius:4px; background:${
              step.isWinningValue ? '#DCFCE7' : '#F3F4F6'
            }; color:${step.isWinningValue ? '#166534' : '#4B5563'}; font-weight:${
              step.isWinningValue ? '700' : '500'
            };">${escapeHtml(step.scope)}: ${escapeHtml(String(step.value))} (v${step.version})</span>`
        )
        .join(' &rarr; ');

      return `
        <tr data-setting-key="${escapeHtml(cfg.key)}">
          <td>
            <div style="font-weight:700; color:var(--color-text-primary); font-family:monospace; font-size:12px;">
              ${escapeHtml(cfg.key)}
            </div>
            <div style="font-weight:600; font-size:13px; margin-top:2px;">${escapeHtml(cfg.label)}</div>
            <div style="font-size:12px; color:var(--color-text-secondary); margin-top:2px;">
              ${escapeHtml(cfg.description)}
            </div>
            <div style="margin-top:6px; display:flex; flex-wrap:wrap; gap:6px; align-items:center;">
              ${cfg.isProtectedPlatformRule ? renderBadge('PROTECTED PLATFORM RULE', 'danger') : ''}
              ${cfg.isConsequential ? renderBadge('CONSEQUENTIAL RULE', 'warning') : ''}
              <span style="font-size:11px; color:var(--color-text-muted);">
                Consumers: ${escapeHtml(cfg.consumerServices.join(', '))}
              </span>
            </div>
          </td>
          <td>${renderBadge(cfg.category, 'neutral')}</td>
          <td>
            <div style="font-size:15px; font-weight:700; color:var(--color-primary-dark);">
              ${escapeHtml(valStr)}
            </div>
            <div style="font-size:11px; color:var(--color-text-muted); margin-top:2px;">
              Platform Baseline: ${escapeHtml(defaultStr)}
            </div>
          </td>
          <td>
            <div>${renderScopeBadge(cfg.effectiveSourceScope)}</div>
            <div style="margin-top:6px;">${chainSummary}</div>
          </td>
          <td>
            <span class="badge badge-neutral">v${cfg.effectiveVersion}</span>
            <div style="font-size:11px; color:var(--color-text-muted); margin-top:4px;">
              Allowed: ${escapeHtml(cfg.allowedScopes.join(', '))}
            </div>
          </td>
          <td style="text-align:right;">
            <button
              type="button"
              class="btn btn-secondary btn-sm"
              onclick="openConfigOverrideModal('${escapeHtml(cfg.key)}', '${escapeHtml(String(cfg.effectiveValue))}', '${escapeHtml(cfg.valueType)}', ${cfg.isProtectedPlatformRule}, ${cfg.isConsequential}, '${escapeHtml(cfg.impactExplanation)}', ${cfg.effectiveVersion})"
            >
              Configure / Preview
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  // Tab 2: Business Rules Registry
  const feeRulesRowsHtml = props.businessRules.feeRules
    .map(
      (rule: any) => `
      <tr>
        <td>
          <div style="font-weight:700;">${escapeHtml(rule.name || rule.ruleCode || rule.ruleId)}</div>
          <div style="font-size:11px; font-family:monospace; color:var(--color-text-muted);">${escapeHtml(rule.ruleId)}</div>
        </td>
        <td>${renderBadge(rule.transactionType || rule.feeType || 'PERCENTAGE', 'info')}</td>
        <td>
          <strong>${escapeHtml(String(rule.percentageRate ?? rule.rateValue ?? 0))}%</strong>
          <span style="font-size:12px; color:var(--color-text-secondary);">(${escapeHtml(rule.feeType || rule.calculationMethod || 'PERCENTAGE')})</span>
        </td>
        <td>${renderScopeBadge((rule.scope || 'PLATFORM_DEFAULT') as ConfigurationScope)}</td>
        <td><span class="badge badge-neutral">v${rule.version ?? 1}</span></td>
        <td style="font-size:12px;">
          <div>From: ${escapeHtml((rule.effectiveFrom || '').substring(0, 19).replace('T', ' '))}</div>
          ${rule.effectiveTo ? `<div style="color:#B45309;">To: ${escapeHtml(String(rule.effectiveTo).substring(0, 19).replace('T', ' '))}</div>` : '<div style="color:#15803D;">Active (Open-Ended)</div>'}
        </td>
      </tr>
    `
    )
    .join('');

  const approvalRulesRowsHtml = props.businessRules.approvalRules
    .map(
      (ar: any) => {
        const rolesChain = Array.isArray(ar.requiredRoles)
          ? ar.requiredRoles.join(' → ')
          : Array.isArray(ar.steps)
            ? ar.steps.map((s: any) => s.requiredRole).join(' → ')
            : 'MADOX_ADMIN';
        const activeFlag = ar.isActive !== undefined ? ar.isActive : ar.autoTriggerAction !== false;
        return `
      <tr>
        <td>
          <div style="font-weight:700;">${escapeHtml(ar.name || ar.requestType || ar.ruleId)}</div>
          <div style="font-size:11px; font-family:monospace; color:var(--color-text-muted);">${escapeHtml(ar.ruleId)}</div>
        </td>
        <td>${renderBadge(ar.requestType || 'APPROVAL', 'warning')}</td>
        <td>
          ${ar.minAmountThreshold !== undefined ? `<div>Min Amount: <strong>₦${Number(ar.minAmountThreshold).toLocaleString()}</strong></div>` : '<div style="font-size:12px; color:var(--color-text-muted);">Standard Gate</div>'}
          ${ar.minQuantityThresholdKg !== undefined ? `<div>Min Qty: <strong>${Number(ar.minQuantityThresholdKg).toLocaleString()} kg</strong></div>` : ''}
        </td>
        <td>${escapeHtml(rolesChain)}</td>
        <td>${ar.slaHours ?? 24} hrs</td>
        <td>${activeFlag ? renderBadge('ACTIVE', 'success') : renderBadge('INACTIVE', 'neutral')}</td>
      </tr>
    `;
      }
    )
    .join('');

  // Tab 3: Feature Flags
  const featureFlagsRowsHtml = props.featureFlags
    .map(
      ff => `
      <tr>
        <td>
          <div style="font-weight:700; font-family:monospace;">${escapeHtml(ff.flagCode)}</div>
          <div style="font-weight:600; font-size:13px; margin-top:2px;">${escapeHtml(ff.name)}</div>
          <div style="font-size:12px; color:var(--color-text-secondary); margin-top:2px;">${escapeHtml(ff.description)}</div>
        </td>
        <td>
          ${ff.globalEnabled ? renderBadge('GLOBAL ENABLED', 'success') : renderBadge('SCOPED / PILOT', 'warning')}
        </td>
        <td style="font-size:12px;">
          <div>Orgs: ${ff.enabledOrganizationIds.length ? escapeHtml(ff.enabledOrganizationIds.join(', ')) : 'All (Global)'}</div>
          <div>Projects: ${ff.enabledProjectIds.length ? escapeHtml(ff.enabledProjectIds.join(', ')) : 'All (Global)'}</div>
          <div>Rollout: <strong>${ff.rolloutPercentage}%</strong></div>
        </td>
        <td><span class="badge badge-neutral">v${ff.version}</span></td>
        <td style="font-size:12px; color:var(--color-text-secondary);">
          <div>By: ${escapeHtml(ff.updatedByUserId)}</div>
          <div>${escapeHtml(ff.changeReason || '')}</div>
        </td>
        <td style="text-align:right;">
          ${
            isSuperAdmin
              ? `<button type="button" class="btn btn-secondary btn-sm" onclick="toggleFeatureFlag('${escapeHtml(ff.flagCode)}', ${!ff.globalEnabled}, ${ff.version})">
                  ${ff.globalEnabled ? 'Disable Global' : 'Enable Global'}
                </button>`
              : `<span style="font-size:11px; color:var(--color-text-muted);">MADOX_ADMIN Only</span>`
          }
        </td>
      </tr>
    `
    )
    .join('');

  // Tab 4: Version History & Rollback
  const historyRowsHtml = props.versionHistory
    .slice(0, 50)
    .map(
      ver => `
      <tr>
        <td style="font-family:monospace; font-size:12px;">${escapeHtml(ver.versionId)}</td>
        <td>
          <div style="font-weight:700; font-family:monospace; font-size:12px;">${escapeHtml(ver.key)}</div>
          <div>${renderScopeBadge(ver.scope)}</div>
          ${ver.organizationId ? `<div style="font-size:11px;">Org: ${escapeHtml(ver.organizationId)}</div>` : ''}
          ${ver.projectId ? `<div style="font-size:11px;">Project: ${escapeHtml(ver.projectId)}</div>` : ''}
        </td>
        <td>
          <span class="badge badge-neutral">v${ver.versionNumber}</span>
          ${ver.isRollback ? renderBadge(`ROLLBACK FROM v${ver.rolledBackFromVersion}`, 'warning') : ''}
        </td>
        <td style="font-size:12px;">
          <div style="color:var(--color-text-muted);">Prev: ${escapeHtml(ver.previousValue !== undefined ? JSON.stringify(ver.previousValue) : '—')}</div>
          <div style="font-weight:700; color:var(--color-primary-dark);">New: ${escapeHtml(JSON.stringify(ver.newValue))}</div>
        </td>
        <td style="font-size:12px;">
          <div><strong>${escapeHtml(ver.changedByUserId)}</strong></div>
          <div style="color:var(--color-text-muted);">${escapeHtml(ver.changedAt.substring(0, 19).replace('T', ' '))}</div>
          <div style="margin-top:2px;">${escapeHtml(ver.changeReason)}</div>
        </td>
        <td style="text-align:right;">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            onclick="triggerConfigRollback('${escapeHtml(ver.versionId)}', '${escapeHtml(ver.key)}', ${ver.versionNumber})"
          >
            Restore v${ver.versionNumber}
          </button>
        </td>
      </tr>
    `
    )
    .join('');

  const overrideModalBody = `
    <form id="configOverrideForm" onsubmit="submitConfigOverride(event)">
      <input type="hidden" id="cfgModalKey" name="key" value="" />
      <input type="hidden" id="cfgModalValueType" value="STRING" />
      <input type="hidden" id="cfgModalExpectedVersion" value="1" />

      <div id="cfgConsequentialBanner" class="alert alert-warning" style="display:none; margin-bottom:14px; padding:10px 12px; background:#FEF3C7; border:1px solid #F59E0B; border-radius:6px; font-size:12px; color:#92400E;">
        <strong>Consequential Rule Warning:</strong> Modifying this setting affects live financial, grading, or compliance evaluations for future transactions. Historical transactions retain their original rule version.
      </div>

      <div id="cfgProtectedBanner" class="alert alert-danger" style="display:none; margin-bottom:14px; padding:10px 12px; background:#FEE2E2; border:1px solid #EF4444; border-radius:6px; font-size:12px; color:#991B1B;">
        <strong>Protected Platform Rule:</strong> This setting enforces a platform-wide security or regulatory invariant and can only be updated at <code>PLATFORM_DEFAULT</code> scope by a Madox Super Administrator.
      </div>

      <div style="margin-bottom:12px;">
        <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Setting Key & Impact</label>
        <div id="cfgModalKeyDisplay" style="font-family:monospace; font-weight:700; font-size:13px;"></div>
        <div id="cfgModalImpactDisplay" style="font-size:12px; color:var(--color-text-secondary); margin-top:2px;"></div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
        <div>
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Target Hierarchy Scope</label>
          <select id="cfgModalScope" class="form-control" style="width:100%; padding:8px; border:1px solid var(--color-border); border-radius:6px;">
            ${isSuperAdmin || isFinancier ? '<option value="PLATFORM_DEFAULT">PLATFORM_DEFAULT (Tier 1 Global)</option>' : ''}
            <option value="ORGANIZATION" ${!isSuperAdmin && !isFinancier ? 'selected' : ''}>ORGANIZATION (Tier 2 Tenant Override)</option>
            <option value="PROJECT">PROJECT (Tier 3 Programme Override)</option>
            <option value="OPERATIONAL_CONTEXT">OPERATIONAL_CONTEXT (Tier 4 Facility/Commodity)</option>
          </select>
        </div>
        <div>
          <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">New Value</label>
          <input type="text" id="cfgModalValue" required class="form-control" style="width:100%; padding:8px; border:1px solid var(--color-border); border-radius:6px;" />
        </div>
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:10px; margin-bottom:12px;">
        <div>
          <label style="display:block; font-size:11px; font-weight:600; margin-bottom:4px;">Organization ID (Tier 2/3)</label>
          <input type="text" id="cfgModalOrgId" value="${escapeHtml(ctxOrg)}" placeholder="e.g. ORG-KANO-01" class="form-control" style="width:100%; padding:7px; border:1px solid var(--color-border); border-radius:6px; font-size:12px;" />
        </div>
        <div>
          <label style="display:block; font-size:11px; font-weight:600; margin-bottom:4px;">Project ID (Tier 3)</label>
          <input type="text" id="cfgModalProjId" value="${escapeHtml(ctxProj)}" placeholder="e.g. PROJ-KANO-2026" class="form-control" style="width:100%; padding:7px; border:1px solid var(--color-border); border-radius:6px; font-size:12px;" />
        </div>
        <div>
          <label style="display:block; font-size:11px; font-weight:600; margin-bottom:4px;">Operational Context ID (Tier 4)</label>
          <input type="text" id="cfgModalOpId" value="${escapeHtml(ctxOp)}" placeholder="e.g. WH-KANO-01" class="form-control" style="width:100%; padding:7px; border:1px solid var(--color-border); border-radius:6px; font-size:12px;" />
        </div>
      </div>

      <div style="margin-bottom:12px;">
        <label style="display:block; font-size:12px; font-weight:600; margin-bottom:4px;">Mandatory Audit Change Reason</label>
        <input type="text" id="cfgModalReason" required minlength="5" placeholder="Explain business justification for this configuration change..." class="form-control" style="width:100%; padding:8px; border:1px solid var(--color-border); border-radius:6px;" />
      </div>

      <div id="cfgPreviewBox" style="display:none; margin-bottom:12px; padding:10px; border-radius:6px; background:#F8FAFC; border:1px solid #CBD5E1; font-size:12px;"></div>

      <div style="display:flex; justify-content:space-between; gap:8px; margin-top:16px;">
        <button type="button" class="btn btn-secondary" onclick="previewConfigOverride()">Preview Effective Impact</button>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary" onclick="document.getElementById('configOverrideModal').style.display='none'">Cancel</button>
          <button type="submit" class="btn btn-primary">Validate & Save Version</button>
        </div>
      </div>
    </form>
  `;

  const content = `
    <div class="page-header" style="display:flex; justify-content:space-between; align-items:flex-start; gap:16px; flex-wrap:wrap; margin-bottom:24px;">
      <div>
        <div style="display:flex; align-items:center; gap:8px; margin-bottom:4px;">
          ${renderBadge('MODULE 38', 'success')}
          <span style="font-size:12px; color:var(--color-text-muted); font-weight:600;">
            4-TIER HIERARCHY: PLATFORM DEFAULT &rarr; ORGANIZATION &rarr; PROJECT &rarr; OPERATIONAL CONTEXT
          </span>
        </div>
        <h1 style="font-size:24px; font-weight:800; color:var(--color-text-primary); margin:0;">
          System Configuration, Business Rules &amp; Platform Settings
        </h1>
        <p style="font-size:14px; color:var(--color-text-secondary); margin:4px 0 0 0;">
          Centralized governance of hierarchical settings, versioned fee &amp; commission rules, workflow thresholds, and controlled feature flags.
        </p>
      </div>
      <div style="display:flex; gap:8px;">
        ${renderButton({ label: 'Audit Trail', href: '/admin/audit?category=SYSTEM_CONFIGURATION', variant: 'secondary', size: 'sm' })}
      </div>
    </div>

    <!-- Security & Credential Guardrail Banner -->
    <div style="margin-bottom:20px; padding:12px 16px; background:#F0FDF4; border:1px solid #BBF7D0; border-radius:8px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
      <div style="font-size:13px; color:#166534;">
        <strong>Architectural &amp; Security Guardrails Active:</strong> Secrets, API keys, webhook signing keys, and database credentials are strictly excluded from System Configuration. Protected platform rules cannot be overridden by lower-level tenant scopes.
      </div>
      <span class="badge badge-success">Tamper-Evident Versioning Enabled</span>
    </div>

    <!-- KPI Summary Strip -->
    <div class="kpi-grid" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:16px; margin-bottom:24px;">
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600;">REGISTERED SETTINGS</div>
        <div style="font-size:26px; font-weight:800; color:var(--color-primary-dark); margin-top:4px;">${totalSettings}</div>
        <div style="font-size:12px; color:var(--color-text-secondary);">Across 8 governance categories</div>
      </div>
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600;">ACTIVE SCOPE OVERRIDES</div>
        <div style="font-size:26px; font-weight:800; color:#0284C7; margin-top:4px;">${overriddenCount}</div>
        <div style="font-size:12px; color:var(--color-text-secondary);">Resolved for selected context</div>
      </div>
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600;">PROTECTED PLATFORM RULES</div>
        <div style="font-size:26px; font-weight:800; color:#DC2626; margin-top:4px;">${protectedCount}</div>
        <div style="font-size:12px; color:var(--color-text-secondary);">Locked against tenant override</div>
      </div>
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600;">VERSIONED FEE &amp; WORKFLOW RULES</div>
        <div style="font-size:26px; font-weight:800; color:#D97706; margin-top:4px;">${activeFeeRulesCount + props.businessRules.approvalRules.length}</div>
        <div style="font-size:12px; color:var(--color-text-secondary);">Historical settlements protected</div>
      </div>
      <div class="card" style="padding:16px;">
        <div style="font-size:12px; color:var(--color-text-muted); font-weight:600;">CONTROLLED FEATURE FLAGS</div>
        <div style="font-size:26px; font-weight:800; color:#15803D; margin-top:4px;">${enabledFlagsCount} / ${props.featureFlags.length}</div>
        <div style="font-size:12px; color:var(--color-text-secondary);">Globally enabled operational flags</div>
      </div>
    </div>

    ${isSuperAdmin ? `
      <div style="display: flex; flex-direction: column; gap: 20px; margin-bottom: 24px;">
        ${renderSuperAdminVendorSubscriptionControls(props.vendorSubscriptionPolicy)}
        ${renderSuperAdminOrgSubscriptionControls((props as any).organizationSubscriptionPolicy)}
      </div>
    ` : ''}

    <!-- Hierarchical Context Resolution Filter Bar -->
    <div class="card" style="padding:16px; margin-bottom:20px;">
      <form method="GET" action="/admin/settings" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; align-items:end;">
        <input type="hidden" name="tab" value="${escapeHtml(activeTab)}" />
        <div>
          <label style="display:block; font-size:11px; font-weight:700; color:var(--color-text-secondary); margin-bottom:4px;">CATEGORY FILTER</label>
          <select name="category" class="form-control" style="width:100%; padding:8px; border:1px solid var(--color-border); border-radius:6px;">
            ${categories
              .map(
                c =>
                  `<option value="${escapeHtml(c.code)}" ${selectedCategory === c.code ? 'selected' : ''}>${escapeHtml(c.label)}</option>`
              )
              .join('')}
          </select>
        </div>
        <div>
          <label style="display:block; font-size:11px; font-weight:700; color:var(--color-text-secondary); margin-bottom:4px;">ORGANIZATION CONTEXT (TIER 2)</label>
          <input type="text" name="organizationId" value="${escapeHtml(ctxOrg)}" placeholder="e.g. ORG-KANO-01" class="form-control" style="width:100%; padding:8px; border:1px solid var(--color-border); border-radius:6px;" />
        </div>
        <div>
          <label style="display:block; font-size:11px; font-weight:700; color:var(--color-text-secondary); margin-bottom:4px;">PROJECT CONTEXT (TIER 3)</label>
          <input type="text" name="projectId" value="${escapeHtml(ctxProj)}" placeholder="e.g. PROJ-KANO-2026" class="form-control" style="width:100%; padding:8px; border:1px solid var(--color-border); border-radius:6px;" />
        </div>
        <div>
          <label style="display:block; font-size:11px; font-weight:700; color:var(--color-text-secondary); margin-bottom:4px;">OPERATIONAL CONTEXT (TIER 4)</label>
          <input type="text" name="operationalContextId" value="${escapeHtml(ctxOp)}" placeholder="e.g. WH-KANO-01" class="form-control" style="width:100%; padding:8px; border:1px solid var(--color-border); border-radius:6px;" />
        </div>
        <div style="display:flex; gap:8px;">
          <button type="submit" class="btn btn-primary" style="flex:1;">Resolve Effective Values</button>
          <a href="/admin/settings?tab=${escapeHtml(activeTab)}" class="btn btn-secondary">Reset</a>
        </div>
      </form>
    </div>

    <!-- Navigation Tabs -->
    <div style="display:flex; gap:8px; border-bottom:1px solid var(--color-border); margin-bottom:20px; padding-bottom:10px; flex-wrap:wrap;">
      <a href="/admin/settings?tab=settings&category=${escapeHtml(selectedCategory)}&organizationId=${escapeHtml(ctxOrg)}&projectId=${escapeHtml(ctxProj)}&operationalContextId=${escapeHtml(ctxOp)}"
         class="btn ${activeTab === 'settings' ? 'btn-primary' : 'btn-secondary'} btn-sm">
        1. Hierarchical Settings &amp; Inheritance (${totalSettings})
      </a>
      <a href="/admin/settings?tab=business_rules&organizationId=${escapeHtml(ctxOrg)}"
         class="btn ${activeTab === 'business_rules' ? 'btn-primary' : 'btn-secondary'} btn-sm">
        2. Authoritative Business Rules (${activeFeeRulesCount + props.businessRules.approvalRules.length})
      </a>
      <a href="/admin/settings?tab=feature_flags"
         class="btn ${activeTab === 'feature_flags' ? 'btn-primary' : 'btn-secondary'} btn-sm">
        3. Controlled Feature Flags (${props.featureFlags.length})
      </a>
      <a href="/admin/settings?tab=history&organizationId=${escapeHtml(ctxOrg)}"
         class="btn ${activeTab === 'history' ? 'btn-primary' : 'btn-secondary'} btn-sm">
        4. Version History &amp; Safe Rollback (${props.versionHistory.length})
      </a>
    </div>

    ${
      activeTab === 'settings'
        ? `
      <div class="card" style="overflow-x:auto;">
        <table class="data-table" style="width:100%;">
          <thead>
            <tr>
              <th>Setting Key, Description &amp; Consumers</th>
              <th>Category</th>
              <th>Effective Value</th>
              <th>Winning Source &amp; Inheritance Chain</th>
              <th>Version &amp; Allowed Scopes</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${settingsRowsHtml || '<tr><td colspan="6" style="text-align:center; padding:24px;">No settings match the selected filter.</td></tr>'}
          </tbody>
        </table>
      </div>
    `
        : ''
    }

    ${
      activeTab === 'business_rules'
        ? `
      <div class="card" style="margin-bottom:24px; padding:16px;">
        <h3 style="margin:0 0 12px 0; font-size:16px;">Versioned Fee &amp; Settlement Rules (ACE &amp; SettlementReconciliationService)</h3>
        <p style="font-size:13px; color:var(--color-text-secondary); margin:0 0 14px 0;">
          Updating a fee rule publishes a new version (<code>vN+1</code>) and closes the prior version's <code>effectiveTo</code> window so completed and in-flight historical transactions retain their original calculation rates.
        </p>
        <div style="overflow-x:auto;">
          <table class="data-table" style="width:100%;">
            <thead>
              <tr>
                <th>Rule Name &amp; ID</th>
                <th>Fee Type</th>
                <th>Rate &amp; Method</th>
                <th>Hierarchy Scope</th>
                <th>Version</th>
                <th>Effective Window</th>
              </tr>
            </thead>
            <tbody>
              ${feeRulesRowsHtml}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card" style="padding:16px;">
        <h3 style="margin:0 0 12px 0; font-size:16px;">Multi-Stage Approval Workflow Rules (ComplianceApprovalService)</h3>
        <div style="overflow-x:auto;">
          <table class="data-table" style="width:100%;">
            <thead>
              <tr>
                <th>Workflow Rule &amp; ID</th>
                <th>Request Type</th>
                <th>Trigger Thresholds</th>
                <th>Required Approver Chain</th>
                <th>SLA Target</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${approvalRulesRowsHtml}
            </tbody>
          </table>
        </div>
      </div>
    `
        : ''
    }

    ${
      activeTab === 'feature_flags'
        ? `
      <div class="card" style="overflow-x:auto;">
        <table class="data-table" style="width:100%;">
          <thead>
            <tr>
              <th>Feature Flag Code &amp; Description</th>
              <th>Status</th>
              <th>Scoped Rollout Targets</th>
              <th>Version</th>
              <th>Last Updated &amp; Reason</th>
              <th style="text-align:right;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${featureFlagsRowsHtml}
          </tbody>
        </table>
      </div>
    `
        : ''
    }

    ${
      activeTab === 'history'
        ? `
      <div class="card" style="overflow-x:auto;">
        <table class="data-table" style="width:100%;">
          <thead>
            <tr>
              <th>Version ID</th>
              <th>Setting Key &amp; Scope</th>
              <th>Version</th>
              <th>Value Transition</th>
              <th>Actor, Timestamp &amp; Reason</th>
              <th style="text-align:right;">Safe Rollback</th>
            </tr>
          </thead>
          <tbody>
            ${historyRowsHtml}
          </tbody>
        </table>
      </div>
    `
        : ''
    }

    ${renderModal({
      id: 'configOverrideModal',
      title: 'Configure Setting Override & Preview Effective Outcome',
      bodyHtml: overrideModalBody
    })}

    <script>
      function openConfigOverrideModal(key, currentVal, valueType, isProtected, isConsequential, impactExplanation, currentVersion) {
        document.getElementById('cfgModalKey').value = key;
        document.getElementById('cfgModalKeyDisplay').textContent = key + ' (' + valueType + ')';
        document.getElementById('cfgModalImpactDisplay').textContent = impactExplanation;
        document.getElementById('cfgModalValue').value = currentVal;
        document.getElementById('cfgModalValueType').value = valueType;
        document.getElementById('cfgModalExpectedVersion').value = String(currentVersion);
        document.getElementById('cfgPreviewBox').style.display = 'none';
        document.getElementById('cfgConsequentialBanner').style.display = isConsequential ? 'block' : 'none';
        document.getElementById('cfgProtectedBanner').style.display = isProtected ? 'block' : 'none';
        document.getElementById('configOverrideModal').style.display = 'flex';
      }

      function parseTypedConfigValue(raw, valueType) {
        if (valueType === 'NUMBER') return Number(raw);
        if (valueType === 'BOOLEAN') return raw === 'true' || raw === '1';
        if (valueType === 'STRING_ARRAY') return String(raw).split(',').map(s => s.trim()).filter(Boolean);
        return String(raw);
      }

      async function previewConfigOverride() {
        const key = document.getElementById('cfgModalKey').value;
        const valueType = document.getElementById('cfgModalValueType').value;
        const scope = document.getElementById('cfgModalScope').value;
        const rawVal = document.getElementById('cfgModalValue').value;
        const organizationId = document.getElementById('cfgModalOrgId').value.trim() || undefined;
        const projectId = document.getElementById('cfgModalProjId').value.trim() || undefined;
        const operationalContextId = document.getElementById('cfgModalOpId').value.trim() || undefined;
        const changeReason = document.getElementById('cfgModalReason').value.trim() || 'Previewing configuration impact';

        const res = await fetch('/api/v1/settings/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key,
            scope,
            organizationId,
            projectId,
            operationalContextId,
            value: parseTypedConfigValue(rawVal, valueType),
            changeReason
          })
        });
        const data = await res.json();
        const box = document.getElementById('cfgPreviewBox');
        box.style.display = 'block';
        if (!data.validationPassed) {
          box.style.background = '#FEF2F2';
          box.style.borderColor = '#EF4444';
          box.innerHTML = '<strong>Validation Errors:</strong><br/>' + (data.validationErrors || []).join('<br/>');
        } else {
          box.style.background = '#F0FDF4';
          box.style.borderColor = '#22C55E';
          box.innerHTML = '<strong>Preview Passed:</strong> ' + data.impactSummary +
            '<br/><strong>Affected Services:</strong> ' + (data.affectedConsumerServices || []).join(', ');
        }
      }

      async function submitConfigOverride(e) {
        e.preventDefault();
        const key = document.getElementById('cfgModalKey').value;
        const valueType = document.getElementById('cfgModalValueType').value;
        const scope = document.getElementById('cfgModalScope').value;
        const rawVal = document.getElementById('cfgModalValue').value;
        const organizationId = document.getElementById('cfgModalOrgId').value.trim() || undefined;
        const projectId = document.getElementById('cfgModalProjId').value.trim() || undefined;
        const operationalContextId = document.getElementById('cfgModalOpId').value.trim() || undefined;
        const changeReason = document.getElementById('cfgModalReason').value.trim();

        const res = await fetch('/api/v1/settings/values', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key,
            scope,
            organizationId,
            projectId,
            operationalContextId,
            value: parseTypedConfigValue(rawVal, valueType),
            changeReason
          })
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Failed to save configuration setting.');
          return;
        }
        window.location.reload();
      }

      async function toggleFeatureFlag(flagCode, globalEnabled, expectedVersion) {
        const reason = prompt('Enter mandatory audit reason for toggling ' + flagCode + ':', 'Operational rollout update by Madox Admin');
        if (!reason) return;
        const res = await fetch('/api/v1/feature-flags/' + encodeURIComponent(flagCode), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ globalEnabled, expectedVersion, changeReason: reason })
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Failed to update feature flag.');
          return;
        }
        window.location.reload();
      }

      async function triggerConfigRollback(versionId, key, versionNum) {
        const reason = prompt('Confirm rollback of ' + key + ' to version v' + versionNum + '. Enter audit justification:', 'Restoring verified historical configuration version');
        if (!reason) return;
        const res = await fetch('/api/v1/settings/rollback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ versionId, changeReason: reason })
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Rollback failed.');
          return;
        }
        window.location.reload();
      }
    </script>
  `;

  return renderAppShell({
    title: 'System Configuration, Business Rules & Platform Settings — MATIP',
    activeNavId: 'admin_settings',
    user: props.user,
    content
  });
}
