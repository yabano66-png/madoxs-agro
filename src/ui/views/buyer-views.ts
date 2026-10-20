import { renderAppShell, escapeHtml, getStaffRoleInfo } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';
import { renderStaffRolePanel } from './staff-role-views.ts';

export function renderBuyerDashboard(data: any, userContext: any): string {
  const {
    pendingOrdersCount = 0,
    completedOrdersCount = 0,
    totalSpent = 0,
    recentOrders = [],
    availableListings = [],
    wallet = null,
    walletLedger = [],
    activeTab = 'dashboard'
  } = data || {};

  const availableWalletBalance = wallet ? wallet.availableBalance : 0;
  const walletAccountNumber = wallet?.accountNumber || '';

  const isUnverifiedPersonal =
    userContext?.accountType === 'PERSONAL' &&
    (!userContext?.identityVerification || userContext.identityVerification.status !== 'VERIFIED');

  const staffInfo = getStaffRoleInfo(userContext);
  const normalizedTab = activeTab === 'farmer-orders' ? 'orders' : activeTab;
  const validTabs = ['dashboard', 'orders', 'transactions', 'wallet'];
  if (staffInfo) {
    validTabs.push('staff-role');
  }
  const resolvedTab = validTabs.includes(normalizedTab)
    ? normalizedTab
    : 'dashboard';

  const navIdMap: Record<string, string> = {
    'dashboard': 'personal_dashboard',
    'orders': 'personal_orders',
    'transactions': 'personal_transactions',
    'wallet': 'wallet',
    'staff-role': 'staff_role'
  };
  const resolvedNavId = navIdMap[resolvedTab] || 'personal_dashboard';

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      ${isUnverifiedPersonal ? `
      <div id="personal-unverified-alert" style="background: #FFFBEB; border: 1.5px solid #F59E0B; border-radius: var(--mx-radius-md); padding: 1.15rem 1.35rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
        <div style="display: flex; gap: 0.85rem; align-items: center;">
          <div style="background: #FEF3C7; color: #D97706; padding: 0.6rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            ${renderIcon('shield', { size: 24 })}
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.2rem;">
              <strong style="color: #92400E; font-size: 1rem;">Action Required: Identity Verification Pending</strong>
              <span class="mx-badge mx-badge--warning">Restricted Access</span>
            </div>
            <div style="color: #78350F; font-size: 0.875rem;">
              As a personal account holder who skipped identity verification during registration, please verify your NIN or BVN in your profile to unlock full marketplace purchasing privileges.
            </div>
          </div>
        </div>
        <a href="/profile" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.4rem; background: #137749; border-color: #137749; text-decoration: none; font-weight: 700;">
          ${renderIcon('shield-check', { size: 16 })}
          <span>Verify in Profile &rarr;</span>
        </a>
      </div>
      ` : ''}

      <div id="buyer-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <!-- ========================================================= -->
      <!-- SECTION 1: PERSONAL ACCOUNT DASHBOARD                     -->
      <!-- ========================================================= -->
      <section id="ptab_panel_dashboard" class="personal-tab-panel" style="display: ${resolvedTab === 'dashboard' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
          <div>
            <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">${escapeHtml(userContext?.fullName || 'Personal Account')}</h2>
            <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
              Personal Account &bull; Buyer / Customer Panel &bull; Discover verified commodities, place orders, and manage wallet transfers.
            </p>
          </div>
        </header>

        <!-- Top Metrics Cards -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
          ${renderCard({ title: 'Total Spent (₦)', value: `₦${Number(totalSpent).toLocaleString()}`, icon: 'credit-card' })}
          ${renderCard({ title: 'Total Orders', value: (recentOrders.length).toString(), icon: 'shopping-bag' })}
          ${renderCard({ title: 'Pending Orders', value: pendingOrdersCount.toString(), icon: 'clock' })}
          ${renderCard({ title: 'Completed Deliveries', value: completedOrdersCount.toString(), icon: 'check-circle' })}
          ${renderCard({ title: 'Wallet Balance (₦)', value: `₦${Number(availableWalletBalance).toLocaleString()}`, icon: 'dollar-sign' })}
        </div>

        <!-- Integrated Workspaces Card -->
        ${renderCard({
          title: 'Personal Account Workspaces & Discovery',
          content: `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.15rem;">
              <div style="padding: 1.25rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); background: var(--mx-surface-muted); display: flex; flex-direction: column; justify-content: space-between; gap: 0.85rem;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 1rem; color: var(--mx-brand-primary); margin-bottom: 0.35rem;">
                    ${renderIcon('search', { size: 18 })}
                    <span>Global Search &amp; Discovery</span>
                  </div>
                  <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-secondary);">
                    Find verified commodities, regional suppliers, market pricing, and seasonal availability across Nigeria.
                  </p>
                </div>
                <div>
                  <a href="/search" class="mx-btn mx-btn-primary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
                    <span>Open Global Search</span>
                    <span>&rarr;</span>
                  </a>
                </div>
              </div>

              <div style="padding: 1.25rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); background: var(--mx-surface-muted); display: flex; flex-direction: column; justify-content: space-between; gap: 0.85rem;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 1rem; color: var(--mx-brand-primary); margin-bottom: 0.35rem;">
                    ${renderIcon('shopping-cart', { size: 18 })}
                    <span>Commodity Marketplace</span>
                  </div>
                  <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-secondary);">
                    Browse live physical commodities listed directly by verified farmers, aggregators, and cooperatives.
                  </p>
                </div>
                <div>
                  <a href="/marketplace" class="mx-btn mx-btn-primary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
                    <span>Explore Marketplace</span>
                    <span>&rarr;</span>
                  </a>
                </div>
              </div>

              <div style="padding: 1.25rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); background: var(--mx-surface-muted); display: flex; flex-direction: column; justify-content: space-between; gap: 0.85rem;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 1rem; color: var(--mx-brand-primary); margin-bottom: 0.35rem;">
                    ${renderIcon('trending-up', { size: 18 })}
                    <span>Capital and Grant</span>
                  </div>
                  <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-secondary);">
                    Access off-taker trade finance, agribusiness grants, and structured purchase credit programs.
                  </p>
                </div>
                <div>
                  <a href="/financing" class="mx-btn mx-btn-primary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
                    <span>Access Capital and Grant</span>
                    <span>&rarr;</span>
                  </a>
                </div>
              </div>
            </div>
          `
        })}

        <!-- Marketplace Discovery & Direct Ordering -->
        ${renderCard({
          title: 'Marketplace Discovery & Direct Procurement',
          content: `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.75rem;">
              <span style="font-size: 0.875rem; color: var(--mx-text-muted);">Direct purchasing from verified suppliers with secure escrow clearing.</span>
              <a href="/marketplace" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
                ${renderIcon('search', { size: 14 })}
                <span>View All Listings</span>
              </a>
            </div>
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border-light);">
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Commodity</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Supplier &amp; Location</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Available (MT)</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Price (₦/MT)</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Order Qty (MT)</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${availableListings.length === 0 ? '<tr><td colspan="6" style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">No active commodity listings found at this time.</td></tr>' : ''}
                  ${availableListings.map((l: any) => {
                    const minQty = l.minOrderQuantityMt || 1;
                    return `
                    <tr style="border-bottom: 1px solid var(--mx-border-light);">
                      <td style="padding: 0.75rem; font-weight: 600;">
                        ${escapeHtml(l.commodityName || l.commodityCode)}
                        <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${escapeHtml(l.commodityCode)} &bull; ${escapeHtml(l.qualityGrade || 'GRADE_1')}</div>
                      </td>
                      <td style="padding: 0.75rem;">
                        <div>${escapeHtml(l.stateProvince || 'Nigeria')}</div>
                        <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${escapeHtml(l.vendorName || l.sellerPartyId)}</div>
                      </td>
                      <td style="padding: 0.75rem;">
                        <strong>${l.availableQuantityMt} MT</strong>
                        <div style="font-size: 0.75rem; color: var(--mx-text-muted);">Min: ${minQty} MT</div>
                      </td>
                      <td style="padding: 0.75rem; font-weight: 600; color: var(--mx-brand-primary);">₦${Number(l.unitPrice).toLocaleString()}</td>
                      <td style="padding: 0.75rem;">
                        <input id="buyer-qty-${l.listingId}" type="number" class="mx-input" min="${minQty}" max="${l.availableQuantityMt}" step="0.5" value="${Math.min(minQty, l.availableQuantityMt)}" style="width: 85px; padding: 0.35rem 0.5rem;" />
                      </td>
                      <td style="padding: 0.75rem;">
                        <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="handleBuyerCheckout('${l.listingId}', ${minQty}, ${l.availableQuantityMt}, this)" style="display: inline-flex; align-items: center; gap: 0.35rem;">
                          ${renderIcon('zap', { size: 13 })}
                          <span>Buy Now</span>
                        </button>
                      </td>
                    </tr>
                  `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `
        })}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 2: ORDERS                                         -->
      <!-- ========================================================= -->
      <section id="ptab_panel_orders" class="personal-tab-panel" style="display: ${resolvedTab === 'orders' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderCard({
          title: 'My Orders & Fulfillment History',
          content: `
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border-light);">
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Order #</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Date</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Total Value</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Fulfillment Status</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentOrders.length === 0 ? '<tr><td colspan="5" style="padding: 2.5rem; text-align: center; color: var(--mx-text-muted);">No orders placed yet. Browse the Commodity Marketplace to place your first order.</td></tr>' : ''}
                  ${recentOrders.map((o: any) => `
                    <tr style="border-bottom: 1px solid var(--mx-border-light);">
                      <td style="padding: 0.75rem; font-family: monospace; font-weight: 600;">
                        <a href="/orders/${o.orderId}" style="color: var(--mx-brand-primary); text-decoration: none;">${o.orderNumber}</a>
                      </td>
                      <td style="padding: 0.75rem; font-size: 0.85rem; color: var(--mx-text-muted);">${new Date(o.createdAt || Date.now()).toLocaleDateString()}</td>
                      <td style="padding: 0.75rem; font-weight: 700; font-family: var(--mx-font-mono);">₦${Number(o.totalOrderValue).toLocaleString()}</td>
                      <td style="padding: 0.75rem;">
                        ${renderBadge({ label: o.status, tone: o.status === 'COMPLETED' || o.status === 'DELIVERED' || o.status === 'CONFIRMED' ? 'success' : 'warning' })}
                      </td>
                      <td style="padding: 0.75rem; display: flex; gap: 0.4rem; align-items: center;">
                        ${o.status === 'DRAFT'
                          ? `<a href="/checkout/${o.orderId}" class="mx-btn mx-btn-sm mx-btn-primary" style="text-decoration: none; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 0.25rem;">${renderIcon('credit-card', { size: 12 })} Pay</a>`
                          : `<a href="/orders/${o.orderId}" class="mx-btn mx-btn-sm mx-btn-secondary" style="text-decoration: none; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 0.25rem;">${renderIcon('eye', { size: 12 })} View</a>`}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `
        })}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 3: TRANSACTION HISTORY                            -->
      <!-- ========================================================= -->
      <section id="ptab_panel_transactions" class="personal-tab-panel" style="display: ${resolvedTab === 'transactions' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderCard({
          title: 'Transaction History & Financial Ledger',
          content: `
            <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--mx-text-secondary); margin-bottom: 0.75rem;">
              ${renderIcon('file-text', { size: 16 })}
              <span>COMPLETE AUDITABLE LEDGER</span>
            </div>
            ${!Array.isArray(walletLedger) || walletLedger.length === 0 ? `
              <div style="padding: 3.5rem 1.5rem; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                <div style="width: 48px; height: 48px; border-radius: 12px; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); color: var(--mx-text-secondary); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem;">
                  ${renderIcon('file-text', { size: 24 })}
                </div>
                <div style="font-size: 1.125rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
                  No transactions recorded yet
                </div>
                <div style="font-size: 0.9rem; color: var(--mx-text-muted);">
                  Your wallet deposits, transfers, and order payments will be displayed here.
                </div>
              </div>
            ` : `
              <div style="overflow-x: auto;">
                <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem;">
                  <thead>
                    <tr style="border-bottom: 2px solid var(--mx-border-light); background: var(--mx-surface-muted);">
                      <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Reference</th>
                      <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Description</th>
                      <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Type</th>
                      <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase; text-align: right;">Amount</th>
                      <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase; text-align: right;">Balance After</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${walletLedger.map((entry: any) => `
                      <tr style="border-bottom: 1px solid var(--mx-border-light);">
                        <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 600;">${escapeHtml(entry.reference || entry.entryId || '-')}</td>
                        <td style="padding: 0.75rem 1rem;">${escapeHtml(entry.description || entry.narration || 'Transaction')}</td>
                        <td style="padding: 0.75rem 1rem;">${renderBadge({ label: entry.direction || entry.type || 'CREDIT', tone: (entry.direction || entry.type) === 'DEBIT' ? 'warning' : 'success' })}</td>
                        <td style="padding: 0.75rem 1rem; text-align: right; font-weight: 700; font-family: var(--mx-font-mono);">₦${Number(entry.amount || 0).toLocaleString()}</td>
                        <td style="padding: 0.75rem 1rem; text-align: right; font-family: var(--mx-font-mono);">₦${Number(entry.balanceAfter ?? availableWalletBalance).toLocaleString()}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          `
        })}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 4: WALLET                                         -->
      <!-- ========================================================= -->
      <section id="ptab_panel_wallet" class="personal-tab-panel" style="display: ${resolvedTab === 'wallet' ? 'flex' : 'none'}; flex-direction: column; gap: 1.75rem;">
        <!-- Wallet Balance Card (Exact Vendor Dashboard Structure) -->
        <div style="background: var(--mx-surface); border: 1.5px solid rgba(21, 150, 106, 0.28); border-radius: var(--mx-radius-lg); padding: 1.85rem 2rem; box-shadow: var(--mx-shadow-sm); display: flex; flex-direction: column; gap: 0.9rem;">
          <div style="display: flex; align-items: center; gap: 0.55rem; color: var(--mx-text-secondary); font-size: 0.95rem; font-weight: 600;">
            <span style="color: var(--mx-text-secondary); display: inline-flex; align-items: center;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/>
                <path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/>
                <path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/>
              </svg>
            </span>
            <span>Wallet Balance</span>
          </div>

          <div style="font-size: 2.35rem; font-weight: 800; color: var(--mx-text-heading); line-height: 1.15; letter-spacing: -0.02em;">
            ₦${Number(availableWalletBalance).toLocaleString()}
          </div>

          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; margin-top: -0.25rem;">
            <span style="font-size: 0.88rem; color: var(--mx-text-secondary); font-weight: 600;">Wallet Account No:</span>
            <strong style="font-family: var(--mx-font-mono); color: var(--mx-text-heading); font-size: 0.95rem; letter-spacing: 0.05em;">${walletAccountNumber || 'Pending'}</strong>
            ${walletAccountNumber ? `<button type="button" class="mx-btn mx-btn-sm" style="padding: 1px 7px; font-size: 0.72rem; line-height: 1.2; border-radius: 4px;" onclick="copyWalletAccountNumber('${walletAccountNumber}')">Copy</button>` : ''}
          </div>

          <div style="display: flex; align-items: center; gap: 0.45rem; font-size: 0.85rem; color: var(--mx-text-muted);">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex-shrink: 0;">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="16" x2="12" y2="12"/>
              <line x1="12" y1="8" x2="12.01" y2="8"/>
            </svg>
            <span>Deposits are free. A 1% fee is added on top of purchases and withdrawals</span>
          </div>

          <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap; margin-top: 0.35rem;">
            <button type="button" id="btn-buyer-fund-wallet" class="mx-btn mx-btn-primary" onclick="openBuyerFundWalletModal()" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 700; border-radius: 8px;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="16"/>
                <line x1="8" y1="12" x2="16" y2="12"/>
              </svg>
              <span>Fund Wallet</span>
            </button>

            <button type="button"
                    id="btn-buyer-withdraw"
                    class="mx-btn"
                    onclick="openBuyerWithdrawModal()"
                    style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 600; border-radius: 8px; background: rgba(21, 150, 106, 0.08); border: 1px solid rgba(21, 150, 106, 0.2); color: var(--mx-brand-accent); ${Number(availableWalletBalance) <= 0 ? 'opacity: 0.65;' : ''}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="6" width="20" height="12" rx="2"/>
                <circle cx="12" cy="12" r="2"/>
                <path d="M6 12h.01M18 12h.01"/>
              </svg>
              <span>Withdraw</span>
            </button>

            <button type="button"
                    id="btn-buyer-transfer"
                    class="mx-btn"
                    onclick="openBuyerTransferModal()"
                    style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 600; border-radius: 8px; background: rgba(21, 150, 106, 0.08); border: 1px solid rgba(21, 150, 106, 0.2); color: var(--mx-brand-accent); ${Number(availableWalletBalance) <= 0 ? 'opacity: 0.65;' : ''}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
              <span>Transfer</span>
            </button>

            <button type="button"
                    id="btn-buyer-pin"
                    class="mx-btn"
                    onclick="openBuyerSetPinModal()"
                    style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 600; border-radius: 8px; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); color: var(--mx-text-secondary);">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <span>Security PIN</span>
            </button>
          </div>
        </div>

        <!-- Transaction History Section under Wallet -->
        <div style="display: flex; flex-direction: column; gap: 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--mx-text-secondary);">
            ${renderIcon('file-text', { size: 16 })}
            <span>TRANSACTION HISTORY</span>
          </div>

          ${!Array.isArray(walletLedger) || walletLedger.length === 0 ? `
            <div style="padding: 3.5rem 1.5rem; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center;">
              <div style="width: 48px; height: 48px; border-radius: 12px; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); color: var(--mx-text-secondary); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem;">
                ${renderIcon('file-text', { size: 24 })}
              </div>
              <div style="font-size: 1.125rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
                No transactions yet
              </div>
              <div style="font-size: 0.9rem; color: var(--mx-text-muted);">
                Your transaction history will appear here
              </div>
            </div>
          ` : `
            <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.875rem;">
                <thead>
                  <tr style="border-bottom: 1px solid var(--mx-border); background: var(--mx-surface-muted);">
                    <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Reference</th>
                    <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Description</th>
                    <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase;">Type</th>
                    <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase; text-align: right;">Amount</th>
                    <th style="padding: 0.75rem 1rem; color: var(--mx-text-muted); font-size: 0.75rem; text-transform: uppercase; text-align: right;">Balance After</th>
                  </tr>
                </thead>
                <tbody>
                  ${walletLedger.map((entry: any) => `
                    <tr style="border-bottom: 1px solid var(--mx-border);">
                      <td style="padding: 0.75rem 1rem; font-family: var(--mx-font-mono); font-weight: 600;">${escapeHtml(entry.reference || entry.entryId || '-')}</td>
                      <td style="padding: 0.75rem 1rem;">${escapeHtml(entry.description || entry.narration || 'Wallet Transaction')}</td>
                      <td style="padding: 0.75rem 1rem;">${renderBadge({ label: entry.direction || entry.type || 'CREDIT', tone: (entry.direction || entry.type) === 'DEBIT' ? 'warning' : 'success' })}</td>
                      <td style="padding: 0.75rem 1rem; text-align: right; font-weight: 700; font-family: var(--mx-font-mono);">₦${Number(entry.amount || 0).toLocaleString()}</td>
                      <td style="padding: 0.75rem 1rem; text-align: right; font-family: var(--mx-font-mono);">₦${Number(entry.balanceAfter ?? availableWalletBalance).toLocaleString()}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 5: STAFF ROLE (CONDITIONAL)                       -->
      <!-- ========================================================= -->
      ${staffInfo ? `
      <section id="ptab_panel_staff_role" class="personal-tab-panel" style="display: ${resolvedTab === 'staff-role' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderStaffRolePanel(staffInfo, data, userContext)}
      </section>
      ` : ''}
    </div>

    <!-- Floating Need help? Button -->
    <a href="/support" id="buyer-need-help-fab" style="position: fixed; bottom: 1.5rem; right: 1.5rem; z-index: 880; display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.65rem 1.15rem; border-radius: 9999px; background: var(--mx-brand-accent); color: #ffffff; font-weight: 700; font-size: 0.9rem; text-decoration: none; box-shadow: 0 10px 25px -5px rgba(21, 150, 106, 0.45);">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>
      </svg>
      <span>Need help?</span>
    </a>

    <!-- Order & Wallet Activity Notification Toast -->
    <div id="buyer-notif-prompt" style="position: fixed; bottom: 5rem; right: 1.5rem; max-width: 380px; width: calc(100% - 3rem); background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-lg); padding: 1.15rem 1.25rem; box-shadow: var(--mx-shadow-lg); z-index: 900; display: flex; flex-direction: column; gap: 0.85rem;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.75rem;">
        <div style="display: flex; gap: 0.75rem; align-items: flex-start;">
          <div style="width: 36px; height: 36px; border-radius: 50%; background: var(--mx-brand-accent-light); color: var(--mx-brand-accent); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            ${renderIcon('bell', { size: 18 })}
          </div>
          <div>
            <div style="font-weight: 700; font-size: 0.925rem; color: var(--mx-text-heading); margin-bottom: 0.2rem;">Stay on top of your orders</div>
            <div style="font-size: 0.8rem; color: var(--mx-text-secondary); line-height: 1.45;">
              Turn on notifications to hear about new orders, deliveries, and wallet transfers.
            </div>
          </div>
        </div>
        <button type="button" onclick="dismissBuyerNotifPrompt()" aria-label="Close notification prompt" style="background: transparent; border: none; color: var(--mx-text-muted); cursor: pointer; padding: 0.15rem;">
          ${renderIcon('x', { size: 16 })}
        </button>
      </div>
      <div style="display: flex; justify-content: flex-end; gap: 0.65rem;">
        <button type="button" class="mx-btn mx-btn-ghost mx-btn-sm" onclick="dismissBuyerNotifPrompt()">Not now</button>
        <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="enableBuyerNotifications()">Turn on</button>
      </div>
    </div>

    <!-- Personal Fund Wallet Modal -->
    <div id="buyer-fund-wallet-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 460px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Fund Wallet</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeBuyerFundWalletModal()">Cancel</button>
        </div>
        <form id="buyer-fund-wallet-form" onsubmit="submitBuyerWalletFunding(event)" style="display: flex; flex-direction: column; gap: 0.9rem;">
          <div>
            <label for="bfw-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Deposit Amount (₦) — Minimum ₦500</label>
            <input id="bfw-amount" type="number" min="500" step="any" class="mx-input" style="width: 100%;" placeholder="500" required />
            <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Deposits are free and instantaneous. You can deposit any amount from ₦500 upwards.</div>
          </div>
          <div>
            <label for="bfw-method" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Payment Method</label>
            <select id="bfw-method" class="mx-input" style="width: 100%;" required>
              <option value="BANK_TRANSFER">Bank Transfer (Instant Virtual Account / NIP)</option>
              <option value="CARD">Debit / Credit Card (Mastercard / Visa / Verve)</option>
              <option value="USSD">Bank USSD Channel (*737#, *901#, *894#)</option>
              <option value="QR_CODE">Instant QR Payment</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeBuyerFundWalletModal()">Cancel</button>
            <button type="submit" id="btn-submit-buyer-fund" class="mx-btn mx-btn-primary">Confirm Deposit</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Personal Withdraw Modal -->
    <div id="buyer-withdraw-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Withdraw Funds</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeBuyerWithdrawModal()">Cancel</button>
        </div>
        <form id="buyer-withdraw-form" onsubmit="submitBuyerWithdrawal(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="bw-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Withdrawal Amount (₦)</label>
            <input id="bw-amount" type="number" min="100" step="any" max="${Math.max(100, Number(availableWalletBalance))}" class="mx-input" style="width: 100%;" placeholder="5000" required />
            <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Available: ₦${Number(availableWalletBalance).toLocaleString()} &middot; A 1% fee is added on top of withdrawals.</div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="bw-bank" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Bank</label>
              <select id="bw-bank" class="mx-input" style="width: 100%;" required>
                <option value="058">GTBank (058)</option>
                <option value="044">Access Bank (044)</option>
                <option value="057">Zenith Bank (057)</option>
                <option value="011">First Bank (011)</option>
                <option value="033">UBA (033)</option>
              </select>
            </div>
            <div>
              <label for="bw-acct-num" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Account Number</label>
              <input id="bw-acct-num" type="text" maxlength="10" pattern="[0-9]{10}" class="mx-input" style="width: 100%;" placeholder="0123456789" required />
            </div>
          </div>
          <div>
            <label for="bw-acct-name" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Account Name</label>
            <input id="bw-acct-name" type="text" class="mx-input" style="width: 100%;" value="${escapeHtml(userContext?.fullName || 'Personal Account Holder')}" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeBuyerWithdrawModal()">Cancel</button>
            <button type="submit" id="btn-submit-buyer-withdraw" class="mx-btn mx-btn-primary">Submit Withdrawal</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Personal Transfer Modal (Wallet-to-Wallet) -->
    <div id="buyer-transfer-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Transfer Money (Wallet to Wallet)</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeBuyerTransferModal()">Cancel</button>
        </div>
        <form id="buyer-transfer-form" onsubmit="submitBuyerWalletTransfer(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="btr-recipient" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Recipient Wallet Account Number (10 digits)</label>
            <div style="display: flex; gap: 0.5rem;">
              <input id="btr-recipient" type="text" class="mx-input" placeholder="e.g. 3012345678" maxlength="10" required oninput="handleRecipientInput(this.value)" style="width: 100%;" />
              <button type="button" class="mx-btn mx-btn-secondary" style="flex-shrink:0;" onclick="lookupRecipientAccount()">Verify</button>
            </div>
            <div id="buyerTransferRecipientNameBox" style="display:none; margin-top: 0.4rem; padding: 0.5rem 0.75rem; border-radius: 6px; font-size: 0.82rem;"></div>
          </div>

          <div>
            <label for="btr-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Transfer Amount (₦)</label>
            <input id="btr-amount" type="number" min="100" max="10000000" step="any" class="mx-input" style="width: 100%;" placeholder="5000" required />
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.25rem;">
              <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" style="font-size:0.75rem;" onclick="previewTransferCalculation()">Review Fee &amp; Total</button>
              <span style="font-size:0.75rem; color:var(--mx-text-muted);">Min: ₦100 | Max: ₦10,000,000</span>
            </div>
          </div>

          <div>
            <label for="btr-narration" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Narration (Optional)</label>
            <input id="btr-narration" type="text" class="mx-input" placeholder="What is this transfer for?" maxlength="140" style="width: 100%;" />
          </div>

          <div id="buyerTransferReviewBox" style="display:none; padding: 0.75rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.82rem;"></div>

          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
              <label for="btr-pin" style="font-size:0.875rem; font-weight:600;">Transaction PIN (4 digits)</label>
              <a href="javascript:void(0)" onclick="closeBuyerTransferModal(); openBuyerSetPinModal();" style="font-size:0.75rem; color:var(--mx-brand-accent); text-decoration:none; font-weight:600;">Set / Change PIN</a>
            </div>
            <input id="btr-pin" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            <span style="font-size:0.72rem; color:var(--mx-text-muted);">Required 4-digit PIN to authorize this transfer. Stored securely and never logged.</span>
          </div>

          <div id="buyerTransferStatusMsg" style="display:none; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeBuyerTransferModal()">Cancel</button>
            <button type="submit" id="btn-submit-buyer-transfer" class="mx-btn mx-btn-primary">Confirm &amp; Send Money</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Personal Set PIN Modal -->
    <div id="buyer-set-pin-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 460px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Set / Update Transaction PIN</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeBuyerSetPinModal()">Cancel</button>
        </div>
        <form id="buyer-set-pin-form" onsubmit="submitBuyerSetPin(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="font-size:0.82rem; color:var(--mx-text-muted);">
            Your 4-digit Transaction PIN protects your wallet transfers. Never share your PIN with anyone.
          </div>
          <div>
            <label for="bpin-current" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Account Password</label>
            <input id="bpin-current" type="password" class="mx-input" placeholder="Enter account login password" required style="width: 100%;" />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="bpin-new" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">New PIN (4 digits)</label>
              <input id="bpin-new" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            </div>
            <div>
              <label for="bpin-confirm" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Confirm New PIN</label>
              <input id="bpin-confirm" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            </div>
          </div>
          <div id="bpinStatusMsg" style="display:none; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeBuyerSetPinModal()">Cancel</button>
            <button type="submit" id="btn-submit-buyer-pin" class="mx-btn mx-btn-primary">Save Transaction PIN</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      var buyerPartyId = ${JSON.stringify(userContext?.partyId || 'pty_buyer')};
      var buyerAvailableBalance = ${Number(availableWalletBalance) || 0};

      function showBuyerBanner(msg, isError) {
        var el = document.getElementById('buyer-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function switchPersonalTab(tabId) {
        var panels = document.querySelectorAll('.personal-tab-panel');
        panels.forEach(function(p) {
          p.style.display = p.id === 'ptab_panel_' + tabId ? 'flex' : 'none';
        });
        var navMap = {
          'dashboard': 'nav_personal_dashboard',
          'orders': 'nav_personal_orders',
          'transactions': 'nav_personal_transactions',
          'wallet': 'nav_wallet'
        };
        var navLinks = document.querySelectorAll('.mx-sidebar-nav .mx-nav-item');
        navLinks.forEach(function(link) {
          link.classList.toggle('active', link.id === navMap[tabId]);
        });
        try {
          if (window.history && window.history.replaceState) {
            var u = new URL(window.location.href);
            u.searchParams.set('tab', tabId);
            window.history.replaceState({}, '', u.pathname + u.search);
          }
        } catch (e) {}
      }

      (function bindSidebarPersonalTabs() {
        var reverseNavMap = {
          'personal_dashboard': 'dashboard',
          'personal_orders': 'orders',
          'personal_transactions': 'transactions',
          'wallet': 'wallet'
        };
        var links = document.querySelectorAll('[data-personal-nav]');
        links.forEach(function(link) {
          var navId = link.getAttribute('data-personal-nav');
          var targetTab = reverseNavMap[navId];
          if (targetTab) {
            link.addEventListener('click', function(e) {
              var panelId = 'ptab_panel_' + targetTab;
              if (document.getElementById(panelId)) {
                e.preventDefault();
                switchPersonalTab(targetTab);
              }
            });
          }
        });
      })();

      function copyWalletAccountNumber(num) {
        if (!num || num === 'Pending') return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(num).then(function() {
            alert('Wallet Account Number (' + num + ') copied to clipboard!');
          }).catch(function() { prompt('Wallet Account Number (copy with Ctrl+C):', num); });
        } else {
          prompt('Wallet Account Number (copy with Ctrl+C):', num);
        }
      }

      function openBuyerFundWalletModal() {
        var m = document.getElementById('buyer-fund-wallet-modal');
        if (m) m.style.display = 'flex';
      }

      function closeBuyerFundWalletModal() {
        var m = document.getElementById('buyer-fund-wallet-modal');
        if (m) m.style.display = 'none';
      }

      function openBuyerWithdrawModal() {
        var m = document.getElementById('buyer-withdraw-modal');
        if (m) m.style.display = 'flex';
      }

      function closeBuyerWithdrawModal() {
        var m = document.getElementById('buyer-withdraw-modal');
        if (m) m.style.display = 'none';
      }

      function openBuyerTransferModal() {
        if (buyerAvailableBalance <= 0) {
          showBuyerBanner('Your wallet balance is ₦0. Fund your wallet before transferring funds.', true);
          return;
        }
        var m = document.getElementById('buyer-transfer-modal');
        if (m) m.style.display = 'flex';
      }

      function closeBuyerTransferModal() {
        var m = document.getElementById('buyer-transfer-modal');
        if (m) m.style.display = 'none';
      }

      function openBuyerSetPinModal() {
        var m = document.getElementById('buyer-set-pin-modal');
        if (m) m.style.display = 'flex';
      }

      function closeBuyerSetPinModal() {
        var m = document.getElementById('buyer-set-pin-modal');
        if (m) m.style.display = 'none';
      }

      var recipientLookupTimer = null;
      function handleRecipientInput(val) {
        var clean = String(val || '').replace(/[^0-9]/g, '');
        var input = document.getElementById('btr-recipient');
        if (input) input.value = clean;
        var box = document.getElementById('buyerTransferRecipientNameBox');
        if (clean.length < 10) {
          if (box) { box.style.display = 'none'; box.innerHTML = ''; }
          return;
        }
        if (recipientLookupTimer) clearTimeout(recipientLookupTimer);
        recipientLookupTimer = setTimeout(function() { lookupRecipientAccount(); }, 350);
      }

      async function lookupRecipientAccount() {
        var input = document.getElementById('btr-recipient');
        var box = document.getElementById('buyerTransferRecipientNameBox');
        if (!input || !box) return;
        var clean = String(input.value || '').trim();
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
          var res = await fetch('/api/v1/wallet/lookup?accountNumber=' + encodeURIComponent(clean));
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Recipient not found');
          box.style.background = '#ecfdf5';
          box.style.color = '#065f46';
          box.innerHTML = '<div style="font-weight:700; font-size:0.88rem;">✓ Verified Recipient: ' + data.recipient.verifiedAccountName + '</div>' +
            '<div style="font-size:0.75rem; color:#047857; margin-top:0.15rem;">Account: ' + data.recipient.accountNumber + ' &middot; Currency: ' + data.recipient.currency + '</div>';
        } catch (err) {
          box.style.background = '#fef2f2';
          box.style.color = '#991b1b';
          box.innerHTML = err.message || 'Unable to verify recipient account';
        }
      }

      async function previewTransferCalculation() {
        var acct = document.getElementById('btr-recipient') ? document.getElementById('btr-recipient').value : '';
        var amtInput = document.getElementById('btr-amount');
        var reviewBox = document.getElementById('buyerTransferReviewBox');
        var rawAmount = parseFloat(String(amtInput ? amtInput.value : '').replace(/,/g, ''));
        if (!reviewBox) return;
        reviewBox.style.display = 'block';
        reviewBox.style.background = '#eff6ff';
        reviewBox.style.color = '#1e40af';
        reviewBox.textContent = 'Calculating transfer fees and limits...';
        try {
          var res = await fetch('/api/v1/wallet/transfers/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipientAccountNumber: acct,
              amount: rawAmount,
              currency: 'NGN'
            })
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Preview failed');
          var p = data.preview;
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

      async function submitBuyerWalletTransfer(e) {
        e.preventDefault();
        var acct = document.getElementById('btr-recipient') ? document.getElementById('btr-recipient').value : '';
        var amtInput = document.getElementById('btr-amount');
        var narration = document.getElementById('btr-narration') ? document.getElementById('btr-narration').value : '';
        var pin = document.getElementById('btr-pin') ? document.getElementById('btr-pin').value : '';
        var msgEl = document.getElementById('buyerTransferStatusMsg');
        var btn = document.getElementById('btn-submit-buyer-transfer');
        var rawAmount = parseFloat(String(amtInput ? amtInput.value : '').replace(/,/g, ''));
        if (!msgEl) return;
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Processing secure transfer...';
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Processing...';
        }
        try {
          var res = await fetch('/api/v1/wallet/transfers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipientAccountNumber: acct,
              amount: rawAmount,
              currency: 'NGN',
              narration: narration,
              transactionPin: pin,
              idempotencyKey: 'btr_' + buyerPartyId + '_' + Date.now()
            })
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Transfer failed');
          var tr = data.transfer;
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.innerHTML = '<div style="font-weight:700; font-size:0.95rem; margin-bottom:0.25rem;">✓ Transfer Successful!</div>' +
            '<div>Sent <strong>' + tr.currency + ' ' + Number(tr.amount).toLocaleString() + '</strong> to <strong>' + tr.recipientName + '</strong></div>' +
            '<div style="font-size:0.75rem; font-family:var(--mx-font-mono); margin-top:0.35rem;">Reference: <strong>' + tr.transferReference + '</strong></div>' +
            '<div style="font-size:0.75rem; color:#047857; margin-top:0.25rem;">Updating wallet balance...</div>';
          setTimeout(function() { window.location.href = '/buyer-workspace?tab=wallet'; }, 1200);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Transfer failed';
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Confirm & Send Money';
          }
        }
      }

      async function submitBuyerSetPin(e) {
        e.preventDefault();
        var currentOrPass = document.getElementById('bpin-current') ? document.getElementById('bpin-current').value.trim() : '';
        var pinNew = document.getElementById('bpin-new') ? document.getElementById('bpin-new').value.trim() : '';
        var pinConfirm = document.getElementById('bpin-confirm') ? document.getElementById('bpin-confirm').value.trim() : '';
        var msgEl = document.getElementById('bpinStatusMsg');
        var btn = document.getElementById('btn-submit-buyer-pin');
        if (!msgEl) return;
        msgEl.style.display = 'block';

        if (!/^[0-9]{4}$/.test(pinNew)) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = 'Transaction PIN must be exactly 4 numeric digits (0000–9999).';
          return;
        }
        if (pinNew !== pinConfirm) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = 'New PIN and Confirmation PIN do not match.';
          return;
        }

        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Saving 4-digit security PIN...';
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Saving...';
        }
        try {
          var res = await fetch('/api/v1/wallet/pin', {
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
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to update PIN');
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = '✓ 4-Digit Transaction PIN saved successfully!';
          setTimeout(function() { closeBuyerSetPinModal(); }, 1200);
        } catch (err) {
          msgEl.style.background = '#fef2f2';
          msgEl.style.color = '#991b1b';
          msgEl.textContent = err.message || 'Failed to update PIN';
        } finally {
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Save Transaction PIN';
          }
        }
      }

      async function submitBuyerWalletFunding(e) {
        e.preventDefault();
        var amt = parseFloat(document.getElementById('bfw-amount').value);
        var method = document.getElementById('bfw-method').value;
        var btn = document.getElementById('btn-submit-buyer-fund');
        if (!amt || amt < 500) {
          showBuyerBanner('Minimum deposit amount is ₦500. Please enter ₦500 or higher.', true);
          return;
        }
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Processing Deposit...';
        }
        try {
          var res = await fetch('/api/v1/wallet/fund', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              partyId: '${wallet?.partyId || ""}',
              amount: amt,
              currency: 'NGN',
              paymentMethod: method,
              idempotencyKey: 'bfnd_' + Date.now()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Wallet funding failed');
          closeBuyerFundWalletModal();
          showBuyerBanner(payload.message || ('Wallet successfully funded with ₦' + amt.toLocaleString() + '. Reloading...'), false);
          setTimeout(function() { window.location.href = '/buyer-workspace?tab=wallet'; }, 500);
        } catch (err) {
          showBuyerBanner(err.message || 'Unable to fund wallet.', true);
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Confirm Deposit';
          }
        }
      }

      async function submitBuyerWithdrawal(e) {
        e.preventDefault();
        var amount = parseFloat(document.getElementById('bw-amount').value);
        var bankCode = document.getElementById('bw-bank').value;
        var acctNumber = document.getElementById('bw-acct-num').value;
        var acctName = document.getElementById('bw-acct-name').value;
        var btn = document.getElementById('btn-submit-buyer-withdraw');
        if (!amount || amount <= 0) return;
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Processing...';
        }
        try {
          var res = await fetch('/api/v1/settlements/wallet/withdraw', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              partyId: buyerPartyId,
              amount: amount,
              currency: 'NGN',
              destinationAccount: {
                bankCode: bankCode,
                accountNumber: acctNumber,
                accountName: acctName
              },
              idempotencyKey: 'bwd_' + Date.now()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Withdrawal request failed');
          closeBuyerWithdrawModal();
          showBuyerBanner('Withdrawal of ₦' + amount.toLocaleString() + ' initiated. Reloading...', false);
          setTimeout(function() { window.location.href = '/buyer-workspace?tab=wallet'; }, 500);
        } catch (err) {
          showBuyerBanner(err.message || 'Unable to submit withdrawal.', true);
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Submit Withdrawal';
          }
        }
      }

      async function handleBuyerCheckout(listingId, minQty, maxQty, btn) {
        var qtyInput = document.getElementById('buyer-qty-' + listingId);
        var qty = qtyInput ? parseFloat(qtyInput.value) : minQty;
        if (!Number.isFinite(qty) || qty <= 0) {
          showBuyerBanner('Please enter a valid positive quantity (MT).', true);
          return;
        }
        if (qty < minQty) {
          showBuyerBanner('Minimum order quantity for this listing is ' + minQty + ' MT.', true);
          return;
        }
        if (qty > maxQty) {
          showBuyerBanner('Requested quantity (' + qty + ' MT) exceeds available stock (' + maxQty + ' MT).', true);
          return;
        }
        btn.disabled = true;
        var origText = btn.textContent;
        btn.textContent = 'Processing...';
        try {
          var res = await fetch('/api/v1/buyer/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ listingId: listingId, quantityMt: qty })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Checkout failed');
          var orderId = payload.order && payload.order.orderId;
          showBuyerBanner('Order <strong>' + (payload.order ? payload.order.orderNumber : '') + '</strong> created! <a href="/checkout/' + orderId + '" style="text-decoration:underline;font-weight:700;">Proceed to Payment Checkout</a> or <a href="/orders/' + orderId + '" style="text-decoration:underline;">View Order</a>.', false);
          setTimeout(function() {
            if (orderId) window.location.href = '/checkout/' + orderId;
          }, 900);
        } catch (err) {
          showBuyerBanner(err.message || 'Unable to place order.', true);
          btn.disabled = false;
          btn.textContent = origText;
        }
      }

      function dismissBuyerNotifPrompt() {
        var el = document.getElementById('buyer-notif-prompt');
        if (el) el.style.display = 'none';
      }

      function enableBuyerNotifications() {
        if ('Notification' in window) {
          Notification.requestPermission().then(function() {
            dismissBuyerNotifPrompt();
            showBuyerBanner('Order and wallet notifications enabled.', false);
          });
        } else {
          dismissBuyerNotifPrompt();
        }
      }

      function showStaffBanner(msg, isError) {
        var el = document.getElementById('staff-action-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#FEF2F2' : '#ECFDF5';
        el.style.color = isError ? '#991B1B' : '#065F46';
        el.style.border = isError ? '1px solid #F87171' : '1px solid #34D399';
        el.innerHTML = msg;
        setTimeout(function() { el.style.display = 'none'; }, 6000);
      }

      function openStaffVisitModal() {
        var el = document.getElementById('staff-visit-modal');
        if (el) el.style.display = 'flex';
      }
      function closeStaffVisitModal() {
        var el = document.getElementById('staff-visit-modal');
        if (el) el.style.display = 'none';
      }
      async function submitStaffVisit(e) {
        e.preventDefault();
        var purpose = document.getElementById('sv-purpose').value;
        var farmId = document.getElementById('sv-farm').value;
        var date = document.getElementById('sv-date').value;
        var btn = document.getElementById('btn-save-staff-visit');
        if (btn) { btn.disabled = true; btn.textContent = 'Scheduling...'; }
        try {
          var res = await fetch('/api/v1/field/visits', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ visitPurpose: purpose, farmId: farmId, scheduledDate: date })
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to schedule visit');
          closeStaffVisitModal();
          showStaffBanner('✓ Farm visit successfully scheduled (ID: ' + (data.visitId || data.visit?.visitId || 'vis_new') + ')', false);
        } catch (err) {
          showStaffBanner(err.message || 'Error scheduling visit', true);
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'Schedule Visit'; }
        }
      }

      function openStaffIntakeModal() {
        var el = document.getElementById('staff-intake-modal');
        if (el) el.style.display = 'flex';
      }
      function closeStaffIntakeModal() {
        var el = document.getElementById('staff-intake-modal');
        if (el) el.style.display = 'none';
      }
      async function submitStaffIntake(e) {
        e.preventDefault();
        var commodity = document.getElementById('si-commodity').value;
        var weight = parseFloat(document.getElementById('si-weight').value);
        var moisture = parseFloat(document.getElementById('si-moisture').value);
        var bin = document.getElementById('si-bin').value;
        var btn = document.getElementById('btn-save-staff-intake');
        if (btn) { btn.disabled = true; btn.textContent = 'Recording...'; }
        try {
          var res = await fetch('/api/v1/warehouses/receive', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ commodityCode: commodity, grossWeightKg: weight * 1000, moisturePercentage: moisture, binId: bin })
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to record intake');
          closeStaffIntakeModal();
          showStaffBanner('✓ Commodity intake successfully recorded in ' + bin, false);
        } catch (err) {
          showStaffBanner(err.message || 'Error recording intake', true);
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'Record Intake'; }
        }
      }

      function openStaffQualityModal() {
        var el = document.getElementById('staff-quality-modal');
        if (el) el.style.display = 'flex';
      }
      function closeStaffQualityModal() {
        var el = document.getElementById('staff-quality-modal');
        if (el) el.style.display = 'none';
      }
      async function submitStaffQuality(e) {
        e.preventDefault();
        var lot = document.getElementById('sq-lot').value;
        var moisture = parseFloat(document.getElementById('sq-moisture').value);
        var foreign = parseFloat(document.getElementById('sq-foreign').value);
        var grade = document.getElementById('sq-grade').value;
        var btn = document.getElementById('btn-save-staff-quality');
        if (btn) { btn.disabled = true; btn.textContent = 'Certifying...'; }
        try {
          var res = await fetch('/api/v1/quality/inspections', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ lotId: lot, moistureContent: moisture, foreignMatterPercentage: foreign, gradeDecision: grade })
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to certify batch');
          closeStaffQualityModal();
          showStaffBanner('✓ Quality inspection certified (' + grade + ') for ' + lot, false);
        } catch (err) {
          showStaffBanner(err.message || 'Error recording inspection', true);
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'Certify Batch'; }
        }
      }

      function openStaffPodModal() {
        var el = document.getElementById('staff-pod-modal');
        if (el) el.style.display = 'flex';
      }
      function closeStaffPodModal() {
        var el = document.getElementById('staff-pod-modal');
        if (el) el.style.display = 'none';
      }
      async function submitStaffPod(e) {
        e.preventDefault();
        var waybill = document.getElementById('spod-waybill').value;
        var recipient = document.getElementById('spod-recipient').value;
        var cond = document.getElementById('spod-condition').value;
        var btn = document.getElementById('btn-save-staff-pod');
        if (btn) { btn.disabled = true; btn.textContent = 'Submitting...'; }
        try {
          var res = await fetch('/api/v1/logistics/proof-of-delivery', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ waybillNumber: waybill, recipientName: recipient, cargoCondition: cond })
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to submit proof of delivery');
          closeStaffPodModal();
          showStaffBanner('✓ Proof of Delivery confirmed for waybill ' + waybill, false);
        } catch (err) {
          showStaffBanner(err.message || 'Error recording POD', true);
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'Confirm Delivery'; }
        }
      }

      async function clearTopSettlementBatch() {
        if (!confirm('Authorize clearance of pending vendor payout settlements?')) return;
        try {
          var res = await fetch('/api/v1/settlements/clear', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ batchId: 'BAT-' + Date.now() })
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Settlement clearance failed');
          showStaffBanner('✓ Settlement payout batch authorized and cleared successfully.', false);
        } catch (err) {
          showStaffBanner(err.message || 'Failed to clear settlements', true);
        }
      }

      function openStaffTicketModal() {
        var el = document.getElementById('staff-ticket-modal');
        if (el) el.style.display = 'flex';
      }
      function closeStaffTicketModal() {
        var el = document.getElementById('staff-ticket-modal');
        if (el) el.style.display = 'none';
      }
      async function submitStaffTicket(e) {
        e.preventDefault();
        var subject = document.getElementById('st-subject').value;
        var category = document.getElementById('st-category').value;
        var priority = document.getElementById('st-priority').value;
        var desc = document.getElementById('st-desc').value;
        var btn = document.getElementById('btn-save-staff-ticket');
        if (btn) { btn.disabled = true; btn.textContent = 'Creating...'; }
        try {
          var res = await fetch('/api/v1/support/tickets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subject: subject, category: category, priority: priority, description: desc })
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to create support ticket');
          closeStaffTicketModal();
          showStaffBanner('✓ Support ticket ' + (data.ticketId || 'TCK-NEW') + ' created successfully.', false);
        } catch (err) {
          showStaffBanner(err.message || 'Error creating ticket', true);
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = 'Create Case'; }
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Personal Account Dashboard',
    description: 'Personal Account Workspace',
    activeNavId: resolvedNavId,
    user: {
      ...userContext,
      accountType: 'PERSONAL'
    },
    content
  });
}

export const renderPersonalDashboard = renderBuyerDashboard;
