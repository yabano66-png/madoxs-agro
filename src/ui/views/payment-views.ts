/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 27 — Payment Architecture UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Provides responsive, accessible interfaces for:
 * 1. Admin Payment Operations Dashboard (KPI metrics, ledger transactions, provider health, reconciliations)
 * 2. Payment Transaction Detail View (channel breakdown, audit timeline, refund actions)
 * 3. Customer Checkout Experience (multi-rail payment selection: Card, Bank Transfer, Virtual Account, USSD)
 */

import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import type {
  PaymentTransaction,
  PaymentIntent,
  PaymentRefund,
  PaymentReconciliationRecord,
  PaymentDashboardData,
  PaymentStatus,
  PaymentMethodType
} from '../../types/payment.ts';
import type { Order } from '../../types/entities.ts';

function getPaymentStatusTone(status: PaymentStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'SUCCESSFUL':
      return 'success';
    case 'PROCESSING':
    case 'INITIATED':
      return 'info';
    case 'PENDING':
      return 'warning';
    case 'PARTIALLY_REFUNDED':
      return 'warning';
    case 'FAILED':
    case 'REFUNDED':
    case 'CANCELLED':
    case 'DISPUTED':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function renderAdminPaymentDashboard(
  data: PaymentDashboardData,
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const m = data.metrics;

  // 1. KPI Metric Cards
  const kpiSection = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; margin-bottom: 24px;">
      ${renderCard({
        title: 'Total Processed Volume',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #0f172a; margin-top: 4px;">
            ${m.currency} ${m.totalSuccessfulVolume.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Across ${m.successfulTransactions} settled transactions
          </div>
        `
      })}
      ${renderCard({
        title: 'Success Rate',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #16a34a; margin-top: 4px;">
            ${m.successRatePercentage.toFixed(1)}%
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            ${m.failedTransactions} failed / ${m.totalTransactions} attempts
          </div>
        `
      })}
      ${renderCard({
        title: 'Gateway Fees Collected',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #0284c7; margin-top: 4px;">
            ${m.currency} ${m.totalFeesCollected.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Net Payout: ${m.currency} ${m.netSettlementVolume.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        `
      })}
      ${renderCard({
        title: 'Refund Rate',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: ${m.refundRatePercentage > 2 ? '#dc2626' : '#64748b'}; margin-top: 4px;">
            ${m.refundRatePercentage.toFixed(2)}%
          </div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            ${m.refundedTransactions} refunds (${m.currency} ${m.totalRefundedVolume.toLocaleString()})
          </div>
        `
      })}
    </div>
  `;

  // 2. Provider Health & Connectivity Grid
  const providerCards = data.providerHealth.map(ph => `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; display: flex; justify-content: space-between; align-items: center;">
      <div>
        <div style="font-weight: 600; font-size: 14px; color: #0f172a;">${ph.providerName}</div>
        <div style="font-size: 12px; color: #64748b;">Latency: ${ph.latencyMs}ms &bull; Checked: ${new Date(ph.lastChecked).toLocaleTimeString()}</div>
      </div>
      <div>
        ${renderBadge({
          label: ph.status,
          tone: ph.status === 'OPERATIONAL' ? 'success' : ph.status === 'DEGRADED' ? 'warning' : 'danger'
        })}
      </div>
    </div>
  `).join('');

  const providersSection = `
    <div style="margin-bottom: 24px;">
      <h3 style="font-size: 16px; font-weight: 600; color: #1e293b; margin-bottom: 12px;">Active Payment Providers & Adapters</h3>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px;">
        ${providerCards}
      </div>
    </div>
  `;

  // 3. Reconciliations Alert Banner (if any)
  let reconSection = '';
  if (data.unresolvedReconciliations && data.unresolvedReconciliations.length > 0) {
    const reconRows = data.unresolvedReconciliations.map(r => `
      <tr style="border-bottom: 1px solid #fee2e2;">
        <td style="padding: 10px; font-family: monospace; font-size: 12px;">${r.reconciliationId}</td>
        <td style="padding: 10px; font-family: monospace; font-size: 12px;">${r.paymentReference}</td>
        <td style="padding: 10px;"><span style="background: #fee2e2; color: #991b1b; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;">${r.discrepancyType}</span></td>
        <td style="padding: 10px; font-size: 13px;">${r.currency} ${r.expectedAmount.toLocaleString()}</td>
        <td style="padding: 10px; font-size: 13px; font-weight: 600; color: #dc2626;">${r.currency} ${r.actualAmount.toLocaleString()}</td>
        <td style="padding: 10px; font-size: 12px; color: #64748b;">${r.notes}</td>
      </tr>
    `).join('');

    reconSection = `
      <div style="background: #fff5f5; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin-bottom: 24px;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="color: #dc2626; font-size: 20px;">&#9888;</span>
            <strong style="color: #991b1b; font-size: 15px;">Automated Reconciliation Discrepancies Requiring Review (${data.unresolvedReconciliations.length})</strong>
          </div>
        </div>
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">
            <thead>
              <tr style="border-bottom: 1px solid #fca5a5; color: #7f1d1d; font-size: 12px;">
                <th style="padding: 8px;">Audit ID</th>
                <th style="padding: 8px;">Payment Ref</th>
                <th style="padding: 8px;">Issue Type</th>
                <th style="padding: 8px;">Expected</th>
                <th style="padding: 8px;">Received</th>
                <th style="padding: 8px;">Discrepancy Notes</th>
              </tr>
            </thead>
            <tbody>
              ${reconRows}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // 4. Recent Transactions Table
  const txColumns = [
    {
      header: 'Reference',
      accessor: (tx: PaymentTransaction) => `
        <a href="/payments/${tx.transactionId}" style="font-family: monospace; font-weight: 600; color: #0284c7; text-decoration: none;">
          ${tx.paymentReference}
        </a>
      `
    },
    {
      header: 'Order / Purpose',
      accessor: (tx: PaymentTransaction) => `
        <div>
          <span style="font-size: 12px; font-weight: 600; color: #334155;">${tx.paymentPurpose.replace('_', ' ')}</span>
          ${tx.orderId ? `<div style="font-size: 11px;"><a href="/orders/${tx.orderId}" style="color: #64748b; text-decoration: none;">Order #${tx.orderId}</a></div>` : ''}
        </div>
      `
    },
    {
      header: 'Buyer Party',
      accessor: (tx: PaymentTransaction) => `<span style="font-family: monospace; font-size: 12px;">${tx.buyerPartyId}</span>`
    },
    {
      header: 'Method & Provider',
      accessor: (tx: PaymentTransaction) => `
        <div style="font-size: 12px;">
          <strong>${tx.paymentMethodType}</strong>
          <div style="font-size: 11px; color: #64748b;">${tx.provider}</div>
        </div>
      `
    },
    {
      header: 'Gross Amount',
      accessor: (tx: PaymentTransaction) => `
        <div style="font-weight: 600; font-size: 13px;">
          ${tx.currency} ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      `
    },
    {
      header: 'Gateway Fee',
      accessor: (tx: PaymentTransaction) => `
        <div style="font-size: 12px; color: #64748b;">
          ${tx.currency} ${tx.feeAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
      `
    },
    {
      header: 'Status',
      accessor: (tx: PaymentTransaction) => renderBadge({
        label: tx.status,
        tone: getPaymentStatusTone(tx.status)
      })
    },
    {
      header: 'Date & Time',
      accessor: (tx: PaymentTransaction) => `
        <span style="font-size: 12px; color: #64748b;">
          ${new Date(tx.createdAt).toLocaleDateString()} ${new Date(tx.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      `
    },
    {
      header: 'Actions',
      accessor: (tx: PaymentTransaction) => `
        <a href="/payments/${tx.transactionId}" style="display: inline-block; padding: 4px 10px; background: #f1f5f9; border-radius: 4px; font-size: 12px; color: #0f172a; text-decoration: none; font-weight: 500;">
          View
        </a>
      `
    }
  ];

  const recentTransactionsCard = renderCard({
    title: 'Payment Transactions & Settlement Journal',
    content: renderTable({
      columns: txColumns,
      data: data.recentTransactions,
      emptyMessage: 'No payment transactions recorded yet.'
    })
  });

  const body = `
    <div style="padding: 24px; max-width: 1400px; margin: 0 auto;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <h1 style="font-size: 24px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0;">Authoritative Payment Gateway & Escrow</h1>
          <p style="font-size: 14px; color: #64748b; margin: 0;">Multi-rail digital collections, instant verification, automated reconciliations, and escrow protection.</p>
        </div>
      </div>
      ${reconSection}
      ${kpiSection}
      ${providersSection}
      ${recentTransactionsCard}
    </div>
  `;

  return renderAppShell({
    pageTitle: 'Payment Architecture & Escrow',
    activeNavId: 'payments',
    user,
    content: body
  });
}

export function renderPaymentDetailView(
  tx: PaymentTransaction,
  intent?: PaymentIntent,
  refunds: PaymentRefund[] = [],
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const totalRefunded = refunds.reduce((acc, r) => acc + r.amount, 0);
  const remainingRefundable = Math.max(0, tx.amount - totalRefunded);

  const channelDetailsHtml = tx.channelDetails ? `
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px; font-size: 13px; margin-top: 8px;">
      ${tx.channelDetails.bankName ? `<div><strong>Bank:</strong> ${tx.channelDetails.bankName}</div>` : ''}
      ${tx.channelDetails.accountNumberEnding ? `<div><strong>Account Ending:</strong> ****${tx.channelDetails.accountNumberEnding}</div>` : ''}
      ${tx.channelDetails.cardLast4 ? `<div><strong>Card Last 4:</strong> ****${tx.channelDetails.cardLast4} (${tx.channelDetails.cardBrand || 'Card'})</div>` : ''}
      ${tx.channelDetails.virtualAccountName ? `<div><strong>Account Name:</strong> ${tx.channelDetails.virtualAccountName}</div>` : ''}
      ${tx.channelDetails.transferReference ? `<div><strong>Transfer Ref:</strong> ${tx.channelDetails.transferReference}</div>` : ''}
    </div>
  ` : '<div style="font-size: 13px; color: #94a3b8;">No extra channel details recorded</div>';

  const refundListHtml = refunds.length > 0 ? refunds.map(r => `
    <div style="border-left: 3px solid #0284c7; padding-left: 12px; margin-bottom: 12px;">
      <div style="display: flex; justify-content: space-between;">
        <strong style="font-size: 13px;">${r.currency} ${r.amount.toLocaleString()}</strong>
        ${renderBadge({ label: r.status, tone: r.status === 'COMPLETED' ? 'success' : 'warning' })}
      </div>
      <div style="font-size: 12px; color: #64748b;">Ref: ${r.refundReference} &bull; Date: ${new Date(r.createdAt).toLocaleString()}</div>
      <div style="font-size: 12px; color: #334155; margin-top: 2px;">Reason: ${r.reason || 'None specified'}</div>
    </div>
  `).join('') : '<div style="font-size: 13px; color: #94a3b8;">No refunds processed for this transaction.</div>';

  const body = `
    <div style="padding: 24px; max-width: 1000px; margin: 0 auto;">
      <div style="margin-bottom: 16px;">
        <a href="/payments" style="font-size: 13px; color: #0284c7; text-decoration: none; font-weight: 500;">&larr; Back to Payments Overview</a>
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px;">
        <div>
          <div style="display: flex; align-items: center; gap: 12px;">
            <h1 style="font-size: 22px; font-weight: 700; color: #0f172a; margin: 0;">Payment ${tx.paymentReference}</h1>
            ${renderBadge({ label: tx.status, tone: getPaymentStatusTone(tx.status) })}
          </div>
          <div style="font-size: 13px; color: #64748b; margin-top: 4px;">Transaction ID: ${tx.transactionId} &bull; Provider: ${tx.provider}</div>
        </div>
      </div>

      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 20px;">
        <!-- Left Column: Details & Audit -->
        <div style="display: flex; flex-direction: column; gap: 20px;">
          ${renderCard({
            title: 'Transaction Breakdown',
            content: `
              <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; font-size: 13px;">
                <div>
                  <div style="color: #64748b; font-size: 12px;">Gross Payment Amount</div>
                  <div style="font-size: 18px; font-weight: 700; color: #0f172a;">${tx.currency} ${tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                </div>
                <div>
                  <div style="color: #64748b; font-size: 12px;">Gateway Processing Fee</div>
                  <div style="font-size: 18px; font-weight: 700; color: #475569;">${tx.currency} ${tx.feeAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                </div>
                <div>
                  <div style="color: #64748b; font-size: 12px;">Net Escrow Balance</div>
                  <div style="font-size: 18px; font-weight: 700; color: #16a34a;">${tx.currency} ${tx.netAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
                </div>
                <div>
                  <div style="color: #64748b; font-size: 12px;">Payment Purpose</div>
                  <div style="font-weight: 600; color: #0f172a; margin-top: 2px;">${tx.paymentPurpose.replace('_', ' ')}</div>
                </div>
              </div>
              <hr style="margin: 16px 0; border: 0; border-top: 1px solid #f1f5f9;" />
              <div style="font-size: 13px;">
                <div style="margin-bottom: 8px;"><strong>Channel Method:</strong> ${tx.paymentMethodType}</div>
                <div><strong>Channel Details:</strong></div>
                ${channelDetailsHtml}
              </div>
            `
          })}

          ${renderCard({
            title: 'Associated Commercial Context',
            content: `
              <div style="font-size: 13px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
                <div>
                  <div style="color: #64748b; font-size: 12px;">Order Link</div>
                  <div>${tx.orderId ? `<a href="/orders/${tx.orderId}" style="color: #0284c7; font-weight: 600; text-decoration: none;">Order #${tx.orderId}</a>` : 'Not linked to an order'}</div>
                </div>
                <div>
                  <div style="color: #64748b; font-size: 12px;">Buyer Party</div>
                  <div style="font-family: monospace;">${tx.buyerPartyId}</div>
                </div>
                <div>
                  <div style="color: #64748b; font-size: 12px;">Provider Reference</div>
                  <div style="font-family: monospace;">${tx.providerReference || 'N/A'}</div>
                </div>
                <div>
                  <div style="color: #64748b; font-size: 12px;">Verified Timestamp</div>
                  <div>${tx.verifiedAt ? new Date(tx.verifiedAt).toLocaleString() : 'Unverified'}</div>
                </div>
              </div>
            `
          })}
        </div>

        <!-- Right Column: Refunds & Controls -->
        <div style="display: flex; flex-direction: column; gap: 20px;">
          ${renderCard({
            title: 'Refund Management',
            content: `
              <div style="margin-bottom: 16px;">
                <div style="font-size: 12px; color: #64748b;">Remaining Refundable Amount</div>
                <div style="font-size: 20px; font-weight: 700; color: #0f172a;">${tx.currency} ${remainingRefundable.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
              </div>
              ${tx.status === 'SUCCESSFUL' || tx.status === 'PARTIALLY_REFUNDED' ? `
                <form id="refundForm" onsubmit="event.preventDefault(); submitRefund();" style="display: flex; flex-direction: column; gap: 10px;">
                  <div>
                    <label style="font-size: 12px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Refund Amount (${tx.currency})</label>
                    <input type="number" id="refundAmount" max="${remainingRefundable}" step="0.01" value="${remainingRefundable}" required style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; font-size: 13px;" />
                  </div>
                  <div>
                    <label style="font-size: 12px; font-weight: 600; color: #334155; display: block; margin-bottom: 4px;">Reason for Refund</label>
                    <input type="text" id="refundReason" placeholder="e.g. Quality grade rejection" required style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; box-sizing: border-box; font-size: 13px;" />
                  </div>
                  <button type="submit" style="padding: 10px; background: #dc2626; color: white; border: none; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer;">
                    Process Authoritative Refund
                  </button>
                </form>
                <script>
                  async function submitRefund() {
                    const amount = parseFloat(document.getElementById('refundAmount').value);
                    const reason = document.getElementById('refundReason').value;
                    if (!confirm('Are you sure you want to process a refund of ' + amount + ' ${tx.currency}?')) return;
                    try {
                      const res = await fetch('/api/v1/payments/refund', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ transactionId: '${tx.transactionId}', amount, reason })
                      });
                      if (res.ok) {
                        alert('Refund processed successfully!');
                        location.reload();
                      } else {
                        const err = await res.json();
                        alert('Refund failed: ' + (err.error || 'Server error'));
                      }
                    } catch (e) {
                      alert('Network error: ' + e.message);
                    }
                  }
                </script>
              ` : `
                <div style="font-size: 12px; color: #94a3b8; background: #f8fafc; padding: 8px; border-radius: 4px;">
                  Refunds cannot be processed for transactions with status '${tx.status}'.
                </div>
              `}
              <hr style="margin: 16px 0; border: 0; border-top: 1px solid #f1f5f9;" />
              <h4 style="font-size: 13px; font-weight: 600; color: #1e293b; margin: 0 0 12px 0;">Refund History</h4>
              ${refundListHtml}
            `
          })}
        </div>
      </div>
    </div>
  `;

  return renderAppShell({
    pageTitle: `Payment ${tx.paymentReference}`,
    activeNavId: 'payments',
    user,
    content: body
  });
}

export function renderCustomerCheckoutView(
  order: Order,
  intent?: PaymentIntent,
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const currency = order.currency || 'NGN';
  const subtotal = Number(order.subtotal ?? order.totalOrderValue ?? 0);
  const deliveryFee = Number(order.deliveryFee ?? 0);
  const platformFee = Number(order.platformFee ?? 0);
  const totalOrderValue = Number(order.totalOrderValue ?? subtotal + deliveryFee + platformFee);

  const body = `
    <div style="padding: 32px 16px; max-width: 800px; margin: 0 auto;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="font-size: 12px; font-weight: 700; color: #16a34a; letter-spacing: 0.05em; text-transform: uppercase;">Secure Escrow Checkout</span>
        <h1 style="font-size: 26px; font-weight: 700; color: #0f172a; margin: 4px 0;">Complete Your Order Payment</h1>
        <p style="font-size: 14px; color: #64748b; margin: 0;">Madox Authoritative Escrow guarantees funds release only after verified proof of delivery.</p>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
        <!-- Order Summary Card -->
        ${renderCard({
          title: 'Order Summary',
          content: `
            <div style="font-size: 14px; display: flex; flex-direction: column; gap: 12px;">
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">Order Number:</span>
                <strong style="color: #0f172a;">${order.orderNumber}</strong>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">Subtotal:</span>
                <span>${currency} ${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">Logistics & Delivery:</span>
                <span>${currency} ${deliveryFee.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">Madox Platform Fee:</span>
                <span>${currency} ${platformFee.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
              <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 4px 0;" />
              <div style="display: flex; justify-content: space-between; font-size: 18px; font-weight: 700;">
                <span style="color: #0f172a;">Total Due:</span>
                <span style="color: #16a34a;">${currency} ${totalOrderValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
            <div style="margin-top: 16px; padding: 12px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 6px; font-size: 12px; color: #166534;">
              <strong>Escrow Protection Active:</strong> Your funds are held securely until delivery is inspected and verified via weighbridge POD.
            </div>
          `
        })}

        <!-- Payment Method Selection Card -->
        ${renderCard({
          title: 'Select Payment Method',
          content: `
            <form id="checkoutForm" onsubmit="event.preventDefault(); initiateCheckout();" style="display: flex; flex-direction: column; gap: 14px;">
              <div style="display: flex; flex-direction: column; gap: 10px;">
                <label style="border: 1.5px solid #16a34a; border-radius: 8px; padding: 12px; display: flex; align-items: center; gap: 12px; cursor: pointer; background: #f0fdf4;">
                  <input type="radio" name="paymentMethod" value="WALLET_BALANCE" checked style="accent-color: #16a34a;" />
                  <div>
                    <div style="font-weight: 700; font-size: 14px; color: #166534;">Madox Digital Wallet Balance (Instant)</div>
                    <div style="font-size: 12px; color: #15803d;">Instant debit from your available wallet balance without external gateway redirection</div>
                  </div>
                </label>

                <label style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; display: flex; align-items: center; gap: 12px; cursor: pointer;">
                  <input type="radio" name="paymentMethod" value="BANK_TRANSFER" style="accent-color: #0284c7;" />
                  <div>
                    <div style="font-weight: 600; font-size: 14px; color: #0f172a;">Direct Bank Transfer (Instant)</div>
                    <div style="font-size: 12px; color: #64748b;">Transfer to Madox Escrow Dedicated Account</div>
                  </div>
                </label>

                <label style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; display: flex; align-items: center; gap: 12px; cursor: pointer;">
                  <input type="radio" name="paymentMethod" value="VIRTUAL_ACCOUNT" style="accent-color: #0284c7;" />
                  <div>
                    <div style="font-weight: 600; font-size: 14px; color: #0f172a;">Dynamic Virtual Account (Sudo Africa)</div>
                    <div style="font-size: 12px; color: #64748b;">Instant automated matching for this specific order</div>
                  </div>
                </label>

                <label style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; display: flex; align-items: center; gap: 12px; cursor: pointer;">
                  <input type="radio" name="paymentMethod" value="CARD" style="accent-color: #0284c7;" />
                  <div>
                    <div style="font-weight: 600; font-size: 14px; color: #0f172a;">Debit / Credit Card (Sudo Africa Gateway)</div>
                    <div style="font-size: 12px; color: #64748b;">Mastercard, Visa, Verve</div>
                  </div>
                </label>

                <label style="border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px; display: flex; align-items: center; gap: 12px; cursor: pointer;">
                  <input type="radio" name="paymentMethod" value="USSD" style="accent-color: #0284c7;" />
                  <div>
                    <div style="font-weight: 600; font-size: 14px; color: #0f172a;">USSD Mobile Banking</div>
                    <div style="font-size: 12px; color: #64748b;">Dial bank shortcode from your registered phone</div>
                  </div>
                </label>
              </div>

              <button type="submit" id="payButton" style="width: 100%; padding: 14px; background: #16a34a; color: white; border: none; border-radius: 8px; font-weight: 700; font-size: 15px; cursor: pointer; margin-top: 8px;">
                Pay ${currency} ${totalOrderValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </button>
            </form>

            <div id="paymentResult" style="display: none; margin-top: 16px; padding: 14px; border-radius: 8px; font-size: 13px;"></div>

            <script>
              async function initiateCheckout() {
                const btn = document.getElementById('payButton');
                const resultDiv = document.getElementById('paymentResult');
                btn.disabled = true;
                btn.innerText = 'Initializing Secure Gateway...';

                const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

                try {
                  if (selectedMethod === 'WALLET_BALANCE') {
                    btn.innerText = 'Processing Digital Wallet Payment...';
                    const res = await fetch('/api/v1/payments/wallet-pay', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        orderId: '${order.orderId}',
                        amount: ${totalOrderValue}
                      })
                    });
                    const data = await res.json();
                    if (!res.ok) throw new Error(data.error || 'Wallet payment failed');
                    resultDiv.style.display = 'block';
                    resultDiv.style.background = '#f0fdf4';
                    resultDiv.style.border = '1px solid #bbf7d0';
                    resultDiv.style.color = '#14532d';
                    resultDiv.innerHTML = '<strong style="color: #15803d;">✓ Order Paid Successfully via Madox Digital Wallet!</strong> Redirecting to your order...';
                    setTimeout(() => { window.location.href = '/orders/${order.orderId}'; }, 1000);
                    return;
                  }

                  // 1. Create or ensure Intent
                  const intentRes = await fetch('/api/v1/payments/intents', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      orderId: '${order.orderId}',
                      buyerPartyId: '${order.buyerPartyId}',
                      amount: ${totalOrderValue},
                      currency: '${currency}',
                      paymentMethodType: selectedMethod,
                      paymentPurpose: 'ORDER_PAYMENT'
                    })
                  });

                  if (!intentRes.ok) {
                    const err = await intentRes.json();
                    throw new Error(err.error || 'Failed to create payment intent');
                  }
                  const intentData = await intentRes.json();

                  // 2. Initialize checkout
                  const initRes = await fetch('/api/v1/payments/initialize', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      intentId: intentData.intent.intentId,
                      paymentMethodType: selectedMethod
                    })
                  });

                  if (!initRes.ok) {
                    const err = await initRes.json();
                    throw new Error(err.error || 'Failed to initialize payment');
                  }
                  const initData = await initRes.json();

                  // 3. Render instructions or redirect
                  resultDiv.style.display = 'block';
                  resultDiv.style.background = '#f0fdf4';
                  resultDiv.style.border = '1px solid #bbf7d0';
                  resultDiv.style.color = '#14532d';

                  if (initData.transferInstructions) {
                    resultDiv.innerHTML = '<strong>Transfer Instructions:</strong><br>' +
                      'Bank: ' + initData.transferInstructions.bankName + '<br>' +
                      'Account: <strong>' + initData.transferInstructions.accountNumber + '</strong><br>' +
                      'Narration: ' + initData.transferInstructions.narration + '<br><br>' +
                      '<button onclick="verifyTransaction(\\'' + intentData.intent.paymentReference + '\\')" style="padding: 8px 16px; background: #0284c7; color: white; border: none; border-radius: 4px; cursor: pointer;">I Have Transferred</button>';
                  } else if (initData.virtualAccountDetails) {
                    resultDiv.innerHTML = '<strong>Dedicated Virtual Account Generated:</strong><br>' +
                      'Bank: ' + initData.virtualAccountDetails.bankName + '<br>' +
                      'Account: <strong>' + initData.virtualAccountDetails.accountNumber + '</strong><br>' +
                      'Name: ' + initData.virtualAccountDetails.accountName + '<br><br>' +
                      '<button onclick="verifyTransaction(\\'' + intentData.intent.paymentReference + '\\')" style="padding: 8px 16px; background: #0284c7; color: white; border: none; border-radius: 4px; cursor: pointer;">Simulate Settlement Inbound</button>';
                  } else if (initData.checkoutUrl) {
                    window.location.href = initData.checkoutUrl;
                  } else {
                    resultDiv.innerHTML = 'Checkout ready! Reference: ' + intentData.intent.paymentReference;
                  }
                } catch (e) {
                  resultDiv.style.display = 'block';
                  resultDiv.style.background = '#fef2f2';
                  resultDiv.style.border = '1px solid #fecaca';
                  resultDiv.style.color = '#991b1b';
                  resultDiv.innerText = 'Error: ' + e.message;
                  btn.disabled = false;
                  btn.innerText = 'Pay ${currency} ${totalOrderValue.toLocaleString()}';
                }
              }

              async function verifyTransaction(reference) {
                const resultDiv = document.getElementById('paymentResult');
                resultDiv.innerHTML = 'Verifying settlement with clearing bank...';
                try {
                  const res = await fetch('/api/v1/payments/verify/' + reference);
                  const data = await res.json();
                  if (data.transaction && data.transaction.status === 'SUCCESSFUL') {
                    resultDiv.innerHTML = '<strong style="color: #15803d;">Payment Confirmed!</strong> Redirecting to order...';
                    setTimeout(() => { window.location.href = '/orders/${order.orderId}'; }, 1500);
                  } else {
                    resultDiv.innerHTML = '<strong style="color: #b91c1c;">Verification Incomplete:</strong> ' + (data.error || 'Payment not yet confirmed.');
                  }
                } catch (e) {
                  resultDiv.innerHTML = 'Verification error: ' + e.message;
                }
              }
            </script>
          `
        })}
      </div>
    </div>
  `;

  return renderAppShell({
    pageTitle: `Checkout for Order ${order.orderNumber}`,
    activeNavId: 'orders',
    user,
    content: body
  });
}
