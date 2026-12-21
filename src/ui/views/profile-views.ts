/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Profile & Agricultural Passport UI View
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements 360° Agricultural Identity, KYC Verification Tier, Farmland Summary,
 * and Lifetime Transaction Ledger inside the unified App Shell.
 */

import type { UserProfileView } from '../../types/auth-profile-dashboard.ts';
import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge, renderDomainStatusBadge } from '../components/badges.ts';
import { renderButton } from '../components/buttons.ts';
import { renderIcon } from '../icons.ts';

export function renderProfilePage(profile: UserProfileView): string {
  const accountBadge = renderDomainStatusBadge(profile.accountStatus);
  const kycBadge = renderDomainStatusBadge(profile.agriculturalIdentity.kycTier);

  const isVendor = profile.accountType === 'VENDOR' || profile.roles.includes('SUPPLIER') || profile.roles.includes('AGGREGATOR');
  const isOrganization = profile.accountType === 'ORGANIZATION';
  const isPersonal = profile.accountType === 'PERSONAL' && !isVendor && !isOrganization;
  const isIdentityVerified = profile.identityVerification?.status === 'VERIFIED' && profile.identityVerification?.verified;
  const isOrgVerified = profile.organizationVerification?.status === 'VERIFIED' && profile.organizationVerification?.verified;

  const passportContent = `
    <div style="display: flex; flex-direction: column; gap: 1rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted);">Account Type</span>
        <span style="font-weight: 700; color: var(--mx-text-heading);">${profile.accountType === 'FARMER' ? 'Farmer Account' : profile.accountType === 'VENDOR' ? 'Vendor / Supplier' : profile.accountType === 'ORGANIZATION' ? 'Organization' : 'Personal Account'}</span>
      </div>

      ${(profile.accountType === 'FARMER' || (profile.roles && profile.roles.includes('FARMER'))) ? `
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted);">Farm Verification</span>
        <div style="display: flex; align-items: center; gap: 0.4rem;">
          ${renderBadge({ label: `${profile.agriculturalIdentity.registeredFarmsCount} Farm Plots Registered`, tone: 'success' })}
          <a href="/farm-verification" class="mx-btn mx-btn-sm mx-btn-primary" style="padding: 0.2rem 0.5rem; font-size: 0.75rem; text-decoration: none;">Verify Farm &rarr;</a>
        </div>
      </div>
      ` : ''}

      ${(isVendor || isPersonal || isOrganization) ? `
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted);">${isVendor ? 'Vendor Identity Status' : isOrganization ? 'Representative Identity (NIN/BVN)' : 'Personal Identity Status'}</span>
        ${isIdentityVerified
          ? renderBadge({ label: `${profile.identityVerification?.method || 'ID'} Verified`, tone: 'success' })
          : `<div style="display: flex; align-items: center; gap: 0.4rem;">
              ${renderBadge({ label: 'Unverified (NIN/BVN Required)', tone: 'warning' })}
              <button type="button" class="mx-btn mx-btn-sm mx-btn-primary" onclick="openProfileVerifyModal()" style="padding: 0.2rem 0.5rem; font-size: 0.75rem;">Verify</button>
            </div>`}
      </div>
      ` : ''}

      ${isOrganization ? `
      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted);">CAC & TIN Verification</span>
        ${isOrgVerified
          ? renderBadge({ label: `CAC (${profile.organizationVerification?.cacNumber}) & TIN Verified`, tone: 'success' })
          : `<div style="display: flex; align-items: center; gap: 0.4rem;">
              ${renderBadge({ label: 'CAC & TIN Pending', tone: 'warning' })}
              <a href="/verify-organization?userId=${profile.userId}&returnUrl=/profile" class="mx-btn mx-btn-sm mx-btn-primary" style="padding: 0.2rem 0.5rem; font-size: 0.75rem; text-decoration: none;">Verify CAC/TIN</a>
            </div>`}
      </div>
      ` : ''}

      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted);">Global Party ID</span>
        <code style="font-weight: 700; color: var(--mx-text-heading);">${profile.partyId}</code>
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted);">KYC Verification Tier</span>
        ${kycBadge}
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted);">Registered Farmland</span>
        <span style="font-weight: 700; color: var(--mx-text-heading);">${profile.agriculturalIdentity.totalHectares} ha (${profile.agriculturalIdentity.registeredFarmsCount} plots)</span>
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.75rem; border-bottom: 1px solid var(--mx-border);">
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted);">Active Commodities</span>
        <span style="font-weight: 600; font-size: 0.875rem;">${profile.agriculturalIdentity.activeCommodities.join(', ') || 'Maize, Soybeans'}</span>
      </div>

      <div>
        <span style="font-size: 0.84375rem; color: var(--mx-text-muted); display: block; margin-bottom: 0.5rem;">Assigned Platform Roles</span>
        <div style="display: flex; gap: 0.35rem; flex-wrap: wrap;">
          ${profile.roles.map(r => renderBadge({ label: r, tone: 'primary' })).join('')}
        </div>
      </div>
    </div>
  `;

  const personalInfoContent = `
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem;">
      <div>
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted); display: block;">Full Legal Name</span>
        <span style="font-weight: 700; font-size: 1rem; color: var(--mx-text-heading);">${profile.personalInfo.fullName}</span>
      </div>
      <div>
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted); display: block;">Email Address</span>
        <span style="font-weight: 600; font-size: 0.9375rem;">${profile.personalInfo.email}</span>
      </div>
      <div>
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted); display: block;">Phone Number</span>
        <span style="font-weight: 600; font-size: 0.9375rem;">${profile.personalInfo.phoneNumber}</span>
      </div>
      <div>
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted); display: block;">Geographic Jurisdiction</span>
        <span style="font-weight: 600; font-size: 0.9375rem;">${profile.personalInfo.city}, ${profile.personalInfo.state}, ${profile.personalInfo.country}</span>
      </div>
    </div>
  `;

  const activityContent = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem;">
      <div style="padding: 1rem; background-color: var(--mx-surface-muted); border-radius: var(--mx-radius-md);">
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted); display: block;">Scale Weigh Tickets</span>
        <span style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-primary); font-family: var(--mx-font-mono);">${profile.activitySummary.lifetimeTicketsCount}</span>
      </div>
      <div style="padding: 1rem; background-color: var(--mx-surface-muted); border-radius: var(--mx-radius-md);">
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted); display: block;">Total Volume Delivered</span>
        <span style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-primary); font-family: var(--mx-font-mono);">${profile.activitySummary.lifetimeTransactionVolumeKg.toLocaleString()} kg</span>
      </div>
      <div style="padding: 1rem; background-color: var(--mx-surface-muted); border-radius: var(--mx-radius-md);">
        <span style="font-size: 0.8125rem; color: var(--mx-text-muted); display: block;">Lifetime Disbursed Turnover</span>
        <span style="font-size: 1.5rem; font-weight: 800; color: var(--mx-success-solid); font-family: var(--mx-font-mono);">${profile.activitySummary.currency} ${profile.activitySummary.lifetimeTurnoverValue.toLocaleString()}</span>
      </div>
    </div>
  `;

  const securityContent = `
    <div style="display: flex; flex-direction: column; gap: 0.75rem;">
      ${renderButton({
        label: 'Change Password',
        variant: 'secondary',
        icon: 'lock',
        fullWidth: true,
        onClick: 'promptChangePassword()'
      })}
      ${renderButton({
        label: 'Sign Out',
        variant: 'secondary',
        icon: 'logout',
        fullWidth: true,
        href: '/logout',
        onClick: 'handleLogout(event)'
      })}
      ${renderButton({
        label: 'Sign Out of All Devices',
        variant: 'destructive',
        icon: 'logout',
        fullWidth: true,
        href: '/logout-all',
        onClick: 'handleLogoutAll(event)'
      })}
    </div>
  `;

  const settingsContent = `
    <div id="profile-settings-section" style="display: flex; flex-direction: column; gap: 1.25rem;">
      
      <!-- 1. Theme Setting (Dark / Light Mode) -->
      <div style="padding: 1.15rem; background: var(--mx-surface-muted, #F8FAFC); border-radius: 10px; border: 1px solid var(--mx-border, #E2E8F0);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <strong style="display: flex; align-items: center; gap: 0.45rem; font-size: 0.95rem; color: var(--mx-text-heading, #1E293B);">
              ${renderIcon('sun', { size: 18 })}
              Theme Appearance (Dark / Light Mode)
            </strong>
            <p style="margin: 0.2rem 0 0 0; font-size: 0.8rem; color: var(--mx-text-muted, #64748B);">Switch between classic light mode and dark mode for low-light environments.</p>
          </div>
          <span id="currentThemeBadge" class="mx-badge mx-badge--neutral" style="font-weight: 700; font-size: 0.8rem; padding: 0.25rem 0.65rem;">Light Mode Active</span>
        </div>
        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
          <button type="button" id="btnThemeLight" onclick="setProfileTheme('light')" class="mx-btn" style="flex: 1; min-width: 140px; display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.7rem 1rem; border-radius: 8px; font-weight: 700; cursor: pointer; border: 2px solid #047857; background: #ECFDF5; color: #065F46; transition: all 0.15s ease;">
            ${renderIcon('sun', { size: 18 })}
            <span>☀️ Light Mode</span>
          </button>
          <button type="button" id="btnThemeDark" onclick="setProfileTheme('dark')" class="mx-btn" style="flex: 1; min-width: 140px; display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; padding: 0.7rem 1rem; border-radius: 8px; font-weight: 700; cursor: pointer; border: 1.5px solid #CBD5E1; background: #ffffff; color: #334155; transition: all 0.15s ease;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
            </svg>
            <span>🌙 Dark Mode</span>
          </button>
        </div>
      </div>

      <!-- 2. Language Preference -->
      <div style="padding: 1.15rem; background: var(--mx-surface-muted, #F8FAFC); border-radius: 10px; border: 1px solid var(--mx-border, #E2E8F0);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <strong style="display: flex; align-items: center; gap: 0.45rem; font-size: 0.95rem; color: var(--mx-text-heading, #1E293B);">
              ${renderIcon('globe', { size: 18 })}
              Platform Language Selection
            </strong>
            <p style="margin: 0.2rem 0 0 0; font-size: 0.8rem; color: var(--mx-text-muted, #64748B);">Select your preferred operating language across platform interfaces, invoices, and summaries.</p>
          </div>
          <span id="currentLangBadge" class="mx-badge mx-badge--primary" style="font-weight: 700; text-transform: uppercase; font-size: 0.8rem; padding: 0.25rem 0.65rem;">English (EN)</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 0.65rem;">
          <button type="button" id="btnLang_en" onclick="setProfileLang('en')" class="mx-btn" style="display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.875rem; font-weight: 600; cursor: pointer; border: 2px solid #047857; background: #ECFDF5; color: #065F46; transition: all 0.15s ease;">
            <span>🇬🇧 English</span>
            <code style="font-size: 0.75rem; background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px;">EN</code>
          </button>
          <button type="button" id="btnLang_ha" onclick="setProfileLang('ha')" class="mx-btn" style="display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.875rem; font-weight: 600; cursor: pointer; border: 1.5px solid #CBD5E1; background: #ffffff; color: #334155; transition: all 0.15s ease;">
            <span>🇳🇬 Hausa</span>
            <code style="font-size: 0.75rem; background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px;">HA</code>
          </button>
          <button type="button" id="btnLang_yo" onclick="setProfileLang('yo')" class="mx-btn" style="display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.875rem; font-weight: 600; cursor: pointer; border: 1.5px solid #CBD5E1; background: #ffffff; color: #334155; transition: all 0.15s ease;">
            <span>🇳🇬 Yorùbá</span>
            <code style="font-size: 0.75rem; background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px;">YO</code>
          </button>
          <button type="button" id="btnLang_ig" onclick="setProfileLang('ig')" class="mx-btn" style="display: flex; justify-content: space-between; align-items: center; padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.875rem; font-weight: 600; cursor: pointer; border: 1.5px solid #CBD5E1; background: #ffffff; color: #334155; transition: all 0.15s ease;">
            <span>🇳🇬 Igbo</span>
            <code style="font-size: 0.75rem; background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px;">IG</code>
          </button>
        </div>
      </div>

      <!-- 3. Help & Support Desk -->
      <div style="padding: 1.15rem; background: var(--mx-surface-muted, #F8FAFC); border-radius: 10px; border: 1px solid var(--mx-border, #E2E8F0);">
        <div style="margin-bottom: 0.75rem;">
          <strong style="display: flex; align-items: center; gap: 0.45rem; font-size: 0.95rem; color: var(--mx-text-heading, #1E293B);">
            ${renderIcon('phone', { size: 18 })}
            Help, Guidance &amp; Customer Support
          </strong>
          <p style="margin: 0.2rem 0 0 0; font-size: 0.8rem; color: var(--mx-text-muted, #64748B);">Access platform documentation, operational assistance, live Customer Care chat, and support resolution.</p>
        </div>
        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
          <a href="/support" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.65rem 1.15rem; border-radius: 8px; font-weight: 700; text-decoration: none; background: #047857; border-color: #047857; color: #ffffff;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
            <span>Open Support Desk</span>
          </a>
          <a href="/chat" class="mx-btn mx-btn-outline" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.65rem 1.15rem; border-radius: 8px; font-weight: 700; text-decoration: none; border: 1.5px solid #047857; color: #047857; background: transparent;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <span>Customer Support Chat</span>
          </a>
          <button type="button" onclick="openAskAiModal('ticket')" class="mx-btn mx-btn-secondary" style="display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.65rem 1.15rem; border-radius: 8px; font-weight: 600; cursor: pointer;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            <span>Submit Ticket</span>
          </button>
        </div>
        <div style="margin-top: 0.75rem; padding-top: 0.65rem; border-top: 1px dashed var(--mx-border, #E2E8F0); font-size: 0.8rem; color: var(--mx-text-muted, #64748B); display: flex; gap: 1.5rem; flex-wrap: wrap;">
          <span>📞 Hotline: <strong>+234 (0) 700-MADOX-AGRI</strong></span>
          <span>📧 Support: <strong>support@madox.com</strong></span>
          <span>⏱️ Operations Desk: <strong>24/7 Priority Resolution</strong></span>
        </div>
      </div>

    </div>
  `;

  const vendorBanner = isVendor ? (isIdentityVerified ? `
    <div id="vendor-verified-banner" style="background: #ECFDF5; border: 1.5px solid #10B981; border-radius: var(--mx-radius-md); padding: 1rem 1.25rem; margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
      <div style="display: flex; gap: 0.85rem; align-items: center;">
        <div style="background: #D1FAE5; color: #059669; padding: 0.55rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
          ${renderIcon('shield-check', { size: 24 })}
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <strong style="color: #065F46; font-size: 1rem;">Identity Verified — Authorized Vendor</strong>
            <span class="mx-badge mx-badge--success">Verified</span>
          </div>
          <div style="color: #047857; font-size: 0.85rem; margin-top: 0.2rem;">
            Verified via <strong>${profile.identityVerification?.method || 'NIN/BVN'}</strong> (•••••••${profile.identityVerification?.idNumber ? profile.identityVerification.idNumber.slice(-4) : '••••'}) • Authorized to manage farmers and sell commodities.
          </div>
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <a href="/vendor-workspace" class="mx-btn mx-btn-outline mx-btn-sm" style="text-decoration: none;">Go to Vendor Workspace &rarr;</a>
      </div>
    </div>
  ` : `
    <div id="vendor-verification-banner" style="background: #FFFBEB; border: 1.5px solid #F59E0B; border-radius: var(--mx-radius-md); padding: 1.25rem 1.5rem; margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
      <div style="display: flex; gap: 1rem; align-items: center;">
        <div style="background: #FEF3C7; color: #D97706; padding: 0.65rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
          ${renderIcon('shield', { size: 26 })}
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
            <strong style="color: #92400E; font-size: 1.05rem;">Identity Verification Required (Vendor Account)</strong>
            <span class="mx-badge mx-badge--warning">Action Required</span>
          </div>
          <p style="margin: 0; font-size: 0.875rem; color: #78350F; line-height: 1.45;">
            You skipped identity verification during registration. As a vendor, you must verify your identity (NIN or BVN) before you are permitted to add farmers under you or add commodities to sell.
          </p>
        </div>
      </div>
      <div style="display: flex; gap: 0.75rem; align-items: center;">
        <button type="button" class="mx-btn mx-btn-primary" onclick="openProfileVerifyModal()" style="display: inline-flex; align-items: center; gap: 0.5rem; background: #137749; border-color: #137749; color: #ffffff; font-weight: 700; padding: 0.65rem 1.25rem; border-radius: 8px;">
          ${renderIcon('shield-check', { size: 18 })}
          <span>Verify Identity (NIN / BVN)</span>
        </button>
      </div>
    </div>
  `) : isPersonal ? (isIdentityVerified ? `
    <div id="personal-verified-banner" style="background: #ECFDF5; border: 1.5px solid #10B981; border-radius: var(--mx-radius-md); padding: 1rem 1.25rem; margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
      <div style="display: flex; gap: 0.85rem; align-items: center;">
        <div style="background: #D1FAE5; color: #059669; padding: 0.55rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
          ${renderIcon('shield-check', { size: 24 })}
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <strong style="color: #065F46; font-size: 1rem;">Identity Verified — Personal Account</strong>
            <span class="mx-badge mx-badge--success">Verified</span>
          </div>
          <div style="color: #047857; font-size: 0.85rem; margin-top: 0.2rem;">
            Verified via <strong>${profile.identityVerification?.method || 'NIN/BVN'}</strong> (•••••••${profile.identityVerification?.idNumber ? profile.identityVerification.idNumber.slice(-4) : '••••'}) • Authorized to purchase commodities on the marketplace.
          </div>
        </div>
      </div>
      <div style="display: flex; gap: 0.5rem;">
        <a href="/buyer-workspace" class="mx-btn mx-btn-outline mx-btn-sm" style="text-decoration: none;">Go to Buyer Workspace &rarr;</a>
      </div>
    </div>
  ` : `
    <div id="personal-verification-banner" style="background: #FFFBEB; border: 1.5px solid #F59E0B; border-radius: var(--mx-radius-md); padding: 1.25rem 1.5rem; margin-bottom: 1.5rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
      <div style="display: flex; gap: 1rem; align-items: center;">
        <div style="background: #FEF3C7; color: #D97706; padding: 0.65rem; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
          ${renderIcon('shield', { size: 26 })}
        </div>
        <div>
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
            <strong style="color: #92400E; font-size: 1.05rem;">Identity Verification Required (Personal Account)</strong>
            <span class="mx-badge mx-badge--warning">Action Required</span>
          </div>
          <p style="margin: 0; font-size: 0.875rem; color: #78350F; line-height: 1.45;">
            Please verify your identity (NIN or BVN) to unlock full personal account marketplace purchasing privileges.
          </p>
        </div>
      </div>
      <div style="display: flex; gap: 0.75rem; align-items: center;">
        <button type="button" class="mx-btn mx-btn-primary" onclick="openProfileVerifyModal()" style="display: inline-flex; align-items: center; gap: 0.5rem; background: #137749; border-color: #137749; color: #ffffff; font-weight: 700; padding: 0.65rem 1.25rem; border-radius: 8px;">
          ${renderIcon('shield-check', { size: 18 })}
          <span>Verify Identity (NIN / BVN)</span>
        </button>
      </div>
    </div>
  `) : '';

  const mainContent = `
    ${vendorBanner}
    <div class="mx-grid-1-2">
      <!-- Left Column: Agricultural Passport & Security -->
      <div>
        ${renderCard({
          title: 'Enterprise Identity & KYC',
          icon: 'shield-check',
          content: passportContent,
          className: 'mb-4'
        })}

        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: 'Security & Sessions',
            icon: 'lock',
            content: securityContent
          })}
        </div>
      </div>

      <!-- Right Column: Personal Data & Platform Settings -->
      <div>
        ${renderCard({
          title: 'Personal & Legal Identification',
          icon: 'user',
          content: personalInfoContent
        })}

        <div style="margin-top: 1.5rem;" id="settings">
          ${renderCard({
            title: 'Settings & Platform Preferences',
            icon: 'settings',
            content: settingsContent
          })}
        </div>

        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: 'Verified Lifetime Operations',
            icon: 'scale',
            content: activityContent
          })}
        </div>

        ${((profile.accountType === 'ORGANIZATION' || profile.roles.includes('ORGANIZATION_ADMIN') || profile.roles.includes('COOPERATIVE_ADMIN')) || (profile.organizationMemberships && profile.organizationMemberships.length > 0)) ? `
        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: 'Organization Context',
            icon: 'building',
            content: `
              <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                ${(profile.organizationMemberships || []).map(m => `
                  <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem; background: var(--mx-surface-muted); border-radius: var(--mx-radius-sm);">
                    <div>
                      <strong style="display: block;">${m.organizationName}</strong>
                      <span style="font-size: 0.8rem; color: var(--mx-text-muted);">Role: ${m.membershipRole} • Status: ${m.status}</span>
                    </div>
                    ${m.status === 'ACTIVE' ? renderButton({
                      label: 'Switch Context',
                      variant: 'outline',
                      size: 'sm',
                      onClick: `handleOrgSwitch('${m.organizationId}')`
                    }) : ''}
                  </div>
                `).join('')}
              </div>
            `
          })}
        </div>
        ` : ''}

        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: 'Notification & Channel Preferences',
            icon: 'bell',
            content: `
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
                <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                  ${renderBadge({ label: `In-App: ${profile.notificationPreferences?.inAppAlerts ? 'ON' : 'OFF'}`, tone: profile.notificationPreferences?.inAppAlerts ? 'success' : 'neutral' })}
                  ${renderBadge({ label: `Email: ${profile.notificationPreferences?.emailAlerts ? 'ON' : 'OFF'}`, tone: profile.notificationPreferences?.emailAlerts ? 'success' : 'neutral' })}
                  ${renderBadge({ label: `SMS: ${profile.notificationPreferences?.smsAlerts ? 'ON' : 'OFF'}`, tone: profile.notificationPreferences?.smsAlerts ? 'success' : 'neutral' })}
                </div>
                <a href="/notifications?tab=preferences" class="mx-btn mx-btn-outline mx-btn-sm" style="text-decoration: none;">
                  Manage Channels &amp; Alerts &rarr;
                </a>
              </div>
            `
          })}
        </div>
      </div>
    </div>

    <!-- Identity Verification Modal for Vendor -->
    <div id="profile-verify-modal" style="display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 2000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: #FAF7F2; border-radius: 12px; max-width: 480px; width: 100%; padding: 2rem; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.25); text-align: center; position: relative;">
        <button type="button" onclick="closeProfileVerifyModal()" style="position: absolute; top: 1rem; right: 1rem; background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #766B62; line-height: 1;">&times;</button>
        
        <div style="width: 52px; height: 52px; border-radius: 50%; background: #E5F2EA; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 1rem; color: #137749;">
          ${renderIcon('shield-check', { size: 26 })}
        </div>

        <h3 style="margin: 0 0 0.5rem 0; font-size: 1.5rem; font-weight: 800; color: #2E2219;">Verify Your Identity</h3>
        <p style="margin: 0 0 1.5rem 0; font-size: 0.9rem; color: #766B62; line-height: 1.45;">
          Choose your verification method and enter your 11-digit number. Once verified, you will immediately be authorized to add farmers and list commodities.
        </p>

        <!-- Method Selection -->
        <div id="pv-method-select" style="display: flex; gap: 1rem; margin-bottom: 1.25rem;">
          <div id="pv-card-nin" onclick="selectPvMethod('NIN')" style="flex: 1; border: 2px solid #137749; background: #ffffff; border-radius: 10px; padding: 1rem 0.75rem; cursor: pointer; text-align: center; transition: all 0.2s;">
            <div style="font-weight: 700; color: #2E2219; font-size: 1rem;">NIN Number</div>
            <div style="font-size: 0.75rem; color: #766B62; margin-top: 0.2rem;">National Identity</div>
          </div>
          <div id="pv-card-bvn" onclick="selectPvMethod('BVN')" style="flex: 1; border: 1.5px solid #E4DDD6; background: #ffffff; border-radius: 10px; padding: 1rem 0.75rem; cursor: pointer; text-align: center; transition: all 0.2s;">
            <div style="font-weight: 700; color: #2E2219; font-size: 1rem;">BVN Number</div>
            <div style="font-size: 0.75rem; color: #766B62; margin-top: 0.2rem;">Bank Verification</div>
          </div>
        </div>

        <!-- Input Field -->
        <div style="text-align: left; margin-bottom: 1.25rem;">
          <label id="pv-input-label" style="display: block; font-weight: 600; font-size: 0.85rem; color: #2E2219; margin-bottom: 0.4rem;">Enter your NIN (11 digits)</label>
          <input type="text" id="pv-id-input" inputmode="numeric" maxlength="11" placeholder="11757815689" style="width: 100%; box-sizing: border-box; padding: 0.75rem 1rem; border: 1.5px solid #D6CECE; border-radius: 8px; font-size: 1rem; letter-spacing: 0.05em;" oninput="this.value = this.value.replace(/\\D/g, '').slice(0, 11); document.getElementById('pv-err').style.display = 'none';">
          <div id="pv-err" style="display: none; color: #dc2626; font-size: 0.8rem; margin-top: 0.4rem;"></div>
        </div>

        <div style="display: flex; gap: 0.75rem; justify-content: flex-end;">
          <button type="button" class="mx-btn mx-btn-secondary" onclick="closeProfileVerifyModal()">Cancel</button>
          <button type="button" id="pv-btn-submit" class="mx-btn mx-btn-primary" onclick="submitProfileVerification()" style="background: #137749; border-color: #137749; font-weight: 700; min-width: 120px;">
            <span id="pv-btn-text">Verify Identity</span>
            <span id="pv-btn-spinner" style="display: none;">Verifying...</span>
          </button>
        </div>
      </div>
    </div>

    <script>
      let currentPvMethod = 'NIN';

      function openProfileVerifyModal() {
        const m = document.getElementById('profile-verify-modal');
        if (m) m.style.display = 'flex';
        selectPvMethod('NIN');
      }

      function closeProfileVerifyModal() {
        const m = document.getElementById('profile-verify-modal');
        if (m) m.style.display = 'none';
      }

      function selectPvMethod(method) {
        currentPvMethod = method;
        const cardNin = document.getElementById('pv-card-nin');
        const cardBvn = document.getElementById('pv-card-bvn');
        const label = document.getElementById('pv-input-label');
        const input = document.getElementById('pv-id-input');
        const err = document.getElementById('pv-err');
        if (err) err.style.display = 'none';

        if (cardNin && cardBvn) {
          if (method === 'NIN') {
            cardNin.style.borderColor = '#137749';
            cardNin.style.borderWidth = '2px';
            cardBvn.style.borderColor = '#E4DDD6';
            cardBvn.style.borderWidth = '1.5px';
            if (label) label.textContent = 'Enter your NIN (11 digits)';
            if (input) { input.placeholder = '11757815689'; input.value = ''; input.focus(); }
          } else {
            cardBvn.style.borderColor = '#137749';
            cardBvn.style.borderWidth = '2px';
            cardNin.style.borderColor = '#E4DDD6';
            cardNin.style.borderWidth = '1.5px';
            if (label) label.textContent = 'Enter your BVN (11 digits)';
            if (input) { input.placeholder = '22334455667'; input.value = ''; input.focus(); }
          }
        }
      }

      async function submitProfileVerification() {
        const input = document.getElementById('pv-id-input');
        const err = document.getElementById('pv-err');
        const btn = document.getElementById('pv-btn-submit');
        const textSpan = document.getElementById('pv-btn-text');
        const spinner = document.getElementById('pv-btn-spinner');
        const val = input ? input.value.trim() : '';

        if (!val || val.length !== 11) {
          if (err) {
            err.textContent = 'Please enter a valid 11-digit ' + currentPvMethod + ' number.';
            err.style.display = 'block';
          }
          if (input) input.focus();
          return;
        }

        if (btn) btn.disabled = true;
        if (textSpan) textSpan.style.display = 'none';
        if (spinner) spinner.style.display = 'inline-block';

        try {
          const res = await fetch('/api/v1/auth/verify-identity', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + localStorage.getItem('matip_token')
            },
            body: JSON.stringify({
              userId: '${profile.userId}',
              method: currentPvMethod,
              idNumber: val
            })
          });
          const data = await res.json();
          if (res.ok && data.success) {
            alert('Identity verification successful! Your vendor privileges to add farmers and sell commodities are now unlocked.');
            window.location.reload();
          } else {
            throw new Error(data.error || 'Verification failed');
          }
        } catch (ex) {
          if (err) {
            err.textContent = ex.message;
            err.style.display = 'block';
          }
          if (btn) btn.disabled = false;
          if (textSpan) textSpan.style.display = 'inline-block';
          if (spinner) spinner.style.display = 'none';
        }
      }

      async function promptChangePassword() {
        const cur = prompt('Enter your current password:');
        if (!cur) return;
        const nw = prompt('Enter new password (min. 8 characters):');
        if (!nw) return;

        try {
          const res = await fetch('/api/v1/profile/change-password', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + localStorage.getItem('matip_token')
            },
            body: JSON.stringify({ currentPassword: cur, newPassword: nw })
          });
          const data = await res.json();
          if (data.success) {
            alert('Password successfully changed.');
          } else {
            alert('Error: ' + data.error);
          }
        } catch (ex) {
          alert('Network error: ' + ex.message);
        }
      }
      async function handleOrgSwitch(targetOrganizationId) {
        if (!confirm('Switch your active organization context?')) return;
        try {
          const res = await fetch('/api/v1/organization/switch', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': 'Bearer ' + localStorage.getItem('matip_token')
            },
            body: JSON.stringify({ targetOrganizationId })
          });
          const data = await res.json();
          if (data.success) {
            alert('Organization context switched successfully.');
            window.location.reload();
          } else {
            alert('Error: ' + data.error);
          }
        } catch (ex) {
          alert('Network error: ' + ex.message);
        }
      }

      function updateProfileSettingsUI() {
        const isDark = document.documentElement.classList.contains('dark') || 
                       document.documentElement.getAttribute('data-theme') === 'dark' ||
                       (typeof localStorage !== 'undefined' && localStorage.getItem('madox_theme') === 'dark');
        const badge = document.getElementById('currentThemeBadge');
        const btnLight = document.getElementById('btnThemeLight');
        const btnDark = document.getElementById('btnThemeDark');
        if (badge) {
          badge.textContent = isDark ? 'Dark Mode Active' : 'Light Mode Active';
          badge.className = isDark ? 'mx-badge mx-badge--primary' : 'mx-badge mx-badge--neutral';
        }
        if (btnLight && btnDark) {
          if (isDark) {
            btnDark.style.border = '2px solid #38BDF8';
            btnDark.style.background = '#0F172A';
            btnDark.style.color = '#38BDF8';
            btnLight.style.border = '1.5px solid #CBD5E1';
            btnLight.style.background = '#ffffff';
            btnLight.style.color = '#334155';
          } else {
            btnLight.style.border = '2px solid #047857';
            btnLight.style.background = '#ECFDF5';
            btnLight.style.color = '#065F46';
            btnDark.style.border = '1.5px solid #CBD5E1';
            btnDark.style.background = '#ffffff';
            btnDark.style.color = '#334155';
          }
        }

        const lang = (typeof localStorage !== 'undefined' && localStorage.getItem('madox_lang')) || 'en';
        const langBadge = document.getElementById('currentLangBadge');
        const langNames = { en: 'English (EN)', ha: 'Hausa (HA)', yo: 'Yorùbá (YO)', ig: 'Igbo (IG)' };
        if (langBadge) langBadge.textContent = langNames[lang] || 'English (EN)';
        ['en', 'ha', 'yo', 'ig'].forEach(function(code) {
          const btn = document.getElementById('btnLang_' + code);
          if (btn) {
            if (code === lang) {
              btn.style.border = '2px solid #047857';
              btn.style.background = '#ECFDF5';
              btn.style.color = '#065F46';
            } else {
              btn.style.border = '1.5px solid #CBD5E1';
              btn.style.background = '#ffffff';
              btn.style.color = '#334155';
            }
          }
        });
      }

      function setProfileTheme(mode) {
        if (mode === 'dark') {
          document.documentElement.classList.add('dark');
          document.documentElement.setAttribute('data-theme', 'dark');
          try { localStorage.setItem('madox_theme', 'dark'); } catch(e) {}
          document.cookie = 'madox_theme=dark; path=/; max-age=31536000; SameSite=Lax';
        } else {
          document.documentElement.classList.remove('dark');
          document.documentElement.setAttribute('data-theme', 'light');
          try { localStorage.setItem('madox_theme', 'light'); } catch(e) {}
          document.cookie = 'madox_theme=light; path=/; max-age=31536000; SameSite=Lax';
        }
        updateProfileSettingsUI();
      }

      function setProfileLang(code) {
        try { localStorage.setItem('madox_lang', code); } catch(e) {}
        document.cookie = 'madox_lang=' + code + '; path=/; max-age=31536000; SameSite=Lax';
        updateProfileSettingsUI();
        if (typeof window.applyMadoxTranslations === 'function') {
          window.applyMadoxTranslations(code);
        }
      }

      window.handleLogout = function(e) {
        if (e && e.preventDefault) e.preventDefault();
        try {
          const token = localStorage.getItem('matip_token');
          localStorage.removeItem('matip_token');
          sessionStorage.clear();
          document.cookie = 'matip_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
          document.cookie = 'matip_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
          fetch('/api/v1/auth/logout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(token ? { 'Authorization': 'Bearer ' + token } : {}) },
            body: JSON.stringify({ token: token || '' }),
            credentials: 'same-origin'
          }).catch(function() {});
        } catch (err) {}
        window.location.href = '/logout?t=' + Date.now();
      };

      window.handleLogoutAll = function(e) {
        if (e && e.preventDefault) e.preventDefault();
        try {
          const token = localStorage.getItem('matip_token');
          localStorage.removeItem('matip_token');
          sessionStorage.clear();
          document.cookie = 'matip_session=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
          document.cookie = 'matip_token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0;';
          fetch('/api/v1/auth/logout-all', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(token ? { 'Authorization': 'Bearer ' + token } : {}) },
            credentials: 'same-origin'
          }).catch(function() {});
        } catch (err) {}
        window.location.href = '/logout-all?t=' + Date.now();
      };

      document.addEventListener('DOMContentLoaded', updateProfileSettingsUI);
      setTimeout(updateProfileSettingsUI, 50);
    </script>
  `;

  return renderAppShell({
    title: 'Verified Enterprise Profile & KYC',
    description: 'Enterprise agricultural identity, KYC verification tier, and global trade compliance records.',
    activeNavId: 'profile',
    breadcrumbs: [
      { label: 'Platform' },
      { label: 'Profile' }
    ],
    actions: accountBadge,
    user: {
      fullName: profile.personalInfo.fullName,
      email: profile.personalInfo.email,
      roles: profile.roles,
      activeRole: profile.roles[0] || 'FARMER',
      partyId: profile.partyId,
      accountType: profile.accountType,
      identityVerification: profile.identityVerification,
      staffAssignment: (profile as any).staffAssignment,
      subscriptionPolicy: (profile as any).subscriptionPolicy
    },
    content: mainContent
  });
}
