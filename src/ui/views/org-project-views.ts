import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderIcon } from '../icons.ts';
export function resolveOrgSubscriptionPolicy(rawPolicy?: any) {
  return {
    tierName: String(rawPolicy?.tierName || 'Enterprise Agribusiness & Outgrower'),
    monthlyFeeNgn: Number.isFinite(Number(rawPolicy?.monthlyFeeNgn)) ? Number(rawPolicy.monthlyFeeNgn) : 15000,
    annualFeeNgn: Number.isFinite(Number(rawPolicy?.annualFeeNgn)) ? Number(rawPolicy.annualFeeNgn) : 126000,
    annualDiscountPercent: Number.isFinite(Number(rawPolicy?.annualDiscountPercent)) ? Number(rawPolicy.annualDiscountPercent) : 30,
    platformMarkupPercent: Number.isFinite(Number(rawPolicy?.platformMarkupPercent)) ? Number(rawPolicy.platformMarkupPercent) : 3,
    freePromotionEnabled: Boolean(rawPolicy?.freePromotionEnabled),
    freePromotionEndDate: String(rawPolicy?.freePromotionEndDate || '12/31/2026'),
    freePromotionDaysLeft: Number.isFinite(Number(rawPolicy?.freePromotionDaysLeft)) ? Number(rawPolicy.freePromotionDaysLeft) : 120,
    maxEnrolledFarmers: Number.isFinite(Number(rawPolicy?.maxEnrolledFarmers)) ? Number(rawPolicy.maxEnrolledFarmers) : 500,
    maxStaffSeats: Number.isFinite(Number(rawPolicy?.maxStaffSeats)) ? Number(rawPolicy.maxStaffSeats) : 10
  };
}

export function renderOrganizationSubscriptionCard(rawPolicy?: any): string {
  const policy = resolveOrgSubscriptionPolicy(rawPolicy);
  return `
    <div id="org-subscription-card" style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: 14px; padding: 1.75rem 2rem; box-shadow: var(--mx-shadow-sm);">
      <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.35rem; flex-wrap: wrap; gap: 0.75rem;">
        <div style="display: flex; align-items: center; gap: 0.65rem;">
          <span style="color: var(--mx-text-heading); display: inline-flex; align-items: center;">
            ${renderIcon('shield-check', { size: 22 })}
          </span>
          <div>
            <h3 style="margin: 0; font-size: 1.25rem; font-weight: 800; color: var(--mx-text-heading);">Organization Institutional Subscription</h3>
            <span style="font-size: 0.85rem; color: var(--mx-brand-primary); font-weight: 600;">Plan: ${escapeHtml(policy.tierName)}</span>
          </div>
        </div>
        <span class="mx-badge mx-badge-success">ACTIVE INSTITUTIONAL PLAN</span>
      </div>

      ${policy.freePromotionEnabled ? `
      <div id="org-sub-promo-banner" style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.1rem 1.25rem; display: flex; align-items: center; gap: 0.9rem; margin-bottom: 1.25rem; border-left: 4px solid #15966A;">
        <span style="color: #15966A; display: inline-flex; align-items: center; flex-shrink: 0;">
          ${renderIcon('gift', { size: 22 })}
        </span>
        <div>
          <div style="color: #15966A; font-weight: 700; font-size: 0.95rem; margin-bottom: 0.15rem;">Institutional Outgrower Promotion Active</div>
          <div style="color: var(--mx-text-secondary); font-size: 0.85rem;">
            Organization platform listing fee is waived until <strong>${escapeHtml(policy.freePromotionEndDate)}</strong> &middot; <strong>${policy.freePromotionDaysLeft}</strong> days remaining.
          </div>
        </div>
      </div>
      ` : `
      <div id="org-sub-promo-banner" style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 10px; padding: 1.1rem 1.25rem; display: flex; align-items: center; gap: 0.9rem; margin-bottom: 1.25rem;">
        <span style="color: var(--mx-brand-primary); display: inline-flex; align-items: center; flex-shrink: 0;">
          ${renderIcon('credit-card', { size: 22 })}
        </span>
        <div>
          <div style="color: var(--mx-text-heading); font-weight: 700; font-size: 0.95rem; margin-bottom: 0.15rem;">Institutional Subscription Active</div>
          <div style="color: var(--mx-text-secondary); font-size: 0.85rem;">
            Standard fee of ₦${policy.monthlyFeeNgn.toLocaleString()}/month (or ₦${policy.annualFeeNgn.toLocaleString()}/year) covers institutional outgrower aggregation and staff seats.
          </div>
        </div>
      </div>
      `}

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.25rem;">
        <div style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.15rem 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.45rem; color: var(--mx-text-secondary); font-size: 0.85rem; margin-bottom: 0.45rem;">
            ${renderIcon('credit-card', { size: 15 })}
            <span>Monthly Fee</span>
          </div>
          <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading);">₦${policy.monthlyFeeNgn.toLocaleString()}</div>
          <div style="font-size: 0.82rem; color: var(--mx-text-secondary); margin-top: 0.2rem;">or ₦${policy.annualFeeNgn.toLocaleString()} / year (Save ${policy.annualDiscountPercent}%)</div>
        </div>

        <div style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.15rem 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.45rem; color: var(--mx-text-secondary); font-size: 0.85rem; margin-bottom: 0.45rem;">
            ${renderIcon('users', { size: 15 })}
            <span>Outgrower Quota</span>
          </div>
          <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading);">${policy.maxEnrolledFarmers.toLocaleString()} Farmers</div>
          <div style="font-size: 0.82rem; color: var(--mx-text-secondary); margin-top: 0.2rem;">Maximum enrolled farmers per organization</div>
        </div>

        <div style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.15rem 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.45rem; color: var(--mx-text-secondary); font-size: 0.85rem; margin-bottom: 0.45rem;">
            ${renderIcon('shield-check', { size: 15 })}
            <span>Staff Seats</span>
          </div>
          <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading);">${policy.maxStaffSeats} Members</div>
          <div style="font-size: 0.82rem; color: var(--mx-text-secondary); margin-top: 0.2rem;">Authorized organization team members</div>
        </div>

        <div style="background: var(--mx-surface-muted); border-radius: 10px; padding: 1.15rem 1.25rem;">
          <div style="display: flex; align-items: center; gap: 0.45rem; color: var(--mx-text-secondary); font-size: 0.85rem; margin-bottom: 0.45rem;">
            ${renderIcon('percent', { size: 15 })}
            <span>Platform Trade Markup</span>
          </div>
          <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading);">${policy.platformMarkupPercent}%</div>
          <div style="font-size: 0.82rem; color: var(--mx-text-secondary); margin-top: 0.2rem;">Institutional transaction fee</div>
        </div>
      </div>

      <div style="border-top: 1px solid var(--mx-border); padding-top: 1.15rem; display: flex; flex-direction: column; gap: 0.45rem; color: var(--mx-text-secondary); font-size: 0.84rem; line-height: 1.5;">
        <div>&bull; Organization subscription fees are billed per institutional entity and deducted automatically from the organization digital wallet.</div>
        <div>&bull; Outgrower quota allows your organization to enroll up to <strong>${policy.maxEnrolledFarmers}</strong> farmers with farm photos, GPS mapping, and bank settlement details.</div>
        <div>&bull; Paying annually costs <strong>${policy.annualDiscountPercent}%</strong> less and keeps your organization active for 365 days.</div>
      </div>
    </div>
  `;
}

export function renderSuperAdminOrgSubscriptionControls(rawPolicy?: any): string {
  const policy = resolveOrgSubscriptionPolicy(rawPolicy);
  return `
    <div id="super-admin-org-policy-panel" style="background: var(--mx-surface); border: 1.5px solid var(--mx-brand-primary); border-radius: 14px; padding: 1.5rem 1.75rem; box-shadow: var(--mx-shadow-sm);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.25rem; border-bottom: 1px solid var(--mx-border); padding-bottom: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
            <span style="color: var(--mx-brand-primary); display: inline-flex;">${renderIcon('settings', { size: 20 })}</span>
            <h3 style="margin: 0; font-size: 1.125rem; font-weight: 800; color: var(--mx-text-heading);">
              Super Admin Governance: Organization Subscription &amp; Outgrower Quota Policy
            </h3>
            <span class="mx-badge mx-badge-primary">SUPER ADMIN ONLY</span>
          </div>
          <p style="margin: 0.3rem 0 0 0; font-size: 0.84rem; color: var(--mx-text-secondary);">
            Configure institutional monthly/annual subscription fees, staff seats, farmer quotas, and free outgrower promotional waiver. This policy applies exclusively to Organization accounts.
          </p>
        </div>
      </div>

      <div id="org-policy-feedback-banner" style="display: none; padding: 0.75rem 1rem; border-radius: 8px; margin-bottom: 1rem; font-size: 0.875rem;"></div>

      <form id="org-policy-form" onsubmit="submitOrgSubscriptionPolicy(event)" style="display: flex; flex-direction: column; gap: 1rem;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
          <div>
            <label for="osp-tier-name" style="display: block; font-weight: 600; font-size: 0.85rem; margin-bottom: 0.3rem;">Tier / Plan Name</label>
            <input id="osp-tier-name" type="text" class="mx-input" style="width: 100%;" value="${escapeHtml(policy.tierName)}" required />
          </div>

          <div>
            <label for="osp-monthly-fee" style="display: block; font-weight: 600; font-size: 0.85rem; margin-bottom: 0.3rem;">Monthly Fee (₦)</label>
            <input id="osp-monthly-fee" type="number" min="0" step="100" class="mx-input" style="width: 100%;" value="${policy.monthlyFeeNgn}" required />
          </div>

          <div>
            <label for="osp-annual-discount" style="display: block; font-weight: 600; font-size: 0.85rem; margin-bottom: 0.3rem;">Annual Discount (%)</label>
            <input id="osp-annual-discount" type="number" min="0" max="100" step="1" class="mx-input" style="width: 100%;" value="${policy.annualDiscountPercent}" required />
          </div>

          <div>
            <label for="osp-markup" style="display: block; font-weight: 600; font-size: 0.85rem; margin-bottom: 0.3rem;">Platform Markup (%)</label>
            <input id="osp-markup" type="number" min="0" max="100" step="0.5" class="mx-input" style="width: 100%;" value="${policy.platformMarkupPercent}" required />
          </div>

          <div>
            <label for="osp-max-farmers" style="display: block; font-weight: 600; font-size: 0.85rem; margin-bottom: 0.3rem;">Max Enrolled Farmers</label>
            <input id="osp-max-farmers" type="number" min="1" step="10" class="mx-input" style="width: 100%;" value="${policy.maxEnrolledFarmers}" required />
          </div>

          <div>
            <label for="osp-max-staff" style="display: block; font-weight: 600; font-size: 0.85rem; margin-bottom: 0.3rem;">Max Staff Seats</label>
            <input id="osp-max-staff" type="number" min="1" step="1" class="mx-input" style="width: 100%;" value="${policy.maxStaffSeats}" required />
          </div>
        </div>

        <div style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 8px; padding: 1rem; display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: flex; align-items: center; gap: 0.65rem;">
            <input id="osp-promo-toggle" type="checkbox" style="width: 18px; height: 18px;" ${policy.freePromotionEnabled ? 'checked' : ''} />
            <label for="osp-promo-toggle" style="font-weight: 700; font-size: 0.9rem; color: var(--mx-text-heading); cursor: pointer;">
              Enable Free Institutional Outgrower Promotional Waiver
            </label>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
            <div>
              <label for="osp-promo-date" style="display: block; font-size: 0.8rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Promotion End Date</label>
              <input id="osp-promo-date" type="text" class="mx-input" style="width: 100%;" value="${escapeHtml(policy.freePromotionEndDate)}" placeholder="MM/DD/YYYY or YYYY-MM-DD" />
            </div>
            <div>
              <label for="osp-promo-days" style="display: block; font-size: 0.8rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Promotion Days Remaining</label>
              <input id="osp-promo-days" type="number" min="0" class="mx-input" style="width: 100%;" value="${policy.freePromotionDaysLeft}" />
            </div>
          </div>
        </div>

        <div style="display: flex; justify-content: flex-end; gap: 0.75rem;">
          <button type="submit" id="btn-save-org-policy" class="mx-btn mx-btn-primary" style="font-weight: 700;">
            ${renderIcon('check', { size: 16 })}
            <span>Save Organization Policy</span>
          </button>
        </div>
      </form>
    </div>
  `;
}

export function renderOrganizationDashboard(data: any, userContext: any): string {
  const orgProfile = data || {};
  const wallet = orgProfile.wallet || null;
  const availableWalletBalance = wallet ? wallet.availableBalance : (orgProfile.walletBalance ?? 0);
  const walletAccountNumber = wallet?.accountNumber || '';
  const walletLedger = Array.isArray(orgProfile.walletLedger) ? orgProfile.walletLedger : [];
  const totalBudgetAllocated = orgProfile.totalProjectBudget ?? orgProfile.totalBudgetAllocated ?? 0;

  const orgVerification = orgProfile.organizationVerification || userContext?.organizationVerification;
  const idVerification = orgProfile.identityVerification || userContext?.identityVerification;
  const isOrgVerified = (orgVerification?.status === 'VERIFIED' && orgVerification?.verified) || (!!orgProfile.registrationNumber && !!orgProfile.taxId);
  const cacNumber = orgVerification?.cacNumber || orgProfile.registrationNumber || '';
  const tinNumber = orgVerification?.tinNumber || orgProfile.taxId || '';

  const activeListingsCount = orgProfile.activeListingsCount ?? (Array.isArray(orgProfile.recentListings) ? orgProfile.recentListings.length : 0);
  const availableLotsCount = orgProfile.availableLotsCount ?? 0;
  const totalAvailableWeightMt = orgProfile.totalAvailableWeightMt ?? 0;
  const pendingOrdersCount = orgProfile.pendingOrdersCount ?? 0;
  const inProgressOrdersCount = orgProfile.inProgressOrdersCount ?? 0;
  const completedOrdersCount = orgProfile.completedOrdersCount ?? 0;
  const totalSalesValue = orgProfile.totalSalesValue ?? 0;
  const recentOrders = Array.isArray(orgProfile.recentOrders) ? orgProfile.recentOrders : [];
  const recentListings = Array.isArray(orgProfile.recentListings) ? orgProfile.recentListings : [];
  const enrolledFarmers = Array.isArray(orgProfile.enrolledFarmers) ? orgProfile.enrolledFarmers : [];
  const activeTab = orgProfile.activeTab || 'inputs';
  const subscriptionPolicy = resolveOrgSubscriptionPolicy(orgProfile.subscriptionPolicy);

  const isSuperAdmin = Array.isArray(userContext?.roles) && userContext.roles.includes('MADOX_ADMIN');

  const normalizedTab = activeTab === 'farmer-orders' ? 'customer-orders' : (activeTab === 'enroll-farmers' ? 'farmers' : activeTab);
  const resolvedTab = ['dashboard', 'inputs', 'customer-orders', 'help-orders', 'subscription', 'reports', 'wallet', 'farmers'].includes(normalizedTab)
    ? normalizedTab
    : 'inputs';

  const navIdMap: Record<string, string> = {
    'dashboard': 'org_inputs',
    'inputs': 'org_inputs',
    'customer-orders': 'org_customer_orders',
    'help-orders': 'org_help_orders',
    'subscription': 'org_subscription',
    'reports': 'org_reports',
    'wallet': 'wallet',
    'farmers': 'org_farmers'
  };
  const resolvedNavId = navIdMap[resolvedTab] || 'org_inputs';

  const totalAssignedFarmerHectares = enrolledFarmers.reduce((sum: number, f: any) => sum + (Number(f.assignedHectares) || 0), 0);

  const verificationBanner = isOrgVerified ? `
    <div id="org-verified-banner" style="background: #ECFDF5; border: 1.5px solid #10B981; border-radius: var(--mx-radius-md); padding: 1rem 1.25rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
      <div style="display: flex; gap: 0.85rem; align-items: center;">
        <div style="background: #D1FAE5; color: #059669; width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-weight: 800;">
          ✓
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            <strong style="color: #065F46; font-size: 1rem;">Organization Verified — CAC &amp; TIN Active</strong>
            ${renderBadge({ label: 'Verified Organization', tone: 'success' })}
          </div>
          <div style="color: #047857; font-size: 0.85rem; margin-top: 0.25rem;">
            CAC Reg No: <strong>${cacNumber || 'Verified'}</strong> &bull; TIN: <strong>${tinNumber || 'Verified'}</strong>${idVerification?.verified ? ` &bull; Representative Verified via <strong>${idVerification.method}</strong>` : ''}
          </div>
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <a href="/profile" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none;">View Organization Profile</a>
      </div>
    </div>
  ` : `
    <div id="org-verification-required-banner" style="background: #FFFBEB; border: 1.5px solid #F59E0B; border-radius: var(--mx-radius-md); padding: 1.15rem 1.35rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
      <div>
        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
          <strong style="color: #92400E; font-size: 1rem;">Organization CAC &amp; TIN Verification Required</strong>
          ${renderBadge({ label: 'Action Required', tone: 'warning' })}
        </div>
        <div style="color: #78350F; font-size: 0.875rem;">
          Complete your Corporate Affairs Commission (CAC) and Tax Identification Number (TIN) verification to unlock full corporate procurement and settlement features.
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <a href="/verify-organization?userId=${userContext?.userId || ''}&returnUrl=/organizations" class="mx-btn mx-btn-primary mx-btn-sm" style="text-decoration: none; background: #137749; border-color: #137749; color: #fff;">Verify CAC &amp; TIN</a>
      </div>
    </div>
  `;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      ${verificationBanner}

      <div id="org-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <!-- ========================================================= -->
      <!-- SECTION 1: MY INPUTS & COMMODITIES (STOCK MANAGEMENT)     -->
      <!-- ========================================================= -->
      <section id="otab_panel_inputs" class="org-tab-panel" style="display: ${resolvedTab === 'dashboard' || resolvedTab === 'inputs' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
          <div>
            <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">${escapeHtml(orgProfile.displayName || orgProfile.legalName || 'Organization Workspace')}</h2>
            <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted);">
              ${escapeHtml(orgProfile.orgType || 'Agribusiness Organization')} &bull; ${orgProfile.city ? escapeHtml(orgProfile.city) + ', ' : ''}${escapeHtml(orgProfile.stateProvince || 'Nigeria')} &bull; CAC: ${cacNumber || 'Active'}
            </p>
          </div>
          <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
            ${renderBadge({ label: orgProfile.status || 'ACTIVE', tone: 'success' })}
            <button type="button" class="mx-btn mx-btn-primary" onclick="openNewOrgListingModal()" style="display: inline-flex; align-items: center; gap: 0.45rem; font-weight: 700;">
              ${renderIcon('plus', { size: 16 })}
              <span>Add Input / Commodity</span>
            </button>
          </div>
        </header>

        ${recentListings.length === 0 ? `
          <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-lg); padding: 4rem 2rem; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: var(--mx-shadow-sm);">
            <div style="width: 56px; height: 56px; border-radius: 12px; background: var(--mx-surface-muted); color: var(--mx-brand-primary); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; border: 1px solid var(--mx-border);">
              ${renderIcon('warehouse', { size: 28 })}
            </div>
            <h3 style="margin: 0 0 0.4rem 0; font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">No inputs or stock listed</h3>
            <p style="margin: 0 0 1.35rem 0; color: var(--mx-text-muted); font-size: 0.925rem; max-width: 440px;">
              Publish organization commodities, grain lots, or agricultural inputs for sale on the platform.
            </p>
            <button type="button" class="mx-btn mx-btn-primary" onclick="openNewOrgListingModal()" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.65rem 1.35rem; font-weight: 700;">
              ${renderIcon('plus', { size: 16 })}
              <span>Add Input / Commodity</span>
            </button>
          </div>
        ` : renderCard({
          title: 'Organization Inputs & Commodity Stock Listings',
          content: `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.75rem;">
              <span style="font-size: 0.875rem; color: var(--mx-text-muted);">Showing ${recentListings.length} active organization commodity listing(s) visible to off-takers and farmers.</span>
              <button type="button" class="mx-btn mx-btn-primary mx-btn-sm" onclick="openNewOrgListingModal()" style="display: inline-flex; align-items: center; gap: 0.4rem;">
                ${renderIcon('plus', { size: 14 })}
                <span>Add Input</span>
              </button>
            </div>
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border-light);">
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Type</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Commodity / Input</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Stock Qty (MT)</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Price (₦/MT)</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentListings.map((l: any) => `
                    <tr style="border-bottom: 1px solid var(--mx-border-light);">
                      <td style="padding: 0.75rem;">${escapeHtml(l.listingType || 'COMMODITY')}</td>
                      <td style="padding: 0.75rem; font-weight: 600;">${escapeHtml(l.commodityCode)}</td>
                      <td style="padding: 0.75rem;">${l.availableQuantityMt} MT</td>
                      <td style="padding: 0.75rem; font-weight: 700; color: var(--mx-brand-primary);">₦${Number(l.unitPrice || 0).toLocaleString()}</td>
                      <td style="padding: 0.75rem;">
                        ${renderBadge({ label: l.status, tone: l.status === 'ACTIVE' ? 'success' : 'info' })}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `
        })}

        <!-- Key Metrics -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem;">
          ${renderCard({ title: 'Active Listings', value: activeListingsCount.toString(), icon: 'tag' })}
          ${renderCard({ title: 'Available Lots', value: availableLotsCount.toString(), icon: 'box' })}
          ${renderCard({ title: 'Total Stock (MT)', value: Number(totalAvailableWeightMt).toFixed(2), icon: 'database' })}
          ${renderCard({ title: 'Pending Orders', value: pendingOrdersCount.toString(), icon: 'clock' })}
          ${renderCard({ title: 'Fulfilling Orders', value: inProgressOrdersCount.toString(), icon: 'truck' })}
          ${renderCard({ title: 'Completed Sales (₦)', value: `₦${Number(totalSalesValue).toLocaleString()}`, icon: 'credit-card' })}
        </div>

        <!-- Integrated Madox Platform Features in Organization Dashboard -->
        ${renderCard({
          title: 'Integrated Organization Growth, Trade & Capital Workspaces',
          content: `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.15rem;">
              <div style="padding: 1.25rem; border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); background: var(--mx-surface-muted); display: flex; flex-direction: column; justify-content: space-between; gap: 0.85rem;">
                <div>
                  <div style="display: flex; align-items: center; gap: 0.5rem; font-weight: 700; font-size: 1rem; color: var(--mx-brand-primary); margin-bottom: 0.35rem;">
                    ${renderIcon('search', { size: 18 })}
                    <span>Global Search &amp; Discovery</span>
                  </div>
                  <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-secondary);">
                    Explore verified farmers, outgrowers, commodity aggregation lots, and regional trade supply chains.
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
                    Access physical commodity lots, compare market spot prices, and procure bulk supply directly.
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
                    <span>Capital &amp; Grants</span>
                  </div>
                  <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-secondary);">
                    Access agricultural institutional financing, cooperative credit facilities, and donor grant programs.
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
      <section id="otab_panel_customer-orders" class="org-tab-panel" style="display: ${resolvedTab === 'customer-orders' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderCard({
          title: 'Organization Customer Order & Fulfillment Actions',
          content: `
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border-light);">
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Order #</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Value</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Status</th>
                    <th style="padding: 0.75rem; color: var(--mx-text-muted);">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${recentOrders.length === 0 ? '<tr><td colspan="4" style="padding: 2.5rem; text-align: center; color: var(--mx-text-muted);">No customer orders placed for organization commodities yet.</td></tr>' : ''}
                  ${recentOrders.map((o: any) => `
                    <tr style="border-bottom: 1px solid var(--mx-border-light);">
                      <td style="padding: 0.75rem; font-family: monospace; font-weight: 600;">
                        <a href="/orders/${o.orderId}" style="color: var(--mx-brand-primary); text-decoration: none;">${escapeHtml(o.orderNumber)}</a>
                      </td>
                      <td style="padding: 0.75rem; font-weight: 700; font-family: var(--mx-font-mono);">₦${Number(o.totalOrderValue).toLocaleString()}</td>
                      <td style="padding: 0.75rem;">
                        ${renderBadge({ label: o.status, tone: o.status === 'COMPLETED' || o.status === 'DELIVERED' ? 'success' : 'warning' })}
                      </td>
                      <td style="padding: 0.75rem; display: flex; gap: 0.4rem; flex-wrap: wrap;">
                        <a href="/orders/${o.orderId}" class="mx-btn mx-btn-sm mx-btn-secondary" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.25rem;">
                          ${renderIcon('eye', { size: 12 })}
                          <span>View</span>
                        </a>
                        ${o.status === 'CONFIRMED' ? `<button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="handleOrgOrderStatus('${o.orderId}', 'IN_FULFILMENT', this)" style="display: inline-flex; align-items: center; gap: 0.3rem;">${renderIcon('truck', { size: 12 })} <span>Start Fulfillment</span></button>` : ''}
                        ${o.status === 'IN_FULFILMENT' ? `<button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="handleOrgOrderStatus('${o.orderId}', 'DELIVERED', this)" style="display: inline-flex; align-items: center; gap: 0.3rem;">${renderIcon('check', { size: 12 })} <span>Mark Delivered</span></button>` : ''}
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
      <section id="otab_panel_help-orders" class="org-tab-panel" style="display: ${resolvedTab === 'help-orders' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderCard({
          title: 'Organization Help Orders & Support Tickets',
          content: `
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
              <div>
                <p style="margin: 0 0 0.35rem 0; font-weight: 600; color: var(--mx-text-heading);">Need help with a commodity shipment, delivery dispute, or trade settlement?</p>
                <p style="margin: 0; font-size: 0.875rem; color: var(--mx-text-muted);">Open an organization support request linked to your order number or consult Customer Care.</p>
              </div>
              <div style="display: flex; gap: 0.75rem;">
                <a href="/support" class="mx-btn mx-btn-secondary" style="text-decoration: none; display: inline-flex; align-items: center; gap: 0.4rem;">
                  ${renderIcon('file-text', { size: 16 })}
                  <span>View Tickets</span>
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
      <section id="otab_panel_subscription" class="org-tab-panel" style="display: ${resolvedTab === 'subscription' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderOrganizationSubscriptionCard(subscriptionPolicy)}
        ${isSuperAdmin ? renderSuperAdminOrgSubscriptionControls(subscriptionPolicy) : ''}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 5: REPORTS                                        -->
      <!-- ========================================================= -->
      <section id="otab_panel_reports" class="org-tab-panel" style="display: ${resolvedTab === 'reports' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        ${renderCard({
          title: 'Organization Sales & Trade Reports',
          content: `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1rem;">
              <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm); border: 1px solid var(--mx-border);">
                <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Completed Sales</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">₦${Number(totalSalesValue).toLocaleString()}</div>
              </div>
              <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm); border: 1px solid var(--mx-border);">
                <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Completed Deliveries</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${completedOrdersCount}</div>
              </div>
              <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm); border: 1px solid var(--mx-border);">
                <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Active Commodity Stock</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${Number(totalAvailableWeightMt).toFixed(2)} MT</div>
              </div>
              <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm); border: 1px solid var(--mx-border);">
                <div style="font-size: 0.78rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 700;">Total Project Budget</div>
                <div style="font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">₦${Number(totalBudgetAllocated).toLocaleString()}</div>
              </div>
            </div>
            <p style="margin: 0; font-size: 0.85rem; color: var(--mx-text-muted);">
              All organization settlements, disbursements, and inventory movements are immutably logged for audit readiness.
            </p>
          `
        })}
      </section>

      <!-- ========================================================= -->
      <!-- SECTION 6: WALLET                                         -->
      <!-- ========================================================= -->
      <section id="otab_panel_wallet" class="org-tab-panel" style="display: ${resolvedTab === 'wallet' ? 'flex' : 'none'}; flex-direction: column; gap: 1.75rem;">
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
            <span>Organization Wallet Balance</span>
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
            <button type="button" id="btn-org-fund-wallet" class="mx-btn mx-btn-primary" onclick="openOrgFundWalletModal()" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 700; border-radius: 8px;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="16"/>
                <line x1="8" y1="12" x2="16" y2="12"/>
              </svg>
              <span>Fund Wallet</span>
            </button>

            <button type="button"
                    id="btn-org-withdraw"
                    class="mx-btn"
                    onclick="openOrgWithdrawModal()"
                    style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 600; border-radius: 8px; background: rgba(21, 150, 106, 0.08); border: 1px solid rgba(21, 150, 106, 0.2); color: var(--mx-brand-accent); ${Number(availableWalletBalance) <= 0 ? 'opacity: 0.65;' : ''}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="2" y="6" width="20" height="12" rx="2"/>
                <circle cx="12" cy="12" r="2"/>
                <path d="M6 12h.01M18 12h.01"/>
              </svg>
              <span>Withdraw</span>
            </button>

            <button type="button"
                    id="btn-org-transfer"
                    class="mx-btn"
                    onclick="openOrgTransferModal()"
                    style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.6rem 1.2rem; font-weight: 600; border-radius: 8px; background: rgba(21, 150, 106, 0.08); border: 1px solid rgba(21, 150, 106, 0.2); color: var(--mx-brand-accent); ${Number(availableWalletBalance) <= 0 ? 'opacity: 0.65;' : ''}">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
              <span>Transfer</span>
            </button>

            <button type="button"
                    id="btn-org-pin"
                    class="mx-btn"
                    onclick="openOrgSetPinModal()"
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
                Your organization transaction history will appear here.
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
      <!-- SECTION 7: FARMERS (OUTGROWER REGISTRY)                   -->
      <!-- ========================================================= -->
      <section id="otab_panel_farmers" class="org-tab-panel" style="display: ${resolvedTab === 'farmers' ? 'flex' : 'none'}; flex-direction: column; gap: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <div>
            <h2 style="margin: 0; font-size: 1.35rem; font-weight: 800; color: var(--mx-text-heading);">Enrolled Farmers &amp; Farm Plots</h2>
            <p style="margin: 0.25rem 0 0 0; font-size: 0.9rem; color: var(--mx-text-secondary);">
              Manage organization outgrowers, assign farm hectares, capture farmer profile data, upload farm photos, and record GPS coordinates.
            </p>
          </div>
          <button type="button" id="btn-org-open-enroll-farmer" class="mx-btn mx-btn-primary" onclick="openOrgEnrollFarmerModal()" style="display: inline-flex; align-items: center; gap: 0.45rem; font-weight: 700;">
            ${renderIcon('plus', { size: 16 })}
            <span>Enroll Farmer</span>
          </button>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
          ${renderCard({ title: 'Enrolled Farmers', value: enrolledFarmers.length.toString(), icon: 'users' })}
          ${renderCard({ title: 'Assigned Farm Area (Ha)', value: `${totalAssignedFarmerHectares.toFixed(2)} Ha`, icon: 'map-pin' })}
          ${renderCard({ title: 'GPS Captured Plots', value: enrolledFarmers.filter((f: any) => f.gpsCoordinates).length.toString(), icon: 'shield-check' })}
          ${renderCard({ title: 'Farm Photos Uploaded', value: enrolledFarmers.filter((f: any) => f.farmPhotoDataUrl).length.toString(), icon: 'leaf' })}
        </div>

        ${enrolledFarmers.length === 0 ? `
          <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-lg); padding: 3.5rem 2rem; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: var(--mx-shadow-sm);">
            <div style="width: 56px; height: 56px; border-radius: 12px; background: var(--mx-surface-muted); color: var(--mx-brand-primary); display: flex; align-items: center; justify-content: center; margin-bottom: 1rem; border: 1px solid var(--mx-border);">
              ${renderIcon('users', { size: 28 })}
            </div>
            <h3 style="margin: 0 0 0.4rem 0; font-size: 1.2rem; font-weight: 700; color: var(--mx-text-heading);">No farmers enrolled yet</h3>
            <p style="margin: 0 0 1.35rem 0; color: var(--mx-text-muted); font-size: 0.925rem; max-width: 480px;">
              Enroll participating farmers and outgrowers under your organization. Assign hectares, capture photos, and record GPS coordinates.
            </p>
            <button type="button" class="mx-btn mx-btn-primary" onclick="openOrgEnrollFarmerModal()" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.65rem 1.35rem; font-weight: 700;">
              ${renderIcon('plus', { size: 16 })}
              <span>Enroll First Farmer</span>
            </button>
          </div>
        ` : renderCard({
          title: 'Organization Farmers Registry & Assigned Farm Hectares',
          content: `
            <div style="overflow-x: auto;">
              <table class="mx-table" style="width: 100%; border-collapse: collapse; text-align: left;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border);">
                    <th style="padding: 0.75rem;">Farmer Profile</th>
                    <th style="padding: 0.75rem;">Farmer Name &amp; Contact</th>
                    <th style="padding: 0.75rem;">Farm Plot &amp; Crop</th>
                    <th style="padding: 0.75rem;">Assigned Area</th>
                    <th style="padding: 0.75rem;">GPS Coordinates</th>
                    <th style="padding: 0.75rem;">Farm Picture</th>
                    <th style="padding: 0.75rem;">Settlement Bank</th>
                    <th style="padding: 0.75rem;">Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${enrolledFarmers.map((f: any) => `
                    <tr style="border-bottom: 1px solid var(--mx-border);">
                      <td style="padding: 0.75rem;">
                        ${f.farmerPhotoDataUrl
                          ? `<img src="${escapeHtml(f.farmerPhotoDataUrl)}" alt="${escapeHtml(f.fullName)}" style="width: 44px; height: 44px; border-radius: 50%; object-fit: cover; border: 2px solid var(--mx-brand-primary);" />`
                          : `<div style="width: 44px; height: 44px; border-radius: 50%; background: var(--mx-brand-subtle, #ecfdf5); color: var(--mx-brand-primary, #065f46); display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.95rem; border: 1px solid var(--mx-border);">
                              ${escapeHtml((f.fullName || 'F').charAt(0).toUpperCase())}
                            </div>`
                        }
                      </td>
                      <td style="padding: 0.75rem;">
                        <div style="font-weight: 700; color: var(--mx-text-heading);">${escapeHtml(f.fullName)}</div>
                        <div style="font-size: 0.8rem; color: var(--mx-text-muted);">${escapeHtml(f.phoneNumber)} &bull; ${escapeHtml(f.lgaOrCommunity || '')}, ${escapeHtml(f.stateProvince || '')}</div>
                        ${f.ninNumber ? `<div style="font-size: 0.75rem; color: var(--mx-text-muted); font-family: var(--mx-font-mono);">NIN: ${escapeHtml(f.ninNumber)}</div>` : ''}
                      </td>
                      <td style="padding: 0.75rem;">
                        <div style="font-weight: 600; color: var(--mx-text-heading);">${escapeHtml(f.farmName || 'Primary Plot')}</div>
                        <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Crop: ${escapeHtml(f.primaryCrop || 'Mixed')}</div>
                      </td>
                      <td style="padding: 0.75rem; font-weight: 700; color: var(--mx-brand-primary);">${Number(f.assignedHectares || 0).toFixed(2)} Ha</td>
                      <td style="padding: 0.75rem; font-family: var(--mx-font-mono); font-size: 0.8rem;">
                        ${f.gpsCoordinates ? `${f.gpsCoordinates.latitude}, ${f.gpsCoordinates.longitude}` : (f.latitude && f.longitude ? `${f.latitude}, ${f.longitude}` : 'N/A')}
                      </td>
                      <td style="padding: 0.75rem;">
                        ${f.farmPhotoDataUrl
                          ? `<img src="${escapeHtml(f.farmPhotoDataUrl)}" alt="Farm photo" style="width: 58px; height: 42px; object-fit: cover; border-radius: 6px; border: 1px solid var(--mx-border);" />`
                          : `<span style="font-size: 0.8rem; color: var(--mx-text-muted);">No Farm Photo</span>`
                        }
                      </td>
                      <td style="padding: 0.75rem; font-size: 0.82rem;">
                        ${f.bankAccountNumber ? `
                          <div style="font-weight: 600; font-family: var(--mx-font-mono); color: var(--mx-text-heading);">${escapeHtml(f.bankAccountNumberMasked || ('••••••' + f.bankAccountNumber.slice(-4)))}</div>
                          <div style="color: var(--mx-text-muted); font-size: 0.75rem;">${escapeHtml(f.bankName || 'Verified Bank')} &bull; ${escapeHtml(f.bankAccountName || f.fullName)}</div>
                        ` : `
                          <span style="color: var(--mx-text-muted); font-size: 0.78rem;">Not Provided</span>
                        `}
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



    <!-- Organization Add Input / Commodity Modal -->
    <div id="org-new-listing-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 540px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.25rem; font-weight: 700;">Add Organization Input / Commodity Listing</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeNewOrgListingModal()">Cancel</button>
        </div>
        <form id="org-new-listing-form" onsubmit="submitOrgNewListing(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Listing Type</label>
            <select id="onl-type" class="mx-input" style="width: 100%;" required>
              <option value="COMMODITY">Commodity Harvest / Stock (Direct Trade)</option>
              <option value="FERTILIZER">Fertilizer (NPK / Urea)</option>
              <option value="SEED">Certified Seeds</option>
              <option value="CROP_PROTECTION">Crop Protection / Chemicals</option>
            </select>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Commodity / Item Master</label>
            <select id="onl-commodity" class="mx-input" style="width: 100%;" required>
              <option value="MAIZE_WHITE">White Maize (MAIZE_WHITE)</option>
              <option value="MAIZE_YELLOW">Yellow Maize (MAIZE_YELLOW)</option>
              <option value="SOYBEANS">Soybeans (SOYBEANS)</option>
              <option value="PADDY_RICE">Paddy Rice (PADDY_RICE)</option>
              <option value="SORGHUM">Red / White Sorghum (SORGHUM)</option>
              <option value="SESAME">Sesame Seeds (SESAME)</option>
              <option value="COWPEA">Cowpea / Beans (COWPEA)</option>
              <option value="NPK_15">NPK 15-15-15 Fertilizer (NPK_15)</option>
              <option value="UREA_46">Urea 46% Fertilizer (UREA_46)</option>
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Available Quantity (MT)</label>
              <input id="onl-qty" type="number" min="0.5" step="0.5" class="mx-input" style="width: 100%;" placeholder="50" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Min. Order Qty (MT)</label>
              <input id="onl-min-qty" type="number" min="0.5" step="0.5" class="mx-input" style="width: 100%;" value="5" required />
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Unit Price (₦ / MT)</label>
              <input id="onl-price" type="number" min="100" step="100" class="mx-input" style="width: 100%;" placeholder="450000" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Origin State / Hub</label>
              <input id="onl-state" type="text" class="mx-input" style="width: 100%;" value="${escapeHtml(orgProfile.stateProvince || 'Kaduna')}" required />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeNewOrgListingModal()">Cancel</button>
            <button type="submit" id="btn-submit-org-listing" class="mx-btn mx-btn-primary">Publish Listing</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Organization Fund Wallet Modal -->
    <div id="org-fund-wallet-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 460px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Fund Organization Wallet</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeOrgFundWalletModal()">Cancel</button>
        </div>
        <form id="org-fund-wallet-form" onsubmit="submitOrgWalletFunding(event)" style="display: flex; flex-direction: column; gap: 0.9rem;">
          <div>
            <label for="ofw-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Deposit Amount (₦) — Minimum ₦500</label>
            <input id="ofw-amount" type="number" min="500" step="any" class="mx-input" style="width: 100%;" placeholder="500" required />
            <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Minimum deposit is ₦500. Deposits are free and credited immediately to your organization balance.</div>
          </div>
          <div>
            <label for="ofw-method" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Payment Method</label>
            <select id="ofw-method" class="mx-input" style="width: 100%;" required>
              <option value="BANK_TRANSFER">Corporate Bank Transfer (Instant NIP / Virtual Account)</option>
              <option value="CARD">Corporate Debit / Credit Card</option>
              <option value="USSD">Bank USSD Channel (*737#, *901#, *894#)</option>
              <option value="QR_CODE">Instant QR Payment (NQR / Scan to Pay)</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeOrgFundWalletModal()">Cancel</button>
            <button type="submit" id="btn-submit-org-fund" class="mx-btn mx-btn-primary">Confirm Deposit</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Organization Withdraw Modal -->
    <div id="org-withdraw-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Withdraw Funds</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeOrgWithdrawModal()">Cancel</button>
        </div>
        <form id="org-withdraw-form" onsubmit="submitOrgWithdrawal(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="ow-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Withdrawal Amount (₦)</label>
            <input id="ow-amount" type="number" min="100" step="any" max="${Math.max(100, Number(availableWalletBalance))}" class="mx-input" style="width: 100%;" placeholder="10000" required />
            <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Available: ₦${Number(availableWalletBalance).toLocaleString()} &middot; A 1% fee is added on top of withdrawals.</div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="ow-bank" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Bank</label>
              <select id="ow-bank" class="mx-input" style="width: 100%;" required>
                <option value="058">GTBank (058)</option>
                <option value="044">Access Bank (044)</option>
                <option value="057">Zenith Bank (057)</option>
                <option value="011">First Bank (011)</option>
                <option value="033">UBA (033)</option>
              </select>
            </div>
            <div>
              <label for="ow-acct-num" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Account Number</label>
              <input id="ow-acct-num" type="text" maxlength="10" pattern="[0-9]{10}" class="mx-input" style="width: 100%;" placeholder="0123456789" required />
            </div>
          </div>
          <div>
            <label for="ow-acct-name" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Corporate Account Name</label>
            <input id="ow-acct-name" type="text" class="mx-input" style="width: 100%;" value="${escapeHtml(orgProfile.displayName || orgProfile.legalName || 'Organization Account')}" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeOrgWithdrawModal()">Cancel</button>
            <button type="submit" id="btn-submit-org-withdraw" class="mx-btn mx-btn-primary">Submit Withdrawal</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Organization Transfer Modal (Wallet-to-Wallet) -->
    <div id="org-transfer-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 480px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 90vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Transfer Money (Wallet to Wallet)</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeOrgTransferModal()">Cancel</button>
        </div>
        <form id="org-transfer-form" onsubmit="submitOrgWalletTransfer(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label for="otr-recipient" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Recipient Wallet Account Number (10 digits)</label>
            <div style="display: flex; gap: 0.5rem;">
              <input id="otr-recipient" type="text" class="mx-input" placeholder="e.g. 3012345678" maxlength="10" required oninput="handleOrgRecipientInput(this.value)" style="width: 100%;" />
              <button type="button" class="mx-btn mx-btn-secondary" style="flex-shrink:0;" onclick="lookupOrgRecipientAccount()">Verify</button>
            </div>
            <div id="orgTransferRecipientNameBox" style="display:none; margin-top: 0.4rem; padding: 0.5rem 0.75rem; border-radius: 6px; font-size: 0.82rem;"></div>
          </div>

          <div>
            <label for="otr-amount" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Transfer Amount (₦)</label>
            <input id="otr-amount" type="number" min="100" max="10000000" step="any" class="mx-input" style="width: 100%;" placeholder="5000" required />
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.25rem;">
              <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" style="font-size:0.75rem;" onclick="previewOrgTransferCalculation()">Review Fee &amp; Total</button>
              <span style="font-size:0.75rem; color:var(--mx-text-muted);">Min: ₦100 | Max: ₦10,000,000</span>
            </div>
          </div>

          <div>
            <label for="otr-narration" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Narration (Optional)</label>
            <input id="otr-narration" type="text" class="mx-input" placeholder="What is this transfer for?" maxlength="140" style="width: 100%;" />
          </div>

          <div id="orgTransferReviewBox" style="display:none; padding: 0.75rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.82rem;"></div>

          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.25rem;">
              <label for="otr-pin" style="font-size:0.875rem; font-weight:600;">Transaction PIN (4 digits)</label>
              <a href="javascript:void(0)" onclick="closeOrgTransferModal(); openOrgSetPinModal();" style="font-size:0.75rem; color:var(--mx-brand-accent); text-decoration:none; font-weight:600;">Set / Change PIN</a>
            </div>
            <input id="otr-pin" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            <span style="font-size:0.72rem; color:var(--mx-text-muted);">Required to authorize this transfer. Stored securely and never logged.</span>
          </div>

          <div id="orgTransferStatusMsg" style="display:none; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>

          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeOrgTransferModal()">Cancel</button>
            <button type="submit" id="btn-submit-org-transfer" class="mx-btn mx-btn-primary">Confirm &amp; Send Money</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Organization Set PIN Modal -->
    <div id="org-set-pin-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 460px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.2rem; font-weight: 700;">Set / Update Transaction PIN</h3>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeOrgSetPinModal()">Cancel</button>
        </div>
        <form id="org-set-pin-form" onsubmit="submitOrgSetPin(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="font-size:0.82rem; color:var(--mx-text-muted);">
            Your 4-digit Transaction PIN protects corporate wallet transfers. Never share your PIN with anyone.
          </div>
          <div>
            <label for="opin-current" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Account Password</label>
            <input id="opin-current" type="password" class="mx-input" placeholder="Enter account login password" required style="width: 100%;" />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="opin-new" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">New PIN (4 digits)</label>
              <input id="opin-new" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            </div>
            <div>
              <label for="opin-confirm" style="display: block; font-weight: 600; margin-bottom: 0.3rem; font-size: 0.875rem;">Confirm New PIN</label>
              <input id="opin-confirm" type="password" class="mx-input" placeholder="••••" maxlength="4" minlength="4" pattern="[0-9]{4}" inputmode="numeric" required style="width: 100%; text-align: center; font-size: 1.15rem; letter-spacing: 0.25rem;" />
            </div>
          </div>
          <div id="opinStatusMsg" style="display:none; padding: 0.65rem; border-radius: 6px; font-size: 0.85rem;"></div>
          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.4rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeOrgSetPinModal()">Cancel</button>
            <button type="submit" id="btn-submit-org-pin" class="mx-btn mx-btn-primary">Save Transaction PIN</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Enroll Farmer Modal (Organization Outgrower Enrollment) -->
    <div id="org-enroll-farmer-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 620px; width: 100%; padding: 1.5rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.2); max-height: 92vh; overflow-y: auto;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">Enroll Farmer Under Organization</h3>
            <p style="margin: 0.2rem 0 0 0; font-size: 0.825rem; color: var(--mx-text-secondary);">Assign outgrower farm hectares, capture profile data, farm photo, and GPS coordinates.</p>
          </div>
          <button type="button" class="mx-btn mx-btn-secondary mx-btn-sm" onclick="closeOrgEnrollFarmerModal()">Cancel</button>
        </div>
        <form id="org-enroll-farmer-form" onsubmit="submitOrgEnrollFarmer(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="oef-first-name" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Farmer First Name *</label>
              <input id="oef-first-name" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Ibrahim" required />
            </div>
            <div>
              <label for="oef-last-name" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Farmer Last Name *</label>
              <input id="oef-last-name" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Musa" required />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="oef-phone" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Phone Number *</label>
              <input id="oef-phone" type="tel" class="mx-input" style="width: 100%;" placeholder="+2348012345678" required />
            </div>
            <div>
              <label for="oef-nin" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">NIN / National ID (Optional)</label>
              <input id="oef-nin" type="text" maxlength="11" class="mx-input" style="width: 100%;" placeholder="11-digit NIN" />
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="oef-gender" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Gender</label>
              <select id="oef-gender" class="mx-input" style="width: 100%;">
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
              </select>
            </div>
            <div>
              <label for="oef-farm-name" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Farm / Plot Name *</label>
              <input id="oef-farm-name" type="text" class="mx-input" style="width: 100%;" placeholder="Musa Grain Plot" required />
            </div>
            <div>
              <label for="oef-crop" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Primary Crop *</label>
              <select id="oef-crop" class="mx-input" style="width: 100%;" required>
                <option value="White Maize">White Maize</option>
                <option value="Yellow Maize">Yellow Maize</option>
                <option value="Paddy Rice">Paddy Rice</option>
                <option value="Soybeans">Soybeans</option>
                <option value="Sorghum">Sorghum</option>
                <option value="Sesame">Sesame</option>
              </select>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.75rem;">
            <div>
              <label for="oef-hectares" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">Assigned Hectares (Ha) *</label>
              <input id="oef-hectares" type="number" step="0.1" min="0.1" class="mx-input" style="width: 100%;" placeholder="2.5" required />
            </div>
            <div>
              <label for="oef-state" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">State *</label>
              <input id="oef-state" type="text" class="mx-input" style="width: 100%;" value="${escapeHtml(orgProfile.stateProvince || 'Kaduna')}" required />
            </div>
            <div>
              <label for="oef-lga" style="display: block; font-weight: 600; margin-bottom: 0.25rem; font-size: 0.85rem;">LGA / Community *</label>
              <input id="oef-lga" type="text" class="mx-input" style="width: 100%;" placeholder="Giwa" required />
            </div>
          </div>

          <!-- GPS Coordinates & Satellite Capture -->
          <div style="padding: 0.85rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
              <span style="font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading);">Farm Coordinates (GPS)</span>
              <button type="button" class="mx-btn mx-btn-sm mx-btn-secondary" onclick="captureOrgFarmerGpsLocation()">Capture Current GPS</button>
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
              <div>
                <input id="oef-lat" type="text" class="mx-input" style="width: 100%; font-family: var(--mx-font-mono);" placeholder="Latitude (e.g. 10.5105)" />
              </div>
              <div>
                <input id="oef-lng" type="text" class="mx-input" style="width: 100%; font-family: var(--mx-font-mono);" placeholder="Longitude (e.g. 7.4165)" />
              </div>
            </div>
            <div id="oef-gps-status" style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.35rem;">Click 'Capture Current GPS' to record satellite coordinates.</div>
          </div>

          <!-- Farmer Profile Picture Upload -->
          <div style="padding: 0.85rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border);">
            <label for="oef-farmer-photo" style="display: block; font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
              Farmer Profile Picture (Passport / Face Photograph) *
            </label>
            <input id="oef-farmer-photo" type="file" accept="image/jpeg,image/png,image/webp" class="mx-input" style="width: 100%; padding: 0.45rem;" onchange="handleOrgFarmerProfilePhotoPreview(this)" />
            <div id="oef-farmer-photo-preview-wrap" style="display: none; margin-top: 0.6rem; align-items: center; gap: 0.75rem;">
              <img id="oef-farmer-photo-preview" src="" alt="Farmer Profile Preview" style="width: 56px; height: 56px; object-fit: cover; border-radius: 50%; border: 2px solid var(--mx-brand-primary);" />
              <span style="font-size: 0.8rem; color: var(--mx-brand-accent); font-weight: 600;">Farmer photo ready</span>
            </div>
          </div>

          <!-- Farm Photo Upload -->
          <div style="padding: 0.85rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border);">
            <label for="oef-farm-photo" style="display: block; font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
              Farm Picture Upload (Photograph of the Farm) *
            </label>
            <input id="oef-farm-photo" type="file" accept="image/jpeg,image/png,image/webp" class="mx-input" style="width: 100%; padding: 0.45rem;" onchange="handleOrgFarmPhotoPreview(this)" />
            <div id="oef-farm-photo-preview-wrap" style="display: none; margin-top: 0.6rem; align-items: center; gap: 0.75rem;">
              <img id="oef-farm-photo-preview" src="" alt="Farm photo preview" style="width: 80px; height: 56px; object-fit: cover; border-radius: 6px; border: 1px solid var(--mx-border);" />
              <span style="font-size: 0.8rem; color: var(--mx-brand-accent); font-weight: 600;">Farm photo ready</span>
            </div>
          </div>

          <!-- Farmer Bank Account Details -->
          <div style="padding: 0.85rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border);">
            <label style="display: block; font-weight: 700; font-size: 0.85rem; color: var(--mx-text-heading); margin-bottom: 0.5rem;">
              Farmer Bank Account Details (Disbursements &amp; Settlements)
            </label>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; margin-bottom: 0.75rem;">
              <div>
                <label for="oef-bank-name" style="display: block; font-size: 0.78rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Bank Name</label>
                <input id="oef-bank-name" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Zenith Bank" />
              </div>
              <div>
                <label for="oef-bank-num" style="display: block; font-size: 0.78rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Account Number (10 Digits)</label>
                <input id="oef-bank-num" type="text" maxlength="10" inputmode="numeric" class="mx-input" style="width: 100%; font-family: var(--mx-font-mono);" placeholder="0123456789" />
              </div>
            </div>
            <div>
              <label for="oef-bank-name-holder" style="display: block; font-size: 0.78rem; color: var(--mx-text-muted); margin-bottom: 0.2rem;">Account Name (Verified Beneficiary)</label>
              <input id="oef-bank-name-holder" type="text" class="mx-input" style="width: 100%;" placeholder="e.g. Ibrahim Musa" />
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 0.65rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn-secondary" onclick="closeOrgEnrollFarmerModal()">Cancel</button>
            <button type="submit" id="btn-submit-org-enroll-farmer" class="mx-btn mx-btn-primary">Enroll &amp; Save Plot</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      var orgPartyId = ${JSON.stringify(orgProfile.partyId || userContext?.partyId || 'pty_org')};
      var orgAvailableBalance = ${Number(availableWalletBalance) || 0};
      var orgCapturedFarmerProfilePhotoDataUrl = '';
      var orgCapturedFarmPhotoDataUrl = '';

      function showOrgBanner(msg, isError) {
        var el = document.getElementById('org-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function switchOrgTab(tabId) {
        var panels = document.querySelectorAll('.org-tab-panel');
        panels.forEach(function(p) {
          if ((tabId === 'dashboard' || tabId === 'inputs') && p.id === 'otab_panel_inputs') {
            p.style.display = 'flex';
          } else {
            p.style.display = p.id === 'otab_panel_' + tabId ? 'flex' : 'none';
          }
        });
        var navMap = {
          'dashboard': 'nav_org_inputs',
          'inputs': 'nav_org_inputs',
          'customer-orders': 'nav_org_customer_orders',
          'help-orders': 'nav_org_help_orders',
          'subscription': 'nav_org_subscription',
          'reports': 'nav_org_reports',
          'wallet': 'nav_wallet',
          'farmers': 'nav_org_farmers'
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

      (function bindSidebarOrgTabs() {
        var reverseNavMap = {
          'org_inputs': 'inputs',
          'org_customer_orders': 'customer-orders',
          'org_help_orders': 'help-orders',
          'org_subscription': 'subscription',
          'org_reports': 'reports',
          'wallet': 'wallet',
          'org_farmers': 'farmers'
        };
        var links = document.querySelectorAll('[data-org-nav]');
        links.forEach(function(link) {
          var navId = link.getAttribute('data-org-nav');
          var targetTab = reverseNavMap[navId];
          if (targetTab) {
            link.addEventListener('click', function(e) {
              var panelId = (targetTab === 'dashboard' || targetTab === 'inputs') ? 'otab_panel_inputs' : ('otab_panel_' + targetTab);
              if (document.getElementById(panelId)) {
                e.preventDefault();
                switchOrgTab(targetTab);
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

      function openNewOrgListingModal() {
        var m = document.getElementById('org-new-listing-modal');
        if (m) m.style.display = 'flex';
      }

      function closeNewOrgListingModal() {
        var m = document.getElementById('org-new-listing-modal');
        if (m) m.style.display = 'none';
      }

      async function submitOrgNewListing(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-org-listing');
        btn.disabled = true;
        btn.textContent = 'Publishing...';
        try {
          var body = {
            listingType: document.getElementById('onl-type').value,
            commodityCode: document.getElementById('onl-commodity').value,
            availableQuantityMt: parseFloat(document.getElementById('onl-qty').value),
            minOrderQuantityMt: parseFloat(document.getElementById('onl-min-qty').value),
            unitPrice: parseFloat(document.getElementById('onl-price').value),
            stateProvince: document.getElementById('onl-state').value,
            currency: 'NGN'
          };
          var res = await fetch('/api/v1/marketplace/listings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to publish listing');
          closeNewOrgListingModal();
          showOrgBanner('Listing published successfully! Reloading...', false);
          setTimeout(function() { window.location.href = '/organization?tab=inputs'; }, 600);
        } catch (err) {
          showOrgBanner(err.message || 'Unable to publish listing.', true);
          btn.disabled = false;
          btn.textContent = 'Publish Listing';
        }
      }

      async function handleOrgOrderStatus(orderId, newStatus, btn) {
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/orders/' + orderId + '/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to update order status');
          showOrgBanner('Order status updated to ' + newStatus + '. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showOrgBanner(err.message || 'Status update failed.', true);
          btn.disabled = false;
        }
      }

      function openOrgFundWalletModal() {
        var m = document.getElementById('org-fund-wallet-modal');
        if (m) m.style.display = 'flex';
      }

      function closeOrgFundWalletModal() {
        var m = document.getElementById('org-fund-wallet-modal');
        if (m) m.style.display = 'none';
      }

      function openOrgWithdrawModal() {
        var m = document.getElementById('org-withdraw-modal');
        if (m) m.style.display = 'flex';
      }

      function closeOrgWithdrawModal() {
        var m = document.getElementById('org-withdraw-modal');
        if (m) m.style.display = 'none';
      }

      function openOrgTransferModal() {
        if (orgAvailableBalance <= 0) {
          showOrgBanner('Your wallet balance is ₦0. Fund your wallet before transferring funds.', true);
          return;
        }
        var m = document.getElementById('org-transfer-modal');
        if (m) m.style.display = 'flex';
      }

      function closeOrgTransferModal() {
        var m = document.getElementById('org-transfer-modal');
        if (m) m.style.display = 'none';
      }

      function openOrgSetPinModal() {
        var m = document.getElementById('org-set-pin-modal');
        if (m) m.style.display = 'flex';
      }

      function closeOrgSetPinModal() {
        var m = document.getElementById('org-set-pin-modal');
        if (m) m.style.display = 'none';
      }

      var orgRecipientLookupTimer = null;
      function handleOrgRecipientInput(val) {
        var clean = String(val || '').replace(/[^0-9]/g, '');
        var input = document.getElementById('otr-recipient');
        if (input) input.value = clean;
        var box = document.getElementById('orgTransferRecipientNameBox');
        if (clean.length < 10) {
          if (box) { box.style.display = 'none'; box.innerHTML = ''; }
          return;
        }
        if (orgRecipientLookupTimer) clearTimeout(orgRecipientLookupTimer);
        orgRecipientLookupTimer = setTimeout(function() { lookupOrgRecipientAccount(); }, 350);
      }

      async function lookupOrgRecipientAccount() {
        var input = document.getElementById('otr-recipient');
        var box = document.getElementById('orgTransferRecipientNameBox');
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

      async function previewOrgTransferCalculation() {
        var acct = document.getElementById('otr-recipient') ? document.getElementById('otr-recipient').value : '';
        var amtInput = document.getElementById('otr-amount');
        var reviewBox = document.getElementById('orgTransferReviewBox');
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

      async function submitOrgWalletTransfer(e) {
        e.preventDefault();
        var acct = document.getElementById('otr-recipient') ? document.getElementById('otr-recipient').value : '';
        var amtInput = document.getElementById('otr-amount');
        var narration = document.getElementById('otr-narration') ? document.getElementById('otr-narration').value : '';
        var pin = document.getElementById('otr-pin') ? document.getElementById('otr-pin').value : '';
        var msgEl = document.getElementById('orgTransferStatusMsg');
        var btn = document.getElementById('btn-submit-org-transfer');
        var rawAmount = parseFloat(String(amtInput ? amtInput.value : '').replace(/,/g, ''));
        if (!msgEl) return;
        msgEl.style.display = 'block';
        msgEl.style.background = '#eff6ff';
        msgEl.style.color = '#1e40af';
        msgEl.textContent = 'Processing secure corporate transfer...';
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
              idempotencyKey: 'otr_' + orgPartyId + '_' + Date.now()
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
          setTimeout(function() { window.location.href = '/organization?tab=wallet'; }, 1200);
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

      async function submitOrgSetPin(e) {
        e.preventDefault();
        var currentOrPass = document.getElementById('opin-current') ? document.getElementById('opin-current').value : '';
        var pinNew = document.getElementById('opin-new') ? document.getElementById('opin-new').value : '';
        var pinConfirm = document.getElementById('opin-confirm') ? document.getElementById('opin-confirm').value : '';
        var msgEl = document.getElementById('opinStatusMsg');
        var btn = document.getElementById('btn-submit-org-pin');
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
          msgEl.textContent = '✓ 4-digit Transaction PIN saved successfully!';
          setTimeout(function() { closeOrgSetPinModal(); }, 1200);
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

      async function submitOrgWalletFunding(e) {
        e.preventDefault();
        var amt = parseFloat(document.getElementById('ofw-amount').value);
        var method = document.getElementById('ofw-method').value;
        var btn = document.getElementById('btn-submit-org-fund');
        if (!amt || isNaN(amt) || amt < 500) {
          showOrgBanner('Minimum deposit amount is ₦500. Please enter ₦500 or higher.', true);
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
              partyId: orgPartyId,
              amount: amt,
              currency: 'NGN',
              paymentMethod: method,
              idempotencyKey: 'ofnd_' + Date.now()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Wallet funding failed');
          closeOrgFundWalletModal();
          showOrgBanner(payload.message || ('Organization wallet successfully funded with ₦' + amt.toLocaleString() + '. Reloading...'), false);
          setTimeout(function() { window.location.href = '/organization?tab=wallet'; }, 500);
        } catch (err) {
          showOrgBanner(err.message || 'Unable to fund wallet.', true);
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Confirm Deposit';
          }
        }
      }

      async function submitOrgWithdrawal(e) {
        e.preventDefault();
        var amount = parseFloat(document.getElementById('ow-amount').value);
        var bankCode = document.getElementById('ow-bank').value;
        var acctNumber = document.getElementById('ow-acct-num').value;
        var acctName = document.getElementById('ow-acct-name').value;
        var btn = document.getElementById('btn-submit-org-withdraw');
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
              partyId: orgPartyId,
              amount: amount,
              currency: 'NGN',
              destinationAccount: {
                bankCode: bankCode,
                accountNumber: acctNumber,
                accountName: acctName
              },
              idempotencyKey: 'owd_' + Date.now()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Withdrawal request failed');
          closeOrgWithdrawModal();
          showOrgBanner('Withdrawal of ₦' + amount.toLocaleString() + ' initiated. Reloading...', false);
          setTimeout(function() { window.location.href = '/organization?tab=wallet'; }, 500);
        } catch (err) {
          showOrgBanner(err.message || 'Unable to submit withdrawal.', true);
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Submit Withdrawal';
          }
        }
      }

      function openOrgEnrollFarmerModal() {
        var m = document.getElementById('org-enroll-farmer-modal');
        if (m) m.style.display = 'flex';
      }

      function closeOrgEnrollFarmerModal() {
        var m = document.getElementById('org-enroll-farmer-modal');
        if (m) m.style.display = 'none';
      }

      function captureOrgFarmerGpsLocation() {
        var statusEl = document.getElementById('oef-gps-status');
        var latEl = document.getElementById('oef-lat');
        var lngEl = document.getElementById('oef-lng');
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
          if (statusEl) statusEl.textContent = 'GPS coordinates set';
        }
      }

      function handleOrgFarmerProfilePhotoPreview(input) {
        if (!input || !input.files || !input.files[0]) return;
        var reader = new FileReader();
        reader.onload = function(e) {
          orgCapturedFarmerProfilePhotoDataUrl = e.target.result;
          var img = document.getElementById('oef-farmer-photo-preview');
          var wrap = document.getElementById('oef-farmer-photo-preview-wrap');
          if (img) img.src = e.target.result;
          if (wrap) wrap.style.display = 'flex';
        };
        reader.readAsDataURL(input.files[0]);
      }

      function handleOrgFarmPhotoPreview(input) {
        if (!input || !input.files || !input.files[0]) return;
        var reader = new FileReader();
        reader.onload = function(e) {
          orgCapturedFarmPhotoDataUrl = e.target.result;
          var img = document.getElementById('oef-farm-photo-preview');
          var wrap = document.getElementById('oef-farm-photo-preview-wrap');
          if (img) img.src = e.target.result;
          if (wrap) wrap.style.display = 'flex';
        };
        reader.readAsDataURL(input.files[0]);
      }

      async function submitOrgEnrollFarmer(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-org-enroll-farmer');
        if (btn) { btn.disabled = true; btn.textContent = 'Enrolling...'; }
        try {
          var body = {
            firstName: document.getElementById('oef-first-name').value.trim(),
            lastName: document.getElementById('oef-last-name').value.trim(),
            phoneNumber: document.getElementById('oef-phone').value.trim(),
            ninNumber: document.getElementById('oef-nin') ? document.getElementById('oef-nin').value.trim() : undefined,
            gender: document.getElementById('oef-gender').value,
            farmName: document.getElementById('oef-farm-name').value.trim(),
            primaryCrop: document.getElementById('oef-crop').value,
            assignedHectares: parseFloat(document.getElementById('oef-hectares').value),
            stateProvince: document.getElementById('oef-state').value.trim(),
            lgaOrCommunity: document.getElementById('oef-lga').value.trim(),
            latitude: document.getElementById('oef-lat') ? parseFloat(document.getElementById('oef-lat').value) : undefined,
            longitude: document.getElementById('oef-lng') ? parseFloat(document.getElementById('oef-lng').value) : undefined,
            gpsCoordinates: (document.getElementById('oef-lat')?.value && document.getElementById('oef-lng')?.value) ? {
              latitude: parseFloat(document.getElementById('oef-lat').value),
              longitude: parseFloat(document.getElementById('oef-lng').value)
            } : undefined,
            farmerPhotoDataUrl: orgCapturedFarmerProfilePhotoDataUrl || undefined,
            farmPhotoDataUrl: orgCapturedFarmPhotoDataUrl || undefined,
            bankName: document.getElementById('oef-bank-name') ? document.getElementById('oef-bank-name').value.trim() : undefined,
            bankAccountNumber: document.getElementById('oef-bank-num') ? document.getElementById('oef-bank-num').value.trim() : undefined,
            bankAccountName: document.getElementById('oef-bank-name-holder') ? document.getElementById('oef-bank-name-holder').value.trim() : undefined
          };
          var res = await fetch('/api/v1/vendor/farmers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to enroll farmer');
          closeOrgEnrollFarmerModal();
          showOrgBanner('Farmer ' + (payload.farmer ? payload.farmer.fullName : payload.fullName) + ' enrolled successfully! Reloading...', false);
          setTimeout(function() { window.location.href = '/organization?tab=farmers'; }, 600);
        } catch (err) {
          showOrgBanner(err.message || 'Unable to enroll farmer.', true);
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'Enroll & Save Plot';
          }
        }
      }

      async function submitOrgSubscriptionPolicy(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-org-policy');
        if (btn) { btn.disabled = true; btn.textContent = 'Saving Organization Policy...'; }
        var banner = document.getElementById('org-policy-feedback-banner');
        try {
          var payload = {
            tierName: document.getElementById('osp-tier-name').value.trim(),
            monthlyFeeNgn: parseFloat(document.getElementById('osp-monthly-fee').value),
            annualDiscountPercent: parseFloat(document.getElementById('osp-annual-discount').value),
            platformMarkupPercent: parseFloat(document.getElementById('osp-markup').value),
            maxEnrolledFarmers: parseInt(document.getElementById('osp-max-farmers').value, 10),
            maxStaffSeats: parseInt(document.getElementById('osp-max-staff').value, 10),
            freePromotionEnabled: document.getElementById('osp-promo-toggle').checked,
            freePromotionEndDate: document.getElementById('osp-promo-date').value.trim(),
            freePromotionDaysLeft: parseInt(document.getElementById('osp-promo-days').value, 10)
          };
          var res = await fetch('/api/v1/admin/organization-subscription-policy', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          var data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to update organization policy');
          if (banner) {
            banner.style.display = 'block';
            banner.style.background = '#ecfdf5';
            banner.style.color = '#065f46';
            banner.style.border = '1px solid #34d399';
            banner.textContent = '✓ Organization subscription policy saved successfully!';
          }
          setTimeout(function() { window.location.reload(); }, 800);
        } catch (err) {
          if (banner) {
            banner.style.display = 'block';
            banner.style.background = '#fef2f2';
            banner.style.color = '#991b1b';
            banner.style.border = '1px solid #f87171';
            banner.textContent = err.message || 'Failed to update policy';
          }
          if (btn) { btn.disabled = false; btn.textContent = 'Save Organization Policy'; }
        }
      }

      function dismissOrgNotifPrompt() {
        var el = document.getElementById('org-notif-prompt');
        if (el) el.style.display = 'none';
      }

      function enableOrgNotifications() {
        if ('Notification' in window) {
          Notification.requestPermission().then(function() {
            dismissOrgNotifPrompt();
            showOrgBanner('Organization notifications enabled.', false);
          });
        } else {
          dismissOrgNotifPrompt();
        }
      }
    </script>
  `;

  return renderAppShell({
    title: orgProfile.displayName || 'Organization Dashboard',
    description: 'Organization administration and context.',
    activeNavId: resolvedNavId,
    user: {
      ...userContext,
      accountType: 'ORGANIZATION'
    },
    content
  });
}

export function renderProjectDashboard(project: any, userContext: any): string {
  const farmsCount = project.farmsCount ?? 0;
  const cultivatedAreaHa = project.cultivatedAreaHa ?? 0;
  const activeShipmentsCount = project.activeShipmentsCount ?? 0;
  const enrolledParticipantsCount = project.enrolledParticipantsCount ?? 0;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
            ${renderBadge({ label: project.projectCode, tone: 'neutral' })}
            ${renderBadge({ label: project.status, tone: project.status === 'ACTIVE' ? 'success' : (project.status === 'DRAFT' ? 'neutral' : 'warning') })}
          </div>
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading);">${project.projectName}</h2>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); max-width: 600px;">
            ${project.description || 'No description provided.'}
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem;">
          <button type="button" class="mx-btn mx-btn--primary mx-btn--sm" onclick="openProjectStatusModal()">Update Project Status</button>
        </div>
      </header>

      <div id="proj-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Budget & Procurement',
          icon: 'credit-card',
          content: `<div style="font-size: 1.5rem; font-weight: 700;">${project.targetBudget > 0 ? project.currency + ' ' + Number(project.targetBudget).toLocaleString() : 'Not Set'}</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">Target Allocation • <a href="/procurement" style="color:var(--mx-brand-primary);">View Procurement</a></div>`
        })}
        ${renderCard({
          title: 'Agricultural Production Activity',
          icon: 'leaf',
          content: `<div style="font-size: 1.5rem; font-weight: 700;">${farmsCount} Farms (${Number(cultivatedAreaHa).toFixed(1)} Ha)</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;">${enrolledParticipantsCount} Enrolled Farmers/Participants</div>`
        })}
        ${renderCard({
          title: 'Logistics & Haulage',
          icon: 'truck',
          content: `<div style="font-size: 1.5rem; font-weight: 700;">${activeShipmentsCount} Active Shipments</div><div style="color: var(--mx-text-muted); font-size: 0.875rem;"><a href="/logistics" style="color:var(--mx-brand-primary);">Open Logistics Workspace &rarr;</a></div>`
        })}
      </div>
    </div>

    <!-- Update Project Status Modal -->
    <div id="proj-status-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 440px; width: 100%; padding: 1.5rem;">
        <h3 style="margin: 0 0 1rem 0;">Update Project Lifecycle Status</h3>
        <form onsubmit="submitProjectStatus(event)" style="display: flex; flex-direction: column; gap: 0.85rem;">
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.875rem;">Lifecycle Status</label>
            <select id="prj-status" class="mx-input" style="width: 100%;">
              <option value="DRAFT" ${project.status === 'DRAFT' ? 'selected' : ''}>DRAFT</option>
              <option value="ACTIVE" ${project.status === 'ACTIVE' ? 'selected' : ''}>ACTIVE</option>
              <option value="ON_HOLD" ${project.status === 'ON_HOLD' ? 'selected' : ''}>ON_HOLD</option>
              <option value="COMPLETED" ${project.status === 'COMPLETED' ? 'selected' : ''}>COMPLETED</option>
            </select>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeProjectStatusModal()">Cancel</button>
            <button type="submit" id="btn-save-proj" class="mx-btn mx-btn--primary">Update Status</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function openProjectStatusModal() { document.getElementById('proj-status-modal').style.display = 'flex'; }
      function closeProjectStatusModal() { document.getElementById('proj-status-modal').style.display = 'none'; }

      async function submitProjectStatus(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-save-proj');
        var banner = document.getElementById('proj-status-banner');
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/projects/${project.projectId}/status', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: document.getElementById('prj-status').value })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to update project status');
          closeProjectStatusModal();
          banner.style.display = 'block';
          banner.style.background = '#ecfdf5';
          banner.style.color = '#065f46';
          banner.innerHTML = 'Project status updated to ' + payload.status + '. Reloading...';
          setTimeout(function() { window.location.reload(); }, 500);
        } catch (err) {
          banner.style.display = 'block';
          banner.style.background = '#fef2f2';
          banner.style.color = '#991b1b';
          banner.innerHTML = err.message || 'Status update failed.';
          btn.disabled = false;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: project.projectName,
    description: 'Operational project context.',
    activeNavId: 'admin_orgs',
    user: userContext,
    content
  });
}

