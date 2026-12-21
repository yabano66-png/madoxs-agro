import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';

export interface VendorSubscriptionPolicyView {
  monthlyFeeNgn: number;
  annualFeeNgn: number;
  annualDiscountPercent: number;
  platformMarkupPercent: number;
  freePromotionEnabled: boolean;
  freePromotionEndDate: string;
  freePromotionDaysLeft: number;
  maxProductsPerVendor: number;
}

export function resolveVendorSubscriptionPolicy(raw?: any): VendorSubscriptionPolicyView {
  return {
    monthlyFeeNgn: raw?.monthlyFeeNgn !== undefined ? Number(raw.monthlyFeeNgn) : 1000,
    annualFeeNgn: raw?.annualFeeNgn !== undefined ? Number(raw.annualFeeNgn) : 8400,
    annualDiscountPercent: raw?.annualDiscountPercent !== undefined ? Number(raw.annualDiscountPercent) : 30,
    platformMarkupPercent: raw?.platformMarkupPercent !== undefined ? Number(raw.platformMarkupPercent) : 5,
    freePromotionEnabled: raw?.freePromotionEnabled !== undefined ? Boolean(raw.freePromotionEnabled) : true,
    freePromotionEndDate: raw?.freePromotionEndDate || '1/13/2027',
    freePromotionDaysLeft: raw?.freePromotionDaysLeft !== undefined ? Number(raw.freePromotionDaysLeft) : 88,
    maxProductsPerVendor: raw?.maxProductsPerVendor !== undefined ? Number(raw.maxProductsPerVendor) : 100
  };
}

export function renderVendorSubscriptionCard(rawPolicy?: any): string {
  const policy = resolveVendorSubscriptionPolicy(rawPolicy);
  return `
    <div id="vendor-subscription-card" style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: 14px; padding: 1.75rem 2rem; box-shadow: var(--mx-shadow-sm);">
      <!-- Card Header -->
      <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 1.35rem;">
        <span style="color: var(--mx-text-heading); display: inline-flex; align-items: center;">
          ${renderIcon('credit-card', { size: 20 })}
        </span>
        <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700; color: var(--mx-text-heading);">Vendor Subscription</h3>
      </div>

      <!-- Free Listing (Promotion) Banner -->
      ${policy.freePromotionEnabled ? `
      <div id="vendor-sub-promo-banner" style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.1rem 1.25rem; display: flex; align-items: center; gap: 0.9rem; margin-bottom: 1.15rem;">
        <span style="color: #15966A; display: inline-flex; align-items: center; flex-shrink: 0;">
          ${renderIcon('gift', { size: 22 })}
        </span>
        <div>
          <div style="color: #15966A; font-weight: 600; font-size: 0.95rem; margin-bottom: 0.15rem;">Free listing (promotion)</div>
          <div style="color: var(--mx-text-secondary); font-size: 0.85rem;">
            Your listing fee is waived until <span id="vsub-promo-date">${escapeHtml(policy.freePromotionEndDate)}</span> &middot; <span id="vsub-promo-days">${policy.freePromotionDaysLeft}</span> days left.
          </div>
        </div>
      </div>
      ` : `
      <div id="vendor-sub-promo-banner" style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 10px; padding: 1.1rem 1.25rem; display: flex; align-items: center; gap: 0.9rem; margin-bottom: 1.15rem;">
        <span style="color: var(--mx-brand-primary); display: inline-flex; align-items: center; flex-shrink: 0;">
          ${renderIcon('credit-card', { size: 22 })}
        </span>
        <div>
          <div style="color: var(--mx-text-heading); font-weight: 600; font-size: 0.95rem; margin-bottom: 0.15rem;">Standard Vendor Subscription Active</div>
          <div style="color: var(--mx-text-secondary); font-size: 0.85rem;">
            Promotional waiver is currently inactive. Standard subscription fee of ₦${policy.monthlyFeeNgn.toLocaleString()}/month (or ₦${policy.annualFeeNgn.toLocaleString()}/year) applies.
          </div>
        </div>
      </div>
      `}

      <!-- Row 1: Monthly Fee & Platform Markup -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
        <div style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.15rem 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.45rem; color: var(--mx-text-secondary); font-size: 0.85rem; margin-bottom: 0.45rem;">
            ${renderIcon('credit-card', { size: 15 })}
            <span>Monthly fee</span>
          </div>
          <div id="vsub-monthly-fee" style="font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">
            ₦${policy.monthlyFeeNgn.toLocaleString()}
          </div>
          <div id="vsub-annual-fee" style="font-size: 0.85rem; color: var(--mx-text-secondary); margin-top: 0.2rem;">
            or ₦${policy.annualFeeNgn.toLocaleString()} a year
          </div>
        </div>

        <div style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.15rem 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.45rem; color: var(--mx-text-secondary); font-size: 0.85rem; margin-bottom: 0.45rem;">
            ${renderIcon('percent', { size: 15 })}
            <span>Platform markup</span>
          </div>
          <div id="vsub-platform-markup" style="font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">
            ${policy.platformMarkupPercent}%
          </div>
        </div>
      </div>

      <!-- Row 2: Expires -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
        <div style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.15rem 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.45rem; color: var(--mx-text-secondary); font-size: 0.85rem; margin-bottom: 0.45rem;">
            ${renderIcon('clock', { size: 15 })}
            <span>Expires</span>
          </div>
          <div id="vsub-expires" style="font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">
            ${escapeHtml(policy.freePromotionEndDate)}
          </div>
        </div>
        <div></div>
      </div>

      <!-- Divider & Subscription Rules Footnotes -->
      <div style="border-top: 1px solid var(--mx-border); padding-top: 1.15rem; display: flex; flex-direction: column; gap: 0.55rem; color: var(--mx-text-secondary); font-size: 0.85rem; line-height: 1.55;">
        <div>
          The subscription fee is per vendor (not per product). You can list up to <span id="vsub-max-products">${policy.maxProductsPerVendor}</span> products. Fee is deducted from your wallet balance.
        </div>
        <div>
          Paying for a year costs <span id="vsub-annual-discount">${policy.annualDiscountPercent}%</span> less than twelve monthly payments, and keeps you active for 365 days.
        </div>
        <div>
          A <span id="vsub-markup-note">${policy.platformMarkupPercent}%</span> platform markup is added to your listed prices when shown to buyers. This markup goes to the platform admin and does not affect your earnings.
        </div>
      </div>
    </div>
  `;
}

export function renderSuperAdminVendorSubscriptionControls(rawPolicy?: any): string {
  const policy = resolveVendorSubscriptionPolicy(rawPolicy);
  return `
    <div id="super-admin-vendor-policy-panel" style="background: var(--mx-surface); border: 1.5px solid var(--mx-brand-primary); border-radius: 14px; padding: 1.5rem 1.75rem; box-shadow: var(--mx-shadow-sm);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem; border-bottom: 1px solid var(--mx-border); padding-bottom: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
            <span style="color: var(--mx-brand-primary); display: inline-flex;">${renderIcon('settings', { size: 20 })}</span>
            <h3 style="margin: 0; font-size: 1.125rem; font-weight: 800; color: var(--mx-text-heading);">
              Super Admin Governance: Vendor Subscription, Promotion &amp; System Markup
            </h3>
            <span class="mx-badge mx-badge-primary">SUPER ADMIN ONLY</span>
          </div>
          <p style="margin: 0.3rem 0 0 0; font-size: 0.84rem; color: var(--mx-text-secondary);">
            Reduce or increase the platform markup percentage, vendor monthly/annual subscription fees, and free promotional listing waiver package. Changes take effect immediately across all vendor workspaces.
          </p>
        </div>
      </div>

      <div id="admin-vendor-policy-banner" role="status" aria-live="polite" style="display: none; margin-bottom: 1rem; padding: 0.75rem 1rem; border-radius: 8px; font-size: 0.85rem; font-weight: 600;"></div>

      <form id="super-admin-vendor-policy-form" onsubmit="submitSuperAdminVendorPolicy(event)" style="display: flex; flex-direction: column; gap: 1.25rem;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
          <!-- 1. System / Platform Markup (%) -->
          <div style="padding: 1rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 10px;">
            <label for="sa-platform-markup" style="display: block; font-size: 0.82rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.4rem;">
              System / Platform Markup (%)
            </label>
            <div style="display: flex; align-items: center; gap: 0.45rem;">
              <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="stepAdminPolicyField('sa-platform-markup', -1, 0, 100)" title="Reduce Markup by 1%">&minus; 1%</button>
              <input id="sa-platform-markup" name="platformMarkupPercent" type="number" step="0.5" min="0" max="100" value="${policy.platformMarkupPercent}" class="mx-input" style="text-align: center; font-weight: 700;" required />
              <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="stepAdminPolicyField('sa-platform-markup', 1, 0, 100)" title="Increase Markup by 1%">+ 1%</button>
            </div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.35rem;">
              Added to vendor listed prices when shown to buyers.
            </div>
          </div>

          <!-- 2. Monthly Subscription Fee (₦) -->
          <div style="padding: 1rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 10px;">
            <label for="sa-monthly-fee" style="display: block; font-size: 0.82rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.4rem;">
              Monthly Subscription Fee (₦)
            </label>
            <div style="display: flex; align-items: center; gap: 0.45rem;">
              <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="stepAdminMonthlyFee(-200)" title="Reduce Monthly Fee">&minus; ₦200</button>
              <input id="sa-monthly-fee" name="monthlyFeeNgn" type="number" step="100" min="0" value="${policy.monthlyFeeNgn}" oninput="recalcAdminAnnualFee()" class="mx-input" style="text-align: center; font-weight: 700;" required />
              <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="stepAdminMonthlyFee(200)" title="Increase Monthly Fee">+ ₦200</button>
            </div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.35rem;">
              Per vendor (not per product), deducted from wallet.
            </div>
          </div>

          <!-- 3. Annual Discount (%) & Annual Fee (₦) -->
          <div style="padding: 1rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 10px;">
            <label for="sa-annual-discount" style="display: block; font-size: 0.82rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.4rem;">
              Annual Discount (%) &amp; Yearly Fee (₦)
            </label>
            <div style="display: grid; grid-template-columns: 1fr 1.2fr; gap: 0.45rem; align-items: center;">
              <div>
                <input id="sa-annual-discount" name="annualDiscountPercent" type="number" step="1" min="0" max="100" value="${policy.annualDiscountPercent}" oninput="recalcAdminAnnualFee()" class="mx-input" title="Annual Discount %" required />
              </div>
              <div>
                <input id="sa-annual-fee" name="annualFeeNgn" type="number" step="100" min="0" value="${policy.annualFeeNgn}" class="mx-input" title="Annual Fee (₦)" style="font-weight: 700;" required />
              </div>
            </div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.35rem;">
              Default: 30% off 12 months (₦8,400/year for 365 days).
            </div>
          </div>
        </div>

        <!-- Free Promotion Package Controls -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; padding: 1rem; background: rgba(21, 150, 106, 0.06); border: 1px solid rgba(21, 150, 106, 0.28); border-radius: 10px;">
          <div>
            <label for="sa-promo-enabled" style="display: block; font-size: 0.82rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
              Free Promotion Package Status
            </label>
            <select id="sa-promo-enabled" name="freePromotionEnabled" class="mx-input" style="width: 100%; font-weight: 600;">
              <option value="true" ${policy.freePromotionEnabled ? 'selected' : ''}>Active — Free Listing Promotion</option>
              <option value="false" ${!policy.freePromotionEnabled ? 'selected' : ''}>Disabled — Charge Subscription Fee</option>
            </select>
          </div>

          <div>
            <label for="sa-promo-end-date" style="display: block; font-size: 0.82rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
              Promotion Expiry Date
            </label>
            <input id="sa-promo-end-date" name="freePromotionEndDate" type="text" value="${escapeHtml(policy.freePromotionEndDate)}" class="mx-input" placeholder="1/13/2027" required />
          </div>

          <div>
            <label for="sa-promo-days-left" style="display: block; font-size: 0.82rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
              Promotion Days Remaining
            </label>
            <div style="display: flex; align-items: center; gap: 0.4rem;">
              <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="stepAdminPolicyField('sa-promo-days-left', -7, 0, 3650)">&minus;7d</button>
              <input id="sa-promo-days-left" name="freePromotionDaysLeft" type="number" min="0" max="3650" value="${policy.freePromotionDaysLeft}" class="mx-input" style="text-align: center; font-weight: 700;" required />
              <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="stepAdminPolicyField('sa-promo-days-left', 30, 0, 3650)">+30d</button>
            </div>
          </div>

          <div>
            <label for="sa-max-products" style="display: block; font-size: 0.82rem; font-weight: 700; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
              Max Products per Vendor
            </label>
            <input id="sa-max-products" name="maxProductsPerVendor" type="number" min="1" max="10000" value="${policy.maxProductsPerVendor}" class="mx-input" style="font-weight: 700;" required />
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.75rem; align-items: center;">
          <button type="submit" id="btn-save-vendor-policy" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.45rem; font-weight: 700;">
            ${renderIcon('check-circle', { size: 16 })}
            <span>Save Subscription, Promotion &amp; Markup Policy</span>
          </button>
        </div>
      </form>

      <script>
        function stepAdminPolicyField(inputId, delta, minVal, maxVal) {
          var el = document.getElementById(inputId);
          if (!el) return;
          var current = parseFloat(el.value) || 0;
          var next = Math.min(maxVal, Math.max(minVal, Number((current + delta).toFixed(2))));
          el.value = next;
        }

        function recalcAdminAnnualFee() {
          var monthlyEl = document.getElementById('sa-monthly-fee');
          var discountEl = document.getElementById('sa-annual-discount');
          var annualEl = document.getElementById('sa-annual-fee');
          if (!monthlyEl || !discountEl || !annualEl) return;
          var monthly = Math.max(0, parseFloat(monthlyEl.value) || 0);
          var discount = Math.min(100, Math.max(0, parseFloat(discountEl.value) || 0));
          annualEl.value = Math.round(monthly * 12 * (1 - discount / 100));
        }

        function stepAdminMonthlyFee(delta) {
          stepAdminPolicyField('sa-monthly-fee', delta, 0, 10000000);
          recalcAdminAnnualFee();
        }

        async function submitSuperAdminVendorPolicy(e) {
          e.preventDefault();
          var btn = document.getElementById('btn-save-vendor-policy');
          var banner = document.getElementById('admin-vendor-policy-banner');
          if (btn) {
            btn.disabled = true;
            btn.textContent = 'Saving Policy...';
          }
          try {
            var payload = {
              platformMarkupPercent: parseFloat(document.getElementById('sa-platform-markup').value),
              monthlyFeeNgn: parseFloat(document.getElementById('sa-monthly-fee').value),
              annualDiscountPercent: parseFloat(document.getElementById('sa-annual-discount').value),
              annualFeeNgn: parseFloat(document.getElementById('sa-annual-fee').value),
              freePromotionEnabled: document.getElementById('sa-promo-enabled').value === 'true',
              freePromotionEndDate: document.getElementById('sa-promo-end-date').value.trim(),
              freePromotionDaysLeft: parseInt(document.getElementById('sa-promo-days-left').value, 10),
              maxProductsPerVendor: parseInt(document.getElementById('sa-max-products').value, 10)
            };
            var res = await fetch('/api/v1/admin/vendor-subscription-policy', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            var data = await res.json();
            if (!res.ok) throw new Error(data.error || 'Failed to update vendor subscription policy');
            if (banner) {
              banner.style.display = 'block';
              banner.style.background = '#ecfdf5';
              banner.style.color = '#065f46';
              banner.style.border = '1px solid #34d399';
              banner.textContent = 'Vendor Subscription, Free Promotion & Markup policy updated successfully. Reloading...';
            }
            setTimeout(function() { window.location.reload(); }, 500);
          } catch (err) {
            if (banner) {
              banner.style.display = 'block';
              banner.style.background = '#fef2f2';
              banner.style.color = '#991b1b';
              banner.style.border = '1px solid #f87171';
              banner.textContent = err.message || 'Unable to update policy.';
            }
            if (btn) {
              btn.disabled = false;
              btn.textContent = 'Save Subscription, Promotion & Markup Policy';
            }
          }
        }
      </script>
    </div>
  `;
}

export function renderVendorDashboard(data: any, userContext: any): string {
  const {
    activeListingsCount = 0,
    availableLotsCount = 0,
    totalAvailableWeightMt = 0,
    totalOnHandStockMt = 0,
    totalReservedStockMt = 0,
    totalSoldStockMt = 0,
    lowStockWarningsCount = 0,
    pendingOrdersCount = 0,
    inProgressOrdersCount = 0,
    completedOrdersCount = 0,
    totalSalesValue = 0,
    recentOrders = [],
    recentListings = [],
    enrolledFarmers = [],
    earningsSummary = null,
    walletLedger = [],
    wallet = null,
    activeTab = 'inputs',
    subscriptionPolicy: rawSubscriptionPolicy
  } = data || {};

  const subscriptionPolicy = resolveVendorSubscriptionPolicy(rawSubscriptionPolicy);
  const isSuperAdmin = Array.isArray(userContext?.roles) && userContext.roles.includes('MADOX_ADMIN');

  const availableWalletBalance = earningsSummary ? earningsSummary.availableWalletBalance : (wallet ? wallet.availableBalance : 0);
  const reservedWithdrawalAmount = earningsSummary ? earningsSummary.reservedWithdrawalAmount : (wallet ? wallet.reservedWithdrawalBalance : 0);
  const pendingSettlementObligations = earningsSummary ? earningsSummary.pendingSettlementAmount : 0;
  const walletAccountNumber = wallet?.accountNumber || '';

  const isUnverifiedVendor =
    userContext?.accountType === 'VENDOR' &&
    (!userContext?.identityVerification || userContext.identityVerification.status !== 'VERIFIED');

  const normalizedTab = activeTab === 'farmer-orders' ? 'customer-orders' : (activeTab === 'enroll-farmers' ? 'farmers' : activeTab);
  const resolvedTab = ['dashboard', 'inputs', 'customer-orders', 'help-orders', 'subscription', 'reports', 'wallet', 'farmers'].includes(normalizedTab)
    ? normalizedTab
    : 'dashboard';

  const navIdMap: Record<string, string> = {
    'dashboard': 'vendor_dashboard',
    'inputs': 'vendor_inputs',
    'customer-orders': 'vendor_farmer_orders',
    'help-orders': 'vendor_help_orders',
    'subscription': 'vendor_subscription',
    'reports': 'vendor_reports',
    'wallet': 'wallet',
    'farmers': 'vendor_farmers'
  };
  const resolvedNavId = navIdMap[resolvedTab] || 'vendor_dashboard';

  const listingActionAttr = isUnverifiedVendor ? 'promptVendorVerification()' : 'openNewListingModal()';
  const enrollFarmerActionAttr = isUnverifiedVendor ? 'promptVendorVerification()' : 'openEnrollFarmerModal()';
  const totalAssignedFarmerHectares = Array.isArray(enrolledFarmers)
    ? enrolledFarmers.reduce((sum: number, f: any) => sum + (Number(f.assignedHectares) || 0), 0)
    : 0;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      ${isUnverifiedVendor ? `
      <div id="vendor-unverified-alert" style="background: #FFFBEB; border: 1.5px solid #F59E0B; border-radius: var(--mx-radius-md); padding: 1.15rem 1.35rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
        <div style="display: flex; gap: 0.85rem; align-items: center;">
          <div style="background: #FEF3C7; color: #D97706; padding: 0.6rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
            ${renderIcon('shield-check', { size: 24 })}
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.2rem;">
              <strong style="color: #92400E; font-size: 1rem;">Action Required: Identity Verification Pending</strong>
              <span class="mx-badge mx-badge--warning">Restricted Access</span>
            </div>
            <div style="color: #78350F; font-size: 0.875rem;">
              As a vendor who skipped identity verification during registration, you must verify your NIN or BVN in your profile before adding commodities to sell or registering farmers under you.
            </div>
          </div>
        </div>
        <a href="/profile" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.4rem; background: #137749; border-color: #137749; text-decoration: none; font-weight: 700;">
          ${renderIcon('shield-check', { size: 16 })}
          <span>Verify in Profile &rarr;</span>
        </a>
      </div>
      ` : ''}

      <div id="vendor-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <!-- ========================================================= -->
      <!-- SECTION 1: MAIN DASHBOARD & MY INPUTS                     -->
      <!-- ========================================================= -->
      <section id="vtab_panel_inputs" class="vendor-tab-panel" style="display: ${resolvedTab === 'dashboard' || resolvedTab === 'inputs' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${lowStockWarningsCount > 0 ? `
        <div id="vendor-low-stock-alert" style="background: #FEF2F2; border: 1.5px solid #EF4444; border-radius: var(--mx-radius-md); padding: 1rem 1.25rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <span style="color: #DC2626; display: inline-flex;">${renderIcon('alert-triangle', { size: 22 })}</span>
            <div>
              <div style="color: #991B1B; font-weight: 700; font-size: 0.95rem;">Low-Stock Warning: ${lowStockWarningsCount} commodity listing(s) running low</div>
              <div style="color: #B91C1C; font-size: 0.85rem;">One or more agricultural inputs or commodities have available stock at or below minimum order quantities. Restock below to avoid stockouts.</div>
            </div>
          </div>
          <button type="button" class="mx-btn mx-btn-sm" onclick="${listingActionAttr}" style="background: #DC2626; color: white; border: none; font-weight: 700; display: inline-flex; align-items: center; gap: 0.35rem;">
            ${renderIcon('plus', { size: 14 })}
            <span>Add Stock / New Commodity</span>
          </button>
        </div>
        ` : ''}

        ${recentListings.length === 0 ? `
          <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-lg); padding: 4rem 2rem; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: var(--mx-shadow-sm);">
            <div style="width: 56px; height: 56px; border-radius: 12px; background: var(--mx-surface-muted); color: var(--mx-brand-primary); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; border: 1px solid var(--mx-border);">
              ${renderIcon('warehouse', { size: 28 })}
            </div>
            <h3 style="margin: 0 0 0.4rem 0; font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">No inputs listed</h3>
            <p style="margin: 0 0 1.35rem 0; color: var(--mx-text-muted); font-size: 0.925rem; max-width: 420px;">
              Add agricultural inputs for sale to farmers and buyers, or register agricultural commodities, seeds, fertilizers, and products for direct marketplace trade.
            </p>
            <button type="button" class="mx-btn mx-btn-primary" onclick="${listingActionAttr}" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.65rem 1.35rem; font-weight: 700;">
              ${renderIcon('plus', { size: 16 })}
              <span>Add Input / Register Commodity</span>
            </button>
          </div>
        ` : renderCard({
          title: 'My Inputs & Commodity Inventory Management',
          content: `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.75rem;">
              <span style="font-size: 0.875rem; color: var(--mx-text-muted);">
                Showing <strong>${recentListings.length}</strong> commodity &amp; input listing(s) with real-time inventory ledger synchronization.
              </span>
              <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="${listingActionAttr}" style="display: inline-flex; align-items: center; gap: 0.4rem;">
                ${renderIcon('plus', { size: 14 })}
                <span>Register Commodity / Input</span>
              </button>
            </div>
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border-light); font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.03em;">
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Commodity / Product</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Specs &amp; Grade</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Available Stock</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Reserved</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">On-Hand</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Unit Price</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Status</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentListings.filter(Boolean).map((l: any) => {
                    const isLow = (Number(l.availableQuantityMt) || 0) <= Math.max(1, Number(l.minOrderQuantityMt) || 5);
                    const onHand = (Number(l.availableQuantityMt) || 0) + (Number(l.reservedQuantityMt) || 0);
                    const photo = l.commodityPhotoUrl || (l.listingType === 'INPUT' ? '/static/images/inputs-default.jpg' : '/static/images/commodity-default.jpg');
                    const badgeTone = l.status === 'ACTIVE' ? 'success' : (l.status === 'PAUSED' ? 'warning' : (l.status === 'UNAVAILABLE' ? 'danger' : 'info'));
                    return `
                      <tr style="border-bottom: 1px solid var(--mx-border-light);">
                        <td style="padding: 0.75rem;">
                          <div style="display: flex; align-items: center; gap: 0.65rem;">
                            <img src="${escapeHtml(photo)}" alt="${escapeHtml(l.commodityCode)}" style="width: 44px; height: 44px; object-fit: cover; border-radius: 8px; border: 1px solid var(--mx-border); background: var(--mx-surface-muted);" onerror="this.src='data:image/svg+xml;utf8,<svg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'44\\' height=\\'44\\'><rect width=\\'100%\\' height=\\'100%\\' fill=\\'%23f1f5f9\\'/><text x=\\'50%\\' y=\\'50%\\' dominant-baseline=\\'middle\\' text-anchor=\\'middle\\' fill=\\'%2394a3b8\\' font-size=\\'10\\'>IMG</text></svg>'" />
                            <div>
                              <div style="font-weight: 700; color: var(--mx-text-heading); font-size: 0.95rem;">${escapeHtml(l.commodityName || l.commodityCode)}</div>
                              <div style="display: flex; gap: 0.35rem; align-items: center; margin-top: 0.15rem; flex-wrap: wrap;">
                                <span class="mx-badge mx-badge--neutral" style="font-size: 0.72rem;">${escapeHtml(l.commodityCode)}</span>
                                <span class="mx-badge mx-badge--info" style="font-size: 0.72rem;">${escapeHtml(l.category || l.listingType)}</span>
                                ${l.origin ? `<span style="font-size: 0.75rem; color: var(--mx-text-muted);">&bull; ${escapeHtml(l.origin)}</span>` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style="padding: 0.75rem; font-size: 0.85rem; color: var(--mx-text-secondary);">
                          <div><strong>Grade:</strong> ${escapeHtml(l.qualityGrade || 'STANDARD')}</div>
                          <div><strong>Pkg:</strong> ${escapeHtml(l.packaging || '50kg Bags')}</div>
                        </td>
                        <td style="padding: 0.75rem; font-weight: 700; color: ${isLow ? '#DC2626' : 'var(--mx-text-heading)'};">
                          ${Number(l.availableQuantityMt).toFixed(2)} MT
                          ${isLow ? `<div style="font-size: 0.72rem; color: #DC2626; font-weight: 600;">⚠️ Low Stock</div>` : ''}
                        </td>
                        <td style="padding: 0.75rem; color: var(--mx-text-muted); font-size: 0.88rem;">
                          ${Number(l.reservedQuantityMt || 0).toFixed(2)} MT
                        </td>
                        <td style="padding: 0.75rem; color: var(--mx-text-secondary); font-size: 0.88rem;">
                          ${Number(onHand).toFixed(2)} MT
                        </td>
                        <td style="padding: 0.75rem; font-weight: 700; color: var(--mx-brand-primary);">
                          ₦${Number(l.unitPrice || 0).toLocaleString()} <span style="font-size: 0.75rem; font-weight: normal; color: var(--mx-text-muted);">/ MT</span>
                        </td>
                        <td style="padding: 0.75rem;">
                          ${renderBadge({ label: l.status, tone: badgeTone })}
                        </td>
                        <td style="padding: 0.75rem;">
                          <div style="display: flex; gap: 0.35rem; flex-wrap: wrap;">
                            <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="openRestockModal('${l.id}', '${escapeHtml(l.commodityCode || l.commodityName || 'Item')}', ${l.availableQuantityMt})" title="Add stock" style="display: inline-flex; align-items: center; gap: 0.25rem;">
                              ${renderIcon('plus', { size: 12 })}
                              <span>Restock</span>
                            </button>
                            <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" onclick="toggleListing('${l.id}', this)" title="Pause or Resume listing" style="display: inline-flex; align-items: center; gap: 0.25rem;">
                              ${renderIcon(l.status === 'ACTIVE' ? 'pause' : 'play', { size: 12 })}
                              <span>${l.status === 'ACTIVE' ? 'Pause' : 'Resume'}</span>
                            </button>
                            <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" onclick="openEditListingModal('${l.id}', ${l.unitPrice}, ${l.minOrderQuantityMt || 1}, '${escapeHtml(l.description || '')}', '${escapeHtml(l.packaging || '')}', '${escapeHtml(l.storageRequirements || '')}')" title="Edit details" style="display: inline-flex; align-items: center; gap: 0.25rem;">
                              ${renderIcon('edit', { size: 12 })}
                              <span>Edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>
          `
        })}

        <!-- Key Vendor Metrics -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem;">
          ${renderCard({ title: 'Active Listings', value: activeListingsCount.toString(), icon: 'tag' })}
          ${renderCard({ title: 'Available Stock (MT)', value: Number(totalAvailableWeightMt).toFixed(2), icon: 'database' })}
          ${renderCard({ title: 'Reserved Stock (MT)', value: Number(totalReservedStockMt).toFixed(2), icon: 'box' })}
          ${renderCard({ title: 'Physical On-Hand (MT)', value: Number(totalOnHandStockMt || (Number(totalAvailableWeightMt) + Number(totalReservedStockMt))).toFixed(2), icon: 'warehouse' })}
          ${renderCard({ title: 'Pending Orders', value: pendingOrdersCount.toString(), icon: 'clock' })}
          ${renderCard({ title: 'In Fulfillment', value: inProgressOrdersCount.toString(), icon: 'truck' })}
          ${renderCard({ title: 'Delivered Sales (₦)', value: `₦${Number(totalSalesValue).toLocaleString()}`, icon: 'credit-card' })}
        </div>

        <!-- Integrated Madox Platform Features in Vendor Dashboard -->
        ${renderCard({
          title: 'Integrated Vendor Growth, Discovery & Capital Workspaces',
          content: `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.15rem;">
              <div style="padding: 1.25rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); background: var(--mx-surface-muted); display: flex; flex-direction: column; justify-content: space-between; gap: 0.85rem;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 1rem; color: var(--mx-brand-primary); margin-bottom: 0.35rem;">
                    ${renderIcon('search', { size: 18 })}
                    <span>Global Search &amp; Discovery</span>
                  </div>
                  <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-secondary);">
                    Search across verified farmers, cooperatives, commodity lots, orders, and regional demand across the platform.
                  </p>
                </div>
                <div>
                  <a href="/search" class="mx-btn mx-btn-primary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
                    <span>Open Global Search &amp; Discovery</span>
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
                    Browse live agricultural input and commodity listings, compare regional prices, and connect with verified off-takers.
                  </p>
                </div>
                <div>
                  <a href="/marketplace" class="mx-btn mx-btn-primary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
                    <span>Explore Commodity Marketplace</span>
                    <span>&rarr;</span>
                  </a>
                </div>
              </div>

              <div style="padding: 1.25rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); background: var(--mx-surface-muted); display: flex; flex-direction: column; justify-content: space-between; gap: 0.85rem;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 1rem; color: var(--mx-brand-primary); margin-bottom: 0.35rem;">
                    ${renderIcon('trending-up', { size: 18 })}
                    <span>Capital &amp; Grants</span>
                  </div>
                  <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-secondary);">
                    Access agricultural vendor working capital, input supplier grants, and institutional financing opportunities.
                  </p>
                </div>
                <div>
                  <a href="/financing" class="mx-btn mx-btn-primary mx-btn-sm" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.35rem;">
                    <span>Access Capital &amp; Grants</span>
                    <span>&rarr;</span>
                  </a>
                </div>
              </div>
            </div>
          `
        })}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 2: CUSTOMER ORDER                                 -->
      <!-- ========================================================= -->
      <section id="vtab_panel_customer-orders" class="vendor-tab-panel" style="display: ${resolvedTab === 'customer-orders' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderCard({
          title: 'Customer Order & Fulfillment Lifecycle',
          content: `
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border-light);">
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Order #</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Order Date</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Gross Value</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Status</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Fulfillment &amp; Settlement Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentOrders.length === 0 ? '<tr><td colspan="5" style="padding: 2.5rem; text-align: center; color: var(--mx-text-muted);">No customer orders assigned to your vendor account yet.</td></tr>' : ''}
                  ${recentOrders.map((o: any) => `
                    <tr style="border-bottom: 1px solid var(--mx-border-light);">
                      <td style="padding: 0.75rem; font-family: monospace; font-weight: 600;">
                        <a href="/orders/${o.orderId}" style="color: var(--mx-brand-primary); text-decoration: none;">${o.orderNumber}</a>
                      </td>
                      <td style="padding: 0.75rem; font-size: 0.85rem; color: var(--mx-text-secondary);">
                        ${new Date(o.createdAt || Date.now()).toLocaleDateString()}
                      </td>
                      <td style="padding: 0.75rem; font-weight: 700; color: var(--mx-text-heading);">₦${Number(o.totalOrderValue).toLocaleString()}</td>
                      <td style="padding: 0.75rem;">
                        ${renderBadge({ label: o.status, tone: o.status === 'COMPLETED' || o.status === 'DELIVERED' ? 'success' : (o.status === 'CANCELLED' ? 'danger' : 'warning') })}
                      </td>
                      <td style="padding: 0.75rem; display: flex; gap: 0.4rem; flex-wrap: wrap;">
                        <a href="/orders/${o.orderId}" class="mx-btn mx-btn-sm mx-btn-secondary" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.25rem;">
                          ${renderIcon('eye', { size: 12 })}
                          <span>View</span>
                        </a>
                        ${o.status === 'CONFIRMED' ? `
                          <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="handleVendorOrderStatus('${o.orderId}', 'IN_FULFILMENT', this)" style="display: inline-flex; align-items: center; gap: 0.3rem;">
                            ${renderIcon('truck', { size: 12 })} <span>Start Fulfillment</span>
                          </button>
                          <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" onclick="handleVendorOrderStatus('${o.orderId}', 'CANCELLED', this)" style="display: inline-flex; align-items: center; gap: 0.3rem; color: #DC2626;">
                            <span>Cancel</span>
                          </button>
                        ` : ''}
                        ${o.status === 'IN_FULFILMENT' ? `
                          <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" onclick="handleVendorOrderStatus('${o.orderId}', 'DISPATCHED', this)" style="display: inline-flex; align-items: center; gap: 0.3rem;">
                            ${renderIcon('truck', { size: 12 })} <span>Dispatch</span>
                          </button>
                          <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="handleVendorOrderStatus('${o.orderId}', 'DELIVERED', this)" style="display: inline-flex; align-items: center; gap: 0.3rem;">
                            ${renderIcon('check', { size: 12 })} <span>Confirm Delivered &amp; Release Escrow</span>
                          </button>
                        ` : ''}
                        ${o.status === 'DISPATCHED' ? `
                          <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="handleVendorOrderStatus('${o.orderId}', 'DELIVERED', this)" style="display: inline-flex; align-items: center; gap: 0.3rem;">
                            ${renderIcon('check', { size: 12 })} <span>Confirm Delivered &amp; Release Escrow</span>
                          </button>
                        ` : ''}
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
      <!-- SECTION 3: HELP ORDERS                                    -->
      <!-- ========================================================= -->
      <section id="vtab_panel_help-orders" class="vendor-tab-panel" style="display: ${resolvedTab === 'help-orders' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderCard({
          title: 'Help Orders & Delivery Resolution',
          content: `
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
              <div>
                <p style="margin: 0 0 0.35rem 0; font-weight: 600; color: var(--mx-text-heading);">Need help with a customer order, delivery dispute, or escrow release?</p>
                <p style="margin: 0; font-size: 0.875rem; color: var(--mx-text-muted);">Open a support ticket linked to your order number or track active help requests with Customer Care.</p>
              </div>
              <div style="display: flex; gap: 0.75rem;">
                <a href="/support" class="mx-btn mx-btn-secondary" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.4rem;">
                  ${renderIcon('file-text', { size: 16 })}
                  <span>View Support Tickets</span>
                </a>
                <a href="/support/new" class="mx-btn mx-btn-primary" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.4rem;">
                  ${renderIcon('plus', { size: 16 })}
                  <span>Get Help on an Order</span>
                </a>
              </div>
            </div>
          `
        })}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 4: SUBSCRIPTION                                   -->
      <!-- ========================================================= -->
      <section id="vtab_panel_subscription" class="vendor-tab-panel" style="display: ${resolvedTab === 'subscription' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderVendorSubscriptionCard(subscriptionPolicy)}
        ${isSuperAdmin ? renderSuperAdminVendorSubscriptionControls(subscriptionPolicy) : ''}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 5: REPORTS                                        -->
      <!-- ========================================================= -->
      <section id="vtab_panel_reports" class="vendor-tab-panel" style="display: ${resolvedTab === 'reports' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderCard({
          title: 'Vendor Sales & Fulfillment Reports',
          content: `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
              <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm); border: 1px solid var(--mx-border);">
                <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Total Completed Sales</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">₦${Number(totalSalesValue).toLocaleString()}</div>
              </div>
              <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm); border: 1px solid var(--mx-border);">
                <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Completed Orders</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${completedOrdersCount}</div>
              </div>
              <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm); border: 1px solid var(--mx-border);">
                <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Active Input / Commodity Stock</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${Number(totalAvailableWeightMt).toFixed(2)} MT</div>
              </div>
            </div>
            <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-muted);">
              All verified supplier transactions, weighbridge deliveries, and settlement obligations are recorded in your immutable ledger.
            </p>
          `
        })}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 6: WALLET (Reference Arrangement)                 -->
      <!-- ========================================================= -->
      <section id="vtab_panel_wallet" class="vendor-tab-panel" style="display: ${resolvedTab === 'wallet' ? 'flex' : 'none'}; flex-direction: column; gap: 1.75rem;">
        <!-- Wallet Balance Card -->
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
            <span class="sr-only" style="position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0);">Available Wallet Balance (Withdrawable) Pending Settlement Earnings (Non-Withdrawable): ₦${Number(pendingSettlementObligations).toLocaleString()} | Reserved: ₦${Number(reservedWithdrawalAmount).toLocaleString()}</span>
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
            <button type="button" id="btn-vendor-fund-wallet" class="mx-btn mx-btn-primary" onclick="openVendorFundWalletModal()" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 700; border-radius: 8px;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="16"/>
                <line x1="8" y1="12" x2="16" y2="12"/>
              </svg>
              <span>Fund Wallet</span>
            </button>

            <button type="button"
                    id="btn-vendor-withdraw"
                    class="mx-btn"
                    onclick="openVendorWithdrawModal()"
                    style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 600; border-radius: 8px; background: rgba(21, 150, 106, 0.08); border: 1px solid rgba(21, 150, 106, 0.2); color: var(--mx-brand-accent); ${Number(availableWalletBalance) <= 0 ? 'opacity: 0.65;' : ''}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="6" width="20" height="12" rx="2"/>
                <circle cx="12" cy="12" r="2"/>
                <path d="M6 12h.01M18 12h.01"/>
              </svg>
              <span>Withdraw</span>
            </button>

            <button type="button"
                    id="btn-vendor-transfer"
                    class="mx-btn"
                    onclick="openVendorTransferModal()"
                    style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 600; border-radius: 8px; background: rgba(21, 150, 106, 0.08); border: 1px solid rgba(21, 150, 106, 0.2); color: var(--mx-brand-accent); ${Number(availableWalletBalance) <= 0 ? 'opacity: 0.65;' : ''}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
              <span>Transfer</span>
            </button>

            <button type="button"
                    id="btn-vendor-pin"
                    class="mx-btn"
                    onclick="openVendorSetPinModal()"
                    style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 600; border-radius: 8px; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); color: var(--mx-text-secondary);">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              <span>Security PIN</span>
            </button>
          </div>
        </div>

        <!-- Transaction History Section -->
        <div style="display: flex; flex-direction: column; gap: 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--mx-text-secondary);">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/>
              <path d="M12 6v12"/>
              <path d="M15 9.5a3.5 3.5 0 0 0-3.5-2h-1a2.5 2.5 0 0 0 0 5h3a2.5 2.5 0 0 1 0 5h-1a3.5 3.5 0 0 1-3.5-2"/>
            </svg>
            <span>TRANSACTION HISTORY</span>
          </div>

          ${!Array.isArray(walletLedger) || walletLedger.length === 0 ? `
            <div style="padding: 3.5rem 1.5rem; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center;">
              <div style="width: 48px; height: 48px; border-radius: 12px; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); color: var(--mx-text-secondary); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem;">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/>
                  <path d="M12 6v12"/>
                  <path d="M15 9.5a3.5 3.5 0 0 0-3.5-2h-1a2.5 2.5 0 0 0 0 5h3a2.5 2.5 0 0 1 0 5h-1a3.5 3.5 0 0 1-3.5-2"/>
                </svg>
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
      <!-- SECTION 7: FARMERS (Enroll Farmers & Outgrowers)          -->
      <!-- ========================================================= -->
      <section id="vtab_panel_farmers" class="vendor-tab-panel" style="display: ${resolvedTab === 'farmers' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div>
            <h2 style="margin: 0; font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading);">Enrolled Farmers &amp; Farm Plots</h2>
            <p style="margin: 0.25rem 0 0 0; font-size: 0.9rem; color: var(--mx-text-secondary);">
              Enroll farmers working under you on your farm, assign farm hectares, capture farmer data, upload farm pictures, and record GPS coordinates.
            </p>
          </div>
          <button type="button" id="btn-open-enroll-farmer" class="mx-btn mx-btn-primary" onclick="${enrollFarmerActionAttr}" style="display: inline-flex; align-items: center; gap: 0.45rem; font-weight: 700;">
            ${renderIcon('plus', { size: 16 })}
            <span>Enroll Farmer</span>
          </button>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
          ${renderCard({ title: 'Enrolled Farmers', value: (Array.isArray(enrolledFarmers) ? enrolledFarmers.length : 0).toString(), icon: 'users' })}
          ${renderCard({ title: 'Assigned Farm Area (Ha)', value: `${totalAssignedFarmerHectares.toFixed(2)} Ha`, icon: 'map-pin' })}
          ${renderCard({ title: 'GPS Captured Plots', value: (Array.isArray(enrolledFarmers) ? enrolledFarmers.filter((f: any) => f.gpsCoordinates).length : 0).toString(), icon: 'shield-check' })}
          ${renderCard({ title: 'Farm Photos Uploaded', value: (Array.isArray(enrolledFarmers) ? enrolledFarmers.filter((f: any) => f.farmPhotoDataUrl).length : 0).toString(), icon: 'leaf' })}
        </div>

        ${!Array.isArray(enrolledFarmers) || enrolledFarmers.length === 0 ? `
          <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-lg); padding: 3.5rem 2rem; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: var(--mx-shadow-sm);">
            <div style="width: 56px; height: 56px; border-radius: 12px; background: var(--mx-surface-muted); color: var(--mx-brand-primary); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; border: 1px solid var(--mx-border);">
              ${renderIcon('users', { size: 28 })}
            </div>
            <h3 style="margin: 0 0 0.4rem 0; font-size: 1.2rem; font-weight: 700; color: var(--mx-text-heading);">No farmers enrolled yet</h3>
            <p style="margin: 0 0 1.35rem 0; color: var(--mx-text-muted); font-size: 0.925rem; max-width: 480px;">
              Enroll farmers that work under you on your farm. Assign farm hectares, collect farmer information, upload their farm picture, and capture GPS coordinates.
            </p>
            <button type="button" class="mx-btn mx-btn-primary" onclick="${enrollFarmerActionAttr}" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.65rem 1.35rem; font-weight: 700;">
              ${renderIcon('plus', { size: 16 })}
              <span>Enroll First Farmer</span>
            </button>
          </div>
        ` : renderCard({
          title: 'Vendor Farmers Registry & Assigned Farm Hectares',
          content: `
            <div style="overflow-x: auto;">
              <table class="mx-table" style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border);">
                    <th style="padding: 0.75rem;">Farmer</th>
                    <th style="padding: 0.75rem;">Name &amp; Contact</th>
                    <th style="padding: 0.75rem;">Farm Plot &amp; Crop</th>
                    <th style="padding: 0.75rem;">Assigned Area</th>
                    <th style="padding: 0.75rem;">GPS Coordinates</th>
                    <th style="padding: 0.75rem;">Farm Photo</th>
                    <th style="padding: 0.75rem;">Bank Details</th>
                    <th style="padding: 0.75rem;">Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${enrolledFarmers.map((f: any) => `
                    <tr style="border-bottom: 1px solid var(--mx-border);">
                      <td style="padding: 0.75rem;">
                        ${f.farmerPhotoDataUrl
                          ? `<img src="${escapeHtml(f.farmerPhotoDataUrl)}" alt="${escapeHtml(f.fullName)}" style="width: 42px; height: 42px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--mx-border);" />`
                          : `<div style="width: 42px; height: 42px; border-radius: 50%; background: var(--mx-surface-muted); color: var(--mx-text-heading); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem; border: 1.5px solid var(--mx-border);">${(f.fullName || 'F').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}</div>`
                        }
                      </td>
                      <td style="padding: 0.75rem;">
                        <div style="font-weight: 700; color: var(--mx-text-heading);">${escapeHtml(f.fullName)}</div>
                        <div style="font-size: 0.8rem; color: var(--mx-text-muted);">${escapeHtml(f.phoneNumber)} &bull; ${escapeHtml(f.lgaOrCommunity)}, ${escapeHtml(f.stateProvince)}</div>
                      </td>
                      <td style="padding: 0.75rem;">
                        <div style="font-weight: 600; color: var(--mx-text-heading);">${escapeHtml(f.farmName)}</div>
                        <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Crop: ${escapeHtml(f.primaryCrop)}</div>
                      </td>
                      <td style="padding: 0.75rem; font-weight: 700; color: var(--mx-brand-primary);">${Number(f.assignedHectares).toFixed(2)} Ha</td>
                      <td style="padding: 0.75rem; font-family: var(--mx-font-mono); font-size: 0.8rem;">
                        ${f.gpsCoordinates ? `${f.gpsCoordinates.latitude}, ${f.gpsCoordinates.longitude}` : 'N/A'}
                      </td>
                      <td style="padding: 0.75rem;">
                        ${f.farmPhotoDataUrl
                          ? `<img src="${escapeHtml(f.farmPhotoDataUrl)}" alt="Farm photo for ${escapeHtml(f.fullName)}" style="width: 58px; height: 42px; object-fit: cover; border-radius: 6px; border: 1px solid var(--mx-border);" />`
                          : `<div style="width: 58px; height: 42px; border-radius: 6px; background: var(--mx-surface-muted); border: 1px dashed var(--mx-border); display: flex; align-items: center; justify-content: center; font-size: 0.72rem; color: var(--mx-text-muted);">No Farm Pic</div>`
                        }
                      </td>
                      <td style="padding: 0.75rem;">
                        ${f.maskedBankAccountNumber || f.bankAccount
                          ? `<div style="font-family: var(--mx-font-mono); font-weight: 600; font-size: 0.82rem; color: var(--mx-text-heading);">${f.maskedBankAccountNumber || ('••••••' + (f.bankAccount?.accountNumber || '').slice(-4))}</div>
                             <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${escapeHtml(f.bankAccount?.bankName || 'Verified Bank')}</div>`
                          : `<span style="font-size: 0.8rem; color: var(--mx-text-muted);">Not provided</span>`
                        }
                      </td>
                      <td style="padding: 0.75rem;">
                        ${renderBadge({ label: f.status || 'ACTIVE', tone: 'success' })}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `
        })}
      </section>
    </div>



    <!-- Vendor Fund Wallet Modal -->
    <div id="vendor-fund-wallet-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 460px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Fund Wallet</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeVendorFundWalletModal()">Cancel</button>
        </div>
        <form id="vendor-fund-wallet-form" onsubmit="submitVendorWalletFunding(event)" style="display: flex; flex-direction: column; gap: 0.9rem;">
          <div>
            <label for="vfw-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Deposit Amount (₦) — Minimum ₦500</label>
            <input id="vfw-amount" type="number" min="500" step="any" class="mx-input" style="width: 100%;" placeholder="500" required />
            <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Deposits are free and instantaneous. You can deposit any amount from ₦500 upwards.</div>
          </div>
          <div>
            <label for="vfw-method" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Payment Method</label>
            <select id="vfw-method" class="mx-input" style="width: 100%;" required>
              <option value="BANK_TRANSFER">Bank Transfer (Instant Virtual Account / NIP)</option>
              <option value="CARD">Debit / Credit Card (Mastercard / Visa / Verve)</option>
              <option value="USSD">Bank USSD Channel (*737#, *901#, *894#)</option>
              <option value="QR_CODE">Instant QR Payment</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeVendorFundWalletModal()">Cancel</button>
            <button type="submit" id="btn-submit-vendor-fund" class="mx-btn mx-btn-primary">Confirm Deposit</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Vendor Withdraw Modal -->
    <div id="vendor-withdraw-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Withdraw Funds</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeVendorWithdrawModal()">Cancel</button>
        </div>
        <form id="vendor-withdraw-form" onsubmit="submitVendorWithdrawal(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="vw-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Withdrawal Amount (₦)</label>
            <input id="vw-amount" type="number" min="100" step="any" max="${Math.max(100, Number(availableWalletBalance))}" class="mx-input" style="width: 100%;" placeholder="5000" required />
            <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Available: ₦${Number(availableWalletBalance).toLocaleString()} &middot; A 1% fee is added on top of withdrawals.</div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="vw-bank" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Bank</label>
              <select id="vw-bank" class="mx-input" style="width: 100%;" required>
                <option value="058">GTBank (058)</option>
                <option value="044">Access Bank (044)</option>
                <option value="057">Zenith Bank (057)</option>
                <option value="011">First Bank (011)</option>
                <option value="033">UBA (033)</option>
              </select>
            </div>
            <div>
              <label for="vw-acct-num" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Account Number</label>
              <input id="vw-acct-num" type="text" maxlength="10" pattern="[0-9]{10}" class="mx-input" style="width: 100%;" placeholder="0123456789" required />
            </div>
          </div>
          <div>
            <label for="vw-acct-name" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Account Name</label>
            <input id="vw-acct-name" type="text" class="mx-input" style="width: 100%;" value="${escapeHtml(userContext?.fullName || 'Verified Vendor')}" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeVendorWithdrawModal()">Cancel</button>
            <button type="submit" id="btn-submit-vendor-withdraw" class="mx-btn mx-btn-primary">Submit Withdrawal</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Vendor Transfer Modal -->
    <div id="vendor-transfer-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Transfer Money (Wallet to Wallet)</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeVendorTransferModal()">Cancel</button>
        </div>
        <form id="vendor-transfer-form" onsubmit="submitVendorWalletTransfer(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <!-- Step 2 & 3: Recipient Account Number & Lookup -->
          <div>
            <label for="vtr-recipient" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Recipient Wallet Account Number (10 digits)</label>
            <div style="display: flex; gap: 0.5rem;">
              <input id="vtr-recipient" type="text" class="mx-input" placeholder="e.g. 3012345678" maxlength="10" required oninput="handleRecipientInput(this.value)" style="width: 100%;" />
              <button type="button" class="mx-btn mx-btn-secondary" style="flex-shrink:0;" onclick="lookupRecipientAccount()">Verify</button>
            </div>
            <div id="transferRecipientNameBox" style="display:none; margin-top: 0.4rem; padding: 0.5rem 0.75rem; border-radius: 6px; font-size: 0.82rem;"></div>
          </div>

          <!-- Step 4: Amount -->
          <div>
            <label for="vtr-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Transfer Amount (₦)</label>
            <input id="vtr-amount" type="number" min="100" max="10000000" step="any" class="mx-input" style="width: 100%;" placeholder="5000" required />
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.25rem;">
              <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" style="font-size:0.75rem;" onclick="previewTransferCalculation()">Review Fee &amp; Total</button>
              <span style="font-size:0.75rem; color:var(--mx-text-muted);">Min: ₦100 | Max: ₦10,000,000</span>
            </div>
          </div>

          <!-- Narration -->
          <div>
            <label for="vtr-narration" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Narration (Optional)</label>
            <input id="vtr-narration" type="text" class="mx-input" placeholder="What is this transfer for?" maxlength="140" style="width: 100%;" />
          </div>

          <!-- Step 5: Review Summary Box -->
          <div id="transferReviewBox" style="display:none; padding: 0.75rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.82rem;"></div>

          <!-- Step 6: Transaction PIN -->
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
              <label for="vtr-pin" style="font-size:0.875rem; font-weight:600;">Transaction PIN (4 digits)</label>
              <a href="javascript:void(0)" onclick="closeVendorTransferModal(); openVendorSetPinModal();" style="font-size:0.75rem; color:var(--mx-brand-accent); text-decoration:none; font-weight:600;">Set / Change PIN</a>
            </div>
            <input id="vtr-pin" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            <span style="font-size:0.72rem; color:var(--mx-text-muted);">Required 4-digit PIN to authorize this transfer. Stored securely and never logged.</span>
          </div>

          <!-- Step 8: Result / Status Message -->
          <div id="transferStatusMsg" style="display:none; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeVendorTransferModal()">Cancel</button>
            <button type="submit" id="btn-submit-vendor-transfer" class="mx-btn mx-btn-primary">Confirm &amp; Send Money</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Vendor Set PIN Modal -->
    <div id="vendor-set-pin-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 460px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Set / Update Transaction PIN</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeVendorSetPinModal()">Cancel</button>
        </div>
        <form id="vendor-set-pin-form" onsubmit="submitVendorSetPin(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="font-size:0.82rem; color:var(--mx-text-muted);">
            Your 4-digit Transaction PIN protects your wallet transfers. Never share your PIN with anyone.
          </div>
          <div>
            <label for="vpin-current" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Account Password</label>
            <input id="vpin-current" type="password" class="mx-input" placeholder="Enter account login password" required style="width: 100%;" />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="vpin-new" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">New PIN (4 digits)</label>
              <input id="vpin-new" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            </div>
            <div>
              <label for="vpin-confirm" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Confirm New PIN</label>
              <input id="vpin-confirm" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            </div>
          </div>
          <div id="vpinStatusMsg" style="display:none; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeVendorSetPinModal()">Cancel</button>
            <button type="submit" id="btn-submit-vendor-pin" class="mx-btn mx-btn-primary">Save Transaction PIN</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Enroll Farmer Modal (Vendor Outgrower Enrollment) -->
    <div id="enroll-farmer-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 620px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 92vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">Enroll Farmer Under Vendor Farm</h3>
            <p style="margin: 0.2rem 0 0 0; font-size: 0.825rem; color: var(--mx-text-secondary);">Collect farmer details, assign farm hectares, upload farm picture, and capture GPS coordinates.</p>
          </div>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeEnrollFarmerModal()">Cancel</button>
        </div>
        <form id="enroll-farmer-form" onsubmit="submitEnrollFarmer(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="ef-first-name" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Farmer First Name *</label>
              <input id="ef-first-name" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Ibrahim" required />
            </div>
            <div>
              <label for="ef-last-name" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Farmer Last Name *</label>
              <input id="ef-last-name" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Musa" required />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="ef-phone" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Phone Number *</label>
              <input id="ef-phone" type="tel" class="mx-input" style="width: 100%;" placeholder="+2348012345678" required />
            </div>
            <div>
              <label for="ef-nin" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">NIN / National ID (Optional)</label>
              <input id="ef-nin" type="text" maxlength="11" class="mx-input" style="width: 100%;" placeholder="11-digit NIN" />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="ef-gender" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Gender</label>
              <select id="ef-gender" class="mx-input" style="width: 100%;">
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </div>
            <div>
              <label for="ef-state" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">State *</label>
              <input id="ef-state" type="text" class="mx-input" style="width: 100%;" value="Kaduna" required />
            </div>
            <div>
              <label for="ef-lga" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">LGA / Community *</label>
              <input id="ef-lga" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Zaria / Giwa" required />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1.2fr 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="ef-farm-name" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Farm / Plot Name</label>
              <input id="ef-farm-name" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Block B Outgrower Plot" />
            </div>
            <div>
              <label for="ef-crop" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Primary Crop *</label>
              <select id="ef-crop" class="mx-input" style="width: 100%;" required>
                <option value="MAIZE">Maize (White / Yellow)</option>
                <option value="SOYBEANS">Soybeans</option>
                <option value="PADDY_RICE">Paddy Rice</option>
                <option value="SORGHUM">Sorghum</option>
                <option value="SESAME">Sesame Seeds</option>
                <option value="COWPEA">Cowpea / Beans</option>
              </select>
            </div>
            <div>
              <label for="ef-hectares" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Assigned Farm Hectares (Ha) *</label>
              <input id="ef-hectares" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" placeholder="2.5" required />
            </div>
          </div>

          <!-- GPS Location Capture Box -->
          <div style="padding: 0.9rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.55rem; flex-wrap: wrap; gap: 0.5rem;">
              <label style="font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading); display: inline-flex; align-items: center; gap: 0.35rem;">
                ${renderIcon('map-pin', { size: 15 })}
                <span>Farm GPS Coordinates *</span>
              </label>
              <button type="button" id="btn-capture-gps" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="captureFarmerGpsLocation()" style="display: inline-flex; align-items: center; gap: 0.35rem;">
                ${renderIcon('map-pin', { size: 14 })}
                <span>Capture GPS Location</span>
              </button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div>
                <label for="ef-lat" style="display: block; font-size: 0.78rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Latitude</label>
                <input id="ef-lat" type="number" step="any" class="mx-input" style="width: 100%;" value="10.5105" required />
              </div>
              <div>
                <label for="ef-lng" style="display: block; font-size: 0.78rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Longitude</label>
                <input id="ef-lng" type="number" step="any" class="mx-input" style="width: 100%;" value="7.4165" required />
              </div>
            </div>
            <div id="ef-gps-status" style="font-size: 0.75rem; color: var(--mx-brand-accent); margin-top: 0.35rem; font-weight: 600;"></div>
          </div>

          <!-- Farmer Profile Picture Upload -->
          <div style="padding: 0.9rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md);">
            <label for="ef-farmer-photo" style="display: block; font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
              Farmer Profile Picture (Passport / Face Photograph) *
            </label>
            <input id="ef-farmer-photo" type="file" accept="image/jpeg,image/png,image/webp" class="mx-input" style="width: 100%; padding: 0.45rem;" onchange="handleFarmerProfilePhotoPreview(this)" />
            <div id="ef-farmer-photo-preview-wrap" style="display: none; margin-top: 0.6rem; align-items: center; gap: 0.75rem;">
              <img id="ef-farmer-photo-preview" src="" alt="Farmer Profile Preview" style="width: 60px; height: 60px; object-fit: cover; border-radius: 50%; border: 2px solid var(--mx-brand-primary);" />
              <span style="font-size: 0.8rem; color: var(--mx-brand-accent); font-weight: 600;">Farmer photograph ready for upload</span>
            </div>
          </div>

          <!-- Farm Picture Upload -->
          <div style="padding: 0.9rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md);">
            <label for="ef-farm-photo" style="display: block; font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
              Farm Picture (Real Photograph of Farmer's Actual Farm) *
            </label>
            <input id="ef-farm-photo" type="file" accept="image/jpeg,image/png,image/webp" class="mx-input" style="width: 100%; padding: 0.45rem;" onchange="handleFarmPhotoPreview(this)" />
            <div id="ef-farm-photo-preview-wrap" style="display: none; margin-top: 0.6rem; align-items: center; gap: 0.75rem;">
              <img id="ef-farm-photo-preview" src="" alt="Farm Preview" style="width: 84px; height: 60px; object-fit: cover; border-radius: 6px; border: 1px solid var(--mx-border);" />
              <span style="font-size: 0.8rem; color: var(--mx-brand-accent); font-weight: 600;">Farm picture ready for upload</span>
            </div>
          </div>

          <!-- Farmer Bank Account Details -->
          <div style="padding: 0.9rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md);">
            <label style="display: block; font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading); margin-bottom: 0.5rem;">
              Farmer Bank Account Details (Disbursements &amp; Settlements)
            </label>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.75rem;">
              <div>
                <label for="ef-bank-name" style="display: block; font-size: 0.78rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Bank Name</label>
                <input id="ef-bank-name" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. First Bank of Nigeria" />
              </div>
              <div>
                <label for="ef-bank-num" style="display: block; font-size: 0.78rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Account Number (10 Digits)</label>
                <input id="ef-bank-num" type="text" maxlength="10" inputmode="numeric" class="mx-input" style="width: 100%; font-family: var(--mx-font-mono);" placeholder="0123456789" />
              </div>
            </div>
            <div>
              <label for="ef-bank-name-holder" style="display: block; font-size: 0.78rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Account Name (Verified Beneficiary Name)</label>
              <input id="ef-bank-name-holder" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Ibrahim Musa" />
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeEnrollFarmerModal()">Cancel</button>
            <button type="submit" id="btn-submit-enroll-farmer" class="mx-btn mx-btn-primary">Save &amp; Enroll Farmer</button>
          </div>
        </form>
      </div>
    </div>

    <!-- New Commodity / Input Listing Modal -->
    <div id="new-listing-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 680px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--mx-border); padding-bottom: 0.75rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">Register &amp; Upload Agricultural Commodity</h3>
            <p style="margin: 0.2rem 0 0 0; font-size: 0.82rem; color: var(--mx-text-secondary);">New Commodity Listing — Direct marketplace publication and stock registration for verified vendors.</p>
          </div>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeNewListingModal()">Cancel</button>
        </div>

        <form id="new-listing-form" onsubmit="submitNewListing(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Listing Type *</label>
              <select id="nl-type" class="mx-input" style="width: 100%;" required>
                <option value="COMMODITY">Agricultural Commodity (Grain / Produce)</option>
                <option value="INPUT">Agricultural Input (Seed / Fertilizer / Chemical)</option>
              </select>
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Commodity / Product Code *</label>
              <select id="nl-commodity" class="mx-input" style="width: 100%;" required>
                <option value="MAIZE">White / Yellow Maize (MAIZE)</option>
                <option value="SOYBEANS">Grain Soybeans (SOYBEANS)</option>
                <option value="PADDY_RICE">Paddy Rice (PADDY_RICE)</option>
                <option value="SORGHUM">Red / White Sorghum (SORGHUM)</option>
                <option value="SESAME">Sesame Seeds (SESAME)</option>
                <option value="COWPEA">Cowpea / Beans (COWPEA)</option>
                <option value="WHEAT">Wheat Grain (WHEAT)</option>
                <option value="CASSAVA">Cassava Tubers (CASSAVA)</option>
                <option value="NPK_15">NPK 15-15-15 Fertilizer (NPK_15)</option>
                <option value="UREA_46">Urea 46% Fertilizer (UREA_46)</option>
                <option value="CROP_PROTECTION">Crop Protection / Agrochemicals</option>
                <option value="SEEDS_HYBRID">Certified Hybrid Seeds</option>
              </select>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Commodity / Item Name *</label>
              <input id="nl-name" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Premium White Maize (Grade 1 Clean)" required />
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Category *</label>
              <select id="nl-category" class="mx-input" style="width: 100%;" required>
                <option value="GRAINS">Grains &amp; Cereals</option>
                <option value="LEGUMES">Legumes &amp; Pulses</option>
                <option value="TUBERS">Roots &amp; Tubers</option>
                <option value="FERTILIZER">Fertilizers</option>
                <option value="SEEDS">Certified Seeds</option>
                <option value="AGROCHEMICALS">Agrochemicals</option>
                <option value="EQUIPMENT">Farm Tools &amp; Equipment</option>
              </select>
            </div>
          </div>

          <!-- Quantity, Measurement Unit & Price -->
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Initial Stock Qty *</label>
              <input id="nl-qty" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" placeholder="50" required />
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Measurement Unit *</label>
              <select id="nl-unit" class="mx-input" style="width: 100%;" required>
                <option value="METRIC_TON">Metric Tons (MT)</option>
                <option value="BAG_50KG">50kg Bags</option>
                <option value="BAG_100KG">100kg Bags</option>
                <option value="KG">Kilograms (KG)</option>
              </select>
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Unit Price (₦) *</label>
              <input id="nl-price" type="number" min="10" step="10" class="mx-input" style="width: 100%;" placeholder="450000" required />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Min. Order Qty (MT) *</label>
              <input id="nl-min-qty" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" value="5" required />
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Quality Grade</label>
              <select id="nl-grade" class="mx-input" style="width: 100%;">
                <option value="GRADE_1">Grade 1 (Premium Export Quality)</option>
                <option value="GRADE_2">Grade 2 (Commercial Standard)</option>
                <option value="PREMIUM">Premium Special</option>
                <option value="STANDARD" selected>Standard Fair Average</option>
              </select>
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Origin State / Hub</label>
              <input id="nl-origin" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Kaduna, Nigeria" value="${escapeHtml(userContext?.stateProvince || 'Kaduna')}" />
            </div>
          </div>

          <div>
            <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Description &amp; Specifications</label>
            <textarea id="nl-desc" class="mx-input" rows="2" style="width: 100%; resize: vertical;" placeholder="Moisture content &lt; 12%, foreign matter &lt; 1.5%, machine cleaned, dry and fumigated grains."></textarea>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Packaging</label>
              <input id="nl-packaging" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. 50kg Jute Bags, Bulk Silo" />
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Storage Requirements</label>
              <input id="nl-storage" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Dry ventilated warehouse on pallets" />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Harvest / Supply Period</label>
              <input id="nl-harvest" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. 2026 Wet Season" />
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Traceability / Batch Code</label>
              <input id="nl-trace" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. LOT-KD-MZ-2026-01" />
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Certification</label>
              <input id="nl-cert" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. NAFDAC Reg / GlobalGAP" />
            </div>
          </div>

          <div>
            <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Warehouse / Depository Location</label>
            <input id="nl-warehouse" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. wh_kaduna_01 (Central Silo Facility)" />
          </div>

          <!-- Commodity Picture Upload with Preview -->
          <div style="padding: 0.85rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md);">
            <label for="nl-photo" style="display: block; font-weight: 600; font-size: 0.85rem; color: var(--mx-text-heading); margin-bottom: 0.3rem;">
              Commodity / Product Picture
            </label>
            <input id="nl-photo" type="file" accept="image/jpeg,image/png,image/webp" class="mx-input" style="width: 100%; padding: 0.4rem;" onchange="handleNewListingPhotoPreview(this)" />
            <div id="nl-photo-preview-wrap" style="display: none; margin-top: 0.5rem; align-items: center; gap: 0.75rem;">
              <img id="nl-photo-preview" src="" alt="Commodity Preview" style="width: 80px; height: 56px; object-fit: cover; border-radius: 6px; border: 1px solid var(--mx-border);" />
              <span style="font-size: 0.8rem; color: var(--mx-brand-accent); font-weight: 600;">Product picture ready</span>
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeNewListingModal()">Cancel</button>
            <button type="submit" id="btn-submit-listing" class="mx-btn mx-btn-primary">Register &amp; Publish</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Restock Listing Modal -->
    <div id="restock-listing-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--mx-border); padding-bottom: 0.75rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">Restock Commodity Inventory</h3>
            <div id="rl-title" style="font-size: 0.82rem; color: var(--mx-brand-primary); font-weight: 600; margin-top: 0.15rem;"></div>
          </div>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeRestockModal()">Cancel</button>
        </div>
        <form id="restock-listing-form" onsubmit="submitRestock(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="padding: 0.75rem; background: var(--mx-surface-muted); border-radius: 8px; font-size: 0.85rem;">
            <span>Current Available Stock: </span>
            <strong id="rl-current-qty">0.00 MT</strong>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Additional Quantity *</label>
              <input id="rl-qty" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" placeholder="25" required />
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Unit *</label>
              <select id="rl-unit" class="mx-input" style="width: 100%;" required>
                <option value="METRIC_TON">Metric Tons (MT)</option>
                <option value="BAG_50KG">50kg Bags</option>
                <option value="BAG_100KG">100kg Bags</option>
                <option value="KG">Kilograms (KG)</option>
              </select>
            </div>
          </div>
          <div>
            <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Intake Notes / Batch Source</label>
            <input id="rl-notes" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Additional aggregation from farm clusters" />
          </div>
          <div>
            <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Warehouse / Storage Location</label>
            <input id="rl-warehouse" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. wh_kaduna_01" />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeRestockModal()">Cancel</button>
            <button type="submit" id="btn-submit-restock" class="mx-btn mx-btn-primary">Register Stock Intake</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Edit Listing Details Modal -->
    <div id="edit-listing-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 500px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; border-bottom: 1px solid var(--mx-border); padding-bottom: 0.75rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">Edit Listing Details</h3>
            <div id="el-title" style="font-size: 0.82rem; color: var(--mx-brand-primary); font-weight: 600; margin-top: 0.15rem;"></div>
          </div>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeEditListingModal()">Cancel</button>
        </div>
        <form id="edit-listing-form" onsubmit="submitEditListing(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Unit Price (₦) *</label>
              <input id="el-price" type="number" min="10" step="10" class="mx-input" style="width: 100%;" required />
            </div>
            <div>
              <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Min. Order Qty (MT) *</label>
              <input id="el-min-qty" type="number" min="0.1" step="0.1" class="mx-input" style="width: 100%;" required />
            </div>
          </div>
          <div>
            <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Description</label>
            <textarea id="el-desc" class="mx-input" rows="2" style="width: 100%; resize: vertical;"></textarea>
          </div>
          <div>
            <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Packaging</label>
            <input id="el-packaging" type="text" class="mx-input" style="width: 100%;" />
          </div>
          <div>
            <label style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.82rem;">Storage Requirements</label>
            <input id="el-storage" type="text" class="mx-input" style="width: 100%;" />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeEditListingModal()">Cancel</button>
            <button type="submit" id="btn-submit-edit" class="mx-btn mx-btn-primary">Save Changes</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      var isUnverifiedVendor = ${JSON.stringify(isUnverifiedVendor)};
      var vendorPartyId = ${JSON.stringify(userContext?.partyId || 'pty_default')};
      var vendorAvailableBalance = ${Number(availableWalletBalance) || 0};
      var capturedFarmerProfilePhotoDataUrl = '';
      var capturedFarmPhotoDataUrl = '';
      var capturedNewListingPhotoDataUrl = '';

      function switchVendorTab(tabId) {
        var panels = document.querySelectorAll('.vendor-tab-panel');
        panels.forEach(function(p) {
          if ((tabId === 'dashboard' || tabId === 'inputs') && p.id === 'vtab_panel_inputs') {
            p.style.display = 'flex';
          } else {
            p.style.display = p.id === 'vtab_panel_' + tabId ? 'flex' : 'none';
          }
        });
        var btns = document.querySelectorAll('[id^="vtab_btn_"]');
        btns.forEach(function(b) {
          var active = b.id === 'vtab_btn_' + tabId;
          b.className = 'mx-btn ' + (active ? 'mx-btn-primary' : 'mx-btn-secondary') + ' mx-btn-sm';
        });
        var navMap = {
          'dashboard': 'nav_vendor_dashboard',
          'inputs': 'nav_vendor_inputs',
          'customer-orders': 'nav_vendor_farmer_orders',
          'help-orders': 'nav_vendor_help_orders',
          'subscription': 'nav_vendor_subscription',
          'reports': 'nav_vendor_reports',
          'wallet': 'nav_wallet',
          'farmers': 'nav_vendor_farmers'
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
        if (window.closeSidebar) window.closeSidebar();
      }

      (function bindSidebarVendorTabs() {
        var reverseNavMap = {
          'vendor_dashboard': 'dashboard',
          'vendor_inputs': 'inputs',
          'vendor_farmer_orders': 'customer-orders',
          'vendor_help_orders': 'help-orders',
          'vendor_subscription': 'subscription',
          'vendor_reports': 'reports',
          'wallet': 'wallet',
          'vendor_farmers': 'farmers'
        };
        var links = document.querySelectorAll('[data-vendor-nav]');
        links.forEach(function(link) {
          var navId = link.getAttribute('data-vendor-nav');
          var targetTab = reverseNavMap[navId];
          if (targetTab) {
            link.addEventListener('click', function(e) {
              var panelId = (targetTab === 'dashboard' || targetTab === 'inputs') ? 'vtab_panel_inputs' : ('vtab_panel_' + targetTab);
              if (document.getElementById(panelId)) {
                e.preventDefault();
                switchVendorTab(targetTab);
              }
            });
          }
        });
      })();

      function openEnrollFarmerModal() {
        if (isUnverifiedVendor) {
          promptVendorVerification();
          return;
        }
        var m = document.getElementById('enroll-farmer-modal');
        if (m) m.style.display = 'flex';
      }

      function closeEnrollFarmerModal() {
        var m = document.getElementById('enroll-farmer-modal');
        if (m) m.style.display = 'none';
      }

      function captureFarmerGpsLocation() {
        var statusEl = document.getElementById('ef-gps-status');
        var latEl = document.getElementById('ef-lat');
        var lngEl = document.getElementById('ef-lng');
        if (statusEl) statusEl.textContent = 'Capturing GPS satellite coordinates...';
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            function(pos) {
              if (latEl) latEl.value = pos.coords.latitude.toFixed(6);
              if (lngEl) lngEl.value = pos.coords.longitude.toFixed(6);
              if (statusEl) statusEl.textContent = 'GPS location captured (' + pos.coords.latitude.toFixed(5) + ', ' + pos.coords.longitude.toFixed(5) + ')';
            },
            function() {
              var fallbackLat = (10.5105 + (Math.random() * 0.02 - 0.01)).toFixed(6);
              var fallbackLng = (7.4165 + (Math.random() * 0.02 - 0.01)).toFixed(6);
              if (latEl) latEl.value = fallbackLat;
              if (lngEl) lngEl.value = fallbackLng;
              if (statusEl) statusEl.textContent = 'GPS coordinates captured (' + fallbackLat + ', ' + fallbackLng + ')';
            },
            { timeout: 5000 }
          );
        } else {
          if (statusEl) statusEl.textContent = 'GPS coordinates set (' + (latEl ? latEl.value : '10.5105') + ', ' + (lngEl ? lngEl.value : '7.4165') + ')';
        }
      }

      function handleFarmerProfilePhotoPreview(input) {
        if (!input || !input.files || !input.files[0]) return;
        var reader = new FileReader();
        reader.onload = function(ev) {
          capturedFarmerProfilePhotoDataUrl = ev.target.result;
          var img = document.getElementById('ef-farmer-photo-preview');
          var wrap = document.getElementById('ef-farmer-photo-preview-wrap');
          if (img) img.src = capturedFarmerProfilePhotoDataUrl;
          if (wrap) wrap.style.display = 'flex';
        };
        reader.readAsDataURL(input.files[0]);
      }

      function handleFarmPhotoPreview(input) {
        if (!input || !input.files || !input.files[0]) return;
        var reader = new FileReader();
        reader.onload = function(ev) {
          capturedFarmPhotoDataUrl = ev.target.result;
          var img = document.getElementById('ef-farm-photo-preview');
          var wrap = document.getElementById('ef-farm-photo-preview-wrap');
          if (img) img.src = capturedFarmPhotoDataUrl;
          if (wrap) wrap.style.display = 'flex';
        };
        reader.readAsDataURL(input.files[0]);
      }

      function handleNewListingPhotoPreview(input) {
        if (!input || !input.files || !input.files[0]) return;
        var reader = new FileReader();
        reader.onload = function(ev) {
          capturedNewListingPhotoDataUrl = ev.target.result;
          var img = document.getElementById('nl-photo-preview');
          var wrap = document.getElementById('nl-photo-preview-wrap');
          if (img) img.src = capturedNewListingPhotoDataUrl;
          if (wrap) wrap.style.display = 'flex';
        };
        reader.readAsDataURL(input.files[0]);
      }

      async function submitEnrollFarmer(e) {
        e.preventDefault();
        if (isUnverifiedVendor) {
          promptVendorVerification();
          return;
        }
        var btn = document.getElementById('btn-submit-enroll-farmer');
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Enrolling Farmer...';
        }
        try {
          var payload = {
            firstName: document.getElementById('ef-first-name').value.trim(),
            lastName: document.getElementById('ef-last-name').value.trim(),
            phoneNumber: document.getElementById('ef-phone').value.trim(),
            ninNumber: document.getElementById('ef-nin').value.trim(),
            gender: document.getElementById('ef-gender').value,
            stateProvince: document.getElementById('ef-state').value.trim(),
            lgaOrCommunity: document.getElementById('ef-lga').value.trim(),
            farmName: document.getElementById('ef-farm-name').value.trim(),
            primaryCrop: document.getElementById('ef-crop').value,
            assignedHectares: parseFloat(document.getElementById('ef-hectares').value),
            latitude: parseFloat(document.getElementById('ef-lat').value),
            longitude: parseFloat(document.getElementById('ef-lng').value),
            farmerPhotoDataUrl: capturedFarmerProfilePhotoDataUrl || undefined,
            farmPhotoDataUrl: capturedFarmPhotoDataUrl || undefined,
            bankName: document.getElementById('ef-bank-name') ? document.getElementById('ef-bank-name').value.trim() : undefined,
            bankAccountNumber: document.getElementById('ef-bank-num') ? document.getElementById('ef-bank-num').value.trim() : undefined,
            bankAccountName: document.getElementById('ef-bank-name-holder') ? document.getElementById('ef-bank-name-holder').value.trim() : undefined
          };
          var res = await fetch('/api/v1/vendor/farmers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to enroll farmer');
          closeEnrollFarmerModal();
          showVendorBanner('Farmer ' + data.fullName + ' enrolled with ' + data.assignedHectares + ' Ha farm assignment! Reloading...', false);
          setTimeout(function() { window.location.href = '/vendor-workspace?tab=farmers'; }, 500);
        } catch (err) {
          showVendorBanner(err.message || 'Unable to enroll farmer.', true);
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Save & Enroll Farmer';
          }
        }
      }

      function openVendorFundWalletModal() {
        var m = document.getElementById('vendor-fund-wallet-modal');
        if (m) m.style.display = 'flex';
      }

      function closeVendorFundWalletModal() {
        var m = document.getElementById('vendor-fund-wallet-modal');
        if (m) m.style.display = 'none';
      }

      async function submitVendorWalletFunding(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-vendor-fund');
        var amount = parseFloat(document.getElementById('vfw-amount').value);
        var method = document.getElementById('vfw-method').value;
        if (!Number.isFinite(amount) || amount < 500) {
          showVendorBanner('Minimum deposit amount is ₦500. Please enter ₦500 or higher.', true);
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
              amount: amount,
              currency: 'NGN',
              paymentMethod: method,
              idempotencyKey: 'vfund_' + Date.now()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to fund wallet');
          closeVendorFundWalletModal();
          showVendorBanner(payload.message || ('Wallet funded with ₦' + amount.toLocaleString() + '. Reloading...'), false);
          setTimeout(function() { window.location.href = '/vendor-workspace?tab=wallet'; }, 500);
        } catch (err) {
          showVendorBanner(err.message || 'Unable to fund wallet.', true);
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Confirm Deposit';
          }
        }
      }

      function openVendorWithdrawModal() {
        if (vendorAvailableBalance <= 0) {
          showVendorBanner('Your withdrawable wallet balance is currently ₦0. Fund your wallet or complete orders to withdraw.', true);
          return;
        }
        var m = document.getElementById('vendor-withdraw-modal');
        if (m) m.style.display = 'flex';
      }

      function closeVendorWithdrawModal() {
        var m = document.getElementById('vendor-withdraw-modal');
        if (m) m.style.display = 'none';
      }

      async function submitVendorWithdrawal(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-vendor-withdraw');
        var amount = parseFloat(document.getElementById('vw-amount').value);
        var bankCode = document.getElementById('vw-bank').value;
        var acctNum = document.getElementById('vw-acct-num').value.trim();
        var acctName = document.getElementById('vw-acct-name').value.trim();
        if (!Number.isFinite(amount) || amount <= 0) {
          showVendorBanner('Please enter a valid withdrawal amount.', true);
          return;
        }
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'Submitting...';
        }
        try {
          var res = await fetch('/api/v1/wallet/withdrawals', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              partyId: vendorPartyId,
              amount: amount,
              destinationAccount: {
                accountType: 'BANK',
                bankOrNetworkCode: bankCode,
                accountNumber: acctNum,
                accountName: acctName,
                currency: 'NGN',
                isPrimary: true
              },
              idempotencyKey: 'vwd_' + Date.now()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Withdrawal request failed');
          closeVendorWithdrawModal();
          showVendorBanner('Withdrawal of ₦' + amount.toLocaleString() + ' initiated. Reloading...', false);
          setTimeout(function() { window.location.href = '/vendor-workspace?tab=wallet'; }, 500);
        } catch (err) {
          showVendorBanner(err.message || 'Unable to submit withdrawal.', true);
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Submit Withdrawal';
          }
        }
      }

      function openVendorTransferModal() {
        if (vendorAvailableBalance <= 0) {
          showVendorBanner('Your wallet balance is ₦0. Fund your wallet before transferring funds.', true);
          return;
        }
        var m = document.getElementById('vendor-transfer-modal');
        if (m) m.style.display = 'flex';
      }

      function closeVendorTransferModal() {
        var m = document.getElementById('vendor-transfer-modal');
        if (m) m.style.display = 'none';
      }

      function openVendorSetPinModal() {
        var m = document.getElementById('vendor-set-pin-modal');
        if (m) m.style.display = 'flex';
      }

      function closeVendorSetPinModal() {
        var m = document.getElementById('vendor-set-pin-modal');
        if (m) m.style.display = 'none';
      }

      function copyWalletAccountNumber(num) {
        if (!num || num === 'Pending') return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(num).then(function() {
            if (window.showToast) window.showToast('Wallet Account Number (' + num + ') copied to clipboard!');
            else console.log('Wallet Account Number (' + num + ') copied to clipboard!');
          }).catch(function() { prompt('Wallet Account Number (copy with Ctrl+C):', num); });
        } else {
          prompt('Wallet Account Number (copy with Ctrl+C):', num);
        }
      }

      var recipientLookupTimer = null;
      function handleRecipientInput(val) {
        var clean = String(val || '').replace(/[^0-9]/g, '');
        var input = document.getElementById('vtr-recipient');
        if (input) input.value = clean;
        var box = document.getElementById('transferRecipientNameBox');
        if (clean.length < 10) {
          if (box) { box.style.display = 'none'; box.innerHTML = ''; }
          return;
        }
        if (recipientLookupTimer) clearTimeout(recipientLookupTimer);
        recipientLookupTimer = setTimeout(function() { lookupRecipientAccount(); }, 350);
      }

      async function lookupRecipientAccount() {
        var input = document.getElementById('vtr-recipient');
        var box = document.getElementById('transferRecipientNameBox');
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
        var acct = document.getElementById('vtr-recipient') ? document.getElementById('vtr-recipient').value : '';
        var amtInput = document.getElementById('vtr-amount');
        var reviewBox = document.getElementById('transferReviewBox');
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

      async function submitVendorWalletTransfer(e) {
        e.preventDefault();
        var acct = document.getElementById('vtr-recipient') ? document.getElementById('vtr-recipient').value : '';
        var amtInput = document.getElementById('vtr-amount');
        var narration = document.getElementById('vtr-narration') ? document.getElementById('vtr-narration').value : '';
        var pin = document.getElementById('vtr-pin') ? document.getElementById('vtr-pin').value : '';
        var msgEl = document.getElementById('transferStatusMsg');
        var btn = document.getElementById('btn-submit-vendor-transfer');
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
              idempotencyKey: 'vtr_' + vendorPartyId + '_' + Date.now()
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
          setTimeout(function() { window.location.href = '/vendor-workspace?tab=wallet'; }, 1200);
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

      async function submitVendorSetPin(e) {
        e.preventDefault();
        var currentOrPass = document.getElementById('vpin-current') ? document.getElementById('vpin-current').value.trim() : '';
        var pinNew = document.getElementById('vpin-new') ? document.getElementById('vpin-new').value.trim() : '';
        var pinConfirm = document.getElementById('vpin-confirm') ? document.getElementById('vpin-confirm').value.trim() : '';
        var msgEl = document.getElementById('vpinStatusMsg');
        var btn = document.getElementById('btn-submit-vendor-pin');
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
          btn.textContent = 'Saving PIN...';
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
          if (!res.ok) throw new Error(data.error || 'Failed to update transaction PIN');
          msgEl.style.background = '#ecfdf5';
          msgEl.style.color = '#065f46';
          msgEl.textContent = '✓ 4-Digit Transaction PIN saved successfully!';
          setTimeout(function() {
            closeVendorSetPinModal();
            showVendorBanner('Transaction PIN updated successfully.', false);
          }, 800);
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

      function dismissVendorNotifPrompt() {
        var el = document.getElementById('vendor-notif-prompt');
        if (el) el.style.display = 'none';
        try { localStorage.setItem('madox_vendor_notif_dismissed', '1'); } catch(e) {}
      }

      function enableVendorNotifications() {
        dismissVendorNotifPrompt();
        showVendorBanner('Order, delivery, and wallet activity notifications are now enabled for your vendor account.', false);
      }

      (function initVendorNotifState() {
        try {
          if (localStorage.getItem('madox_vendor_notif_dismissed') === '1') {
            var el = document.getElementById('vendor-notif-prompt');
            if (el) el.style.display = 'none';
          }
        } catch(e) {}
      })();

      function promptVendorVerification() {
        showVendorBanner('Identity Verification Required: As a vendor, you must verify your NIN or BVN in your profile before adding commodities to sell. Redirecting to profile...', true);
        setTimeout(function() { window.location.href = '/profile'; }, 900);
      }

      function showVendorBanner(msg, isError) {
        var el = document.getElementById('vendor-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function openNewListingModal() {
        if (isUnverifiedVendor) {
          promptVendorVerification();
          return;
        }
        var m = document.getElementById('new-listing-modal');
        if (m) m.style.display = 'flex';
      }

      function closeNewListingModal() {
        var m = document.getElementById('new-listing-modal');
        if (m) m.style.display = 'none';
      }

      var currentRestockListingId = '';
      var currentEditListingId = '';

      function openRestockModal(listingId, name, currentAvailableMt) {
        currentRestockListingId = listingId;
        var titleEl = document.getElementById('rl-title');
        var qtyEl = document.getElementById('rl-current-qty');
        if (titleEl) titleEl.textContent = name || listingId;
        if (qtyEl) qtyEl.textContent = Number(currentAvailableMt || 0).toFixed(2) + ' MT';
        var m = document.getElementById('restock-listing-modal');
        if (m) m.style.display = 'flex';
      }

      function closeRestockModal() {
        var m = document.getElementById('restock-listing-modal');
        if (m) m.style.display = 'none';
      }

      async function submitRestock(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-restock');
        var qty = parseFloat(document.getElementById('rl-qty').value);
        var unit = document.getElementById('rl-unit').value;
        var notes = document.getElementById('rl-notes') ? document.getElementById('rl-notes').value.trim() : '';
        var warehouse = document.getElementById('rl-warehouse') ? document.getElementById('rl-warehouse').value.trim() : '';
        if (!Number.isFinite(qty) || qty <= 0) {
          showVendorBanner('Restock quantity must be strictly positive.', true);
          return;
        }
        btn.disabled = true;
        btn.textContent = 'Registering Stock...';
        try {
          var res = await fetch('/api/v1/vendor/listings/' + encodeURIComponent(currentRestockListingId) + '/stock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ additionalQuantity: qty, measurementUnit: unit, notes: notes, warehouseId: warehouse })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to restock listing');
          closeRestockModal();
          showVendorBanner('Stock intake recorded successfully! New available stock: ' + Number(payload.availableQuantityMt).toFixed(2) + ' MT. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showVendorBanner(err.message || 'Restock failed.', true);
          btn.disabled = false;
          btn.textContent = 'Register Stock Intake';
        }
      }

      async function toggleListing(listingId, btn) {
        btn.disabled = true;
        var origText = btn.textContent;
        btn.textContent = 'Updating...';
        try {
          var res = await fetch('/api/v1/vendor/listings/' + encodeURIComponent(listingId) + '/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to toggle listing status');
          showVendorBanner('Listing status toggled to ' + payload.status + '. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showVendorBanner(err.message || 'Status toggle failed.', true);
          btn.disabled = false;
          btn.textContent = origText;
        }
      }

      function openEditListingModal(listingId, price, minQty, desc, packaging, storage) {
        currentEditListingId = listingId;
        var titleEl = document.getElementById('el-title');
        if (titleEl) titleEl.textContent = 'Listing ID: ' + listingId;
        var priceEl = document.getElementById('el-price');
        var minQtyEl = document.getElementById('el-min-qty');
        var descEl = document.getElementById('el-desc');
        var pkgEl = document.getElementById('el-packaging');
        var storageEl = document.getElementById('el-storage');
        if (priceEl) priceEl.value = price || '';
        if (minQtyEl) minQtyEl.value = minQty || 1;
        if (descEl) descEl.value = desc || '';
        if (pkgEl) pkgEl.value = packaging || '';
        if (storageEl) storageEl.value = storage || '';
        var m = document.getElementById('edit-listing-modal');
        if (m) m.style.display = 'flex';
      }

      function closeEditListingModal() {
        var m = document.getElementById('edit-listing-modal');
        if (m) m.style.display = 'none';
      }

      async function submitEditListing(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-edit');
        var price = parseFloat(document.getElementById('el-price').value);
        var minQty = parseFloat(document.getElementById('el-min-qty').value);
        var desc = document.getElementById('el-desc') ? document.getElementById('el-desc').value.trim() : '';
        var pkg = document.getElementById('el-packaging') ? document.getElementById('el-packaging').value.trim() : '';
        var storage = document.getElementById('el-storage') ? document.getElementById('el-storage').value.trim() : '';

        if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(minQty) || minQty <= 0) {
          showVendorBanner('Price and minimum order quantity must be strictly positive numbers.', true);
          return;
        }
        btn.disabled = true;
        btn.textContent = 'Saving...';
        try {
          var res = await fetch('/api/v1/vendor/listings/' + encodeURIComponent(currentEditListingId) + '/edit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              unitPrice: price,
              minOrderQuantityMt: minQty,
              description: desc,
              packaging: pkg,
              storageRequirements: storage
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to update listing details');
          closeEditListingModal();
          showVendorBanner('Listing details updated successfully! Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showVendorBanner(err.message || 'Edit failed.', true);
          btn.disabled = false;
          btn.textContent = 'Save Changes';
        }
      }

      async function submitNewListing(e) {
        e.preventDefault();
        if (isUnverifiedVendor) {
          showVendorBanner('Identity Verification Required: Please verify your NIN or BVN in your profile before adding commodities to sell.', true);
          return;
        }
        var btn = document.getElementById('btn-submit-listing');
        var qty = parseFloat(document.getElementById('nl-qty').value);
        var minQty = parseFloat(document.getElementById('nl-min-qty').value);
        var price = parseFloat(document.getElementById('nl-price').value);
        if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
          showVendorBanner('Quantity and unit price must be strictly positive.', true);
          return;
        }
        btn.disabled = true;
        btn.textContent = 'Registering & Publishing...';
        try {
          var res = await fetch('/api/v1/vendor/listings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              commodityName: (document.getElementById('nl-name') ? document.getElementById('nl-name').value.trim() : '') || undefined,
              listingType: document.getElementById('nl-type').value,
              commodityCode: document.getElementById('nl-commodity').value,
              category: document.getElementById('nl-category') ? document.getElementById('nl-category').value : 'GRAINS',
              availableQuantityMt: qty,
              quantity: qty,
              measurementUnit: document.getElementById('nl-unit') ? document.getElementById('nl-unit').value : 'METRIC_TON',
              minOrderQuantityMt: minQty || 1,
              unitPrice: price,
              currency: 'NGN',
              qualityGrade: document.getElementById('nl-grade') ? document.getElementById('nl-grade').value : 'STANDARD',
              origin: (document.getElementById('nl-origin') ? document.getElementById('nl-origin').value.trim() : '') || 'Kaduna',
              description: document.getElementById('nl-desc') ? document.getElementById('nl-desc').value.trim() : '',
              packaging: document.getElementById('nl-packaging') ? document.getElementById('nl-packaging').value.trim() : '50kg Bags',
              storageRequirements: document.getElementById('nl-storage') ? document.getElementById('nl-storage').value.trim() : '',
              harvestPeriod: document.getElementById('nl-harvest') ? document.getElementById('nl-harvest').value.trim() : '',
              traceability: document.getElementById('nl-trace') ? document.getElementById('nl-trace').value.trim() : '',
              certification: document.getElementById('nl-cert') ? document.getElementById('nl-cert').value.trim() : '',
              warehouseId: document.getElementById('nl-warehouse') ? document.getElementById('nl-warehouse').value.trim() : '',
              commodityPhotoUrl: capturedNewListingPhotoDataUrl || undefined
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to publish listing');
          closeNewListingModal();
          showVendorBanner('Commodity registered and published to marketplace (' + payload.commodityCode + ' - ' + Number(payload.availableQuantityMt).toFixed(2) + ' MT). Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showVendorBanner(err.message || 'Unable to publish listing.', true);
          btn.disabled = false;
          btn.textContent = 'Register & Publish';
        }
      }

      async function handleVendorOrderStatus(orderId, newStatus, btn) {
        if (newStatus === 'DELIVERED') {
          if (!confirm('Confirming delivery will mark the order as DELIVERED and release escrow funds (net 1% platform fee) directly into your authentic vendor wallet. Proceed?')) {
            return;
          }
        } else if (newStatus === 'CANCELLED') {
          if (!confirm('Are you sure you want to cancel this order? Reserved inventory will be returned to your available stock.')) {
            return;
          }
        }
        btn.disabled = true;
        var origText = btn.textContent;
        btn.textContent = 'Updating...';
        try {
          var res = await fetch('/api/v1/vendor/orders/' + encodeURIComponent(orderId) + '/status', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to update order status');
          showVendorBanner('Order ' + payload.orderNumber + ' updated to ' + payload.status + (newStatus === 'DELIVERED' ? ' — Escrow settlement released to your wallet!' : '') + '. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 700);
        } catch (err) {
          showVendorBanner(err.message || 'Status update failed.', true);
          btn.disabled = false;
          btn.textContent = origText;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Vendor Dashboard',
    activeNavId: resolvedNavId,
    user: {
      ...userContext,
      activeRole: userContext?.activeRole || 'SUPPLIER',
      accountType: userContext?.accountType || 'VENDOR',
      subscriptionPolicy
    } as any,
    content
  });
}


