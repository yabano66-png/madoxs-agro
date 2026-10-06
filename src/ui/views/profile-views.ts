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

  const passportContent = `
    <div style="display: flex; flex-direction: column; gap: 1rem;">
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
        label: 'Sign Out of All Devices',
        variant: 'destructive',
        icon: 'logout',
        fullWidth: true,
        onClick: 'handleLogout()'
      })}
    </div>
  `;

  const mainContent = `
    <div class="mx-grid-1-2">
      <!-- Left Column: Agricultural Passport & Security -->
      <div>
        ${renderCard({
          title: 'Agricultural Passport',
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

      <!-- Right Column: Personal & Activity Data -->
      <div>
        ${renderCard({
          title: 'Personal & Legal Identification',
          icon: 'user',
          content: personalInfoContent
        })}

        <div style="margin-top: 1.5rem;">
          ${renderCard({
            title: 'Verified Lifetime Operations',
            icon: 'scale',
            content: activityContent
          })}
        </div>
      </div>
    </div>

    <script>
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
    </script>
  `;

  return renderAppShell({
    title: 'Agricultural Passport & Profile',
    description: 'Cryptographically verified identity, KYC tier, and registered farmland records.',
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
      partyId: profile.partyId
    },
    content: mainContent
  });
}
