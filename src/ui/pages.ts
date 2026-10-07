/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 4 — Unified Public, Authentication, Profile, Dashboard & Wallet UI
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Re-exports the modular UI design system and standardized view renderers.
 */

// Re-export design tokens and theme CSS
export { DESIGN_TOKENS } from './tokens.ts';
export { getMadoxThemeCss } from './theme-css.ts';
export { renderIcon } from './icons.ts';

// Re-export reusable component system
export * from './components/buttons.ts';
export * from './components/forms.ts';
export * from './components/badges.ts';
export * from './components/cards.ts';
export * from './components/tables.ts';
export * from './components/feedback.ts';
export * from './components/states.ts';
export * from './components/charts.ts';
export * from './components/shell.ts';

// Re-export unified page view renderers
export { renderHomePage } from './views/public-views.ts';
export {
  renderLoginPage,
  renderRegisterPage,
  renderOtpPage,
  renderForgotPasswordPage,
  renderResetPasswordPage,
  renderOnboardingPage,
  renderUnauthorizedPage
} from './views/auth-views.ts';
export { renderProfilePage } from './views/profile-views.ts';
export { renderDashboardPage } from './views/dashboard-views.ts';
export { renderWalletPage } from './views/wallet-views.ts';
