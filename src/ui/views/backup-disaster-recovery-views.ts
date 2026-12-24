/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 41 — Data Backup, Disaster Recovery & Business Continuity Admin UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderAppShell } from '../components/shell.ts';
import type {
  BackupDashboardSummary,
  BackupRecord,
  BackupStatus
} from '../../types/entities.ts';

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

function renderStatusBadge(status: BackupStatus, restoreDrillPassed?: boolean): string {
  const map: Record<BackupStatus, { bg: string; fg: string; label: string }> = {
    PENDING: { bg: '#FEF3C7', fg: '#92400E', label: 'PENDING' },
    IN_PROGRESS: { bg: '#DBEAFE', fg: '#1E40AF', label: 'IN PROGRESS' },
    COMPLETED_UNVERIFIED: {
      bg: '#FEF3C7',
      fg: '#B45309',
      label: 'CREATED (UNVERIFIED)'
    },
    VERIFIED_HEALTHY: {
      bg: '#DCFCE7',
      fg: '#166534',
      label: 'VERIFIED HEALTHY'
    },
    VERIFICATION_FAILED: {
      bg: '#FEE2E2',
      fg: '#991B1B',
      label: 'VERIFICATION FAILED'
    },
    FAILED: { bg: '#FEE2E2', fg: '#991B1B', label: 'BACKUP FAILED' },
    EXPIRED_RETENTION: { bg: '#F1F5F9', fg: '#475569', label: 'EXPIRED' }
  };

  const st = map[status] || { bg: '#F1F5F9', fg: '#334155', label: status };
  const drillBadge =
    restoreDrillPassed === true
      ? `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#E0E7FF;color:#1E40AF;">RESTORE DRILL PASSED</span>`
      : restoreDrillPassed === false
        ? `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#FEE2E2;color:#991B1B;">RESTORE DRILL FAILED</span>`
        : '';

  return `<span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;background:${st.bg};color:${st.fg};">${escapeHtml(st.label)}</span>${drillBadge}`;
}

export function renderBackupDisasterRecoveryWorkspaceView(props: {
  summary: BackupDashboardSummary;
  activeTab?: string;
  selectedScope?: string;
  selectedStatus?: string;
  flashMessage?: string;
  flashError?: string;
  canManage?: boolean;
  canRestore?: boolean;
  user?: {
    fullName: string;
    email?: string;
    role?: string;
    partyId?: string;
    unreadNotificationsCount?: number;
  };
}): string {
  const {
    summary,
    activeTab = 'overview',
    selectedScope = '',
    selectedStatus = '',
    flashMessage,
    flashError,
    canManage = false,
    canRestore = false,
    user
  } = props;

  const filteredBackups = summary.backups.filter((b: BackupRecord) => {
    if (selectedScope && b.scope !== selectedScope) return false;
    if (selectedStatus && b.status !== selectedStatus) return false;
    return true;
  });

  const latestVerified = summary.latestVerifiedBackup;
  const latestDrill = summary.latestRestoreTest;

  const tabs = [
    { id: 'overview', label: 'Overview, RPO/RTO & Manual Backup' },
    { id: 'backups', label: `Backup Vault & Integrity (${summary.totalBackups})` },
    { id: 'restore_drills', label: `Isolated Restore Drills & Recovery (${summary.restoreTests.length})` },
    { id: 'runbooks', label: `DR Runbooks, Retention & Config Protection (${summary.runbooks.length})` },
    { id: 'continuity_rpo_rto', label: 'Business Continuity Objectives' }
  ];

  const tabsHtml = `
    <div style="display:flex;gap:8px;border-bottom:1px solid #E2E8F0;margin-bottom:24px;flex-wrap:wrap;">
      ${tabs
        .map(t => {
          const isActive = activeTab === t.id;
          return `<a href="/admin/backups?tab=${encodeURIComponent(t.id)}" style="padding:10px 18px;text-decoration:none;font-weight:600;font-size:13px;border-bottom:3px solid ${
            isActive ? '#15803D' : 'transparent'
          };color:${isActive ? '#15803D' : '#475569'};background:${
            isActive ? '#F0FDF4' : 'transparent'
          };border-radius:6px 6px 0 0;">${escapeHtml(t.label)}</a>`;
        })
        .join('')}
    </div>
  `;

  const flashHtml = `
    ${
      flashMessage
        ? `<div style="margin-bottom:18px;padding:12px 16px;border-radius:8px;background:#DCFCE7;border:1px solid #86EFAC;color:#166534;font-weight:600;font-size:13px;">${escapeHtml(
            flashMessage
          )}</div>`
        : ''
    }
    ${
      flashError
        ? `<div style="margin-bottom:18px;padding:12px 16px;border-radius:8px;background:#FEE2E2;border:1px solid #FCA5A5;color:#991B1B;font-weight:600;font-size:13px;">${escapeHtml(
            flashError
          )}</div>`
        : ''
    }
  `;

  const kpiCardsHtml = `
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(195px,1fr));gap:14px;margin-bottom:24px;">
      <div class="madox-card" style="padding:16px;border-left:4px solid #15803D;">
        <div style="font-size:11px;font-weight:700;color:#64748B;text-transform:uppercase;">Verified Healthy Backups</div>
        <div style="font-size:26px;font-weight:800;color:#166534;margin-top:4px;">${summary.verifiedHealthyCount} <span style="font-size:13px;color:#64748B;font-weight:500;">/ ${summary.totalBackups}</span></div>
        <div style="font-size:11px;color:#475569;margin-top:4px;">Passed 7-point AES-256-GCM &amp; SHA-256 check</div>
      </div>
      <div class="madox-card" style="padding:16px;border-left:4px solid #D97706;">
        <div style="font-size:11px;font-weight:700;color:#64748B;text-transform:uppercase;">Created (Unverified)</div>
        <div style="font-size:26px;font-weight:800;color:#B45309;margin-top:4px;">${summary.unverifiedCount}</div>
        <div style="font-size:11px;color:#475569;margin-top:4px;">Awaiting cryptographic &amp; blob verification</div>
      </div>
      <div class="madox-card" style="padding:16px;border-left:4px solid #DC2626;">
        <div style="font-size:11px;font-weight:700;color:#64748B;text-transform:uppercase;">Failed / Corrupted</div>
        <div style="font-size:26px;font-weight:800;color:#991B1B;margin-top:4px;">${summary.failedOrCorruptedCount}</div>
        <div style="font-size:11px;color:#475569;margin-top:4px;">Blocked from production restoration</div>
      </div>
      <div class="madox-card" style="padding:16px;border-left:4px solid #2563EB;">
        <div style="font-size:11px;font-weight:700;color:#64748B;text-transform:uppercase;">Isolated Restore Drills</div>
        <div style="font-size:26px;font-weight:800;color:#1E40AF;margin-top:4px;">${summary.restoreTests.filter(r => r.status === 'PASSED').length} <span style="font-size:13px;color:#64748B;font-weight:500;">passed</span></div>
        <div style="font-size:11px;color:#475569;margin-top:4px;">Latest RTO: ${latestDrill ? `${latestDrill.durationMs}ms` : 'N/A'}</div>
      </div>
      <div class="madox-card" style="padding:16px;border-left:4px solid #7C3AED;">
        <div style="font-size:11px;font-weight:700;color:#64748B;text-transform:uppercase;">Encrypted Vault Footprint</div>
        <div style="font-size:22px;font-weight:800;color:#4C1D95;margin-top:4px;">${formatBytes(summary.totalEncryptedBytes)}</div>
        <div style="font-size:11px;color:#475569;margin-top:4px;">AES-256-GCM • Key: ENV:MATIP_BACKUP_KEK_V1</div>
      </div>
    </div>
  `;

  let bodySectionHtml = '';

  if (activeTab === 'overview') {
    bodySectionHtml = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:20px;margin-bottom:24px;">
        <div class="madox-card" style="padding:20px;">
          <h3 style="margin:0 0 12px 0;font-size:16px;color:#0F172A;">Latest Verified Recovery Point</h3>
          ${
            latestVerified
              ? `
                <div style="padding:14px;background:#F0FDF4;border:1px solid #BBF7D0;border-radius:8px;margin-bottom:14px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                    <strong style="font-size:15px;color:#166534;">${escapeHtml(latestVerified.backupCode)}</strong>
                    ${renderStatusBadge(latestVerified.status, latestVerified.lastIsolatedRestoreTestPassed)}
                  </div>
                  <div style="font-size:12px;color:#334155;line-height:1.6;">
                    <div><strong>Scope:</strong> ${escapeHtml(latestVerified.scope)} (${escapeHtml(latestVerified.triggerType)})</div>
                    <div><strong>Completed At:</strong> ${escapeHtml(latestVerified.completedAt || latestVerified.startedAt)}</div>
                    <div><strong>Authoritative Records:</strong> ${latestVerified.totalRecords} records across ${latestVerified.sectionsIncluded.length} domain sections + ${latestVerified.totalDocumentBlobs} binary blobs</div>
                    <div><strong>Financial Anchor:</strong> ${latestVerified.financialAnchor.totalOrders} Orders, ${latestVerified.financialAnchor.totalPaymentTransactions} Payments, ${latestVerified.financialAnchor.totalSettlementObligations} Settlements, Ledger Balanced: <strong>${latestVerified.financialAnchor.isLedgerBalanced ? 'YES' : 'NO'}</strong></div>
                    <div><strong>Audit Chain Head:</strong> <code>${escapeHtml(latestVerified.financialAnchor.auditHeadBlockHash.slice(0, 24))}...</code> (${latestVerified.financialAnchor.auditJournalLength} blocks)</div>
                    <div><strong>Manifest SHA-256:</strong> <code>${escapeHtml(latestVerified.manifestSha256.slice(0, 24))}...</code></div>
                  </div>
                </div>
              `
              : `<p style="color:#64748B;font-size:13px;">No verified backup available yet.</p>`
          }

          <div style="padding:12px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;font-size:12px;color:#334155;">
            <strong> Backup Creation vs. Verification vs. Restore Guarantee:</strong>
            <ul style="margin:6px 0 0 18px;padding:0;line-height:1.5;">
              <li><strong>Created (COMPLETED_UNVERIFIED):</strong> Archive encrypted &amp; written to vault, but not yet verified for restorability.</li>
              <li><strong>Verified (VERIFIED_HEALTHY):</strong> Passed 7-point check (artifact size, ciphertext SHA-256, AES-256-GCM auth tag decryption, section checksums, audit hash chain, balanced double-entry ledger, and document blob SHA-256 match).</li>
              <li><strong>Restore Drill Passed:</strong> Restored into an isolated sandbox repository with 11/11 relational, RBAC, and financial reconciliation checks passing.</li>
            </ul>
          </div>
        </div>

        <div class="madox-card" style="padding:20px;">
          <h3 style="margin:0 0 12px 0;font-size:16px;color:#0F172A;">Initiate Manual Encrypted Backup</h3>
          ${
            canManage
              ? `
                <form method="POST" action="/admin/backups" style="display:flex;flex-direction:column;gap:12px;">
                  <input type="hidden" name="action" value="CREATE_BACKUP" />
                  <div>
                    <label style="display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px;">Backup Scope</label>
                    <select name="scope" style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:13px;">
                      <option value="FULL_PLATFORM">FULL_PLATFORM — All 8 Authoritative Domain Sections + Binary Document Blobs</option>
                      <option value="DATABASE_AUTHORITATIVE">DATABASE_AUTHORITATIVE — All 8 Authoritative Relational Domain Sections</option>
                      <option value="FINANCIAL_LEDGER_SNAPSHOT">FINANCIAL_LEDGER_SNAPSHOT — Orders, Payments, Settlements, Double-Entry Ledger &amp; Audit</option>
                      <option value="DOCUMENTS_AND_COMPLIANCE">DOCUMENTS_AND_COMPLIANCE — Compliance Records, Approvals &amp; Binary Document Vault</option>
                      <option value="CONFIGURATION_AND_RULES">CONFIGURATION_AND_RULES — System Settings, Fee Rules, Integrations &amp; Workflows</option>
                    </select>
                  </div>
                  <div>
                    <label style="display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px;">Trigger Classification</label>
                    <select name="triggerType" style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:13px;">
                      <option value="MANUAL_ADMIN">MANUAL_ADMIN — Administrative Snapshot</option>
                      <option value="PRE_MIGRATION_SAFEGUARD">PRE_MIGRATION_SAFEGUARD — Pre-Deployment / Schema Migration Safeguard</option>
                    </select>
                  </div>
                  <div>
                    <label style="display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px;">Operational Description</label>
                    <input type="text" name="description" placeholder="e.g. Pre-release v2026.10.2 full platform safeguard snapshot" required style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:13px;" />
                  </div>
                  <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:12px;color:#334155;">
                    <label style="display:flex;align-items:center;gap:6px;">
                      <input type="checkbox" name="verifyImmediately" value="true" checked />
                      Run 7-Point Integrity Verification Immediately
                    </label>
                    <label style="display:flex;align-items:center;gap:6px;">
                      <input type="checkbox" name="runIsolatedRestoreDrill" value="true" />
                      Run Isolated Sandbox Restore Test Immediately
                    </label>
                    <label style="display:flex;align-items:center;gap:6px;">
                      <input type="checkbox" name="isProtectedFromDeletion" value="true" />
                      Protect from Automated Retention Deletion
                    </label>
                  </div>
                  <button type="submit" style="padding:10px 16px;background:#15803D;color:#FFFFFF;border:none;border-radius:6px;font-weight:700;font-size:13px;cursor:pointer;">
                    Create Encrypted Snapshot
                  </button>
                </form>
              `
              : `<div style="padding:14px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;font-size:13px;color:#475569;">Read-only access: Only <code>MADOX_ADMIN</code> can initiate manual backups or modify retention policies.</div>`
          }
        </div>
      </div>

      <div class="madox-card" style="padding:20px;margin-bottom:24px;">
        <h3 style="margin:0 0 8px 0;font-size:16px;color:#0F172A;">Recovery Point Objective (RPO) &amp; Recovery Time Objective (RTO) Targets</h3>
        <p style="margin:0 0 14px 0;font-size:12px;color:#475569;">
          Proposed recovery targets based on current infrastructure capabilities vs. demonstrated sandbox restore performance. Note: Sub-minute Point-in-Time Recovery (PITR) is <strong>not</strong> claimed without continuous PostgreSQL WAL archiving.
        </p>
        <div style="overflow-x:auto;">
          <table class="madox-table" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#F8FAFC;text-align:left;border-bottom:2px solid #E2E8F0;">
                <th style="padding:10px;">Resilience Tier</th>
                <th style="padding:10px;">Approval Status</th>
                <th style="padding:10px;">Proposed RPO</th>
                <th style="padding:10px;">Proposed RTO</th>
                <th style="padding:10px;">Demonstrated Sandbox RTO</th>
                <th style="padding:10px;">PITR Capability &amp; Architectural Notes</th>
              </tr>
            </thead>
            <tbody>
              ${summary.recoveryObjectives
                .map(
                  obj => `
                <tr style="border-bottom:1px solid #E2E8F0;">
                  <td style="padding:10px;font-weight:700;color:#0F172A;">${escapeHtml(obj.tierName)}</td>
                  <td style="padding:10px;">
                    <span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#FEF3C7;color:#92400E;">
                      ${escapeHtml(obj.approvalState)}
                    </span>
                  </td>
                  <td style="padding:10px;font-weight:700;">${obj.proposedRpoMinutes} mins</td>
                  <td style="padding:10px;font-weight:700;">${obj.proposedRtoMinutes} mins</td>
                  <td style="padding:10px;color:#15803D;font-weight:700;">
                    ${obj.demonstratedRestoreTestRtoMs !== undefined ? `${obj.demonstratedRestoreTestRtoMs} ms (Sandbox Verified)` : 'Not Yet Tested'}
                  </td>
                  <td style="padding:10px;color:#475569;">
                    <div><strong>${escapeHtml(obj.pitrCapabilityStatus)}</strong></div>
                    <div style="margin-top:2px;">${escapeHtml(obj.pitrExplanation)}</div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else if (activeTab === 'backups') {
    bodySectionHtml = `
      <div class="madox-card" style="padding:20px;margin-bottom:24px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
          <h3 style="margin:0;font-size:16px;color:#0F172A;">Encrypted Backup Archives Vault &amp; Verification</h3>
          <form method="GET" action="/admin/backups" style="display:flex;gap:8px;align-items:center;">
            <input type="hidden" name="tab" value="backups" />
            <select name="scope" style="padding:6px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:12px;">
              <option value="">All Scopes</option>
              <option value="FULL_PLATFORM" ${selectedScope === 'FULL_PLATFORM' ? 'selected' : ''}>FULL_PLATFORM</option>
              <option value="DATABASE_AUTHORITATIVE" ${selectedScope === 'DATABASE_AUTHORITATIVE' ? 'selected' : ''}>DATABASE_AUTHORITATIVE</option>
              <option value="FINANCIAL_LEDGER_SNAPSHOT" ${selectedScope === 'FINANCIAL_LEDGER_SNAPSHOT' ? 'selected' : ''}>FINANCIAL_LEDGER_SNAPSHOT</option>
              <option value="DOCUMENTS_AND_COMPLIANCE" ${selectedScope === 'DOCUMENTS_AND_COMPLIANCE' ? 'selected' : ''}>DOCUMENTS_AND_COMPLIANCE</option>
              <option value="CONFIGURATION_AND_RULES" ${selectedScope === 'CONFIGURATION_AND_RULES' ? 'selected' : ''}>CONFIGURATION_AND_RULES</option>
            </select>
            <select name="status" style="padding:6px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:12px;">
              <option value="">All Statuses</option>
              <option value="VERIFIED_HEALTHY" ${selectedStatus === 'VERIFIED_HEALTHY' ? 'selected' : ''}>VERIFIED_HEALTHY</option>
              <option value="COMPLETED_UNVERIFIED" ${selectedStatus === 'COMPLETED_UNVERIFIED' ? 'selected' : ''}>COMPLETED_UNVERIFIED</option>
              <option value="VERIFICATION_FAILED" ${selectedStatus === 'VERIFICATION_FAILED' ? 'selected' : ''}>VERIFICATION_FAILED</option>
              <option value="FAILED" ${selectedStatus === 'FAILED' ? 'selected' : ''}>FAILED</option>
            </select>
            <button type="submit" style="padding:6px 12px;background:#0F172A;color:#FFF;border:none;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer;">Filter</button>
          </form>
        </div>

        <div style="overflow-x:auto;">
          <table class="madox-table" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#F8FAFC;text-align:left;border-bottom:2px solid #E2E8F0;">
                <th style="padding:10px;">Backup Code &amp; ID</th>
                <th style="padding:10px;">Scope &amp; Trigger</th>
                <th style="padding:10px;">Verification &amp; Restore Status</th>
                <th style="padding:10px;">Records &amp; Blobs</th>
                <th style="padding:10px;">Encryption &amp; Checksum</th>
                <th style="padding:10px;">Financial &amp; Audit Anchor</th>
                <th style="padding:10px;">Retention</th>
                <th style="padding:10px;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filteredBackups
                .map(
                  b => `
                <tr style="border-bottom:1px solid #E2E8F0;">
                  <td style="padding:10px;">
                    <div style="font-weight:700;color:#0F172A;">${escapeHtml(b.backupCode)}</div>
                    <div style="font-size:11px;color:#64748B;"><code>${escapeHtml(b.backupId)}</code></div>
                    <div style="font-size:11px;color:#475569;margin-top:2px;">${escapeHtml(b.description)}</div>
                  </td>
                  <td style="padding:10px;">
                    <div style="font-weight:600;">${escapeHtml(b.scope)}</div>
                    <div style="font-size:11px;color:#64748B;">${escapeHtml(b.triggerType)}</div>
                    <div style="font-size:11px;color:#64748B;">${escapeHtml(b.startedAt)}</div>
                  </td>
                  <td style="padding:10px;">
                    ${renderStatusBadge(b.status, b.lastIsolatedRestoreTestPassed)}
                    ${
                      b.lastVerificationReport
                        ? `<div style="font-size:11px;color:#475569;margin-top:4px;">${escapeHtml(b.lastVerificationReport.summaryMessage)}</div>`
                        : ''
                    }
                    ${
                      b.sanitizedErrorSummary
                        ? `<div style="font-size:11px;color:#991B1B;margin-top:4px;">${escapeHtml(b.sanitizedErrorSummary)}</div>`
                        : ''
                    }
                  </td>
                  <td style="padding:10px;">
                    <div><strong>${b.totalRecords}</strong> records (${b.sectionsIncluded.length} sections)</div>
                    <div><strong>${b.totalDocumentBlobs}</strong> binary blobs</div>
                    <div style="font-size:11px;color:#64748B;">${formatBytes(b.encryptedByteSize)} encrypted</div>
                  </td>
                  <td style="padding:10px;">
                    <div><strong>${escapeHtml(b.encryptionAlgorithm)}</strong></div>
                    <div style="font-size:11px;color:#64748B;">KEK: <code>${escapeHtml(b.keyReferenceId)}</code></div>
                    <div style="font-size:11px;color:#64748B;">SHA-256: <code>${escapeHtml(b.manifestSha256 ? b.manifestSha256.slice(0, 16) + '...' : 'N/A')}</code></div>
                  </td>
                  <td style="padding:10px;font-size:11px;">
                    <div>Orders: ${b.financialAnchor.totalOrders} | Payments: ${b.financialAnchor.totalPaymentTransactions}</div>
                    <div>Settlements: ${b.financialAnchor.totalSettlementObligations} | Ledger: ${b.financialAnchor.isLedgerBalanced ? 'BALANCED' : 'UNBALANCED'}</div>
                    <div>Audit Blocks: ${b.financialAnchor.auditJournalLength}</div>
                  </td>
                  <td style="padding:10px;font-size:11px;">
                    <div>${b.retentionDays}d (${b.isProposedDefaultRetention ? 'Proposed Default' : 'Approved'})</div>
                    <div>Expires: ${escapeHtml(b.expiresAt.slice(0, 10))}</div>
                    ${
                      b.isProtectedFromDeletion
                        ? `<span style="display:inline-block;margin-top:2px;padding:1px 6px;border-radius:4px;background:#EDE9FE;color:#5B21B6;font-weight:700;">PROTECTED HOLD</span>`
                        : ''
                    }
                  </td>
                  <td style="padding:10px;">
                    ${
                      canManage && b.status !== 'FAILED'
                        ? `
                          <div style="display:flex;flex-direction:column;gap:6px;">
                            <form method="POST" action="/admin/backups" style="margin:0;">
                              <input type="hidden" name="action" value="VERIFY_BACKUP" />
                              <input type="hidden" name="backupId" value="${escapeHtml(b.backupId)}" />
                              <button type="submit" style="width:100%;padding:5px 8px;background:#0F172A;color:#FFF;border:none;border-radius:4px;font-size:11px;font-weight:600;cursor:pointer;">Verify Integrity</button>
                            </form>
                            <form method="POST" action="/admin/backups" style="margin:0;">
                              <input type="hidden" name="action" value="RUN_RESTORE_TEST" />
                              <input type="hidden" name="backupId" value="${escapeHtml(b.backupId)}" />
                              <button type="submit" style="width:100%;padding:5px 8px;background:#1E40AF;color:#FFF;border:none;border-radius:4px;font-size:11px;font-weight:600;cursor:pointer;">Run Sandbox Restore Drill</button>
                            </form>
                          </div>
                        `
                        : '<span style="color:#94A3B8;font-size:11px;">No actions</span>'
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
    `;
  } else if (activeTab === 'restore_drills') {
    bodySectionHtml = `
      <div class="madox-card" style="padding:20px;margin-bottom:24px;">
        <h3 style="margin:0 0 8px 0;font-size:16px;color:#0F172A;">Isolated Sandbox Restore Test Log (11-Point Verification)</h3>
        <p style="margin:0 0 14px 0;font-size:12px;color:#475569;">
          Every restore test runs against a clean, isolated <code>MatipRepository</code> sandbox instance — never overwriting live production state.
        </p>
        <div style="overflow-x:auto;">
          <table class="madox-table" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#F8FAFC;text-align:left;border-bottom:2px solid #E2E8F0;">
                <th style="padding:10px;">Restore Drill ID</th>
                <th style="padding:10px;">Backup Code</th>
                <th style="padding:10px;">Environment</th>
                <th style="padding:10px;">Status &amp; Duration</th>
                <th style="padding:10px;">Restored Volume</th>
                <th style="padding:10px;">11-Point Verification Checklist</th>
              </tr>
            </thead>
            <tbody>
              ${summary.restoreTests
                .map(
                  rt => `
                <tr style="border-bottom:1px solid #E2E8F0;">
                  <td style="padding:10px;">
                    <code>${escapeHtml(rt.restoreTestId)}</code>
                    <div style="font-size:11px;color:#64748B;">${escapeHtml(rt.startedAt)}</div>
                  </td>
                  <td style="padding:10px;font-weight:700;">${escapeHtml(rt.backupCode)}</td>
                  <td style="padding:10px;"><code>${escapeHtml(rt.environment)}</code></td>
                  <td style="padding:10px;">
                    <span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${
                      rt.status === 'PASSED' ? '#DCFCE7' : '#FEE2E2'
                    };color:${rt.status === 'PASSED' ? '#166534' : '#991B1B'};">
                      ${escapeHtml(rt.status)}
                    </span>
                    <div style="font-size:11px;color:#475569;margin-top:4px;">RTO: ${rt.durationMs} ms</div>
                  </td>
                  <td style="padding:10px;">
                    <div>${rt.restoredRecordCount} records</div>
                    <div>${rt.restoredBlobCount} binary blobs</div>
                  </td>
                  <td style="padding:10px;font-size:11px;">
                    <div>${escapeHtml(rt.summaryMessage)}</div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="madox-card" style="padding:20px;border:1px solid #FECACA;">
        <h3 style="margin:0 0 8px 0;font-size:16px;color:#991B1B;">Controlled Production Disaster Recovery Gate</h3>
        <p style="margin:0 0 14px 0;font-size:12px;color:#475569;">
          Production restoration is strictly gated. It requires <code>backups.restore</code> permission, a <code>VERIFIED_HEALTHY</code> backup that passes an isolated sandbox restore test, an incident classification, and the exact confirmation phrase <code>RESTORE-CONFIRMED:&lt;backupCode&gt;</code>. A pre-restore safety snapshot is automatically created before restoration.
        </p>
        ${
          canRestore
            ? `
              <form method="POST" action="/admin/backups" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
                <input type="hidden" name="action" value="EXECUTE_PRODUCTION_RECOVERY" />
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px;">Verified Recovery Point</label>
                  <select name="backupId" required style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:13px;">
                    ${summary.backups
                      .filter(b => b.status === 'VERIFIED_HEALTHY')
                      .map(
                        b =>
                          `<option value="${escapeHtml(b.backupId)}">${escapeHtml(b.backupCode)} (${escapeHtml(b.scope)} — ${b.totalRecords} records)</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px;">Disaster Incident Scenario</label>
                  <select name="incidentCategory" required style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:13px;">
                    ${summary.runbooks
                      .map(
                        rb =>
                          `<option value="${escapeHtml(rb.scenarioCode)}">${escapeHtml(rb.scenarioCode)} — ${escapeHtml(rb.title)}</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:#334155;margin-bottom:4px;">Incident Assessment Summary</label>
                  <input type="text" name="incidentSummary" placeholder="Root cause and incident ticket reference..." required style="width:100%;padding:8px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:13px;" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:#991B1B;margin-bottom:4px;">Confirmation Phrase (RESTORE-CONFIRMED:&lt;backupCode&gt;)</label>
                  <input type="text" name="confirmationPhrase" placeholder="RESTORE-CONFIRMED:BKP-..." required style="width:100%;padding:8px 10px;border:1px solid #FCA5A5;border-radius:6px;font-size:13px;" />
                </div>
                <div>
                  <label style="display:block;font-size:12px;font-weight:600;color:#991B1B;margin-bottom:4px;">Independent Approval Request ID (dual control)</label>
                  <input type="text" name="approvalRequestId" placeholder="appr_..." required style="width:100%;padding:8px 10px;border:1px solid #FCA5A5;border-radius:6px;font-size:13px;" />
                </div>
                <div style="grid-column:1 / -1;">
                  <button type="submit" style="padding:10px 18px;background:#991B1B;color:#FFF;border:none;border-radius:6px;font-weight:700;font-size:13px;cursor:pointer;">
                    Execute Authorized Production Recovery (With Pre-Restore Safety Snapshot)
                  </button>
                </div>
              </form>
            `
            : `<div style="padding:12px;background:#FEF2F2;border-radius:6px;color:#991B1B;font-size:12px;font-weight:600;">Restricted: Only authorized MADOX_ADMIN personnel with <code>backups.restore</code> permission may execute production recovery.</div>`
        }
      </div>
    `;
  } else if (activeTab === 'continuity_rpo_rto') {
    bodySectionHtml = `
      <div class="madox-card" style="padding:20px;margin-bottom:24px;">
        <h3 style="margin:0 0 8px 0;font-size:16px;color:#0F172A;">Business Continuity Objectives — Recovery Point Objective (RPO) &amp; Recovery Time Objective (RTO) Targets</h3>
        <p style="margin:0 0 14px 0;font-size:12px;color:#475569;">
          Proposed recovery targets based on current infrastructure capabilities vs. demonstrated sandbox restore performance. Note: Sub-minute Point-in-Time Recovery (PITR) is <strong>not</strong> claimed without continuous PostgreSQL WAL archiving.
        </p>
        <div style="overflow-x:auto;">
          <table class="madox-table" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#F8FAFC;text-align:left;border-bottom:2px solid #E2E8F0;">
                <th style="padding:10px;">Resilience Tier</th>
                <th style="padding:10px;">Approval Status</th>
                <th style="padding:10px;">Proposed RPO</th>
                <th style="padding:10px;">Proposed RTO</th>
                <th style="padding:10px;">Demonstrated Sandbox RTO</th>
                <th style="padding:10px;">PITR Capability &amp; Architectural Notes</th>
              </tr>
            </thead>
            <tbody>
              ${summary.recoveryObjectives
                .map(
                  obj => `
                <tr style="border-bottom:1px solid #E2E8F0;">
                  <td style="padding:10px;font-weight:700;color:#0F172A;">${escapeHtml(obj.tierName)}</td>
                  <td style="padding:10px;">
                    <span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#FEF3C7;color:#92400E;">
                      ${escapeHtml(obj.approvalState)}
                    </span>
                  </td>
                  <td style="padding:10px;font-weight:700;">${obj.proposedRpoMinutes} mins</td>
                  <td style="padding:10px;font-weight:700;">${obj.proposedRtoMinutes} mins</td>
                  <td style="padding:10px;color:#15803D;font-weight:700;">
                    ${obj.demonstratedRestoreTestRtoMs !== undefined ? `${obj.demonstratedRestoreTestRtoMs} ms (Sandbox Verified)` : 'Not Yet Tested'}
                  </td>
                  <td style="padding:10px;color:#475569;">
                    <div><strong>${escapeHtml(obj.pitrCapabilityStatus)}</strong></div>
                    <div style="margin-top:2px;">${escapeHtml(obj.pitrExplanation)}</div>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  } else {
    bodySectionHtml = `
      <div class="madox-card" style="padding:20px;margin-bottom:24px;">
        <h3 style="margin:0 0 12px 0;font-size:16px;color:#0F172A;">Disaster Recovery Runbooks (8 Operational Scenarios)</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:16px;">
          ${summary.runbooks
            .map(
              rb => `
            <div style="padding:16px;border:1px solid #E2E8F0;border-radius:8px;background:#FFFFFF;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <strong style="font-size:14px;color:#0F172A;">${escapeHtml(rb.title)}</strong>
                <span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:#FEE2E2;color:#991B1B;">${escapeHtml(rb.severity)}</span>
              </div>
              <div style="font-size:11px;color:#64748B;margin-bottom:8px;">Code: <code>${escapeHtml(rb.scenarioCode)}</code> | Authorized Roles: <code>${escapeHtml(rb.authorizedInitiatorRoles.join(', '))}</code></div>
              <div style="font-size:12px;color:#334155;line-height:1.5;">
                <div><strong>Recovery Point Rule:</strong> ${escapeHtml(rb.recoveryPointSelectionRule)}</div>
                <div style="margin-top:6px;"><strong>Consistency Checks:</strong> ${escapeHtml(rb.consistencyVerificationSteps.join(' '))}</div>
                <div style="margin-top:6px;color:#991B1B;"><strong>Guardrails:</strong> ${escapeHtml(rb.prohibitedAutomaticActions.join(' '))}</div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <div class="madox-card" style="padding:20px;margin-bottom:24px;">
        <h3 style="margin:0 0 12px 0;font-size:16px;color:#0F172A;">Backup Schedules, Retention Policies &amp; Deletion Safeguards</h3>
        <div style="overflow-x:auto;">
          <table class="madox-table" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#F8FAFC;text-align:left;border-bottom:2px solid #E2E8F0;">
                <th style="padding:10px;">Backup Scope</th>
                <th style="padding:10px;">Cron &amp; Frequency</th>
                <th style="padding:10px;">Retention Days</th>
                <th style="padding:10px;">Min Valid Backups Kept</th>
                <th style="padding:10px;">Approval Governance</th>
                <th style="padding:10px;">Auto-Verify / Sandbox Drill</th>
              </tr>
            </thead>
            <tbody>
              ${summary.retentionPolicies
                .map(
                  pol => `
                <tr style="border-bottom:1px solid #E2E8F0;">
                  <td style="padding:10px;font-weight:700;">${escapeHtml(pol.scope)}</td>
                  <td style="padding:10px;"><code>${escapeHtml(pol.cronSchedule)}</code> (${escapeHtml(pol.frequencyLabel)})</td>
                  <td style="padding:10px;font-weight:700;">${pol.retentionDays} days</td>
                  <td style="padding:10px;">Minimum <strong>${pol.minValidBackupsToKeep}</strong> verified healthy</td>
                  <td style="padding:10px;">
                    <span style="padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;background:${
                      pol.approvalStatus === 'BUSINESS_APPROVED' ? '#DCFCE7' : '#FEF3C7'
                    };color:${pol.approvalStatus === 'BUSINESS_APPROVED' ? '#166534' : '#92400E'};">
                      ${escapeHtml(pol.approvalStatus)}
                    </span>
                  </td>
                  <td style="padding:10px;">
                    Verify: <strong>${pol.autoVerifyAfterCreation ? 'YES' : 'NO'}</strong> | Drill: <strong>${pol.autoRunIsolatedRestoreDrill ? 'YES' : 'NO'}</strong>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="madox-card" style="padding:20px;">
        <h3 style="margin:0 0 12px 0;font-size:16px;color:#0F172A;">Deployment &amp; Configuration Protection Manifest</h3>
        <p style="margin:0 0 12px 0;font-size:12px;color:#475569;">
          Schema Version: <code>${escapeHtml(summary.deploymentProtection.schemaVersion)}</code> |
          Raw Secrets Excluded From Backup Archives: <strong>${summary.deploymentProtection.rawSecretsExcludedFromBackup ? 'YES (Verified)' : 'NO'}</strong>
        </p>
        <div style="overflow-x:auto;">
          <table class="madox-table" style="width:100%;border-collapse:collapse;font-size:12px;">
            <thead>
              <tr style="background:#F8FAFC;text-align:left;border-bottom:2px solid #E2E8F0;">
                <th style="padding:10px;">Environment Variable Reference</th>
                <th style="padding:10px;">Protection Category</th>
                <th style="padding:10px;">Recovery Purpose</th>
              </tr>
            </thead>
            <tbody>
              ${summary.deploymentProtection.requiredEnvVars
                .map(
                  ev => `
                <tr style="border-bottom:1px solid #E2E8F0;">
                  <td style="padding:10px;font-weight:700;"><code>${escapeHtml(ev.envVarName)}</code></td>
                  <td style="padding:10px;">${escapeHtml(ev.category)}</td>
                  <td style="padding:10px;color:#475569;">${escapeHtml(ev.purpose)}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  const contentHtml = `
    <div style="max-width:1400px;margin:0 auto;">
      ${flashHtml}
      ${kpiCardsHtml}
      ${tabsHtml}
      ${bodySectionHtml}
    </div>
  `;

  return renderAppShell({
    title: 'Data Backup, Disaster Recovery & Business Continuity',
    subtitle:
      'AES-256-GCM Encrypted Snapshots, 7-Point Integrity Verification, Isolated Sandbox Restore Testing & DR Runbooks',
    activeNavId: 'admin_backups',
    breadcrumbs: [
      { label: 'Platform Administration', url: '/admin' },
      { label: 'Backups & Disaster Recovery', url: '/admin/backups' }
    ],
    user,
    contentHtml
  });
}
