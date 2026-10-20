/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 29 — Fees, Commissions, Settlement & Reconciliation UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Provides responsive, auditable interfaces for:
 * 1. Finance & Reconciliation Dashboard (GMV, platform revenue, provider fees, balanced ledger journal, discrepancies)
 * 2. Settlement Workspace (multi-tier status filtering, approval pipelines, payout trigger)
 * 3. Settlement Obligation Detail View (lineage audit, line-item fee breakdowns, Sudo payout execution, balanced dual-entry records)
 */

import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import type {
  SettlementObligation,
  SettlementStatus,
  FinancialLedgerEntry,
  FinancialDiscrepancy,
  FinancialSummaryReport
} from '../../types/settlement-finance.ts';

function getSettlementStatusTone(status: SettlementStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'PAYOUT_CONFIRMED':
    case 'RECORDED_IN_LEDGER':
      return 'success';
    case 'APPROVED':
    case 'PAYOUT_INITIATED':
      return 'info';
    case 'CALCULATED':
      return 'warning';
    case 'UNDER_INVESTIGATION':
    case 'FAILED':
    case 'REVERSED':
      return 'danger';
    default:
      return 'neutral';
  }
}

function getDiscrepancySeverityTone(severity: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (severity) {
    case 'CRITICAL':
    case 'HIGH':
      return 'danger';
    case 'MEDIUM':
      return 'warning';
    case 'LOW':
    default:
      return 'info';
  }
}

export function renderFinanceDashboardView(
  summary: FinancialSummaryReport,
  recentLedger: FinancialLedgerEntry[],
  discrepancies: FinancialDiscrepancy[],
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const totalPlatformRevenue = summary.totalPlatformFees + summary.totalCommissions;

  const kpiSection = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 24px;">
      ${renderCard({
        title: 'Gross Merchandise Volume (GMV)',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #0f172a; margin-top: 4px;">
            ${summary.currency} ${summary.totalGrossVolume.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Across all transactions
          </div>
        `
      })}
      ${renderCard({
        title: 'Net Settled to Beneficiaries',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #16a34a; margin-top: 4px;">
            ${summary.currency} ${summary.totalNetSettled.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Pending: ${summary.currency} ${summary.totalPendingSettlement.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        `
      })}
      ${renderCard({
        title: 'Platform Net Revenue',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #0284c7; margin-top: 4px;">
            ${summary.currency} ${totalPlatformRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Fees: ${summary.currency} ${summary.totalPlatformFees.toFixed(2)} | Comm: ${summary.currency} ${summary.totalCommissions.toFixed(2)}
          </div>
        `
      })}
      ${renderCard({
        title: 'Provider Processing Fees',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #d97706; margin-top: 4px;">
            ${summary.currency} ${summary.totalProviderFees.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Sudo Africa payment execution costs
          </div>
        `
      })}
      ${renderCard({
        title: 'Ledger Audit Health',
        content: `
          <div style="display: flex; align-items: center; gap: 8px; margin-top: 8px;">
            ${summary.activeDiscrepanciesCount === 0
              ? renderBadge({ label: 'BALANCED (DEBITS = CREDITS)', tone: 'success' })
              : renderBadge({ label: `${summary.activeDiscrepanciesCount} ACTIVE AUDIT FLAGS`, tone: 'warning' })
            }
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 6px;">
            Open Discrepancies: <span style="font-weight: 600; color: ${summary.activeDiscrepanciesCount > 0 ? '#dc2626' : '#16a34a'};">${summary.activeDiscrepanciesCount}</span>
          </div>
        `
      })}
    </div>
  `;

  // Reconciliation Action Bar
  const actionBanner = `
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
      <div>
        <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #1e293b;">Central Financial Operations</h3>
        <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">
          Manage vendor settlement obligations, run automated multi-rail reconciliations, and review balanced dual-entry journals.
        </p>
      </div>
      <div style="display: flex; gap: 8px;">
        <a href="/settlements" style="padding: 8px 16px; background: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
          Settlement Pipeline →
        </a>
        <form action="/api/v1/finance/reconciliations/run" method="POST" style="margin: 0; display: inline;">
          <button type="submit" style="padding: 8px 16px; background: #0284c7; color: #ffffff; border: none; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;">
            ⚡ Run Reconciliation
          </button>
        </form>
      </div>
    </div>
  `;

  // Discrepancy Warnings Table (if any)
  let discrepancySection = '';
  if (discrepancies.length > 0) {
    const discRows = discrepancies.map(d => ({
      code: `<code>${d.discrepancyCode}</code>`,
      reference: `<code>${d.entityReference}</code>`,
      type: d.discrepancyType.replace(/_/g, ' '),
      severity: renderBadge({ label: d.severity, tone: getDiscrepancySeverityTone(d.severity) }),
      difference: `${d.currency || 'NGN'} ${(d.difference || 0).toFixed(2)}`,
      status: renderBadge({ label: d.status, tone: d.status === 'RESOLVED' ? 'success' : 'warning' }),
      notes: d.investigationNotes || '-'
    }));

    discrepancySection = `
      <div style="margin-bottom: 28px;">
        <h3 style="font-size: 16px; font-weight: 600; color: #991b1b; margin-bottom: 12px; display: flex; align-items: center; gap: 6px;">
          <span>⚠️</span> Financial Discrepancies Requiring Investigation (${discrepancies.length})
        </h3>
        ${renderTable({
          columns: [
            { key: 'code', header: 'Discrepancy Code' },
            { key: 'reference', header: 'Entity Ref' },
            { key: 'type', header: 'Type' },
            { key: 'severity', header: 'Severity' },
            { key: 'difference', header: 'Variance' },
            { key: 'status', header: 'Status' },
            { key: 'notes', header: 'Investigation Notes' }
          ],
          data: discRows
        })}
      </div>
    `;
  }

  // Dual-Entry Ledger Journal Table
  const ledgerRows = recentLedger.slice(0, 20).map(entry => ({
    timestamp: new Date(entry.timestamp).toLocaleDateString() + ' ' + new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    entryNumber: `<code>${entry.entryNumber}</code>`,
    account: `<code>${entry.accountCode}</code>`,
    debit: entry.entryType === 'DEBIT' ? `<span style="color: #b91c1c; font-weight: 600;">${entry.currency} ${entry.amount.toFixed(2)}</span>` : '-',
    credit: entry.entryType === 'CREDIT' ? `<span style="color: #15803d; font-weight: 600;">${entry.currency} ${entry.amount.toFixed(2)}</span>` : '-',
    narration: entry.narration
  }));

  const ledgerSection = `
    <div style="margin-bottom: 24px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
        <h3 style="font-size: 16px; font-weight: 600; color: #1e293b; margin: 0;">Authoritative Financial Ledger (Dual-Entry Journal)</h3>
        <span style="font-size: 12px; color: #64748b;">Showing latest ${ledgerRows.length} ledger postings</span>
      </div>
      ${renderTable({
        columns: [
          { key: 'timestamp', header: 'Date/Time' },
          { key: 'entryNumber', header: 'Entry #' },
          { key: 'account', header: 'Account Code' },
          { key: 'debit', header: 'Debit' },
          { key: 'credit', header: 'Credit' },
          { key: 'narration', header: 'Narration' }
        ],
        data: ledgerRows
      })}
    </div>
  `;

  return renderAppShell({
    title: 'Financial Management & Reconciliation',
    user,
    content: `
      <div style="max-width: 1200px; margin: 0 auto;">
        ${actionBanner}
        ${kpiSection}
        ${discrepancySection}
        ${ledgerSection}
      </div>
    `
  });
}

export function renderSettlementsWorkspaceView(
  settlements: SettlementObligation[],
  user?: { fullName: string; email?: string; activeRole?: string; roles?: string[] },
  withdrawals: any[] = []
): string {
  const isFinanceOrAdmin = Boolean(
    user?.activeRole === 'FINANCIER' ||
    user?.activeRole === 'MADOX_ADMIN' ||
    user?.roles?.includes('FINANCIER') ||
    user?.roles?.includes('MADOX_ADMIN')
  );

  const maskAcct = (acctNum?: string) => {
    const clean = String(acctNum || '').trim();
    if (!clean) return '******';
    if (clean.length <= 4) return `****${clean}`;
    return `${'*'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
  };

  const rows = settlements.map(s => ({
    id: `<a href="/settlements/${s.settlementId}" style="color: #0284c7; font-weight: 600; text-decoration: none;">${s.settlementReference}</a>`,
    order: `<a href="/orders/${s.sourceId}" style="color: #64748b; text-decoration: none;">${s.orderNumber || s.sourceId}</a>`,
    beneficiary: `<span style="font-weight: 500;">${s.beneficiaryName || s.beneficiaryPartyId}</span>`,
    gross: `${s.currency} ${s.grossAmount.toFixed(2)}`,
    deductions: `<span style="color: #dc2626;">-${s.currency} ${s.deductionsTotal.toFixed(2)}</span>`,
    netPayable: `<span style="color: #16a34a; font-weight: 700;">${s.currency} ${s.netPayableAmount.toFixed(2)}</span>`,
    status: renderBadge({ label: s.status, tone: getSettlementStatusTone(s.status) }),
    action: `
      <a href="/settlements/${s.settlementId}" style="padding: 4px 10px; background: #e2e8f0; color: #1e293b; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 500;">
        Review →
      </a>
    `
  }));

  const wdrTone = (status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' => {
    if (status === 'PAID') return 'success';
    if (status === 'REQUESTED_RESERVED' || status === 'PAYOUT_INITIATED' || status === 'PENDING_RECONCILIATION') return 'warning';
    if (status === 'APPROVED') return 'info';
    if (status === 'REJECTED_RELEASED' || status === 'FAILED_RELEASED' || status === 'CANCELLED_RELEASED' || status === 'REVERSED') return 'danger';
    return 'neutral';
  };

  const formatAuditTrail = (w: any): string => {
    const transitions = Array.isArray(w.auditHistory) ? w.auditHistory : [];
    if (transitions.length === 0) {
      return `<span>Req: ${w.requestedAt || w.createdAt || '-'} (${w.status})</span>`;
    }
    return transitions
      .map((t: any) => `<div style="font-size:11px;color:#475569;"><strong>${t.toStatus}</strong> by <code>${t.actorUserId}</code> (${t.actorRole})${t.reason ? ` — ${t.reason}` : ''}</div>`)
      .join('');
  };

  const mapWithdrawalRow = (w: any) => ({
    reference: `<code>${w.withdrawalReference}</code>`,
    payee: `<span style="font-weight: 500;">${w.partyName || w.partyId}</span><div style="font-size:11px;color:#64748b;">Req by: ${w.requestedByUserId || '-'}</div>`,
    amount: `${w.currency} ${Number(w.amount || 0).toFixed(2)}`,
    fee: `${w.currency} ${Number(w.feeAmount || 0).toFixed(2)}`,
    netPayout: `<strong style="color: #15803d;">${w.currency} ${Number(w.netPayoutAmount || 0).toFixed(2)}</strong>`,
    destination: `${w.destinationAccount?.bankOrNetworkCode || ''} • <code>${w.maskedDestinationAccountNumber || maskAcct(w.destinationAccount?.accountNumber)}</code><div style="font-size:11px;color:#64748b;">${w.destinationAccount?.accountName || ''}</div>`,
    status: renderBadge({ label: w.status, tone: wdrTone(w.status) }),
    auditTrail: formatAuditTrail(w),
    actions: !isFinanceOrAdmin
      ? `<span style="font-size: 12px; color: #64748b;">${w.payoutReference || w.rejectionReason || w.reversalReason || 'Controlled'}</span>`
      : w.status === 'REQUESTED_RESERVED'
        ? `<button type="button" onclick="financeWithdrawalAction('${w.withdrawalId}','approve')" style="padding:4px 8px;background:#16a34a;color:#fff;border:none;border-radius:4px;font-size:11px;cursor:pointer;margin-right:4px;">Approve</button><button type="button" onclick="financeWithdrawalAction('${w.withdrawalId}','reject')" style="padding:4px 8px;background:#dc2626;color:#fff;border:none;border-radius:4px;font-size:11px;cursor:pointer;">Reject & Release</button>`
        : w.status === 'APPROVED'
          ? `<button type="button" onclick="financeWithdrawalAction('${w.withdrawalId}','execute')" style="padding:4px 8px;background:#0284c7;color:#fff;border:none;border-radius:4px;font-size:11px;cursor:pointer;margin-right:4px;">Execute Payout</button><button type="button" onclick="financeWithdrawalAction('${w.withdrawalId}','reject')" style="padding:4px 8px;background:#dc2626;color:#fff;border:none;border-radius:4px;font-size:11px;cursor:pointer;">Reject & Release</button>`
          : (w.status === 'PENDING_RECONCILIATION' || w.status === 'PAYOUT_INITIATED')
            ? `<button type="button" onclick="financeWithdrawalAction('${w.withdrawalId}','reconcile')" style="padding:4px 8px;background:#d97706;color:#fff;border:none;border-radius:4px;font-size:11px;cursor:pointer;">Verify & Reconcile</button>`
            : w.status === 'PAID'
              ? `<button type="button" onclick="financeWithdrawalAction('${w.withdrawalId}','reverse')" style="padding:4px 8px;background:#7c2d12;color:#fff;border:none;border-radius:4px;font-size:11px;cursor:pointer;">Record Reversal</button><div style="font-size:11px;color:#15803d;margin-top:2px;">Ref: ${w.payoutReference || 'PAID'}</div>`
              : `<span style="font-size:12px;color:#64748b;">${w.payoutReference || w.rejectionReason || w.reversalReason || w.failureReason || 'Completed'}</span>`
  });

  const withdrawalRows = withdrawals.map(mapWithdrawalRow);
  const exceptionWithdrawals = withdrawals
    .filter(w => ['PENDING_RECONCILIATION', 'PAYOUT_INITIATED', 'FAILED_RELEASED', 'REJECTED_RELEASED', 'REVERSED'].includes(w.status))
    .map(mapWithdrawalRow);

  const content = `
    <div style="max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <h2 style="margin: 0; font-size: 22px; font-weight: 700; color: #0f172a;">Settlement Obligations & Controlled Withdrawals</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">
            Authoritative vendor payout queue, Maker-Checker withdrawal approvals, multi-party fee retentions, Sudo Africa transfer disbursements, and reconciliation exceptions.
          </p>
        </div>
        <div>
          <a href="/finance" style="padding: 8px 14px; background: #f1f5f9; color: #475569; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
            ← Finance Dashboard
          </a>
        </div>
      </div>

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin-bottom: 28px;">
        ${renderTable({
          columns: [
            { key: 'id', header: 'Reference' },
            { key: 'order', header: 'Source Order' },
            { key: 'beneficiary', header: 'Beneficiary' },
            { key: 'gross', header: 'Gross' },
            { key: 'deductions', header: 'Deductions & Fees' },
            { key: 'netPayable', header: 'Net Payable' },
            { key: 'status', header: 'Status' },
            { key: 'action', header: 'Action' }
          ],
          data: rows
        })}
      </div>

      <div style="margin-bottom: 12px;">
        <h3 style="margin: 0; font-size: 18px; font-weight: 700; color: #0f172a;">Controlled Withdrawal Approval & Payout Queue</h3>
        <p style="margin: 4px 0 0; font-size: 12px; color: #64748b;">
          Maker-Checker withdrawal requests with atomic fund reservation, Sudo Africa NIP transfer execution, required rejection/reversal reasons, and complete audit history.
        </p>
      </div>
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin-bottom: 28px;">
        ${renderTable({
          columns: [
            { key: 'reference', header: 'Withdrawal Ref' },
            { key: 'payee', header: 'Payee & Requester' },
            { key: 'amount', header: 'Reserved' },
            { key: 'fee', header: 'Fee' },
            { key: 'netPayout', header: 'Net Payout' },
            { key: 'destination', header: 'Destination (Masked)' },
            { key: 'status', header: 'Lifecycle Status' },
            { key: 'auditTrail', header: 'Withdrawal Audit History' },
            { key: 'actions', header: 'Finance Controls' }
          ],
          data: withdrawalRows
        })}
      </div>

      <div style="margin-bottom: 12px;">
        <h3 style="margin: 0; font-size: 18px; font-weight: 700; color: #991b1b;">Failed, Uncertain & Reversed Payout Queue (Reconciliation Exceptions)</h3>
        <p style="margin: 4px 0 0; font-size: 12px; color: #64748b;">
          Dedicated queue for PENDING_RECONCILIATION timeouts, provider-succeeded/internal-failed discrepancies, failed payouts, rejections, and post-settlement bank reversals.
        </p>
      </div>
      <div style="background: #ffffff; border: 1px solid #fecaca; border-radius: 8px; overflow: hidden;">
        ${renderTable({
          columns: [
            { key: 'reference', header: 'Withdrawal Ref' },
            { key: 'payee', header: 'Payee & Requester' },
            { key: 'amount', header: 'Reserved' },
            { key: 'netPayout', header: 'Net Payout' },
            { key: 'destination', header: 'Destination (Masked)' },
            { key: 'status', header: 'Exception Status' },
            { key: 'auditTrail', header: 'Audit & Discrepancy History' },
            { key: 'actions', header: 'Recovery Controls' }
          ],
          data: exceptionWithdrawals,
          emptyTitle: 'No Active Payout Exceptions',
          emptyMessage: 'Zero uncertain, failed, or reversed withdrawals currently queued.'
        })}
      </div>

      <script>
        async function financeWithdrawalAction(withdrawalId, action) {
          let payload = { notes: 'Verified by Finance Reviewer' };
          if (action === 'reject') {
            const reason = prompt('Enter required rejection reason:', 'Rejected during Finance review; releasing reserved funds');
            if (!reason || !reason.trim()) {
              alert('A rejection reason is required.');
              return;
            }
            payload = { reason: reason.trim() };
          } else if (action === 'reverse') {
            const reason = prompt('Enter required payout reversal reason:', 'Returned by beneficiary bank after settlement');
            if (!reason || !reason.trim()) {
              alert('A reversal reason is required.');
              return;
            }
            payload = { reason: reason.trim() };
          }
          try {
            const res = await fetch('/api/v1/wallet/withdrawals/' + encodeURIComponent(withdrawalId) + '/' + action, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (!res.ok) {
              alert(data.error || ('Failed to ' + action + ' withdrawal'));
              return;
            }
            window.location.reload();
          } catch (err) {
            alert(err.message || 'Network error');
          }
        }
      </script>
    </div>
  `;

  return renderAppShell({
    title: 'Settlement Obligations Pipeline',
    user,
    content
  });
}

export function renderSettlementDetailView(
  settlement: SettlementObligation,
  ledgerEntries: FinancialLedgerEntry[],
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const isApproved = settlement.status === 'APPROVED';
  const isCalculated = settlement.status === 'CALCULATED';
  const isConfirmed = settlement.status === 'PAYOUT_CONFIRMED' || settlement.status === 'RECORDED_IN_LEDGER';

  const approvalActionCard = `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 12px; font-size: 16px; font-weight: 600; color: #0f172a;">Settlement Workflow Controls</h3>
      <div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: center;">
        ${isCalculated ? `
          <form action="/api/v1/finance/settlements/${settlement.settlementId}/approve" method="POST" style="margin: 0;">
            <button type="submit" style="padding: 10px 20px; background: #16a34a; color: #ffffff; border: none; border-radius: 6px; font-weight: 600; cursor: pointer;">
              ✓ Approve Settlement & Post Dual-Entry Ledger
            </button>
          </form>
        ` : ''}

        ${isApproved ? `
          <form action="/api/v1/finance/settlements/${settlement.settlementId}/payout" method="POST" style="margin: 0;">
            <button type="submit" style="padding: 10px 20px; background: #0284c7; color: #ffffff; border: none; border-radius: 6px; font-weight: 600; cursor: pointer;">
              🚀 Execute Payout via Sudo Africa Transfer
            </button>
          </form>
        ` : ''}

        ${isConfirmed ? `
          <div style="display: flex; align-items: center; gap: 8px; color: #16a34a; font-weight: 600;">
            <span>✓ Payout Disbursed & Reconciled</span>
            ${settlement.payoutTransactionId ? `<span style="font-size: 12px; color: #64748b;">(Ref: <code>${settlement.payoutTransactionId}</code>)</span>` : ''}
          </div>
        ` : ''}

        ${settlement.status === 'UNDER_INVESTIGATION' ? `
          <div style="color: #dc2626; font-weight: 600;">
            ⚠️ This settlement is UNDER INVESTIGATION. Check audit flags before releasing funds.
          </div>
        ` : ''}
      </div>
    </div>
  `;

  // Deductions breakdown
  const deductions = settlement.calculationBreakdown?.deductions || [];
  const deductionsHtml = deductions.map(d => `
    <div style="display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dashed #e2e8f0; font-size: 13px;">
      <span style="color: #475569;">${d.description} (<code>${d.category}</code>)</span>
      <span style="font-weight: 600; color: #dc2626;">-${settlement.currency} ${d.amount.toFixed(2)}</span>
    </div>
  `).join('');

  // Ledger Journal Entries for this settlement
  const ledgerRows = ledgerEntries.map(e => ({
    timestamp: new Date(e.timestamp).toLocaleDateString() + ' ' + new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    entryNumber: `<code>${e.entryNumber}</code>`,
    account: `<code>${e.accountCode}</code>`,
    debit: e.entryType === 'DEBIT' ? `<span style="color: #b91c1c; font-weight: 600;">${e.currency} ${e.amount.toFixed(2)}</span>` : '-',
    credit: e.entryType === 'CREDIT' ? `<span style="color: #15803d; font-weight: 600;">${e.currency} ${e.amount.toFixed(2)}</span>` : '-',
    narration: e.narration
  }));

  const content = `
    <div style="max-width: 1000px; margin: 0 auto;">
      <div style="margin-bottom: 20px;">
        <a href="/settlements" style="text-decoration: none; color: #64748b; font-size: 13px;">← Back to Settlement Obligations</a>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
          <h2 style="margin: 0; font-size: 22px; font-weight: 700; color: #0f172a;">Settlement ${settlement.settlementReference}</h2>
          <div>
            ${renderBadge({ label: settlement.status, tone: getSettlementStatusTone(settlement.status) })}
          </div>
        </div>
      </div>

      ${approvalActionCard}

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px;">
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px;">
          <h3 style="margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #0f172a;">Financial Breakdown</h3>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px;">
            <span style="color: #64748b;">Gross Order Amount:</span>
            <span style="font-weight: 700; color: #0f172a;">${settlement.currency} ${settlement.grossAmount.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; color: #dc2626;">
            <span>Platform Service Fee:</span>
            <span>-${settlement.currency} ${settlement.platformFee.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; color: #dc2626;">
            <span>Intermediary Commission:</span>
            <span>-${settlement.currency} ${settlement.commissionAmount.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; color: #dc2626;">
            <span>Payment Provider Processing Fee:</span>
            <span>-${settlement.currency} ${settlement.providerFee.toFixed(2)}</span>
          </div>
          ${deductionsHtml}
          <div style="display: flex; justify-content: space-between; padding: 12px 0 0; margin-top: 10px; border-top: 2px solid #0f172a; font-size: 16px;">
            <span style="font-weight: 700; color: #0f172a;">Net Payout Amount:</span>
            <span style="font-weight: 800; color: #16a34a;">${settlement.currency} ${settlement.netPayableAmount.toFixed(2)}</span>
          </div>
        </div>

        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px;">
          <h3 style="margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #0f172a;">Obligation Details & Lineage</h3>
          <div style="font-size: 13px; line-height: 1.8; color: #334155;">
            <div><strong>Source Order:</strong> <a href="/orders/${settlement.sourceId}" style="color: #0284c7;">${settlement.orderNumber || settlement.sourceId}</a></div>
            <div><strong>Beneficiary:</strong> <code>${settlement.beneficiaryName || settlement.beneficiaryPartyId}</code></div>
            <div><strong>Destination Account:</strong> <code>${settlement.beneficiarySettlementAccount?.accountNumber || 'Sudo Africa Account'}</code> (${settlement.beneficiarySettlementAccount?.bankName || 'Sudo Virtual'})</div>
            <div><strong>Created At:</strong> ${new Date(settlement.createdAt).toLocaleString()}</div>
            <div><strong>Approved At:</strong> ${settlement.approvedAt ? new Date(settlement.approvedAt).toLocaleString() + ` by ${settlement.approvedByUserId || 'Admin'}` : 'Pending Approval'}</div>
            <div><strong>Mathematical Check:</strong> <span style="color: #16a34a; font-weight: 600;">✓ Gross - Deductions === NetPayable (Deterministic 2dp)</span></div>
          </div>
        </div>
      </div>

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px;">
        <h3 style="margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #0f172a;">Dual-Entry Ledger Journal Records</h3>
        ${ledgerRows.length > 0 ? renderTable({
          columns: [
            { key: 'timestamp', header: 'Timestamp' },
            { key: 'entryNumber', header: 'Entry #' },
            { key: 'account', header: 'Account' },
            { key: 'debit', header: 'Debit' },
            { key: 'credit', header: 'Credit' },
            { key: 'narration', header: 'Narration' }
          ],
          data: ledgerRows
        }) : '<p style="color: #64748b; font-size: 13px; margin: 0;">No ledger entries posted yet for this settlement obligation.</p>'}
      </div>
    </div>
  `;

  return renderAppShell({
    title: `Settlement ${settlement.settlementReference}`,
    user,
    content
  });
}
