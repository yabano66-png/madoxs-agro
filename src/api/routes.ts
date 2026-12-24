/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Native REST API & Web Server
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Exposes core platform endpoints and Web UI using built-in node:http.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { MatipRepository } from '../database/in-memory-store.ts';
import { ProcurementService } from '../services/procurement-service.ts';
import { FinancingService } from '../services/financing-service.ts';
import { AuthService } from '../services/auth-service.ts';
import { ProfileService } from '../services/profile-service.ts';
import { DashboardService } from '../services/dashboard-service.ts';
import { AuthorizationService } from '../services/authorization-service.ts';
import { OrganizationService } from '../services/organization-service.ts';
import { AdminService } from '../services/admin-service.ts';
import { ProjectService } from '../services/project-service.ts';
import { FieldOfficerService } from '../services/field-officer-service.ts';
import { ParticipantService } from '../services/participant-service.ts';
import { FarmService } from '../services/farm-service.ts';
import { ProductionService } from '../services/production-service.ts';
import { FieldOperationsService } from '../services/field-operations-service.ts';
import { HarvestCommodityService } from '../services/harvest-commodity-service.ts';
import { VendorSupplierService } from '../services/vendor-supplier-service.ts';
import { BuyerCustomerService } from '../services/buyer-customer-service.ts';
import { MarketplaceService } from '../services/marketplace-service.ts';
import { OrganizationalProcurementService } from '../services/organizational-procurement-service.ts';
import { WarehouseService } from '../services/warehouse-service.ts';
import { InventoryService } from '../services/inventory-service.ts';
import { QualityControlService } from '../services/quality-service.ts';
import { LogisticsService } from '../services/logistics-service.ts';
import { OrderService } from '../services/order-service.ts';
import { PaymentService } from '../services/payment-service.ts';
import { SettlementReconciliationService } from '../services/settlement-reconciliation-service.ts';
import { FinancePanelService } from '../services/finance-panel-service.ts';
import { CustomerCareService } from '../services/customer-care-service.ts';
import { ComplianceApprovalService } from '../services/compliance-approval-service.ts';
import { ReportingAnalyticsService } from '../services/reporting-analytics-service.ts';
import { NotificationCommunicationService } from '../services/notification-communication-service.ts';
import { GlobalSearchService } from '../services/search-discovery-service.ts';
import { AuditSecurityMonitoringService } from '../services/audit-security-service.ts';
import { SystemConfigurationService } from '../services/system-configuration-service.ts';
import { SystemIntegrationsService } from '../services/system-integrations-service.ts';
import { BackgroundJobsWorkflowService } from '../services/background-jobs-workflow-service.ts';
import { BackupDisasterRecoveryService } from '../services/backup-disaster-recovery-service.ts';
import { MobileSyncService } from '../services/mobile-sync-service.ts';
import { MarketReadinessService } from '../services/market-readiness-service.ts';
import { AskAiService } from '../services/ask-ai-service.ts';
import { renderMobileFieldCompanionPage } from '../ui/views/mobile-field-views.ts';
import { renderFarmVerificationPage } from '../ui/views/farm-verification-views.ts';
import { renderApplyVendorPage } from '../ui/views/apply-vendor-views.ts';
import { renderAskAiChatPage } from '../ui/views/ask-ai-views.ts';
import type { ActionCode, ResourceCode } from '../types/authorization.ts';
import {
  renderHomePage,
  renderSystemHealthPage,
  renderRegisterPage,
  renderChooseLanguagePage,
  renderVerifyIdentityPage,
  renderVerifyOrganizationPage,
  renderIdentityVerifiedPage,
  renderOtpPage,
  renderLoginPage,
  renderTermsPage,
  renderPrivacyPage,
  renderForgotPasswordPage,
  renderResetPasswordPage,
  renderOnboardingPage,
  renderUnauthorizedPage,
  renderProfilePage,
  renderDashboardPage,
  renderWalletPage,
  renderAdminUsersPage,
  renderAdminAuditPage,
  renderAdminSlideshowPage,
  renderOrganizationDashboard,
  renderProjectDashboard,
  renderFieldOfficerDashboard,
  renderParticipantDashboard,
  renderFarmDashboard,
  renderProductionDashboard,
  renderFieldOperationsDashboard,
  renderCommodityLotDashboard,
  renderVendorDashboard,
  renderBuyerDashboard,
  renderMarketplaceView,
  renderProcurementDashboard,
  renderWarehouseDashboard,
  renderInventoryDashboard,
  renderLotTraceabilityView,
  renderQualityDashboard,
  renderInspectionDetailView,
  renderLotQualityHistoryView,
  renderLogisticsDashboard,
  renderShipmentDetailView,
  renderCarrierListView,
  renderOrderDashboard,
  renderOrderDetailView,
  renderVendorOrderWorkspace,
  renderAdminPaymentDashboard,
  renderPaymentDetailView,
  renderCustomerCheckoutView,
  renderFinanceDashboardView,
  renderSettlementsWorkspaceView,
  renderSettlementDetailView,
  renderFinancePanelMasterView,
  renderTransactionRegisterView,
  renderTransactionDetailView,
  renderFinancialReportsView,
  renderFinancialAdjustmentsView,
  renderFinancingHubView,
  renderOpportunitiesCatalogView,
  renderOpportunityDetailView,
  renderReadinessProfileView,
  renderApplicationsRegisterView,
  renderApplicationDetailView,
  renderFinancingAnalyticsView,
  renderCustomerPortalView,
  renderNewTicketView,
  renderTicketDetailView,
  renderCustomerCareWorkspaceView,
  renderCustomerCareDashboardView,
  renderAdminSupportConfigView,
  renderComplianceApprovalsWorkspaceView,
  renderApprovalRequestDetailView,
  renderDocumentDetailView,
  renderAnalyticsDashboardView,
  renderNotificationCenterView,
  renderAdminCommunicationsView,
  renderGlobalSearchView,
  renderAuditSecurityWorkspaceView,
  renderSystemConfigurationWorkspaceView,
  renderSystemIntegrationsWorkspaceView,
  renderBackgroundJobsWorkspaceView,
  renderBackupDisasterRecoveryWorkspaceView,
  renderNotFoundPage,
  getMadoxThemeCss
} from '../ui/pages.ts';

export function createServer(repo: MatipRepository, platformTreasuryPartyId: string): http.Server {
  const procurementService = new ProcurementService(repo, platformTreasuryPartyId);
  const financingService = new FinancingService(repo);
  const authService = new AuthService(repo);
  const profileService = new ProfileService(repo);
  const dashboardService = new DashboardService(repo);
  const authzService = new AuthorizationService(repo);
  const orgService = new OrganizationService(repo);
  const adminService = new AdminService(repo);
  const projectService = new ProjectService(repo);
  const fieldOfficerService = new FieldOfficerService(repo);
  const participantService = new ParticipantService(repo);
  const farmService = new FarmService(repo);
  const productionService = new ProductionService(repo);
  const fieldOperationsService = new FieldOperationsService(repo);
  const harvestCommodityService = new HarvestCommodityService(repo);
  const vendorSupplierService = new VendorSupplierService(repo);
  const buyerCustomerService = new BuyerCustomerService(repo);
  const marketplaceService = new MarketplaceService(repo);
  const orgProcurementService = new OrganizationalProcurementService(repo);
  const warehouseService = new WarehouseService(repo);
  const inventoryService = new InventoryService(repo, authzService);
  const qualityService = new QualityControlService(repo, authzService, warehouseService);
  const logisticsService = new LogisticsService(repo, authzService, warehouseService);
  const orderService = new OrderService(repo);
  const paymentService = new PaymentService(repo);
  const settlementService = new SettlementReconciliationService(repo);
  const financeService = new FinancePanelService(repo);
  const customerCareService = new CustomerCareService(repo, authzService);
  const complianceService = new ComplianceApprovalService(repo, authzService);
  const reportingService = new ReportingAnalyticsService(repo);
  const notificationService = new NotificationCommunicationService(repo);
  const globalSearchService = new GlobalSearchService(repo);
  const auditSecurityService = new AuditSecurityMonitoringService(repo, authzService, notificationService);
  const systemConfigService = new SystemConfigurationService(repo, authzService);
  const systemIntegrationsService = new SystemIntegrationsService(repo, {
    configService: systemConfigService,
    notificationService,
    paymentService
  });
  const backgroundJobsService = new BackgroundJobsWorkflowService(repo, {
    authService: authzService,
    configService: systemConfigService,
    notificationService,
    reportingService,
    complianceService
  });
  const backupRecoveryService = new BackupDisasterRecoveryService(repo, {
    authService: authzService,
    notificationService,
    settlementService,
    jobsService: backgroundJobsService
  });
  const mobileSyncService = new MobileSyncService(repo);
  const marketReadinessService = new MarketReadinessService(repo, authzService);
  const askAiService = new AskAiService(repo);
  const googleOAuthStates = new Map<string, { mode: string; returnUrl: string; accountType: string; createdAt: number }>();

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const method = req.method;

    const sendJson = (status: number, data: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };

    const sendHtml = (status: number, html: string) => {
      res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(html);
    };

    const renderUnauthorizedView = (reason: string) => renderUnauthorizedPage({ reason });

    const redirect = (location: string) => {
      res.writeHead(302, { Location: location });
      return res.end();
    };

    const readRawBody = async (): Promise<string> => {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
      }
      return body;
    };

    const readBody = async () => {
      const raw = await readRawBody();
      const contentType = String(req.headers['content-type'] || '').toLowerCase();
      if (contentType.includes('application/x-www-form-urlencoded')) {
        const parsed: Record<string, string> = {};
        new URLSearchParams(raw).forEach((value, key) => { parsed[key] = value; });
        return parsed;
      }
      return JSON.parse(raw || '{}');
    };

    // ==========================================
    // COOKIE & SESSION EXTRACTION (MODULE 6)
    // ==========================================
    const parseCookies = (): Record<string, string> => {
      const list: Record<string, string> = {};
      const rc = req.headers.cookie;
      if (!rc) return list;
      rc.split(';').forEach(cookie => {
        const parts = cookie.split('=');
        if (parts.length >= 2) {
          list[parts[0].trim()] = decodeURIComponent(parts.slice(1).join('=').trim());
        }
      });
      return list;
    };

    const getSessionToken = (): string | undefined => {
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.substring(7).trim();
      }
      const cookies = parseCookies();
      return cookies['matip_session'];
    };

    const getAuthSession = () => {
      const token = getSessionToken();
      if (!token) return undefined;
      return authService.validateSession(token);
    };

    const getAuthUser = () => {
      const session = getAuthSession();
      if (!session) return undefined;
      return repo.getUser(session.userId);
    };

    const appendCookieHeader = (cookieValue: string) => {
      const existing = res.getHeader('Set-Cookie');
      if (!existing) {
        res.setHeader('Set-Cookie', [cookieValue]);
      } else if (Array.isArray(existing)) {
        res.setHeader('Set-Cookie', [...existing.map(String), cookieValue]);
      } else {
        res.setHeader('Set-Cookie', [String(existing), cookieValue]);
      }
    };

    const isSecureRequest = () => {
      const hostHeader = String(req.headers.host || '').toLowerCase();
      if (hostHeader.startsWith('127.0.0.1') || hostHeader.startsWith('localhost')) {
        return false;
      }
      return (process.env.NODE_ENV === 'production') || req.headers['x-forwarded-proto'] === 'https';
    };

    const setSessionCookie = (token: string, maxAgeSeconds: number = 7 * 24 * 3600, sameSite: 'Strict' | 'Lax' = 'Strict') => {
      const secureFlag = isSecureRequest() ? '; Secure' : '';
      appendCookieHeader(`matip_session=${token}; Path=/; HttpOnly; SameSite=${sameSite}; Max-Age=${maxAgeSeconds}${secureFlag}`);
    };

    const clearSessionCookie = () => {
      const secureFlag = isSecureRequest() ? '; Secure' : '';
      appendCookieHeader(`matip_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`);
      appendCookieHeader(`matip_token=; Path=/; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secureFlag}`);
    };

    // SECURITY: Never mint a session from an unauthenticated/query userId parameter.
    // Returns the current valid session only when it matches an optional expected userId.
    const ensureSessionForUserId = (uid?: string | null) => {
      const currentSession = getAuthSession();
      if (!currentSession) return undefined;
      if (uid && currentSession.userId !== uid) return undefined;
      return currentSession;
    };

    const sanitizeAuthPayload = (payload: any) => {
      if (!payload || typeof payload !== 'object') return payload;
      const safe: any = { ...payload };
      if (safe.user) safe.user = AuthService.sanitizeUser(safe.user);
      if (safe.context && safe.context.user) {
        safe.context = { ...safe.context, user: AuthService.sanitizeUser(safe.context.user) };
      }
      return safe;
    };

    const requirePermission = (action: ActionCode, resource: ResourceCode, targetContext?: any) => {
      const token = getSessionToken();
      if (!token) throw new Error('Authentication required');
      const authContext = authService.getAuthContext(token);
      if (!authContext) throw new Error('Invalid session');
      
      const authzContext = authzService.buildContext(
        authContext.user.userId, 
        authContext.party.partyId, 
        authContext.roles, 
        authContext.organization?.organizationId
      );
      
      const effectiveTarget = targetContext ?? { targetPartyId: authContext.party.partyId };
      authzService.enforce(authzContext, action, resource, effectiveTarget);
      return authContext;
    };

    const buildShellUser = (userObj: any, roles?: any[], partyIdOverride?: string, organizationObj?: any) => {
      const partyId = partyIdOverride || userObj.partyId;
      const resolvedRoles = roles && roles.length > 0 ? roles : (repo.getParty(partyId)?.roles || userObj.roles || ['BUYER']);
      const accountType = userObj.accountType;
      const staffAssignment = repo.getStaffAssignment(userObj.userId) || userObj.staffAssignment;
      const subscriptionPolicy = accountType === 'ORGANIZATION'
        ? repo.getOrganizationSubscriptionPolicy()
        : repo.getVendorSubscriptionPolicy();
      return {
        userId: userObj.userId,
        firstName: userObj.firstName,
        lastName: userObj.lastName,
        fullName: `${userObj.firstName || ''} ${userObj.lastName || ''}`.trim() || userObj.email || 'User',
        email: userObj.email,
        partyId,
        roles: resolvedRoles,
        role: resolvedRoles[0],
        activeRole: resolvedRoles[0],
        accountType,
        identityVerification: userObj.identityVerification,
        staffAssignment,
        subscriptionPolicy,
        organizationId: organizationObj?.organizationId || userObj.organizationId
      };
    };

    try {
      // ==========================================
      // HTML WEB PAGES (SECTION 6, 7, 8 & MODULE 6)
      // ==========================================
      if (method === 'GET' && url.pathname === '/') {
        return sendHtml(200, renderHomePage());
      }
      if (method === 'GET' && url.pathname === '/register') {
        return sendHtml(200, renderRegisterPage(repo.getActiveSlideImages()));
      }
      if (method === 'GET' && (url.pathname === '/choose-language' || url.pathname === '/language')) {
        const session = getAuthSession();
        const userId = session?.userId || '';
        const user = userId ? repo.getUser(userId) : undefined;
        const accountType = url.searchParams.get('accountType') || (user as any)?.accountType || '';
        return sendHtml(200, renderChooseLanguagePage({ userId, accountType }));
      }
      if (method === 'GET' && url.pathname === '/verify-identity') {
        const session = getAuthSession();
        const userId = session?.userId || '';
        const user = userId ? repo.getUser(userId) : undefined;
        const accountType = url.searchParams.get('accountType') || user?.accountType || '';
        const returnUrl = url.searchParams.get('returnUrl') || '';
        return sendHtml(200, renderVerifyIdentityPage({ userId, accountType, returnUrl }));
      }
      if (method === 'GET' && url.pathname === '/verify-organization') {
        const session = getAuthSession();
        const userId = session?.userId || '';
        const user = userId ? repo.getUser(userId) : undefined;
        const methodParam = url.searchParams.get('method') || user?.identityVerification?.method || 'NIN';
        const returnUrl = url.searchParams.get('returnUrl') || '';
        let defaultOrgName = user?.organizationVerification?.organizationName || '';
        if (!defaultOrgName && user?.organizationId) {
          const org = repo.getOrganization(user.organizationId);
          if (org) defaultOrgName = org.legalName || '';
        }
        if (!defaultOrgName && user) {
          defaultOrgName = `${user.firstName} ${user.lastName} Organization`;
        }
        return sendHtml(200, renderVerifyOrganizationPage({
          userId,
          method: methodParam,
          organizationName: defaultOrgName,
          returnUrl
        }));
      }
      if (method === 'GET' && url.pathname === '/identity-verified') {
        const session = getAuthSession();
        const userId = session?.userId || '';
        const returnUrl = url.searchParams.get('returnUrl') || '';
        const methodParam = url.searchParams.get('method') || '';
        let accountType = url.searchParams.get('accountType') || '';
        let cacNumber = url.searchParams.get('cacNumber') || '';
        let tinNumber = url.searchParams.get('tinNumber') || '';
        let organizationName = url.searchParams.get('organizationName') || '';

        let verifiedName = '';
        let dateOfBirth = '';
        let idMethod = methodParam.toUpperCase() === 'BVN' ? 'BVN' : 'NIN';

        if (userId) {
          const user = repo.getUser(userId);
          if (user) {
            verifiedName = user.identityVerification?.verifiedName ||
              [user.firstName, user.middleName, user.lastName].filter(Boolean).join(' ').toUpperCase();
            dateOfBirth = user.identityVerification?.dateOfBirth || user.dateOfBirth || '14 MAY 1990';
            if (!methodParam && user.identityVerification?.method) {
              idMethod = user.identityVerification.method;
            }
            if (!accountType && user.accountType) {
              accountType = user.accountType;
            }
            if (!cacNumber && user.organizationVerification?.cacNumber) {
              cacNumber = user.organizationVerification.cacNumber;
            }
            if (!tinNumber && user.organizationVerification?.tinNumber) {
              tinNumber = user.organizationVerification.tinNumber;
            }
            if (!organizationName && user.organizationVerification?.organizationName) {
              organizationName = user.organizationVerification.organizationName;
            }
            if (!organizationName && user.organizationId) {
              const org = repo.getOrganization(user.organizationId);
              if (org) {
                organizationName = org.legalName || '';
                if (!cacNumber && org.registrationNumber) cacNumber = org.registrationNumber;
                if (!tinNumber && org.taxId) tinNumber = org.taxId;
              }
            }
          }
        }

        if (!verifiedName) {
          verifiedName = accountType.toUpperCase() === 'PERSONAL'
            ? 'VERIFIED USER'
            : accountType.toUpperCase() === 'ORGANIZATION'
              ? 'VERIFIED REPRESENTATIVE'
              : 'VERIFIED VENDOR';
        }

        return sendHtml(200, renderIdentityVerifiedPage({
          userId,
          method: idMethod,
          verifiedName,
          dateOfBirth,
          accountType: accountType || 'VENDOR',
          cacNumber,
          tinNumber,
          organizationName,
          returnUrl
        }));
      }
      if (method === 'GET' && url.pathname === '/verify-otp') {
        return sendHtml(200, renderOtpPage());
      }
      if (method === 'GET' && url.pathname === '/terms') {
        return sendHtml(200, renderTermsPage());
      }
      if (method === 'GET' && url.pathname === '/privacy') {
        return sendHtml(200, renderPrivacyPage());
      }
      if (method === 'GET' && url.pathname === '/login') {
        return sendHtml(200, renderLoginPage(repo.getActiveSlideImages()));
      }
      if (method === 'GET' && (url.pathname === '/logout' || url.pathname === '/auth/logout')) {
        const token = getSessionToken();
        if (token) {
          try { authService.logout(token); } catch {}
        }
        clearSessionCookie();
        res.writeHead(302, {
          Location: '/login?loggedOut=true',
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
        });
        return res.end();
      }
      if (method === 'GET' && (url.pathname === '/logout-all' || url.pathname === '/auth/logout-all')) {
        const token = getSessionToken();
        const session = getAuthSession();
        if (session) {
          try { authService.revokeAllSessions(session.userId); } catch {}
        } else if (token) {
          const s = repo.getSession(token);
          if (s) {
            try { authService.revokeAllSessions(s.userId); } catch {}
          }
        }
        if (token) {
          try { authService.logout(token); } catch {}
        }
        clearSessionCookie();
        res.writeHead(302, {
          Location: '/login?loggedOutAll=true',
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
        });
        return res.end();
      }
      if (method === 'GET' && url.pathname === '/health') {
        const format = url.searchParams.get('format');
        if (format === 'json' || (req.headers.accept && req.headers.accept.includes('application/json') && !req.headers.accept.includes('text/html'))) {
          return sendJson(200, {
            status: 'UP',
            platform: 'MATIP',
            version: '2.0.0',
            uptime: process.uptime(),
            auditJournalBlocks: repo.getAuditJournalLength(),
            auditIntegrity: repo.verifyAuditJournalIntegrity(),
            usersCount: repo.getAllUsers().length,
            organizationsCount: repo.getAllOrganizations().length
          });
        }
        return sendHtml(200, renderSystemHealthPage({
          status: 'OPERATIONAL',
          uptimeSeconds: process.uptime(),
          platform: 'MATIP',
          version: '2.0.0',
          usersCount: repo.getAllUsers().length,
          organizationsCount: repo.getAllOrganizations().length,
          auditJournalLength: repo.getAuditJournalLength(),
          auditIntegrity: repo.verifyAuditJournalIntegrity(),
          timestamp: new Date().toUTCString()
        }));
      }
      if (method === 'GET' && url.pathname === '/forgot-password') {
        return sendHtml(200, renderForgotPasswordPage());
      }
      if (method === 'GET' && url.pathname === '/reset-password') {
        const token = url.searchParams.get('token') || '';
        return sendHtml(200, renderResetPasswordPage({ token }));
      }
      if (method === 'GET' && url.pathname === '/onboarding') {
        // SECURITY: Never mint a session from a query-string userId. Require an authenticated session.
        const session = getAuthSession();
        if (!session) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent('/onboarding')}` });
          return res.end();
        }
        return sendHtml(200, renderOnboardingPage());
      }
      if (method === 'GET' && url.pathname === '/profile') {
        try {
          const session = getAuthSession();
          if (!session) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname + url.search)}` });
            return res.end();
          }
          const user = repo.getUser(session.userId);
          if (!user) {
            res.writeHead(302, { Location: '/login' });
            return res.end();
          }
          const profile = profileService.getUserProfile(user.userId);
          return sendHtml(200, renderProfilePage(profile));
        } catch (err: any) {
          console.error('Error rendering profile page:', err);
          return sendHtml(500, `<h1>Error loading profile</h1><p>${err.message}</p><p><a href="/dashboard">Return to Dashboard</a></p>`);
        }
      }
      if (method === 'GET' && (url.pathname === '/chat' || url.pathname === '/ask-ai')) {
        try {
          const session = getAuthSession();
          if (!session) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname + url.search)}` });
            return res.end();
          }
          const user = repo.getUser(session.userId);
          if (!user) {
            res.writeHead(302, { Location: '/login' });
            return res.end();
          }
          const party = user.partyId ? repo.getParty(user.partyId) : undefined;
          const userRole = (party?.roles && party.roles.length > 0 ? party.roles[0] : session?.roles?.[0]) || 'BUYER';
          return sendHtml(200, renderAskAiChatPage({
            user: buildShellUser(user, party?.roles || session.roles, user.partyId),
            userRole,
            initialQuery: url.searchParams.get('q') || undefined
          }));
        } catch (err: any) {
          console.error('Error rendering Customer Support Chat page:', err);
          return sendHtml(500, `<h1>Error loading Customer Support Chat</h1><p>${err.message}</p><p><a href="/dashboard">Return to Dashboard</a></p>`);
        }
      }
      if (method === 'GET' && url.pathname === '/unauthorized') {
        const session = getAuthSession();
        const party = session ? repo.getParty(repo.getUser(session.userId)?.partyId || '') : undefined;
        const userRole = (party?.roles && party.roles.length > 0 ? party.roles[0] : session?.roles?.[0]) || 'NO_ASSIGNED_ROLE';
        return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['ASSIGNED_ROLE'] }));
      }
      if (method === 'GET' && url.pathname === '/dashboard') {
        const session = getAuthSession();
        if (!session) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname + url.search)}` });
          return res.end();
        }
        const user = repo.getUser(session.userId);
        if (!user) {
          res.writeHead(302, { Location: '/login' });
          return res.end();
        }
        if (user.accountStatus === 'UNVERIFIED') {
          res.writeHead(302, { Location: `/verify-otp?userId=${user.userId}` });
          return res.end();
        }
        const requestedRole = (url.searchParams.get('role') as any) || undefined;
        const party = user.partyId ? repo.getParty(user.partyId) : undefined;
        if (!requestedRole && user.accountType === 'VENDOR' && !party?.roles?.includes('MADOX_ADMIN')) {
          const token = getSessionToken();
          const context = token ? authService.getAuthContext(token) : null;
          if (context) {
            const dashboardData = vendorSupplierService.getVendorDashboard(context);
            let earningsSummary = null;
            let walletLedger: any[] = [];
            let vendorWallet: any = null;
            try {
              const vendorPartyId = context.organization?.organizationId || context.user.partyId;
              earningsSummary = settlementService.getPayeeEarningsSummary(vendorPartyId, context);
              vendorWallet = settlementService.getOrCreateAuthenticWallet(vendorPartyId, 'NGN');
              walletLedger = repo.getWalletLedger(vendorWallet.walletId);
            } catch {}
            const activeTab = url.searchParams.get('tab') || 'inputs';
            return sendHtml(200, renderVendorDashboard({ ...dashboardData, earningsSummary, walletLedger, activeTab, wallet: vendorWallet }, {
              fullName: `${context.user.firstName} ${context.user.lastName}`,
              roles: context.roles,
              activeRole: 'SUPPLIER',
              partyId: context.user.partyId,
              userId: context.user.userId,
              accountType: context.user.accountType || 'VENDOR',
              identityVerification: context.user.identityVerification
            }));
          }
        }
        if (!requestedRole && (user.accountType === 'ORGANIZATION' || party?.roles?.includes('ORGANIZATION_ADMIN') || party?.roles?.includes('COOPERATIVE')) && !party?.roles?.includes('MADOX_ADMIN')) {
          res.writeHead(302, { Location: '/organization' });
          return res.end();
        }
        if (!requestedRole && (user.accountType === 'PERSONAL' || user.accountType === 'FARMER') && !party?.roles?.includes('MADOX_ADMIN')) {
          res.writeHead(302, { Location: '/buyer-workspace' });
          return res.end();
        }
        try {
          const dashboard = dashboardService.getDashboard(user.userId, requestedRole);
          return sendHtml(200, renderDashboardPage(dashboard));
        } catch (err: any) {
          const userRole = (party?.roles && party.roles.length > 0 ? party.roles[0] : undefined) || 'NO_ASSIGNED_ROLE';
          return sendHtml(403, renderUnauthorizedPage({
            userRole,
            requiredRoles: requestedRole ? [requestedRole] : ['ASSIGNED_ROLE']
          }));
        }
      }
      if (method === 'GET' && url.pathname === '/wallet') {
        const session = getAuthSession();
        if (!session) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname + url.search)}` });
          return res.end();
        }
        const user = repo.getUser(session.userId);
        if (!user) {
          res.writeHead(302, { Location: '/login' });
          return res.end();
        }
        if (!url.searchParams.get('standalone')) {
          if (user.accountType === 'PERSONAL') {
            res.writeHead(302, { Location: '/buyer-workspace?tab=wallet' });
            return res.end();
          }
          if (user.accountType === 'ORGANIZATION') {
            res.writeHead(302, { Location: '/organization?tab=wallet' });
            return res.end();
          }
          if (user.accountType === 'VENDOR') {
            res.writeHead(302, { Location: '/vendor-workspace?tab=wallet' });
            return res.end();
          }
        }
        const partyId = user.partyId || 'pty_default';
        const party = repo.getParty(partyId);
        const authoritativeRoles = party?.roles && Array.isArray(party.roles) ? party.roles : session.roles;
        if (!authoritativeRoles || authoritativeRoles.length === 0) {
          return sendHtml(403, renderUnauthorizedPage({ userRole: 'NO_ASSIGNED_ROLE', requiredRoles: ['ASSIGNED_ROLE'] }));
        }
        const wallet = settlementService.getOrCreateAuthenticWallet(partyId, 'NGN');
        const ledger = repo.getWalletLedger(wallet.walletId);
        const token = getSessionToken();
        const authContext = token ? authService.getAuthContext(token) || undefined : undefined;
        const earnings = settlementService.getPayeeEarningsSummary(partyId, authContext);
        const isFinanceOrAdmin = authoritativeRoles.includes('MADOX_ADMIN') || authoritativeRoles.includes('FINANCIER');
        const withdrawals = settlementService.listWithdrawals(
          isFinanceOrAdmin ? undefined : { partyId },
          authContext
        );
        const approvedSettlements = repo
          .listSettlementObligations(isFinanceOrAdmin ? { status: 'APPROVED' } : { beneficiaryPartyId: partyId, status: 'APPROVED' });

        return sendHtml(200, renderWalletPage({
          wallet,
          ledgerEntries: ledger,
          earnings,
          withdrawals,
          approvedSettlements,
          user: buildShellUser(user, authoritativeRoles, partyId)
        }));
      }
      if (method === 'GET' && url.pathname === '/transactions') {
        const session = getAuthSession();
        if (!session) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname + url.search)}` });
          return res.end();
        }
        const user = repo.getUser(session.userId);
        if (user?.accountType === 'PERSONAL') {
          res.writeHead(302, { Location: '/buyer-workspace?tab=transactions' });
          return res.end();
        }
        if (user?.accountType === 'ORGANIZATION') {
          res.writeHead(302, { Location: '/organization?tab=wallet' });
          return res.end();
        }
        if (user?.accountType === 'VENDOR') {
          res.writeHead(302, { Location: '/vendor-workspace?tab=wallet' });
          return res.end();
        }
        res.writeHead(302, { Location: '/wallet' });
        return res.end();
      }

      if (method === 'GET' && url.pathname === '/farmers') {
        const session = getAuthSession();
        if (!session) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname + url.search)}` });
          return res.end();
        }
        const user = repo.getUser(session.userId);
        if (user?.accountType === 'ORGANIZATION') {
          res.writeHead(302, { Location: '/organization?tab=farmers' });
          return res.end();
        }
        if (user?.accountType === 'VENDOR' || session.roles.includes('SUPPLIER') || session.roles.includes('VENDOR')) {
          res.writeHead(302, { Location: '/vendor-workspace?tab=farmers' });
          return res.end();
        }
        res.writeHead(302, { Location: '/participants' });
        return res.end();
      }

      if (method === 'GET' && (url.pathname === '/admin' || url.pathname === '/super-admin')) {
        try {
          const authContext = requirePermission('manage', 'platform');
          const dashboard = dashboardService.getDashboard(authContext.user.userId, 'MADOX_ADMIN');
          return sendHtml(200, renderDashboardPage(dashboard));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/admin` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN'] }));
        }
      }
      if (method === 'GET' && url.pathname === '/admin/users') {
        try {
          const authContext = requirePermission('manage', 'users');
          const query = url.searchParams.get('q') || '';
          const page = parseInt(url.searchParams.get('page') || '1', 10);
          const result = adminService.searchUsers(query, page, 50, authContext);
          return sendHtml(200, renderAdminUsersPage(result, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            roles: authContext.roles,
            partyId: authContext.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/admin/users` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN'] }));
        }
      }

      // ==========================================
      // SUPER ADMIN: AUTH SLIDESHOW MANAGER
      // ==========================================
      if (method === 'GET' && url.pathname === '/admin/slideshow') {
        try {
          const authContext = requirePermission('manage', 'platform');
          const noticeMsg = url.searchParams.get('msg');
          let notice: { type: 'success' | 'error' | 'info'; text: string } | undefined;
          if (noticeMsg === 'added') notice = { type: 'success', text: 'Picture added to slideshow successfully.' };
          else if (noticeMsg === 'updated') notice = { type: 'success', text: 'Slideshow picture updated successfully.' };
          else if (noticeMsg === 'deleted') notice = { type: 'success', text: 'Picture deleted from slideshow.' };
          else if (noticeMsg === 'reset') notice = { type: 'success', text: 'Slideshow reset to default agricultural gallery.' };

          return sendHtml(200, renderAdminSlideshowPage(repo.getAllSlideImages(), {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            roles: authContext.roles,
            partyId: authContext.user.partyId
          }, notice));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/admin/slideshow` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN'] }));
        }
      }

      if (method === 'POST' && (url.pathname === '/admin/slideshow/add' || url.pathname === '/api/v1/admin/slideshow')) {
        try {
          const authContext = requirePermission('manage', 'platform');
          const body = await readBody();
          if (!body.imageUrl || !body.title) {
            return sendJson(400, { error: 'Image URL and title are required.' });
          }
          const newSlide = repo.saveSlideImage({
            id: `slide_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            category: body.category || 'other',
            title: body.title.trim(),
            subtitle: (body.subtitle || '').trim(),
            imageUrl: body.imageUrl.trim(),
            order: parseInt(body.order, 10) || (repo.getAllSlideImages().length + 1),
            isActive: body.isActive !== false && body.isActive !== 'false',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          return sendJson(201, { success: true, slide: newSlide });
        } catch (err: any) {
          return sendJson(err.message.includes('permission') || err.message.includes('Authentication') ? 403 : 500, { error: err.message });
        }
      }

      if ((method === 'POST' || method === 'PUT') && url.pathname.startsWith('/admin/slideshow/') && url.pathname.endsWith('/edit')) {
        try {
          const authContext = requirePermission('manage', 'platform');
          const parts = url.pathname.split('/');
          const id = decodeURIComponent(parts[3]);
          const existing = repo.getSlideImage(id);
          if (!existing) {
            return sendJson(404, { error: 'Slide not found.' });
          }
          const body = await readBody();
          const updated = repo.saveSlideImage({
            ...existing,
            category: body.category || existing.category,
            title: body.title !== undefined ? body.title.trim() : existing.title,
            subtitle: body.subtitle !== undefined ? body.subtitle.trim() : existing.subtitle,
            imageUrl: body.imageUrl !== undefined ? body.imageUrl.trim() : existing.imageUrl,
            order: body.order !== undefined ? parseInt(body.order, 10) : existing.order,
            isActive: body.isActive !== undefined ? (body.isActive !== false && body.isActive !== 'false') : existing.isActive,
            updatedAt: new Date().toISOString()
          });
          return sendJson(200, { success: true, slide: updated });
        } catch (err: any) {
          return sendJson(err.message.includes('permission') || err.message.includes('Authentication') ? 403 : 500, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/admin/slideshow/') && url.pathname.endsWith('/toggle')) {
        try {
          const authContext = requirePermission('manage', 'platform');
          const parts = url.pathname.split('/');
          const id = decodeURIComponent(parts[3]);
          const existing = repo.getSlideImage(id);
          if (!existing) {
            return sendJson(404, { error: 'Slide not found.' });
          }
          const updated = repo.saveSlideImage({
            ...existing,
            isActive: !existing.isActive,
            updatedAt: new Date().toISOString()
          });
          return sendJson(200, { success: true, slide: updated });
        } catch (err: any) {
          return sendJson(err.message.includes('permission') || err.message.includes('Authentication') ? 403 : 500, { error: err.message });
        }
      }

      if ((method === 'POST' || method === 'DELETE') && url.pathname.startsWith('/admin/slideshow/') && url.pathname.endsWith('/delete')) {
        try {
          const authContext = requirePermission('manage', 'platform');
          const parts = url.pathname.split('/');
          const id = decodeURIComponent(parts[3]);
          const deleted = repo.deleteSlideImage(id);
          return sendJson(200, { success: true, deleted });
        } catch (err: any) {
          return sendJson(err.message.includes('permission') || err.message.includes('Authentication') ? 403 : 500, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/admin/slideshow/reset') {
        try {
          const authContext = requirePermission('manage', 'platform');
          const defaultSlides = repo.resetDefaultSlideImages();
          return sendJson(200, { success: true, slides: defaultSlides });
        } catch (err: any) {
          return sendJson(err.message.includes('permission') || err.message.includes('Authentication') ? 403 : 500, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/auth/slideshow') {
        const slides = repo.getActiveSlideImages();
        return sendJson(200, { success: true, slides });
      }

      if (method === 'GET' && (url.pathname === '/admin/audit' || url.pathname === '/admin/security')) {
        try {
          const isSecurityRoute = url.pathname === '/admin/security';
          const rawTab = url.searchParams.get('tab') || (isSecurityRoute ? 'security' : 'explorer');
          const activeTab: 'explorer' | 'security' | 'alerts' | 'retention' =
            rawTab === 'security' || rawTab === 'alerts' || rawTab === 'retention'
              ? rawTab
              : 'explorer';

          const authContext = requirePermission(
            'read',
            isSecurityRoute || activeTab === 'security' || activeTab === 'alerts' ? 'security' : 'audit'
          );

          const filters = {
            q: url.searchParams.get('q') || undefined,
            category: (url.searchParams.get('category') as any) || 'ALL',
            outcome: (url.searchParams.get('outcome') as any) || 'ALL',
            actorType: (url.searchParams.get('actorType') as any) || 'ALL',
            actorUserId: url.searchParams.get('actorUserId') || undefined,
            targetEntityType: url.searchParams.get('targetEntityType') || undefined,
            targetEntityId: url.searchParams.get('targetEntityId') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined,
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            sortBy: (url.searchParams.get('sortBy') as any) || 'SEQUENCE_DESC',
            page: parseInt(url.searchParams.get('page') || '1', 10),
            pageSize: parseInt(url.searchParams.get('pageSize') || '25', 10)
          };

          const queryResult = auditSecurityService.queryAuditEvents(filters, authContext);
          const canManageSecurity = authContext.roles.includes('MADOX_ADMIN');
          const canExportAudit =
            authContext.roles.includes('MADOX_ADMIN') || authContext.roles.includes('FINANCIER');

          const securityDashboard = canManageSecurity
            ? auditSecurityService.getSecurityDashboard(authContext)
            : undefined;

          const alertStatusFilter = (url.searchParams.get('status') as any) || 'ALL';
          const alertSeverityFilter = (url.searchParams.get('severity') as any) || 'ALL';
          const alerts = canManageSecurity
            ? auditSecurityService.listSecurityAlerts(
                { status: alertStatusFilter, severity: alertSeverityFilter },
                authContext
              )
            : undefined;

          const selectedAlertId = url.searchParams.get('alertId');
          let selectedAlertDetail: { alert: any; supportingEvents: any[] } | undefined;
          if (canManageSecurity && selectedAlertId) {
            try {
              selectedAlertDetail = auditSecurityService.getSecurityAlert(selectedAlertId, authContext);
            } catch {
              selectedAlertDetail = undefined;
            }
          }

          const retentionPolicies = auditSecurityService.listRetentionPolicies(authContext);

          return sendHtml(
            200,
            renderAuditSecurityWorkspaceView({
              activeTab,
              user: {
                userId: authContext.user.userId,
                partyId: authContext.user.partyId,
                fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
                email: authContext.user.email,
                roles: authContext.roles,
                activeRole: authContext.roles[0]
              },
              queryResult,
              filters,
              securityDashboard,
              alerts,
              selectedAlertDetail,
              retentionPolicies,
              canManageSecurity,
              canExportAudit
            })
          );
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(
            403,
            renderUnauthorizedPage({
              userRole,
              requiredRoles:
                url.pathname === '/admin/security'
                  ? ['MADOX_ADMIN']
                  : ['MADOX_ADMIN', 'FINANCIER', 'CUSTOMER_CARE', 'PROGRAMME_MANAGER', 'COOPERATIVE', 'NGO_MANAGER']
            })
          );
        }
      }

      if (method === 'GET' && url.pathname === '/finance') {
        try {
          const authContext = requirePermission('read', 'finance');
          const currency = url.searchParams.get('currency') || undefined;
          const startDate = url.searchParams.get('startDate') || undefined;
          const endDate = url.searchParams.get('endDate') || undefined;
          const organizationId = url.searchParams.get('organizationId') || undefined;
          const projectId = url.searchParams.get('projectId') || undefined;

          const metrics = financeService.getFinanceDashboardMetrics({
            currency, startDate, endDate, organizationId, projectId
          }, authContext);
          const recentTx = financeService.getTransactionRegister({ pageSize: 10 }, authContext).items;
          const pendingAdjustments = financeService.listFinancialAdjustments({ status: 'PENDING_APPROVAL' }, authContext);

          return sendHtml(200, renderFinancePanelMasterView(metrics, recentTx, pendingAdjustments, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/finance` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['FINANCIER', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && url.pathname === '/finance/transactions') {
        try {
          const authContext = requirePermission('read', 'finance');
          const page = parseInt(url.searchParams.get('page') || '1', 10);
          const pageSize = parseInt(url.searchParams.get('pageSize') || '20', 10);
          const searchQuery = url.searchParams.get('searchQuery') || undefined;
          const paymentStatus = url.searchParams.get('paymentStatus') as any || undefined;
          const currency = url.searchParams.get('currency') || undefined;
          const filters = { page, pageSize, searchQuery, paymentStatus, currency };
          const result = financeService.getTransactionRegister(filters, authContext);
          return sendHtml(200, renderTransactionRegisterView(result, filters, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/finance/transactions` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/finance\/transactions\/([^\/]+)$/)) {
        const txId = url.pathname.split('/')[3];
        try {
          const authContext = requirePermission('read', 'finance');
          const tx = financeService.getTransactionDetail(txId, authContext);
          if (!tx) {
            return sendHtml(404, '<h3>Transaction not found</h3>');
          }
          return sendHtml(200, renderTransactionDetailView(tx, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname === '/finance/reports') {
        try {
          const authContext = requirePermission('read', 'finance');
          const revExp = financeService.getRevenueExpenseReport({}, authContext);
          const trialBalance = financeService.getTrialBalanceReport({}, authContext);
          return sendHtml(200, renderFinancialReportsView(revExp, trialBalance, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/finance/reports` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname === '/finance/adjustments') {
        try {
          const authContext = requirePermission('read', 'finance');
          const adjustments = financeService.listFinancialAdjustments({}, authContext);
          return sendHtml(200, renderFinancialAdjustmentsView(adjustments, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/finance/adjustments` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname === '/settlements') {
        try {
          const authContext = requirePermission('read', 'settlements');
          const settlements = settlementService.listSettlements({}, authContext);
          const withdrawals = settlementService.listWithdrawals({}, authContext);
          return sendHtml(200, renderSettlementsWorkspaceView(settlements, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }, withdrawals));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/settlements` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/settlements\/([^\/]+)$/)) {
        const settlementId = url.pathname.split('/')[2];
        try {
          const authContext = requirePermission('read', 'settlements');
          const settlement = settlementService.getSettlement(settlementId, authContext);
          const ledgerEntries = repo.listFinancialLedgerEntries({ settlementId: settlement.settlementId });
          return sendHtml(200, renderSettlementDetailView(settlement, ledgerEntries, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      // MODULE 31: FINANCING, GRANTS & CAPITAL ACCESS HTML WORKSPACES
      if (method === 'GET' && (url.pathname === '/financing' || url.pathname === '/capital-grants')) {
        try {
          const authContext = requirePermission('read', 'financing');
          const opps = financingService.listFinancingOpportunities({}, authContext);
          const apps = financingService.listApplications({}, authContext);
          const providers = financingService.listFundingProviders();
          
          let readinessSummary = undefined;
          try {
            const participant = repo.getParticipantByPartyId(authContext.party.partyId);
            if (participant) {
              const profile = financingService.getFinancingReadinessProfile(participant.participantId, authContext);
              readinessSummary = {
                score: profile.overallReadinessScore,
                riskRating: profile.riskRating,
                sufficiency: profile.dataSufficiency
              };
            }
          } catch {
            // fallback
          }

          return sendHtml(200, renderFinancingHubView(
            opps,
            apps,
            providers,
            readinessSummary,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/financing` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname === '/financing/opportunities') {
        try {
          const authContext = requirePermission('read', 'financing');
          const type = url.searchParams.get('type') || undefined;
          const location = url.searchParams.get('location') || undefined;
          const commodity = url.searchParams.get('commodity') || undefined;
          const opps = financingService.listFinancingOpportunities({ opportunityType: type, location, commodity }, authContext);

          return sendHtml(200, renderOpportunitiesCatalogView(
            opps,
            { type, location, commodity },
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/financing/opportunities` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/financing\/opportunities\/([^\/]+)$/)) {
        const oppId = url.pathname.split('/')[3];
        try {
          const authContext = requirePermission('read', 'financing');
          const opp = financingService.getFinancingOpportunity(oppId);
          if (!opp) return sendHtml(404, '<h3>Opportunity not found</h3>');

          let assessment = undefined;
          try {
            const participant = repo.getParticipantByPartyId(authContext.party.partyId);
            if (participant) {
              assessment = financingService.assessOpportunityEligibility(oppId, participant.participantId, authContext);
            }
          } catch {
            // assessment is optional preview
          }

          return sendHtml(200, renderOpportunityDetailView(
            opp,
            assessment,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname === '/financing/readiness') {
        try {
          const authContext = requirePermission('read', 'financing');
          const targetParticipantId = url.searchParams.get('participantId');
          let participantId = targetParticipantId;

          if (!participantId) {
            const p = repo.getParticipantByPartyId(authContext.party.partyId);
            participantId = p ? p.participantId : 'part_001';
          }

          const profile = financingService.getFinancingReadinessProfile(participantId, authContext);
          return sendHtml(200, renderReadinessProfileView(
            profile,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/financing/readiness` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname === '/financing/applications') {
        try {
          const authContext = requirePermission('read', 'financing');
          const status = url.searchParams.get('status') || undefined;
          const apps = financingService.listApplications({ status }, authContext);

          return sendHtml(200, renderApplicationsRegisterView(
            apps,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/financing/applications` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/financing\/applications\/([^\/]+)$/)) {
        const appId = url.pathname.split('/')[3];
        try {
          const authContext = requirePermission('read', 'financing');
          const app = financingService.getApplicationById(appId, authContext);
          const roles = authContext.roles || [];
          const isReviewer = roles.includes('MADOX_ADMIN') || roles.includes('FINANCIER') || roles.includes('PROGRAMME_MANAGER');

          return sendHtml(200, renderApplicationDetailView(
            app,
            isReviewer,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname === '/financing/analytics') {
        try {
          const authContext = requirePermission('read', 'financing');
          const analytics = financingService.getFinancingAnalytics(authContext);

          return sendHtml(200, renderFinancingAnalyticsView(
            analytics,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/financing/analytics` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      // ==========================================
      // MODULE 32: CUSTOMER CARE & TICKETING HTML WORKSPACES
      // ==========================================
      if (method === 'GET' && url.pathname === '/support') {
        try {
          const authContext = requirePermission('read', 'tickets');
          const tab = url.searchParams.get('tab') || 'all';
          const tickets = customerCareService.listTickets({}, authContext);

          return sendHtml(200, renderCustomerPortalView(
            tickets,
            tab,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/support` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname === '/support/new') {
        try {
          const authContext = requirePermission('create', 'tickets');
          return sendHtml(200, renderNewTicketView(
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/support/new` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/support\/tickets\/([^\/]+)$/)) {
        const ticketId = url.pathname.match(/^\/support\/tickets\/([^\/]+)$/)![1];
        try {
          const authContext = requirePermission('read', 'tickets');
          const detail = customerCareService.getTicketById(ticketId, authContext);
          let relatedSummary: Record<string, any> | undefined = undefined;
          if (detail.ticket.relatedEntityType && detail.ticket.relatedEntityId) {
            const rel = customerCareService.getRelatedEntitySummary(detail.ticket.relatedEntityType, detail.ticket.relatedEntityId);
            if (rel.exists) relatedSummary = rel.summary;
          }

          return sendHtml(200, renderTicketDetailView(
            detail.ticket,
            detail.messages,
            relatedSummary,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/support/tickets/${ticketId}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && (url.pathname === '/support/queue' || url.pathname === '/support/workspace')) {
        try {
          const authContext = requirePermission('read', 'tickets');
          if (!authContext.roles.some(r => ['MADOX_ADMIN', 'CUSTOMER_CARE', 'FINANCIER'].includes(r))) {
            throw new Error('Access Denied: Agent workspace restricted to Customer Care and Administrators.');
          }
          const queue = url.searchParams.get('q') || 'all';
          const tickets = customerCareService.listTickets({}, authContext);

          return sendHtml(200, renderCustomerCareWorkspaceView(
            tickets,
            queue,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['CUSTOMER_CARE', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && (url.pathname === '/support/analytics' || url.pathname === '/support/dashboard')) {
        try {
          const authContext = requirePermission('read', 'tickets');
          if (!authContext.roles.some(r => ['MADOX_ADMIN', 'CUSTOMER_CARE', 'FINANCIER', 'PROGRAMME_MANAGER', 'ANALYST'].includes(r))) {
            throw new Error('Access Denied: Support SLA analytics restricted.');
          }
          const metrics = customerCareService.getDashboardMetrics(authContext);

          return sendHtml(200, renderCustomerCareDashboardView(
            metrics,
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['CUSTOMER_CARE', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && url.pathname === '/support/admin/config') {
        try {
          const authContext = requirePermission('manage', 'platform');
          return sendHtml(200, renderAdminSupportConfigView(
            buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any
          ));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/support/admin/config` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      // ==========================================
      // MODULE 33: DOCUMENTS, COMPLIANCE & APPROVALS HTML WORKSPACES
      // ==========================================
      if (method === 'GET' && (url.pathname === '/approvals' || url.pathname === '/compliance-approvals')) {
        try {
          const authContext = requirePermission('read', 'approvals');
          const tabParam = url.searchParams.get('tab');
          const tab = (!tabParam || tabParam === 'pending_my_approval') ? 'pending' : tabParam;
          const metrics = complianceService.getApprovalQueueMetrics(authContext);
          const requests = complianceService.listApprovalRequests({}, authContext);
          const documents = complianceService.listDocuments({}, authContext);
          const assessments = complianceService.listComplianceIssues({}, authContext);

          return sendHtml(200, renderComplianceApprovalsWorkspaceView({
            activeTab: tab,
            metrics,
            requests,
            documents,
            assessments
          }, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          console.error('ERR ON /approvals:', err);
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/approvals` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/approvals\/requests\/([^\/]+)$/)) {
        const requestId = url.pathname.match(/^\/approvals\/requests\/([^\/]+)$/)![1];
        try {
          const authContext = requirePermission('read', 'approvals');
          const request = complianceService.getApprovalRequest(requestId, authContext);
          if (!request) return sendJson(404, { error: `Approval request '${requestId}' not found` });

          const supportingDocs = (request.supportingDocumentIds || [])
            .map(id => {
              try {
                return complianceService.getDocument(id, authContext);
              } catch {
                return undefined;
              }
            })
            .filter(Boolean) as any[];

          return sendHtml(200, renderApprovalRequestDetailView(request, supportingDocs, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/approvals/requests/${requestId}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/documents\/([^\/]+)$/)) {
        const documentId = url.pathname.match(/^\/documents\/([^\/]+)$/)![1];
        try {
          const authContext = requirePermission('read', 'documents');
          const doc = complianceService.getDocument(documentId, authContext);
          if (!doc) return sendJson(404, { error: `Document '${documentId}' not found` });

          const allDocs = repo.getAllDocumentRecords();
          const versions = allDocs.filter(d => (d.rootDocumentId === doc.rootDocumentId || d.documentId === doc.rootDocumentId || d.rootDocumentId === doc.documentId));

          return sendHtml(200, renderDocumentDetailView(doc, versions, {
            fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
            email: authContext.user.email,
            activeRole: authContext.roles[0],
            roles: authContext.roles,
            partyId: authContext.party.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/documents/${documentId}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      // ==========================================
      // MODULE 34: REPORTING, ANALYTICS & INTELLIGENCE HTML VIEW
      // ==========================================
      if (method === 'GET' && (url.pathname === '/analytics' || url.pathname === '/reporting' || url.pathname === '/intelligence')) {
        try {
          const authContext = requirePermission('read', 'analytics');
          const tab = (url.searchParams.get('tab') || 'overview') as any;
          const filters = {
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          };

          const overview = reportingService.getExecutiveOverviewMetrics(filters, authContext);
          const agriculture = reportingService.getAgriculturalPerformanceMetrics(filters, authContext);
          const financial = reportingService.getTransactionAnalytics(filters, authContext);
          const operational = reportingService.getOperationalAnalytics(filters, authContext);
          const intelligence = reportingService.generatePlatformIntelligence(filters, authContext);
          const forecasts = [
            reportingService.generateForecastingModel('HARVEST_VOLUME_MT', 3, filters, authContext),
            reportingService.generateForecastingModel('COMMODITY_DEMAND_MT', 3, filters, authContext)
          ];
          const scheduledReports = reportingService.listScheduledReports(authContext);
          const executions = repo.getAllReportExecutions();

          return sendHtml(200, renderAnalyticsDashboardView({
            activeTab: tab,
            overview,
            agriculture,
            financial,
            operational,
            intelligence,
            forecasts,
            scheduledReports,
            executions,
            filters,
            user: {
              fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
              email: authContext.user.email,
              activeRole: authContext.roles[0],
              roles: authContext.roles,
              partyId: authContext.party.partyId
            }
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/analytics` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      // ==========================================
      // MODULE 35: NOTIFICATIONS, MESSAGING & COMMUNICATION MANAGEMENT HTML VIEWS
      // ==========================================
      if (method === 'GET' && url.pathname === '/notifications') {
        try {
          const authContext = requirePermission('read', 'notifications');
          const tab = (url.searchParams.get('tab') || 'all') as any;
          const category = (url.searchParams.get('category') || 'ALL') as any;
          const partyId = authContext.party.partyId;

          const notifications = notificationService.listUserNotifications(partyId, {}, authContext);
          const unreadCount = notificationService.getUnreadCount(partyId);
          const announcements = notificationService.listActiveAnnouncementsForUser(authContext);
          const preferences = notificationService.getUserPreferences(partyId);

          return sendHtml(200, renderNotificationCenterView({
            user: buildShellUser(authContext.user, authContext.roles, partyId, authContext.organization) as any,
            notifications,
            unreadCount,
            announcements,
            preferences,
            activeTab: tab,
            activeCategory: category
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/notifications` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      // REST API: GET /api/v1/admin/communications (communication governance console data)
      if (method === 'GET' && url.pathname === '/api/v1/admin/communications') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const authContext = authService.getAuthContext(token);
          if (!authContext) return sendJson(401, { error: 'Authentication required' });
          const authzContext = authzService.buildContext(
            authContext.user.userId,
            authContext.party.partyId,
            authContext.roles,
            authContext.organization?.organizationId
          );
          authzService.enforce(authzContext, 'read', 'communications', { targetPartyId: authContext.party.partyId });
          const tab = (url.searchParams.get('tab') || 'deliveries') as string;
          const status = (url.searchParams.get('status') as any) || undefined;
          const channel = (url.searchParams.get('channel') as any) || undefined;
          const category = (url.searchParams.get('category') as any) || undefined;
          const stats = notificationService.getDeliveryStats(authContext);
          const deliveryLogs = notificationService.listDeliveryLogs({ status, channel, category }, authContext);
          const templates = notificationService.listTemplates();
          const announcements = notificationService.listAnnouncements(authContext);
          return sendJson(200, {
            success: true,
            activeTab: tab,
            stats,
            deliveryLogs,
            templates,
            announcements
          });
        } catch (err: any) {
          const msg = String(err?.message || '');
          if (msg.includes('Authentication required') || msg.includes('UNAUTHORIZED')) {
            return sendJson(401, { error: msg });
          }
          return sendJson(403, { error: msg });
        }
      }

      if (method === 'GET' && url.pathname === '/admin/communications') {
        try {
          const authContext = requirePermission('read', 'communications');
          const tab = (url.searchParams.get('tab') || 'deliveries') as any;
          const stats = notificationService.getDeliveryStats(authContext);
          const deliveryLogs = notificationService.listDeliveryLogs({}, authContext);
          const templates = notificationService.listTemplates();
          const announcements = repo.getAllPlatformAnnouncements();

          return sendHtml(200, renderAdminCommunicationsView({
            user: {
              partyId: authContext.party.partyId,
              fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
              email: authContext.user.email,
              roles: authContext.roles,
              activeRole: authContext.roles[0]
            },
            stats,
            deliveryLogs,
            templates,
            announcements,
            activeTab: tab
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=/admin/communications` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      // ==========================================
      // MODULE 36: SEARCH, DISCOVERY & GLOBAL NAVIGATION HTML WORKSPACE
      // ==========================================
      if (method === 'GET' && url.pathname === '/search') {
        try {
          const authContext = requirePermission('read', 'search');
          const searchParams = {
            q: url.searchParams.get('q') || undefined,
            category: (url.searchParams.get('category') || 'ALL') as any,
            entityType: url.searchParams.get('entityType') || undefined,
            status: url.searchParams.get('status') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined,
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            sortBy: (url.searchParams.get('sortBy') || undefined) as any,
            page: url.searchParams.get('page') ? parseInt(url.searchParams.get('page')!, 10) : 1,
            pageSize: url.searchParams.get('pageSize') ? parseInt(url.searchParams.get('pageSize')!, 10) : 20
          };

          const searchResponse = globalSearchService.search(searchParams, authContext);
          const recentActivity = globalSearchService.getRecentActivity(authContext);

          return sendHtml(
            200,
            renderGlobalSearchView({
              user: buildShellUser(authContext.user, authContext.roles, authContext.party.partyId, authContext.organization) as any,
              searchResponse,
              recentSearches: recentActivity.recentSearches,
              recentVisits: recentActivity.recentVisits,
              quickDestinations: recentActivity.quickDestinations
            })
          );
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required') || err.message.includes('UNAUTHORIZED')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname + url.search)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole }));
        }
      }

      // ==========================================
      // PHASE 4: MOBILE FIELD COMPANION (PWA)
      // ==========================================
      if (method === 'GET' && url.pathname === '/manifest.json') {
        const manifest = {
          name: 'MAIP Mobile Field Companion',
          short_name: 'MAIP Field',
          description: 'Madox Agricultural Transaction & Intelligence Platform - Field Operations Companion',
          start_url: '/mobile',
          display: 'standalone',
          background_color: '#f8fafc',
          theme_color: '#15803d',
          icons: [
            {
              src: '/assets/logo.png',
              sizes: '192x192',
              type: 'image/png'
            },
            {
              src: '/assets/logo.png',
              sizes: '512x512',
              type: 'image/png'
            }
          ]
        };
        res.writeHead(200, { 'Content-Type': 'application/manifest+json; charset=utf-8' });
        return res.end(JSON.stringify(manifest, null, 2));
      }

      if (method === 'GET' && url.pathname === '/sw.js') {
        const swScript = `// MAIP Mobile Field Companion Service Worker
const CACHE_NAME = 'maip-mobile-cache-v1';
const PRECACHE_URLS = ['/mobile', '/assets/theme.css', '/assets/logo.png', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const reqUrl = new URL(event.request.url);
  if (reqUrl.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(
          JSON.stringify({ offline: true, error: 'Network unavailable. Stored in offline outbox.' }),
          { headers: { 'Content-Type': 'application/json' }, status: 503 }
        );
      })
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      const fetchPromise = fetch(event.request).then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const toCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, toCache));
        }
        return networkResponse;
      }).catch(() => cachedResponse);
      return cachedResponse || fetchPromise;
    })
  );
});
`;
        res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
        return res.end(swScript);
      }

      if (method === 'GET' && (url.pathname === '/mobile.html' || url.pathname === '/preview/mobile')) {
        const filePath = path.join(process.cwd(), 'mobile.html');
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, 'utf8');
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          return res.end(content);
        }
      }

      if (method === 'GET' && url.pathname === '/mobile') {
        const token = getSessionToken();
        if (!token) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent('/mobile')}` });
          return res.end();
        }
        const user = getAuthUser();
        if (!user) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent('/mobile')}` });
          return res.end();
        }
        if (user.accountStatus === 'UNVERIFIED') {
          res.writeHead(302, { Location: `/verify-otp?userId=${user.userId}` });
          return res.end();
        }
        const authContext = authService.getAuthContext(token);
        if (!authContext) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent('/mobile')}` });
          return res.end();
        }
        try {
          const bootstrap = mobileSyncService.getBootstrapData(authContext);
          return sendHtml(200, renderMobileFieldCompanionPage(bootstrap));
        } catch (err: any) {
          return sendHtml(500, `<h1>Error loading Mobile Companion</h1><p>${err.message}</p>`);
        }
      }

      if (method === 'GET' && url.pathname === '/assets/theme.css') {
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
        return res.end(getMadoxThemeCss());
      }
      if (method === 'GET' && url.pathname === '/assets/logo.png') {
        const logoPath = path.join(process.cwd(), 'assets', 'logo.png');
        if (fs.existsSync(logoPath)) {
          const img = fs.readFileSync(logoPath);
          res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400' });
          return res.end(img);
        }
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        return res.end('Logo not found');
      }

      // ==========================================
      // REST API: HEALTH & AUDIT
      // ==========================================
      if (method === 'GET' && url.pathname === '/api/v1/health') {
        const acceptHeader = req.headers.accept || '';
        const isHtmlBrowser = acceptHeader.includes('text/html') && !acceptHeader.startsWith('application/json') && url.searchParams.get('format') !== 'json';

        if (url.searchParams.get('view') === 'html' || isHtmlBrowser) {
          return sendHtml(200, renderSystemHealthPage({
            status: 'OPERATIONAL',
            uptimeSeconds: process.uptime(),
            platform: 'MATIP',
            version: '2.0.0',
            usersCount: repo.getAllUsers().length,
            organizationsCount: repo.getAllOrganizations().length,
            auditJournalLength: repo.getAuditJournalLength(),
            auditIntegrity: repo.verifyAuditJournalIntegrity(),
            timestamp: new Date().toUTCString()
          }));
        }
        return sendJson(200, {
          status: 'UP',
          platform: 'MATIP',
          version: '2.0.0',
          database: 'CONNECTED',
          uptimeSeconds: process.uptime(),
          auditJournalBlocks: repo.getAuditJournalLength(),
          auditIntegrity: repo.verifyAuditJournalIntegrity()
        });
      }

      // ==========================================
      // REST API: AUTHENTICATION (SECTION 6)
      // ==========================================
      if (method === 'POST' && url.pathname === '/api/v1/auth/register') {
        const body = await readBody();
        const result = await authService.register(body);
        // SECURITY: New accounts remain UNVERIFIED until OTP verification succeeds.
        // No session or OTP code is returned by the registration endpoint.
        return sendJson(201, {
          success: true,
          ...result,
          user: AuthService.sanitizeUser(result.user),
          verificationRequired: true
        });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/verify-otp') {
        const { userId, code } = await readBody();
        const result = authService.verifyOtp(userId, code);
        setSessionCookie(result.session.token);
        return sendJson(200, sanitizeAuthPayload(result));
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/resend-otp') {
        const { userId, channel } = await readBody();
        const otp = await authService.resendOtp(userId, channel);
        return sendJson(200, { success: true, otpId: otp.otpId, resendAvailableAt: otp.resendAvailableAt });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/set-language') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const body = await readBody();
        const userId = session.userId;
        const language = body.language || 'en';
        authService.setPreferredLanguage(userId, language);
        appendCookieHeader(`madox_lang=${encodeURIComponent(language)}; Path=/; Max-Age=31536000; SameSite=Lax`);
        return sendJson(200, { success: true, language });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/verify-identity') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const body = await readBody();
        const userId = session.userId;
        const { method: idMethod, idNumber, dateOfBirth } = body;
        try {
          const result = authService.recordIdentityVerification(userId, { method: idMethod, idNumber, dateOfBirth });
          return sendJson(200, sanitizeAuthPayload(result));
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/skip-identity') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        authService.skipIdentityVerification(session.userId);
        return sendJson(200, { success: true, skipped: true });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/verify-organization') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const body = await readBody();
        const userId = session.userId;
        const { cacNumber, tinNumber, organizationName } = body;
        try {
          const result = authService.recordOrganizationVerification(userId, { cacNumber, tinNumber, organizationName });
          return sendJson(200, sanitizeAuthPayload(result));
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/skip-organization-verification') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        authService.skipOrganizationVerification(session.userId);
        return sendJson(200, { success: true, skipped: true });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/login') {
        const body = await readBody();
        const clientIp = (req.socket?.remoteAddress || req.headers['x-forwarded-for'] as string) || '127.0.0.1';
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const result = await authService.login({
          email: body.email || body.identifier || '',
          identifier: body.identifier || body.email || '',
          password: body.password,
          rememberMe: !!body.rememberMe,
          returnUrl: body.returnUrl,
          ipAddress: clientIp,
          userAgent
        });
        const maxAge = result.session.rememberMe ? 7 * 24 * 3600 : 24 * 3600;
        setSessionCookie(result.session.token, maxAge);
        return sendJson(200, { success: true, ...sanitizeAuthPayload(result) });
      }

      // ==========================================
      // OFFICIAL GOOGLE OAUTH 2.0 & OPENID CONNECT
      // ==========================================

      if (method === 'GET' && (url.pathname === '/api/v1/auth/google/initiate' || url.pathname === '/auth/google')) {
        const mode = url.searchParams.get('mode') || 'signin';
        const returnUrl = url.searchParams.get('returnUrl') || '';
        const accountType = url.searchParams.get('accountType') || 'PERSONAL';
        const isAndroidWebView = url.searchParams.get('platform') === 'android' ||
          String(req.headers['x-requested-with'] || '').toLowerCase() === 'com.madox.agro';

        const clientId = process.env.GOOGLE_CLIENT_ID;
        const appUrl = process.env.APP_URL || `${(req.headers['x-forwarded-proto'] as string) || 'http'}://${req.headers.host || 'localhost:3000'}`;
        const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${appUrl}/api/v1/auth/google/callback`;

        if (!clientId || clientId.includes('your_google_client_id') || clientId.trim() === '') {
          // Google Cloud OAuth credentials not yet configured
          const target = mode === 'signup' ? '/register?error=google_oauth_unconfigured' : '/login?error=google_oauth_unconfigured';
          res.writeHead(302, { Location: target });
          return res.end();
        }

        const state = crypto.randomBytes(32).toString('hex');
        const nonce = crypto.randomBytes(16).toString('hex');
        googleOAuthStates.set(state, {
          mode,
          returnUrl,
          accountType,
          createdAt: Date.now(),
          ...(isAndroidWebView ? { platform: 'android' } : {})
        } as any);

        // Official Google OAuth 2.0 endpoint with prompt=select_account
        const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?` + new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: 'openid email profile',
          access_type: 'offline',
          prompt: 'select_account',
          state,
          nonce
        }).toString();

        res.writeHead(302, { Location: googleAuthUrl });
        return res.end();
      }

      if (method === 'GET' && url.pathname === '/api/v1/auth/google/callback') {
        const error = url.searchParams.get('error');
        if (error) {
          if (error === 'access_denied') {
            res.writeHead(302, { Location: '/login?notice=google_cancelled' });
            return res.end();
          }
          res.writeHead(302, { Location: `/login?error=${encodeURIComponent(error)}` });
          return res.end();
        }

        const code = url.searchParams.get('code');
        const stateKey = url.searchParams.get('state');

        if (!code || !stateKey) {
          res.writeHead(302, { Location: '/login?error=missing_oauth_code' });
          return res.end();
        }

        const stateData = googleOAuthStates.get(stateKey);
        if (!stateData) {
          res.writeHead(302, { Location: '/login?error=invalid_or_expired_state' });
          return res.end();
        }
        googleOAuthStates.delete(stateKey);

        const clientId = process.env.GOOGLE_CLIENT_ID;
        const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
        const appUrl = process.env.APP_URL || `${(req.headers['x-forwarded-proto'] as string) || 'http'}://${req.headers.host || 'localhost:3000'}`;
        const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${appUrl}/api/v1/auth/google/callback`;

        try {
          const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              code,
              client_id: clientId || '',
              client_secret: clientSecret || '',
              redirect_uri: redirectUri,
              grant_type: 'authorization_code'
            }).toString()
          });

          if (!tokenRes.ok) {
            const tokenErr = await tokenRes.text();
            console.error('[Google OAuth Token Exchange Error]:', tokenErr);
            res.writeHead(302, { Location: '/login?error=google_token_exchange_failed' });
            return res.end();
          }

          const tokenData = await tokenRes.json();
          const accessToken = tokenData.access_token;

          const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` }
          });

          if (!userinfoRes.ok) {
            res.writeHead(302, { Location: '/login?error=google_userinfo_failed' });
            return res.end();
          }

          const profile = await userinfoRes.json();
          const clientIp = (req.socket?.remoteAddress || req.headers['x-forwarded-for'] as string) || '127.0.0.1';
          const userAgent = (req.headers['user-agent'] as string) || 'Google-OAuth2';

          const authResult = await authService.authenticateWithGoogleOAuth({
            sub: profile.sub,
            email: profile.email,
            email_verified: profile.email_verified,
            name: profile.name,
            given_name: profile.given_name,
            family_name: profile.family_name,
            picture: profile.picture,
            accountType: stateData.accountType as any,
            returnUrl: stateData.returnUrl,
            ipAddress: clientIp,
            userAgent
          });

          setSessionCookie(authResult.session.token, 7 * 24 * 3600, 'Lax');
          if ((stateData as any).platform === 'android') {
            const deepLink = `madoxagro://auth/complete?token=${encodeURIComponent(authResult.session.token)}&redirectUrl=${encodeURIComponent(authResult.redirectUrl || '/dashboard')}`;
            return sendHtml(200, `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${deepLink}"></head><body style="font-family:sans-serif;text-align:center;padding:2rem;background:#123C32;color:#fff;"><p>Completing sign in...</p><a href="${deepLink}" style="color:#34D399;font-weight:700;">Return to Madoxs Agro</a><script>window.location.href=${JSON.stringify(deepLink)};</script></body></html>`);
          }
          res.writeHead(302, { Location: authResult.redirectUrl || '/dashboard' });
          return res.end();
        } catch (authErr: any) {
          console.error('[Google OAuth Callback Error]:', authErr.message);
          res.writeHead(302, { Location: `/login?error=${encodeURIComponent(authErr.message)}` });
          return res.end();
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/auth/android-session') {
        const token = url.searchParams.get('token') || '';
        const rawRedirect = url.searchParams.get('redirectUrl') || '/dashboard';
        const safeRedirect = rawRedirect.startsWith('/') && !rawRedirect.startsWith('//') ? rawRedirect : '/dashboard';
        const ctx = token ? authService.getAuthContext(token) : undefined;
        if (!ctx) {
          res.writeHead(302, { Location: '/login?error=invalid_oauth_session' });
          return res.end();
        }
        setSessionCookie(token, 7 * 24 * 3600, 'Lax');
        return sendHtml(200, `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><script>try{localStorage.setItem('matip_token',${JSON.stringify(token)});}catch(e){}window.location.replace(${JSON.stringify(safeRedirect)});</script></body></html>`);
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/google/credential') {
        const body = await readBody();
        const idToken = body.credential || body.id_token;
        if (!idToken) return sendJson(400, { error: 'Credential ID token is required' });

        try {
          const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
          if (!verifyRes.ok) throw new Error('Invalid or expired Google credential');
          const payload = await verifyRes.json();

          const clientId = process.env.GOOGLE_CLIENT_ID;
          if (!clientId || clientId.includes('your_google_client_id') || clientId.trim() === '') {
            throw new Error('Google OAuth is not configured');
          }
          if (payload.aud !== clientId) {
            throw new Error('Google credential audience does not match configured Client ID');
          }
          if (!payload.email || !(payload.email_verified === 'true' || payload.email_verified === true)) {
            throw new Error('Google account email is not verified');
          }

          const clientIp = (req.socket?.remoteAddress || req.headers['x-forwarded-for'] as string) || '127.0.0.1';
          const userAgent = (req.headers['user-agent'] as string) || 'Google-GIS';

          const authResult = await authService.authenticateWithGoogleOAuth({
            sub: payload.sub,
            email: payload.email,
            email_verified: payload.email_verified === 'true' || payload.email_verified === true,
            name: payload.name,
            given_name: payload.given_name,
            family_name: payload.family_name,
            picture: payload.picture,
            accountType: body.accountType,
            returnUrl: body.returnUrl,
            ipAddress: clientIp,
            userAgent
          });

          setSessionCookie(authResult.session.token, 7 * 24 * 3600);
          return sendJson(200, { success: true, ...sanitizeAuthPayload(authResult) });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/google') {
        // SECURITY: Never trust client-supplied Google identity fields (sub/email).
        // Only accept a Google-issued ID token and validate it with Google + configured audience.
        const body = await readBody();
        const idToken = body.credential || body.id_token;
        if (!idToken) {
          return sendJson(400, { error: 'Google credential ID token is required' });
        }
        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId || clientId.includes('your_google_client_id') || clientId.trim() === '') {
          return sendJson(400, { error: 'Google OAuth is not configured' });
        }
        try {
          const verifyRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
          if (!verifyRes.ok) throw new Error('Invalid or expired Google credential');
          const payload = await verifyRes.json();
          if (payload.aud !== clientId) {
            throw new Error('Google credential audience does not match configured Client ID');
          }
          if (!payload.email || !(payload.email_verified === 'true' || payload.email_verified === true)) {
            throw new Error('Google account email is not verified');
          }
          const clientIp = (req.socket?.remoteAddress || req.headers['x-forwarded-for'] as string) || '127.0.0.1';
          const userAgent = (req.headers['user-agent'] as string) || 'Google-SSO';
          const result = await authService.authenticateWithGoogleOAuth({
            sub: payload.sub,
            email: payload.email,
            email_verified: true,
            name: payload.name,
            given_name: payload.given_name,
            family_name: payload.family_name,
            picture: payload.picture,
            accountType: body.accountType,
            returnUrl: body.returnUrl,
            ipAddress: clientIp,
            userAgent
          });
          setSessionCookie(result.session.token, 7 * 24 * 3600);
          return sendJson(200, { success: true, ...sanitizeAuthPayload(result) });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/logout') {
        let token = getSessionToken();
        if (!token) {
          try {
            const body = await readBody();
            if (body && typeof body === 'object' && body.token) {
              token = body.token;
            }
          } catch {}
        }
        if (token) {
          try { authService.logout(token); } catch {}
        }
        clearSessionCookie();
        return sendJson(200, { success: true });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/logout-all') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const count = authService.revokeAllSessions(session.userId);
        clearSessionCookie();
        return sendJson(200, { success: true, revokedCount: count });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/logout-others') {
        const token = getSessionToken();
        const session = getAuthSession();
        if (!session || !token) return sendJson(401, { error: 'Authentication required' });
        const count = authService.revokeOtherSessions(session.userId, token);
        return sendJson(200, { success: true, revokedCount: count });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/session/renew') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const renewed = authService.renewSession(token);
          const maxAge = renewed.rememberMe ? 7 * 24 * 3600 : 24 * 3600;
          setSessionCookie(renewed.token, maxAge);
          return sendJson(200, { success: true, session: renewed });
        } catch (err: any) {
          return sendJson(401, { error: err.message || 'Failed to renew session' });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/auth/session') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        const context = authService.getAuthContext(token);
        if (!context) return sendJson(401, { error: 'Invalid or expired session' });
        return sendJson(200, { success: true, context: sanitizeAuthPayload({ context }).context });
      }

      if (method === 'GET' && url.pathname === '/api/v1/admin/overview') {
        try {
          requirePermission('manage', 'platform');
        } catch (err: any) {
          return sendJson(err.message.includes('Authentication required') ? 401 : 403, { error: err.message });
        }
        return sendJson(200, {
          success: true,
          platform: 'MATIP',
          usersCount: repo.getAllUsers().length,
          auditLength: repo.getAuditJournalLength()
        });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/forgot-password') {
        const { identifier } = await readBody();
        const clientIp = (req.socket?.remoteAddress || req.headers['x-forwarded-for'] as string) || '127.0.0.1';
        const result = authService.requestPasswordReset(identifier, { ipAddress: clientIp });
        // SECURITY: Never disclose the reset token in the HTTP response; deliver it out-of-band only.
        return sendJson(200, {
          success: true,
          message: result.message
        });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/reset-password') {
        const { token, newPassword, confirmPassword } = await readBody();
        const clientIp = (req.socket?.remoteAddress || req.headers['x-forwarded-for'] as string) || '127.0.0.1';
        const success = authService.resetPassword(token, newPassword, confirmPassword, { ipAddress: clientIp });
        clearSessionCookie();
        return sendJson(200, {
          success,
          message: 'Password has been reset successfully. Please sign in with your new password.'
        });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/change-password') {
        const session = getAuthSession();
        const token = getSessionToken();
        if (!session || !token) return sendJson(401, { error: 'Authentication required' });
        const { currentPassword, newPassword, confirmPassword, revokeOtherSessions } = await readBody();
        const success = authService.changePassword(
          session.userId,
          currentPassword,
          newPassword,
          confirmPassword,
          { currentSessionToken: token, revokeOtherSessions: revokeOtherSessions !== false }
        );
        return sendJson(200, {
          success,
          message: 'Password has been changed successfully.'
        });
      }

      if (method === 'PUT' && url.pathname === '/api/v1/auth/account-status') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        try {
          requirePermission('manage', 'users');
        } catch (err: any) {
          return sendJson(err.message.includes('Authentication') ? 401 : 403, { error: err.message });
        }
        const { targetUserId, newStatus } = await readBody();
        const user = authService.updateAccountStatus(session.party.partyId, targetUserId, newStatus);
        return sendJson(200, { success: true, user: AuthService.sanitizeUser(user) });
      }

      // ==========================================
      // REST API: ONBOARDING (MODULE 5)
      // ==========================================
      if (method === 'POST' && url.pathname === '/api/v1/onboarding/profile') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const body = await readBody();
        if (body.userId && body.userId !== session.userId) {
          return sendJson(403, { error: 'Cannot modify another user\'s onboarding profile.' });
        }
        const result = await authService.completeOnboardingProfile(session.userId, body);
        return sendJson(200, { success: true, ...result, user: AuthService.sanitizeUser(result.user) });
      }

      if (method === 'POST' && url.pathname === '/api/v1/onboarding/organization') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const body = await readBody();
        if (body.userId && body.userId !== session.userId) {
          return sendJson(403, { error: 'Cannot create an organization for another user.' });
        }
        const result = await authService.createOrganizationOnboarding(session.userId, body);
        return sendJson(201, { success: true, ...result });
      }

      if (method === 'POST' && url.pathname === '/api/v1/onboarding/invite') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const body = await readBody();
        if (body.invitedByUserId && body.invitedByUserId !== session.userId) {
          return sendJson(403, { error: 'Cannot invite on behalf of another user.' });
        }
        const invitation = await authService.createOrganizationInvitation(session.userId, body);
        return sendJson(201, { success: true, invitation });
      }

      if (method === 'POST' && url.pathname === '/api/v1/onboarding/accept-invite') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const body = await readBody();
        if (body.userId && body.userId !== session.userId) {
          return sendJson(403, { error: 'Cannot accept an invitation for another user.' });
        }
        const result = await authService.acceptOrganizationInvitation(session.userId, body.token);
        return sendJson(200, { success: true, ...result });
      }

      // ==========================================
      // REST API: USER PROFILE (SECTION 7)
      // ==========================================
      if (method === 'GET' && url.pathname.startsWith('/api/v1/profile')) {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const callerUser = repo.getUser(session.userId);
        const callerParty = callerUser ? repo.getParty(callerUser.partyId) : undefined;
        const callerRoles: string[] = callerParty?.roles || session.roles || [];
        const requestedUserId = url.searchParams.get('userId') || session.userId;
        if (requestedUserId !== session.userId && !callerRoles.includes('MADOX_ADMIN')) {
          return sendJson(403, { error: 'FORBIDDEN: Cannot access another user\'s profile.' });
        }
        const profile = profileService.getUserProfile(requestedUserId);
        return sendJson(200, { success: true, profile });
      }

      if (method === 'PUT' && url.pathname.startsWith('/api/v1/profile')) {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const body = await readBody();
        const callerUser = repo.getUser(session.userId);
        const callerParty = callerUser ? repo.getParty(callerUser.partyId) : undefined;
        const callerRoles: string[] = callerParty?.roles || session.roles || [];
        const targetUserId = body.userId || session.userId;
        if (targetUserId !== session.userId && !callerRoles.includes('MADOX_ADMIN')) {
          return sendJson(403, { error: 'FORBIDDEN: Cannot modify another user\'s profile.' });
        }
        const profile = profileService.updateProfile(targetUserId, body);
        return sendJson(200, { success: true, profile });
      }

      if (method === 'POST' && url.pathname === '/api/v1/profile/change-password') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const { currentPassword, newPassword, userId: explicitUserId } = await readBody();
        if (explicitUserId && explicitUserId !== session.userId) {
          return sendJson(403, { error: 'FORBIDDEN: Cannot change another user\'s password.' });
        }
        const token = getSessionToken();
        const success = profileService.changePassword(session.userId, currentPassword, newPassword, undefined, token ? {
          currentSessionToken: token,
          revokeOtherSessions: true
        } : undefined);
        return sendJson(200, { success });
      }

      // ==========================================
      // REST API: DASHBOARD (SECTION 8)
      // ==========================================
      if (method === 'GET' && url.pathname === '/api/v1/dashboard') {
        const session = getAuthSession();
        const authUser = getAuthUser();
        if (!session || !authUser) return sendJson(401, { error: 'Authentication required' });
        const queryUserId = url.searchParams.get('userId') || undefined;
        if (queryUserId && queryUserId !== authUser.userId) {
          const callerParty = authUser.partyId ? repo.getParty(authUser.partyId) : undefined;
          const callerRoles = callerParty?.roles || session.roles || [];
          if (!callerRoles.includes('MADOX_ADMIN')) {
            return sendJson(403, { error: 'FORBIDDEN: Cannot access another user\'s dashboard.' });
          }
        }
        const userId = queryUserId || authUser.userId;
        const role = (url.searchParams.get('role') as any) || undefined;
        try {
          const dashboard = dashboardService.getDashboard(userId, role);
          return sendJson(200, { success: true, dashboard });
        } catch (err: any) {
          if (err.message?.includes('FORBIDDEN')) {
            return sendJson(403, { error: err.message });
          }
          return sendJson(400, { error: err.message });
        }
      }

      // ==========================================
      // REST API: PROCUREMENT, SETTLEMENT, INTELLIGENCE
      // ==========================================
      if (method === 'POST' && url.pathname === '/api/v1/procurement/tickets') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const callerUser = repo.getUser(session.userId);
        const callerRoles: string[] = (callerUser ? repo.getParty(callerUser.partyId)?.roles : undefined) || session.roles || [];
        if (!callerRoles.some(r => ['MADOX_ADMIN', 'AGGREGATOR', 'PROCUREMENT_OFFICER', 'FIELD_OFFICER', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'ORGANIZATION_ADMIN', 'COOPERATIVE'].includes(r))) {
          return sendJson(403, { error: 'Access Denied: Insufficient role to create procurement tickets.' });
        }
        const payload = await readBody();
        const ticket = procurementService.createAndCommitTicket(payload);
        return sendJson(201, { success: true, ticket });
      }

      if (method === 'POST' && url.pathname === '/api/v1/settlement/execute') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        const callerUser = repo.getUser(session.userId);
        const callerRoles: string[] = (callerUser ? repo.getParty(callerUser.partyId)?.roles : undefined) || session.roles || [];
        if (!callerRoles.some(r => ['MADOX_ADMIN', 'FINANCIER'].includes(r))) {
          return sendJson(403, { error: 'Access Denied: Only MADOX_ADMIN or FINANCIER may execute settlement.' });
        }
        const payload = await readBody();
        const result = procurementService.executeTicketSettlement(payload);
        return sendJson(200, { success: true, ticket: result.ticket, transaction: result.transaction });
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/intelligence/insights/')) {
        const partyId = url.pathname.split('/').pop();
        if (!partyId) return sendJson(400, { error: 'partyId required' });
        const insights = repo.getInsightsForParty(partyId);
        return sendJson(200, { success: true, partyId, insights });
      }

      // ==========================================
      // REST API: ORGANIZATION & MEMBERSHIPS (SECTION 9)
      // ==========================================
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/organization\/([^\/]+)$/)) {
        const orgId = url.pathname.split('/')[4];
        try {
          const context = requirePermission('read', 'organizations', { targetOrganizationId: orgId });
          const profile = orgService.getOrganizationProfile(orgId, context);
          return sendJson(200, { success: true, profile });
        } catch (err: any) {
          return sendJson(err.message.includes('Authentication') ? 401 : 403, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/organization\/([^\/]+)\/members$/)) {
        const orgId = url.pathname.split('/')[4];
        try {
          const context = requirePermission('read', 'users', { targetOrganizationId: orgId });
          const members = orgService.listOrganizationMembers(orgId, context);
          return sendJson(200, { success: true, members });
        } catch (err: any) {
          return sendJson(err.message.includes('Authentication') ? 401 : 403, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname.match(/^\/api\/v1\/organization\/([^\/]+)\/members\/([^\/]+)\/status$/)) {
        const parts = url.pathname.split('/');
        const orgId = parts[4];
        const membershipId = parts[6];
        try {
          const context = requirePermission('manage', 'users', { targetOrganizationId: orgId });
          const { status } = await readBody();
          const member = orgService.updateMemberStatus(orgId, membershipId, status, context);
          return sendJson(200, { success: true, member });
        } catch (err: any) {
          return sendJson(err.message.includes('Authentication') ? 401 : 403, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname === '/api/v1/organization/switch') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const { targetOrganizationId } = await readBody();
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const result = orgService.switchActiveOrganization(context.user.userId, targetOrganizationId, token);
          return sendJson(200, result);
        } catch (err: any) {
          return sendJson(403, { error: err.message });
        }
      }

      // Project Membership
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/projects\/([^\/]+)\/members$/)) {
        const projectId = url.pathname.split('/')[4];
        try {
          const context = requirePermission('manage', 'projects', { targetProjectId: projectId }); // Ideally targetOrganizationId is checked inside service
          const { personId, assignedRole } = await readBody();
          const member = orgService.assignProjectAccess(projectId, personId, assignedRole, context);
          return sendJson(201, { success: true, member });
        } catch (err: any) {
          return sendJson(err.message.includes('Authentication') ? 401 : 403, { error: err.message });
        }
      }

      // ==========================================
      // REST API: PLATFORM ADMINISTRATION (MODULE 10)
      // ==========================================
      
      if (method === 'GET' && url.pathname === '/api/v1/admin/users') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const query = url.searchParams.get('q') || '';
          const page = parseInt(url.searchParams.get('page') || '1', 10);
          const result = adminService.searchUsers(query, page, 20, context);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/admin\/users\/([^\/]+)$/)) {
        const userId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const user = adminService.getUserDetails(userId, context);
          return sendJson(200, { success: true, user });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname.match(/^\/api\/v1\/admin\/users\/([^\/]+)\/roles$/)) {
        const userId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const { roles } = await readBody();
          const updatedRoles = adminService.updateUserRoles(userId, roles, context);
          return sendJson(200, { success: true, roles: updatedRoles });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') || err.message.includes('Platform Administrator') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/admin/audit') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const limit = parseInt(url.searchParams.get('limit') || '100', 10);
          const logs = adminService.getAuditLogs(limit, context);
          return sendJson(200, { success: true, logs });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/admin/health') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const health = adminService.getSystemHealth(context);
          return sendJson(200, { success: true, health });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ==========================================
      // REST API: SUPER ADMIN STAFF ROLE MANAGEMENT
      // ==========================================

      if (method === 'GET' && url.pathname === '/api/v1/admin/staff') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.includes('MADOX_ADMIN') && !context.roles.includes('SYSTEM_ADMIN')) {
            return sendJson(403, { error: 'Access Denied: Super Admin role required' });
          }
          const staff = repo.listStaffMembers();
          return sendJson(200, { success: true, count: staff.length, staff });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/admin/staff/assign') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.includes('MADOX_ADMIN') && !context.roles.includes('SYSTEM_ADMIN')) {
            return sendJson(403, { error: 'Access Denied: Super Admin role required' });
          }
          const { userId, role, staffId, department, stationOrRegion } = await readBody();
          if (!userId || !role) {
            return sendJson(400, { error: 'userId and role are required' });
          }
          const assignment = repo.assignStaffRole(userId, role, context.user.userId, {
            staffId,
            department,
            stationOrRegion
          });
          return sendJson(200, { success: true, assignment });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/admin/staff/toggle-status') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.includes('MADOX_ADMIN') && !context.roles.includes('SYSTEM_ADMIN')) {
            return sendJson(403, { error: 'Access Denied: Super Admin role required' });
          }
          const { userId, status } = await readBody();
          if (!userId || !status) {
            return sendJson(400, { error: 'userId and status are required' });
          }
          const assignment = repo.updateStaffStatus(userId, status, context.user.userId);
          return sendJson(200, { success: true, assignment });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/admin/staff/remove') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.includes('MADOX_ADMIN') && !context.roles.includes('SYSTEM_ADMIN')) {
            return sendJson(403, { error: 'Access Denied: Super Admin role required' });
          }
          const { userId } = await readBody();
          if (!userId) {
            return sendJson(400, { error: 'userId is required' });
          }
          const removed = repo.removeStaffRole(userId, context.user.userId);
          return sendJson(200, { success: removed });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/settlements/clear') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.includes('FINANCIER') && !context.roles.includes('MADOX_ADMIN') && !context.roles.includes('SYSTEM_ADMIN')) {
            return sendJson(403, { error: 'Access Denied: Finance Officer role required' });
          }
          const { batchId } = await readBody();
          return sendJson(200, { success: true, clearedBatchId: batchId || `BAT-${Date.now()}`, timestamp: new Date().toISOString() });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/logistics/proof-of-delivery') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.includes('TRANSPORTER') && !context.roles.includes('MADOX_ADMIN') && !context.roles.includes('SYSTEM_ADMIN')) {
            return sendJson(403, { error: 'Access Denied: Logistics / Transporter role required' });
          }
          const body = await readBody();
          return sendJson(200, { success: true, waybillNumber: body.waybillNumber, recipientName: body.recipientName, status: 'DELIVERED', timestamp: new Date().toISOString() });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // ==========================================
      // REST API: ORGANIZATION & PROJECT (MODULE 11)
      // ==========================================

      // REST API: GET /api/v1/organizations (list organizations visible to caller)
      if (method === 'GET' && url.pathname === '/api/v1/organizations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const organizations = orgService.listOrganizations(context);
          return sendJson(200, { success: true, count: organizations.length, organizations });
        } catch (err: any) {
          const status = err.message.includes('Access Denied') ? 403 : err.message.includes('Authentication') || err.message.includes('Invalid session') ? 401 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/organizations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const org = orgService.createOrganization(data, context);
          return sendJson(201, { success: true, organization: org });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname.match(/^\/api\/v1\/organizations\/([^\/]+)\/status$/)) {
        const orgId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const { status } = await readBody();
          const org = orgService.updateOrganizationStatus(orgId, status, context);
          return sendJson(200, { success: true, organization: org });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/projects') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const orgId = data.organizationId;
          const project = projectService.createProject(orgId, data, context);
          return sendJson(201, { success: true, project });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname.match(/^\/api\/v1\/projects\/([^\/]+)\/status$/)) {
        const projectId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const { status } = await readBody();
          const project = projectService.updateProjectStatus(projectId, status, context);
          return sendJson(200, { success: true, project, ...project });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/organizations' || url.pathname === '/organization' || url.pathname === '/organization-dashboard' || url.pathname === '/organization-workspace' || url.pathname === '/admin/organizations' || url.pathname.match(/^\/organizations\/([^\/]+)$/))) {
        try {
          const session = getAuthSession();
          const token = session?.token || getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const explicitOrgId = url.pathname.startsWith('/organizations/') ? url.pathname.split('/')[2] : undefined;
          const userObj = repo.getUser(context.user.userId);
          const defaultOrgId =
            userObj?.organizationId ||
            context.user.organizationId ||
            context.organization?.organizationId ||
            repo.getMembershipsForUser(context.user.userId).find(m => m.status === 'ACTIVE')?.organizationId ||
            repo.getAllOrganizations()[0]?.organizationId ||
            'org_01';
          const orgId = explicitOrgId || defaultOrgId;
          const userOrgId = userObj?.organizationId || context.user.organizationId || context.organization?.organizationId || orgId;
          const authzContext = authzService.buildContext(
            context.user.userId,
            context.party.partyId,
            context.roles,
            userOrgId
          );
          authzService.enforce(authzContext, 'read', 'organizations', { targetOrganizationId: orgId });
          const profile = orgService.getOrganizationProfile(orgId, context);
          const orgProjects = repo.getAllProjects().filter(p => p.organizationId === orgId);
          const totalProjectBudget = orgProjects.reduce((sum, p) => sum + Number(p.targetBudget || 0), 0);
          const orgPartyId = profile.partyId || orgId;
          const orgWallet = settlementService.getOrCreateAuthenticWallet(orgPartyId, 'NGN');
          const walletLedger = repo.getWalletLedger(orgWallet.walletId);
          const activeTab = url.searchParams.get('tab') || 'inputs';

          const allListings = (repo as any).marketplaceListings ? Array.from((repo as any).marketplaceListings.values() as Iterable<any>) : [];
          const orgListings = allListings.filter(l => l.sellerPartyId === orgPartyId || l.sellerPartyId === context.user.partyId);

          const allLots = repo.getAllCommodityLots();
          const orgLots = allLots.filter(l => l.organizationId === orgId || l.organizationId === orgPartyId || l.participantId === orgPartyId);
          const availableLotsCount = orgLots.filter(l => l.lotStatus === 'AVAILABLE' || l.lotStatus === 'VERIFIED').length;
          
          const totalAvailableWeightMt = orgListings.reduce((sum, l) => sum + (Number(l.availableQuantityMt) || 0), 0);
          const totalReservedStockMt = orgListings.reduce((sum, l) => sum + (Number(l.reservedQuantityMt) || 0), 0);
          const totalOnHandStockMt = totalAvailableWeightMt + totalReservedStockMt;
          const totalSoldStockMt = orgListings.reduce((sum, l) => sum + (Number(l.soldQuantityMt) || 0), 0);
          const lowStockWarningsCount = orgListings.filter(l => (Number(l.availableQuantityMt) || 0) <= Math.max(1, Number(l.minOrderQuantityMt) || 5)).length;
          const activeListingsCount = orgListings.filter(l => l.status === 'ACTIVE').length;

          const allOrders = (repo as any).orders ? Array.from((repo as any).orders.values() as Iterable<any>) : [];
          const orgOrders = allOrders.filter(o => o.sellerPartyId === orgPartyId || o.sellerPartyId === context.user.partyId);
          const pendingOrdersCount = orgOrders.filter(o => o.status === 'CONFIRMED' || o.status === 'DRAFT').length;
          const inProgressOrdersCount = orgOrders.filter(o => o.status === 'IN_FULFILMENT' || o.status === 'DISPATCHED').length;
          const completedOrdersCount = orgOrders.filter(o => o.status === 'COMPLETED' || o.status === 'DELIVERED').length;
          const totalSalesValue = orgOrders.filter(o => o.status === 'COMPLETED' || o.status === 'DELIVERED').reduce((sum, o) => sum + o.totalOrderValue, 0);

          const enrolledFarmers = (typeof repo.getAllEnrolledFarmers === 'function'
            ? repo.getAllEnrolledFarmers()
            : Array.from(((repo as any).vendorEnrolledFarmers || new Map()).values())
          ).filter((f: any) => f.vendorPartyId === orgPartyId || f.vendorPartyId === context.user.partyId || f.vendorPartyId === orgId);
          const subscriptionPolicy = repo.getOrganizationSubscriptionPolicy();

          return sendHtml(200, renderOrganizationDashboard({
            ...profile,
            partyId: orgPartyId,
            totalProjectBudget,
            wallet: orgWallet,
            walletBalance: orgWallet.availableBalance,
            walletLedger,
            activeTab,
            activeListingsCount,
            recentListings: orgListings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
            availableLotsCount,
            totalAvailableWeightMt,
            totalOnHandStockMt,
            totalReservedStockMt,
            totalSoldStockMt,
            lowStockWarningsCount,
            pendingOrdersCount,
            inProgressOrdersCount,
            completedOrdersCount,
            totalSalesValue,
            recentOrders: orgOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
            enrolledFarmers,
            subscriptionPolicy,
            organizationVerification: context.user.organizationVerification,
            identityVerification: context.user.identityVerification
          }, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId,
            userId: context.user.userId,
            accountType: context.user.accountType || 'ORGANIZATION',
            identityVerification: context.user.identityVerification,
            organizationVerification: context.user.organizationVerification
          }));
        } catch (err: any) {
          console.error('[Organization Route Error]:', err.message);
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required') || err.message.includes('Invalid session')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'PROGRAMME_MANAGER'] }));
        }
      }

      if (method === 'GET' && (url.pathname === '/projects' || url.pathname.match(/^\/projects\/([^\/]+)$/))) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const explicitProjectId = url.pathname.startsWith('/projects/') ? url.pathname.split('/')[2] : undefined;
          const userOrgIds = new Set(repo.getMembershipsForUser(context.user.userId).map(m => m.organizationId));
          const allProjects = repo.getAllProjects();
          const scopedProject = allProjects.find(p => p.managerUserId === context.user.userId || userOrgIds.has(p.organizationId)) || allProjects[0];
          const projectId = explicitProjectId || scopedProject?.projectId || 'prj_01';
          const project = projectService.getProject(projectId, context);
          const projectFarms = repo.getAllFarms().filter(f => f.projectId === project.projectId || f.organizationId === project.organizationId);
          let cultivatedAreaHa = 0;
          for (const f of projectFarms) {
            const fields = repo.getFieldsForFarm(f.farmId);
            cultivatedAreaHa += fields.reduce((s, fld) => s + Number(fld.calculatedAreaHa || 0), 0);
          }
          const enrolledParticipantsCount = repo.getAllProjectParticipants
            ? repo.getAllProjectParticipants().filter(e => e.projectId === project.projectId).length
            : 0;
          const activeShipmentsCount = (repo as any).shipments
            ? Array.from(((repo as any).shipments as Map<string, any>).values()).filter((s: any) => s.status !== 'DELIVERED' && s.status !== 'CANCELLED').length
            : 0;
          return sendHtml(200, renderProjectDashboard({
            ...project,
            farmsCount: projectFarms.length,
            cultivatedAreaHa,
            enrolledParticipantsCount,
            activeShipmentsCount
          }, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required') || err.message.includes('Invalid session')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN', 'PROGRAMME_MANAGER', 'ORGANIZATION_ADMIN', 'COOPERATIVE'] }));
        }
      }

      // ==========================================
      // REST API: FIELD OFFICER (MODULE 12)
      // ==========================================

      if (method === 'POST' && url.pathname === '/api/v1/field/officers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const officer = fieldOfficerService.registerFieldOfficer(data, context);
          return sendJson(201, { success: true, officer });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/field/assignments') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const assignment = fieldOfficerService.createAssignment(data, context);
          return sendJson(201, { success: true, assignment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/field/tasks') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const orgId = data.orgId || context.organization?.organizationId || repo.getAllOrganizations()[0]?.organizationId || 'org_01';
          const task = fieldOfficerService.createTask(orgId, data, context);
          return sendJson(201, { success: true, task, ...task });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/field/visits') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const orgId = data.orgId || context.organization?.organizationId || repo.getAllOrganizations()[0]?.organizationId || 'org_01';
          const visit = fieldOfficerService.scheduleVisit(orgId, data, context);
          return sendJson(201, { success: true, visit, ...visit });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/field/submissions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const sub = fieldOfficerService.submitFieldData(data, context);
          return sendJson(201, { success: true, submission: sub });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname.match(/^\/api\/v1\/field\/submissions\/([^\/]+)\/review$/)) {
        const submissionId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const sub = fieldOfficerService.reviewSubmission(submissionId, data.orgId, data.status, data.rejectionReason, context);
          return sendJson(200, { success: true, submission: sub });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/field-workspace' || url.pathname === '/field-officers' || url.pathname === '/field-officer')) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.some(r => ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'FIELD_OFFICER'].includes(r))) {
            throw new Error('Access Denied');
          }
          const fo = repo.getFieldOfficerByUser(context.user.userId) || repo.getAllFieldOfficers()[0];
          const officerId = fo ? (fo.officerId || (fo as any).fieldOfficerId) : `fo_${context.user.userId}`;
          const assignmentsCount = fo ? repo.getAssignmentsForOfficer(officerId).length : 0;
          const tasksCount = fo ? repo.getTasksForOfficer(officerId).length : 0;
          const submissionsCount = fo ? repo.getSubmissionsByOfficer(officerId).length : 0;
          const visits = fo ? repo.getVisitsForOfficer(officerId) : repo.getAllFieldVisits();
          const defaultOrgId = fo?.assignedOrganizationId || context.organization?.organizationId || repo.getAllOrganizations()[0]?.organizationId || 'org_01';
          const defaultProjectId = repo.getAllProjects().find(p => p.organizationId === defaultOrgId)?.projectId || repo.getAllProjects()[0]?.projectId || 'prj_01';

          return sendHtml(200, renderFieldOfficerDashboard({
            assignmentsCount,
            tasksCount,
            submissionsCount,
            visits,
            officerId,
            organizationId: defaultOrgId,
            projectId: defaultProjectId
          }, {
            userId: context.user.userId,
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId,
            organizationId: defaultOrgId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required') || err.message.includes('Invalid session')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['FIELD_OFFICER', 'PROGRAMME_MANAGER', 'ORGANIZATION_ADMIN'] }));
        }
      }

      // ==========================================
      // REST API: PARTICIPANT MANAGEMENT (MODULE 13)
      // ==========================================

      if (method === 'POST' && url.pathname === '/api/v1/participants') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (context.user.accountType === 'VENDOR' && context.user.identityVerification?.status !== 'VERIFIED' && (context.party as any)?.kycStatus !== 'VERIFIED') {
            return sendJson(403, { error: 'Vendor identity verification required. Please verify your NIN or BVN in your profile before adding farmers under you.' });
          }
          const data = await readBody();
          const participant = participantService.registerParticipant(data.orgId, data.personData, data.participantData, context);
          return sendJson(201, { success: true, participant, ...participant });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') || err.message.includes('verification required') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname.match(/^\/api\/v1\/participants\/([^\/]+)\/status$/)) {
        const participantId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const existing = repo.getParticipant(participantId);
          const orgId = data.orgId || existing?.primaryOrganizationId || context.organization?.organizationId || 'org_01';
          const participant = participantService.updateParticipantStatus(participantId, orgId, data.status, data.verificationStatus, context);
          return sendJson(200, { success: true, participant, ...participant });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/participants\/([^\/]+)\/enroll$/)) {
        const participantId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const existing = repo.getParticipant(participantId);
          const orgId = data.orgId || existing?.primaryOrganizationId || context.organization?.organizationId || 'org_01';
          const enrollment = participantService.enrollInProject(participantId, data.projectId, orgId, context, Number(data.creditLineLimit || 0));
          return sendJson(201, { success: true, enrollment, ...enrollment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/participants' || url.pathname.match(/^\/participants\/([^\/]+)$/))) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const explicitParticipantId = url.pathname.startsWith('/participants/') ? url.pathname.split('/')[2] : undefined;
          const selfParticipant = repo.getParticipantByPartyId(context.party.partyId);
          const firstParticipant = selfParticipant || repo.getAllParticipants()[0];
          const participantId = explicitParticipantId || firstParticipant?.participantId || 'part_001';
          
          const profileData = participantService.getParticipantProfile(participantId, context);
          return sendHtml(200, renderParticipantDashboard(profileData, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId,
            userId: context.user.userId,
            accountType: context.user.accountType,
            identityVerification: context.user.identityVerification
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required') || err.message.includes('Invalid session')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'PROGRAMME_MANAGER', 'FIELD_OFFICER', 'FARMER'] }));
        }
      }

      // ==========================================
      // REST API: FARM & LAND MANAGEMENT (MODULE 14)
      // ==========================================

      if (method === 'POST' && url.pathname === '/api/v1/farms') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (context.user.accountType === 'VENDOR' && context.user.identityVerification?.status !== 'VERIFIED' && (context.party as any)?.kycStatus !== 'VERIFIED') {
            return sendJson(403, { error: 'Vendor identity verification required. Please verify your NIN or BVN in your profile before registering farms.' });
          }
          const data = await readBody();
          const farm = farmService.registerFarm(data.participantId, data.orgId, data.farmData || data, context);
          return sendJson(201, { success: true, farm, ...farm });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') || err.message.includes('verification required') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname.match(/^\/api\/v1\/farms\/([^\/]+)\/status$/)) {
        const farmId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const existingFarm = repo.getFarm(farmId);
          const orgId = data.orgId || existingFarm?.organizationId || context.organization?.organizationId || 'org_01';
          const farm = farmService.updateFarmStatus(farmId, orgId, data.status, data.verificationStatus, context);
          return sendJson(200, { success: true, farm, ...farm });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/farms\/([^\/]+)\/fields$/)) {
        const farmId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const existingFarm = repo.getFarm(farmId);
          const orgId = data.orgId || existingFarm?.organizationId || context.organization?.organizationId || 'org_01';
          const fieldInput = data.fieldData || {
            fieldName: data.fieldName,
            calculatedAreaHa: Number(data.calculatedAreaHa),
            soilType: data.soilType || 'LOAM',
            irrigationType: data.irrigationType || 'RAINFED',
            boundaryPolygon: data.boundaryPolygon || []
          };
          const field = farmService.registerField(farmId, orgId, fieldInput, context);
          return sendJson(201, { success: true, field, ...field });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/fields\/([^\/]+)\/crop-cycles$/)) {
        const fieldId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const existingField = repo.getField(fieldId);
          const existingFarm = existingField ? repo.getFarm(existingField.farmId) : undefined;
          const orgId = data.orgId || existingFarm?.organizationId || context.organization?.organizationId || 'org_01';
          const cycleInput = data.cycleData || {
            participantId: existingFarm?.participantId || context.user.partyId,
            cropCode: data.cropCode,
            seasonCode: data.seasonCode,
            cultivatedAreaHa: Number(data.cultivatedAreaHa),
            expectedYieldMtPerHa: Number(data.expectedYieldMtPerHa)
          };
          const cycle = farmService.addCropCycle(fieldId, orgId, cycleInput, context);
          return sendJson(201, { success: true, cycle, ...cycle });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/farms' || url.pathname.match(/^\/farms\/([^\/]+)$/))) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const explicitFarmId = url.pathname.startsWith('/farms/') ? url.pathname.split('/')[2] : undefined;
          const selfParticipant = repo.getParticipantByPartyId(context.party.partyId);
          const selfFarm = selfParticipant ? repo.getFarmsForParticipant(selfParticipant.participantId)[0] : undefined;
          const farmId = explicitFarmId || selfFarm?.farmId || repo.getAllFarms()[0]?.farmId || 'frm_01';
          
          const dashboardData = farmService.getFarmDashboard(farmId, context);
          return sendHtml(200, renderFarmDashboard(dashboardData, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          console.error('[/farms ERROR]:', err);
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required') || err.message.includes('Invalid session')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'PROGRAMME_MANAGER', 'FIELD_OFFICER', 'FARMER'] }));
        }
      }

      // ==========================================
      // REST API: PRODUCTION & CROP MANAGEMENT (MODULE 15)
      // ==========================================

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/crop-cycles\/([^\/]+)\/activities$/)) {
        const cropCycleId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const cycle = repo.getCropCycle(cropCycleId);
          const field = cycle ? repo.getField(cycle.fieldId) : undefined;
          const farm = field ? repo.getFarm(field.farmId) : undefined;
          const orgId = data.orgId || farm?.organizationId || context.organization?.organizationId || 'org_01';
          const activityInput = data.activityData || {
            activityType: data.activityType,
            activityDate: data.activityDate,
            inputsUsed: data.inputsUsed,
            observations: data.observations,
            costIncurred: data.costIncurred
          };
          const activity = productionService.recordActivity(cropCycleId, orgId, activityInput, context);
          return sendJson(201, { success: true, activity, ...activity });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/crop-cycles\/([^\/]+)\/harvests$/)) {
        const cropCycleId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const cycle = repo.getCropCycle(cropCycleId);
          const field = cycle ? repo.getField(cycle.fieldId) : undefined;
          const farm = field ? repo.getFarm(field.farmId) : undefined;
          const orgId = data.orgId || farm?.organizationId || context.organization?.organizationId || 'org_01';
          const harvestInput = data.harvestData || {
            harvestDate: data.harvestDate,
            recordedNetWeightKg: Number(data.recordedNetWeightKg),
            fieldMoisturePct: data.fieldMoisturePct !== undefined ? Number(data.fieldMoisturePct) : undefined,
            qualityGrade: data.qualityGrade || 'GRADE_1'
          };
          const harvest = productionService.recordHarvest(cropCycleId, orgId, harvestInput, context);
          return sendJson(201, { success: true, harvest, ...harvest });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/production' || url.pathname.match(/^\/(production|crop-cycles)\/([^\/]+)$/))) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const explicitCycleId = (url.pathname.startsWith('/production/') || url.pathname.startsWith('/crop-cycles/')) ? url.pathname.split('/')[2] : undefined;
          const selfParticipant = repo.getParticipantByPartyId(context.party.partyId);
          const selfCycle = selfParticipant ? repo.getAllCropCycles().find(c => c.participantId === selfParticipant.participantId) : undefined;
          const cropCycleId = explicitCycleId || selfCycle?.cropCycleId || repo.getAllCropCycles()[0]?.cropCycleId || 'cc_01';
          
          const dashboardData = productionService.getProductionDashboard(cropCycleId, context);
          return sendHtml(200, renderProductionDashboard(dashboardData, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          console.error('[/production ERROR]:', err);
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required') || err.message.includes('Invalid session')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'PROGRAMME_MANAGER', 'FIELD_OFFICER', 'FARMER'] }));
        }
      }

      // ==========================================
      // REST API: FIELD OPERATIONS & MONITORING (MODULE 16)
      // ==========================================

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/visits\/([^\/]+)\/start$/)) {
        const visitId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const visit = fieldOperationsService.startVisit(visitId, context);
          return sendJson(200, { success: true, visit, ...visit });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/visits\/([^\/]+)\/complete$/)) {
        const visitId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const visit = fieldOperationsService.completeVisit(visitId, context);
          return sendJson(200, { success: true, visit, ...visit });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/visits\/([^\/]+)\/observations$/)) {
        const visitId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const obsInput = data.observationData || {
            observationType: data.observationType,
            severity: data.severity,
            description: data.description
          };
          const obs = fieldOperationsService.recordObservation(visitId, obsInput, context);
          return sendJson(201, { success: true, observation: obs, ...obs });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/visits\/([^\/]+)\/measurements$/)) {
        const visitId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const measInput = data.measurementData || {
            metricType: data.metricType,
            value: Number(data.value),
            unit: data.unit
          };
          const meas = fieldOperationsService.recordMeasurement(visitId, measInput, context);
          return sendJson(201, { success: true, measurement: meas, ...meas });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/field-operations' || url.pathname.match(/^\/(field-operations|visits)\/([^\/]+)$/))) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.some(r => ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'COOPERATIVE', 'NGO_MANAGER', 'PROGRAMME_MANAGER', 'FIELD_OFFICER'].includes(r))) {
            throw new Error('Access Denied');
          }
          const explicitVisitId = (url.pathname.startsWith('/field-operations/') || url.pathname.startsWith('/visits/')) ? url.pathname.split('/')[2] : undefined;
          const fo = repo.getFieldOfficerByUser(context.user.userId);
          const officerId = fo ? (fo.officerId || (fo as any).fieldOfficerId) : undefined;
          const defaultVisit = (officerId ? repo.getVisitsForOfficer(officerId)[0] : undefined) || repo.getAllFieldVisits()[0];
          const visitId = explicitVisitId || defaultVisit?.visitId || 'vis_01';
          
          let visit = repo.getFieldVisit(visitId);
          if (!visit) {
            const firstFarm = repo.getAllFarms()[0];
            const firstField = firstFarm ? repo.getFieldsForFarm(firstFarm.farmId)[0] : undefined;
            visit = {
              visitId: visitId || 'vis_01',
              officerId: officerId || 'fo_field_officer',
              farmId: firstFarm?.farmId || 'frm_bello_soya_01',
              fieldId: firstField?.fieldId || 'fld_bello_north_01',
              scheduledDate: new Date().toISOString().split('T')[0],
              visitPurpose: 'ROUTINE_INSPECTION',
              status: 'SCHEDULED',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            } as any;
          }
          const task = visit.taskId ? repo.getFieldTask(visit.taskId) : null;
          const observations = repo.getObservationsForVisit(visit.visitId) || [];
          const measurements = repo.getMeasurementsForVisit(visit.visitId) || [];

          return sendHtml(200, renderFieldOperationsDashboard({ visit, task, observations, measurements }, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          console.error('[/field-operations ERROR]:', err);
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required') || err.message.includes('Invalid session')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'PROGRAMME_MANAGER', 'FIELD_OFFICER'] }));
        }
      }

      // ==========================================
      // REST API: HARVEST & COMMODITY LOTS (MODULE 17)
      // ==========================================

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/harvests\/([^\/]+)\/verify$/)) {
        const harvestEventId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const harvest = harvestCommodityService.verifyHarvest(harvestEventId, data.status, context);
          return sendJson(200, { success: true, harvest });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/harvests\/([^\/]+)\/lot$/)) {
        const harvestEventId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const lot = harvestCommodityService.createCommodityLotFromHarvest(harvestEventId, data.commodityCode, context);
          return sendJson(201, { success: true, lot });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/lots\/([^\/]+)\/inspections$/)) {
        const lotId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const record = harvestCommodityService.recordInspection(lotId, data.inspectionData, context);
          return sendJson(201, { success: true, inspection: record });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/commodity-lots' || url.pathname === '/commodities')) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          
          const dashboardData = harvestCommodityService.getHarvestCommodityDashboard(context);
          return sendHtml(200, renderCommodityLotDashboard(dashboardData, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['MADOX_ADMIN', 'ORGANIZATION_ADMIN', 'PROGRAMME_MANAGER', 'WAREHOUSEMAN', 'FARMER', 'AGGREGATOR'] }));
        }
      }

      // ==========================================
      // REST API: VENDOR / SUPPLIER PANEL (MODULE 18)
      // ==========================================

      if (method === 'POST' && (
        url.pathname === '/api/v1/vendor/listings' ||
        url.pathname === '/api/v1/organization/listings' ||
        url.pathname === '/api/v1/org/listings' ||
        url.pathname === '/api/v1/marketplace/listings'
      )) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const listing = vendorSupplierService.createListing(data, context);
          return sendJson(201, { success: true, listing, ...listing });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') || err.message.includes('verification required') ? 403 : 400, { error: err.message });
        }
      }

      // Restock / Add Inventory to existing listing
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/(vendor|organization|org)\/listings\/([^\/]+)\/stock$/)) {
        const listingId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const qty = Number(data.quantity || data.additionalQuantity || data.additionalQuantityMt);
          const unit = data.measurementUnit || data.unit || 'METRIC_TON';
          const notes = data.notes || data.reason;
          const listing = vendorSupplierService.restockListing(listingId, qty, unit, notes, context);
          return sendJson(200, { success: true, listing, ...listing });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // Adjust stock (damage, shrinkage, cycle count)
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/(vendor|organization|org)\/listings\/([^\/]+)\/adjust$/)) {
        const listingId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const delta = Number(data.deltaQuantityMt || data.deltaQuantity || data.quantityDelta);
          const reason = data.reason || 'Manual inventory adjustment';
          const listing = vendorSupplierService.adjustStock(listingId, delta, reason, context);
          return sendJson(200, { success: true, listing, ...listing });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // Toggle listing status (Active <-> Paused)
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/(vendor|organization|org)\/listings\/([^\/]+)\/toggle$/)) {
        const listingId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const listing = vendorSupplierService.toggleListingStatus(listingId, context);
          return sendJson(200, { success: true, listing, ...listing });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // Edit listing permitted details
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/(vendor|organization|org)\/listings\/([^\/]+)\/edit$/)) {
        const listingId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const listing = vendorSupplierService.updateListingDetails(listingId, data, context);
          return sendJson(200, { success: true, listing, ...listing });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // Order fulfillment & status updates (Vendor & Org)
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/(vendor|organization|org)\/orders\/([^\/]+)\/status$/)) {
        const orderId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const order = vendorSupplierService.updateOrderStatus(orderId, data.status, context);
          return sendJson(200, { success: true, order, ...order });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/vendor/farmers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const farmers = vendorSupplierService.getVendorFarmers(context);
          return sendJson(200, { success: true, farmers });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/vendor/farmers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const farmer = vendorSupplierService.enrollFarmer(data, context);
          return sendJson(201, { success: true, farmer });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/api/v1/vendor/subscription-policy' || url.pathname === '/api/v1/admin/vendor-subscription-policy')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (url.pathname === '/api/v1/admin/vendor-subscription-policy' && !context.roles.includes('MADOX_ADMIN')) {
            return sendJson(403, { error: 'Access Denied: Only Super Admin (MADOX_ADMIN) can manage vendor subscription and markup policy.' });
          }
          const policy = repo.getVendorSubscriptionPolicy();
          return sendJson(200, { success: true, policy, ...policy });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 401, { error: err.message });
        }
      }

      if ((method === 'PUT' || method === 'POST') && url.pathname === '/api/v1/admin/vendor-subscription-policy') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.includes('MADOX_ADMIN')) {
            repo.recordAudit('AUTH_DENIED', context.user.userId, {
              action: 'update_vendor_subscription_policy',
              resource: 'vendor_subscription_policy',
              reason: 'Only Super Admin (MADOX_ADMIN) can update system markup, free promotion package, and subscription fee'
            });
            return sendJson(403, { error: 'Access Denied: Only Super Admin (MADOX_ADMIN) has the right to reduce or increase the system markup, free promotion package, and subscription fee.' });
          }
          const body = await readBody();
          const updatedPolicy = repo.updateVendorSubscriptionPolicy(body, context.user.userId);
          return sendJson(200, { success: true, policy: updatedPolicy, ...updatedPolicy });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/api/v1/organization/subscription-policy' || url.pathname === '/api/v1/admin/organization-subscription-policy')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (url.pathname === '/api/v1/admin/organization-subscription-policy' && !context.roles.includes('MADOX_ADMIN')) {
            return sendJson(403, { error: 'Access Denied: Only Super Admin (MADOX_ADMIN) can manage organization subscription policy.' });
          }
          const policy = repo.getOrganizationSubscriptionPolicy();
          return sendJson(200, { success: true, policy, ...policy });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 401, { error: err.message });
        }
      }

      if ((method === 'PUT' || method === 'POST') && url.pathname === '/api/v1/admin/organization-subscription-policy') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles.includes('MADOX_ADMIN')) {
            repo.recordAudit('AUTH_DENIED', context.user.userId, {
              action: 'update_organization_subscription_policy',
              resource: 'organization_subscription_policy',
              reason: 'Only Super Admin (MADOX_ADMIN) can update organization subscription policy.'
            });
            return sendJson(403, { error: 'Access Denied: Only Super Admin (MADOX_ADMIN) has the right to manage organization subscription plans.' });
          }
          const body = await readBody();
          const updatedPolicy = repo.updateOrganizationSubscriptionPolicy(body, context.user.userId);
          return sendJson(200, { success: true, policy: updatedPolicy, ...updatedPolicy });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/vendor-workspace' || url.pathname === '/vendors' || url.pathname === '/vendor' || url.pathname === '/vendor-subscription')) {
        try {
          let token = getSessionToken();
          let context = token ? authService.getAuthContext(token) : null;
          if (!context) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          
          const dashboardData = vendorSupplierService.getVendorDashboard(context);
          let earningsSummary = null;
          let walletLedger: any[] = [];
          let vendorWallet: any = null;
          try {
            const vendorPartyId = context.organization?.organizationId || context.user.partyId;
            earningsSummary = settlementService.getPayeeEarningsSummary(vendorPartyId, context);
            vendorWallet = settlementService.getOrCreateAuthenticWallet(vendorPartyId, 'NGN');
            walletLedger = repo.getWalletLedger(vendorWallet.walletId);
          } catch {}
          const activeTab = url.pathname === '/vendor-subscription'
            ? 'subscription'
            : (url.searchParams.get('tab') || 'dashboard');
          return sendHtml(200, renderVendorDashboard({ ...dashboardData, earningsSummary, walletLedger, activeTab, wallet: vendorWallet }, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            activeRole: context.roles.includes('MADOX_ADMIN') && !context.roles.includes('SUPPLIER') ? 'MADOX_ADMIN' : 'SUPPLIER',
            partyId: context.user.partyId,
            userId: context.user.userId,
            accountType: context.user.accountType || 'VENDOR',
            identityVerification: context.user.identityVerification
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['SUPPLIER', 'AGGREGATOR', 'ORGANIZATION_ADMIN', 'MADOX_ADMIN'] }));
        }
      }

      // ==========================================
      // REST API: BUYER / CUSTOMER PANEL (MODULE 19)
      // ==========================================

      if (method === 'POST' && url.pathname === '/api/v1/buyer/checkout') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = buyerCustomerService.checkout(data.listingId, Number(data.quantityMt), context);
          return sendJson(201, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/webhooks/payment') {
        try {
          // SECURITY: Raw body + HMAC signature verification prevents forged payment confirmations.
          const rawBody = await readRawBody();
          const signature = (req.headers['x-madox-signature'] || req.headers['x-signature']) as string | undefined;
          if (!buyerCustomerService.verifyWebhookSignature(rawBody, signature)) {
            return sendJson(401, { error: 'Unauthorized webhook: invalid or missing signature.' });
          }
          const data = rawBody ? JSON.parse(rawBody) : {};
          const order = buyerCustomerService.processPaymentWebhook(data.intentId, data.status, rawBody, signature);
          return sendJson(200, { success: true, orderId: order.orderId, status: order.status });
        } catch (err: any) {
          return sendJson(String(err?.message || '').includes('Unauthorized webhook') ? 401 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/buyer-workspace' || url.pathname === '/buyers' || url.pathname === '/buyer')) {
        try {
          let token = getSessionToken();
          let context = token ? authService.getAuthContext(token) : null;
          if (!context) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          
          let dashboardData: any = {
            pendingOrdersCount: 0,
            completedOrdersCount: 0,
            totalSpent: 0,
            recentOrders: [],
            availableListings: []
          };
          try {
            dashboardData = buyerCustomerService.getBuyerDashboard(context);
          } catch (e) {
            // Staff members accessing personal account without buyer order permissions
          }
          let walletLedger: any[] = [];
          let buyerWallet: any = null;
          try {
            const buyerPartyId = context.organization?.organizationId || context.user.partyId;
            buyerWallet = settlementService.getOrCreateAuthenticWallet(buyerPartyId, 'NGN');
            walletLedger = repo.getWalletLedger(buyerWallet.walletId);
          } catch {}
          const activeTab = url.searchParams.get('tab') || 'dashboard';
          const freshStaffAssignment = repo.getStaffAssignment(context.user.userId);

          return sendHtml(200, renderBuyerDashboard({
            ...dashboardData,
            wallet: buyerWallet,
            walletLedger,
            activeTab
          }, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId,
            userId: context.user.userId,
            accountType: context.user.accountType || 'PERSONAL',
            identityVerification: context.user.identityVerification,
            staffAssignment: freshStaffAssignment || (context.user as any).staffAssignment
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['BUYER', 'PROCESSOR', 'MADOX_ADMIN'] }));
        }
      }

      // ==========================================
      // APPLY TO BECOME VENDOR & TR3 VERIFICATION
      // ==========================================

      if (method === 'GET' && (url.pathname === '/apply-vendor' || url.pathname === '/vendor-verification')) {
        try {
          let token = getSessionToken();
          let context = token ? authService.getAuthContext(token) : null;
          if (!context) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }

          return sendHtml(200, renderApplyVendorPage({
            ...context,
            staffAssignment: repo.getStaffAssignment(context.user.userId) || (context.user as any).staffAssignment,
            subscriptionPolicy: context.user.accountType === 'ORGANIZATION'
              ? repo.getOrganizationSubscriptionPolicy()
              : repo.getVendorSubscriptionPolicy()
          }));
        } catch (err: any) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
          return res.end();
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/farmer/apply-vendor') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();

          const idNumber = String(data.idNumber || data.ninOrBvn || '').trim();
          if (!/^\d{11}$/.test(idNumber)) {
            return sendJson(400, { error: 'Invalid identification number. NIN or BVN must be exactly 11 numeric digits.' });
          }

          const legalName = String(data.legalName || `${context.user.firstName} ${context.user.lastName}`).trim();
          const businessName = String(data.businessName || `${legalName} Agro Enterprises`).trim();
          const bankName = String(data.bankName || 'Zenith Bank').trim();
          const accountNumber = String(data.accountNumber || '').trim();
          const accountName = String(data.accountName || legalName).trim();
          const primaryCommodity = String(data.primaryCommodity || 'MAIZE').trim();
          const warehouseLocation = String(data.warehouseLocation || 'Kaduna Central Depot').trim();

          if (!accountNumber || !/^\d{10}$/.test(accountNumber)) {
            return sendJson(400, { error: 'Invalid bank account number. NUBAN must be exactly 10 digits.' });
          }

          // Update Party
          const party = repo.getParty(context.user.partyId);
          if (party) {
            party.legalName = businessName;
            party.kycTier = 'TIER_3_BIOMETRIC_LEGAL';
            party.kycStatus = 'VERIFIED';
            if (!party.roles) party.roles = [];
            if (!party.roles.includes('SUPPLIER')) {
              party.roles.push('SUPPLIER');
            }
            if (!party.settlementAccounts) party.settlementAccounts = [];
            const existingIdx = party.settlementAccounts.findIndex(a => a.accountNumber === accountNumber);
            const newAcc = {
              accountType: 'BANK' as const,
              bankOrNetworkCode: bankName,
              accountNumber,
              accountName,
              currency: 'NGN',
              isPrimary: true
            };
            if (existingIdx >= 0) {
              party.settlementAccounts[existingIdx] = newAcc;
            } else {
              party.settlementAccounts.push(newAcc);
            }
            repo.saveParty(party);
          }

          // Update User
          const user = repo.getUser(context.user.userId);
          if (user) {
            user.accountType = 'VENDOR';
            user.identityVerification = {
              verified: true,
              status: 'VERIFIED',
              method: (data.idType || 'NIN') as any,
              idNumber,
              verifiedAt: new Date().toISOString()
            };
            repo.saveUser(user);
          }

          // Create in-app notification
          try {
            repo.saveNotification({
              notificationId: `notif_${crypto.randomUUID().split('-')[0]}`,
              partyId: context.user.partyId,
              title: 'TR3 Vendor Verification Approved',
              message: `Congratulations! Your Tier 3 (TR3) Vendor upgrade is verified. You can now post commodities and manage inventory in your Vendor Workspace.`,
              type: 'COMPLIANCE_STATUS_UPDATE',
              isRead: false,
              createdAt: new Date().toISOString()
            });
          } catch {}

          repo.recordAudit('Farmer.UpgradedToVendor', context.user.userId, {
            partyId: context.user.partyId,
            idNumber: '••••' + idNumber.slice(-4),
            businessName,
            performedBy: context.user.userId
          });

          if (typeof (repo as any).flushRuntimePersistence === 'function') {
            (repo as any).flushRuntimePersistence();
          }

          return sendJson(200, {
            success: true,
            message: 'Tier 3 (TR3) Vendor verification successfully completed! You are now authorized to post stocks and manage commercial inventory.',
            redirectUrl: '/vendor-workspace?tab=inputs'
          });
        } catch (err: any) {
          return sendJson(400, { error: err.message || 'Vendor application submission failed' });
        }
      }

      // ==========================================
      // FARM VERIFICATION WORKFLOW & API
      // ==========================================

      if (method === 'GET' && url.pathname === '/farm-verification') {
        try {
          let token = getSessionToken();
          let context = token ? authService.getAuthContext(token) : null;
          if (!context) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }

          const userRoles = context.roles || [];
          const isFarmer = context.user.accountType === 'FARMER' || userRoles.includes('FARMER');
          const isAdmin = userRoles.includes('MADOX_ADMIN') || userRoles.includes('FIELD_OFFICER');

          if (!isFarmer && !isAdmin) {
            res.writeHead(302, { Location: '/buyer-workspace?notice=farmer_verification_restricted' });
            return res.end();
          }

          const targetUserId = isAdmin && url.searchParams.get('userId') ? url.searchParams.get('userId')! : context.user.userId;
          const record = repo.getFarmVerificationByUser(targetUserId);
          const allRecords = isAdmin ? repo.listFarmVerifications() : undefined;

          return sendHtml(200, renderFarmVerificationPage(record, {
            ...buildShellUser(context.user, context.roles, context.user.partyId, context.organization),
            accountType: context.user.accountType || (isFarmer ? 'FARMER' : 'PERSONAL'),
            state: context.user.state
          }, allRecords));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message?.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['FARMER', 'MADOX_ADMIN', 'FIELD_OFFICER'] }));
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/farmer/verification') {
        try {
          const token = getSessionToken();
          if (!token) return sendJson(401, { success: false, error: 'Authentication required' });
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { success: false, error: 'Invalid or expired session' });

          const isAdmin = context.roles?.includes('MADOX_ADMIN') || context.roles?.includes('FIELD_OFFICER');
          const targetUserId = isAdmin && url.searchParams.get('userId') ? url.searchParams.get('userId')! : context.user.userId;
          const record = repo.getFarmVerificationByUser(targetUserId);

          return sendJson(200, { success: true, record: record || null });
        } catch (err: any) {
          return sendJson(500, { success: false, error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/farmer/verification') {
        try {
          const token = getSessionToken();
          if (!token) return sendJson(401, { success: false, error: 'Authentication required' });
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { success: false, error: 'Invalid or expired session' });

          const body = await readBody();
          if (!body.farmName?.trim()) return sendJson(400, { success: false, error: 'Farm name is required.' });
          if (!body.farmAddress?.trim()) return sendJson(400, { success: false, error: 'Farm address is required.' });
          if (!body.state?.trim()) return sendJson(400, { success: false, error: 'State is required.' });
          if (!body.lga?.trim()) return sendJson(400, { success: false, error: 'LGA is required.' });
          if (!body.farmSize || isNaN(Number(body.farmSize)) || Number(body.farmSize) <= 0) {
            return sendJson(400, { success: false, error: 'A valid positive farm size is required.' });
          }
          if (!body.cropsOrLivestock?.trim()) {
            return sendJson(400, { success: false, error: 'Primary commodities produced are required.' });
          }

          let existing = repo.getFarmVerificationByUser(context.user.userId);
          if (existing && existing.status === 'VERIFIED') {
            return sendJson(400, { success: false, error: 'This farm is already verified. For updates or modifications, please contact Madox support.' });
          }

          const now = new Date().toISOString();
          const verificationId = existing ? existing.verificationId : `fvr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

          const record: FarmVerificationRecord = {
            verificationId,
            userId: context.user.userId,
            partyId: context.user.partyId,
            farmName: body.farmName.trim(),
            farmAddress: body.farmAddress.trim(),
            state: body.state.trim(),
            lga: body.lga.trim(),
            farmType: body.farmType?.trim() || 'Crop Farming',
            farmSize: Number(body.farmSize),
            sizeUnit: body.sizeUnit || 'HECTARES',
            cropsOrLivestock: body.cropsOrLivestock.trim(),
            farmerPhotoUrl: body.farmerPhotoUrl || existing?.farmerPhotoUrl,
            farmPhotoUrl: body.farmPhotoUrl || existing?.farmPhotoUrl,
            gpsLocation: body.gpsLocation || existing?.gpsLocation,
            status: 'SUBMITTED',
            submittedAt: now,
            createdAt: existing ? existing.createdAt : now,
            updatedAt: now
          };

          repo.saveFarmVerification(record);

          // Also register or update corresponding agricultural Farm entity in registry
          const farmId = existing?.farmId || `frm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
          record.farmId = farmId;
          const farmEntity: any = {
            farmId,
            partyId: context.user.partyId,
            name: record.farmName,
            location: {
              latitude: record.gpsLocation?.latitude || 0,
              longitude: record.gpsLocation?.longitude || 0,
              formattedAddress: `${record.farmAddress}, ${record.lga}, ${record.state}`
            },
            totalHectares: record.sizeUnit === 'HECTARES' ? record.farmSize : (record.farmSize * 0.404686),
            cropsGrown: record.cropsOrLivestock.split(',').map((c: string) => c.trim()),
            status: 'ACTIVE',
            createdAt: now,
            updatedAt: now
          };
          repo.saveFarm(farmEntity);

          return sendJson(200, { success: true, message: 'Farm verification application submitted successfully.', record });
        } catch (err: any) {
          return sendJson(500, { success: false, error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/farmer/verification/review') {
        try {
          const token = getSessionToken();
          if (!token) return sendJson(401, { success: false, error: 'Authentication required' });
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { success: false, error: 'Invalid or expired session' });

          const isAdmin = context.roles?.includes('MADOX_ADMIN') || context.roles?.includes('FIELD_OFFICER');
          if (!isAdmin) {
            return sendJson(403, { success: false, error: 'Only Madox Administrators and Field Inspection Officers can review farm verifications.' });
          }

          const body = await readBody();
          if (!body.verificationId) return sendJson(400, { success: false, error: 'verificationId is required' });
          const record = repo.getFarmVerification(body.verificationId);
          if (!record) return sendJson(404, { success: false, error: 'Farm verification record not found' });

          const allowedStatuses = ['VERIFIED', 'UNDER_REVIEW', 'REJECTED'];
          if (!allowedStatuses.includes(body.status)) {
            return sendJson(400, { success: false, error: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}` });
          }

          const now = new Date().toISOString();
          record.status = body.status;
          record.reviewerFeedback = body.reviewerFeedback || '';
          record.reviewedByUserId = context.user.userId;
          record.reviewedAt = now;
          record.updatedAt = now;

          repo.saveFarmVerification(record);

          // If verified, upgrade farmer's KYC Tier and participant status
          if (body.status === 'VERIFIED') {
            const party = repo.getParty(record.partyId);
            if (party) {
              party.kycTier = 'TIER_2_VERIFIED_ID';
              if (!party.roles.includes('FARMER')) party.roles.push('FARMER');
              party.updatedAt = now;
              repo.saveParty(party);
            }
          }

          return sendJson(200, { success: true, message: `Farm verification ${body.status.toLowerCase()} successfully.`, record });
        } catch (err: any) {
          return sendJson(500, { success: false, error: err.message });
        }
      }

      // ==========================================
      // REST API: COMMODITY MARKETPLACE (MODULE 20)
      // ==========================================

      if (method === 'GET' && url.pathname === '/marketplace') {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          
          const minPriceParam = url.searchParams.get('minPrice');
          const maxPriceParam = url.searchParams.get('maxPrice');
          const minStockParam = url.searchParams.get('minStock');
          const sortByParam = url.searchParams.get('sortBy') as any;
          const filters = {
            commodityCode: url.searchParams.get('commodityCode') || undefined,
            vendorPartyId: url.searchParams.get('vendorPartyId') || undefined,
            searchQuery: url.searchParams.get('searchQuery') || undefined,
            minPrice: minPriceParam && minPriceParam.trim() !== '' ? Number(minPriceParam) : undefined,
            maxPrice: maxPriceParam && maxPriceParam.trim() !== '' ? Number(maxPriceParam) : undefined,
            minStock: minStockParam && minStockParam.trim() !== '' ? Number(minStockParam) : undefined,
            sortBy: ['newest', 'oldest', 'price_asc', 'price_desc', 'qty_desc', 'name_asc'].includes(sortByParam) ? sortByParam : 'newest'
          };
          const listings = marketplaceService.searchListings(context, filters);
          const cart = marketplaceService.getCart(context);
          const commodities = repo.getAllCommodities ? repo.getAllCommodities() : [];
          return sendHtml(200, renderMarketplaceView({ listings, cart, filters, commodities }, buildShellUser(context.user, context.roles, context.user.partyId, context.organization)));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: '/login?returnUrl=/marketplace' });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['BUYER', 'PROCESSOR', 'SUPPLIER', 'FARMER', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/marketplace/listings') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const minPriceParam = url.searchParams.get('minPrice');
          const maxPriceParam = url.searchParams.get('maxPrice');
          const minStockParam = url.searchParams.get('minStock');
          const sortByParam = url.searchParams.get('sortBy') as any;
          const listings = marketplaceService.searchListings(context, {
            commodityCode: url.searchParams.get('commodityCode') || undefined,
            vendorPartyId: url.searchParams.get('vendorPartyId') || undefined,
            searchQuery: url.searchParams.get('searchQuery') || undefined,
            stateProvince: url.searchParams.get('stateProvince') || undefined,
            minPrice: minPriceParam && minPriceParam.trim() !== '' ? Number(minPriceParam) : undefined,
            maxPrice: maxPriceParam && maxPriceParam.trim() !== '' ? Number(maxPriceParam) : undefined,
            minStock: minStockParam && minStockParam.trim() !== '' ? Number(minStockParam) : undefined,
            sortBy: ['newest', 'oldest', 'price_asc', 'price_desc', 'qty_desc', 'name_asc'].includes(sortByParam) ? sortByParam : 'newest'
          });
          return sendJson(200, { success: true, listings });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'DELETE' && (url.pathname === '/api/v1/marketplace/cart' || url.pathname === '/api/v1/marketplace/cart/clear')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          marketplaceService.clearCart(context);
          return sendJson(200, { success: true, message: 'Cart cleared successfully' });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/marketplace/cart/items') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const cart = marketplaceService.addToCart(context, data.listingId, Number(data.quantityMt));
          return sendJson(200, { success: true, cart, ...cart });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'DELETE' && url.pathname.match(/^\/api\/v1\/marketplace\/cart\/items\/([^\/]+)$/)) {
        const itemId = decodeURIComponent(url.pathname.split('/')[6]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const cart = marketplaceService.removeFromCart(context, itemId);
          return sendJson(200, { success: true, cart, ...cart });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/marketplace/checkout') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const result = marketplaceService.checkoutCart(context);
          return sendJson(201, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ==========================================
      // REST API: PROCUREMENT (MODULE 21)
      // ==========================================

      if (method === 'GET' && url.pathname === '/procurement') {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          
          const dashboardData = orgProcurementService.getDashboardData(context);
          return sendHtml(200, renderProcurementDashboard(dashboardData, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: '/login?returnUrl=/procurement' });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['EXECUTIVE', 'MANAGER', 'PROCUREMENT_OFFICER', 'ORGANIZATION_ADMIN', 'PROGRAMME_MANAGER'] }));
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/procurement/requirements') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const req = orgProcurementService.createRequirement(context, data);
          return sendJson(201, { success: true, requirement: req, ...req });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'PUT' && url.pathname.match(/^\/api\/v1\/procurement\/requirements\/([^\/]+)\/status$/)) {
        const requirementId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const req = orgProcurementService.updateRequirementStatus(context, requirementId, data.status);
          return sendJson(200, { success: true, requirement: req, ...req });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/procurement/quotations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const quote = orgProcurementService.submitQuotation(context, data.requirementId, data);
          return sendJson(201, { success: true, quotation: quote, ...quote });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/procurement/awards') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = orgProcurementService.awardProcurement(
            context,
            data.requirementId,
            data.quotationId,
            data.quotationId ? undefined : {
              supplierPartyId: data.supplierPartyId,
              quantityMt: Number(data.quantityMt),
              unitPrice: Number(data.unitPrice),
              currency: data.currency || 'NGN',
              deliveryDate: data.deliveryDate
            }
          );
          return sendJson(201, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/procurement/receiving') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const receivedQty = Number(data.receivedQuantityMt);
          const acceptedQty = data.acceptedQuantityMt !== undefined ? Number(data.acceptedQuantityMt) : receivedQty;
          const rejectedQty = Number(data.rejectedQuantityMt || 0);
          const receiving = orgProcurementService.receiveProcurement(
            context,
            data.awardId,
            receivedQty,
            acceptedQty,
            rejectedQty,
            data.warehouseId || 'wh_001'
          );
          const award = (repo as any).procurementAwards?.get(data.awardId);
          const req = award ? (repo as any).procurementRequirements?.get(award.requirementId) : undefined;
          const lot = repo.getCommodityLot(receiving.lotId);
          return sendJson(200, {
            success: true,
            receiving,
            award: award ? { ...award, status: req?.status === 'COMPLETED' ? 'FULLY_RECEIVED' : 'PARTIALLY_RECEIVED' } : undefined,
            lot,
            ...receiving
          });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ==========================================
      // WAREHOUSE MANAGEMENT & INVENTORY (MODULE 22)
      // ==========================================

      if (method === 'GET' && (
        url.pathname === '/warehouses' ||
        url.pathname === '/warehouse' ||
        url.pathname === '/warehouses/receiving' ||
        url.pathname === '/warehouses/transfers' ||
        url.pathname === '/warehouses/adjustments'
      )) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');

          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const activeSection = url.pathname.endsWith('/receiving')
            ? 'receiving'
            : (url.pathname.endsWith('/transfers') ? 'transfers' : (url.pathname.endsWith('/adjustments') ? 'adjustments' : ''));
          const dashboardData = warehouseService.getWarehouseDashboardData(context, warehouseId);
          return sendHtml(200, renderWarehouseDashboard({ ...dashboardData, activeSection }, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/warehouses') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const warehouses = warehouseService.listWarehouses(context);
          return sendJson(200, { success: true, warehouses });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/warehouses') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const warehouse = warehouseService.createWarehouse(context, data);
          return sendJson(201, { success: true, warehouse });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/warehouses\/([^\/]+)$/)) {
        const id = url.pathname.split('/')[4];
        if (!['inventory', 'dashboard', 'intelligence'].includes(id)) {
          const token = getSessionToken();
          if (!token) return sendJson(401, { error: 'Authentication required' });
          try {
            const context = authService.getAuthContext(token);
            if (!context) throw new Error('Invalid session');
            const warehouse = warehouseService.getWarehouse(context, id);
            return sendJson(200, { success: true, warehouse });
          } catch (err: any) {
            return sendJson(err.message.includes('Access Denied') ? 403 : 404, { error: err.message });
          }
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/warehouses\/([^\/]+)\/bins$/)) {
        const warehouseId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const bin = warehouseService.createStorageBin(context, warehouseId, data);
          return sendJson(201, { success: true, bin });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/warehouses\/([^\/]+)\/bins$/)) {
        const warehouseId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const bins = warehouseService.listStorageBins(context, warehouseId);
          return sendJson(200, { success: true, bins });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && (url.pathname === '/api/v1/warehouses/receiving' || url.pathname === '/api/v1/warehouses/receive')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = warehouseService.receiveCommodity(context, data);
          return sendJson(201, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/warehouses/inventory') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const positions = warehouseService.listInventoryPositions(context, warehouseId);
          return sendJson(200, { success: true, positions });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/warehouses/reservations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = warehouseService.createReservation(context, data);
          return sendJson(201, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/warehouses\/reservations\/([^\/]+)\/release$/)) {
        const resId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const result = warehouseService.releaseReservation(context, resId);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/warehouses/transfers/internal') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = warehouseService.moveInternal(context, data);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/warehouses/transfers/inter-warehouse') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = warehouseService.initiateTransfer(context, data);
          return sendJson(201, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/warehouses\/transfers\/([^\/]+)\/receive$/)) {
        const transferId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = warehouseService.receiveTransfer(context, transferId, data.receivedQuantityKg, data.toBinId);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/warehouses/dispatches') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const dispatch = warehouseService.createDispatch(context, data.orderId, data.warehouseId, data.destinationPartyId, data.items);
          return sendJson(201, { success: true, dispatch });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/warehouses\/dispatches\/([^\/]+)\/confirm$/)) {
        const dispatchId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = warehouseService.confirmDispatch(context, dispatchId, data?.items, data?.waybillId);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/warehouses/adjustments') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const adjustment = warehouseService.requestStockAdjustment(context, data);
          return sendJson(201, { success: true, adjustment, ...adjustment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/warehouses\/adjustments\/([^\/]+)\/approve$/)) {
        const adjId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = warehouseService.approveStockAdjustment(context, adjId, data.decisionReason || 'Approved');
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/warehouses/cycle-counts') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const data = await readBody();
          const result = warehouseService.recordCycleCount(context, data);
          return sendJson(201, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/warehouses/dashboard') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const dashboard = warehouseService.getWarehouseDashboardData(context, warehouseId);
          return sendJson(200, { success: true, dashboard });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/warehouses/intelligence') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const insights = warehouseService.generateWarehouseIntelligence(context, warehouseId);
          return sendJson(200, { success: true, insights });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ==========================================
      // MODULE 23 — PHYSICAL INVENTORY HTML & REST
      // ==========================================

      if (method === 'GET' && url.pathname === '/inventory') {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');

          if (context.roles.includes('VENDOR') && !context.roles.some(r => ['MADOX_ADMIN', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'EXECUTIVE'].includes(r))) {
            res.writeHead(302, { Location: '/vendor-workspace?tab=inputs' });
            return res.end();
          }
          if (context.roles.includes('ORGANIZATION_ADMIN') && !context.roles.some(r => ['MADOX_ADMIN', 'WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'EXECUTIVE'].includes(r))) {
            res.writeHead(302, { Location: '/organization?tab=inputs' });
            return res.end();
          }

          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const commodityCode = url.searchParams.get('commodityCode') || undefined;
          const dashboardData = inventoryService.getInventoryDashboardData(context, { warehouseId, commodityCode });

          return sendHtml(200, renderInventoryDashboard(dashboardData, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: '/login?returnUrl=/inventory' });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'EXECUTIVE', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/inventory/traceability/')) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');

          const lotId = url.pathname.replace('/inventory/traceability/', '');
          const record = inventoryService.getLotTraceability(context, lotId);

          return sendHtml(200, renderLotTraceabilityView(record, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${url.pathname}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'EXECUTIVE', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/inventory/positions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filter = {
            warehouseId: url.searchParams.get('warehouseId') || undefined,
            commodityCode: url.searchParams.get('commodityCode') || undefined,
            lotId: url.searchParams.get('lotId') || undefined,
            ownerPartyId: url.searchParams.get('ownerPartyId') || undefined,
          };
          const positions = inventoryService.listInventoryPositions(context, filter);
          return sendJson(200, { success: true, count: positions.length, positions });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/inventory/positions/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const parts = url.pathname.replace('/api/v1/inventory/positions/', '').split('/');
          const [warehouseId, lotId] = parts;
          if (!warehouseId || !lotId) throw new Error('warehouseId and lotId required');
          const position = inventoryService.getInventoryPosition(context, warehouseId, lotId);
          return sendJson(200, { success: true, position });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/inventory/availability/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const commodityCode = decodeURIComponent(url.pathname.replace('/api/v1/inventory/availability/', ''));
          const availability = inventoryService.getGlobalCommodityAvailability(context, commodityCode);
          return sendJson(200, { success: true, availability });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/inventory/traceability/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const lotId = url.pathname.replace('/api/v1/inventory/traceability/', '');
          const traceability = inventoryService.getLotTraceability(context, lotId);
          return sendJson(200, { success: true, traceability });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/inventory/convert-unit') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const body = await readBody();
          const result = inventoryService.convertQuantity(body.quantity, body.fromUnit, body.toUnit);
          return sendJson(200, { success: true, conversion: result });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/inventory/valuation') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const report = inventoryService.getInventoryValuationReport(context);
          return sendJson(200, { success: true, report });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/inventory/aging') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const asOfDate = url.searchParams.get('asOfDate') || undefined;
          const aging = inventoryService.getInventoryAgingReport(context, warehouseId, asOfDate);
          return sendJson(200, { success: true, aging });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/inventory/reconcile') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = inventoryService.reconcilePhysicalStock(
            context,
            body.warehouseId,
            body.lotId,
            body.physicalCountKg,
            body.countedByPartyId || context.user.partyId,
            body.reason || 'Reconciliation cycle'
          );
          return sendJson(200, { success: true, reconciliation: result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/inventory/reservations/cleanup-expired') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const asOfDate = url.searchParams.get('asOfDate') || undefined;
          const result = inventoryService.cleanupExpiredReservations(context, asOfDate);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/inventory/dashboard') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const commodityCode = url.searchParams.get('commodityCode') || undefined;
          const dashboard = inventoryService.getInventoryDashboardData(context, { warehouseId, commodityCode });
          return sendJson(200, { success: true, dashboard });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/inventory/intelligence') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const insights = inventoryService.generateExplainableInventoryIntelligence(context, { warehouseId });
          return sendJson(200, { success: true, insights });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/inventory/ledger') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filter = {
            warehouseId: url.searchParams.get('warehouseId') || undefined,
            lotId: url.searchParams.get('lotId') || undefined
          };
          const entries = inventoryService.getLedgerAuditTrail(context, filter);
          return sendJson(200, { success: true, count: entries.length, entries });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ==========================================
      // MODULE 24 — QUALITY CONTROL HTML WEB PAGES
      // ==========================================

      if (method === 'GET' && url.pathname === '/quality') {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');

          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const commodityCode = url.searchParams.get('commodityCode') || undefined;
          const dashboardData = qualityService.getQualityDashboardData(context, { warehouseId, commodityCode });

          return sendHtml(200, renderQualityDashboard(dashboardData, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: '/login?returnUrl=/quality' });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'PROGRAMME_MANAGER', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/quality/inspections/')) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');

          const inspectionId = url.pathname.replace('/quality/inspections/', '');
          const inspection = repo.getQualityInspection(inspectionId);
          if (!inspection) return sendJson(404, { error: 'Inspection not found' });
          const standard = repo.getQualityStandard(inspection.standardId);

          return sendHtml(200, renderInspectionDetailView(inspection, standard, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${url.pathname}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'PROGRAMME_MANAGER', 'MADOX_ADMIN'] }));
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/quality/lots/')) {
        try {
          const token = getSessionToken();
          if (!token) throw new Error('Authentication required');
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');

          const lotId = url.pathname.replace('/quality/lots/', '');
          const history = qualityService.getLotQualityHistory(context, lotId);

          return sendHtml(200, renderLotQualityHistoryView(history, {
            fullName: `${context.user.firstName} ${context.user.lastName}`,
            roles: context.roles,
            partyId: context.user.partyId
          }));
        } catch (err: any) {
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          if (err.message.includes('Authentication required')) {
            res.writeHead(302, { Location: `/login?returnUrl=${url.pathname}` });
            return res.end();
          }
          return sendHtml(403, renderUnauthorizedPage({ userRole, requiredRoles: ['WAREHOUSEMAN', 'WAREHOUSE_OPERATOR', 'PROGRAMME_MANAGER', 'MADOX_ADMIN'] }));
        }
      }

      // ==========================================
      // MODULE 24 — QUALITY CONTROL REST API
      // ==========================================

      if (method === 'GET' && url.pathname === '/api/v1/quality/standards') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const standards = qualityService.listStandards(context);
          return sendJson(200, { success: true, count: standards.length, standards });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/quality/standards/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const standardId = url.pathname.replace('/api/v1/quality/standards/', '');
          const standard = qualityService.getStandard(context, standardId);
          return sendJson(200, { success: true, standard });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/quality/standards') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const standard = qualityService.createStandard(context, body);
          return sendJson(201, { success: true, standard });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/quality/inspections') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const inspection = qualityService.requestInspection(context, body);
          return sendJson(201, { success: true, inspection });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/quality/inspections') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          let list = repo.getAllQualityInspections();
          const commodityCode = url.searchParams.get('commodityCode');
          const lotId = url.searchParams.get('lotId');
          const warehouseId = url.searchParams.get('warehouseId');
          const status = url.searchParams.get('status');

          if (commodityCode) list = list.filter(i => i.commodityCode === commodityCode.toUpperCase());
          if (lotId) list = list.filter(i => i.lotId === lotId);
          if (warehouseId) list = list.filter(i => i.warehouseId === warehouseId);
          if (status) list = list.filter(i => i.status === status);

          return sendJson(200, { success: true, count: list.length, inspections: list });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/quality/inspections/') && !url.pathname.includes('/', 27)) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const inspectionId = url.pathname.replace('/api/v1/quality/inspections/', '');
          const inspection = repo.getQualityInspection(inspectionId);
          if (!inspection) return sendJson(404, { error: 'Inspection not found' });
          return sendJson(200, { success: true, inspection });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.includes('/samples') && url.pathname.startsWith('/api/v1/quality/inspections/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const parts = url.pathname.split('/');
          const inspectionId = parts[5];
          const body = await readBody();
          const sample = qualityService.recordSample(context, inspectionId, body);
          return sendJson(201, { success: true, sample });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.includes('/measurements') && url.pathname.startsWith('/api/v1/quality/inspections/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const parts = url.pathname.split('/');
          const inspectionId = parts[5];
          const body = await readBody();
          const measurement = qualityService.recordMeasurement(context, inspectionId, body);
          return sendJson(201, { success: true, measurement });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.includes('/complete') && url.pathname.startsWith('/api/v1/quality/inspections/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const parts = url.pathname.split('/');
          const inspectionId = parts[5];
          const inspection = qualityService.completeInspection(context, inspectionId);
          return sendJson(200, { success: true, inspection });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.includes('/review') && url.pathname.startsWith('/api/v1/quality/inspections/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const parts = url.pathname.split('/');
          const inspectionId = parts[5];
          const body = await readBody();
          const inspection = qualityService.reviewInspection(context, inspectionId, body.decision, body.notes);
          return sendJson(200, { success: true, inspection });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.includes('/override') && url.pathname.startsWith('/api/v1/quality/inspections/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const parts = url.pathname.split('/');
          const inspectionId = parts[5];
          const body = await readBody();
          const inspection = qualityService.overrideInspection(context, inspectionId, body);
          return sendJson(200, { success: true, inspection });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.includes('/release-quarantine') && url.pathname.startsWith('/api/v1/quality/inspections/')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const parts = url.pathname.split('/');
          const inspectionId = parts[5];
          const body = await readBody();
          const result = qualityService.releaseQuarantine(context, inspectionId, body.reason || 'QA release approved');
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/quality/lots/') && url.pathname.endsWith('/history')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const lotId = url.pathname.replace('/api/v1/quality/lots/', '').replace('/history', '');
          const history = qualityService.getLotQualityHistory(context, lotId);
          return sendJson(200, { success: true, history });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/quality/suppliers/') && url.pathname.endsWith('/performance')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const supplierPartyId = url.pathname.replace('/api/v1/quality/suppliers/', '').replace('/performance', '');
          const performance = qualityService.getSupplierQualityPerformance(context, supplierPartyId);
          return sendJson(200, { success: true, performance });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/quality/dashboard') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const commodityCode = url.searchParams.get('commodityCode') || undefined;
          const warehouseId = url.searchParams.get('warehouseId') || undefined;
          const dashboard = qualityService.getQualityDashboardData(context, { commodityCode, warehouseId });
          return sendJson(200, { success: true, dashboard });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/quality/intelligence') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const commodityCode = url.searchParams.get('commodityCode') || undefined;
          const insights = qualityService.generateExplainableQualityIntelligence(context, { commodityCode });
          return sendJson(200, { success: true, insights });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ============================================================
      // MODULE 25 - LOGISTICS HTML WEB PAGES
      // ============================================================

      if (method === 'GET' && url.pathname === '/logistics') {
        const token = getSessionToken();
        if (token) {
          try {
            const context = authService.getAuthContext(token);
            if (context) {
              const shellUser = { ...context.user, fullName: `${context.user.firstName} ${context.user.lastName}`, roles: context.roles, activeRole: context.roles[0], partyId: context.party.partyId };
              const dashboardData = logisticsService.getLogisticsDashboardData(context);
              return sendHtml(200, renderLogisticsDashboard(dashboardData, {
                user: shellUser
              }));
            }
          } catch (err: any) {
            if (err.message?.includes('Access Denied')) {
              return sendHtml(403, renderUnauthorizedView('You do not have permission to access Logistics Operations.'));
            }
          }
        }
        res.writeHead(302, { Location: '/login?returnUrl=/logistics' });
        return res.end();
      }

      if (method === 'GET' && url.pathname.startsWith('/logistics/shipments/') && !url.pathname.includes('/new')) {
        const token = getSessionToken();
        if (token) {
          try {
            const context = authService.getAuthContext(token);
            if (context) {
              const shellUser = { ...context.user, fullName: `${context.user.firstName} ${context.user.lastName}`, roles: context.roles, activeRole: context.roles[0], partyId: context.party.partyId };
              const shipmentId = url.pathname.replace('/logistics/shipments/', '');
              const shipment = logisticsService.getShipment(context, shipmentId);
              const events = logisticsService.getTrackingEvents(context, shipmentId);
              const exceptions = repo.getDeliveryExceptionsForShipment(shipmentId);
              return sendHtml(200, renderShipmentDetailView(shipment, events, exceptions, {
                user: shellUser
              }));
            }
          } catch (err: any) {
            if (err.message?.includes('Access Denied')) {
              return sendHtml(403, renderUnauthorizedView(err.message));
            }
          }
        }
        res.writeHead(302, { Location: '/login?returnUrl=' + encodeURIComponent(url.pathname) });
        return res.end();
      }

      if (method === 'GET' && url.pathname === '/logistics/carriers') {
        const token = getSessionToken();
        if (token) {
          try {
            const context = authService.getAuthContext(token);
            if (context) {
              const shellUser = { ...context.user, fullName: `${context.user.firstName} ${context.user.lastName}`, roles: context.roles, activeRole: context.roles[0], partyId: context.party.partyId };
              const carriers = logisticsService.listTransporters(context);
              const perfList = carriers.map(c => logisticsService.getCarrierPerformance(context, c.transporterId));
              return sendHtml(200, renderCarrierListView(carriers, perfList, {
                user: shellUser
              }));
            }
          } catch (err: any) {
            if (err.message?.includes('Access Denied')) {
              return sendHtml(403, renderUnauthorizedView('You do not have permission to view Carrier Directories.'));
            }
          }
        }
        res.writeHead(302, { Location: '/login?returnUrl=/logistics/carriers' });
        return res.end();
      }

      // ============================================================
      // MODULE 25 - LOGISTICS REST API
      // ============================================================

      if (method === 'GET' && url.pathname === '/api/v1/logistics/dashboard') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const dashboard = logisticsService.getLogisticsDashboardData(context);
          return sendJson(200, { success: true, dashboard });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/logistics/requests') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') as any || undefined;
          const requestType = url.searchParams.get('requestType') as any || undefined;
          const requests = logisticsService.listLogisticsRequests(context, { status, requestType });
          return sendJson(200, { success: true, count: requests.length, requests });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/logistics/requests') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const request = logisticsService.createLogisticsRequest(context, body);
          return sendJson(201, { success: true, request });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/logistics/requests/') && !url.pathname.includes('/cancel')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const requestId = url.pathname.replace('/api/v1/logistics/requests/', '');
          const request = logisticsService.getLogisticsRequest(context, requestId);
          return sendJson(200, { success: true, request });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/requests/') && url.pathname.endsWith('/cancel')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const requestId = url.pathname.replace('/api/v1/logistics/requests/', '').replace('/cancel', '');
          const body = await readBody();
          const request = logisticsService.cancelLogisticsRequest(context, requestId, body.reason);
          return sendJson(200, { success: true, request });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/logistics/shipments') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') as any || undefined;
          const transporterId = url.searchParams.get('transporterId') || undefined;
          const shipments = logisticsService.listShipments(context, { status, transporterId });
          return sendJson(200, { success: true, count: shipments.length, shipments });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/logistics/shipments') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const shipment = logisticsService.createShipment(context, body);
          return sendJson(201, { success: true, shipment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/logistics/shipments/') && !url.pathname.includes('/', 28)) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '');
          const shipment = logisticsService.getShipment(context, shipmentId);
          return sendJson(200, { success: true, shipment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/shipments/') && url.pathname.endsWith('/loading')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '').replace('/loading', '');
          const shipment = logisticsService.recordLoading(context, shipmentId);
          return sendJson(200, { success: true, shipment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/shipments/') && url.pathname.endsWith('/dispatch')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '').replace('/dispatch', '');
          const body = await readBody();
          const shipment = logisticsService.dispatchShipment(context, shipmentId, body);
          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/logistics/shipments/${shipmentId}` });
            return res.end();
          }
          return sendJson(200, { success: true, shipment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/logistics/shipments/') && url.pathname.endsWith('/tracking-events')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '').replace('/tracking-events', '');
          const events = logisticsService.getTrackingEvents(context, shipmentId);
          return sendJson(200, { success: true, count: events.length, events });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/shipments/') && url.pathname.endsWith('/tracking-events')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '').replace('/tracking-events', '');
          const body = await readBody();
          const event = logisticsService.recordTrackingEvent(context, shipmentId, body);
          return sendJson(201, { success: true, event });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/shipments/') && url.pathname.endsWith('/arrive')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '').replace('/arrive', '');
          const body = await readBody();
          const shipment = logisticsService.recordArrival(context, shipmentId, body.locationName);
          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/logistics/shipments/${shipmentId}` });
            return res.end();
          }
          return sendJson(200, { success: true, shipment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/shipments/') && url.pathname.endsWith('/pod')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '').replace('/pod', '');
          const body = await readBody();
          const result = logisticsService.recordProofOfDelivery(context, shipmentId, body);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/shipments/') && url.pathname.endsWith('/exceptions')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '').replace('/exceptions', '');
          const body = await readBody();
          const exception = logisticsService.reportDeliveryException(context, shipmentId, body);
          return sendJson(201, { success: true, exception });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/shipments/') && url.pathname.endsWith('/return')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const shipmentId = url.pathname.replace('/api/v1/logistics/shipments/', '').replace('/return', '');
          const body = await readBody();
          const result = logisticsService.initiateLogisticsReturn(context, shipmentId, body.reason || 'Cargo rejected at destination');
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname.startsWith('/api/v1/logistics/exceptions/') && url.pathname.endsWith('/resolve')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const exceptionId = url.pathname.replace('/api/v1/logistics/exceptions/', '').replace('/resolve', '');
          const body = await readBody();
          const exception = logisticsService.resolveDeliveryException(context, exceptionId, body.resolutionNotes || 'Resolved');
          return sendJson(200, { success: true, exception });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/logistics/carriers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const carriers = logisticsService.listTransporters(context);
          return sendJson(200, { success: true, count: carriers.length, carriers });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/logistics/carriers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const carrier = logisticsService.createTransporter(context, body);
          return sendJson(201, { success: true, carrier });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/logistics/carriers/') && url.pathname.endsWith('/performance')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const transporterId = url.pathname.replace('/api/v1/logistics/carriers/', '').replace('/performance', '');
          const performance = logisticsService.getCarrierPerformance(context, transporterId);
          return sendJson(200, { success: true, performance });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/logistics/vehicles') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const transporterId = url.searchParams.get('transporterId') || undefined;
          const vehicles = logisticsService.listVehicles(context, transporterId);
          return sendJson(200, { success: true, count: vehicles.length, vehicles });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/logistics/vehicles') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const vehicle = logisticsService.createVehicle(context, body);
          return sendJson(201, { success: true, vehicle });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/logistics/drivers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const transporterId = url.searchParams.get('transporterId') || undefined;
          const drivers = logisticsService.listDrivers(context, transporterId);
          return sendJson(200, { success: true, count: drivers.length, drivers });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/logistics/drivers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const driver = logisticsService.createDriver(context, body);
          return sendJson(201, { success: true, driver });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/logistics/routes') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const routes = logisticsService.listRoutes(context);
          return sendJson(200, { success: true, count: routes.length, routes });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'POST' && url.pathname === '/api/v1/logistics/routes') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const route = logisticsService.createRoute(context, body);
          return sendJson(201, { success: true, route });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname === '/api/v1/logistics/intelligence') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const insights = logisticsService.generateExplainableLogisticsIntelligence(context);
          return sendJson(200, { success: true, insights });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ============================================================
      // MODULE 26: ORDERS, DELIVERY & PROOF OF DELIVERY
      // ============================================================

      // HTML Pages
      if (method === 'GET' && url.pathname === '/orders') {
        try {
          const token = getSessionToken();
          if (!token) {
            res.writeHead(302, { Location: '/login?returnUrl=/orders' });
            return res.end();
          }
          const context = authService.getAuthContext(token);
          if (!context) {
            res.writeHead(302, { Location: '/login?returnUrl=/orders' });
            return res.end();
          }
          const shellUser = { ...context.user, ...buildShellUser(context.user, context.roles, context.party.partyId, context.organization) };
          const dashboardData = orderService.getOrderDashboard(context);
          return sendHtml(200, renderOrderDashboard(dashboardData, shellUser));
        } catch (err: any) {
          if (err.message?.includes('Access Denied')) {
            return sendHtml(403, renderUnauthorizedView(err.message));
          }
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/orders\/([^\/]+)$/) && url.pathname !== '/orders/vendor') {
        const orderId = url.pathname.split('/')[2];
        try {
          const token = getSessionToken();
          if (!token) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          const context = authService.getAuthContext(token);
          if (!context) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          const shellUser = { ...context.user, ...buildShellUser(context.user, context.roles, context.party.partyId, context.organization) };
          const details = orderService.getOrder(context, orderId);
          return sendHtml(200, renderOrderDetailView(details.order, details.items, details.fulfillments, details.timeline, shellUser));
        } catch (err: any) {
          if (err.message?.includes('Access Denied')) {
            return sendHtml(403, renderUnauthorizedView(err.message));
          }
          return sendJson(404, { error: err.message });
        }
      }

      if (method === 'GET' && (url.pathname === '/vendor/orders' || url.pathname === '/orders/vendor/workspace')) {
        try {
          const token = getSessionToken();
          if (!token) {
            res.writeHead(302, { Location: '/login?returnUrl=/vendor/orders' });
            return res.end();
          }
          const context = authService.getAuthContext(token);
          if (!context) {
            res.writeHead(302, { Location: '/login?returnUrl=/vendor/orders' });
            return res.end();
          }
          const shellUser = { ...context.user, fullName: `${context.user.firstName} ${context.user.lastName}`, roles: context.roles, activeRole: context.roles[0], partyId: context.party.partyId };
          const { orders } = orderService.listOrders(context);
          return sendHtml(200, renderVendorOrderWorkspace(orders, shellUser));
        } catch (err: any) {
          if (err.message?.includes('Access Denied')) {
            return sendHtml(403, renderUnauthorizedView(err.message));
          }
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/orders/dashboard
      if (method === 'GET' && url.pathname === '/api/v1/orders/dashboard') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const dashboard = orderService.getOrderDashboard(context);
          return sendJson(200, { success: true, dashboard });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/orders
      if (method === 'GET' && url.pathname === '/api/v1/orders') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') as any;
          const search = url.searchParams.get('search') || undefined;
          const limit = url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!) : undefined;
          const offset = url.searchParams.get('offset') ? parseInt(url.searchParams.get('offset')!) : undefined;
          const result = orderService.listOrders(context, { status, search, limit, offset });
          return sendJson(200, { success: true, totalCount: result.totalCount, orders: result.orders });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders
      if (method === 'POST' && url.pathname === '/api/v1/orders') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = orderService.createOrder(context, body);
          return sendJson(201, { success: true, order: result.order, items: result.items, timeline: result.timeline });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/multi-vendor
      if (method === 'POST' && url.pathname === '/api/v1/orders/multi-vendor') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = orderService.createMultiVendorOrder(context, body);
          return sendJson(201, { success: true, parentOrder: result.parentOrder, vendorOrders: result.vendorOrders });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/orders/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const details = orderService.getOrder(context, orderId);
          return sendJson(200, { success: true, ...details });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 404, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/status
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/status$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const order = orderService.transitionOrderStatus(context, orderId, body.status, body.reason);
          return sendJson(200, { success: true, order });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/pick
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/pick$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const result = orderService.startPicking(context, orderId);
          return sendJson(200, { success: true, order: result.order, items: result.items });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/pack
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/pack$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = orderService.packOrder(context, orderId, body);
          return sendJson(200, { success: true, order: result.order, items: result.items });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/shipments
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/shipments$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = orderService.createShipmentForOrder(context, orderId, body);
          return sendJson(201, { success: true, order: result.order, shipment: result.shipment, fulfillment: result.fulfillment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/dispatch
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/dispatch$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = orderService.dispatchOrderShipment(context, orderId, body.shipmentId, body);
          return sendJson(200, { success: true, order: result.order, shipment: result.shipment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/deliver
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/deliver$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = orderService.confirmOrderDelivery(context, orderId, body.shipmentId, body);
          return sendJson(200, { success: true, order: result.order, pod: result.pod, settlementEligible: result.settlementEligible });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/complete
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/complete$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const order = orderService.completeOrder(context, orderId);
          return sendJson(200, { success: true, order });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/cancel
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/cancel$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const order = orderService.cancelOrder(context, orderId, body.reason || 'Cancelled by user');
          return sendJson(200, { success: true, order });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/return
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/return$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = orderService.returnOrder(context, orderId, body);
          return sendJson(200, { success: true, order: result.order, returnShipment: result.returnShipment, quarantineHold: result.quarantineHold });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/dispute
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/dispute$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const order = orderService.disputeOrder(context, orderId, body.reason);
          return sendJson(200, { success: true, order });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/orders/:id/dispute/resolve
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/orders\/([^\/]+)\/dispute\/resolve$/)) {
        const orderId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const order = orderService.resolveDispute(context, orderId, body);
          return sendJson(200, { success: true, order });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ============================================================
      // MODULE 27: MADOX PAYMENT ARCHITECTURE
      // ============================================================

      // HTML Pages
      if (method === 'GET' && url.pathname === '/payments') {
        try {
          const token = getSessionToken();
          if (!token) {
            res.writeHead(302, { Location: '/login?returnUrl=/payments' });
            return res.end();
          }
          const context = authService.getAuthContext(token);
          if (!context) {
            res.writeHead(302, { Location: '/login?returnUrl=/payments' });
            return res.end();
          }
          const shellUser = { ...context.user, fullName: `${context.user.firstName} ${context.user.lastName}`, roles: context.roles, activeRole: context.roles[0], partyId: context.party.partyId };
          const dashboardData = await paymentService.getPaymentDashboardData(context);
          return sendHtml(200, renderAdminPaymentDashboard(dashboardData, shellUser));
        } catch (err: any) {
          if (err.message?.includes('Access Denied')) {
            return sendHtml(403, renderUnauthorizedView(err.message));
          }
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/payments\/([^\/]+)$/)) {
        const txId = url.pathname.split('/')[2];
        try {
          const token = getSessionToken();
          if (!token) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          const context = authService.getAuthContext(token);
          if (!context) {
            res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent(url.pathname)}` });
            return res.end();
          }
          const shellUser = { ...context.user, fullName: `${context.user.firstName} ${context.user.lastName}`, roles: context.roles, activeRole: context.roles[0], partyId: context.party.partyId };
          const tx = paymentService.getPaymentTransaction(txId, context);
          if (!tx) return sendJson(404, { error: `Transaction '${txId}' not found.` });
          const intent = tx.intentId ? paymentService.getPaymentIntent(tx.intentId) : undefined;
          const refunds = paymentService.listPaymentRefunds({ transactionId: txId }, context);
          return sendHtml(200, renderPaymentDetailView(tx, intent, refunds, shellUser));
        } catch (err: any) {
          if (err.message?.includes('Access Denied')) {
            return sendHtml(403, renderUnauthorizedView(err.message));
          }
          return sendJson(400, { error: err.message });
        }
      }

      if (method === 'GET' && url.pathname.match(/^\/checkout\/([^\/]+)$/)) {
        const orderId = url.pathname.split('/')[2];
        try {
          const order = repo.getOrder(orderId);
          if (!order) return sendJson(404, { error: `Order '${orderId}' not found.` });
          const token = getSessionToken();
          const context = token ? authService.getAuthContext(token) : undefined;
          const shellUser = context
            ? { ...context.user, fullName: `${context.user.firstName} ${context.user.lastName}`, roles: context.roles, activeRole: context.roles[0], partyId: context.party.partyId }
            : undefined;
          return sendHtml(200, renderCustomerCheckoutView(order, undefined, shellUser));
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/payments/dashboard
      if (method === 'GET' && url.pathname === '/api/v1/payments/dashboard') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const dashboardData = await paymentService.getPaymentDashboardData(context);
          return sendJson(200, { success: true, data: dashboardData });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/payments/health
      if (method === 'GET' && url.pathname === '/api/v1/payments/health') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const allowedRoles = ['MADOX_ADMIN', 'FINANCIER', 'COMPLIANCE_OFFICER'];
          if (!context.roles?.some(r => allowedRoles.includes(r))) {
            return sendJson(403, { error: 'Access Denied: Insufficient role to inspect payment provider health.' });
          }
          const provider = url.searchParams.get('provider') || undefined;
          const health = await paymentService.checkProviderHealth(provider);
          return sendJson(200, { success: true, health });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/payments/intents
      if (method === 'GET' && url.pathname === '/api/v1/payments/intents') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const orderId = url.searchParams.get('orderId') || undefined;
          const buyerPartyId = url.searchParams.get('buyerPartyId') || undefined;
          const status = url.searchParams.get('status') || undefined;
          const intents = paymentService.listPaymentIntents({ orderId, buyerPartyId, status }, context);
          return sendJson(200, { success: true, count: intents.length, intents });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/payments/intents
      if (method === 'POST' && url.pathname === '/api/v1/payments/intents') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const intent = await paymentService.createPaymentIntent(body, context);
          return sendJson(201, { success: true, intent });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/payments/initialize
      if (method === 'POST' && url.pathname === '/api/v1/payments/initialize') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = await paymentService.initializePayment(body, context);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/payments/verify/:reference
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/payments\/verify\/([^\/]+)$/)) {
        const reference = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const result = await paymentService.verifyPayment(reference, context);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/payments/wallet-pay (Module 7: Direct Wallet Checkout)
      if (method === 'POST' && url.pathname === '/api/v1/payments/wallet-pay') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const orderId = body.orderId;
          if (!orderId) return sendJson(400, { error: 'orderId is required.' });
          const order = repo.getOrder(orderId);
          if (!order) return sendJson(404, { error: `Order '${orderId}' not found.` });

          // SECURITY: Caller must own the order (buyer party or their active organization).
          const buyerPartyId = order.buyerPartyId;
          if (!buyerPartyId) {
            return sendJson(400, { error: 'Order has no buyer party and cannot be paid.' });
          }
          const callerPartyIds = new Set<string>([
            context.user.partyId,
            ...(context.party?.partyId ? [context.party.partyId] : []),
            ...(context.organization?.organizationId ? [context.organization.organizationId] : []),
            ...((context.organization as any)?.partyId ? [(context.organization as any).partyId] : []),
            ...((context.user as any)?.organizationId ? [(context.user as any).organizationId] : [])
          ].filter(Boolean));
          if (!callerPartyIds.has(buyerPartyId)) {
            return sendJson(403, { error: 'Access Denied: You can only pay for your own orders.' });
          }

          // SECURITY: Never trust a client-supplied amount. The order total is authoritative.
          const orderTotal = Number(order.totalOrderValue);
          if (!Number.isFinite(orderTotal) || orderTotal <= 0) {
            return sendJson(400, { error: 'Order total is invalid and cannot be paid.' });
          }
          if (body.amount !== undefined && Number(body.amount) !== orderTotal) {
            return sendJson(400, { error: 'Payment amount does not match the order total.' });
          }
          if (order.paymentStatus === 'PAID') {
            return sendJson(409, { error: 'Order has already been paid.' });
          }
          if (order.status === 'CANCELLED') {
            return sendJson(400, { error: 'Cancelled orders cannot be paid.' });
          }

          let buyerWallet = repo.getWalletByPartyId(buyerPartyId);
          if (!buyerWallet) {
            buyerWallet = settlementService.getOrCreateAuthenticWallet(buyerPartyId, order.currency || 'NGN');
          }
          const amountDue = orderTotal;
          if (buyerWallet.isFrozen) {
            return sendJson(400, { error: 'Wallet is frozen. Please contact support.' });
          }
          if (buyerWallet.availableBalance < amountDue) {
            return sendJson(400, {
              error: `Insufficient wallet balance. Available: ₦${buyerWallet.availableBalance.toLocaleString()}, Required: ₦${amountDue.toLocaleString()}. Please fund your wallet or select another payment method.`
            });
          }

          // Debit buyer wallet
          const balanceBefore = buyerWallet.availableBalance;
          buyerWallet.availableBalance = Math.round((buyerWallet.availableBalance - amountDue) * 100) / 100;
          buyerWallet.updatedAt = new Date().toISOString();
          repo.updateWallet(buyerWallet);

          const now = new Date().toISOString();
          const ref = `wal_pay_${crypto.randomUUID().split('-')[0]}`;
          repo.recordWalletLedgerEntry({
            entryId: `wle_${crypto.randomUUID().split('-')[0]}`,
            walletId: buyerWallet.walletId,
            entryType: 'DEBIT',
            amount: amountDue,
            balanceBefore,
            balanceAfter: buyerWallet.availableBalance,
            referenceTransactionId: ref,
            referenceType: 'ORDER_PAYMENT',
            referenceId: order.orderId,
            narration: `Order ${order.orderNumber} payment via Madox Digital Wallet`,
            description: `Order ${order.orderNumber} payment via Madox Digital Wallet`,
            createdAt: now,
            timestamp: now
          });

          // Credit vendor wallet
          const vendorPartyId = order.sellerPartyId;
          let vendorWallet = repo.getWalletByPartyId(vendorPartyId);
          if (!vendorWallet) {
            vendorWallet = settlementService.getOrCreateAuthenticWallet(vendorPartyId, order.currency || 'NGN');
          }
          const vBefore = vendorWallet.availableBalance;
          const vendorAmount = Number(order.subtotal || amountDue);
          vendorWallet.availableBalance = Math.round((vendorWallet.availableBalance + vendorAmount) * 100) / 100;
          vendorWallet.updatedAt = now;
          repo.updateWallet(vendorWallet);

          repo.recordWalletLedgerEntry({
            entryId: `wle_${crypto.randomUUID().split('-')[0]}`,
            walletId: vendorWallet.walletId,
            entryType: 'CREDIT',
            amount: vendorAmount,
            balanceBefore: vBefore,
            balanceAfter: vendorWallet.availableBalance,
            referenceTransactionId: ref,
            referenceType: 'ORDER_PAYMENT',
            referenceId: order.orderId,
            narration: `Payment received for order ${order.orderNumber} from buyer ${buyerPartyId}`,
            description: `Payment received for order ${order.orderNumber}`,
            createdAt: now,
            timestamp: now
          });

          // Mark order as PAID and CONFIRMED
          order.paymentStatus = 'PAID';
          order.status = 'CONFIRMED';
          order.updatedAt = now;
          repo.saveOrder(order);

          repo.saveOrderTimelineEvent({
            eventId: `evt_${crypto.randomUUID().split('-')[0]}`,
            orderId: order.orderId,
            eventType: 'PAYMENT_CONFIRMED',
            timestamp: now,
            title: 'Payment Confirmed (Digital Wallet)',
            description: `Payment of ₦${amountDue.toLocaleString()} successfully debited from Madox digital wallet. Ref: ${ref}`
          });

          // Save PaymentTransaction record
          const tx = {
            transactionId: `tx_${crypto.randomUUID().split('-')[0]}`,
            transactionReference: ref,
            orderId: order.orderId,
            payerPartyId: buyerPartyId,
            payeePartyId: vendorPartyId,
            amount: amountDue,
            currency: order.currency || 'NGN',
            paymentMethod: 'WALLET_BALANCE',
            status: 'SUCCESSFUL',
            paidAt: now,
            verifiedAt: now,
            createdAt: now,
            updatedAt: now
          };
          repo.savePaymentTransaction(tx as any);

          // Clear buyer's procurement cart
          try { marketplaceService.clearCart(context); } catch {}

          return sendJson(200, { success: true, order, transaction: tx });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/payments/webhook (supports ?provider= or /webhooks/sudo)
      if (
        method === 'POST' &&
        (url.pathname === '/api/v1/payments/webhook' ||
         url.pathname === '/api/v1/payments/webhooks/sudo' ||
         url.pathname === '/api/v1/payments/webhook/sudo_africa')
      ) {
        try {
          const rawBody = await readRawBody();
          let provider = url.searchParams.get('provider') || undefined;
          if (!provider && (url.pathname.includes('sudo'))) {
            provider = 'SUDO_AFRICA';
          }
          const result = await paymentService.handleInboundWebhook(rawBody, req.headers, provider);
          return sendJson(200, result);
        } catch (err: any) {
          const isAuthError = err.message.includes('signature') || err.message.includes('Invalid');
          return sendJson(isAuthError ? 401 : 400, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/payments/refund
      if (method === 'POST' && url.pathname === '/api/v1/payments/refund') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const refund = await paymentService.processRefund(body, context);
          return sendJson(200, { success: true, refund });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/payments/refunds
      if (method === 'GET' && url.pathname === '/api/v1/payments/refunds') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const transactionId = url.searchParams.get('transactionId') || undefined;
          const intentId = url.searchParams.get('intentId') || undefined;
          const status = url.searchParams.get('status') || undefined;
          const refunds = paymentService.listPaymentRefunds({ transactionId, intentId, status }, context);
          return sendJson(200, { success: true, count: refunds.length, refunds });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/payments/reconciliations
      if (method === 'GET' && url.pathname === '/api/v1/payments/reconciliations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') || undefined;
          const transactionId = url.searchParams.get('transactionId') || undefined;
          const reconciliations = paymentService.listReconciliations({ status, transactionId }, context);
          return sendJson(200, { success: true, count: reconciliations.length, reconciliations });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/payments/reconciliations/:id/resolve
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/payments\/reconciliations\/([^\/]+)\/resolve$/)) {
        const recId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const resolved = paymentService.resolveReconciliation(
            { reconciliationId: recId, status: body.status, resolutionNotes: body.resolutionNotes },
            context
          );
          return sendJson(200, { success: true, reconciliation: resolved });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/payments
      if (method === 'GET' && url.pathname === '/api/v1/payments') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const orderId = url.searchParams.get('orderId') || undefined;
          const intentId = url.searchParams.get('intentId') || undefined;
          const status = url.searchParams.get('status') || undefined;
          const provider = url.searchParams.get('provider') || undefined;
          const transactions = paymentService.listPaymentTransactions({ orderId, intentId, status, provider }, context);
          return sendJson(200, { success: true, count: transactions.length, transactions });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/payments/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/payments\/([^\/]+)$/)) {
        const txId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const tx = paymentService.getPaymentTransaction(txId, context);
          if (!tx) return sendJson(404, { error: `Payment transaction '${txId}' not found.` });
          return sendJson(200, { success: true, transaction: tx });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ============================================================
      // MODULE 29: CENTRAL FEES, COMMISSIONS, SETTLEMENT & RECONCILIATION
      // ============================================================

      // REST API: GET /api/v1/finance/summary
      if (method === 'GET' && url.pathname === '/api/v1/finance/summary') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const summary = settlementService.getFinancialSummary(context);
          return sendJson(200, { success: true, summary });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/fee-rules
      if (method === 'GET' && url.pathname === '/api/v1/finance/fee-rules') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const transactionType = url.searchParams.get('transactionType') || undefined;
          const scope = url.searchParams.get('scope') || undefined;
          const isActiveParam = url.searchParams.get('isActive');
          const isActive = isActiveParam !== null ? isActiveParam === 'true' : undefined;
          const rules = settlementService.listFeeRules({ transactionType, scope, isActive }, context);
          return sendJson(200, { success: true, count: rules.length, feeRules: rules });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/fee-rules
      if (method === 'POST' && url.pathname === '/api/v1/finance/fee-rules') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const rule = settlementService.createFeeRule(body, context);
          return sendJson(201, { success: true, feeRule: rule });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/calculate-fees
      if (method === 'POST' && url.pathname === '/api/v1/finance/calculate-fees') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = settlementService.calculateFee(body, context);
          return sendJson(200, { success: true, calculation: result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/commissions
      if (method === 'GET' && url.pathname === '/api/v1/finance/commissions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const vendorPartyId = url.searchParams.get('vendorPartyId') || undefined;
          const recipientRole = url.searchParams.get('recipientRole') || undefined;
          const isActiveParam = url.searchParams.get('isActive');
          const isActive = isActiveParam !== null ? isActiveParam === 'true' : undefined;
          const rules = settlementService.listCommissionRules({ vendorPartyId, recipientRole, isActive }, context);
          return sendJson(200, { success: true, count: rules.length, commissionRules: rules });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/commissions
      if (method === 'POST' && url.pathname === '/api/v1/finance/commissions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const rule = settlementService.createCommissionRule(body, context);
          return sendJson(201, { success: true, commissionRule: rule });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/calculate-commissions
      if (method === 'POST' && url.pathname === '/api/v1/finance/calculate-commissions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const results = settlementService.calculateCommissions(body, context);
          return sendJson(200, { success: true, count: results.length, calculations: results });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/settlements
      if (method === 'GET' && url.pathname === '/api/v1/finance/settlements') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const beneficiaryPartyId = url.searchParams.get('beneficiaryPartyId') || undefined;
          const status = url.searchParams.get('status') as any || undefined;
          const sourceId = url.searchParams.get('sourceId') || undefined;
          const orderNumber = url.searchParams.get('orderNumber') || undefined;
          const settlements = settlementService.listSettlements({ beneficiaryPartyId, status, sourceId, orderNumber }, context);
          return sendJson(200, { success: true, count: settlements.length, settlements });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/settlements/calculate
      if (method === 'POST' && url.pathname === '/api/v1/finance/settlements/calculate') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const settlement = settlementService.calculateSettlement(body, context);
          return sendJson(201, { success: true, settlement });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/settlements/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/finance\/settlements\/([^\/]+)$/)) {
        const settlementId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const settlement = settlementService.getSettlement(settlementId, context);
          return sendJson(200, { success: true, settlement });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 404, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/settlements/:id/approve
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/finance\/settlements\/([^\/]+)\/approve$/)) {
        const settlementId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const raw = await readRawBody();
          let notes: string | undefined;
          if (raw) {
            try {
              const body = JSON.parse(raw);
              notes = body.notes;
            } catch {
              // Not JSON (e.g. form post)
            }
          }
          const approved = settlementService.approveSettlement(settlementId, notes, context);
          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/settlements/${settlementId}` });
            return res.end();
          }
          return sendJson(200, { success: true, settlement: approved });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/settlements/:id/payout
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/finance\/settlements\/([^\/]+)\/payout$/)) {
        const settlementId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const settled = await settlementService.executePayout(settlementId, context);
          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/settlements/${settlementId}` });
            return res.end();
          }
          return sendJson(200, { success: true, settlement: settled });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/reconciliations/run
      if (method === 'POST' && url.pathname === '/api/v1/finance/reconciliations/run') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const report = settlementService.runReconciliationJob(context);
          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/finance` });
            return res.end();
          }
          return sendJson(200, { success: true, report });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/reconciliations
      if (method === 'GET' && url.pathname === '/api/v1/finance/reconciliations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') as any || undefined;
          const sourceCategory = url.searchParams.get('sourceCategory') as any || undefined;
          const severity = url.searchParams.get('severity') as any || undefined;
          const discrepancies = settlementService.listDiscrepancies({ status, sourceCategory, severity }, context);
          return sendJson(200, { success: true, count: discrepancies.length, discrepancies });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/reconciliations/:id/resolve
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/finance\/reconciliations\/([^\/]+)\/resolve$/)) {
        const discrepancyId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const resolved = settlementService.resolveDiscrepancy({
            discrepancyId,
            status: body.status || 'RESOLVED',
            resolutionNotes: body.resolutionNotes || 'Resolved by administrator'
          }, context);
          return sendJson(200, { success: true, discrepancy: resolved });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/ledger
      if (method === 'GET' && url.pathname === '/api/v1/finance/ledger') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const accountCode = url.searchParams.get('accountCode') as any || undefined;
          const partyId = url.searchParams.get('partyId') || undefined;
          const settlementId = url.searchParams.get('settlementId') || undefined;
          const orderId = url.searchParams.get('orderId') || undefined;
          const entries = settlementService.listLedgerEntries({ accountCode, partyId, settlementId, orderId }, context);
          return sendJson(200, { success: true, count: entries.length, ledgerEntries: entries });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ============================================================
      // PHASE 1: AUTHENTIC WALLET FUNDING & 12-STEP CONTROLLED WITHDRAWALS
      // ============================================================

      // REST API: GET /api/v1/wallet/earnings
      if (method === 'GET' && url.pathname === '/api/v1/wallet/earnings') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const partyId = url.searchParams.get('partyId') || context.user.partyId;
          const earnings = settlementService.getPayeeEarningsSummary(partyId, context);
          const wallet = settlementService.getOrCreateAuthenticWallet(partyId, earnings.currency);
          const ledgerEntries = repo.getWalletLedger(wallet.walletId);
          return sendJson(200, { success: true, wallet, earnings, ledgerEntries });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/fund (and alias /api/v1/settlements/wallet/fund)
      if (method === 'POST' && (url.pathname === '/api/v1/wallet/fund' || url.pathname === '/api/v1/settlements/wallet/fund')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const isFinanceOrAdmin = context.roles.includes('MADOX_ADMIN') || context.roles.includes('FINANCIER');

          const activeOrgId = context.organization?.organizationId || (context.user as any).organizationId;
          const activeOrgPartyId = context.organization?.partyId || activeOrgId;

          // Securely resolve destination partyId:
          // Admins can specify partyId; organizations use active organization id/party id; personal users use their personal partyId
          let partyId = context.user.partyId;
          if (isFinanceOrAdmin && body.partyId) {
            partyId = body.partyId;
          } else if (body.partyId && (
            body.partyId === context.user.partyId ||
            body.partyId === activeOrgId ||
            body.partyId === activeOrgPartyId ||
            body.partyId === context.organization?.organizationId ||
            body.partyId === context.organization?.partyId
          )) {
            partyId = body.partyId;
          } else if (context.user.accountType === 'ORGANIZATION' || context.roles.includes('ORGANIZATION_ADMIN')) {
            partyId = activeOrgPartyId || activeOrgId || context.user.partyId;
          } else {
            partyId = context.user.partyId;
          }

          const amount = Number(body.amount);
          if (!Number.isFinite(amount) || amount <= 0) {
            return sendJson(400, { error: 'Deposit amount must be a positive number.' });
          }
          if (amount < 500) {
            return sendJson(400, { error: 'Minimum deposit amount is ₦500. Please enter an amount of ₦500 or higher.' });
          }

          let requestedMethod = String(body.paymentMethod || body.paymentMethodType || 'BANK_TRANSFER').toUpperCase().trim();
          let resolvedMethod: any = 'BANK_TRANSFER';
          if (requestedMethod.includes('CARD')) resolvedMethod = 'CARD';
          else if (requestedMethod.includes('USSD')) resolvedMethod = 'USSD';
          else if (requestedMethod.includes('QR')) resolvedMethod = 'QR_CODE';
          else resolvedMethod = 'BANK_TRANSFER';

          const idempotencyKey = String(body.idempotencyKey || `wtop_${partyId}_${Date.now()}`);
          const intent = await paymentService.createPaymentIntent({
            purpose: 'WALLET_FUNDING',
            payerPartyId: partyId,
            amount,
            currency: body.currency || 'NGN',
            paymentMethodType: resolvedMethod,
            idempotencyKey
          }, context);

          if (intent.status === 'CREATED' || intent.status === 'REQUIRES_ACTION') {
            await paymentService.initializePayment({
              intentId: intent.intentId,
              paymentMethod: resolvedMethod
            }, context);
          }

          const verified = await paymentService.verifyPayment(intent.intentReference, context);
          const wallet = settlementService.getOrCreateAuthenticWallet(partyId, intent.currency);
          if (typeof (repo as any).flushRuntimePersistence === 'function') {
            (repo as any).flushRuntimePersistence();
          }
          let earnings: any = null;
          try {
            earnings = settlementService.getPayeeEarningsSummary(partyId, context);
          } catch {
            earnings = null;
          }
          return sendJson(201, {
            success: true,
            status: 'SUCCEEDED',
            message: `Wallet successfully funded with ₦${amount.toLocaleString()} via ${resolvedMethod}.`,
            intent: verified.intent,
            transaction: verified.transaction,
            wallet,
            earnings
          });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/settlements/:id/credit-wallet
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/settlements\/([^\/]+)\/credit-wallet$/)) {
        const settlementId = url.pathname.split('/')[4];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const result = settlementService.creditApprovedSettlementToWallet(settlementId, context);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/wallet/payout-destinations
      if (method === 'GET' && url.pathname === '/api/v1/wallet/payout-destinations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const partyId = url.searchParams.get('partyId') || context.user.partyId;
          const destinations = settlementService.listPayoutDestinations(partyId, context);
          return sendJson(200, { success: true, count: destinations.length, destinations });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/payout-destinations
      if (method === 'POST' && url.pathname === '/api/v1/wallet/payout-destinations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const partyId = body.partyId || context.user.partyId;
          const destination = settlementService.savePayoutDestination(partyId, {
            bankCode: body.bankCode,
            bankName: body.bankName,
            accountNumber: body.accountNumber,
            accountName: body.accountName,
            currency: body.currency || 'NGN',
            isDefault: Boolean(body.isDefault)
          }, context);
          return sendJson(201, { success: true, destination });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/withdrawals/preview
      if (method === 'POST' && url.pathname === '/api/v1/wallet/withdrawals/preview') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const preview = settlementService.previewWithdrawal({
            partyId: body.partyId || context.user.partyId,
            amount: Number(body.amount),
            currency: body.currency || 'NGN',
            destinationAccount: body.destinationAccount
          }, context);
          return sendJson(200, { success: true, ...preview, preview });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/wallet/withdrawals
      if (method === 'GET' && url.pathname === '/api/v1/wallet/withdrawals') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const partyId = url.searchParams.get('partyId') || undefined;
          const status = url.searchParams.get('status') || undefined;
          const withdrawals = settlementService.listWithdrawals({ partyId, status }, context);
          return sendJson(200, { success: true, count: withdrawals.length, withdrawals });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/withdrawals (and aliases /api/v1/settlements/wallet/withdraw, /api/v1/wallet/withdraw)
      if (method === 'POST' && (url.pathname === '/api/v1/wallet/withdrawals' || url.pathname === '/api/v1/settlements/wallet/withdraw' || url.pathname === '/api/v1/wallet/withdraw')) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const withdrawal = settlementService.requestWithdrawal({
            partyId: body.partyId || context.user.partyId,
            amount: Number(body.amount),
            currency: body.currency || 'NGN',
            destinationAccount: body.destinationAccount,
            idempotencyKey: body.idempotencyKey,
            narration: body.narration
          }, context);
          return sendJson(201, { success: true, ...withdrawal, withdrawal });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/withdrawals/:id/approve
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/wallet\/withdrawals\/([^\/]+)\/approve$/)) {
        const withdrawalId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const withdrawal = settlementService.approveWithdrawal(withdrawalId, body.notes, context);
          return sendJson(200, { success: true, ...withdrawal, withdrawal });
        } catch (err: any) {
          const isForbidden =
            err.message.includes('Access Denied') ||
            err.message.includes('Maker-Checker') ||
            err.message.includes('Approval Limit');
          return sendJson(isForbidden ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/withdrawals/:id/reject
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/wallet\/withdrawals\/([^\/]+)\/reject$/)) {
        const withdrawalId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const withdrawal = settlementService.rejectWithdrawal(withdrawalId, body.reason, context);
          return sendJson(200, { success: true, ...withdrawal, withdrawal });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/withdrawals/:id/execute
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/wallet\/withdrawals\/([^\/]+)\/execute$/)) {
        const withdrawalId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const withdrawal = await settlementService.executeWithdrawalPayout(withdrawalId, body.provider, context);
          return sendJson(200, { success: true, ...withdrawal, withdrawal });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/withdrawals/:id/reconcile
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/wallet\/withdrawals\/([^\/]+)\/reconcile$/)) {
        const withdrawalId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody().catch(() => ({}));
          const withdrawal = await settlementService.reconcilePendingWithdrawalPayout(
            withdrawalId,
            {
              outcome: body.outcome,
              providerReference: body.providerReference,
              notes: body.notes
            },
            context
          );
          return sendJson(200, { success: true, ...withdrawal, withdrawal });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/withdrawals/:id/reverse
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/wallet\/withdrawals\/([^\/]+)\/reverse$/)) {
        const withdrawalId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody().catch(() => ({}));
          const withdrawal = settlementService.reversePaidWithdrawal(
            withdrawalId,
            body.reason,
            context,
            { providerReference: body.providerReference }
          );
          return sendJson(200, { success: true, ...withdrawal, withdrawal });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/wallet/withdrawals/:id/audit
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/wallet\/withdrawals\/([^\/]+)\/audit$/)) {
        const withdrawalId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const audit = settlementService.getWithdrawalAuditHistory(withdrawalId, context);
          return sendJson(200, { success: true, ...audit });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 404, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/withdrawals/webhook
      if (method === 'POST' && url.pathname === '/api/v1/wallet/withdrawals/webhook') {
        try {
          const rawBody = await readRawBody();
          const provider = url.searchParams.get('provider') || 'SUDO_AFRICA';
          const result = await settlementService.handleWithdrawalWebhook(rawBody, req.headers, provider);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          const isAuthError = err.message.includes('signature') || err.message.includes('Unauthorized');
          return sendJson(isAuthError ? 401 : 400, { success: false, error: err.message });
        }
      }

      // REST API: GET /api/v1/wallet/withdrawals/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/wallet\/withdrawals\/([^\/]+)$/)) {
        const withdrawalId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const withdrawal = settlementService.getWithdrawal(withdrawalId, context);
          return sendJson(200, { success: true, withdrawal });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 404, { error: err.message });
        }
      }

      // ============================================================
      // WALLET-TO-WALLET TRANSFERS REST API ENDPOINTS
      // ============================================================

      // REST API: GET /api/v1/wallet/account
      if (method === 'GET' && url.pathname === '/api/v1/wallet/account') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const account = settlementService.getMyWalletAccount(context);
          return sendJson(200, { success: true, account });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/wallet/pin/status
      if (method === 'GET' && url.pathname === '/api/v1/wallet/pin/status') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const hasPin = settlementService.hasTransactionPin(context.user.userId);
          return sendJson(200, { success: true, hasPin });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/pin
      if (method === 'POST' && url.pathname === '/api/v1/wallet/pin') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = settlementService.setTransactionPin(body, context);
          if (typeof (repo as any).flushRuntimePersistence === 'function') {
            (repo as any).flushRuntimePersistence();
          }
          return sendJson(200, { success: true, ...result, message: '4-digit Transaction PIN saved successfully!' });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: GET & POST /api/v1/wallet/lookup
      if ((method === 'GET' || method === 'POST') && url.pathname === '/api/v1/wallet/lookup') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          let accountNumber = url.searchParams.get('accountNumber') || '';
          if (!accountNumber && method === 'POST') {
            const body = await readBody();
            accountNumber = body.accountNumber || '';
          }
          const recipient = settlementService.lookupWalletRecipient(accountNumber, context);
          return sendJson(200, { success: true, recipient });
        } catch (err: any) {
          const isRate = err.message.includes('Rate limit');
          const isNotFound = err.message.includes('No Madox wallet');
          return sendJson(isRate ? 429 : isNotFound ? 404 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/transfers/preview
      if (method === 'POST' && url.pathname === '/api/v1/wallet/transfers/preview') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const preview = settlementService.previewWalletTransfer(body, context);
          return sendJson(200, { success: true, preview });
        } catch (err: any) {
          const isNotFound = err.message.includes('No Madox wallet');
          return sendJson(isNotFound ? 404 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/transfers
      if (method === 'POST' && url.pathname === '/api/v1/wallet/transfers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const transfer = settlementService.executeWalletTransfer(body, context);
          return sendJson(transfer.duplicate ? 200 : 201, { success: true, transfer });
        } catch (err: any) {
          const isRate = err.message.includes('Rate limit');
          const isConflict = err.message.includes('already being processed') || err.message.includes('another transaction');
          const isAuth = err.message.includes('PIN') || err.message.includes('Access Denied');
          return sendJson(isRate ? 429 : isConflict ? 409 : isAuth ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/wallet/transfers
      if (method === 'GET' && url.pathname === '/api/v1/wallet/transfers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') || undefined;
          const partyId = url.searchParams.get('partyId') || undefined;
          const transfers = settlementService.listWalletTransfers({ status, partyId }, context);
          return sendJson(200, { success: true, count: transfers.length, transfers });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/wallet/transfers/:id/reverse
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/wallet\/transfers\/([^\/]+)\/reverse$/)) {
        const transferId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const transfer = settlementService.reverseWalletTransfer(transferId, body.reason, context);
          return sendJson(200, { success: true, transfer });
        } catch (err: any) {
          const isDenied = err.message.includes('Access Denied');
          return sendJson(isDenied ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/wallet/transfers/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/wallet\/transfers\/([^\/]+)$/)) {
        const transferId = decodeURIComponent(url.pathname.split('/')[5]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const transfer = settlementService.getWalletTransferDetails(transferId, context);
          return sendJson(200, { success: true, transfer });
        } catch (err: any) {
          return sendJson(404, { error: err.message });
        }
      }

      // ============================================================
      // MODULE 30: FINANCE PANEL REST API ENDPOINTS
      // ============================================================

      // REST API: GET /api/v1/finance/dashboard
      if (method === 'GET' && url.pathname === '/api/v1/finance/dashboard') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const currency = url.searchParams.get('currency') || undefined;
          const startDate = url.searchParams.get('startDate') || undefined;
          const endDate = url.searchParams.get('endDate') || undefined;
          const organizationId = url.searchParams.get('organizationId') || undefined;
          const projectId = url.searchParams.get('projectId') || undefined;
          const metrics = financeService.getFinanceDashboardMetrics({
            currency, startDate, endDate, organizationId, projectId
          }, context);
          return sendJson(200, { success: true, metrics });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/transactions
      if (method === 'GET' && url.pathname === '/api/v1/finance/transactions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const page = parseInt(url.searchParams.get('page') || '1', 10);
          const pageSize = parseInt(url.searchParams.get('pageSize') || '20', 10);
          const searchQuery = url.searchParams.get('searchQuery') || undefined;
          const paymentStatus = url.searchParams.get('paymentStatus') as any || undefined;
          const currency = url.searchParams.get('currency') || undefined;
          const result = financeService.getTransactionRegister({
            page, pageSize, searchQuery, paymentStatus, currency
          }, context);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/transactions/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/finance\/transactions\/([^\/]+)$/)) {
        const txId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const tx = financeService.getTransactionDetail(txId, context);
          if (!tx) return sendJson(404, { error: `Transaction '${txId}' not found.` });
          return sendJson(200, { success: true, transaction: tx });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/revenue-expense
      if (method === 'GET' && url.pathname === '/api/v1/finance/revenue-expense') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const currency = url.searchParams.get('currency') || undefined;
          const startDate = url.searchParams.get('startDate') || undefined;
          const endDate = url.searchParams.get('endDate') || undefined;
          const report = financeService.getRevenueExpenseReport({
            currency, startDate, endDate
          }, context);
          return sendJson(200, { success: true, report });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/trial-balance
      if (method === 'GET' && url.pathname === '/api/v1/finance/trial-balance') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const currency = url.searchParams.get('currency') || undefined;
          const report = financeService.getTrialBalanceReport({ currency }, context);
          return sendJson(200, { success: true, report });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/adjustments
      if (method === 'GET' && url.pathname === '/api/v1/finance/adjustments') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') || undefined;
          const relatedEntityType = url.searchParams.get('relatedEntityType') || undefined;
          const adjustments = financeService.listFinancialAdjustments({ status, relatedEntityType }, context);
          return sendJson(200, { success: true, count: adjustments.length, adjustments });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/adjustments
      if (method === 'POST' && url.pathname === '/api/v1/finance/adjustments') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const adjustment = financeService.requestFinancialAdjustment({
            relatedEntityType: body.relatedEntityType || 'ORDER',
            relatedEntityId: body.relatedEntityId,
            adjustmentType: body.adjustmentType || 'FEE_REBATE',
            direction: body.direction || 'DEBIT',
            targetAccount: body.targetAccount || 'PLATFORM_FEE_REVENUE',
            amount: parseFloat(body.amount),
            currency: body.currency || 'NGN',
            reason: body.reason,
            supportingDocUrl: body.supportingDocUrl
          }, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/finance/adjustments` });
            return res.end();
          }
          return sendJson(201, { success: true, adjustment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/adjustments/:id/approve
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/finance\/adjustments\/([^\/]+)\/approve$/)) {
        const adjustmentId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          let notes: string | undefined;
          try {
            const body = await readBody();
            notes = body.notes;
          } catch {
            // empty body is fine
          }
          const approved = financeService.approveFinancialAdjustment(adjustmentId, notes, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/finance/adjustments` });
            return res.end();
          }
          return sendJson(200, { success: true, adjustment: approved });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/finance/adjustments/:id/reject
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/finance\/adjustments\/([^\/]+)\/reject$/)) {
        const adjustmentId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          let reason = 'Rejected by finance officer';
          try {
            const body = await readBody();
            if (body.reason) reason = body.reason;
          } catch {
            // default reason
          }
          const rejected = financeService.rejectFinancialAdjustment(adjustmentId, reason, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/finance/adjustments` });
            return res.end();
          }
          return sendJson(200, { success: true, adjustment: rejected });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/finance/export
      if (method === 'GET' && url.pathname === '/api/v1/finance/export') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const reportType = (url.searchParams.get('reportType') || 'TRANSACTIONS') as any;
          const format = (url.searchParams.get('format') || 'JSON') as any;
          const currency = url.searchParams.get('currency') || undefined;
          const startDate = url.searchParams.get('startDate') || undefined;
          const endDate = url.searchParams.get('endDate') || undefined;

          const exportResult = financeService.exportFinancialReport(reportType, format, {
            currency, startDate, endDate
          }, context);

          res.writeHead(200, {
            'Content-Type': exportResult.contentType,
            'Content-Disposition': `attachment; filename="${exportResult.filename}"`
          });
          return res.end(exportResult.data);
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ==========================================
      // MODULE 31: FINANCING, GRANTS & CAPITAL ACCESS REST APIs
      // ==========================================

      // REST API: GET /api/v1/financing/opportunities
      if (method === 'GET' && url.pathname === '/api/v1/financing/opportunities') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const type = url.searchParams.get('type') || undefined;
          const location = url.searchParams.get('location') || undefined;
          const commodity = url.searchParams.get('commodity') || undefined;
          const status = url.searchParams.get('status') || undefined;
          const opps = financingService.listFinancingOpportunities({
            opportunityType: type, location, commodity, status
          }, context);
          return sendJson(200, { success: true, count: opps.length, opportunities: opps });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/financing/opportunities/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/financing\/opportunities\/([^\/]+)$/)) {
        const oppId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const opp = financingService.getFinancingOpportunity(oppId);
          if (!opp) return sendJson(404, { error: `Opportunity '${oppId}' not found.` });
          return sendJson(200, { success: true, opportunity: opp });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/opportunities
      if (method === 'POST' && url.pathname === '/api/v1/financing/opportunities') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const opp = financingService.createFinancingOpportunity(body, context);
          return sendJson(201, { success: true, opportunity: opp });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/opportunities/:id/publish
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/financing\/opportunities\/([^\/]+)\/publish$/)) {
        const oppId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const opp = financingService.publishFinancingOpportunity(oppId, context);
          return sendJson(200, { success: true, opportunity: opp });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/financing/providers
      if (method === 'GET' && url.pathname === '/api/v1/financing/providers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') || undefined;
          const providerType = url.searchParams.get('providerType') || undefined;
          const region = url.searchParams.get('region') || undefined;
          const providers = financingService.listFundingProviders({ status, providerType, region });
          return sendJson(200, { success: true, count: providers.length, providers });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/providers
      if (method === 'POST' && url.pathname === '/api/v1/financing/providers') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const provider = financingService.registerFundingProvider(body, context);
          return sendJson(201, { success: true, provider });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/providers/:id/verify
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/financing\/providers\/([^\/]+)\/verify$/)) {
        const providerId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const status = body.status || 'VERIFIED';
          const notes = body.notes;
          const provider = financingService.verifyFundingProvider(providerId, status, context, notes);
          return sendJson(200, { success: true, provider });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/financing/readiness/:participantId
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/financing\/readiness\/([^\/]+)$/)) {
        const participantId = url.pathname.split('/')[5];
        const token = getSessionToken();
        try {
          if (token) {
            const context = authService.getAuthContext(token);
            if (!context) throw new Error('Invalid session');
            const profile = financingService.getFinancingReadinessProfile(participantId, context);
            return sendJson(200, { success: true, profile });
          } else {
            // Backward-compatible unauthenticated access for legacy API test
            const profile = financingService.generatePartyCreditProfile(participantId);
            return sendJson(200, { success: true, profile });
          }
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/assess-eligibility
      if (method === 'POST' && url.pathname === '/api/v1/financing/assess-eligibility') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const assessment = financingService.assessOpportunityEligibility(body.opportunityId, body.participantId, context);
          return sendJson(200, { success: true, assessment });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/financing/applications
      if (method === 'GET' && url.pathname === '/api/v1/financing/applications') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const status = url.searchParams.get('status') || undefined;
          const opportunityId = url.searchParams.get('opportunityId') || undefined;
          const providerId = url.searchParams.get('providerId') || undefined;
          const search = url.searchParams.get('search') || undefined;
          const applications = financingService.listApplications({
            status, opportunityId, providerId, search
          }, context);
          return sendJson(200, { success: true, count: applications.length, applications });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/financing/applications/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/financing\/applications\/([^\/]+)$/)) {
        const appId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const app = financingService.getApplicationById(appId, context);
          return sendJson(200, { success: true, application: app });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/applications
      if (method === 'POST' && url.pathname === '/api/v1/financing/applications') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const application = financingService.createApplicationDraft({
            opportunityId: body.opportunityId,
            participantId: body.participantId || 'part_001',
            requestedAmount: parseFloat(body.requestedAmount || '0'),
            currency: body.currency,
            purpose: body.purpose || 'Agricultural facility funding',
            tenorMonths: body.tenorMonths ? parseInt(body.tenorMonths, 10) : undefined,
            submitDirectly: body.submitDirectly === true || body.submitDirectly === 'true'
          }, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/financing/applications/${application.applicationId}` });
            return res.end();
          }

          return sendJson(201, { success: true, application });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/applications/:id/submit
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/financing\/applications\/([^\/]+)\/submit$/)) {
        const appId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const app = financingService.submitApplication(appId, context);
          return sendJson(200, { success: true, application: app });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/applications/:id/request-info
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/financing\/applications\/([^\/]+)\/request-info$/)) {
        const appId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const app = financingService.requestAdditionalInformation(appId, body.message, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/financing/applications/${appId}` });
            return res.end();
          }

          return sendJson(200, { success: true, application: app });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/applications/:id/respond-info
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/financing\/applications\/([^\/]+)\/respond-info$/)) {
        const appId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const app = financingService.respondToAdditionalInformation(appId, body.requestId, body.response, context);
          return sendJson(200, { success: true, application: app });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/applications/:id/decision
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/financing\/applications\/([^\/]+)\/decision$/)) {
        const appId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const app = financingService.recordFundingDecision(appId, {
            decision: body.decision,
            approvedAmount: body.approvedAmount ? parseFloat(body.approvedAmount) : undefined,
            currency: body.currency,
            interestRatePct: body.interestRatePct ? parseFloat(body.interestRatePct) : undefined,
            tenorMonths: body.tenorMonths ? parseInt(body.tenorMonths, 10) : undefined,
            termsAndConditions: body.termsAndConditions,
            rejectionReason: body.rejectionReason,
            providerReference: body.providerReference,
            notes: body.notes
          }, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/financing/applications/${appId}` });
            return res.end();
          }

          return sendJson(200, { success: true, application: app });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/financing/applications/:id/disbursements
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/financing\/applications\/([^\/]+)\/disbursements$/)) {
        const appId = url.pathname.split('/')[5];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const app = financingService.recordDisbursement(appId, {
            amount: parseFloat(body.amount),
            currency: body.currency,
            disbursementMethod: body.disbursementMethod || 'BANK_TRANSFER',
            scheduledDate: body.scheduledDate,
            externalTransactionRef: body.externalTransactionRef,
            confirmDirectly: body.confirmDirectly === true || body.confirmDirectly === 'true',
            notes: body.notes
          }, context);
          return sendJson(201, { success: true, application: app });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/financing/analytics
      if (method === 'GET' && url.pathname === '/api/v1/financing/analytics') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const analytics = financingService.getFinancingAnalytics(context);
          return sendJson(200, { success: true, analytics });
        } catch (err: any) {
          return sendJson(err.message.includes('Access Denied') ? 403 : 400, { error: err.message });
        }
      }

      // ==========================================
      // MODULE 32: CUSTOMER CARE & TICKETING REST API
      // ==========================================

      // REST API: GET /api/v1/support/tickets
      if (method === 'GET' && url.pathname === '/api/v1/support/tickets') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filters = {
            status: url.searchParams.get('status') as any || undefined,
            category: url.searchParams.get('category') as any || undefined,
            priority: url.searchParams.get('priority') as any || undefined,
            team: url.searchParams.get('team') as any || undefined,
            search: url.searchParams.get('search') || undefined
          };
          const tickets = customerCareService.listTickets(filters, context);
          return sendJson(200, { success: true, tickets });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/support/tickets/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)$/)) {
        const ticketId = url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const detail = customerCareService.getTicketById(ticketId, context);
          return sendJson(200, { success: true, ticket: detail.ticket, messages: detail.messages });
        } catch (err: any) {
          const status = err.message.includes('not found') ? 404 : (err.message.includes('Unauthorized') ? 403 : 400);
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/support/tickets
      if (method === 'POST' && url.pathname === '/api/v1/support/tickets') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const ticketPayload = {
            ...body,
            category: body.category || 'GENERAL',
            subject: body.subject || 'Support Inquiry',
            description: body.description || body.message || body.details || '',
            priority: body.priority || 'MEDIUM'
          };
          const ticket = customerCareService.createTicket(ticketPayload, context);
          return sendJson(201, { success: true, ticket, ticketId: ticket.ticketId });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: OPTIONS /api/v1/ai/ask - CORS Preflight
      if (method === 'OPTIONS' && url.pathname === '/api/v1/ai/ask') {
        res.writeHead(204, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400'
        });
        return res.end();
      }

      // REST API: POST /api/v1/ai/ask - Customer Support Knowledge Base Assistant
      if (method === 'POST' && url.pathname === '/api/v1/ai/ask') {
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

        try {
          const session = getAuthSession();
          let context = session ? authService.getAuthContext(session.token) : null;
          if (!context) {
            const token = getSessionToken();
            if (token) context = authService.getAuthContext(token);
          }
          if (!context) {
            context = {
              user: {
                userId: 'guest',
                partyId: 'guest',
                email: 'visitor@madoxagro.com',
                firstName: 'Guest',
                lastName: 'Visitor',
                accountType: 'BUYER',
                roles: ['BUYER'],
                identityVerification: null,
                organizationId: null,
                createdAt: new Date().toISOString()
              } as any,
              roles: ['BUYER'],
              permissions: []
            };
          }
          const body = await readBody();
          const question = (body.question || body.query || body.prompt || '').toString();
          const currentPath = (body.currentPath || body.pathname || '').toString();
          console.log(`[Customer Support] Received query: "${question}" (User: ${context.user?.email || 'guest'})`);
          const result = await askAiService.answerQuestion(context, question, currentPath);
          console.log(`[Customer Support] Responded with ${result.answer.length} characters`);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          console.error('[Customer Support] Error processing request:', err);
          return sendJson(400, { error: err.message || 'Failed to process AI query' });
        }
      }

      // REST API: POST /api/v1/support/tickets/:id/messages
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/messages$/)) {
        const ticketId = url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/messages$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const message = customerCareService.addTicketMessage({ ...body, ticketId }, context);
          return sendJson(201, { success: true, message });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/support/tickets/:id/assign
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/assign$/)) {
        const ticketId = url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/assign$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const ticket = customerCareService.assignTicket({ ...body, ticketId }, context);
          return sendJson(200, { success: true, ticket });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/support/tickets/:id/escalate
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/escalate$/)) {
        const ticketId = url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/escalate$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const ticket = customerCareService.escalateTicket({ ...body, ticketId }, context);
          return sendJson(200, { success: true, ticket });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: PATCH /api/v1/support/tickets/:id/status
      if (method === 'PATCH' && url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/status$/)) {
        const ticketId = url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/status$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const ticket = customerCareService.updateTicketStatus({ ...body, ticketId }, context);
          return sendJson(200, { success: true, ticket });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/support/tickets/:id/resolve
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/resolve$/)) {
        const ticketId = url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/resolve$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const ticket = customerCareService.resolveTicket({ ...body, ticketId }, context);
          return sendJson(200, { success: true, ticket });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/support/tickets/:id/close
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/close$/)) {
        const ticketId = url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/close$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const ticket = customerCareService.closeTicket({ ...body, ticketId }, context);
          return sendJson(200, { success: true, ticket });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/support/tickets/:id/reopen
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/reopen$/)) {
        const ticketId = url.pathname.match(/^\/api\/v1\/support\/tickets\/([^\/]+)\/reopen$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const ticket = customerCareService.reopenTicket({ ...body, ticketId }, context);
          return sendJson(200, { success: true, ticket });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/support/metrics
      if (method === 'GET' && url.pathname === '/api/v1/support/metrics') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const metrics = customerCareService.getDashboardMetrics(context);
          return sendJson(200, { success: true, metrics });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/support/related/:type/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/support\/related\/([^\/]+)\/([^\/]+)$/)) {
        const match = url.pathname.match(/^\/api\/v1\/support\/related\/([^\/]+)\/([^\/]+)$/)!;
        const entityType = match[1] as any;
        const entityId = match[2];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const summary = customerCareService.getRelatedEntitySummary(entityType, entityId);
          return sendJson(200, { success: true, ...summary });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // ==========================================
      // MODULE 33: DOCUMENTS, COMPLIANCE & APPROVALS REST API
      // ==========================================

      // REST API: GET /api/v1/documents
      if (method === 'GET' && url.pathname === '/api/v1/documents') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const category = url.searchParams.get('category') as any || undefined;
          const status = url.searchParams.get('status') as any || undefined;
          const verificationStatus = url.searchParams.get('verificationStatus') as any || undefined;
          const linkedEntityTable = url.searchParams.get('linkedEntityTable') || undefined;
          const linkedEntityId = url.searchParams.get('linkedEntityId') || undefined;
          const searchQuery = url.searchParams.get('search') || url.searchParams.get('query') || undefined;
          const organizationId = url.searchParams.get('organizationId') || undefined;
          const isExpired = url.searchParams.get('isExpired') === 'true';

          const documents = complianceService.listDocuments({
            category, status, verificationStatus, linkedEntityTable, linkedEntityId, searchQuery, organizationId, isExpired
          }, context);

          return sendJson(200, { success: true, count: documents.length, documents });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/documents/upload
      if (method === 'POST' && url.pathname === '/api/v1/documents/upload') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const doc = await complianceService.uploadDocument(body, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/documents/${doc.documentId}` });
            return res.end();
          }

          return sendJson(201, { success: true, document: doc });
        } catch (err: any) {
          const status = err.message.includes('Security violation') ? 400 : (err.message.includes('Unauthorized') ? 403 : 400);
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/documents/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)$/)) {
        const docId = url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const doc = complianceService.getDocument(docId, context);
          return sendJson(200, { success: true, document: doc });
        } catch (err: any) {
          const status = err.message.includes('not found') ? 404 : (err.message.includes('Access denied') ? 403 : 400);
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/documents/:id/review
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/review$/)) {
        const docId = url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/review$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const doc = complianceService.reviewDocument(docId, body, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/documents/${docId}` });
            return res.end();
          }

          return sendJson(200, { success: true, document: doc });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/documents/:id/version
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/version$/)) {
        const docId = url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/version$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const newDoc = await complianceService.createDocumentVersion(docId, body, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/documents/${newDoc.documentId}` });
            return res.end();
          }

          return sendJson(201, { success: true, document: newDoc });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/documents/:id/archive
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/archive$/)) {
        const docId = url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/archive$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const doc = complianceService.archiveDocument(docId, body.reason || 'Archived', context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/approvals?tab=expiring_docs` });
            return res.end();
          }

          return sendJson(200, { success: true, document: doc });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/documents/:id/download-token
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/download-token$/)) {
        const docId = url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/download-token$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const tokenRes = complianceService.generateDownloadToken(docId, context);
          return sendJson(200, {
            success: true,
            downloadToken: tokenRes.token,
            expiresAt: tokenRes.expiresAt,
            downloadUrl: `/api/v1/documents/${docId}/download?token=${tokenRes.token}`
          });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/documents/:id/download
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/download$/)) {
        const docId = url.pathname.match(/^\/api\/v1\/documents\/([^\/]+)\/download$/)![1];
        const queryToken = url.searchParams.get('token') || undefined;
        const sessionToken = getSessionToken();
        try {
          const context = sessionToken ? authService.getAuthContext(sessionToken) : undefined;
          const { record, buffer } = complianceService.getDocumentBinary(docId, queryToken, context);

          res.writeHead(200, {
            'Content-Type': record.mimeType || 'application/octet-stream',
            'Content-Disposition': `attachment; filename="${record.originalFilename || 'document'}"`,
            'Content-Length': buffer.length
          });
          return res.end(buffer);
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 401 : (err.message.includes('Access denied') ? 403 : 400);
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/compliance/requirements
      if (method === 'GET' && url.pathname === '/api/v1/compliance/requirements') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const entityType = url.searchParams.get('entityType') as any || undefined;
          const organizationId = url.searchParams.get('organizationId') || undefined;
          const isMandatory = url.searchParams.get('isMandatory') !== null ? url.searchParams.get('isMandatory') === 'true' : undefined;

          const requirements = complianceService.listComplianceRequirements({ entityType, organizationId, isMandatory }, context);
          return sendJson(200, { success: true, count: requirements.length, requirements });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/compliance/requirements
      if (method === 'POST' && url.pathname === '/api/v1/compliance/requirements') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const req = complianceService.createComplianceRequirement(body, context);
          return sendJson(201, { success: true, requirement: req });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/compliance/assessments
      if (method === 'GET' && url.pathname === '/api/v1/compliance/assessments') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const entityType = url.searchParams.get('entityType') as any || undefined;
          const entityId = url.searchParams.get('entityId') || undefined;
          const status = url.searchParams.get('status') as any || undefined;

          const assessments = complianceService.listComplianceIssues({ entityType, entityId, status }, context);
          return sendJson(200, { success: true, count: assessments.length, assessments });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/compliance/assessments/evaluate
      if (method === 'POST' && url.pathname === '/api/v1/compliance/assessments/evaluate') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const assessments = complianceService.assessEntityCompliance(body.entityType, body.entityId, context);

          const hasMissingOrNonCompliant = assessments.some(a => (a.status === 'MISSING' && a.isMandatory) || a.status === 'NON_COMPLIANT' || a.status === 'EXPIRED');
          const overallStatus = hasMissingOrNonCompliant ? 'NON_COMPLIANT' : 'COMPLIANT';

          return sendJson(200, { success: true, overallStatus, count: assessments.length, assessments });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/approvals/requests
      if (method === 'GET' && url.pathname === '/api/v1/approvals/requests') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const tab = url.searchParams.get('tab') as any || undefined;
          const requestType = url.searchParams.get('requestType') as any || undefined;
          const status = url.searchParams.get('status') as any || undefined;
          const linkedEntityTable = url.searchParams.get('linkedEntityTable') || undefined;
          const linkedEntityId = url.searchParams.get('linkedEntityId') || undefined;

          const requests = complianceService.listApprovalRequests({ tab, requestType, status, linkedEntityTable, linkedEntityId }, context);
          return sendJson(200, { success: true, count: requests.length, requests });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/approvals/requests
      if (method === 'POST' && url.pathname === '/api/v1/approvals/requests') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const request = complianceService.createApprovalRequest(body, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/approvals/requests/${request.requestId}` });
            return res.end();
          }

          return sendJson(201, { success: true, request });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: GET /api/v1/approvals/requests/:id
      if (method === 'GET' && url.pathname.match(/^\/api\/v1\/approvals\/requests\/([^\/]+)$/)) {
        const requestId = url.pathname.match(/^\/api\/v1\/approvals\/requests\/([^\/]+)$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const request = complianceService.getApprovalRequest(requestId, context);
          return sendJson(200, { success: true, request });
        } catch (err: any) {
          const status = err.message.includes('not found') ? 404 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/approvals/requests/:id/assign
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/approvals\/requests\/([^\/]+)\/assign$/)) {
        const requestId = url.pathname.match(/^\/api\/v1\/approvals\/requests\/([^\/]+)\/assign$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const request = complianceService.assignApprovalRequest(requestId, body.assignedPartyId, context);
          return sendJson(200, { success: true, request });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/approvals/requests/:id/decision
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/approvals\/requests\/([^\/]+)\/decision$/)) {
        const requestId = url.pathname.match(/^\/api\/v1\/approvals\/requests\/([^\/]+)\/decision$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const request = complianceService.processApprovalDecision(requestId, body, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/approvals/requests/${requestId}` });
            return res.end();
          }

          return sendJson(200, { success: true, request });
        } catch (err: any) {
          const status = err.message.includes('Self-approval') || err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/approvals/requests/:id/cancel
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/approvals\/requests\/([^\/]+)\/cancel$/)) {
        const requestId = url.pathname.match(/^\/api\/v1\/approvals\/requests\/([^\/]+)\/cancel$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const request = complianceService.cancelApprovalRequest(requestId, body.reason || 'Cancelled', context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/approvals` });
            return res.end();
          }

          return sendJson(200, { success: true, request });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/approvals/metrics
      if (method === 'GET' && url.pathname === '/api/v1/approvals/metrics') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const metrics = complianceService.getApprovalQueueMetrics(context);
          return sendJson(200, { success: true, metrics });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // ==========================================
      // MODULE 34: REPORTING, ANALYTICS & INTELLIGENCE REST APIS
      // ==========================================

      // REST API: GET /api/v1/analytics/overview
      if (method === 'GET' && url.pathname === '/api/v1/analytics/overview') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filters = {
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          };
          const metrics = reportingService.getExecutiveOverviewMetrics(filters, context);
          return sendJson(200, { success: true, metrics });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/analytics/agriculture
      if (method === 'GET' && url.pathname === '/api/v1/analytics/agriculture') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filters = {
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined,
            commodityCode: url.searchParams.get('commodityCode') || undefined,
            farmerId: url.searchParams.get('farmerId') || undefined
          };
          const agriculture = reportingService.getAgriculturalPerformanceMetrics(filters, context);
          return sendJson(200, { success: true, agriculture });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/analytics/transactions
      if (method === 'GET' && url.pathname === '/api/v1/analytics/transactions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filters = {
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          };
          const financial = reportingService.getTransactionAnalytics(filters, context);
          return sendJson(200, { success: true, financial });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/analytics/operations
      if (method === 'GET' && url.pathname === '/api/v1/analytics/operations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filters = {
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          };
          const operational = reportingService.getOperationalAnalytics(filters, context);
          return sendJson(200, { success: true, operational });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/analytics/intelligence
      if (method === 'GET' && url.pathname === '/api/v1/analytics/intelligence') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filters = {
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          };
          const insights = reportingService.generatePlatformIntelligence(filters, context);
          return sendJson(200, { success: true, insights });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/analytics/forecast
      if (method === 'GET' && url.pathname === '/api/v1/analytics/forecast') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const metricType = (url.searchParams.get('metricType') || 'HARVEST_VOLUME_MT') as any;
          const horizonMonths = parseInt(url.searchParams.get('horizonMonths') || '3', 10);
          const filters = {
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          };
          const forecast = reportingService.generateForecastingModel(metricType, horizonMonths, filters, context);
          return sendJson(200, { success: true, forecast });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/reports/export
      if (method === 'GET' && url.pathname === '/api/v1/reports/export') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const reportType = (url.searchParams.get('reportType') || 'EXECUTIVE_OVERVIEW') as any;
          const format = (url.searchParams.get('format') || 'CSV').toUpperCase() as any;
          const filters = {
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          };
          const result = reportingService.exportReport(reportType, format, filters, context);

          res.writeHead(200, {
            'Content-Type': result.mimeType,
            'Content-Disposition': `attachment; filename="${result.filename}"`
          });
          return res.end(result.content);
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/reports/scheduled
      if (method === 'GET' && url.pathname === '/api/v1/reports/scheduled') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const configs = reportingService.listScheduledReports(context);
          return sendJson(200, { success: true, configs });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/reports/scheduled
      if (method === 'POST' && url.pathname === '/api/v1/reports/scheduled') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const config = reportingService.createScheduledReport(body, context);
          return sendJson(201, { success: true, config });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/reports/scheduled/:id/run
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/reports\/scheduled\/([^\/]+)\/run$/)) {
        const configId = url.pathname.match(/^\/api\/v1\/reports\/scheduled\/([^\/]+)\/run$/)![1];
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const execution = reportingService.triggerScheduledReportExecution(configId, context);

          const acceptsHtml = req.headers.accept?.includes('text/html') || req.headers['content-type']?.includes('form');
          if (acceptsHtml) {
            res.writeHead(302, { Location: `/analytics?tab=scheduled` });
            return res.end();
          }

          return sendJson(200, { success: true, execution });
        } catch (err: any) {
          const status = err.message.includes('Unauthorized') || err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // ==========================================
      // MODULE 35: NOTIFICATIONS, MESSAGING & COMMUNICATION MANAGEMENT REST APIS
      // ==========================================

      // REST API: GET /api/v1/notifications
      if (method === 'GET' && url.pathname === '/api/v1/notifications') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const targetPartyId = url.searchParams.get('partyId') || context.party.partyId;
          const unreadOnly = url.searchParams.get('unreadOnly') === 'true';
          const category = (url.searchParams.get('category') || undefined) as any;
          const limit = url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!, 10) : undefined;

          const notifications = notificationService.listUserNotifications(
            targetPartyId,
            { unreadOnly, category, limit },
            context
          );
          const unreadCount = notificationService.getUnreadCount(targetPartyId);
          return sendJson(200, {
            success: true,
            count: notifications.length,
            unreadCount,
            notifications
          });
        } catch (err: any) {
          const status = err.message.includes('Access denied') || err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/notifications/unread-count
      if (method === 'GET' && url.pathname === '/api/v1/notifications/unread-count') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const unreadCount = notificationService.getUnreadCount(context.party.partyId);
          return sendJson(200, { success: true, unreadCount });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/notifications/dispatch
      if (method === 'POST' && url.pathname === '/api/v1/notifications/dispatch') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          if (!context.roles?.some(r => ['MADOX_ADMIN', 'CUSTOMER_CARE'].includes(r))) {
            return sendJson(403, { error: 'Access Denied: Only authorized administrators or customer care may dispatch notifications.' });
          }
          const body = await readBody();
          const result = notificationService.dispatchNotification(body, context);
          return sendJson(201, { success: true, data: result });
        } catch (err: any) {
          const status = err.message.includes('Access denied') || err.message.includes('Access Denied') || err.message.includes('Unauthorized') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/notifications/read-all
      if (method === 'POST' && url.pathname === '/api/v1/notifications/read-all') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const result = notificationService.markAllAsRead(context.party.partyId, context);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/notifications/:id/read
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/notifications\/([^\/]+)\/read$/)) {
        const notificationId = decodeURIComponent(url.pathname.match(/^\/api\/v1\/notifications\/([^\/]+)\/read$/)![1]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const notification = notificationService.markAsRead(notificationId, context);
          const unreadCount = notificationService.getUnreadCount(context.party.partyId);
          return sendJson(200, { success: true, notification, unreadCount });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : (err.message.includes('not found') ? 404 : 400);
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: DELETE /api/v1/notifications/:id or POST /api/v1/notifications/:id/delete
      if ((method === 'DELETE' || method === 'POST') && url.pathname.match(/^\/api\/v1\/notifications\/([^\/]+)(?:\/delete)?$/)) {
        const match = url.pathname.match(/^\/api\/v1\/notifications\/([^\/]+)(?:\/delete)?$/)!;
        const notificationId = decodeURIComponent(match[1]);
        if (notificationId !== 'read-all' && notificationId !== 'dispatch' && notificationId !== 'preferences' && notificationId !== 'unread-count') {
          const token = getSessionToken();
          if (!token) return sendJson(401, { error: 'Authentication required' });
          try {
            const context = authService.getAuthContext(token);
            if (!context) throw new Error('Invalid session');
            const deleted = notificationService.deleteNotification(notificationId, context);
            const unreadCount = notificationService.getUnreadCount(context.party.partyId);
            return sendJson(200, { success: true, deleted, unreadCount });
          } catch (err: any) {
            const status = err.message.includes('Access denied') ? 403 : 400;
            return sendJson(status, { error: err.message });
          }
        }
      }

      // REST API: GET /api/v1/notifications/preferences
      if (method === 'GET' && url.pathname === '/api/v1/notifications/preferences') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const preferences = notificationService.getUserPreferences(context.party.partyId);
          return sendJson(200, { success: true, preferences });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: PUT /api/v1/notifications/preferences
      if (method === 'PUT' && url.pathname === '/api/v1/notifications/preferences') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const targetPartyId = body.partyId || context.party.partyId;
          const preferences = notificationService.updateUserPreferences(targetPartyId, body, context);
          return sendJson(200, { success: true, preferences });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/communications/templates
      if (method === 'GET' && url.pathname === '/api/v1/communications/templates') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const category = (url.searchParams.get('category') || undefined) as any;
          const templates = notificationService.listTemplates(category);
          return sendJson(200, { success: true, count: templates.length, templates });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/communications/templates
      if (method === 'POST' && url.pathname === '/api/v1/communications/templates') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const template = notificationService.upsertTemplate(body, context);
          return sendJson(201, { success: true, template });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/communications/announcements
      if (method === 'GET' && url.pathname === '/api/v1/communications/announcements') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const announcements = notificationService.listActiveAnnouncementsForUser(context);
          return sendJson(200, { success: true, count: announcements.length, announcements });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // REST API: POST /api/v1/communications/announcements
      if (method === 'POST' && url.pathname === '/api/v1/communications/announcements') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const body = await readBody();
          const result = notificationService.publishAnnouncement(body, context);
          return sendJson(201, { success: true, data: result });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/communications/deliveries
      if (method === 'GET' && url.pathname === '/api/v1/communications/deliveries') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const filters = {
            channel: (url.searchParams.get('channel') || undefined) as any,
            status: (url.searchParams.get('status') || undefined) as any,
            recipientPartyId: url.searchParams.get('recipientPartyId') || undefined,
            category: (url.searchParams.get('category') || undefined) as any
          };
          const deliveries = notificationService.listDeliveryLogs(filters, context);
          return sendJson(200, { success: true, count: deliveries.length, deliveries });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/communications/deliveries/:id/retry
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/communications\/deliveries\/([^\/]+)\/retry$/)) {
        const deliveryLogId = decodeURIComponent(url.pathname.match(/^\/api\/v1\/communications\/deliveries\/([^\/]+)\/retry$/)![1]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const deliveryLog = notificationService.retryFailedDelivery(deliveryLogId, context);
          return sendJson(200, { success: true, deliveryLog });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : (err.message.includes('not found') ? 404 : 400);
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: POST /api/v1/communications/deliveries/:id/receipt
      if (method === 'POST' && url.pathname.match(/^\/api\/v1\/communications\/deliveries\/([^\/]+)\/receipt$/)) {
        const deliveryLogId = decodeURIComponent(url.pathname.match(/^\/api\/v1\/communications\/deliveries\/([^\/]+)\/receipt$/)![1]);
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const deliveryLog = notificationService.confirmExternalDeliveryReceipt(deliveryLogId, context);
          return sendJson(200, { success: true, deliveryLog });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : (err.message.includes('not found') ? 404 : 400);
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/communications/stats
      if (method === 'GET' && url.pathname === '/api/v1/communications/stats') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('Invalid session');
          const stats = notificationService.getDeliveryStats(context);
          return sendJson(200, { success: true, stats });
        } catch (err: any) {
          const status = err.message.includes('Access denied') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // ==========================================
      // MODULE 36: SEARCH, DISCOVERY & GLOBAL NAVIGATION REST APIS
      // ==========================================

      // REST API: GET /api/v1/search
      if (method === 'GET' && url.pathname === '/api/v1/search') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const categoriesParam = url.searchParams.get('categories');
          const categories = categoriesParam
            ? (categoriesParam.split(',').map(c => c.trim()).filter(Boolean) as any[])
            : undefined;
          const searchResult = globalSearchService.search(
            {
              q: url.searchParams.get('q') || undefined,
              category: (url.searchParams.get('category') || 'ALL') as any,
              categories,
              entityType: url.searchParams.get('entityType') || undefined,
              status: url.searchParams.get('status') || undefined,
              organizationId: url.searchParams.get('organizationId') || undefined,
              projectId: url.searchParams.get('projectId') || undefined,
              startDate: url.searchParams.get('startDate') || undefined,
              endDate: url.searchParams.get('endDate') || undefined,
              sortBy: (url.searchParams.get('sortBy') || undefined) as any,
              page: url.searchParams.get('page') ? parseInt(url.searchParams.get('page')!, 10) : 1,
              pageSize: url.searchParams.get('pageSize') ? parseInt(url.searchParams.get('pageSize')!, 10) : 20
            },
            context
          );
          return sendJson(200, { success: true, ...searchResult });
        } catch (err: any) {
          const status = err.message.includes('RATE_LIMIT')
            ? 429
            : err.message.includes('UNAUTHORIZED') || err.message.includes('Invalid session')
            ? 401
            : err.message.includes('FORBIDDEN') || err.message.includes('Access denied')
            ? 403
            : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/search/suggestions
      if (method === 'GET' && url.pathname === '/api/v1/search/suggestions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const q = url.searchParams.get('q') || '';
          const limit = url.searchParams.get('limit') ? parseInt(url.searchParams.get('limit')!, 10) : 8;
          const suggestionsRes = globalSearchService.getSuggestions(q, context, limit);
          return sendJson(200, { success: true, ...suggestionsRes });
        } catch (err: any) {
          const status = err.message.includes('RATE_LIMIT')
            ? 429
            : err.message.includes('UNAUTHORIZED') || err.message.includes('Invalid session')
            ? 401
            : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/search/navigation
      if (method === 'GET' && url.pathname === '/api/v1/search/navigation') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const destinations = globalSearchService.getAuthorizedNavigationCatalog(context);
          return sendJson(200, { success: true, count: destinations.length, destinations });
        } catch (err: any) {
          return sendJson(401, { error: err.message });
        }
      }

      // REST API: GET /api/v1/search/recent
      if (method === 'GET' && url.pathname === '/api/v1/search/recent') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const recent = globalSearchService.getRecentActivity(context);
          return sendJson(200, { success: true, ...recent });
        } catch (err: any) {
          return sendJson(401, { error: err.message });
        }
      }

      // REST API: POST /api/v1/search/recent/visit
      if (method === 'POST' && url.pathname === '/api/v1/search/recent/visit') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const body = await readBody();
          const visit = globalSearchService.recordRecentVisit(body, context);
          return sendJson(201, { success: true, visit });
        } catch (err: any) {
          const status = err.message.includes('FORBIDDEN') ? 403 : 400;
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: DELETE /api/v1/search/recent
      if (method === 'DELETE' && url.pathname === '/api/v1/search/recent') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          globalSearchService.clearRecentActivity(context);
          return sendJson(200, { success: true, message: 'Recent search and visit history cleared.' });
        } catch (err: any) {
          return sendJson(400, { error: err.message });
        }
      }

      // =====================================================================
      // MODULE 37: AUDIT TRAIL, SYSTEM ACTIVITY & SECURITY MONITORING API
      // =====================================================================

      const mapAuditSecurityErrorStatus = (err: any): number => {
        const msg = String(err?.message || '');
        if (msg.includes('UNAUTHORIZED') || msg.includes('Authentication required') || msg.includes('Invalid session')) {
          return 401;
        }
        if (msg.includes('FORBIDDEN') || msg.includes('Access Denied')) {
          return 403;
        }
        if (msg.includes('NOT_FOUND')) {
          return 404;
        }
        return 400;
      };

      // REST API: GET /api/v1/audit/events
      if (method === 'GET' && url.pathname === '/api/v1/audit/events') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const filters = {
            q: url.searchParams.get('q') || undefined,
            category: (url.searchParams.get('category') as any) || undefined,
            eventType: url.searchParams.get('eventType') || undefined,
            actorUserId: url.searchParams.get('actorUserId') || undefined,
            actorPartyId: url.searchParams.get('actorPartyId') || undefined,
            actorType: (url.searchParams.get('actorType') as any) || undefined,
            targetEntityType: url.searchParams.get('targetEntityType') || undefined,
            targetEntityId: url.searchParams.get('targetEntityId') || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined,
            outcome: (url.searchParams.get('outcome') as any) || undefined,
            onlySecurityEvents: url.searchParams.get('onlySecurityEvents') === 'true',
            startDate: url.searchParams.get('startDate') || undefined,
            endDate: url.searchParams.get('endDate') || undefined,
            sortBy: (url.searchParams.get('sortBy') as any) || 'SEQUENCE_DESC',
            page: parseInt(url.searchParams.get('page') || '1', 10),
            pageSize: parseInt(url.searchParams.get('pageSize') || '25', 10)
          };
          const result = auditSecurityService.queryAuditEvents(filters, context);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET / PUT / DELETE /api/v1/audit/events/:id
      const auditEventDetailMatch = url.pathname.match(/^\/api\/v1\/audit\/events\/([^/]+)$/);
      if (auditEventDetailMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const eventId = decodeURIComponent(auditEventDetailMatch[1]);

          if (method === 'PUT' || method === 'PATCH' || method === 'DELETE') {
            auditSecurityService.rejectAuditTamperingAttempt(
              method === 'DELETE' ? 'DELETE' : 'UPDATE',
              eventId,
              context
            );
          }

          if (method === 'GET') {
            const event = auditSecurityService.getEventById(eventId, context);
            return sendJson(200, { success: true, event });
          }
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/audit/history/:entityType/:entityId
      const auditHistoryMatch = url.pathname.match(/^\/api\/v1\/audit\/history\/([^/]+)\/([^/]+)$/);
      if (method === 'GET' && auditHistoryMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const entityType = decodeURIComponent(auditHistoryMatch[1]);
          const entityId = decodeURIComponent(auditHistoryMatch[2]);
          const history = auditSecurityService.getRecordAuditHistory(entityType, entityId, context);
          return sendJson(200, { success: true, count: history.length, history });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/audit/integrity
      if (method === 'GET' && url.pathname === '/api/v1/audit/integrity') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const integrity = auditSecurityService.verifyIntegrity(context);
          return sendJson(200, { success: true, integrity });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/audit/retention
      if (method === 'GET' && url.pathname === '/api/v1/audit/retention') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const policies = auditSecurityService.listRetentionPolicies(context);
          return sendJson(200, { success: true, policies });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: PUT /api/v1/audit/retention/:category
      const retentionCategoryMatch = url.pathname.match(/^\/api\/v1\/audit\/retention\/([^/]+)$/);
      if (method === 'PUT' && retentionCategoryMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const category = decodeURIComponent(retentionCategoryMatch[1]) as any;
          const body = await readBody();
          const policy = auditSecurityService.updateRetentionPolicy(category, body, context);
          return sendJson(200, { success: true, policy });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET / POST /api/v1/audit/export
      if ((method === 'GET' || method === 'POST') && url.pathname === '/api/v1/audit/export') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const body = method === 'POST' ? await readBody() : {};
          const format = ((url.searchParams.get('format') || body.format || 'JSON').toUpperCase() === 'CSV'
            ? 'CSV'
            : 'JSON') as 'CSV' | 'JSON';
          const filters = body.filters || {
            q: url.searchParams.get('q') || undefined,
            category: (url.searchParams.get('category') as any) || undefined,
            outcome: (url.searchParams.get('outcome') as any) || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          };
          const exportResult = auditSecurityService.exportAuditTrail(
            {
              format,
              filters,
              reason: body.reason || url.searchParams.get('reason') || 'Authorized audit trail export'
            },
            context
          );

          // Always serve audit exports as a hardened attachment so browsers never render/interpreting audit content inline.
          res.writeHead(200, {
            'Content-Type': exportResult.mimeType,
            'Content-Disposition': `attachment; filename="${exportResult.filename}"`,
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'no-store'
          });
          return res.end(exportResult.content);
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/security/dashboard
      if (method === 'GET' && url.pathname === '/api/v1/security/dashboard') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const windowHours = parseInt(url.searchParams.get('windowHours') || '24', 10);
          const dashboard = auditSecurityService.getSecurityDashboard(context, windowHours);
          return sendJson(200, { success: true, dashboard });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET / POST /api/v1/security/alerts
      if (url.pathname === '/api/v1/security/alerts') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');

          if (method === 'GET') {
            const alerts = auditSecurityService.listSecurityAlerts(
              {
                status: (url.searchParams.get('status') as any) || undefined,
                severity: (url.searchParams.get('severity') as any) || undefined,
                ruleCode: (url.searchParams.get('ruleCode') as any) || undefined,
                assignedReviewerUserId: url.searchParams.get('assignedReviewerUserId') || undefined,
                q: url.searchParams.get('q') || undefined
              },
              context
            );
            return sendJson(200, { success: true, count: alerts.length, alerts });
          }

          if (method === 'POST') {
            const body = await readBody();
            const alert = auditSecurityService.createManualSecurityAlert(body, context);
            return sendJson(201, { success: true, alert });
          }
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/security/alerts/:id
      const securityAlertDetailMatch = url.pathname.match(/^\/api\/v1\/security\/alerts\/([^/]+)$/);
      if (method === 'GET' && securityAlertDetailMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const alertId = decodeURIComponent(securityAlertDetailMatch[1]);
          const detail = auditSecurityService.getSecurityAlert(alertId, context);
          return sendJson(200, { success: true, ...detail });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/security/alerts/:id/assign
      const securityAlertAssignMatch = url.pathname.match(/^\/api\/v1\/security\/alerts\/([^/]+)\/assign$/);
      if (method === 'POST' && securityAlertAssignMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const alertId = decodeURIComponent(securityAlertAssignMatch[1]);
          const body = await readBody();
          const alert = auditSecurityService.assignSecurityAlert(alertId, body.reviewerUserId, context);
          return sendJson(200, { success: true, alert });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/security/alerts/:id/notes
      const securityAlertNotesMatch = url.pathname.match(/^\/api\/v1\/security\/alerts\/([^/]+)\/notes$/);
      if (method === 'POST' && securityAlertNotesMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const alertId = decodeURIComponent(securityAlertNotesMatch[1]);
          const body = await readBody();
          const alert = auditSecurityService.addInvestigationNote(alertId, body.noteText, context);
          return sendJson(200, { success: true, alert });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/security/alerts/:id/status
      const securityAlertStatusMatch = url.pathname.match(/^\/api\/v1\/security\/alerts\/([^/]+)\/status$/);
      if (method === 'POST' && securityAlertStatusMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const alertId = decodeURIComponent(securityAlertStatusMatch[1]);
          const body = await readBody();
          const alert = auditSecurityService.updateSecurityAlertStatus(alertId, body, context);
          return sendJson(200, { success: true, alert });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET / PUT /api/v1/security/rules
      if (method === 'GET' && url.pathname === '/api/v1/security/rules') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const dashboard = auditSecurityService.getSecurityDashboard(context);
          return sendJson(200, { success: true, rules: dashboard.detectionRules });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      const securityRuleUpdateMatch = url.pathname.match(/^\/api\/v1\/security\/rules\/([^/]+)$/);
      if (method === 'PUT' && securityRuleUpdateMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const ruleCode = decodeURIComponent(securityRuleUpdateMatch[1]) as any;
          const body = await readBody();
          const rule = auditSecurityService.updateSecurityRuleConfig(ruleCode, body, context);
          return sendJson(200, { success: true, rule });
        } catch (err: any) {
          return sendJson(mapAuditSecurityErrorStatus(err), { error: err.message });
        }
      }

      // =====================================================================
      // MODULE 38: SYSTEM CONFIGURATION, BUSINESS RULES & PLATFORM SETTINGS
      // =====================================================================

      const mapConfigErrorStatus = (err: any): number => {
        const msg = String(err?.message || '');
        if (msg.includes('UNAUTHORIZED') || msg.includes('Authentication required') || msg.includes('Invalid session')) {
          return 401;
        }
        if (msg.includes('FORBIDDEN') || msg.includes('Access Denied') || msg.includes('SECURITY_GUARDRAIL_VIOLATION')) {
          return 403;
        }
        if (msg.includes('CONCURRENCY_CONFLICT')) {
          return 409;
        }
        if (msg.includes('not found') || msg.includes('NOT_FOUND')) {
          return 404;
        }
        return 400;
      };

      // UI Route: GET /admin/settings
      if (method === 'GET' && url.pathname === '/admin/settings') {
        const token = getSessionToken();
        if (!token) {
          res.writeHead(302, { Location: '/login' });
          res.end();
          return;
        }
        try {
          const context = authService.getAuthContext(token);
          if (!context) {
            res.writeHead(302, { Location: '/login' });
            res.end();
            return;
          }
          const tab = (url.searchParams.get('tab') as any) || 'settings';
          const categoryParam = url.searchParams.get('category') || 'ALL';
          const organizationId = url.searchParams.get('organizationId') || context.organization?.organizationId || undefined;
          const projectId = url.searchParams.get('projectId') || undefined;
          const operationalContextId = url.searchParams.get('operationalContextId') || undefined;

          const effectiveConfigurations = systemConfigService.listEffectiveConfigurations(context, {
            category: categoryParam !== 'ALL' ? (categoryParam as any) : undefined,
            organizationId,
            projectId,
            operationalContextId
          });
          const businessRules = systemConfigService.getBusinessRulesRegistry(context, organizationId);
          const featureFlags = systemConfigService.listFeatureFlags(context);
          const versionHistory = systemConfigService.getVersionHistory(context, {
            organizationId
          });

          return sendHtml(
            200,
            renderSystemConfigurationWorkspaceView({
              user: {
                partyId: context.party.partyId,
                fullName: `${context.user.firstName} ${context.user.lastName}`,
                email: context.user.email,
                roles: context.roles,
                activeRole: context.roles[0]
              },
              activeTab: tab,
              selectedCategory: categoryParam as any,
              contextScope: {
                organizationId,
                projectId,
                operationalContextId
              },
              effectiveConfigurations,
              businessRules,
              featureFlags,
              versionHistory,
              vendorSubscriptionPolicy: repo.getVendorSubscriptionPolicy()
            })
          );
        } catch (err: any) {
          const status = mapConfigErrorStatus(err);
          if (status === 403) {
            const context = authService.getAuthContext(token);
            return sendHtml(
              403,
              renderUnauthorizedPage({
                reason: err.message,
                user: context
                  ? {
                      partyId: context.party.partyId,
                      fullName: `${context.user.firstName} ${context.user.lastName}`,
                      email: context.user.email,
                      roles: context.roles,
                      activeRole: context.roles[0]
                    }
                  : undefined
              })
            );
          }
          return sendJson(status, { error: err.message });
        }
      }

      // REST API: GET /api/v1/settings/definitions
      if (method === 'GET' && url.pathname === '/api/v1/settings/definitions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const category = (url.searchParams.get('category') as any) || undefined;
          const definitions = systemConfigService.listSettingDefinitions(context, category);
          return sendJson(200, { success: true, count: definitions.length, definitions });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/settings/effective
      if (method === 'GET' && url.pathname === '/api/v1/settings/effective') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const category = (url.searchParams.get('category') as any) || undefined;
          const organizationId = url.searchParams.get('organizationId') || undefined;
          const projectId = url.searchParams.get('projectId') || undefined;
          const operationalContextId = url.searchParams.get('operationalContextId') || undefined;
          const asOfDate = url.searchParams.get('asOfDate') || undefined;
          const onlyOverridden = url.searchParams.get('onlyOverridden') === 'true';

          const settings = systemConfigService.listEffectiveConfigurations(context, {
            category,
            organizationId,
            projectId,
            operationalContextId,
            asOfDate,
            onlyOverridden
          });
          return sendJson(200, { success: true, count: settings.length, settings });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/settings/effective/:key
      const effectiveKeyMatch = url.pathname.match(/^\/api\/v1\/settings\/effective\/([^/]+)$/);
      if (method === 'GET' && effectiveKeyMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const key = decodeURIComponent(effectiveKeyMatch[1]);
          const resolution = systemConfigService.resolveEffectiveConfiguration(context, key, {
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined,
            operationalContextId: url.searchParams.get('operationalContextId') || undefined,
            asOfDate: url.searchParams.get('asOfDate') || undefined
          });
          return sendJson(200, { success: true, resolution });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/settings/preview
      if (method === 'POST' && url.pathname === '/api/v1/settings/preview') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const body = await readBody();
          const preview = systemConfigService.previewConfigurationChange(context, body);
          return sendJson(200, { success: true, ...preview });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/settings/values
      if (method === 'POST' && url.pathname === '/api/v1/settings/values') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const body = await readBody();
          const result = systemConfigService.upsertConfigurationValue(context, body);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/settings/batch
      if (method === 'POST' && url.pathname === '/api/v1/settings/batch') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const body = await readBody();
          const items = Array.isArray(body.items) ? body.items : [];
          const results = systemConfigService.batchUpdateConfiguration(context, items);
          return sendJson(200, { success: true, count: results.length, results });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/settings/history
      if (method === 'GET' && url.pathname === '/api/v1/settings/history') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const history = systemConfigService.getVersionHistory(context, {
            key: url.searchParams.get('key') || undefined,
            scope: (url.searchParams.get('scope') as any) || undefined,
            organizationId: url.searchParams.get('organizationId') || undefined,
            projectId: url.searchParams.get('projectId') || undefined
          });
          return sendJson(200, { success: true, count: history.length, history });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/settings/rollback
      if (method === 'POST' && url.pathname === '/api/v1/settings/rollback') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const body = await readBody();
          const result = systemConfigService.rollbackConfigurationVersion(context, {
            versionId: body.versionId,
            changeReason: body.changeReason
          });
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/business-rules
      if (method === 'GET' && url.pathname === '/api/v1/business-rules') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const organizationId = url.searchParams.get('organizationId') || undefined;
          const registry = systemConfigService.getBusinessRulesRegistry(context, organizationId);
          return sendJson(200, { success: true, ...registry });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/business-rules/fee-rules
      if (method === 'POST' && url.pathname === '/api/v1/business-rules/fee-rules') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const body = await readBody();
          const feeRule = systemConfigService.upsertVersionedFeeRule(context, body);
          return sendJson(201, { success: true, feeRule });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/business-rules/approval-rules/:ruleId
      const approvalRuleConfigMatch = url.pathname.match(/^\/api\/v1\/business-rules\/approval-rules\/([^/]+)$/);
      if (method === 'POST' && approvalRuleConfigMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const ruleId = decodeURIComponent(approvalRuleConfigMatch[1]);
          const body = await readBody();
          const approvalRule = systemConfigService.updateApprovalWorkflowRuleThreshold(context, {
            ruleId,
            ...body
          });
          return sendJson(200, { success: true, approvalRule });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/feature-flags
      if (method === 'GET' && url.pathname === '/api/v1/feature-flags') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const featureFlags = systemConfigService.listFeatureFlags(context);
          const flagCode = url.searchParams.get('flagCode') as any;
          const organizationId = url.searchParams.get('organizationId') || undefined;
          const projectId = url.searchParams.get('projectId') || undefined;
          const evaluated = flagCode
            ? systemConfigService.evaluateFeatureFlag(flagCode, { organizationId, projectId })
            : undefined;
          return sendJson(200, {
            success: true,
            count: featureFlags.length,
            featureFlags,
            ...(flagCode ? { evaluated: { flagCode, enabled: evaluated } } : {})
          });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/feature-flags/:flagCode
      const featureFlagUpdateMatch = url.pathname.match(/^\/api\/v1\/feature-flags\/([^/]+)$/);
      if (method === 'POST' && featureFlagUpdateMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const flagCode = decodeURIComponent(featureFlagUpdateMatch[1]) as any;
          const body = await readBody();
          const featureFlag = systemConfigService.updateFeatureFlag(context, {
            flagCode,
            ...body
          });
          return sendJson(200, { success: true, featureFlag });
        } catch (err: any) {
          return sendJson(mapConfigErrorStatus(err), { error: err.message });
        }
      }

      // ============================================================
      // MODULE 39 — SYSTEM INTEGRATIONS, EXTERNAL SERVICES & API MANAGEMENT
      // ============================================================

      const mapIntegrationErrorStatus = (err: unknown): number => {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.startsWith('UNAUTHORIZED')) return 401;
        if (msg.startsWith('FORBIDDEN')) return 403;
        if (msg.startsWith('NOT_FOUND')) return 404;
        if (msg.startsWith('CONFLICT')) return 409;
        if (msg.startsWith('SECURITY_VIOLATION') || msg.startsWith('AUTHENTICATION_ISSUE')) return 400;
        if (msg.startsWith('VALIDATION_ERROR')) return 400;
        return 400;
      };

      // UI Route: GET /admin/integrations
      if (method === 'GET' && url.pathname === '/admin/integrations') {
        const token = getSessionToken();
        if (!token) {
          res.writeHead(302, { Location: '/login?redirect=/admin/integrations' });
          return res.end();
        }
        const context = authService.getAuthContext(token);
        if (!context) {
          res.writeHead(302, { Location: '/login?redirect=/admin/integrations' });
          return res.end();
        }
        try {
          systemIntegrationsService.enforceReadAccess(context);
        } catch (err: any) {
          return sendHtml(
            403,
            renderUnauthorizedPage({
              message: err?.message || 'Access denied to System Integrations & API Management.',
              role: context.roles[0]
            })
          );
        }

        const activeTab = (url.searchParams.get('tab') as any) || 'registry';
        const selectedCategory = (url.searchParams.get('category') as any) || 'ALL';
        const dashboard = systemIntegrationsService.getIntegrationHealthDashboard(context);

        return sendHtml(
          200,
          renderSystemIntegrationsWorkspaceView({
            user: {
              partyId: context.party.partyId,
              fullName: `${context.user.firstName} ${context.user.lastName}`,
              email: context.user.email,
              roles: context.roles,
              activeRole: context.roles[0]
            },
            activeTab,
            selectedCategory,
            dashboard
          })
        );
      }

      // REST API: GET /api/v1/integrations
      if (method === 'GET' && url.pathname === '/api/v1/integrations') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const category = (url.searchParams.get('category') as any) || undefined;
          const operationalStatus = (url.searchParams.get('status') as any) || undefined;
          const environment = (url.searchParams.get('environment') as any) || undefined;
          const integrations = systemIntegrationsService.listIntegrations(context, {
            category,
            operationalStatus,
            environment
          });
          const dashboard = systemIntegrationsService.getIntegrationHealthDashboard(context);
          return sendJson(200, {
            success: true,
            count: integrations.length,
            integrations,
            summary: {
              totalIntegrations: dashboard.totalIntegrations,
              activeCount: dashboard.activeCount,
              sandboxCount: dashboard.sandboxCount,
              awaitingCredentialsCount: dashboard.awaitingCredentialsCount,
              degradedCount: dashboard.degradedCount,
              disabledCount: dashboard.disabledCount,
              overallSuccessRatePct: dashboard.overallSuccessRatePct
            }
          });
        } catch (err: any) {
          return sendJson(mapIntegrationErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/integrations/logs
      if (method === 'GET' && url.pathname === '/api/v1/integrations/logs') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const integrationCode = url.searchParams.get('integrationCode') || undefined;
          const direction = (url.searchParams.get('direction') as any) || undefined;
          const correlationId = url.searchParams.get('correlationId') || undefined;
          const limit = url.searchParams.get('limit') ? Number(url.searchParams.get('limit')) : 50;
          const logs = systemIntegrationsService.listCallLogs(context, {
            integrationCode,
            direction,
            correlationId,
            limit
          });
          return sendJson(200, { success: true, count: logs.length, logs });
        } catch (err: any) {
          return sendJson(mapIntegrationErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/integrations/history
      if (method === 'GET' && url.pathname === '/api/v1/integrations/history') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const integrationCode = url.searchParams.get('integrationCode') || undefined;
          const history = systemIntegrationsService.listChangeHistory(context, integrationCode);
          return sendJson(200, { success: true, count: history.length, history });
        } catch (err: any) {
          return sendJson(mapIntegrationErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/integrations/:code
      const integrationDetailMatch = url.pathname.match(/^\/api\/v1\/integrations\/([A-Za-z0-9_\-]+)$/);
      if (
        method === 'GET' &&
        integrationDetailMatch &&
        integrationDetailMatch[1] !== 'logs' &&
        integrationDetailMatch[1] !== 'history'
      ) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const code = decodeURIComponent(integrationDetailMatch[1]).toUpperCase();
          const integration = systemIntegrationsService.getIntegrationByCode(context, code);
          const credentials = systemIntegrationsService.inspectCredentials(context, code);
          return sendJson(200, { success: true, integration, credentials });
        } catch (err: any) {
          return sendJson(mapIntegrationErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/integrations/:code/activation
      const integrationActivationMatch = url.pathname.match(
        /^\/api\/v1\/integrations\/([A-Za-z0-9_\-]+)\/activation$/
      );
      if (method === 'POST' && integrationActivationMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const integrationCode = decodeURIComponent(integrationActivationMatch[1]).toUpperCase();
          const body = await readBody();
          const integration = systemIntegrationsService.setIntegrationActivation(context, {
            integrationCode,
            isEnabled: Boolean(body.isEnabled),
            changeReason: body.changeReason
          });
          return sendJson(200, { success: true, integration });
        } catch (err: any) {
          return sendJson(mapIntegrationErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/integrations/:code/config
      const integrationConfigMatch = url.pathname.match(
        /^\/api\/v1\/integrations\/([A-Za-z0-9_\-]+)\/config$/
      );
      if (method === 'POST' && integrationConfigMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const integrationCode = decodeURIComponent(integrationConfigMatch[1]).toUpperCase();
          const body = await readBody();
          const integration = systemIntegrationsService.updateIntegrationConfig(context, {
            integrationCode,
            ...body
          });
          return sendJson(200, { success: true, integration });
        } catch (err: any) {
          return sendJson(mapIntegrationErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/integrations/:code/rotate-secret
      const integrationRotateMatch = url.pathname.match(
        /^\/api\/v1\/integrations\/([A-Za-z0-9_\-]+)\/rotate-secret$/
      );
      if (method === 'POST' && integrationRotateMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const integrationCode = decodeURIComponent(integrationRotateMatch[1]).toUpperCase();
          const body = await readBody();
          const integration = systemIntegrationsService.recordSecretRotation(context, {
            integrationCode,
            envVarName: body.envVarName,
            rotationReason: body.rotationReason,
            markConfigured: body.markConfigured
          });
          return sendJson(200, { success: true, integration });
        } catch (err: any) {
          return sendJson(mapIntegrationErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/integrations/:code/test-connectivity
      const integrationPingMatch = url.pathname.match(
        /^\/api\/v1\/integrations\/([A-Za-z0-9_\-]+)\/test-connectivity$/
      );
      if (method === 'POST' && integrationPingMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const integrationCode = decodeURIComponent(integrationPingMatch[1]).toUpperCase();
          const result = await systemIntegrationsService.testConnectivity(context, integrationCode);
          return sendJson(200, { success: true, result });
        } catch (err: any) {
          return sendJson(mapIntegrationErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/integrations/:code/webhooks (HMAC + Replay Window + Idempotency)
      const integrationWebhookMatch = url.pathname.match(
        /^\/api\/v1\/integrations\/([A-Za-z0-9_\-]+)\/webhooks$/
      );
      if (method === 'POST' && integrationWebhookMatch) {
        const integrationCode = decodeURIComponent(integrationWebhookMatch[1]).toUpperCase();
        const rawBody = await readRawBody();
        const signatureHeader =
          (req.headers['x-sudo-signature'] as string) ||
          (req.headers['x-madox-signature'] as string) ||
          (req.headers['x-webhook-signature'] as string) ||
          undefined;
        const timestampHeader =
          (req.headers['x-webhook-timestamp'] as string) ||
          (req.headers['x-sudo-timestamp'] as string) ||
          undefined;
        const correlationId = (req.headers['x-madox-correlation-id'] as string) || undefined;

        const outcome = await systemIntegrationsService.verifyAndProcessWebhook({
          integrationCode,
          rawBody,
          signatureHeader,
          timestampHeader,
          correlationId
        });
        return sendJson(outcome.statusCode, outcome);
      }

      // ==========================================
      // MODULE 40: BACKGROUND JOBS, SCHEDULED TASKS & WORKFLOW AUTOMATION
      // ==========================================

      const mapJobsErrorStatus = (err: any): number => {
        const msg = String(err?.message || '');
        if (msg.includes('UNAUTHORIZED') || msg.includes('Authentication required')) return 401;
        if (msg.includes('FORBIDDEN') || msg.includes('Access Denied')) return 403;
        if (msg.includes('NOT_FOUND')) return 404;
        if (msg.includes('NON_IDEMPOTENT_FINANCIAL_LOCK') || msg.includes('PRECONDITION_FAILED')) return 409;
        return 400;
      };

      // Web UI: GET /admin/jobs
      if (method === 'GET' && url.pathname === '/admin/jobs') {
        const token = getSessionToken();
        if (!token) {
          res.writeHead(302, { Location: '/login?returnUrl=/admin/jobs' });
          return res.end();
        }
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles,
            organizationId: context.session.activeOrganizationId
          };
          const dashboard = backgroundJobsService.getDashboardSummary(authCtx);
          const tabParam = url.searchParams.get('tab') as any;
          const statusParam = (url.searchParams.get('status') || 'ALL') as any;
          return sendHtml(
            200,
            renderBackgroundJobsWorkspaceView({
              user: {
                partyId: context.party.partyId,
                fullName: `${context.user.firstName} ${context.user.lastName}`,
                email: context.user.email,
                roles: context.roles,
                activeRole: context.roles[0]
              },
              activeTab:
                tabParam === 'schedules' || tabParam === 'workflows' || tabParam === 'deadletter'
                  ? tabParam
                  : 'queue',
              selectedStatus: statusParam,
              dashboard
            })
          );
        } catch (err: any) {
          const status = mapJobsErrorStatus(err);
          if (status === 401) {
            res.writeHead(302, { Location: '/login?returnUrl=/admin/jobs' });
            return res.end();
          }
          const userRole = getAuthSession()?.roles[0] || 'GUEST';
          return sendHtml(
            403,
            renderUnauthorizedPage({
              userRole,
              requiredRoles: ['MADOX_ADMIN', 'FINANCIER', 'PROGRAMME_MANAGER']
            })
          );
        }
      }

      // REST API: GET /api/v1/jobs
      if (method === 'GET' && url.pathname === '/api/v1/jobs') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles,
            organizationId: context.session.activeOrganizationId
          };
          const status = (url.searchParams.get('status') as any) || undefined;
          const jobType = (url.searchParams.get('jobType') as any) || undefined;
          const isDeadLettered =
            url.searchParams.get('isDeadLettered') === 'true'
              ? true
              : url.searchParams.get('isDeadLettered') === 'false'
                ? false
                : undefined;
          const jobs = backgroundJobsService.listJobs({ status, jobType, isDeadLettered }, authCtx);
          const summary = backgroundJobsService.getDashboardSummary(authCtx);
          return sendJson(200, { success: true, count: jobs.length, jobs, summary });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/jobs (Enqueue background job)
      if (method === 'POST' && url.pathname === '/api/v1/jobs') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles,
            organizationId: context.session.activeOrganizationId
          };
          if (!authCtx.roles.includes('MADOX_ADMIN')) {
            return sendJson(403, { error: 'FORBIDDEN: Only MADOX_ADMIN may enqueue administrative jobs.' });
          }
          const body = await readBody();
          const result = backgroundJobsService.enqueueJob(body, authCtx);
          return sendJson(result.deduplicated ? 200 : 201, {
            success: true,
            deduplicated: result.deduplicated,
            job: result.job
          });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/jobs/process-next
      if (method === 'POST' && url.pathname === '/api/v1/jobs/process-next') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          if (!context.roles.includes('MADOX_ADMIN')) {
            return sendJson(403, { error: 'FORBIDDEN: Only MADOX_ADMIN may trigger worker queue processing.' });
          }
          const body = await readBody().catch(() => ({}));
          const result = backgroundJobsService.processNextJobs({
            maxBatchSize: body.maxBatchSize,
            workerId: body.workerId
          });
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/jobs/recover-stale
      if (method === 'POST' && url.pathname === '/api/v1/jobs/recover-stale') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          if (!context.roles.includes('MADOX_ADMIN')) {
            return sendJson(403, { error: 'FORBIDDEN: Only MADOX_ADMIN may recover stale job leases.' });
          }
          const recovered = backgroundJobsService.recoverStaleProcessingJobs();
          return sendJson(200, { success: true, recoveredCount: recovered.length, recovered });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/jobs/:jobId/retry
      const jobRetryMatch = url.pathname.match(/^\/api\/v1\/jobs\/([A-Za-z0-9_\-]+)\/retry$/);
      if (method === 'POST' && jobRetryMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const jobId = decodeURIComponent(jobRetryMatch[1]);
          const body = await readBody().catch(() => ({}));
          const job = backgroundJobsService.retryJob(jobId, authCtx, body);
          return sendJson(200, { success: true, job });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/jobs/:jobId/cancel
      const jobCancelMatch = url.pathname.match(/^\/api\/v1\/jobs\/([A-Za-z0-9_\-]+)\/cancel$/);
      if (method === 'POST' && jobCancelMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const jobId = decodeURIComponent(jobCancelMatch[1]);
          const body = await readBody().catch(() => ({}));
          const job = backgroundJobsService.cancelJob(jobId, authCtx, body.reason || '');
          return sendJson(200, { success: true, job });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/schedules
      if (method === 'GET' && url.pathname === '/api/v1/schedules') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const schedules = backgroundJobsService.listSchedules(authCtx);
          const executions = backgroundJobsService.listScheduleExecutions(undefined, authCtx);
          return sendJson(200, { success: true, schedules, executions });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: PUT /api/v1/schedules/:taskCode
      const scheduleUpdateMatch = url.pathname.match(/^\/api\/v1\/schedules\/([A-Za-z0-9_\-]+)$/);
      if (method === 'PUT' && scheduleUpdateMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const taskCode = decodeURIComponent(scheduleUpdateMatch[1]).toUpperCase() as any;
          const body = await readBody();
          const schedule = backgroundJobsService.updateScheduledTaskConfig(taskCode, body, authCtx);
          return sendJson(200, { success: true, schedule });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/schedules/:taskCode/run
      const scheduleRunMatch = url.pathname.match(/^\/api\/v1\/schedules\/([A-Za-z0-9_\-]+)\/run$/);
      if (method === 'POST' && scheduleRunMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const taskCode = decodeURIComponent(scheduleRunMatch[1]).toUpperCase() as any;
          const execution = backgroundJobsService.runScheduledTask(taskCode, authCtx, {
            triggerSource: 'MANUAL_ADMIN'
          });
          return sendJson(200, { success: true, execution });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: GET /api/v1/workflows
      if (method === 'GET' && url.pathname === '/api/v1/workflows') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const definitions = backgroundJobsService.listWorkflowDefinitions(authCtx);
          const instances = backgroundJobsService.listWorkflowInstances(authCtx);
          return sendJson(200, { success: true, definitions, instances });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/workflows/transition
      if (method === 'POST' && url.pathname === '/api/v1/workflows/transition') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const body = await readBody();
          const instance = backgroundJobsService.transitionWorkflow(body, authCtx);
          return sendJson(200, { success: true, instance });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/workflows/events
      if (method === 'POST' && url.pathname === '/api/v1/workflows/events') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const body = await readBody();
          const outcome = backgroundJobsService.evaluateAutomatedWorkflowEvent(body, authCtx);
          return sendJson(200, { success: true, ...outcome });
        } catch (err: any) {
          return sendJson(mapJobsErrorStatus(err), { error: err.message });
        }
      }

      // ============================================================
      // MODULE 41 — DATA BACKUP, DISASTER RECOVERY & BUSINESS CONTINUITY
      // ============================================================

      const mapBackupsErrorStatus = (err: any): number => {
        const msg = String(err?.message || '');
        if (msg.startsWith('UNAUTHORIZED:')) return 401;
        if (msg.startsWith('AUTHORIZATION_DENIED:')) return 403;
        if (msg.startsWith('NOT_FOUND:')) return 404;
        if (
          msg.startsWith('VALIDATION_ERROR:') ||
          msg.startsWith('PRECONDITION_FAILED:') ||
          msg.startsWith('CONFIRMATION_REQUIRED:')
        ) {
          return 400;
        }
        return 400;
      };

      // HTML Workspace: GET /admin/backups
      if (method === 'GET' && url.pathname === '/admin/backups') {
        const authContext = requirePermission('read', 'backups');
        const authCtx = {
          userId: authContext.user.userId,
          partyId: authContext.party.partyId,
          roles: authContext.roles
        };
        const ctx = authzService.buildContext(authContext.user.userId, authContext.party.partyId, authContext.roles, authContext.organization?.organizationId);
        const summary = backupRecoveryService.getDashboardSummary(authCtx);
        const canManage = authzService.can(ctx, 'manage', 'backups').allowed;
        const canRestore = authzService.can(ctx, 'restore', 'backups').allowed;
        return sendHtml(
          200,
          renderBackupDisasterRecoveryWorkspaceView({
            summary,
            activeTab: url.searchParams.get('tab') || 'overview',
            selectedScope: url.searchParams.get('scope') || '',
            selectedStatus: url.searchParams.get('status') || '',
            flashMessage: url.searchParams.get('msg') || undefined,
            flashError: url.searchParams.get('err') || undefined,
            canManage,
            canRestore,
            user: {
              partyId: authContext.party.partyId,
              fullName: `${authContext.user.firstName} ${authContext.user.lastName}`,
              email: authContext.user.email,
              role: authContext.roles[0],
              unreadNotificationsCount: notificationService.getUnreadCount(authContext.party.partyId)
            }
          })
        );
      }

      // HTML Form Actions: POST /admin/backups
      if (method === 'POST' && url.pathname === '/admin/backups') {
        const authContext = requirePermission('manage', 'backups');
        const authCtx = {
          userId: authContext.user.userId,
          partyId: authContext.party.partyId,
          roles: authContext.roles
        };
        const ctx = authzService.buildContext(authContext.user.userId, authContext.party.partyId, authContext.roles, authContext.organization?.organizationId);
        const body = await readBody();
        const action = String(body.action || '');
        try {
          if (action === 'CREATE_BACKUP') {
            const created = backupRecoveryService.createBackup(
              {
                scope: body.scope as any,
                triggerType: (body.triggerType as any) || 'MANUAL_ADMIN',
                description: body.description ? String(body.description) : undefined,
                verifyImmediately:
                  body.verifyImmediately === 'true' || body.verifyImmediately === true,
                runIsolatedRestoreDrill:
                  body.runIsolatedRestoreDrill === 'true' || body.runIsolatedRestoreDrill === true,
                isProtectedFromDeletion:
                  body.isProtectedFromDeletion === 'true' || body.isProtectedFromDeletion === true
              },
              authCtx
            );
            return redirect(
              `/admin/backups?tab=backups&msg=${encodeURIComponent(
                `Created backup ${created.backupCode} (${created.status})`
              )}`
            );
          }

          if (action === 'VERIFY_BACKUP') {
            const report = backupRecoveryService.verifyBackupIntegrity(
              String(body.backupId || ''),
              authCtx
            );
            return redirect(
              `/admin/backups?tab=backups&msg=${encodeURIComponent(report.summaryMessage)}`
            );
          }

          if (action === 'RUN_RESTORE_TEST') {
            const drill = backupRecoveryService.runIsolatedRestoreTest(
              String(body.backupId || ''),
              authCtx
            );
            return redirect(
              `/admin/backups?tab=restore_drills&msg=${encodeURIComponent(drill.summaryMessage)}`
            );
          }

          if (action === 'EXECUTE_PRODUCTION_RECOVERY') {
            const rec = backupRecoveryService.executeControlledProductionRecovery(
              {
                backupId: String(body.backupId || ''),
                incidentCategory: String(body.incidentCategory || '') as any,
                incidentSummary: String(body.incidentSummary || ''),
                confirmationPhrase: String(body.confirmationPhrase || ''),
                approvalRequestId: String(body.approvalRequestId || '')
              },
              authCtx
            );
            return redirect(
              `/admin/backups?tab=restore_drills&msg=${encodeURIComponent(rec.summaryMessage)}`
            );
          }

          return redirect('/admin/backups');
        } catch (err: any) {
          return redirect(
            `/admin/backups?err=${encodeURIComponent(err.message || 'Operation failed')}`
          );
        }
      }

      // REST API: GET /api/v1/backups
      if (method === 'GET' && url.pathname === '/api/v1/backups') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const summary = backupRecoveryService.getDashboardSummary(authCtx);
          return sendJson(200, { success: true, summary });
        } catch (err: any) {
          return sendJson(mapBackupsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/backups
      if (method === 'POST' && url.pathname === '/api/v1/backups') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const body = await readBody();
          const backup = backupRecoveryService.createBackup(body, authCtx);
          return sendJson(201, { success: true, backup });
        } catch (err: any) {
          return sendJson(mapBackupsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/backups/:id/verify
      const backupVerifyMatch = url.pathname.match(/^\/api\/v1\/backups\/([A-Za-z0-9_\-]+)\/verify$/);
      if (method === 'POST' && backupVerifyMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const backupId = decodeURIComponent(backupVerifyMatch[1]);
          const report = backupRecoveryService.verifyBackupIntegrity(backupId, authCtx);
          return sendJson(200, { success: true, report });
        } catch (err: any) {
          return sendJson(mapBackupsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/backups/:id/restore-test
      const backupRestoreTestMatch = url.pathname.match(
        /^\/api\/v1\/backups\/([A-Za-z0-9_\-]+)\/restore-test$/
      );
      if (method === 'POST' && backupRestoreTestMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const backupId = decodeURIComponent(backupRestoreTestMatch[1]);
          const restoreTest = backupRecoveryService.runIsolatedRestoreTest(backupId, authCtx);
          return sendJson(200, { success: true, restoreTest });
        } catch (err: any) {
          return sendJson(mapBackupsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/backups/recover
      if (method === 'POST' && url.pathname === '/api/v1/backups/recover') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const body = await readBody();
          const recovery = backupRecoveryService.executeControlledProductionRecovery(body, authCtx);
          return sendJson(200, { success: true, recovery });
        } catch (err: any) {
          return sendJson(mapBackupsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: PATCH /api/v1/backups/retention/:scope
      const retentionScopeMatch = url.pathname.match(
        /^\/api\/v1\/backups\/retention\/([A-Za-z0-9_\-]+)$/
      );
      if (method === 'PATCH' && retentionScopeMatch) {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const scope = decodeURIComponent(retentionScopeMatch[1]).toUpperCase() as any;
          if (scope === 'SWEEP') {
            // Handled below
          } else {
            const body = await readBody();
            const policy = backupRecoveryService.updateRetentionPolicy(scope, body, authCtx);
            return sendJson(200, { success: true, policy });
          }
        } catch (err: any) {
          return sendJson(mapBackupsErrorStatus(err), { error: err.message });
        }
      }

      // REST API: POST /api/v1/backups/retention/sweep
      if (method === 'POST' && url.pathname === '/api/v1/backups/retention/sweep') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) throw new Error('UNAUTHORIZED: Invalid session');
          const authCtx = {
            userId: context.user.userId,
            partyId: context.party.partyId,
            roles: context.roles
          };
          const body = await readBody();
          const result = backupRecoveryService.enforceRetentionPolicy(authCtx, body);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(mapBackupsErrorStatus(err), { error: err.message });
        }
      }

      // ==========================================
      // PHASE 4: MOBILE SYNC & FIELD API
      // ==========================================

      // REST API: GET /api/v1/mobile/bootstrap
      if (method === 'GET' && url.pathname === '/api/v1/mobile/bootstrap') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const bootstrap = mobileSyncService.getBootstrapData(context);
          return sendJson(200, { success: true, ...bootstrap });
        } catch (err: any) {
          const status = err.message.includes('Authentication') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/mobile/sync/push
      if (method === 'POST' && url.pathname === '/api/v1/mobile/sync/push') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const body = await readBody();
          const result = await mobileSyncService.processSyncPush(body, context);
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          const status = err.message.includes('Authentication') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/mobile/sync/pull
      if (method === 'POST' && url.pathname === '/api/v1/mobile/sync/pull') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const body = await readBody();
          const result = mobileSyncService.pullChanges(body, context);
          return sendJson(200, result);
        } catch (err: any) {
          const status = err.message.includes('Authentication') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/mobile/sync/resolve-conflict
      if (method === 'POST' && url.pathname === '/api/v1/mobile/sync/resolve-conflict') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const body = await readBody();
          const result = mobileSyncService.resolveConflict(body, context);
          return sendJson(200, result);
        } catch (err: any) {
          const status = err.message.includes('Authentication') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // REST API: GET /api/v1/mobile/tasks
      if (method === 'GET' && url.pathname === '/api/v1/mobile/tasks') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const bootstrap = mobileSyncService.getBootstrapData(context);
          return sendJson(200, { success: true, tasks: bootstrap.assignedTasks });
        } catch (err: any) {
          const status = err.message.includes('Authentication') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // REST API: GET /api/v1/mobile/records
      if (method === 'GET' && url.pathname === '/api/v1/mobile/records') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const bootstrap = mobileSyncService.getBootstrapData(context);
          return sendJson(200, {
            success: true,
            farms: bootstrap.assignedFarms,
            fields: bootstrap.assignedFields,
            cropCycles: bootstrap.activeCropCycles,
            recentVisits: bootstrap.recentVisits,
            recentObservations: bootstrap.recentObservations,
            recentActivities: bootstrap.recentActivities,
            recentHarvests: bootstrap.recentHarvests
          });
        } catch (err: any) {
          const status = err.message.includes('Authentication') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // ==========================================
      // PHASE 5: GLOBAL MARKET READINESS & EXPLAINABLE INTELLIGENCE
      // ==========================================

      // REST API: GET /api/v1/market/currencies
      if (method === 'GET' && url.pathname === '/api/v1/market/currencies') {
        try {
          const activeOnly = url.searchParams.get('activeOnly') !== 'false';
          const currencies = marketReadinessService.listCurrencies(activeOnly);
          return sendJson(200, { success: true, currencies });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // REST API: GET /api/v1/market/currencies/:code
      const currencyMatch = url.pathname.match(/^\/api\/v1\/market\/currencies\/([A-Za-z]{3})$/);
      if (method === 'GET' && currencyMatch) {
        try {
          const code = currencyMatch[1].toUpperCase() as any;
          const currency = marketReadinessService.getCurrency(code);
          return sendJson(200, { success: true, currency });
        } catch (err: any) {
          return sendJson(404, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/market/currencies/convert
      if (method === 'POST' && url.pathname === '/api/v1/market/currencies/convert') {
        try {
          const body = await readBody();
          const { amount, from, to, allowStale } = body;
          if (amount === undefined || !from || !to) {
            return sendJson(400, { success: false, error: 'Missing required fields: amount, from, to' });
          }
          const token = getSessionToken();
          const context = token ? authService.getAuthContext(token) : undefined;
          const result = marketReadinessService.convertCurrency(
            Number(amount),
            from,
            to,
            Boolean(allowStale),
            context?.party.partyId
          );
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/market/exchange-rates
      if (method === 'POST' && url.pathname === '/api/v1/market/exchange-rates') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const body = await readBody();
          const rateRecord = marketReadinessService.setExchangeRate(body, context);
          return sendJson(201, { success: true, rateRecord });
        } catch (err: any) {
          const status = err.message.includes('Access Denied') ? 403 : err.message.includes('Authentication') || err.message.includes('UNAUTHORIZED') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/market/settlement-check
      if (method === 'POST' && url.pathname === '/api/v1/market/settlement-check') {
        try {
          const body = await readBody();
          const { sourceCurrency, payoutCurrency } = body;
          if (!sourceCurrency || !payoutCurrency) {
            return sendJson(400, { success: false, error: 'Missing required fields: sourceCurrency, payoutCurrency' });
          }
          const check = marketReadinessService.checkCrossCurrencySettlementAllowed(sourceCurrency, payoutCurrency);
          return sendJson(200, { success: true, ...check });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // REST API: GET /api/v1/market/units
      if (method === 'GET' && url.pathname === '/api/v1/market/units') {
        try {
          const dimension = url.searchParams.get('dimension') as any;
          const units = marketReadinessService.listUnits(dimension || undefined);
          return sendJson(200, { success: true, units });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/market/units/convert
      if (method === 'POST' && url.pathname === '/api/v1/market/units/convert') {
        try {
          const body = await readBody();
          const { quantity, fromUnit, toUnit, commodityCode, organizationId, projectId } = body;
          if (quantity === undefined || !fromUnit || !toUnit) {
            return sendJson(400, { success: false, error: 'Missing required fields: quantity, fromUnit, toUnit' });
          }
          const token = getSessionToken();
          const context = token ? authService.getAuthContext(token) : undefined;
          const result = marketReadinessService.convertUnit(
            Number(quantity),
            fromUnit,
            toUnit,
            { commodityCode, organizationId, projectId, actorPartyId: context?.party.partyId }
          );
          return sendJson(200, { success: true, ...result });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/market/packaging-definitions
      if (method === 'POST' && url.pathname === '/api/v1/market/packaging-definitions') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const body = await readBody();
          const def = marketReadinessService.registerPackagingDefinition(body, context);
          return sendJson(201, { success: true, packagingDefinition: def });
        } catch (err: any) {
          const status = err.message.includes('Access Denied') ? 403 : err.message.includes('Authentication') || err.message.includes('UNAUTHORIZED') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // REST API: GET /api/v1/market/regional-config
      if (method === 'GET' && url.pathname === '/api/v1/market/regional-config') {
        try {
          const countryCode = url.searchParams.get('countryCode') as any;
          const organizationId = url.searchParams.get('organizationId') || undefined;
          const projectId = url.searchParams.get('projectId') || undefined;
          const config = marketReadinessService.getRegionalConfig({ countryCode: countryCode || undefined, organizationId, projectId });
          return sendJson(200, { success: true, config });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // REST API: PUT /api/v1/market/regional-config
      if (method === 'PUT' && url.pathname === '/api/v1/market/regional-config') {
        const token = getSessionToken();
        if (!token) return sendJson(401, { error: 'Authentication required' });
        try {
          const context = authService.getAuthContext(token);
          if (!context) return sendJson(401, { error: 'UNAUTHORIZED: Invalid session' });
          const body = await readBody();
          const config = marketReadinessService.setRegionalConfig(body, context);
          return sendJson(200, { success: true, config });
        } catch (err: any) {
          const status = err.message.includes('Access Denied') ? 403 : err.message.includes('Authentication') || err.message.includes('UNAUTHORIZED') ? 401 : 400;
          return sendJson(status, { success: false, error: err.message });
        }
      }

      // REST API: GET /api/v1/market/trends
      if (method === 'GET' && url.pathname === '/api/v1/market/trends') {
        try {
          const commodityCode = url.searchParams.get('commodityCode');
          if (!commodityCode) {
            return sendJson(400, { success: false, error: 'Missing required query param: commodityCode' });
          }
          const regionCode = url.searchParams.get('regionCode') || undefined;
          const trends = marketReadinessService.getCommodityMarketTrends(commodityCode, regionCode);
          return sendJson(200, { success: true, trends });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // REST API: POST /api/v1/market/forecast
      if (method === 'POST' && url.pathname === '/api/v1/market/forecast') {
        try {
          const body = await readBody();
          const forecast = marketReadinessService.generateExplainableForecast(body);
          return sendJson(200, { success: true, forecast });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // REST API: GET /api/v1/market/regional-comparison
      if (method === 'GET' && url.pathname === '/api/v1/market/regional-comparison') {
        try {
          const commodityCode = url.searchParams.get('commodityCode');
          if (!commodityCode) {
            return sendJson(400, { success: false, error: 'Missing required query param: commodityCode' });
          }
          const regionParam = url.searchParams.get('regionCodes');
          const regionCodes = regionParam ? regionParam.split(',').map(s => s.trim()).filter(Boolean) : [];
          const comparison = marketReadinessService.compareRegionalMarkets(commodityCode, regionCodes);
          return sendJson(200, { success: true, comparison });
        } catch (err: any) {
          return sendJson(400, { success: false, error: err.message });
        }
      }

      // 404 Route Not Found — render HTML 404 recovery page for browser HTML requests, JSON for API/clients
      if (!url.pathname.startsWith('/api/') && req.headers.accept?.includes('text/html')) {
        const token = getSessionToken();
        const ctx = token ? authService.getAuthContext(token) : undefined;
        return sendHtml(
          404,
          renderNotFoundPage({
            requestedPath: url.pathname,
            user: ctx
              ? {
                  partyId: ctx.party.partyId,
                  fullName: `${ctx.user.firstName} ${ctx.user.lastName}`,
                  email: ctx.user.email,
                  roles: ctx.roles,
                  activeRole: ctx.roles[0]
                }
              : undefined
          })
        );
      }

      return sendJson(404, { error: 'Route not found' });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Internal Server Error';
      return sendJson(400, { success: false, error: errorMsg });
    }
  });
}
