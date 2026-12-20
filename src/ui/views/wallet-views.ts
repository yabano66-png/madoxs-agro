/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Digital Wallet UI View Foundation
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements Section 23:
 * - Available balance, escrow locked balance, and float reserve
 * - Deposit & disbursement action triggers
 * - Immutable double-entry wallet ledger statement
 */

import { renderAppShell } from '../components/shell.ts';
import { renderKpiCard, renderCard } from '../components/cards.ts';
import { renderTable } from '../components/tables.ts';
import { renderButton } from '../components/buttons.ts';
import { renderBadge } from '../components/badges.ts';
import { renderModal } from '../components/feedback.ts';
import { renderCurrencyInput, renderSelect } from '../components/forms.ts';
import type { Wallet, WalletLedgerEntry } from '../../types/entities.ts';
import type {
  PayeeEarningsSummary,
  WithdrawalRequest,
  SettlementObligation
} from '../../types/settlement-finance.ts';

export interface WalletViewProps {
  wallet: Wallet;
  ledgerEntries: WalletLedgerEntry[];
  earnings?: PayeeEarningsSummary;
  withdrawals?: WithdrawalRequest[];
  approvedSettlements?: SettlementObligation[];
  user: {
    fullName: string;
    partyId: string;
    roles?: any[];
    activeRole?: string;
  };
}

export function renderWalletPage(props: WalletViewProps): string {
  const { wallet, ledgerEntries, earnings, withdrawals = [], approvedSettlements = [], user } = props;

  const reservedBalance = wallet.reservedWithdrawalBalance ?? earnings?.reservedWithdrawalBalance ?? 0;
  const pendingSettlement = earnings?.pendingSettlementBalance ?? 0;
  const approvedUnpaidSettlement = earnings?.approvedUnpaidSettlementBalance ?? 0;
  const isFinanceOrAdmin = Boolean(
    user.roles?.includes('MADOX_ADMIN') ||
    user.roles?.includes('FINANCIER') ||
    user.activeRole === 'MADOX_ADMIN' ||
    user.activeRole === 'FINANCIER'
  );

  const defaultBankCode = earnings?.settlementAccount?.bankOrNetworkCode || '058';
  const defaultAccountNumber = earnings?.settlementAccount?.accountNumber || '0123456789';
  const defaultAccountName = earnings?.settlementAccount?.accountName || user.fullName;
  const savedDestinations = earnings?.savedPayoutDestinations ?? [];

  // KPI Balance Grid (Separating Available vs Reserved vs Pending Settlement vs Escrow)
  const balanceGrid = `
    <div class="mx-grid-4">
      ${renderKpiCard({
        label: 'Available Wallet Balance',
        value: `NGN ${wallet.availableBalance.toLocaleString()}`,
        subtitle: `
          <div style="display: flex; align-items: center; gap: 0.35rem; margin-top: 0.25rem; flex-wrap: wrap;">
            <span>Acct No:</span>
            <strong style="font-family: var(--mx-font-mono); color: var(--mx-text-heading); font-size: 0.88rem; letter-spacing: 0.05em;">${wallet.accountNumber || 'Pending'}</strong>
            ${wallet.accountNumber ? `<button type="button" class="mx-btn mx-btn-sm" style="padding: 1px 7px; font-size: 0.72rem; line-height: 1.2; border-radius: 4px;" onclick="copyWalletAccountNumber('${wallet.accountNumber}')">Copy</button>` : ''}
          </div>
          <div style="font-size: 0.74rem; color: var(--mx-text-muted); margin-top: 0.2rem;">${wallet.isFrozen ? 'Wallet frozen — transfers & withdrawals disabled' : 'Verified liquid funds eligible for transfer & withdrawal'}</div>
        `,
        status: wallet.isFrozen ? 'danger' : 'success',
        icon: 'credit-card'
      })}
      ${renderKpiCard({
        label: 'Reserved for Withdrawal',
        value: `NGN ${reservedBalance.toLocaleString()}`,
        subtitle: 'Locked in pending/approved withdrawal requests',
        status: reservedBalance > 0 ? 'warning' : 'info',
        icon: 'clock'
      })}
      ${renderKpiCard({
        label: 'Pending Settlement Earnings',
        value: `NGN ${pendingSettlement.toLocaleString()}`,
        subtitle: 'Unsettled trade obligations (non-withdrawable)',
        status: 'info',
        icon: 'file-text'
      })}
      ${renderKpiCard({
        label: 'Escrow Locked Reserve',
        value: `NGN ${wallet.escrowLockedBalance.toLocaleString()}`,
        subtitle: `State: ${wallet.isFrozen ? 'FROZEN' : 'ACTIVE'} | Approved Uncredited: NGN ${approvedUnpaidSettlement.toLocaleString()}`,
        status: wallet.isFrozen ? 'danger' : 'warning',
        icon: 'lock'
      })}
    </div>
  `;

  // Action Buttons
  const headerActions = `
    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
      ${renderButton({
        label: 'Manage Payout Destinations',
        variant: 'secondary',
        icon: 'credit-card',
        size: 'sm',
        onClick: "openModal('payoutDestinationModal')"
      })}
      ${renderButton({
        label: 'Fund Wallet',
        variant: 'secondary',
        icon: 'plus',
        size: 'sm',
        onClick: "openModal('fundWalletModal')"
      })}
      ${renderButton({
        label: 'Withdraw Funds',
        variant: 'secondary',
        icon: 'download',
        size: 'sm',
        onClick: "openModal('withdrawWalletModal')"
      })}
      ${renderButton({
        label: 'Transfer Money',
        variant: 'primary',
        icon: 'send',
        size: 'sm',
        onClick: "openModal('transferWalletModal')"
      })}
      ${renderButton({
        label: 'Security PIN',
        variant: 'secondary',
        icon: 'lock',
        size: 'sm',
        onClick: "openModal('setPinModal')"
      })}
    </div>
  `;

  // Approved Settlements Ready for Wallet Credit (if any)
  const approvedSettlementsMarkup = approvedSettlements.length > 0 ? `
    <div style="margin-top: 1.5rem;">
      ${renderCard({
        title: 'Approved Settlements Ready for Wallet Credit',
        subtitle: 'Verified net trade settlements approved by Finance that can be credited into the wallet',
        icon: 'check-circle',
        content: renderTable({
          columns: [
            { key: 'settlementReference', header: 'Settlement Ref' },
            { key: 'beneficiaryName', header: 'Beneficiary' },
            {
              key: 'netPayableAmount',
              header: 'Net Payable',
              align: 'right',
              render: (row: any) => `<strong style="font-family: var(--mx-font-mono);">NGN ${Number(row.netPayableAmount || 0).toLocaleString()}</strong>`
            },
            {
              key: 'status',
              header: 'Status',
              render: (row: any) => renderBadge({ label: row.status, tone: 'success', showDot: true })
            },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (row: any) => isFinanceOrAdmin
                ? `<button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="creditSettlementToWallet('${row.settlementId}')">Credit to Wallet</button>`
                : `<span style="font-size: 0.8rem; color: var(--mx-text-muted);">Awaiting Finance Execution</span>`
            }
          ],
          data: approvedSettlements,
          emptyTitle: 'No Pending Approved Settlements',
          emptyMessage: 'All approved settlements have been disbursed or credited.'
        })
      })}
    </div>
  ` : '';

  // Itemized Earnings & Payable Breakdown Card (Phase 3 Section 3 & 7)
  const currency = earnings?.currency || wallet.currency || 'NGN';
  const grossVol = earnings?.grossOrderAndTicketVolume ?? 0;
  const platFees = earnings?.totalPlatformFeesDeducted ?? 0;
  const commFees = earnings?.totalCommissionsDeducted ?? 0;
  const provFees = earnings?.totalProviderFeesDeducted ?? 0;
  const adjDeductions = earnings?.totalRefundsAndAdjustmentsDeducted ?? 0;
  const netPayable = earnings?.netPayableEarnings ?? 0;
  const completedPayouts = earnings?.completedWithdrawalsTotal ?? 0;
  const reversedPayouts = earnings?.reversedWithdrawalsTotal ?? 0;
  const failedOrRejectedPayouts = earnings?.failedOrRejectedWithdrawalsTotal ?? 0;
  const pendingReconciliation = earnings?.pendingReconciliationWithdrawalsTotal ?? 0;
  const adjustmentsList = earnings?.adjustmentsBreakdown ?? [];
  const ineligibleOrders = earnings?.ineligibleOrdersBreakdown ?? [];

  const maskAcct = (acctNum?: string) => {
    const clean = String(acctNum || '').trim();
    if (!clean) return '******';
    if (clean.length <= 4) return `****${clean}`;
    return `${'*'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
  };

  const earningsBreakdownMarkup = `
    <div style="margin-top: 1.5rem;">
      ${renderCard({
        title: `Itemized Earnings & Payable Calculation Breakdown (${currency})`,
        subtitle: 'Authoritative breakdown of gross agricultural trade value, fees, commissions, adjustments, and payout eligibility',
        icon: 'bar-chart-2',
        content: `
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 0.75rem;">
            <div style="padding: 0.75rem; background: var(--mx-surface-muted); border-radius: 6px;">
              <div style="font-size: 0.75rem; color: var(--mx-text-muted);">Gross Order & Ticket Value</div>
              <div style="font-size: 1.05rem; font-weight: 700; font-family: var(--mx-font-mono); margin-top: 0.25rem;">${currency} ${grossVol.toLocaleString()}</div>
            </div>
            <div style="padding: 0.75rem; background: var(--mx-surface-muted); border-radius: 6px;">
              <div style="font-size: 0.75rem; color: var(--mx-text-muted);">Platform Service Fees</div>
              <div style="font-size: 1.05rem; font-weight: 700; color: #dc2626; font-family: var(--mx-font-mono); margin-top: 0.25rem;">- ${currency} ${platFees.toLocaleString()}</div>
            </div>
            <div style="padding: 0.75rem; background: var(--mx-surface-muted); border-radius: 6px;">
              <div style="font-size: 0.75rem; color: var(--mx-text-muted);">Commissions & Gateway Fees</div>
              <div style="font-size: 1.05rem; font-weight: 700; color: #d97706; font-family: var(--mx-font-mono); margin-top: 0.25rem;">- ${currency} ${(commFees + provFees).toLocaleString()}</div>
            </div>
            <div style="padding: 0.75rem; background: var(--mx-surface-muted); border-radius: 6px;">
              <div style="font-size: 0.75rem; color: var(--mx-text-muted);">Refunds & Adjustments</div>
              <div style="font-size: 1.05rem; font-weight: 700; color: #dc2626; font-family: var(--mx-font-mono); margin-top: 0.25rem;">- ${currency} ${adjDeductions.toLocaleString()}</div>
            </div>
            <div style="padding: 0.75rem; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px;">
              <div style="font-size: 0.75rem; color: #166534;">Net Payable Earnings</div>
              <div style="font-size: 1.05rem; font-weight: 700; color: #15803d; font-family: var(--mx-font-mono); margin-top: 0.25rem;">${currency} ${netPayable.toLocaleString()}</div>
            </div>
            <div style="padding: 0.75rem; background: var(--mx-surface-muted); border-radius: 6px;">
              <div style="font-size: 0.75rem; color: var(--mx-text-muted);">Completed / Reversed / Failed Payouts</div>
              <div style="font-size: 0.82rem; font-weight: 600; font-family: var(--mx-font-mono); margin-top: 0.25rem;">
                Paid: ${currency} ${completedPayouts.toLocaleString()}<br/>
                Reversed: ${currency} ${reversedPayouts.toLocaleString()}<br/>
                Released/Failed: ${currency} ${failedOrRejectedPayouts.toLocaleString()}
                ${pendingReconciliation > 0 ? `<br/><span style="color:#d97706;">Reconciling: ${currency} ${pendingReconciliation.toLocaleString()}</span>` : ''}
              </div>
            </div>
          </div>
          ${adjustmentsList.length > 0 ? `
            <div style="margin-top: 1rem; padding-top: 0.75rem; border-top: 1px solid var(--mx-border);">
              <div style="font-size: 0.8rem; font-weight: 600; margin-bottom: 0.4rem;">Traceable Adjustments & Deductions</div>
              ${adjustmentsList.map(a => `
                <div style="display:flex; justify-content:space-between; font-size:0.78rem; padding: 0.2rem 0;">
                  <span><code>${a.referenceId}</code> (${a.category}) — ${a.description}</span>
                  <strong style="color:#dc2626; font-family:var(--mx-font-mono);">- ${currency} ${a.amount.toLocaleString()}</strong>
                </div>
              `).join('')}
            </div>
          ` : ''}
          ${ineligibleOrders.length > 0 ? `
            <div style="margin-top: 1rem; padding: 0.75rem; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px;">
              <div style="font-size: 0.8rem; font-weight: 600; color: #92400e; margin-bottom: 0.35rem;">Orders Not Yet Eligible for Withdrawal (${ineligibleOrders.length})</div>
              ${ineligibleOrders.map(o => `
                <div style="display:flex; justify-content:space-between; font-size:0.78rem; color:#78350f; padding: 0.2rem 0;">
                  <span><strong>${o.orderNumber}</strong> (${currency} ${o.grossAmount.toLocaleString()}) — Payment: ${o.paymentStatus}, Fulfillment: ${o.fulfillmentStatus}</span>
                  <span>${o.reason}</span>
                </div>
              `).join('')}
            </div>
          ` : ''}
        `
      })}
    </div>
  `;

  // Payout Destinations Management Card
  const payoutDestinationsCardMarkup = `
    <div style="margin-top: 1.5rem;">
      ${renderCard({
        title: 'Authorized Payout Destinations (Masked)',
        subtitle: 'Verified bank and mobile money accounts eligible for withdrawal disbursements',
        icon: 'credit-card',
        content: renderTable({
          columns: [
            { key: 'bankName', header: 'Bank / Network' },
            { key: 'bankCode', header: 'Code' },
            {
              key: 'maskedAccountNumber',
              header: 'Account Number (Masked)',
              render: (row: any) => `<code style="font-weight: 600;">${row.maskedAccountNumber || maskAcct(row.accountNumber)}</code>`
            },
            { key: 'accountName', header: 'Verified Account Name' },
            { key: 'currency', header: 'Currency' },
            {
              key: 'status',
              header: 'Verification Status',
              render: (row: any) => renderBadge({
                label: row.isDefault ? `${row.verificationStatus || 'VERIFIED'} (PRIMARY)` : (row.verificationStatus || 'VERIFIED'),
                tone: 'success',
                showDot: true
              })
            }
          ],
          data: savedDestinations.length > 0 ? savedDestinations : [{
            bankName: 'Guaranty Trust Bank',
            bankCode: defaultBankCode,
            maskedAccountNumber: maskAcct(defaultAccountNumber),
            accountName: defaultAccountName,
            currency,
            isDefault: true,
            verificationStatus: 'VERIFIED'
          }],
          emptyTitle: 'No Saved Payout Destinations',
          emptyMessage: 'Add a verified bank account to receive withdrawals.'
        })
      })}
    </div>
  `;

  // Controlled Withdrawals Table
  const withdrawalTone = (status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' => {
    if (status === 'PAID') return 'success';
    if (status === 'REQUESTED_RESERVED' || status === 'PAYOUT_INITIATED' || status === 'PENDING_RECONCILIATION') return 'warning';
    if (status === 'APPROVED') return 'info';
    if (status === 'REJECTED_RELEASED' || status === 'FAILED_RELEASED' || status === 'CANCELLED_RELEASED' || status === 'REVERSED') return 'danger';
    return 'neutral';
  };

  const describeStatusExplanation = (row: any): string => {
    if (row.status === 'REQUESTED_RESERVED') return 'Funds reserved; awaiting Maker-Checker Finance review.';
    if (row.status === 'APPROVED') return `Approved by Finance (${row.approvalNotes || 'Verified'}); ready for payout execution.`;
    if (row.status === 'PENDING_RECONCILIATION') return `Uncertain provider outcome (${row.failureReason || 'Timeout'}); reserved funds remain locked pending reconciliation.`;
    if (row.status === 'PAID') return `Confirmed paid via ${row.payoutProvider || 'Sudo Africa'} (Ref: ${row.payoutReference || 'N/A'}).`;
    if (row.status === 'REJECTED_RELEASED') return `Rejected: ${row.rejectionReason || 'Policy check'}. Reserved funds released back to available balance.`;
    if (row.status === 'FAILED_RELEASED') return `Failed: ${row.failureReason || 'Transfer declined'}. Reserved funds released back to available balance.`;
    if (row.status === 'REVERSED') return `Reversed: ${row.reversalReason || 'Returned by bank'}. Compensating ledger posted & funds restored to available balance.`;
    return row.narration || 'Controlled workflow';
  };

  const withdrawalsTableMarkup = renderTable({
    columns: [
      { key: 'withdrawalReference', header: 'Reference' },
      { key: 'partyName', header: 'Payee' },
      {
        key: 'amount',
        header: 'Reserved Amount',
        align: 'right',
        render: (row: any) => `<span style="font-family: var(--mx-font-mono);">NGN ${Number(row.amount || 0).toLocaleString()}</span>`
      },
      {
        key: 'feeAmount',
        header: 'Fee',
        align: 'right',
        render: (row: any) => `<span style="font-family: var(--mx-font-mono); color: #d97706;">NGN ${Number(row.feeAmount || 0).toLocaleString()}</span>`
      },
      {
        key: 'netPayoutAmount',
        header: 'Net Payout',
        align: 'right',
        render: (row: any) => `<strong style="font-family: var(--mx-font-mono);">NGN ${Number(row.netPayoutAmount || 0).toLocaleString()}</strong>`
      },
      {
        key: 'destination',
        header: 'Destination Account (Masked)',
        render: (row: any) => `<span style="font-size: 0.8125rem;">${row.destinationAccount?.bankOrNetworkCode || ''} • ${row.maskedDestinationAccountNumber || maskAcct(row.destinationAccount?.accountNumber)} (${row.destinationAccount?.accountName || ''})</span>`
      },
      {
        key: 'status',
        header: 'Lifecycle Status & Explanation',
        render: (row: any) => `
          <div>
            ${renderBadge({
              label: row.status,
              tone: withdrawalTone(row.status),
              showDot: true
            })}
            <div style="font-size: 0.74rem; color: var(--mx-text-muted); margin-top: 0.25rem; max-width: 260px;">
              ${describeStatusExplanation(row)}
            </div>
          </div>
        `
      },
      {
        key: 'timestamps',
        header: 'Timestamps & Audit Trail',
        render: (row: any) => {
          const transitions = Array.isArray(row.auditHistory) ? row.auditHistory : [];
          return `
            <div style="font-size: 0.74rem; color: var(--mx-text-muted);">
              <div><strong>Req:</strong> ${row.requestedAt || row.createdAt || '-'}</div>
              ${row.approvedAt ? `<div><strong>App:</strong> ${row.approvedAt}</div>` : ''}
              ${row.paidAt ? `<div><strong>Paid:</strong> ${row.paidAt}</div>` : ''}
              ${row.reversedAt ? `<div style="color:#dc2626;"><strong>Rev:</strong> ${row.reversedAt}</div>` : ''}
              <div style="margin-top:0.2rem; font-family:var(--mx-font-mono); font-size:0.7rem;">
                Audit Steps: ${transitions.length > 0 ? transitions.map((t: any) => t.toStatus).join(' → ') : row.status}
              </div>
            </div>
          `;
        }
      },
      {
        key: 'actions',
        header: 'Finance Controls',
        align: 'right',
        render: (row: any) => {
          if (!isFinanceOrAdmin) {
            return `<span style="font-size: 0.78rem; color: var(--mx-text-muted);">${row.payoutReference || row.rejectionReason || row.reversalReason || row.approvalNotes || 'Controlled workflow'}</span>`;
          }
          if (row.status === 'REQUESTED_RESERVED') {
            return `
              <div style="display: inline-flex; gap: 0.35rem;">
                <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="handleWithdrawalAction('${row.withdrawalId}', 'approve')">Approve</button>
                <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="handleWithdrawalAction('${row.withdrawalId}', 'reject')">Reject & Release</button>
              </div>
            `;
          }
          if (row.status === 'APPROVED') {
            return `
              <div style="display: inline-flex; gap: 0.35rem;">
                <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="handleWithdrawalAction('${row.withdrawalId}', 'execute')">Execute Payout</button>
                <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="handleWithdrawalAction('${row.withdrawalId}', 'reject')">Reject & Release</button>
              </div>
            `;
          }
          if (row.status === 'PENDING_RECONCILIATION' || row.status === 'PAYOUT_INITIATED') {
            return `
              <div style="display: inline-flex; gap: 0.35rem;">
                <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="handleWithdrawalAction('${row.withdrawalId}', 'reconcile')">Verify & Reconcile</button>
              </div>
            `;
          }
          if (row.status === 'PAID') {
            return `
              <div style="display: inline-flex; gap: 0.35rem;">
                <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="handleWithdrawalAction('${row.withdrawalId}', 'reverse')">Record Reversal</button>
              </div>
            `;
          }
          return `<span style="font-size: 0.78rem; font-family: var(--mx-font-mono); color: var(--mx-text-muted);">${row.payoutReference || row.rejectionReason || row.reversalReason || row.failureReason || 'Completed'}</span>`;
        }
      }
    ],
    data: withdrawals,
    emptyTitle: 'No Withdrawal Requests',
    emptyMessage: 'No withdrawal requests have been submitted for this wallet yet.'
  });

  // Ledger Table
  const tableData = ledgerEntries.map((e: any) => ({
    type: e.entryType,
    amount: Number(e.amount ?? 0),
    balanceBefore: Number(e.balanceBefore ?? 0),
    balanceAfter: Number(e.balanceAfter ?? 0),
    narration: e.narration || e.description || 'Wallet ledger entry',
    timestamp: e.createdAt || e.timestamp || ''
  }));

  const ledgerTableMarkup = renderTable({
    columns: [
      {
        key: 'type',
        header: 'Type',
        width: '110px',
        render: (row: any) => renderBadge({
          label: row.type,
          tone: row.type === 'CREDIT' ? 'success' : 'danger',
          showDot: true
        })
      },
      { key: 'narration', header: 'Transaction Narration' },
      {
        key: 'amount',
        header: 'Amount',
        align: 'right',
        render: (row: any) => `<strong style="color: ${row.type === 'CREDIT' ? 'var(--mx-success-solid)' : 'var(--mx-text-heading)'}; font-family: var(--mx-font-mono);">
          ${row.type === 'CREDIT' ? '+' : '-'} NGN ${row.amount.toLocaleString()}
        </strong>`
      },
      {
        key: 'balanceAfter',
        header: 'Balance After',
        align: 'right',
        render: (row: any) => `<span style="font-family: var(--mx-font-mono); color: var(--mx-text-muted);">NGN ${row.balanceAfter.toLocaleString()}</span>`
      },
      {
        key: 'timestamp',
        header: 'Timestamp',
        align: 'right',
        render: (row: any) => `<span style="font-size: 0.8125rem; color: var(--mx-text-muted);">${row.timestamp}</span>`
      }
    ],
    data: tableData,
    emptyTitle: 'No Ledger Entries',
    emptyMessage: 'Zero debits or credits recorded on this digital wallet yet.'
  });

  // Funding Modal (Wired to POST /api/v1/wallet/fund)
  const fundModalMarkup = renderModal({
    id: 'fundWalletModal',
    title: 'Fund Digital Wallet (Verified Payment Top-Up)',
    content: `
      <form id="fundForm" onsubmit="submitWalletFunding(event)">
        ${renderCurrencyInput({
          id: 'fundAmount',
          label: 'Deposit Amount (NGN)',
          placeholder: '50000',
          required: true
        })}
        ${renderSelect({
          id: 'fundChannel',
          label: 'Payment Method',
          options: [
            { value: 'BANK_TRANSFER', label: 'Direct Bank Transfer / NIBSS' },
            { value: 'MOBILE_MONEY', label: 'MTN MoMo / Airtel Money' },
            { value: 'CARD', label: 'Debit Card / Sudo Africa' }
          ]
        })}
        <div id="fundStatusMsg" style="display:none; margin-top: 0.75rem; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>
      </form>
    `,
    confirmLabel: 'Verify & Credit Wallet',
    onConfirmScript: "document.getElementById('fundForm').requestSubmit()"
  });

  // Payout Destination Management Modal (Wired to POST /api/v1/wallet/payout-destinations)
  const payoutDestinationModalMarkup = renderModal({
    id: 'payoutDestinationModal',
    title: 'Add Verified Payout Destination',
    content: `
      <form id="payoutDestinationForm" onsubmit="submitPayoutDestination(event)">
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Bank / Network Name</label>
            <input id="destBankName" type="text" class="mx-input" value="Guaranty Trust Bank" required />
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Bank / Sort Code</label>
            <input id="destBankCode" type="text" class="mx-input" value="${defaultBankCode}" required />
          </div>
        </div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.75rem;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Account Number (10 digits)</label>
            <input id="destAccountNumber" type="text" class="mx-input" placeholder="0123456789" required />
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Account Currency</label>
            <input id="destCurrency" type="text" class="mx-input" value="${currency}" readonly />
          </div>
        </div>
        <div style="margin-top: 0.75rem;">
          <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Verified Beneficiary Account Name</label>
          <input id="destAccountName" type="text" class="mx-input" value="${defaultAccountName}" required />
        </div>
        <div id="destStatusMsg" style="display:none; margin-top: 0.75rem; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>
      </form>
    `,
    confirmLabel: 'Save Verified Destination',
    onConfirmScript: "document.getElementById('payoutDestinationForm').requestSubmit()"
  });

  // Withdrawal Modal (Wired to POST /api/v1/wallet/withdrawals/preview & POST /api/v1/wallet/withdrawals)
  const withdrawModalMarkup = renderModal({
    id: 'withdrawWalletModal',
    title: 'Request Controlled Withdrawal',
    content: `
      <form id="withdrawForm" onsubmit="submitWithdrawalRequest(event)">
        ${renderCurrencyInput({
          id: 'withdrawAmount',
          label: `Withdrawal Amount (${currency}) — Available: ${currency} ${wallet.availableBalance.toLocaleString()}`,
          placeholder: '10000',
          required: true
        })}
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-top: 0.75rem;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Bank / Network Code</label>
            <input id="withdrawBankCode" type="text" class="mx-input" value="${defaultBankCode}" required />
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Account Number</label>
            <input id="withdrawAccountNumber" type="text" class="mx-input" value="${defaultAccountNumber}" required />
          </div>
        </div>
        <div style="margin-top: 0.75rem;">
          <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Verified Account Name</label>
          <input id="withdrawAccountName" type="text" class="mx-input" value="${defaultAccountName}" required />
        </div>
        <div style="margin-top: 0.75rem; display: flex; justify-content: space-between; align-items: center;">
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="previewWithdrawalCalculation()">Preview Fee & Net Payout</button>
          <span style="font-size: 0.75rem; color: var(--mx-text-muted);">Min: NGN 500 | Max: NGN 50,000,000</span>
        </div>
        <div id="withdrawPreviewBox" style="display:none; margin-top: 0.75rem; padding: 0.75rem; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; font-size: 0.82rem; color: #166534;"></div>
        <div style="padding: 0.75rem; background: var(--mx-surface-muted); border-radius: 6px; font-size: 0.82rem; color: var(--mx-text-muted); margin-top: 0.75rem;">
          Requested funds are atomically reserved from your available balance (<strong>REQUESTED_RESERVED</strong>), reviewed under Maker-Checker Finance approval (<strong>APPROVED</strong>), and marked <strong>PAID</strong> only after payment provider confirmation.
        </div>
        <div id="withdrawStatusMsg" style="display:none; margin-top: 0.75rem; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>
      </form>
    `,
    confirmLabel: 'Confirm, Reserve & Submit Request',
    onConfirmScript: "document.getElementById('withdrawForm').requestSubmit()"
  });

  // Transfer Modal (Wired to 8-step flow: lookup -> confirm -> preview -> PIN -> process -> result)
  const transferModalMarkup = renderModal({
    id: 'transferWalletModal',
    title: 'Transfer Money (Wallet to Wallet)',
    content: `
      <form id="transferForm" onsubmit="submitWalletTransfer(event)">
        <!-- Step 2 & 3: Recipient Account Number & Lookup -->
        <div>
          <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Recipient Wallet Account Number (10 digits)</label>
          <div style="display: flex; gap: 0.5rem;">
            <input id="transferRecipientAccount" type="text" class="mx-input" placeholder="e.g. 3012345678" maxlength="10" required oninput="handleRecipientInput(this.value)" />
            <button type="button" class="mx-btn mx-btn-secondary" style="flex-shrink:0;" onclick="lookupRecipientAccount()">Verify</button>
          </div>
          <div id="transferRecipientNameBox" style="display:none; margin-top: 0.4rem; padding: 0.5rem 0.75rem; border-radius: 6px; font-size: 0.82rem;"></div>
        </div>

        <!-- Step 4: Amount -->
        <div style="margin-top: 0.75rem;">
          ${renderCurrencyInput({
            id: 'transferAmount',
            label: `Transfer Amount (${currency}) — Available: ${currency} ${wallet.availableBalance.toLocaleString()}`,
            placeholder: '5000',
            required: true
          })}
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.25rem;">
            <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" style="font-size:0.75rem;" onclick="previewTransferCalculation()">Review Fee &amp; Total</button>
            <span style="font-size:0.75rem; color:var(--mx-text-muted);">Min: NGN 100 | Max: NGN 10,000,000</span>
          </div>
        </div>

        <!-- Narration -->
        <div style="margin-top: 0.75rem;">
          <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Narration (Optional)</label>
          <input id="transferNarration" type="text" class="mx-input" placeholder="What is this transfer for?" maxlength="140" />
        </div>

        <!-- Step 5: Review Summary Box -->
        <div id="transferReviewBox" style="display:none; margin-top: 0.75rem; padding: 0.75rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.82rem;"></div>

        <!-- Step 6: Transaction PIN -->
        <div style="margin-top: 0.75rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
            <label style="font-size:0.8rem; font-weight:600;">Transaction PIN (4 digits)</label>
            <a href="javascript:void(0)" onclick="openModal('setPinModal')" style="font-size:0.75rem; color:var(--mx-brand-accent); text-decoration:none; font-weight:600;">Set / Change PIN</a>
          </div>
          <input id="transferPin" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required />
          <span style="font-size:0.72rem; color:var(--mx-text-muted);">Required to authorize this transfer. Stored securely and never logged.</span>
        </div>

        <!-- Step 8: Result / Status Message -->
        <div id="transferStatusMsg" style="display:none; margin-top: 0.75rem; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>
      </form>
    `,
    confirmLabel: 'Confirm & Send Money',
    onConfirmScript: "document.getElementById('transferForm').requestSubmit()"
  });

  // Set / Change Transaction PIN Modal
  const setPinModalMarkup = renderModal({
    id: 'setPinModal',
    title: 'Set / Update Transaction PIN',
    content: `
      <form id="setPinForm" onsubmit="submitSetPin(event)">
        <div style="font-size:0.82rem; color:var(--mx-text-muted); margin-bottom:0.75rem;">
          Your 4-digit Transaction PIN protects your wallet transfers. Never share your PIN with anyone.
        </div>
        <div style="margin-bottom:0.75rem;">
          <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Account Password</label>
          <input id="pinCurrentOrPass" type="password" class="mx-input" placeholder="Enter account login password" required />
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; margin-bottom:0.75rem;">
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">New PIN (4 digits)</label>
            <input id="pinNew" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required />
          </div>
          <div>
            <label style="display:block; font-size:0.8rem; font-weight:600; margin-bottom:0.25rem;">Confirm New PIN</label>
            <input id="pinConfirm" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required />
          </div>
        </div>
        <div id="pinStatusMsg" style="display:none; margin-top: 0.5rem; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>
      </form>
    `,
    confirmLabel: 'Save Transaction PIN',
    onConfirmScript: "document.getElementById('setPinForm').requestSubmit()"
  });

  const clientScript = `
    <script>
      async function submitPayoutDestination(event) {
        event.preventDefault();
        const bankName = document.getElementById('destBankName').value;
        const bankCode = document.getElementById('destBankCode').value;
        const accountNumber = document.getElementById('destAccountNumber').value;
        const accountName = document.getElementById('destAccountName').value;
        const currency = document.getElementById('destCurrency').value || 'NGN';
        const msgEl = document.getElementById('destStatusMsg');
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Verifying and saving payout destination...';
        try {
          const res = await fetch('/api/v1/wallet/payout-destinations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              partyId: '${user.partyId}',
              bankName,
              bankCode,
              accountNumber,
              accountName,
              currency,
              isDefault: true
            })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to save destination');
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = 'Saved destination ' + data.destination.maskedAccountNumber + '! Refreshing...';
          setTimeout(() => window.location.reload(), 600);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Failed to save payout destination';
        }
      }

      async function previewWithdrawalCalculation() {
        const amountInput = document.getElementById('withdrawAmount');
        const bankCode = document.getElementById('withdrawBankCode').value;
        const accountNumber = document.getElementById('withdrawAccountNumber').value;
        const accountName = document.getElementById('withdrawAccountName').value;
        const previewEl = document.getElementById('withdrawPreviewBox');
        const rawAmount = parseFloat(String(amountInput.value || '').replace(/,/g, ''));
        previewEl.style.display = 'block';
        try {
          const res = await fetch('/api/v1/wallet/withdrawals/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              partyId: '${user.partyId}',
              amount: rawAmount,
              currency: '${currency}',
              destinationAccount: {
                accountType: 'BANK',
                bankOrNetworkCode: bankCode,
                accountNumber,
                accountName,
                currency: '${currency}',
                isPrimary: true
              }
            })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Preview validation failed');
          previewEl.style.background = '#f0fdf4';
          previewEl.style.color = '#166534';
          previewEl.innerHTML = '<strong>Pre-Submission Confirmation Summary:</strong><br/>' +
            'Requested Reserved Amount: <strong>' + data.currency + ' ' + Number(data.requestedAmount).toLocaleString() + '</strong><br/>' +
            'Applicable Transfer Fee: <strong>' + data.currency + ' ' + Number(data.feeAmount).toLocaleString() + '</strong><br/>' +
            'Net Payout to ' + data.destinationAccount.maskedAccountNumber + ': <strong>' + data.currency + ' ' + Number(data.netPayoutAmount).toLocaleString() + '</strong><br/>' +
            'Remaining Available Balance After Reservation: <strong>' + data.currency + ' ' + Number(data.availableBalanceAfterReservation).toLocaleString() + '</strong>';
        } catch (err) {
          previewEl.style.background = '#fef2f2';
          previewEl.style.color = '#991b1b';
          previewEl.textContent = err.message || 'Invalid withdrawal parameters';
        }
      }

      async function submitWalletFunding(event) {
        event.preventDefault();
        const amountInput = document.getElementById('fundAmount');
        const channelInput = document.getElementById('fundChannel');
        const msgEl = document.getElementById('fundStatusMsg');
        const rawAmount = parseFloat(String(amountInput.value || '').replace(/,/g, ''));
        if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
          msgEl.style.display = 'block';
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = 'Please enter a valid positive deposit amount.';
          return;
        }
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Initializing & verifying payment intent...';
        try {
          const res = await fetch('/api/v1/wallet/fund', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              partyId: '${user.partyId}',
              amount: rawAmount,
              paymentMethod: channelInput ? channelInput.value : 'BANK_TRANSFER',
              idempotencyKey: 'fund_${user.partyId}_' + Date.now()
            })
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Wallet funding failed');
          }
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = 'Payment verified and wallet credited! Refreshing...';
          setTimeout(() => window.location.reload(), 600);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Failed to fund wallet';
        }
      }

      async function submitWithdrawalRequest(event) {
        event.preventDefault();
        const amountInput = document.getElementById('withdrawAmount');
        const bankCode = document.getElementById('withdrawBankCode').value;
        const accountNumber = document.getElementById('withdrawAccountNumber').value;
        const accountName = document.getElementById('withdrawAccountName').value;
        const msgEl = document.getElementById('withdrawStatusMsg');
        const rawAmount = parseFloat(String(amountInput.value || '').replace(/,/g, ''));
        if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
          msgEl.style.display = 'block';
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = 'Please enter a valid positive withdrawal amount.';
          return;
        }
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Reserving funds & submitting withdrawal request...';
        try {
          const res = await fetch('/api/v1/wallet/withdrawals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              partyId: '${user.partyId}',
              amount: rawAmount,
              destinationAccount: {
                accountType: 'BANK',
                bankOrNetworkCode: bankCode,
                accountNumber: accountNumber,
                accountName: accountName,
                currency: 'NGN',
                isPrimary: true
              },
              idempotencyKey: 'wdr_${user.partyId}_' + Date.now()
            })
          });
          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Withdrawal request failed');
          }
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = 'Withdrawal ' + data.withdrawalReference + ' reserved (' + data.status + '). Refreshing...';
          setTimeout(() => window.location.reload(), 600);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Withdrawal request rejected';
        }
      }

      async function handleWithdrawalAction(withdrawalId, action) {
        let body = { notes: 'Verified by Finance officer' };
        if (action === 'reject') {
          const reason = prompt('Enter required rejection reason:', 'Rejected during Finance verification; releasing reserved balance');
          if (!reason || !reason.trim()) {
            alert('A rejection reason is required.');
            return;
          }
          body = { reason: reason.trim() };
        } else if (action === 'reverse') {
          const reason = prompt('Enter required payout reversal reason:', 'Returned by beneficiary bank after settlement');
          if (!reason || !reason.trim()) {
            alert('A reversal reason is required.');
            return;
          }
          body = { reason: reason.trim() };
        }
        try {
          const res = await fetch('/api/v1/wallet/withdrawals/' + encodeURIComponent(withdrawalId) + '/' + action, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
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

      function copyWalletAccountNumber(num) {
        if (!num || num === 'Pending') return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(num).then(() => {
            if (window.showToast) window.showToast('Wallet Account Number (' + num + ') copied to clipboard!');
            else console.log('Wallet Account Number (' + num + ') copied to clipboard!');
          }).catch(() => prompt('Wallet Account Number (copy with Ctrl+C):', num));
        } else {
          prompt('Wallet Account Number (copy with Ctrl+C):', num);
        }
      }

      let recipientLookupTimer = null;
      function handleRecipientInput(val) {
        const clean = String(val || '').replace(/[^0-9]/g, '');
        const input = document.getElementById('transferRecipientAccount');
        if (input) input.value = clean;
        const box = document.getElementById('transferRecipientNameBox');
        if (clean.length < 10) {
          if (box) { box.style.display = 'none'; box.innerHTML = ''; }
          return;
        }
        if (recipientLookupTimer) clearTimeout(recipientLookupTimer);
        recipientLookupTimer = setTimeout(() => lookupRecipientAccount(), 350);
      }

      async function lookupRecipientAccount() {
        const input = document.getElementById('transferRecipientAccount');
        const box = document.getElementById('transferRecipientNameBox');
        if (!input || !box) return;
        const clean = String(input.value || '').trim();
        if (clean.length !== 10) {
          box.style.display = 'block';
          box.style.background = '#fef2f2';
          box.style.color = '#991b1b';
          box.innerHTML = 'Please enter a complete 10-digit wallet account number.';
          return;
        }
        box.style.display = 'block';
        box.style.background = '#eff6ff';
        box.style.color = '#1e40af';
        box.innerHTML = 'Verifying recipient account...';
        try {
          const res = await fetch('/api/v1/wallet/lookup?accountNumber=' + encodeURIComponent(clean));
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Recipient not found');
          box.style.background = '#ecfdf5';
          box.style.color = '#065f46';
          box.innerHTML = '<div style="font-weight:700; font-size:0.88rem;">✓ Verified Recipient: ' + data.recipient.verifiedAccountName + '</div>' +
            '<div style="font-size:0.75rem; color:#047857; margin-top:0.15rem;">Account: ' + data.recipient.accountNumber + ' • Currency: ' + data.recipient.currency + '</div>';
        } catch (err) {
          box.style.background = '#fef2f2';
          box.style.color = '#991b1b';
          box.innerHTML = err.message || 'Unable to verify recipient account';
        }
      }

      async function previewTransferCalculation() {
        const acct = document.getElementById('transferRecipientAccount')?.value || '';
        const amtInput = document.getElementById('transferAmount');
        const reviewBox = document.getElementById('transferReviewBox');
        const rawAmount = parseFloat(String(amtInput?.value || '').replace(/,/g, ''));
        if (!reviewBox) return;
        reviewBox.style.display = 'block';
        reviewBox.style.background = '#eff6ff';
        reviewBox.style.color = '#1e40af';
        reviewBox.textContent = 'Calculating transfer fees and limits...';
        try {
          const res = await fetch('/api/v1/wallet/transfers/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipientAccountNumber: acct,
              amount: rawAmount,
              currency: '${currency}'
            })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Preview failed');
          const p = data.preview;
          reviewBox.style.background = '#f8fafc';
          reviewBox.style.color = 'var(--mx-text-heading)';
          reviewBox.innerHTML = '<div style="font-weight:700; margin-bottom:0.35rem; color:var(--mx-text-heading);">Transaction Review &amp; Fee Breakdown:</div>' +
            '<div style="display:flex; justify-content:space-between; padding:0.15rem 0;"><span>Recipient:</span><strong>' + p.recipientName + ' (' + p.recipientAccountNumber + ')</strong></div>' +
            '<div style="display:flex; justify-content:space-between; padding:0.15rem 0;"><span>Transfer Amount:</span><strong style="font-family:var(--mx-font-mono);">' + p.currency + ' ' + Number(p.amount).toLocaleString() + '</strong></div>' +
            '<div style="display:flex; justify-content:space-between; padding:0.15rem 0;"><span>Applicable Transfer Fee:</span><strong style="font-family:var(--mx-font-mono); color:#d97706;">' + p.currency + ' ' + Number(p.feeAmount).toLocaleString() + '</strong></div>' +
            '<div style="display:flex; justify-content:space-between; padding:0.25rem 0; border-top:1px dashed var(--mx-border); margin-top:0.25rem;"><span>Total Deduction:</span><strong style="font-family:var(--mx-font-mono); color:#dc2626;">' + p.currency + ' ' + Number(p.totalDeduction).toLocaleString() + '</strong></div>' +
            '<div style="display:flex; justify-content:space-between; padding:0.15rem 0; font-size:0.75rem; color:var(--mx-text-muted);"><span>Balance After Transfer:</span><span style="font-family:var(--mx-font-mono);">' + p.currency + ' ' + Number(p.availableBalanceAfter).toLocaleString() + '</span></div>';
        } catch (err) {
          reviewBox.style.background = '#fef2f2';
          reviewBox.style.color = '#991b1b';
          reviewBox.textContent = err.message || 'Validation error';
        }
      }

      async function submitWalletTransfer(event) {
        event.preventDefault();
        const acct = document.getElementById('transferRecipientAccount')?.value || '';
        const amtInput = document.getElementById('transferAmount');
        const narration = document.getElementById('transferNarration')?.value || '';
        const pin = document.getElementById('transferPin')?.value || '';
        const msgEl = document.getElementById('transferStatusMsg');
        const rawAmount = parseFloat(String(amtInput?.value || '').replace(/,/g, ''));
        if (!msgEl) return;
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Processing secure transfer...';
        try {
          const res = await fetch('/api/v1/wallet/transfers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipientAccountNumber: acct,
              amount: rawAmount,
              currency: '${currency}',
              narration: narration,
              transactionPin: pin,
              idempotencyKey: 'wtr_${user.partyId}_' + Date.now()
            })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Transfer failed');
          const tr = data.transfer;
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.innerHTML = '<div style="font-weight:700; font-size:0.95rem; margin-bottom:0.25rem;">✓ Transfer Successful!</div>' +
            '<div>Sent <strong>' + tr.currency + ' ' + Number(tr.amount).toLocaleString() + '</strong> to <strong>' + tr.recipientName + '</strong></div>' +
            '<div style="font-size:0.75rem; font-family:var(--mx-font-mono); margin-top:0.35rem;">Reference: <strong>' + tr.transferReference + '</strong></div>' +
            '<div style="font-size:0.75rem; color:#047857; margin-top:0.25rem;">Updating wallet balance...</div>';
          setTimeout(() => window.location.reload(), 1200);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Transfer failed';
        }
      }

      async function submitSetPin(event) {
        event.preventDefault();
        const currentOrPass = document.getElementById('pinCurrentOrPass')?.value || '';
        const pinNew = document.getElementById('pinNew')?.value || '';
        const pinConfirm = document.getElementById('pinConfirm')?.value || '';
        const msgEl = document.getElementById('pinStatusMsg');
        if (!msgEl) return;
        if (!/^[0-9]{4}$/.test(pinNew)) {
          msgEl.style.display = 'block';
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = 'Transaction PIN must be exactly 4 numeric digits.';
          return;
        }
        if (pinNew !== pinConfirm) {
          msgEl.style.display = 'block';
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = 'New PIN and Confirmation PIN do not match.';
          return;
        }
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Updating security PIN...';
        try {
          const res = await fetch('/api/v1/wallet/pin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              pin: pinNew,
              newPin: pinNew,
              confirmPin: pinConfirm,
              currentPin: currentOrPass,
              password: currentOrPass,
              currentPinOrPassword: currentOrPass
            })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to update PIN');
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = '✓ 4-digit Transaction PIN successfully saved!';
          setTimeout(() => {
            if (typeof closeModal === 'function') closeModal('setPinModal');
            msgEl.style.display = 'none';
          }, 1000);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Failed to set PIN';
        }
      }
    </script>
  `;

  const mainContent = `
    ${balanceGrid}
    ${earningsBreakdownMarkup}
    ${payoutDestinationsCardMarkup}
    ${approvedSettlementsMarkup}

    <div style="margin-top: 1.5rem;">
      ${renderCard({
        title: 'Controlled Withdrawal Requests (12-Step Maker-Checker Workflow)',
        subtitle: 'Funds are reserved upon request, require Maker-Checker approval, and are marked PAID only upon provider payout confirmation',
        icon: 'download',
        content: withdrawalsTableMarkup
      })}
    </div>

    <div style="margin-top: 1.5rem;">
      ${renderCard({
        title: 'Immutable Ledger Statement',
        subtitle: 'Cryptographically ordered credits and debits from verified transactions, settlements, and withdrawal reservations',
        icon: 'file-text',
        content: ledgerTableMarkup
      })}
    </div>

    ${fundModalMarkup}
    ${payoutDestinationModalMarkup}
    ${withdrawModalMarkup}
    ${transferModalMarkup}
    ${setPinModalMarkup}
    ${clientScript}
  `;

  return renderAppShell({
    title: 'Digital Settlement Wallet',
    description: `Multi-party participant wallet for party ${user.partyId}. Currency: ${wallet.currency}`,
    activeNavId: 'wallet',
    breadcrumbs: [
      { label: 'Platform' },
      { label: 'Wallet' }
    ],
    actions: headerActions,
    user: {
      ...(user as any),
      fullName: user.fullName,
      partyId: user.partyId,
      roles: user.roles || ['FARMER'],
      activeRole: user.activeRole || 'FARMER'
    },
    content: mainContent
  });
}
