/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Centralized Enterprise CSS Generator
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements full design tokens, responsive rules, accessible focus states,
 * and high-density enterprise layouts.
 */

import { DESIGN_TOKENS } from './tokens.ts';

export function getMadoxThemeCss(): string {
  const { colors, typography, spacing, radii, shadows, transitions, breakpoints } = DESIGN_TOKENS;

  return `
/* ==========================================================================
   MADOX AGRICULTURAL PLATFORM — ENTERPRISE DESIGN SYSTEM CSS
   ========================================================================== */

:root {
  /* Brand & Agricultural Green */
  --mx-brand-primary: ${colors.brand.primary};
  --mx-brand-primary-hover: ${colors.brand.primaryHover};
  --mx-brand-primary-light: ${colors.brand.primaryLight};
  --mx-brand-primary-surface: ${colors.brand.primarySurface};
  --mx-brand-forest: ${colors.brand.forest};
  --mx-brand-emerald: ${colors.brand.emerald};
  --mx-brand-light-green: ${colors.brand.lightGreen};
  --mx-brand-accent: ${colors.brand.accent};
  --mx-brand-accent-hover: ${colors.brand.accentHover};
  --mx-brand-accent-light: ${colors.brand.accentLight};
  --mx-brand-gold: ${colors.brand.gold};
  --mx-brand-gold-light: ${colors.brand.goldLight};
  --mx-brand-blue: ${colors.brand.blue};
  --mx-brand-blue-light: ${colors.brand.blueLight};
  --mx-brand-orange: ${colors.brand.orange};
  --mx-brand-orange-light: ${colors.brand.orangeLight};
  --mx-brand-purple: ${colors.brand.purple};
  --mx-brand-purple-light: ${colors.brand.purpleLight};

  /* Neutral Surfaces & Borders */
  --mx-bg-app: ${colors.neutral.bgApp};
  --mx-surface: ${colors.neutral.surface};
  --mx-surface-muted: ${colors.neutral.surfaceMuted};
  --mx-border: ${colors.neutral.borderSubtle};
  --mx-border-strong: ${colors.neutral.borderStrong};
  --mx-text-heading: ${colors.neutral.textHeading};
  --mx-text-body: ${colors.neutral.textBody};
  --mx-text-secondary: ${colors.neutral.textSecondary};
  --mx-text-muted: ${colors.neutral.textMuted};
  --mx-text-disabled: ${colors.neutral.textDisabled};

  /* Semantic Status */
  --mx-success-text: ${colors.status.success.text};
  --mx-success-bg: ${colors.status.success.bg};
  --mx-success-border: ${colors.status.success.border};
  --mx-success-solid: ${colors.status.success.solid};

  --mx-warning-text: ${colors.status.warning.text};
  --mx-warning-bg: ${colors.status.warning.bg};
  --mx-warning-border: ${colors.status.warning.border};
  --mx-warning-solid: ${colors.status.warning.solid};

  --mx-danger-text: ${colors.status.danger.text};
  --mx-danger-bg: ${colors.status.danger.bg};
  --mx-danger-border: ${colors.status.danger.border};
  --mx-danger-solid: ${colors.status.danger.solid};

  --mx-info-text: ${colors.status.info.text};
  --mx-info-bg: ${colors.status.info.bg};
  --mx-info-border: ${colors.status.info.border};
  --mx-info-solid: ${colors.status.info.solid};

  /* Focus & Elevation */
  --mx-focus-ring: ${colors.focus.ring};
  --mx-focus-border: ${colors.focus.border};

  --mx-shadow-xs: ${shadows.xs};
  --mx-shadow-sm: ${shadows.sm};
  --mx-shadow-md: ${shadows.md};
  --mx-shadow-lg: ${shadows.lg};
  --mx-shadow-xl: ${shadows.xl};
  --mx-shadow-floating: ${shadows.floating};

  /* Radii */
  --mx-radius-xs: ${radii.xs};
  --mx-radius-sm: ${radii.sm};
  --mx-radius-md: ${radii.md};
  --mx-radius-lg: ${radii.lg};
  --mx-radius-xl: ${radii.xl};
  --mx-radius-full: ${radii.full};

  /* Typography */
  --mx-font-sans: ${typography.fontFamilies.sans};
  --mx-font-mono: ${typography.fontFamilies.mono};

  /* Motion */
  --mx-trans-fast: ${transitions.fast};
  --mx-trans-normal: ${transitions.normal};
}

[data-theme="dark"], html.dark {
  --mx-bg-app: #0B1120;
  --mx-surface: #1E293B;
  --mx-surface-muted: #334155;
  --mx-border: #334155;
  --mx-border-strong: #475569;
  --mx-text-heading: #F8FAFC;
  --mx-text-body: #E2E8F0;
  --mx-text-secondary: #94A3B8;
  --mx-text-muted: #64748B;
  --mx-text-disabled: #475569;
}

[data-theme="dark"] .mx-topbar, html.dark .mx-topbar {
  background-color: #1E293B !important;
  border-bottom: 1px solid #334155 !important;
}

[data-theme="dark"] .mx-topbar-actions a,
[data-theme="dark"] .mx-topbar-actions button,
html.dark .mx-topbar-actions a,
html.dark .mx-topbar-actions button {
  color: #E2E8F0 !important;
}

[data-theme="dark"] .mx-topbar-actions a svg,
[data-theme="dark"] .mx-topbar-actions button:not(.mx-btn-mark-read) svg,
html.dark .mx-topbar-actions a svg,
html.dark .mx-topbar-actions button:not(.mx-btn-mark-read) svg {
  stroke: #E2E8F0 !important;
}

[data-theme="dark"] #topbarViewProfileLink,
html.dark #topbarViewProfileLink {
  background: #1E293B !important;
  border-color: #475569 !important;
  color: #F8FAFC !important;
}
[data-theme="dark"] #topbarViewProfileLink:hover,
html.dark #topbarViewProfileLink:hover {
  background: #334155 !important;
  border-color: #10B981 !important;
  color: #34D399 !important;
}

[data-theme="dark"] #madoxNotificationPopover,
html.dark #madoxNotificationPopover,
[data-theme="dark"] #madoxLangMenu,
html.dark #madoxLangMenu,
[data-theme="dark"] #madoxAccountMenu,
html.dark #madoxAccountMenu {
  background: #1E293B !important;
  border-color: #334155 !important;
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45) !important;
}
[data-theme="dark"] #madoxLangMenu a,
html.dark #madoxLangMenu a,
[data-theme="dark"] #madoxAccountMenu a,
html.dark #madoxAccountMenu a {
  color: #F8FAFC !important;
}
[data-theme="dark"] #madoxLangMenu a:hover,
html.dark #madoxLangMenu a:hover,
[data-theme="dark"] #madoxAccountMenu a:hover,
html.dark #madoxAccountMenu a:hover {
  background: #334155 !important;
}
[data-theme="dark"] #madoxLangMenu a span:last-child,
html.dark #madoxLangMenu a span:last-child {
  color: #94A3B8 !important;
}
[data-theme="dark"] .mx-notif-popover-header,
html.dark .mx-notif-popover-header {
  background: #1E293B !important;
  border-bottom-color: #334155 !important;
}
[data-theme="dark"] .mx-notif-popover-title,
html.dark .mx-notif-popover-title {
  color: #F8FAFC !important;
}
[data-theme="dark"] #madoxNotificationList,
html.dark #madoxNotificationList {
  background: #1E293B !important;
}
[data-theme="dark"] .mx-notif-item,
html.dark .mx-notif-item {
  border-bottom-color: #334155 !important;
}
[data-theme="dark"] .mx-notif-item:hover,
html.dark .mx-notif-item:hover {
  background: #334155 !important;
}
[data-theme="dark"] .mx-notif-item-title,
html.dark .mx-notif-item-title {
  color: #F8FAFC !important;
}
[data-theme="dark"] .mx-notif-item-body,
html.dark .mx-notif-item-body {
  color: #94A3B8 !important;
}
[data-theme="dark"] .mx-notif-item-time,
html.dark .mx-notif-item-time {
  color: #64748B !important;
}


/* CSS Reset & Defaults */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  font-size: 16px;
  -webkit-text-size-adjust: 100%;
  scroll-behavior: smooth;
}

body {
  font-family: var(--mx-font-sans);
  background-color: var(--mx-bg-app);
  color: var(--mx-text-body);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Typography Hierarchy */
h1, h2, h3, h4, h5, h6 {
  color: var(--mx-text-heading);
  font-weight: 700;
  line-height: 1.25;
}

h1 { font-size: ${typography.scales.h1.fontSize}; letter-spacing: -0.02em; }
h2 { font-size: ${typography.scales.h2.fontSize}; letter-spacing: -0.015em; }
h3 { font-size: ${typography.scales.h3.fontSize}; letter-spacing: -0.01em; }
h4 { font-size: ${typography.scales.h4.fontSize}; }
p { margin-bottom: 0.75rem; }
p:last-child { margin-bottom: 0; }

a {
  color: var(--mx-brand-accent-hover);
  text-decoration: none;
  transition: var(--mx-trans-fast);
}
a:hover {
  color: var(--mx-brand-primary);
  text-decoration: underline;
}

code, kbd, samp, pre {
  font-family: var(--mx-font-mono);
  font-size: 0.875rem;
}

/* Focus Management (A11y) */
:focus-visible {
  outline: 3px solid var(--mx-focus-ring);
  outline-offset: 2px;
}

/* ==========================================================================
   BUTTON SYSTEM
   ========================================================================== */
.mx-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-family: var(--mx-font-sans);
  font-weight: 600;
  font-size: 0.875rem;
  line-height: 1.25rem;
  padding: 0.5rem 1rem;
  border-radius: var(--mx-radius-md);
  border: 1px solid var(--mx-border-strong);
  background-color: var(--mx-surface);
  color: var(--mx-text-heading);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  cursor: pointer;
  text-decoration: none;
  transition: all 0.15s ease-in-out;
  white-space: nowrap;
  user-select: none;
}
.mx-btn:hover {
  text-decoration: none;
  background-color: var(--mx-surface-muted);
  border-color: #94a3b8;
  color: var(--mx-text-heading);
}
.mx-btn:active {
  transform: translateY(1px);
}
.mx-btn:disabled, .mx-btn[aria-disabled="true"] {
  opacity: 0.55;
  cursor: not-allowed;
  pointer-events: none;
}

/* Ensure anchor tags styled as buttons do not render with browser default link colors */
a.mx-btn, a.mx-btn:visited {
  color: var(--mx-text-heading);
  text-decoration: none;
}

/* Button Variants — Fully supports both hyphenated (.mx-btn-*) and BEM (.mx-btn--*) */
.mx-btn-primary, .mx-btn--primary {
  background-color: var(--mx-brand-accent);
  color: #ffffff !important;
  border: 1px solid var(--mx-brand-accent);
  box-shadow: 0 2px 4px rgba(21, 150, 106, 0.25);
}
.mx-btn-primary:hover, .mx-btn--primary:hover {
  background-color: var(--mx-brand-accent-hover);
  border-color: var(--mx-brand-accent-hover);
  color: #ffffff !important;
  box-shadow: 0 4px 6px -1px rgba(21, 150, 106, 0.35);
}

.mx-btn-forest, .mx-btn--forest {
  background-color: var(--mx-brand-primary);
  color: #ffffff !important;
  border: 1px solid var(--mx-brand-primary);
  box-shadow: 0 2px 4px rgba(18, 60, 50, 0.25);
}
.mx-btn-forest:hover, .mx-btn--forest:hover {
  background-color: var(--mx-brand-primary-hover);
  border-color: var(--mx-brand-primary-hover);
  color: #ffffff !important;
}

.mx-btn-secondary, .mx-btn--secondary {
  background-color: #ffffff;
  color: var(--mx-text-heading) !important;
  border: 1px solid var(--mx-border-strong);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}
.mx-btn-secondary:hover, .mx-btn--secondary:hover {
  background-color: var(--mx-surface-muted);
  border-color: #94a3b8;
  color: var(--mx-text-heading) !important;
}

.mx-btn-accent, .mx-btn--accent {
  background-color: var(--mx-brand-accent);
  color: #ffffff !important;
  border: 1px solid var(--mx-brand-accent);
  box-shadow: 0 2px 4px rgba(21, 150, 106, 0.25);
}
.mx-btn-accent:hover, .mx-btn--accent:hover {
  background-color: var(--mx-brand-accent-hover);
  color: #ffffff !important;
}

.mx-btn-outline, .mx-btn--outline {
  background-color: transparent;
  color: var(--mx-brand-primary) !important;
  border: 1px solid var(--mx-brand-primary);
}
.mx-btn-outline:hover, .mx-btn--outline:hover {
  background-color: var(--mx-brand-primary-surface);
  color: var(--mx-brand-primary) !important;
}

.mx-btn-ghost, .mx-btn--ghost {
  background-color: transparent;
  color: var(--mx-text-body) !important;
  border: 1px solid transparent;
  box-shadow: none;
}
.mx-btn-ghost:hover, .mx-btn--ghost:hover {
  background-color: var(--mx-surface-muted);
  color: var(--mx-text-heading) !important;
}

.mx-btn-destructive, .mx-btn--destructive, .mx-btn-danger, .mx-btn--danger {
  background-color: var(--mx-danger-solid);
  color: #ffffff !important;
  border: 1px solid var(--mx-danger-solid);
  box-shadow: 0 2px 4px rgba(220, 38, 38, 0.25);
}
.mx-btn-destructive:hover, .mx-btn--destructive:hover, .mx-btn-danger:hover, .mx-btn--danger:hover {
  background-color: #dc2626;
  border-color: #dc2626;
  color: #ffffff !important;
}

.mx-btn-link, .mx-btn--link {
  background-color: transparent;
  color: var(--mx-brand-accent-hover) !important;
  padding: 0;
  border: none;
  font-weight: 500;
  box-shadow: none;
}
.mx-btn-link:hover, .mx-btn--link:hover {
  text-decoration: underline;
  color: var(--mx-brand-primary) !important;
}

/* Button Sizes & Utility Modifiers */
.mx-btn-sm, .mx-btn--sm {
  padding: 0.35rem 0.75rem;
  font-size: 0.8125rem;
  border-radius: var(--mx-radius-sm);
}
.mx-btn-lg, .mx-btn--lg {
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  border-radius: var(--mx-radius-lg);
}
.mx-btn-full, .mx-btn--full {
  width: 100%;
}
.mx-btn-icon-only, .mx-btn--icon-only {
  padding: 0.5rem;
  width: 2.25rem;
  height: 2.25rem;
}

/* ==========================================================================
   FORM & INPUT SYSTEM
   ========================================================================== */
.mx-form-group {
  margin-bottom: 1.25rem;
  display: flex;
  flex-direction: column;
}
.mx-form-group:last-child {
  margin-bottom: 0;
}

.mx-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--mx-text-heading);
  margin-bottom: 0.375rem;
}
.mx-required-mark {
  color: var(--mx-danger-solid);
  margin-left: 0.25rem;
}

.mx-input, .mx-select, .mx-textarea {
  width: 100%;
  padding: 0.625rem 0.875rem;
  font-family: var(--mx-font-sans);
  font-size: 0.9375rem;
  color: var(--mx-text-heading);
  background-color: var(--mx-surface);
  border: 1px solid var(--mx-border-strong);
  border-radius: var(--mx-radius-md);
  box-shadow: var(--mx-shadow-xs);
  transition: var(--mx-trans-fast);
}

.mx-input:focus, .mx-select:focus, .mx-textarea:focus {
  outline: none;
  border-color: var(--mx-focus-border);
  box-shadow: 0 0 0 3px var(--mx-focus-ring);
}

.mx-input::placeholder, .mx-textarea::placeholder {
  color: var(--mx-text-disabled);
}

.mx-input:disabled, .mx-select:disabled, .mx-textarea:disabled {
  background-color: var(--mx-surface-muted);
  color: var(--mx-text-disabled);
  cursor: not-allowed;
}

.mx-input-error {
  border-color: var(--mx-danger-solid) !important;
}
.mx-error-text {
  font-size: 0.8125rem;
  color: var(--mx-danger-solid);
  margin-top: 0.375rem;
  display: flex;
  align-items: center;
  gap: 0.25rem;
}
.mx-help-text {
  font-size: 0.8125rem;
  color: var(--mx-text-muted);
  margin-top: 0.375rem;
}

/* Currency & Prefix Input Wrapper */
.mx-input-affix-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}
.mx-input-affix-wrapper .mx-input {
  padding-left: 3rem;
}
.mx-input-prefix {
  position: absolute;
  left: 0.875rem;
  font-weight: 600;
  font-size: 0.875rem;
  color: var(--mx-text-muted);
  pointer-events: none;
  user-select: none;
}

/* OTP 6-Digit Verification Box Container */
.mx-otp-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 0.5rem;
  max-width: 320px;
  margin: 1rem auto;
}
.mx-otp-box {
  width: 100%;
  height: 3rem;
  font-size: 1.5rem;
  font-weight: 700;
  text-align: center;
  font-family: var(--mx-font-mono);
  border: 2px solid var(--mx-border-strong);
  border-radius: var(--mx-radius-md);
  background-color: var(--mx-surface);
}
.mx-otp-box:focus {
  border-color: var(--mx-brand-accent);
  outline: none;
  box-shadow: 0 0 0 3px var(--mx-focus-ring);
}

/* Switch & Checkbox */
.mx-checkbox-label {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--mx-text-body);
}
.mx-checkbox {
  width: 1.125rem;
  height: 1.125rem;
  accent-color: var(--mx-brand-primary);
  cursor: pointer;
}

/* ==========================================================================
   CARD SYSTEM & KPI DASHBOARD CARDS
   ========================================================================== */
.mx-card {
  background-color: var(--mx-surface);
  border: 1px solid var(--mx-border);
  border-radius: var(--mx-radius-lg);
  box-shadow: var(--mx-shadow-xs);
  padding: 1.5rem;
  position: relative;
  transition: var(--mx-trans-normal);
}
.mx-card:hover {
  box-shadow: var(--mx-shadow-sm);
}
.mx-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-bottom: 1rem;
  padding-bottom: 0.75rem;
  border-bottom: 1px solid var(--mx-border);
}
.mx-card-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--mx-text-heading);
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.mx-card-subtitle {
  font-size: 0.8125rem;
  color: var(--mx-text-muted);
}

/* KPI Metric Cards */
.mx-kpi-card {
  background-color: var(--mx-surface);
  border: 1px solid var(--mx-border);
  border-radius: var(--mx-radius-lg);
  padding: 1.25rem 1.5rem;
  box-shadow: var(--mx-shadow-xs);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  border-left: 4px solid var(--mx-brand-accent);
  transition: var(--mx-trans-fast);
}
.mx-kpi-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--mx-shadow-md);
}
.mx-kpi-card.kpi-success { border-left-color: var(--mx-success-solid); }
.mx-kpi-card.kpi-warning { border-left-color: var(--mx-warning-solid); }
.mx-kpi-card.kpi-danger  { border-left-color: var(--mx-danger-solid); }
.mx-kpi-card.kpi-info    { border-left-color: var(--mx-info-solid); }

.mx-kpi-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.5rem;
}
.mx-kpi-icon-pill {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background-color: var(--mx-surface-muted);
  border: 1px solid var(--mx-border);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--mx-brand-accent);
  flex-shrink: 0;
}
.mx-kpi-label {
  font-size: 0.84375rem;
  font-weight: 600;
  color: var(--mx-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.mx-kpi-value {
  font-size: clamp(1.35rem, 4.5vw, 1.875rem);
  font-weight: 800;
  line-height: 1.2;
  color: var(--mx-text-heading);
  font-family: var(--mx-font-sans);
  font-variant-numeric: tabular-nums;
  margin-bottom: 0.35rem;
  overflow-wrap: anywhere;
}
.mx-kpi-footer {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  color: var(--mx-text-muted);
}
.mx-trend-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-weight: 700;
  font-size: 0.75rem;
  padding: 0.125rem 0.375rem;
  border-radius: var(--mx-radius-xs);
}
.mx-trend-up {
  background-color: var(--mx-success-bg);
  color: var(--mx-success-text);
}
.mx-trend-down {
  background-color: var(--mx-danger-bg);
  color: var(--mx-danger-text);
}

/* ==========================================================================
   BADGES & STATUS PILLS
   ========================================================================== */
.mx-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.2rem 0.65rem;
  border-radius: var(--mx-radius-full);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  border: 1px solid transparent;
}
.mx-badge-dot {
  width: 0.45rem;
  height: 0.45rem;
  border-radius: 50%;
  background-color: currentColor;
}

.mx-badge-success {
  background-color: var(--mx-success-bg);
  color: var(--mx-success-text);
  border-color: var(--mx-success-border);
}
.mx-badge-warning {
  background-color: var(--mx-warning-bg);
  color: var(--mx-warning-text);
  border-color: var(--mx-warning-border);
}
.mx-badge-danger {
  background-color: var(--mx-danger-bg);
  color: var(--mx-danger-text);
  border-color: var(--mx-danger-border);
}
.mx-badge-info {
  background-color: var(--mx-info-bg);
  color: var(--mx-info-text);
  border-color: var(--mx-info-border);
}
.mx-badge-neutral {
  background-color: var(--mx-surface-muted);
  color: var(--mx-text-body);
  border-color: var(--mx-border);
}
.mx-badge-primary {
  background-color: var(--mx-brand-primary-surface);
  color: var(--mx-brand-primary);
  border-color: var(--mx-brand-accent-light);
}

/* ==========================================================================
   TABLE SYSTEM (ENTERPRISE DATA GRIDS)
   ========================================================================== */
.mx-table-wrapper {
  background-color: var(--mx-surface);
  border: 1px solid var(--mx-border);
  border-radius: var(--mx-radius-lg);
  box-shadow: var(--mx-shadow-xs);
  overflow: hidden;
}
.mx-table-responsive {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.mx-table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.875rem;
}
.mx-table thead {
  background-color: var(--mx-surface-muted);
  border-bottom: 1px solid var(--mx-border);
}
.mx-table th {
  padding: 0.75rem 1rem;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--mx-text-muted);
  white-space: nowrap;
}
.mx-table td {
  padding: 0.875rem 1rem;
  border-bottom: 1px solid var(--mx-border);
  color: var(--mx-text-body);
  vertical-align: middle;
}
.mx-table tbody tr:last-child td {
  border-bottom: none;
}
.mx-table tbody tr:hover {
  background-color: #f8fafc;
}
.mx-table-num {
  text-align: right;
  font-family: var(--mx-font-mono);
  font-variant-numeric: tabular-nums;
}

/* Pagination Bar */
.mx-pagination-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--mx-border);
  background-color: var(--mx-surface);
  font-size: 0.84375rem;
  color: var(--mx-text-muted);
}
.mx-pagination-controls {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

/* ==========================================================================
   FEEDBACK: ALERTS, TOASTS & MODALS
   ========================================================================== */
.mx-alert {
  padding: 1rem;
  border-radius: var(--mx-radius-md);
  border: 1px solid transparent;
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin-bottom: 1rem;
  font-size: 0.875rem;
}
.mx-alert-success {
  background-color: var(--mx-success-bg);
  color: var(--mx-success-text);
  border-color: var(--mx-success-border);
}
.mx-alert-warning {
  background-color: var(--mx-warning-bg);
  color: var(--mx-warning-text);
  border-color: var(--mx-warning-border);
}
.mx-alert-danger {
  background-color: var(--mx-danger-bg);
  color: var(--mx-danger-text);
  border-color: var(--mx-danger-border);
}
.mx-alert-info {
  background-color: var(--mx-info-bg);
  color: var(--mx-info-text);
  border-color: var(--mx-info-border);
}

/* Modal Dialog */
.mx-modal-backdrop {
  position: fixed;
  inset: 0;
  background-color: rgba(15, 23, 42, 0.65);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease;
}
.mx-modal-backdrop.open {
  opacity: 1;
  pointer-events: auto;
}
.mx-modal {
  background-color: var(--mx-surface);
  border-radius: var(--mx-radius-xl);
  box-shadow: var(--mx-shadow-floating);
  max-width: 520px;
  width: 100%;
  overflow: hidden;
  border: 1px solid var(--mx-border);
}
.mx-modal-header {
  padding: 1.25rem 1.5rem;
  border-bottom: 1px solid var(--mx-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.mx-modal-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--mx-text-heading);
}
.mx-modal-body {
  padding: 1.5rem;
  max-height: calc(85vh - 140px);
  overflow-y: auto;
}
.mx-modal-footer {
  padding: 1rem 1.5rem;
  background-color: var(--mx-surface-muted);
  border-top: 1px solid var(--mx-border);
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

/* ==========================================================================
   STATE LOADERS & SKELETONS
   ========================================================================== */
.mx-skeleton {
  background: linear-gradient(90deg, #e2e8f0 25%, #f1f5f9 37%, #e2e8f0 63%);
  background-size: 400% 100%;
  animation: mxSkeletonShimmer 1.4s ease infinite;
  border-radius: var(--mx-radius-sm);
}
@keyframes mxSkeletonShimmer {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}

.mx-empty-state {
  text-align: center;
  padding: 3rem 1.5rem;
  color: var(--mx-text-muted);
}
.mx-empty-icon {
  margin: 0 auto 1rem auto;
  color: var(--mx-text-disabled);
}
.mx-empty-title {
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--mx-text-heading);
  margin-bottom: 0.5rem;
}

/* ==========================================================================
   APPLICATION SHELL: SIDEBAR, TOPBAR & WORKSPACE
   ========================================================================== */
.mx-shell {
  display: flex;
  min-height: 100vh;
  width: 100%;
  background-color: var(--mx-bg-app);
}

/* Enterprise Sidebar */
.mx-sidebar {
  width: 268px;
  background-color: var(--mx-brand-primary); /* Deep forest green */
  color: #f1f5f9;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  transition: transform var(--mx-trans-normal);
  z-index: 100;
}
.mx-sidebar-brand {
  height: 68px;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0 1.25rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.12);
  font-weight: 800;
  font-size: 1.15rem;
  letter-spacing: -0.02em;
  color: #ffffff;
}
.mx-sidebar-brand span {
  color: var(--mx-brand-gold);
}

.mx-sidebar-nav {
  flex: 1;
  padding: 1rem 0.75rem;
  overflow-y: auto;
}
.mx-nav-group-title {
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: rgba(255, 255, 255, 0.45);
  padding: 0.85rem 0.75rem 0.35rem 0.75rem;
}
.mx-nav-item {
  display: flex;
  align-items: center;
  gap: 0.8rem;
  padding: 0.7rem 0.9rem;
  border-radius: 6px;
  color: #cbd5e1;
  font-size: 0.96875rem;
  font-weight: 500;
  transition: var(--mx-trans-fast);
  text-decoration: none;
  margin-bottom: 0.25rem;
}
.mx-nav-item:hover {
  background-color: rgba(255, 255, 255, 0.08);
  color: #ffffff;
  text-decoration: none;
}
.mx-nav-item.active {
  background-color: var(--mx-brand-accent); /* Emerald #15966A */
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.15);
}
.mx-nav-badge {
  margin-left: auto;
  background-color: rgba(255, 255, 255, 0.18);
  color: #ffffff;
  font-size: 0.75rem;
  padding: 0.1rem 0.4rem;
  border-radius: var(--mx-radius-full);
}

.mx-sidebar-footer {
  padding: 1rem 1.25rem;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.12);
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.875rem;
}

/* Mobile Drawer Backdrop */
.mx-sidebar-backdrop {
  display: none;
  position: fixed;
  inset: 0;
  background: rgba(18, 60, 50, 0.45);
  backdrop-filter: blur(3px);
  z-index: 99;
  opacity: 0;
  transition: opacity var(--mx-trans-normal);
  pointer-events: none;
}
.mx-sidebar-backdrop.open {
  opacity: 1;
  pointer-events: auto;
}

/* Workspace & Topbar */
.mx-workspace {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow-x: hidden;
}

.mx-topbar {
  height: 64px;
  background-color: var(--mx-surface);
  border-bottom: 1px solid var(--mx-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.75rem;
  position: sticky;
  top: 0;
  z-index: 50;
}

.mx-topbar-search {
  position: relative;
  max-width: 420px;
  width: 100%;
}
.mx-topbar-search .mx-input {
  padding-left: 2.35rem;
  padding-right: 3.25rem;
  height: 2.35rem;
  font-size: 0.84375rem;
  background-color: var(--mx-surface-muted);
  border: 1px solid var(--mx-border);
  border-radius: 6px;
}
.mx-topbar-search .mx-input:focus {
  background-color: #ffffff;
  border-color: var(--mx-brand-accent);
  box-shadow: 0 0 0 3px rgba(21, 150, 106, 0.15);
  outline: none;
}
.mx-topbar-search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--mx-text-muted);
  pointer-events: none;
}
.mx-search-shortcut {
  position: absolute;
  right: 0.65rem;
  top: 50%;
  transform: translateY(-50%);
  font-size: 0.6875rem;
  font-weight: 600;
  background: var(--mx-surface);
  border: 1px solid var(--mx-border);
  border-radius: 4px;
  padding: 0.1rem 0.35rem;
  color: var(--mx-text-muted);
  pointer-events: none;
  font-family: var(--mx-font-sans);
}

.mx-topbar-actions {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.mx-topbar-icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1px solid var(--mx-border);
  background: var(--mx-surface);
  color: var(--mx-text-body);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  position: relative;
  text-decoration: none;
  transition: var(--mx-trans-fast);
}
.mx-topbar-icon-btn:hover {
  background: var(--mx-surface-muted);
  color: var(--mx-text-heading);
  border-color: var(--mx-border-strong);
}
.mx-notification-indicator {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: var(--mx-brand-accent);
  box-shadow: 0 0 0 2px var(--mx-surface);
}

.mx-user-pill {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.35rem 0.75rem 0.35rem 0.5rem;
  border-radius: var(--mx-radius-full);
  background-color: var(--mx-surface-muted);
  border: 1px solid var(--mx-border);
  cursor: pointer;
  text-decoration: none;
  color: var(--mx-text-heading);
  transition: var(--mx-trans-fast);
}
.mx-user-pill:hover {
  background-color: #ffffff;
  border-color: var(--mx-border-strong);
  box-shadow: var(--mx-shadow-xs);
}
.mx-user-avatar {
  width: 1.85rem;
  height: 1.85rem;
  border-radius: 50%;
  background-color: var(--mx-brand-primary);
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
}

.mx-content-body {
  flex: 1;
  padding: 1.75rem 2.25rem;
  max-width: 100%;
  width: 100%;
}

/* Page Headers */
.mx-page-header {
  margin-bottom: 1.75rem;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
}
.mx-page-title {
  font-size: clamp(1.3rem, 4vw, 1.75rem);
  font-weight: 800;
  color: var(--mx-text-heading);
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
}
.mx-page-description {
  font-size: 0.9375rem;
  color: var(--mx-text-muted);
  margin-top: 0.25rem;
}
.mx-breadcrumbs {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.8125rem;
  color: var(--mx-text-muted);
  margin-bottom: 0.5rem;
}
.mx-breadcrumbs a {
  color: var(--mx-text-muted);
}
.mx-breadcrumbs a:hover {
  color: var(--mx-brand-primary);
}

/* Layout Grids */
.mx-grid-4 {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.25rem;
  margin-bottom: 1.5rem;
}
.mx-grid-2-1 {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 1.5rem;
}
.mx-grid-1-2 {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: 1.5rem;
}

/* Responsive Rules & Mobile Navigation */
.mx-mobile-toggle {
  display: none;
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--mx-text-heading);
}

.mx-sidebar-close-btn {
  display: none;
  background: transparent;
  border: none;
  color: #cbd5e1;
  cursor: pointer;
  padding: 6px;
  border-radius: 6px;
}

/* Ensure container elements do not overflow horizontally */
html, body {
  max-width: 100vw;
  overflow-x: hidden;
}
.mx-shell {
  width: 100%;
  max-width: 100vw;
  overflow-x: hidden;
}
.mx-workspace {
  min-width: 0;
  max-width: 100%;
  overflow-x: hidden;
}
.mx-content-body {
  min-width: 0;
  max-width: 100%;
}

/* Universal table responsiveness */
.mx-table-wrapper,
.table-responsive,
.mx-table-responsive {
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

table {
  max-width: 100%;
}

/* Tablet & Mobile Screens (<= 1024px) */
@media (max-width: ${breakpoints.lg}) {
  .mx-grid-2-1, .mx-grid-1-2 {
    grid-template-columns: 1fr;
  }

  .mx-sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    width: min(280px, 85vw);
    max-width: 85vw;
    height: 100vh;
    height: 100dvh;
    padding-top: env(safe-area-inset-top, 0px);
    padding-bottom: env(safe-area-inset-bottom, 0px);
    transform: translateX(-100%);
    box-shadow: var(--mx-shadow-floating);
    z-index: 1000;
    transition: transform var(--mx-trans-normal);
  }
  .mx-sidebar.open {
    transform: translateX(0);
  }
  .mx-sidebar-backdrop {
    display: block;
  }
  .mx-mobile-toggle {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
    padding: 8px;
    border-radius: 8px;
  }
  .mx-sidebar-close-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 44px;
    min-height: 44px;
  }
}

/* Medium Tablets & Large Phones (<= 768px) */
@media (max-width: ${breakpoints.md}) {
  .mx-topbar {
    padding: 0 0.85rem;
    gap: 0.5rem;
  }
  .mx-content-body {
    padding: 1rem 0.75rem calc(5rem + env(safe-area-inset-bottom, 0px)) 0.75rem;
  }
  .mx-topbar-search {
    display: none;
  }
  .mx-page-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
  }
  .mx-page-actions {
    width: 100%;
    flex-wrap: wrap;
  }
  .mx-nav-item {
    min-height: 44px;
  }
  .mx-btn, .btn, button, input[type="button"], input[type="submit"] {
    min-height: 44px;
  }
  .mx-input, .mx-select, input, select {
    min-height: 44px;
    font-size: 16px;
  }
}

/* Small Phones (<= 640px) */
@media (max-width: ${breakpoints.sm}) {
  .mx-topbar {
    padding: 0 0.65rem;
    height: 58px;
  }
  .mx-topbar-profile-btn span,
  .mx-topbar-logout-btn span {
    display: none;
  }
  .mx-topbar-profile-btn,
  .mx-topbar-logout-btn {
    padding: 0.45rem !important;
    min-width: 44px;
    min-height: 44px;
    justify-content: center;
  }
  .mx-topbar-actions {
    gap: 0.3rem !important;
    flex-shrink: 0;
  }
  .mx-card {
    padding: 1rem;
  }
  .mx-card-content, .mx-card-header, .mx-kpi-card {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .mx-grid-4, .mx-grid-3, .mx-grid-2 {
    grid-template-columns: 1fr;
  }
  /* Collapse multi-column inline grids cleanly on small phones */
  .mx-content-body [style*="grid-template-columns: 1fr 1fr"],
  .mx-content-body [style*="grid-template-columns:1fr 1fr"],
  .mx-content-body [style*="grid-template-columns: 2fr"],
  .mx-content-body [style*="grid-template-columns: 1fr 2fr"],
  .mx-content-body [style*="grid-template-columns: 1fr 380px"],
  .mx-content-body [style*="minmax(26"],
  .mx-content-body [style*="minmax(28"],
  .mx-content-body [style*="minmax(29"],
  .mx-content-body [style*="minmax(3"],
  [style*="position: fixed"] [style*="grid-template-columns: 1fr 1fr"],
  [style*="position: fixed"] [style*="grid-template-columns: 2fr"] {
    grid-template-columns: minmax(0, 1fr) !important;
  }
  .mx-content-body [style*="min-width: 240px"] {
    min-width: 0 !important;
    width: 100%;
  }
  .mx-modal-dialog,
  #askAiModal > div,
  [style*="position: fixed"] > div[style*="max-width"] {
    width: 95vw !important;
    max-width: 95vw !important;
    max-height: 90vh !important;
    overflow-y: auto !important;
  }
  .mx-modal-footer {
    flex-wrap: wrap;
    padding: 0.85rem 1rem;
  }
  .mx-notif-popover {
    position: fixed !important;
    left: 0.75rem !important;
    right: 0.75rem !important;
    top: 62px !important;
    width: auto !important;
    max-width: none !important;
  }
  #globalAskAiFab {
    bottom: calc(0.9rem + env(safe-area-inset-bottom, 0px)) !important;
    right: calc(0.85rem + env(safe-area-inset-right, 0px)) !important;
    padding: 0.6rem 1rem !important;
    font-size: 0.84rem !important;
  }
}

@media (max-width: 400px) {
  .mx-content-body [style*="minmax(20"],
  .mx-content-body [style*="minmax(21"],
  .mx-content-body [style*="minmax(22"],
  .mx-content-body [style*="minmax(23"],
  .mx-content-body [style*="minmax(24"] {
    grid-template-columns: minmax(0, 1fr) !important;
  }
}
`;
}
