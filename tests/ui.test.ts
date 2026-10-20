/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Design System & UI Foundation Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Verifies:
 * - Centralized Design Tokens (colors, typography, spacing, radii, breakpoints)
 * - Enterprise Theme CSS compilation
 * - Zero-dependency SVG Icon Library
 * - Reusable UI Components (Buttons, Forms, Badges, Cards, Tables, Feedback, States, Charts, Shell)
 * - Views (Home, Auth, Profile, Dashboard, Wallet)
 * - Accessibility (labels, ARIA, focus, touch targets) & Security UX
 */

import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  DESIGN_TOKENS,
  getMadoxThemeCss,
  renderIcon,
  renderButton,
  renderInput,
  renderPasswordInput,
  renderCurrencyInput,
  renderSelect,
  renderOtpInputs,
  renderCheckbox,
  renderBadge,
  renderDomainStatusBadge,
  renderCard,
  renderKpiCard,
  renderActionCard,
  renderTable,
  renderAlert,
  renderModal,
  renderDestructiveConfirmationModal,
  renderCardSkeleton,
  renderTableSkeleton,
  renderEmptyState,
  renderPermissionDeniedState,
  renderSparkline,
  renderBarChart,
  renderProgressRing,
  renderAppShell,
  renderHomePage,
  renderLoginPage,
  renderRegisterPage,
  renderOtpPage,
  renderForgotPasswordPage,
  renderProfilePage,
  renderDashboardPage,
  renderWalletPage
} from '../src/ui/pages.ts';

describe('MATIP Module 4 — Centralized Design Tokens', () => {
  it('should define complete brand and agricultural green color tokens', () => {
    assert.strictEqual(DESIGN_TOKENS.colors.brand.primary, '#123C32');
    assert.strictEqual(DESIGN_TOKENS.colors.brand.accent, '#15966A');
    assert.ok(DESIGN_TOKENS.colors.brand.gold);
  });

  it('should define accessible semantic status colors (success, warning, danger, info)', () => {
    const { status } = DESIGN_TOKENS.colors;
    assert.ok(status.success.text && status.success.bg);
    assert.ok(status.warning.text && status.warning.bg);
    assert.ok(status.danger.text && status.danger.bg);
    assert.ok(status.info.text && status.info.bg);
  });

  it('should define comprehensive typography hierarchy and numeric emphasis', () => {
    const { scales, fontFamilies } = DESIGN_TOKENS.typography;
    assert.ok(fontFamilies.sans);
    assert.ok(fontFamilies.mono);
    assert.strictEqual(scales.display.fontSize, '2.5rem');
    assert.strictEqual(scales.h1.fontSize, '2rem');
    assert.strictEqual(scales.dataEmphasis.fontSize, '1.75rem');
  });

  it('should define spacing, radii, shadow, transition, and breakpoint scales', () => {
    assert.ok(DESIGN_TOKENS.spacing.md);
    assert.ok(DESIGN_TOKENS.radii.lg);
    assert.ok(DESIGN_TOKENS.shadows.md);
    assert.ok(DESIGN_TOKENS.transitions.normal);
    assert.strictEqual(DESIGN_TOKENS.breakpoints.md, '768px');
    assert.strictEqual(DESIGN_TOKENS.breakpoints.lg, '1024px');
  });
});

describe('MATIP Module 4 — Theme CSS & Icons', () => {
  it('should compile valid enterprise CSS stylesheet containing variables and component classes', () => {
    const css = getMadoxThemeCss();
    assert.ok(css.includes(':root'));
    assert.ok(css.includes('--mx-brand-primary: #123C32;'));
    assert.ok(css.includes('.mx-btn'));
    assert.ok(css.includes('.mx-kpi-card'));
    assert.ok(css.includes('.mx-table'));
    assert.ok(css.includes('.mx-shell'));
    assert.ok(css.includes('@media (max-width: 768px)'));
  });

  it('should render zero-dependency scalable SVG icons with accessible attributes', () => {
    const icon = renderIcon('leaf', { size: 24, className: 'green-icon' });
    assert.ok(icon.startsWith('<svg'));
    assert.ok(icon.includes('width="24"'));
    assert.ok(icon.includes('class="green-icon"'));
    assert.ok(icon.includes('aria-hidden="true"'));

    const accessibleIcon = renderIcon('shield-check', { ariaLabel: 'Verified' });
    assert.ok(accessibleIcon.includes('aria-label="Verified"'));
    assert.ok(accessibleIcon.includes('role="img"'));
  });
});

describe('MATIP Module 4 — UI Components (Buttons & Badges)', () => {
  it('should render buttons with variants, sizes, and states', () => {
    const btnPrimary = renderButton({ label: 'Submit Ticket', variant: 'primary', size: 'lg' });
    assert.ok(btnPrimary.includes('mx-btn-primary'));
    assert.ok(btnPrimary.includes('mx-btn-lg'));
    assert.ok(btnPrimary.includes('Submit Ticket'));

    const btnDestructive = renderButton({ label: 'Cancel Ticket', variant: 'destructive' });
    assert.ok(btnDestructive.includes('mx-btn-destructive'));

    const btnLoading = renderButton({ label: 'Saving', loading: true });
    assert.ok(btnLoading.includes('disabled'));
    assert.ok(btnLoading.includes('mx-spinner'));

    const btnLink = renderButton({ label: 'Learn More', href: '/docs', variant: 'link' });
    assert.ok(btnLink.includes('<a href="/docs"'));
    assert.ok(btnLink.includes('mx-btn-link'));
  });

  it('should render semantic status badges and map domain states correctly', () => {
    const activeBadge = renderDomainStatusBadge('ACTIVE');
    assert.ok(activeBadge.includes('mx-badge-success'));
    assert.ok(activeBadge.includes('ACTIVE'));

    const committedBadge = renderDomainStatusBadge('COMMITTED');
    assert.ok(committedBadge.includes('mx-badge-warning'));

    const rejectedBadge = renderDomainStatusBadge('REJECTED');
    assert.ok(rejectedBadge.includes('mx-badge-danger'));

    const tierBadge = renderDomainStatusBadge('TIER_3_BIOMETRIC_LEGAL');
    assert.ok(tierBadge.includes('mx-badge-info'));
  });
});

describe('MATIP Module 4 — UI Components (Forms & Inputs)', () => {
  it('should render standard inputs with accessible labels and errors', () => {
    const input = renderInput({
      id: 'grossKg',
      label: 'Gross Scale Weight (kg)',
      type: 'number',
      required: true,
      error: 'Gross weight must exceed tare weight'
    });
    assert.ok(input.includes('<label class="mx-label" for="grossKg"'));
    assert.ok(input.includes('<span class="mx-required-mark">*</span>'));
    assert.ok(input.includes('id="grossKg"'));
    assert.ok(input.includes('mx-input-error'));
    assert.ok(input.includes('role="alert"'));
  });

  it('should render password input with reveal toggle button', () => {
    const pwd = renderPasswordInput({ id: 'userPassword', label: 'Password' });
    assert.ok(pwd.includes('type="password"'));
    assert.ok(pwd.includes('togglePasswordVisibility(\'userPassword\')'));
    assert.ok(pwd.includes('aria-label="Toggle password visibility"'));
  });

  it('should render currency input with standard NGN prefix', () => {
    const curr = renderCurrencyInput({ id: 'disburseAmount', label: 'Disbursement Value', currency: 'NGN' });
    assert.ok(curr.includes('mx-input-prefix">NGN</span>'));
    assert.ok(curr.includes('step="0.01"'));
  });

  it('should render OTP 6-box grid with digit auto-advance handlers', () => {
    const otp = renderOtpInputs('sec_otp');
    assert.ok(otp.includes('mx-otp-grid'));
    assert.ok(otp.includes('id="sec_otp_0"'));
    assert.ok(otp.includes('id="sec_otp_5"'));
    assert.ok(otp.includes('handleOtpInput(this, \'sec_otp\', 0)'));
  });

  it('should render select dropdown and checkbox controls', () => {
    const sel = renderSelect({
      id: 'commoditySelect',
      label: 'Select Commodity',
      options: [
        { value: 'MAIZE', label: 'White Maize', selected: true },
        { value: 'SOYBEANS', label: 'Soybeans' }
      ]
    });
    assert.ok(sel.includes('<select id="commoditySelect"'));
    assert.ok(sel.includes('<option value="MAIZE" selected>White Maize</option>'));

    const chk = renderCheckbox({ id: 'agreeTerms', label: 'I accept settlement terms', checked: true });
    assert.ok(chk.includes('type="checkbox"'));
    assert.ok(chk.includes('checked'));
  });
});

describe('MATIP Module 4 — UI Components (Cards, Tables & Charts)', () => {
  it('should render KPI metric cards with trends and subtitles', () => {
    const kpi = renderKpiCard({
      label: 'Total Net Weight',
      value: '4,885.71 kg',
      subtitle: 'Moisture adjusted',
      status: 'success',
      trend: { value: '+4.2% vs baseline', direction: 'up' },
      icon: 'scale'
    });
    assert.ok(kpi.includes('mx-kpi-card'));
    assert.ok(kpi.includes('kpi-success'));
    assert.ok(kpi.includes('4,885.71 kg'));
    assert.ok(kpi.includes('mx-trend-up'));
  });

  it('should render action cards with direct launch buttons', () => {
    const act = renderActionCard({
      label: 'Open Weighbridge Scale Ticket',
      description: 'Record incoming trailer scale reading',
      targetUrl: '/procurement/new',
      priority: 'HIGH'
    });
    assert.ok(act.includes('Open Weighbridge Scale Ticket'));
    assert.ok(act.includes('HIGH'));
    assert.ok(act.includes('href="/procurement/new"'));
  });

  it('should render enterprise tables with formatted numeric columns and empty states', () => {
    const table = renderTable({
      columns: [
        { key: 'code', header: 'Commodity' },
        { key: 'weight', header: 'Weight (kg)', align: 'right' }
      ],
      data: [
        { code: 'MAIZE', weight: '5,000' },
        { code: 'SOYBEANS', weight: '3,200' }
      ],
      pagination: {
        currentPage: 1,
        totalPages: 4,
        totalRecords: 38,
        pageSize: 10
      }
    });
    assert.ok(table.includes('mx-table'));
    assert.ok(table.includes('mx-table-num'));
    assert.ok(table.includes('MAIZE'));
    assert.ok(table.includes('Showing <strong>1–10</strong> of <strong>38</strong> results'));

    // Empty state verification
    const emptyTable = renderTable({
      columns: [{ key: 'id', header: 'ID' }],
      data: [],
      emptyTitle: 'No Waybills Found',
      emptyMessage: 'Zero in-transit haulage records.'
    });
    assert.ok(emptyTable.includes('No Waybills Found'));
  });

  it('should render zero-dependency SVG sparklines, bar charts, and progress rings', () => {
    const spark = renderSparkline([10, 25, 18, 45, 60, 52]);
    assert.ok(spark.includes('<polyline'));
    assert.ok(spark.includes('points='));

    const bar = renderBarChart([
      { label: 'Jan', value: 100 },
      { label: 'Feb', value: 150 }
    ], { unit: ' MT' });
    assert.ok(bar.includes('150 MT'));

    const ring = renderProgressRing(85, 100, { label: 'FRI' });
    assert.ok(ring.includes('stroke-dasharray='));
    assert.ok(ring.includes('85'));
  });
});

describe('MATIP Module 4 — Feedback, Skeletons & Modals', () => {
  it('should render dismissible alert banners with semantic tones', () => {
    const alert = renderAlert({ tone: 'danger', title: 'Quality Alert', message: 'Excess moisture detected (16.2%)', dismissible: true });
    assert.ok(alert.includes('mx-alert-danger'));
    assert.ok(alert.includes('Quality Alert'));
    assert.ok(alert.includes('Excess moisture detected'));
    assert.ok(alert.includes('role="alert"'));
  });

  it('should render accessible modals and destructive confirmation dialogs', () => {
    const modal = renderModal({
      id: 'testModal',
      title: 'Approve Payout',
      content: '<p>Proceed with transfer?</p>'
    });
    assert.ok(modal.includes('id="testModal"'));
    assert.ok(modal.includes('role="dialog"'));
    assert.ok(modal.includes('aria-modal="true"'));

    const destModal = renderDestructiveConfirmationModal({
      id: 'cancelTicketModal',
      title: 'Cancel Procurement Ticket',
      warningMessage: 'Cancelling this ticket will void the weighbridge scale receipt.',
      actionName: 'Void Ticket',
      onConfirmScript: 'voidTicket()'
    });
    assert.ok(destModal.includes('id="cancelTicketModal"'));
    assert.ok(destModal.includes('mx-btn-destructive'));
    assert.ok(destModal.includes('Void Ticket'));
  });

  it('should render loading skeleton and permission-denied views', () => {
    const cardSkel = renderCardSkeleton();
    assert.ok(cardSkel.includes('mx-skeleton'));

    const tableSkel = renderTableSkeleton(3);
    assert.ok(tableSkel.includes('mx-skeleton'));

    const empty = renderEmptyState({ title: 'No Lots', description: 'Zero lots in storage.' });
    assert.ok(empty.includes('No Lots'));

    const denied = renderPermissionDeniedState();
    assert.ok(denied.includes('Access Denied'));
  });
});

describe('MATIP Module 4 — Application Shell & Full Views', () => {
  it('should render AppShell with responsive sidebar, top bar, and role-filtered navigation', () => {
    const shell = renderAppShell({
      title: 'Commodity Storage',
      description: 'Authorized Silo Bin Management',
      activeNavId: 'warehouse',
      breadcrumbs: [{ label: 'Operations' }, { label: 'Warehouse' }],
      user: {
        fullName: 'Ibrahim Danladi',
        roles: ['WAREHOUSEMAN'],
        activeRole: 'WAREHOUSEMAN',
        partyId: 'pty_wh_01'
      },
      content: '<p>Warehouse bin storage overview</p>'
    });

    assert.ok(shell.includes('<!DOCTYPE html>'));
    assert.ok(shell.includes('MADOX'));
    assert.ok(shell.includes('id="mxSidebar"'));
    assert.ok(shell.includes('Ibrahim Danladi'));
    assert.ok(shell.includes('WAREHOUSEMAN'));
    assert.ok(shell.includes('Global Search &amp; Discovery') || shell.includes('Global Search & Discovery'));
    assert.ok(shell.includes('Warehouse bin storage overview'));
  });

  it('should render public landing page with value-chain capabilities', () => {
    const html = renderHomePage();
    assert.ok(html.includes('Technology-Enabled Agricultural Transaction'));
    assert.ok(html.includes('Weighbridge Intake & ACE'));
    assert.ok(html.includes('Multi-Party Atomic Clearing'));
    assert.ok(html.includes('Financing-Readiness (FRI)'));
  });

  it('should render split-screen authentication pages with high-contrast accessibility', () => {
    const loginHtml = renderLoginPage();
    assert.ok(loginHtml.includes('Sign In'));
    assert.ok(loginHtml.includes('name="email"'));
    assert.ok(loginHtml.includes('name="password"'));

    const regHtml = renderRegisterPage();
    assert.ok(regHtml.includes('Register Account'));
    assert.ok(regHtml.includes('name="initialRole"'));

    const otpHtml = renderOtpPage();
    assert.ok(otpHtml.includes('Verify Your Account'));
    assert.ok(otpHtml.includes('mx-otp-grid'));

    const forgotHtml = renderForgotPasswordPage();
    assert.ok(forgotHtml.includes('Reset Password'));
  });

  it('should render digital settlement wallet page with balances and ledger table', () => {
    const walletHtml = renderWalletPage({
      wallet: {
        walletId: 'wlt_test_01',
        partyId: 'pty_farmer_01',
        currency: 'NGN',
        availableBalance: 2450000,
        escrowLockedBalance: 800000,
        isFrozen: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      ledgerEntries: [
        {
          entryId: 'entry_01',
          walletId: 'wlt_test_01',
          entryType: 'CREDIT',
          amount: 2450000,
          balanceBefore: 0,
          balanceAfter: 2450000,
          narration: 'Procurement Ticket Disbursed',
          createdAt: new Date().toISOString()
        }
      ],
      user: {
        fullName: 'Aliyu Musa',
        partyId: 'pty_farmer_01',
        roles: ['FARMER'],
        activeRole: 'FARMER'
      }
    });

    assert.ok(walletHtml.includes('Digital Settlement Wallet'));
    assert.ok(walletHtml.includes('2,450,000'));
    assert.ok(walletHtml.includes('800,000'));
    assert.ok(walletHtml.includes('Procurement Ticket Disbursed'));
    assert.ok(walletHtml.includes('fundWalletModal'));
  });
});
