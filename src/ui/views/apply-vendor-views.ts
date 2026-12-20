/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module — Farmer Application & TR3 Vendor Verification View
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderIcon } from '../icons.ts';
import { renderBadge } from '../components/badges.ts';

export function renderApplyVendorPage(context: any): string {
  const user = context?.user || {};
  const party = context?.party || {};
  const roles: string[] = context?.roles || party?.roles || [];
  const isAlreadyVendor = roles.includes('SUPPLIER') ||
    user?.accountType === 'VENDOR' ||
    party?.kycTier === 'TIER_3_BIOMETRIC_LEGAL' ||
    (user?.identityVerification?.status === 'VERIFIED' && roles.includes('SUPPLIER'));

  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Farmer';
  const existingNIN = user.identityVerification?.idNumber || '';
  const existingPhone = user.phoneNumber || '';

  const content = `
    <div style="max-width: 950px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.75rem;">
      <!-- Page Header Banner -->
      <div style="background: #ffffff; border: 1px solid var(--mx-border, #E2E8F0); border-radius: 12px; padding: 1.75rem 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 0.35rem;">
            <div style="width: 42px; height: 42px; border-radius: 10px; background: rgba(19, 119, 73, 0.12); color: #137749; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
              ${renderIcon('award', { size: 24 })}
            </div>
            <div>
              <h1 style="font-size: 1.6rem; font-weight: 800; color: #123C32; margin: 0;">Apply to Become a Vendor</h1>
              <span style="font-size: 0.85rem; color: #64748B;">Tier 3 (TR3) Commercial Vendor & Supplier Verification</span>
            </div>
          </div>
          <p style="color: #64748B; font-size: 0.9rem; margin: 0.25rem 0 0 0; max-width: 650px;">
            Upgrade your Farmer Personal Account to an authorized Tier 3 (TR3) Commercial Vendor. Complete your biometric legal verification to upload commodities, manage physical inventory, and receive direct escrow settlements.
          </p>
        </div>
        <div>
          ${isAlreadyVendor
            ? `<span class="mx-badge mx-badge--success" style="font-size: 0.85rem; padding: 0.4rem 0.95rem; background: #D1FAE5; color: #065F46; border: 1px solid #A7F3D0; font-weight: 700; border-radius: 20px;">✓ TR3 VERIFIED VENDOR</span>`
            : `<span class="mx-badge mx-badge--warning" style="font-size: 0.85rem; padding: 0.4rem 0.95rem; background: #FEF3C7; color: #92400E; border: 1px solid #FDE68A; font-weight: 700; border-radius: 20px;">⚡ VERIFICATION REQUIRED</span>`}
        </div>
      </div>

      <!-- Feedback Banner -->
      <div id="vendor-app-status-banner" role="status" aria-live="polite" style="display: none; padding: 1rem 1.25rem; border-radius: var(--mx-radius-md); font-weight: 600;"></div>

      ${isAlreadyVendor ? `
        <!-- Already Verified TR3 Vendor Card -->
        <div style="background: #F0FDF4; border: 1.5px solid #86EFAC; border-radius: 12px; padding: 2rem; display: flex; flex-direction: column; gap: 1.25rem;">
          <div style="display: flex; gap: 1rem; align-items: flex-start;">
            <div style="color: #16A34A; flex-shrink: 0; margin-top: 2px;">
              ${renderIcon('check-circle', { size: 32 })}
            </div>
            <div>
              <h3 style="margin: 0 0 0.5rem 0; color: #166534; font-size: 1.25rem; font-weight: 800;">Your Account is Officially TR3 Verified</h3>
              <p style="margin: 0; color: #14532D; font-size: 0.925rem; line-height: 1.6;">
                You have fulfilled all Tier 3 (TR3) Biometric & Legal Identity Requirements. As a verified vendor, you have full authority to upload agricultural commodities, register inventory batches, adjust warehouse lots, and manage customer orders.
              </p>
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-top: 0.5rem; background: #ffffff; padding: 1.25rem; border-radius: 8px; border: 1px solid #DCFCE7;">
            <div>
              <span style="font-size: 0.75rem; text-transform: uppercase; color: #64748B; font-weight: 700;">Account Status</span>
              <div style="font-weight: 700; color: #166534; margin-top: 0.2rem;">Verified Commercial Vendor</div>
            </div>
            <div>
              <span style="font-size: 0.75rem; text-transform: uppercase; color: #64748B; font-weight: 700;">KYC Tier Level</span>
              <div style="font-weight: 700; color: #166534; margin-top: 0.2rem;">Tier 3 (Biometric Legal)</div>
            </div>
            <div>
              <span style="font-size: 0.75rem; text-transform: uppercase; color: #64748B; font-weight: 700;">Marketplace Privileges</span>
              <div style="font-weight: 700; color: #166534; margin-top: 0.2rem;">Full Listing & Inventory Access</div>
            </div>
          </div>

          <div style="display: flex; gap: 1rem; flex-wrap: wrap; margin-top: 0.5rem;">
            <a href="/vendor-workspace?tab=inputs" class="mx-btn mx-btn-primary" style="background: #137749; text-decoration: none; font-weight: 700; padding: 0.75rem 1.5rem;">
              <span>Go to Vendor Workspace & Post Stocks</span> &rarr;
            </a>
            <a href="/buyer-workspace?tab=dashboard" class="mx-btn mx-btn-secondary" style="text-decoration: none; font-weight: 600; padding: 0.75rem 1.25rem;">
              <span>Return to Farmer Dashboard</span>
            </a>
          </div>
        </div>
      ` : `
        <!-- TR3 Vendor Verification Application Form -->
        <form id="vendor-application-form" onsubmit="handleVendorAppSubmit(event)" style="display: flex; flex-direction: column; gap: 1.5rem;">
          <!-- Step 1: Biometric & Identity Verification (TR3) -->
          <div style="background: #ffffff; border: 1px solid var(--mx-border, #E2E8F0); border-radius: 12px; padding: 1.75rem 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
            <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 1.25rem; border-bottom: 1px solid #F1F5F9; padding-bottom: 0.75rem;">
              <span style="width: 28px; height: 28px; border-radius: 50%; background: #137749; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem;">1</span>
              <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #0F172A;">Biometric & Legal Identity Verification (Tier 3)</h3>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.25rem;">
              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Identity Document Type <span style="color: #DC2626;">*</span>
                </label>
                <select id="vapp-id-type" required class="mx-input" style="width: 100%;">
                  <option value="NIN" selected>National Identity Number (NIN)</option>
                  <option value="BVN">Bank Verification Number (BVN)</option>
                </select>
                <small style="color: #64748B; font-size: 0.75rem;">Must be verified against official national database</small>
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  11-Digit NIN or BVN Number <span style="color: #DC2626;">*</span>
                </label>
                <input type="text" id="vapp-id-number" required maxlength="11" pattern="\\d{11}" placeholder="e.g. 12345678901" value="${escapeHtml(existingNIN)}" class="mx-input" style="width: 100%; font-family: monospace; letter-spacing: 0.05em;" />
                <small style="color: #64748B; font-size: 0.75rem;">Strictly 11 numeric digits</small>
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Full Legal Name (as on ID) <span style="color: #DC2626;">*</span>
                </label>
                <input type="text" id="vapp-legal-name" required placeholder="e.g. Ibrahim Bello" value="${escapeHtml(fullName)}" class="mx-input" style="width: 100%;" />
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Date of Birth <span style="color: #DC2626;">*</span>
                </label>
                <input type="date" id="vapp-dob" required value="1988-06-15" class="mx-input" style="width: 100%;" />
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Registered Phone Number <span style="color: #DC2626;">*</span>
                </label>
                <input type="tel" id="vapp-phone" required placeholder="e.g. +2348011223344" value="${escapeHtml(existingPhone)}" class="mx-input" style="width: 100%;" />
              </div>
            </div>
          </div>

          <!-- Step 2: Commercial Agricultural Enterprise Details -->
          <div style="background: #ffffff; border: 1px solid var(--mx-border, #E2E8F0); border-radius: 12px; padding: 1.75rem 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
            <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 1.25rem; border-bottom: 1px solid #F1F5F9; padding-bottom: 0.75rem;">
              <span style="width: 28px; height: 28px; border-radius: 50%; background: #137749; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem;">2</span>
              <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #0F172A;">Commercial Enterprise & Supply Details</h3>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.25rem;">
              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Trade / Farm Enterprise Name <span style="color: #DC2626;">*</span>
                </label>
                <input type="text" id="vapp-business-name" required placeholder="e.g. Bello Integrated Agro Ventures" value="${escapeHtml(fullName)} Agro Enterprise" class="mx-input" style="width: 100%;" />
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Tax Identification Number (TIN) <span style="color: #64748B; font-weight: 400;">(Optional)</span>
                </label>
                <input type="text" id="vapp-tin" placeholder="e.g. TIN-12345678" class="mx-input" style="width: 100%;" />
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Primary Commodities Supplied <span style="color: #DC2626;">*</span>
                </label>
                <select id="vapp-primary-commodity" required class="mx-input" style="width: 100%;">
                  <option value="MAIZE" selected>White & Yellow Maize</option>
                  <option value="SOYBEANS">Grade 1 Soybeans</option>
                  <option value="PADDY_RICE">Paddy & Milled Rice</option>
                  <option value="SORGHUM">Commercial Sorghum</option>
                  <option value="COWPEA">Cowpea / Beans</option>
                  <option value="CASSAVA">Cassava Tubers & Flour</option>
                  <option value="FERTILIZER">Agricultural Fertilizer (NPK/Urea)</option>
                  <option value="SEEDS">Certified Hybrid Seeds</option>
                </select>
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Estimated Monthly Supply Capacity (Metric Tons) <span style="color: #DC2626;">*</span>
                </label>
                <input type="number" id="vapp-capacity" required min="1" max="10000" value="50" class="mx-input" style="width: 100%;" />
              </div>

              <div style="grid-column: 1 / -1;">
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Warehouse / Depot / Aggregation Center Address <span style="color: #DC2626;">*</span>
                </label>
                <input type="text" id="vapp-warehouse" required placeholder="e.g. Km 4 Zaria-Kano Road, Central Grain Depots, Kaduna State" value="Zaria Central Aggregation Depot, Kaduna State" class="mx-input" style="width: 100%;" />
              </div>
            </div>
          </div>

          <!-- Step 3: Commercial Settlement Bank Account -->
          <div style="background: #ffffff; border: 1px solid var(--mx-border, #E2E8F0); border-radius: 12px; padding: 1.75rem 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
            <div style="display: flex; align-items: center; gap: 0.65rem; margin-bottom: 1.25rem; border-bottom: 1px solid #F1F5F9; padding-bottom: 0.75rem;">
              <span style="width: 28px; height: 28px; border-radius: 50%; background: #137749; color: #ffffff; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 0.85rem;">3</span>
              <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #0F172A;">Commercial Settlement Bank Account</h3>
            </div>

            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 1.25rem;">
              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Bank Name <span style="color: #DC2626;">*</span>
                </label>
                <select id="vapp-bank-name" required class="mx-input" style="width: 100%;">
                  <option value="Access Bank">Access Bank</option>
                  <option value="Zenith Bank" selected>Zenith Bank</option>
                  <option value="First Bank of Nigeria">First Bank of Nigeria</option>
                  <option value="Guaranty Trust Bank (GTBank)">Guaranty Trust Bank (GTBank)</option>
                  <option value="United Bank for Africa (UBA)">United Bank for Africa (UBA)</option>
                  <option value="Sterling Bank">Sterling Bank</option>
                  <option value="Fidelity Bank">Fidelity Bank</option>
                  <option value="Stanbic IBTC Bank">Stanbic IBTC Bank</option>
                  <option value="Jaiz Bank">Jaiz Bank</option>
                </select>
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  10-Digit NUBAN Account Number <span style="color: #DC2626;">*</span>
                </label>
                <input type="text" id="vapp-account-number" required maxlength="10" pattern="\\d{10}" placeholder="e.g. 0123456789" value="0123456789" class="mx-input" style="width: 100%; font-family: monospace; letter-spacing: 0.05em;" />
              </div>

              <div>
                <label style="display: block; font-size: 0.85rem; font-weight: 600; color: #334155; margin-bottom: 0.35rem;">
                  Account Beneficiary Name <span style="color: #DC2626;">*</span>
                </label>
                <input type="text" id="vapp-account-name" required placeholder="e.g. Ibrahim Bello" value="${escapeHtml(fullName)}" class="mx-input" style="width: 100%;" />
              </div>
            </div>
          </div>

          <!-- Step 4: Declaration & Submission -->
          <div style="background: #ffffff; border: 1px solid var(--mx-border, #E2E8F0); border-radius: 12px; padding: 1.75rem 2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; flex-direction: column; gap: 1.25rem;">
            <div style="display: flex; gap: 0.75rem; align-items: flex-start;">
              <input type="checkbox" id="vapp-terms" required style="margin-top: 0.25rem; width: 18px; height: 18px; accent-color: #137749;" />
              <label for="vapp-terms" style="font-size: 0.875rem; color: #334155; line-height: 1.5;">
                I hereby declare that all biometric identification, business representation, and settlement banking details provided above are true and accurate. I acknowledge that commercial marketplace transactions are subject to standard quality inspections, 1% platform fee deduction, and escrow release terms upon buyer delivery confirmation.
              </label>
            </div>

            <div style="display: flex; justify-content: flex-end; gap: 1rem; flex-wrap: wrap;">
              <a href="/buyer-workspace?tab=dashboard" class="mx-btn mx-btn-secondary" style="text-decoration: none; padding: 0.85rem 1.5rem; font-weight: 600;">
                Cancel
              </a>
              <button type="submit" id="btn-submit-vapp" class="mx-btn mx-btn-primary" style="background: #137749; padding: 0.85rem 2rem; font-size: 1rem; font-weight: 700; border: none; cursor: pointer; display: inline-flex; align-items: center; gap: 0.5rem;">
                ${renderIcon('shield-check', { size: 20 })}
                <span>Submit TR3 Verification & Upgrade to Vendor</span>
              </button>
            </div>
          </div>
        </form>
      `}
    </div>

    <script>
      async function handleVendorAppSubmit(e) {
        e.preventDefault();
        var banner = document.getElementById('vendor-app-status-banner');
        var btn = document.getElementById('btn-submit-vapp');
        if (btn) {
          btn.disabled = true;
          btn.innerHTML = '<span>Verifying Biometric Legal Records...</span>';
        }

        var payload = {
          idType: document.getElementById('vapp-id-type').value,
          idNumber: document.getElementById('vapp-id-number').value.trim(),
          legalName: document.getElementById('vapp-legal-name').value.trim(),
          dob: document.getElementById('vapp-dob').value,
          phone: document.getElementById('vapp-phone').value.trim(),
          businessName: document.getElementById('vapp-business-name').value.trim(),
          tin: document.getElementById('vapp-tin').value.trim(),
          primaryCommodity: document.getElementById('vapp-primary-commodity').value,
          capacityMt: parseFloat(document.getElementById('vapp-capacity').value) || 50,
          warehouseLocation: document.getElementById('vapp-warehouse').value.trim(),
          bankName: document.getElementById('vapp-bank-name').value,
          accountNumber: document.getElementById('vapp-account-number').value.trim(),
          accountName: document.getElementById('vapp-account-name').value.trim()
        };

        try {
          var res = await fetch('/api/v1/farmer/apply-vendor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          var data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Failed to submit vendor application');
          }

          if (banner) {
            banner.style.display = 'block';
            banner.style.background = '#DCFCE7';
            banner.style.border = '1.5px solid #22C55E';
            banner.style.color = '#15803D';
            banner.innerHTML = '✓ ' + (data.message || 'TR3 Vendor Verification Successful! Redirecting to Vendor Workspace...');
          }

          setTimeout(function() {
            window.location.href = data.redirectUrl || '/vendor-workspace?tab=inputs';
          }, 1500);

        } catch (err) {
          if (banner) {
            banner.style.display = 'block';
            banner.style.background = '#FEE2E2';
            banner.style.border = '1.5px solid #EF4444';
            banner.style.color = '#B91C1C';
            banner.textContent = '✕ ' + err.message;
          }
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<span>Submit TR3 Verification & Upgrade to Vendor</span>';
          }
        }
      }
    </script>
  `;

  return renderAppShell({
    title: 'Apply to Become a Vendor — TR3 Verification',
    description: 'Tier 3 (TR3) Commercial Vendor & Supplier Verification for Farmers',
    activeNavId: 'apply_vendor',
    user: {
      ...user,
      fullName,
      roles,
      activeRole: roles[0] || 'FARMER',
      partyId: user?.partyId || party?.partyId,
      accountType: user?.accountType || 'PERSONAL',
      staffAssignment: user?.staffAssignment || context?.staffAssignment,
      subscriptionPolicy: user?.subscriptionPolicy || context?.subscriptionPolicy
    },
    content
  });
}
