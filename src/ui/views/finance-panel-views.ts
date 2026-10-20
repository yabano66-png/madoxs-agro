/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 30 — Finance Panel UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Provides responsive, auditable, high-contrast interfaces for:
 * 1. Finance Panel Master Dashboard (GMV, collections, revenue, gateway costs, net contribution, obligations)
 * 2. Searchable Transaction Register (server-side pagination, filters, status indicators)
 * 3. Transaction Details & Lifecycle Timeline (masked credentials, fee splits, audit events)
 * 4. Revenue & Expense Statement + Trial Balance (Chart of Accounts)
 * 5. Financial Adjustments Workspace (Maker-Checker approval controls, corrective ledger links)
 */

import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import type {
  FinancialDashboardMetrics,
  FinancialTransactionRecord,
  PaginatedTransactionsResult,
  TrialBalanceReport,
  RevenueExpenseStatement,
  FinancialAdjustment,
  FinanceFilterParams
} from '../../types/finance-panel.ts';

function formatMoney(amount: number, currency: string = 'NGN'): string {
  return `${currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getPaymentStatusTone(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'PAID':
    case 'SUCCESS':
      return 'success';
    case 'PENDING':
    case 'PROCESSING':
      return 'warning';
    case 'FAILED':
    case 'CANCELLED':
      return 'danger';
    case 'REFUNDED':
    case 'PARTIALLY_REFUNDED':
      return 'neutral';
    default:
      return 'neutral';
  }
}

function getSettlementStatusTone(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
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

// ============================================================
// 1. MASTER FINANCE PANEL DASHBOARD VIEW
// ============================================================

export function renderFinancePanelMasterView(
  metrics: FinancialDashboardMetrics,
  recentTransactions: FinancialTransactionRecord[],
  pendingAdjustments: FinancialAdjustment[],
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  // Navigation / Action Ribbon
  const actionRibbon = `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px 20px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <div>
        <h2 style="margin: 0; font-size: 20px; font-weight: 700; color: #0f172a;">Finance Operations & Treasury Control — Financial Management & Reconciliation</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">
          Authoritative oversight of trade volume, collections, gateway costs, platform earnings, and payout obligations.
        </p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <a href="/finance/transactions" style="padding: 8px 14px; background: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
          Transaction Register →
        </a>
        <a href="/settlements" style="padding: 8px 14px; background: #f1f5f9; color: #1e293b; text-decoration: none; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; font-weight: 500;">
          Settlement Pipeline
        </a>
        <a href="/finance/reports" style="padding: 8px 14px; background: #f1f5f9; color: #1e293b; text-decoration: none; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; font-weight: 500;">
          Financial Statements
        </a>
        <a href="/finance/adjustments" style="padding: 8px 14px; background: #f1f5f9; color: #1e293b; text-decoration: none; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; font-weight: 500;">
          Adjustments (${pendingAdjustments.length})
        </a>
        <form action="/api/v1/finance/reconciliations/run" method="POST" style="margin: 0; display: inline;">
          <button type="submit" style="padding: 8px 14px; background: #0284c7; color: #ffffff; border: none; border-radius: 6px; font-size: 13px; font-weight: 500; cursor: pointer;">
            ⚡ Run Reconciliation
          </button>
        </form>
      </div>
    </div>
  `;

  // Filters Bar
  const filtersBar = `
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 24px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; font-size: 13px;">
      <span style="font-weight: 600; color: #475569;">Reporting Period:</span>
      <span style="padding: 4px 10px; background: #e2e8f0; border-radius: 4px; font-family: monospace;">${metrics.reportingPeriod}</span>
      <span style="margin-left: 12px; font-weight: 600; color: #475569;">Active Currency:</span>
      <span style="padding: 4px 10px; background: #e2e8f0; border-radius: 4px; font-weight: 600;">${metrics.currency}</span>
      ${metrics.organizationId ? `<span style="margin-left: 12px; font-weight: 600; color: #475569;">Organization:</span> <span style="padding: 4px 10px; background: #e2e8f0; border-radius: 4px;"><code>${metrics.organizationId}</code></span>` : ''}
      <div style="margin-left: auto;">
        <a href="/api/v1/finance/export?reportType=TRANSACTIONS&format=CSV" style="color: #0284c7; text-decoration: none; font-weight: 600;">
          📥 Export Transaction CSV
        </a>
      </div>
    </div>
  `;

  // 8 Primary KPI Cards
  const kpiGrid = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin-bottom: 24px;">
      ${renderCard({
        title: 'Gross Merchandise Volume (GMV)',
        content: `
          <div style="font-size: 24px; font-weight: 700; color: #0f172a; margin-top: 4px;">
            ${formatMoney(metrics.totalTransactionVolume, metrics.currency)}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Total gross volume processed
          </div>
        `
      })}

      ${renderCard({
        title: 'Confirmed Inbound Collections',
        content: `
          <div style="font-size: 24px; font-weight: 700; color: #16a34a; margin-top: 4px;">
            ${formatMoney(metrics.confirmedPaymentsReceived, metrics.currency)}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Pending In-Flight: ${formatMoney(metrics.pendingPaymentsVolume, metrics.currency)} (${metrics.pendingPaymentsCount})
          </div>
        `
      })}

      ${renderCard({
        title: 'Platform Net Revenue',
        content: `
          <div style="font-size: 24px; font-weight: 700; color: #0284c7; margin-top: 4px;">
            ${formatMoney(metrics.totalPlatformRevenue, metrics.currency)}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Fees: ${formatMoney(metrics.platformFees, metrics.currency)} | Comm: ${formatMoney(metrics.commissions, metrics.currency)}
          </div>
        `
      })}

      ${renderCard({
        title: 'Net Platform Contribution',
        content: `
          <div style="font-size: 24px; font-weight: 700; color: ${metrics.netPlatformContribution >= 0 ? '#15803d' : '#dc2626'}; margin-top: 4px;">
            ${formatMoney(metrics.netPlatformContribution, metrics.currency)}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Revenue minus gateway costs & refunds
          </div>
        `
      })}

      ${renderCard({
        title: 'Payment Gateway Expenses',
        content: `
          <div style="font-size: 24px; font-weight: 700; color: #d97706; margin-top: 4px;">
            ${formatMoney(metrics.confirmedProviderFees, metrics.currency)}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Sudo Africa & NIP processing costs
          </div>
        `
      })}

      ${renderCard({
        title: 'Outstanding Vendor Payables',
        content: `
          <div style="font-size: 24px; font-weight: 700; color: #ea580c; margin-top: 4px;">
            ${formatMoney(metrics.outstandingSettlementObligations, metrics.currency)}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Approved Unpaid: ${formatMoney(metrics.approvedUnpaidSettlements, metrics.currency)}
          </div>
        `
      })}

      ${renderCard({
        title: 'Confirmed Vendor Payouts',
        content: `
          <div style="font-size: 24px; font-weight: 700; color: #475569; margin-top: 4px;">
            ${formatMoney(metrics.confirmedPayouts, metrics.currency)}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Wallet Liabilities: ${formatMoney(metrics.walletLiabilities, metrics.currency)}
          </div>
        `
      })}

      ${renderCard({
        title: 'Authoritative Financial Ledger (General Ledger Audit Health)',
        content: `
          <div style="display: flex; align-items: center; gap: 8px; margin-top: 4px;">
            ${metrics.ledgerBalanceStatus === 'BALANCED'
              ? renderBadge({ label: 'BALANCED (DEBITS = CREDITS)', tone: 'success' })
              : renderBadge({ label: 'UNBALANCED VARIANCE', tone: 'danger' })
            }
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 6px;">
            Debits: ${formatMoney(metrics.ledgerTotalDebits, metrics.currency)} | Credits: ${formatMoney(metrics.ledgerTotalCredits, metrics.currency)}
          </div>
        `
      })}
    </div>
  `;

  // Discrepancy warning banner if open
  let discrepancyBanner = '';
  if (metrics.activeDiscrepanciesCount > 0) {
    discrepancyBanner = `
      <div style="background: #fef2f2; border: 1px solid #f87171; border-radius: 8px; padding: 14px 18px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 20px;">⚠️</span>
          <div>
            <strong style="color: #991b1b; font-size: 14px;">Reconciliation Exceptions Detected</strong>
            <div style="font-size: 12px; color: #7f1d1d;">There are ${metrics.activeDiscrepanciesCount} active discrepancy records requiring investigation before releasing payouts.</div>
          </div>
        </div>
        <a href="/finance#discrepancies" style="padding: 6px 12px; background: #dc2626; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 600;">
          Inspect Discrepancies →
        </a>
      </div>
    `;
  }

  // Pending Adjustments Section (Maker-Checker queue)
  let adjustmentsSection = '';
  if (pendingAdjustments.length > 0) {
    const adjRows = pendingAdjustments.map(a => ({
      reference: `<code>${a.adjustmentReference}</code>`,
      type: renderBadge({ label: a.adjustmentType, tone: 'warning' }),
      direction: `<strong>${a.direction}</strong>`,
      account: `<code>${a.targetAccount}</code>`,
      amount: `<span style="font-weight: 700;">${formatMoney(a.amount, a.currency)}</span>`,
      requester: a.requestedByUserEmail || a.requestedByUserId,
      reason: a.reason,
      action: `
        <a href="/finance/adjustments" style="padding: 4px 10px; background: #0284c7; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 500;">
          Review & Approve →
        </a>
      `
    }));

    adjustmentsSection = `
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
          <div>
            <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #0f172a;">Pending Financial Adjustments (Maker-Checker Queue)</h3>
            <p style="margin: 2px 0 0; font-size: 12px; color: #64748b;">Adjustments requested by finance officers requiring independent approver authorization.</p>
          </div>
          <span style="font-size: 12px; font-weight: 600; color: #d97706;">${pendingAdjustments.length} pending review</span>
        </div>
        ${renderTable({
          columns: [
            { key: 'reference', header: 'Reference' },
            { key: 'type', header: 'Adjustment Type' },
            { key: 'direction', header: 'Direction' },
            { key: 'account', header: 'Target Account' },
            { key: 'amount', header: 'Amount' },
            { key: 'requester', header: 'Requested By' },
            { key: 'reason', header: 'Justification' },
            { key: 'action', header: 'Action' }
          ],
          data: adjRows
        })}
      </div>
    `;
  }

  // Recent Transactions Table
  const txRows = recentTransactions.slice(0, 10).map(t => ({
    reference: `<a href="/finance/transactions/${t.transactionId}" style="color: #0284c7; font-weight: 600; text-decoration: none;">${t.internalReference}</a>`,
    order: t.orderNumber ? `<a href="/orders/${t.orderId}" style="color: #64748b; text-decoration: none;">${t.orderNumber}</a>` : '-',
    type: renderBadge({ label: t.transactionType.replace(/_/g, ' '), tone: 'neutral' }),
    amount: `<span style="font-weight: 700;">${formatMoney(t.amount, t.currency)}</span>`,
    paymentStatus: renderBadge({ label: t.paymentStatus, tone: getPaymentStatusTone(t.paymentStatus) }),
    settlementStatus: renderBadge({ label: t.settlementStatus, tone: getSettlementStatusTone(t.settlementStatus) }),
    date: new Date(t.createdAt).toLocaleDateString() + ' ' + new Date(t.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    action: `
      <a href="/finance/transactions/${t.transactionId}" style="padding: 4px 8px; background: #f1f5f9; color: #0f172a; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 500;">
        Details →
      </a>
    `
  }));

  const transactionsSection = `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
        <div>
          <h3 style="margin: 0; font-size: 16px; font-weight: 600; color: #0f172a;">Recent Financial Transactions</h3>
          <p style="margin: 2px 0 0; font-size: 12px; color: #64748b;">Authoritative payment settlements and inbound order deposits.</p>
        </div>
        <a href="/finance/transactions" style="font-size: 13px; font-weight: 600; color: #0284c7; text-decoration: none;">
          View All Transactions →
        </a>
      </div>
      ${renderTable({
        columns: [
          { key: 'reference', header: 'Internal Ref' },
          { key: 'order', header: 'Order Ref' },
          { key: 'type', header: 'Type' },
          { key: 'amount', header: 'Gross Amount' },
          { key: 'paymentStatus', header: 'Payment Status' },
          { key: 'settlementStatus', header: 'Settlement Status' },
          { key: 'date', header: 'Timestamp' },
          { key: 'action', header: 'Action' }
        ],
        data: txRows
      })}
    </div>
  `;

  return renderAppShell({
    title: 'Finance Panel',
    activeNavId: 'finance',
    user,
    content: `
      <div style="max-width: 1280px; margin: 0 auto;">
        ${actionRibbon}
        ${filtersBar}
        ${discrepancyBanner}
        ${kpiGrid}
        ${adjustmentsSection}
        ${transactionsSection}
      </div>
    `
  });
}

// ============================================================
// 2. FINANCIAL TRANSACTION REGISTER VIEW
// ============================================================

export function renderTransactionRegisterView(
  result: PaginatedTransactionsResult,
  filters: FinanceFilterParams = {},
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const rows = result.items.map(t => ({
    reference: `<a href="/finance/transactions/${t.transactionId}" style="color: #0284c7; font-weight: 600; text-decoration: none;">${t.internalReference}</a>`,
    order: t.orderNumber ? `<a href="/orders/${t.orderId}" style="color: #475569; text-decoration: none;">${t.orderNumber}</a>` : '-',
    payer: t.payerPartyId ? `<code>${t.payerPartyId.slice(0, 12)}</code>` : '-',
    amount: `<span style="font-weight: 700;">${formatMoney(t.amount, t.currency)}</span>`,
    paymentStatus: renderBadge({ label: t.paymentStatus, tone: getPaymentStatusTone(t.paymentStatus) }),
    platformFee: formatMoney(t.platformFee, t.currency),
    netSettlement: `<span style="font-weight: 600; color: #16a34a;">${formatMoney(t.netSettlementAmount, t.currency)}</span>`,
    settlementStatus: renderBadge({ label: t.settlementStatus, tone: getSettlementStatusTone(t.settlementStatus) }),
    providerRef: t.providerReference ? `<code>${t.providerReference}</code>` : '-',
    date: new Date(t.createdAt).toLocaleDateString(),
    action: `
      <a href="/finance/transactions/${t.transactionId}" style="padding: 4px 10px; background: #f1f5f9; color: #0f172a; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 500;">
        Review →
      </a>
    `
  }));

  // Pagination navigation
  const prevPage = result.page > 1 ? result.page - 1 : 1;
  const nextPage = result.page < result.totalPages ? result.page + 1 : result.totalPages;

  const content = `
    <div style="max-width: 1280px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px;">
        <div>
          <h2 style="margin: 0; font-size: 22px; font-weight: 700; color: #0f172a;">Financial Transaction Register</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">
            Authoritative financial transaction ledger records, payment states, fee deductions, and settlement status.
          </p>
        </div>
        <div style="display: flex; gap: 8px;">
          <a href="/finance" style="padding: 8px 14px; background: #f1f5f9; color: #475569; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
            ← Finance Panel
          </a>
          <a href="/api/v1/finance/export?reportType=TRANSACTIONS&format=CSV" style="padding: 8px 14px; background: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
            📥 Export CSV
          </a>
        </div>
      </div>

      <!-- Search & Filters -->
      <form action="/finance/transactions" method="GET" style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 20px; display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-end;">
        <div style="flex: 1; min-width: 200px;">
          <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Search Reference / Order</label>
          <input type="text" name="searchQuery" value="${filters.searchQuery || ''}" placeholder="e.g. PAY-2026 or ORD-..." style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; box-sizing: border-box;" />
        </div>
        <div style="width: 140px;">
          <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Status</label>
          <select name="paymentStatus" style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px;">
            <option value="">All Statuses</option>
            <option value="PAID" ${filters.paymentStatus === 'PAID' ? 'selected' : ''}>PAID</option>
            <option value="PENDING" ${filters.paymentStatus === 'PENDING' ? 'selected' : ''}>PENDING</option>
            <option value="FAILED" ${filters.paymentStatus === 'FAILED' ? 'selected' : ''}>FAILED</option>
          </select>
        </div>
        <div style="width: 100px;">
          <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Currency</label>
          <select name="currency" style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px;">
            <option value="NGN" ${filters.currency === 'NGN' ? 'selected' : ''}>NGN</option>
            <option value="USD" ${filters.currency === 'USD' ? 'selected' : ''}>USD</option>
          </select>
        </div>
        <button type="submit" style="padding: 8px 16px; background: #0284c7; color: #ffffff; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">
          Filter
        </button>
      </form>

      <!-- Table -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; margin-bottom: 16px;">
        ${renderTable({
          columns: [
            { key: 'reference', header: 'Internal Reference' },
            { key: 'order', header: 'Order Ref' },
            { key: 'payer', header: 'Payer' },
            { key: 'amount', header: 'Gross Amount' },
            { key: 'paymentStatus', header: 'Payment' },
            { key: 'platformFee', header: 'Platform Fee' },
            { key: 'netSettlement', header: 'Net Settlement' },
            { key: 'settlementStatus', header: 'Settlement' },
            { key: 'providerRef', header: 'Provider Ref' },
            { key: 'date', header: 'Date' },
            { key: 'action', header: 'Action' }
          ],
          data: rows
        })}
      </div>

      <!-- Pagination -->
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 12px 16px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 13px; color: #64748b;">
        <div>
          Showing page <strong>${result.page}</strong> of <strong>${result.totalPages}</strong> (${result.total} total transactions)
        </div>
        <div style="display: flex; gap: 8px;">
          ${result.page > 1 ? `<a href="/finance/transactions?page=${prevPage}" style="padding: 6px 12px; background: #f1f5f9; color: #0f172a; text-decoration: none; border-radius: 4px; font-weight: 500;">Previous</a>` : ''}
          ${result.page < result.totalPages ? `<a href="/finance/transactions?page=${nextPage}" style="padding: 6px 12px; background: #f1f5f9; color: #0f172a; text-decoration: none; border-radius: 4px; font-weight: 500;">Next</a>` : ''}
        </div>
      </div>
    </div>
  `;

  return renderAppShell({
    title: 'Financial Transaction Register',
    activeNavId: 'finance',
    user,
    content
  });
}

// ============================================================
// 3. TRANSACTION DETAILS & TIMELINE VIEW
// ============================================================

export function renderTransactionDetailView(
  tx: FinancialTransactionRecord,
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const timelineHtml = tx.timeline.map((event, idx) => `
    <div style="display: flex; gap: 16px; margin-bottom: 20px; position: relative;">
      <div style="display: flex; flex-direction: column; align-items: center;">
        <div style="width: 28px; height: 28px; border-radius: 50%; background: #0284c7; color: #ffffff; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: 700;">
          ${idx + 1}
        </div>
        ${idx < tx.timeline.length - 1 ? '<div style="width: 2px; flex: 1; background: #e2e8f0; margin-top: 4px;"></div>' : ''}
      </div>
      <div style="flex: 1; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
          <strong style="font-size: 14px; color: #0f172a;">${event.title}</strong>
          <span style="font-size: 12px; color: #64748b;">${new Date(event.timestamp).toLocaleString()}</span>
        </div>
        <div style="font-size: 13px; color: #334155;">${event.description}</div>
      </div>
    </div>
  `).join('');

  const content = `
    <div style="max-width: 1000px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div>
          <div style="display: flex; align-items: center; gap: 10px;">
            <h2 style="margin: 0; font-size: 22px; font-weight: 700; color: #0f172a;">Transaction: ${tx.internalReference}</h2>
            ${renderBadge({ label: tx.paymentStatus, tone: getPaymentStatusTone(tx.paymentStatus) })}
          </div>
          <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">
            Provider: <strong>${tx.provider}</strong> | Created: ${new Date(tx.createdAt).toLocaleString()}
          </p>
        </div>
        <a href="/finance/transactions" style="padding: 8px 14px; background: #f1f5f9; color: #475569; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
          ← Transaction Register
        </a>
      </div>

      <!-- Financial Split Breakdown Card -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
        <h3 style="margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #0f172a;">Monetary Breakdown & Clearing Split</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px;">
          <div style="background: #f8fafc; padding: 14px; border-radius: 6px; border: 1px solid #e2e8f0;">
            <div style="font-size: 12px; color: #64748b;">Gross Amount Collected</div>
            <div style="font-size: 20px; font-weight: 700; color: #0f172a; margin-top: 4px;">
              ${formatMoney(tx.amount, tx.currency)}
            </div>
          </div>
          <div style="background: #f8fafc; padding: 14px; border-radius: 6px; border: 1px solid #e2e8f0;">
            <div style="font-size: 12px; color: #64748b;">Platform Fee (Earned)</div>
            <div style="font-size: 20px; font-weight: 700; color: #0284c7; margin-top: 4px;">
              ${formatMoney(tx.platformFee, tx.currency)}
            </div>
          </div>
          <div style="background: #f8fafc; padding: 14px; border-radius: 6px; border: 1px solid #e2e8f0;">
            <div style="font-size: 12px; color: #64748b;">Commission Revenue</div>
            <div style="font-size: 20px; font-weight: 700; color: #7c3aed; margin-top: 4px;">
              ${formatMoney(tx.commissionAmount, tx.currency)}
            </div>
          </div>
          <div style="background: #f8fafc; padding: 14px; border-radius: 6px; border: 1px solid #e2e8f0;">
            <div style="font-size: 12px; color: #64748b;">Gateway / Provider Fee</div>
            <div style="font-size: 20px; font-weight: 700; color: #d97706; margin-top: 4px;">
              ${formatMoney(tx.providerFee, tx.currency)}
            </div>
          </div>
          <div style="background: #f0fdf4; padding: 14px; border-radius: 6px; border: 1px solid #bbf7d0;">
            <div style="font-size: 12px; color: #166534;">Net Vendor Payable</div>
            <div style="font-size: 20px; font-weight: 700; color: #15803d; margin-top: 4px;">
              ${formatMoney(tx.netSettlementAmount, tx.currency)}
            </div>
          </div>
        </div>
      </div>

      <!-- Transaction Lineage & Provider Audit Metadata -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
        <h3 style="margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #0f172a;">Counterparty & System Associations</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 13px;">
          <div>
            <div style="color: #64748b; margin-bottom: 2px;">Order Reference:</div>
            <div>${tx.orderNumber ? `<a href="/orders/${tx.orderId}" style="color: #0284c7; font-weight: 600;">${tx.orderNumber}</a>` : 'N/A (Direct Top-up)'}</div>
          </div>
          <div>
            <div style="color: #64748b; margin-bottom: 2px;">Provider Reference (Masked/Audited):</div>
            <div><code>${tx.providerReference || 'N/A'}</code></div>
          </div>
          <div>
            <div style="color: #64748b; margin-bottom: 2px;">Payer Party ID:</div>
            <div><code>${tx.payerPartyId || 'N/A'}</code></div>
          </div>
          <div>
            <div style="color: #64748b; margin-bottom: 2px;">Beneficiary Party ID:</div>
            <div><code>${tx.beneficiaryPartyId || 'N/A'}</code></div>
          </div>
        </div>
      </div>

      <!-- Lifecycle Timeline -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px;">
        <h3 style="margin: 0 0 20px; font-size: 16px; font-weight: 600; color: #0f172a;">Authoritative Transaction Lifecycle</h3>
        <div>
          ${timelineHtml}
        </div>
      </div>
    </div>
  `;

  return renderAppShell({
    title: `Transaction: ${tx.internalReference}`,
    activeNavId: 'finance',
    user,
    content
  });
}

// ============================================================
// 4. FINANCIAL STATEMENTS & TRIAL BALANCE VIEW
// ============================================================

export function renderFinancialReportsView(
  revExp: RevenueExpenseStatement,
  trialBalance: TrialBalanceReport,
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  // Trial balance account rows
  const tbRows = trialBalance.accounts.map(acc => ({
    code: `<code>${acc.accountCode}</code>`,
    name: acc.accountName,
    class: renderBadge({ label: acc.classification, tone: 'neutral' }),
    debit: acc.debitTotal > 0 ? `<span style="font-weight: 600; color: #b91c1c;">${formatMoney(acc.debitTotal, trialBalance.currency)}</span>` : '-',
    credit: acc.creditTotal > 0 ? `<span style="font-weight: 600; color: #15803d;">${formatMoney(acc.creditTotal, trialBalance.currency)}</span>` : '-',
    net: `<span style="font-weight: 700;">${formatMoney(acc.netBalance, trialBalance.currency)}</span> (${acc.normalBalance})`
  }));

  const content = `
    <div style="max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h2 style="margin: 0; font-size: 22px; font-weight: 700; color: #0f172a;">Authoritative Financial Statements</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">
            Trial balance double-entry verification and platform revenue/expense performance.
          </p>
        </div>
        <div style="display: flex; gap: 8px;">
          <a href="/finance" style="padding: 8px 14px; background: #f1f5f9; color: #475569; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
            ← Finance Panel
          </a>
          <a href="/api/v1/finance/export?reportType=REVENUE_EXPENSE&format=CSV" style="padding: 8px 14px; background: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
            📥 Export Statement CSV
          </a>
        </div>
      </div>

      <!-- Revenue & Expense Statement -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; margin-bottom: 24px;">
        <h3 style="margin: 0 0 16px; font-size: 18px; font-weight: 700; color: #0f172a;">Revenue & Expense Statement</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
          <!-- Left: Revenue -->
          <div>
            <h4 style="margin: 0 0 12px; font-size: 14px; font-weight: 600; color: #15803d; text-transform: uppercase;">Recognized Operating Revenue</h4>
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px;">
              <span>Platform Trade Fees</span>
              <span style="font-weight: 600;">${formatMoney(revExp.revenue.platformFees, revExp.currency)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px;">
              <span>Treasury Commissions</span>
              <span style="font-weight: 600;">${formatMoney(revExp.revenue.commissions, revExp.currency)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 12px 0; font-size: 14px; font-weight: 700; color: #15803d;">
              <span>Total Recognized Revenue</span>
              <span>${formatMoney(revExp.revenue.totalRecognizedRevenue, revExp.currency)}</span>
            </div>
          </div>

          <!-- Right: Expenses -->
          <div>
            <h4 style="margin: 0 0 12px; font-size: 14px; font-weight: 600; color: #b91c1c; text-transform: uppercase;">Direct Operating Expenses</h4>
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px;">
              <span>Gateway / Provider Costs (Sudo)</span>
              <span style="font-weight: 600; color: #dc2626;">-${formatMoney(revExp.expenses.providerCosts, revExp.currency)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px;">
              <span>Settled Refunds</span>
              <span style="font-weight: 600; color: #dc2626;">-${formatMoney(revExp.expenses.refundsIncurred, revExp.currency)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px;">
              <span>Approved Fee Rebates / Adjustments</span>
              <span style="font-weight: 600; color: #dc2626;">-${formatMoney(revExp.expenses.adjustmentsExpense, revExp.currency)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 12px 0; font-size: 14px; font-weight: 700; color: #b91c1c;">
              <span>Total Direct Expenses</span>
              <span>-${formatMoney(revExp.expenses.totalDirectExpenses, revExp.currency)}</span>
            </div>
          </div>
        </div>

        <div style="margin-top: 20px; padding: 16px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <strong style="color: #166534; font-size: 15px;">Net Platform Contribution (Gross Profit Margin)</strong>
            <div style="font-size: 12px; color: #15803d;">Net margin retained by Madox Consulting after direct trade costs</div>
          </div>
          <div style="font-size: 22px; font-weight: 800; color: #15803d;">
            ${formatMoney(revExp.netPlatformContribution, revExp.currency)}
          </div>
        </div>
      </div>

      <!-- Trial Balance / Chart of Accounts -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <div>
            <h3 style="margin: 0; font-size: 18px; font-weight: 700; color: #0f172a;">Trial Balance & Double-Entry Ledger</h3>
            <p style="margin: 2px 0 0; font-size: 12px; color: #64748b;">Authoritative summary of debit and credit balances across standard accounts.</p>
          </div>
          <div>
            ${trialBalance.isBalanced
              ? renderBadge({ label: 'BALANCED (DEBITS === CREDITS)', tone: 'success' })
              : renderBadge({ label: `VARIANCE: ${formatMoney(trialBalance.variance, trialBalance.currency)}`, tone: 'danger' })
            }
          </div>
        </div>

        <div style="overflow-x: auto;">
          ${renderTable({
            columns: [
              { key: 'code', header: 'Account Code' },
              { key: 'name', header: 'Account Name' },
              { key: 'class', header: 'Classification' },
              { key: 'debit', header: 'Total Debits' },
              { key: 'credit', header: 'Total Credits' },
              { key: 'net', header: 'Net Balance' }
            ],
            data: tbRows
          })}
        </div>

        <!-- Totals footer -->
        <div style="margin-top: 16px; padding: 12px 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; display: flex; justify-content: space-between; font-weight: 700; font-size: 14px;">
          <span>Grand Totals:</span>
          <div>
            <span style="color: #b91c1c; margin-right: 24px;">Total Debits: ${formatMoney(trialBalance.totalDebits, trialBalance.currency)}</span>
            <span style="color: #15803d;">Total Credits: ${formatMoney(trialBalance.totalCredits, trialBalance.currency)}</span>
          </div>
        </div>
      </div>
    </div>
  `;

  return renderAppShell({
    title: 'Financial Statements & Trial Balance',
    activeNavId: 'finance',
    user,
    content
  });
}

// ============================================================
// 5. FINANCIAL ADJUSTMENTS WORKSPACE VIEW
// ============================================================

export function renderFinancialAdjustmentsView(
  adjustments: FinancialAdjustment[],
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const pending = adjustments.filter(a => a.status === 'PENDING_APPROVAL');
  const history = adjustments.filter(a => a.status !== 'PENDING_APPROVAL');

  const pendingRows = pending.map(a => ({
    reference: `<code>${a.adjustmentReference}</code>`,
    entity: `<code>${a.relatedEntityType} (${a.relatedEntityId})</code>`,
    type: renderBadge({ label: a.adjustmentType, tone: 'warning' }),
    direction: `<strong>${a.direction}</strong>`,
    amount: `<span style="font-weight: 700;">${formatMoney(a.amount, a.currency)}</span>`,
    requester: a.requestedByUserEmail || a.requestedByUserId,
    reason: a.reason,
    action: `
      <form action="/api/v1/finance/adjustments/${a.adjustmentId}/approve" method="POST" style="display: inline; margin-right: 4px;">
        <button type="submit" style="padding: 4px 8px; background: #16a34a; color: #ffffff; border: none; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">
          ✓ Approve
        </button>
      </form>
      <form action="/api/v1/finance/adjustments/${a.adjustmentId}/reject" method="POST" style="display: inline;">
        <button type="submit" style="padding: 4px 8px; background: #dc2626; color: #ffffff; border: none; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">
          ✕ Reject
        </button>
      </form>
    `
  }));

  const historyRows = history.map(a => ({
    reference: `<code>${a.adjustmentReference}</code>`,
    type: renderBadge({ label: a.adjustmentType, tone: 'neutral' }),
    amount: formatMoney(a.amount, a.currency),
    status: renderBadge({ label: a.status, tone: a.status === 'APPROVED' ? 'success' : 'danger' }),
    requester: a.requestedByUserEmail || a.requestedByUserId,
    approver: a.approvedByUserEmail || a.approvedByUserId || '-',
    date: new Date(a.updatedAt).toLocaleDateString(),
    ledger: (a.ledgerEntryIds || []).map(id => `<code>${id}</code>`).join(', ') || '-'
  }));

  const content = `
    <div style="max-width: 1200px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h2 style="margin: 0; font-size: 22px; font-weight: 700; color: #0f172a;">Financial Adjustments Workspace</h2>
          <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">
            Maker-Checker workflow for manual fee rebates, goodwill credits, penalty levies, and corrective ledger entries.
          </p>
        </div>
        <a href="/finance" style="padding: 8px 14px; background: #f1f5f9; color: #475569; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 500;">
          ← Finance Panel
        </a>
      </div>

      <!-- Request New Adjustment Form -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
        <h3 style="margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #0f172a;">Request Financial Adjustment (Maker)</h3>
        <form action="/api/v1/finance/adjustments" method="POST" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px;">
          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Related Entity</label>
            <select name="relatedEntityType" style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px;">
              <option value="ORDER">ORDER</option>
              <option value="SETTLEMENT">SETTLEMENT</option>
              <option value="WALLET">WALLET</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Entity ID / Reference</label>
            <input type="text" name="relatedEntityId" required placeholder="e.g. ord_baseline_02" style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; box-sizing: border-box;" />
          </div>
          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Adjustment Type</label>
            <select name="adjustmentType" style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px;">
              <option value="FEE_REBATE">FEE_REBATE</option>
              <option value="GOODWILL_CREDIT">GOODWILL_CREDIT</option>
              <option value="PENALTY_LEVY">PENALTY_LEVY</option>
              <option value="LEDGER_CORRECTION">LEDGER_CORRECTION</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Direction</label>
            <select name="direction" style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px;">
              <option value="DEBIT">DEBIT</option>
              <option value="CREDIT">CREDIT</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Target Account</label>
            <select name="targetAccount" style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px;">
              <option value="PLATFORM_FEE_REVENUE">PLATFORM_FEE_REVENUE</option>
              <option value="VENDOR_SETTLEMENT_PAYABLE">VENDOR_SETTLEMENT_PAYABLE</option>
              <option value="OPERATING_EXPENSE">OPERATING_EXPENSE</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Amount (NGN)</label>
            <input type="number" step="0.01" name="amount" required placeholder="5000.00" style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; box-sizing: border-box;" />
          </div>
          <div style="grid-column: 1 / -1;">
            <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Detailed Justification</label>
            <input type="text" name="reason" required placeholder="State business rationale and audit background..." style="width: 100%; padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 13px; box-sizing: border-box;" />
          </div>
          <div style="grid-column: 1 / -1; margin-top: 4px;">
            <button type="submit" style="padding: 10px 20px; background: #0f172a; color: #ffffff; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer;">
              Submit for Checker Approval
            </button>
          </div>
        </form>
      </div>

      <!-- Pending Approvals Queue -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px;">
        <h3 style="margin: 0 0 14px; font-size: 16px; font-weight: 600; color: #0f172a;">Pending Checker Approvals (${pending.length})</h3>
        ${renderTable({
          columns: [
            { key: 'reference', header: 'Reference' },
            { key: 'entity', header: 'Target Entity' },
            { key: 'type', header: 'Type' },
            { key: 'direction', header: 'Direction' },
            { key: 'amount', header: 'Amount' },
            { key: 'requester', header: 'Requester' },
            { key: 'reason', header: 'Justification' },
            { key: 'action', header: 'Action' }
          ],
          data: pendingRows
        })}
      </div>

      <!-- Historical Adjustments -->
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px;">
        <h3 style="margin: 0 0 14px; font-size: 16px; font-weight: 600; color: #0f172a;">Adjustment History</h3>
        ${renderTable({
          columns: [
            { key: 'reference', header: 'Reference' },
            { key: 'type', header: 'Type' },
            { key: 'amount', header: 'Amount' },
            { key: 'status', header: 'Status' },
            { key: 'requester', header: 'Requester' },
            { key: 'approver', header: 'Approver' },
            { key: 'date', header: 'Timestamp' },
            { key: 'ledger', header: 'Linked Ledger Entries' }
          ],
          data: historyRows
        })}
      </div>
    </div>
  `;

  return renderAppShell({
    title: 'Financial Adjustments Workspace',
    activeNavId: 'finance',
    user,
    content
  });
}
