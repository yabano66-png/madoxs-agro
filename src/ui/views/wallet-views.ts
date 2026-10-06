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

export interface WalletViewProps {
  wallet: Wallet;
  ledgerEntries: WalletLedgerEntry[];
  user: {
    fullName: string;
    partyId: string;
    roles?: any[];
    activeRole?: string;
  };
}

export function renderWalletPage(props: WalletViewProps): string {
  const { wallet, ledgerEntries, user } = props;

  const totalBalance = wallet.availableBalance + wallet.escrowLockedBalance;

  // KPI Balance Grid
  const balanceGrid = `
    <div class="mx-grid-4">
      ${renderKpiCard({
        label: 'Available Balance',
        value: `NGN ${wallet.availableBalance.toLocaleString()}`,
        subtitle: 'Liquid funds ready for instant payout',
        status: 'success',
        icon: 'credit-card'
      })}
      ${renderKpiCard({
        label: 'Escrow Locked Reserve',
        value: `NGN ${wallet.escrowLockedBalance.toLocaleString()}`,
        subtitle: 'Committed to active orders & tickets',
        status: 'warning',
        icon: 'lock'
      })}
      ${renderKpiCard({
        label: 'Total Platform Value',
        value: `NGN ${totalBalance.toLocaleString()}`,
        subtitle: 'Consolidated wallet balance',
        status: 'info',
        icon: 'dollar-sign'
      })}
      ${renderKpiCard({
        label: 'Wallet State',
        value: wallet.isFrozen ? 'FROZEN' : 'ACTIVE',
        subtitle: 'Direct settlement clearing enabled',
        status: wallet.isFrozen ? 'danger' : 'success',
        icon: 'shield-check'
      })}
    </div>
  `;

  // Action Buttons
  const headerActions = `
    <div style="display: flex; gap: 0.5rem;">
      ${renderButton({
        label: 'Fund Wallet',
        variant: 'primary',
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
    </div>
  `;

  // Ledger Table
  const tableData = ledgerEntries.map(e => ({
    type: e.entryType,
    amount: e.amount,
    balanceBefore: e.balanceBefore,
    balanceAfter: e.balanceAfter,
    narration: e.narration,
    timestamp: e.createdAt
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

  // Funding Modal
  const fundModalMarkup = renderModal({
    id: 'fundWalletModal',
    title: 'Fund Digital Wallet',
    content: `
      <form id="fundForm" onsubmit="event.preventDefault(); alert('Funding intent submitted.'); closeModal('fundWalletModal');">
        ${renderCurrencyInput({
          id: 'fundAmount',
          label: 'Deposit Amount (NGN)',
          placeholder: '50,000.00',
          required: true
        })}
        ${renderSelect({
          id: 'fundChannel',
          label: 'Payment Method',
          options: [
            { value: 'BANK_TRANSFER', label: 'Direct Bank Transfer / NIBSS' },
            { value: 'MOBILE_MONEY', label: 'MTN MoMo / Airtel Money' },
            { value: 'SUDO_CARD', label: 'Debit Card / Sudo Africa' }
          ]
        })}
      </form>
    `,
    confirmLabel: 'Proceed to Payment',
    onConfirmScript: "document.getElementById('fundForm').dispatchEvent(new Event('submit'))"
  });

  // Withdrawal Modal
  const withdrawModalMarkup = renderModal({
    id: 'withdrawWalletModal',
    title: 'Withdraw Funds',
    content: `
      <form id="withdrawForm" onsubmit="event.preventDefault(); alert('Withdrawal request submitted.'); closeModal('withdrawWalletModal');">
        ${renderCurrencyInput({
          id: 'withdrawAmount',
          label: 'Withdrawal Amount (NGN)',
          placeholder: '10,000.00',
          required: true
        })}
        <div style="padding: 0.75rem; background: var(--mx-surface-muted); border-radius: 6px; font-size: 0.85rem; color: var(--mx-text-muted); margin-top: 0.5rem;">
          Funds will be disbursed instantly to your verified default settlement account.
        </div>
      </form>
    `,
    confirmLabel: 'Confirm Payout',
    onConfirmScript: "document.getElementById('withdrawForm').dispatchEvent(new Event('submit'))"
  });

  const mainContent = `
    ${balanceGrid}

    <div style="margin-top: 1.5rem;">
      ${renderCard({
        title: 'Immutable Ledger Statement',
        subtitle: 'Cryptographically ordered credits and debits from transactions and settlements',
        icon: 'file-text',
        content: ledgerTableMarkup
      })}
    </div>

    ${fundModalMarkup}
    ${withdrawModalMarkup}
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
      fullName: user.fullName,
      partyId: user.partyId,
      roles: user.roles || ['FARMER'],
      activeRole: user.activeRole || 'FARMER'
    },
    content: mainContent
  });
}
