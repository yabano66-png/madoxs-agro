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
export { renderHomePage, renderSystemHealthPage, renderTermsPage, renderPrivacyPage } from './views/public-views.ts';
export {
  renderLoginPage,
  renderRegisterPage,
  renderChooseLanguagePage,
  renderVerifyIdentityPage,
  renderVerifyOrganizationPage,
  renderIdentityVerifiedPage,
  formatVerifiedDob,
  renderOtpPage,
  renderForgotPasswordPage,
  renderResetPasswordPage,
  renderOnboardingPage,
  renderUnauthorizedPage
} from './views/auth-views.ts';
export { renderProfilePage } from './views/profile-views.ts';
export { renderDashboardPage } from './views/dashboard-views.ts';
export { renderWalletPage } from './views/wallet-views.ts';
export { renderAdminUsersPage, renderAdminAuditPage, renderAdminSlideshowPage } from './views/admin-views.ts';
export { renderOrganizationDashboard, renderProjectDashboard } from './views/org-project-views.ts';
export { renderFieldOfficerDashboard } from './views/field-officer-views.ts';
export { renderParticipantDashboard } from './views/participant-views.ts';
export { renderFarmDashboard } from './views/farm-views.ts';
export { renderProductionDashboard } from './views/production-views.ts';
export { renderFieldOperationsDashboard } from './views/field-operations-views.ts';
export { renderCommodityLotDashboard } from './views/commodity-lot-views.ts';
export { renderVendorDashboard } from './views/vendor-views.ts';
export { renderBuyerDashboard, renderPersonalDashboard } from './views/buyer-views.ts';
export { renderMarketplaceView } from './views/marketplace-views.ts';
export { renderProcurementDashboard } from './views/procurement-views.ts';
export { renderWarehouseDashboard } from './views/warehouse-views.ts';
export { renderInventoryDashboard, renderLotTraceabilityView } from './views/inventory-views.ts';
export { renderQualityDashboard, renderInspectionDetailView, renderLotQualityHistoryView } from './views/quality-views.ts';
export { renderLogisticsDashboard, renderShipmentDetailView, renderCarrierListView } from './views/logistics-views.ts';
export { renderOrderDashboard, renderOrderDetailView, renderVendorOrderWorkspace } from './views/order-views.ts';
export { renderAdminPaymentDashboard, renderPaymentDetailView, renderCustomerCheckoutView } from './views/payment-views.ts';
export { renderFinanceDashboardView, renderSettlementsWorkspaceView, renderSettlementDetailView } from './views/finance-settlement-views.ts';
export {
  renderFinancePanelMasterView,
  renderTransactionRegisterView,
  renderTransactionDetailView,
  renderFinancialReportsView,
  renderFinancialAdjustmentsView
} from './views/finance-panel-views.ts';
export {
  renderFinancingHubView,
  renderOpportunitiesCatalogView,
  renderOpportunityDetailView,
  renderReadinessProfileView,
  renderApplicationsRegisterView,
  renderApplicationDetailView,
  renderFinancingAnalyticsView
} from './views/financing-views.ts';
export {
  renderCustomerPortalView,
  renderNewTicketView,
  renderTicketDetailView,
  renderCustomerCareWorkspaceView,
  renderCustomerCareDashboardView,
  renderAdminSupportConfigView
} from './views/customer-care-views.ts';
export {
  renderComplianceApprovalsWorkspaceView,
  renderApprovalRequestDetailView,
  renderDocumentDetailView
} from './views/compliance-approval-views.ts';
export {
  renderAnalyticsDashboardView
} from './views/reporting-analytics-views.ts';
export {
  renderNotificationCenterView,
  renderAdminCommunicationsView
} from './views/notification-communication-views.ts';
export {
  renderGlobalSearchView,
  renderNotFoundPage
} from './views/search-discovery-views.ts';
export {
  renderAuditSecurityWorkspaceView
} from './views/audit-security-views.ts';
export {
  renderSystemConfigurationWorkspaceView
} from './views/system-configuration-views.ts';
export {
  renderSystemIntegrationsWorkspaceView
} from './views/system-integrations-views.ts';
export {
  renderBackgroundJobsWorkspaceView
} from './views/background-jobs-workflow-views.ts';
export {
  renderBackupDisasterRecoveryWorkspaceView
} from './views/backup-disaster-recovery-views.ts';




