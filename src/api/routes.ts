/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Native REST API & Web Server
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Exposes core platform endpoints and Web UI using built-in node:http.
 */

import http from 'node:http';
import { MatipRepository } from '../database/in-memory-store.ts';
import { ProcurementService } from '../services/procurement-service.ts';
import { FinancingService } from '../services/financing-service.ts';
import { AuthService } from '../services/auth-service.ts';
import { ProfileService } from '../services/profile-service.ts';
import { DashboardService } from '../services/dashboard-service.ts';
import {
  renderHomePage,
  renderRegisterPage,
  renderOtpPage,
  renderLoginPage,
  renderForgotPasswordPage,
  renderOnboardingPage,
  renderProfilePage,
  renderDashboardPage,
  renderWalletPage,
  getMadoxThemeCss
} from '../ui/pages.ts';

export function createServer(repo: MatipRepository, platformTreasuryPartyId: string): http.Server {
  const procurementService = new ProcurementService(repo, platformTreasuryPartyId);
  const financingService = new FinancingService(repo);
  const authService = new AuthService(repo);
  const profileService = new ProfileService(repo);
  const dashboardService = new DashboardService(repo);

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

    const readBody = async () => {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
      }
      return JSON.parse(body || '{}');
    };

    // Helper: resolve user from Authorization header
    const getAuthUser = () => {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
      const token = authHeader.substring(7);
      const session = authService.validateSession(token);
      if (!session) return undefined;
      return repo.getUser(session.userId);
    };

    try {
      // ==========================================
      // HTML WEB PAGES (SECTION 6, 7, 8)
      // ==========================================
      if (method === 'GET' && url.pathname === '/') {
        return sendHtml(200, renderHomePage());
      }
      if (method === 'GET' && url.pathname === '/register') {
        return sendHtml(200, renderRegisterPage());
      }
      if (method === 'GET' && url.pathname === '/verify-otp') {
        return sendHtml(200, renderOtpPage());
      }
      if (method === 'GET' && url.pathname === '/login') {
        return sendHtml(200, renderLoginPage());
      }
      if (method === 'GET' && url.pathname === '/forgot-password') {
        return sendHtml(200, renderForgotPasswordPage());
      }
      if (method === 'GET' && url.pathname === '/onboarding') {
        return sendHtml(200, renderOnboardingPage());
      }
      if (method === 'GET' && url.pathname === '/profile') {
        const user = getAuthUser();
        // If not authenticated via header, show first active user or sample profile
        const sampleUserId = user ? user.userId : (Array.from((repo as any).users.keys())[0] as string);
        if (sampleUserId) {
          const profile = profileService.getUserProfile(sampleUserId);
          return sendHtml(200, renderProfilePage(profile));
        }
        return sendHtml(200, renderLoginPage());
      }
      if (method === 'GET' && url.pathname === '/dashboard') {
        const user = getAuthUser();
        const sampleUserId = user ? user.userId : (Array.from((repo as any).users.keys())[0] as string);
        if (sampleUserId) {
          const dashboard = dashboardService.getDashboard(sampleUserId);
          return sendHtml(200, renderDashboardPage(dashboard));
        }
        return sendHtml(200, renderLoginPage());
      }
      if (method === 'GET' && url.pathname === '/wallet') {
        const user = getAuthUser();
        const sampleUserId = user ? user.userId : (Array.from((repo as any).users.keys())[0] as string);
        if (sampleUserId) {
          const u = repo.getUser(sampleUserId);
          const partyId = u ? u.partyId : 'pty_default';
          let wallet = repo.getWalletByPartyId(partyId);
          if (!wallet) {
            wallet = {
              walletId: `wlt_${partyId}`,
              partyId,
              currency: 'NGN',
              availableBalance: 1250000,
              escrowLockedBalance: 500000,
              isFrozen: false,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            };
            repo.saveWallet(wallet);
          }
          const ledger = repo.getWalletLedger(wallet.walletId);
          return sendHtml(200, renderWalletPage({
            wallet,
            ledgerEntries: ledger,
            user: {
              fullName: u ? `${u.firstName} ${u.lastName}` : 'Platform User',
              partyId
            }
          }));
        }
        return sendHtml(200, renderLoginPage());
      }
      if (method === 'GET' && url.pathname === '/assets/theme.css') {
        res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
        return res.end(getMadoxThemeCss());
      }

      // ==========================================
      // REST API: HEALTH & AUDIT
      // ==========================================
      if (method === 'GET' && url.pathname === '/api/v1/health') {
        return sendJson(200, {
          status: 'UP',
          platform: 'MATIP',
          version: '1.0.0',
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
        return sendJson(201, { success: true, ...result });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/verify-otp') {
        const { userId, code } = await readBody();
        const result = authService.verifyOtp(userId, code);
        return sendJson(200, result);
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/resend-otp') {
        const { userId, channel } = await readBody();
        const otp = await authService.resendOtp(userId, channel);
        return sendJson(200, { success: true, otpId: otp.otpId, resendAvailableAt: otp.resendAvailableAt });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/login') {
        const { email, password } = await readBody();
        const result = authService.login(email, password);
        return sendJson(200, { success: true, ...result });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/logout') {
        const authHeader = req.headers.authorization;
        const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : '';
        const success = authService.logout(token);
        return sendJson(200, { success });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/forgot-password') {
        const { identifier } = await readBody();
        const result = authService.requestPasswordReset(identifier);
        return sendJson(200, { success: true, ...result });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/reset-password') {
        const { token, newPassword, confirmPassword } = await readBody();
        const success = authService.resetPassword(token, newPassword, confirmPassword);
        return sendJson(200, { success });
      }

      if (method === 'PUT' && url.pathname === '/api/v1/auth/account-status') {
        const { adminPartyId, targetUserId, newStatus } = await readBody();
        const user = authService.updateAccountStatus(adminPartyId, targetUserId, newStatus);
        return sendJson(200, { success: true, user });
      }

      // ==========================================
      // REST API: ONBOARDING (MODULE 5)
      // ==========================================
      if (method === 'POST' && url.pathname === '/api/v1/onboarding/profile') {
        const body = await readBody();
        const userId = body.userId || getAuthUser()?.userId;
        if (!userId) return sendJson(400, { error: 'userId or Bearer token required' });
        const result = await authService.completeOnboardingProfile(userId, body);
        return sendJson(200, { success: true, ...result });
      }

      if (method === 'POST' && url.pathname === '/api/v1/onboarding/organization') {
        const body = await readBody();
        const userId = body.userId || getAuthUser()?.userId;
        if (!userId) return sendJson(400, { error: 'userId or Bearer token required' });
        const result = await authService.createOrganizationOnboarding(userId, body);
        return sendJson(201, { success: true, ...result });
      }

      if (method === 'POST' && url.pathname === '/api/v1/onboarding/invite') {
        const body = await readBody();
        const invitedByUserId = body.invitedByUserId || getAuthUser()?.userId;
        if (!invitedByUserId) return sendJson(400, { error: 'invitedByUserId or Bearer token required' });
        const invitation = await authService.createOrganizationInvitation(invitedByUserId, body);
        return sendJson(201, { success: true, invitation });
      }

      if (method === 'POST' && url.pathname === '/api/v1/onboarding/accept-invite') {
        const body = await readBody();
        const userId = body.userId || getAuthUser()?.userId;
        if (!userId) return sendJson(400, { error: 'userId or Bearer token required' });
        const result = await authService.acceptOrganizationInvitation(userId, body.token);
        return sendJson(200, { success: true, ...result });
      }

      // ==========================================
      // REST API: USER PROFILE (SECTION 7)
      // ==========================================
      if (method === 'GET' && url.pathname.startsWith('/api/v1/profile')) {
        const userId = url.searchParams.get('userId') || getAuthUser()?.userId;
        if (!userId) return sendJson(400, { error: 'userId or Bearer token required' });
        const profile = profileService.getUserProfile(userId);
        return sendJson(200, { success: true, profile });
      }

      if (method === 'PUT' && url.pathname.startsWith('/api/v1/profile')) {
        const body = await readBody();
        const userId = body.userId || getAuthUser()?.userId;
        if (!userId) return sendJson(400, { error: 'userId required' });
        const profile = profileService.updateProfile(userId, body);
        return sendJson(200, { success: true, profile });
      }

      if (method === 'POST' && url.pathname === '/api/v1/profile/change-password') {
        const { currentPassword, newPassword, userId: explicitUserId } = await readBody();
        const userId = explicitUserId || getAuthUser()?.userId;
        if (!userId) return sendJson(400, { error: 'userId required' });
        const success = profileService.changePassword(userId, currentPassword, newPassword);
        return sendJson(200, { success });
      }

      // ==========================================
      // REST API: DASHBOARD (SECTION 8)
      // ==========================================
      if (method === 'GET' && url.pathname === '/api/v1/dashboard') {
        const userId = url.searchParams.get('userId') || getAuthUser()?.userId;
        const role = url.searchParams.get('role') as any;
        if (!userId) return sendJson(400, { error: 'userId or Bearer token required' });
        const dashboard = dashboardService.getDashboard(userId, role);
        return sendJson(200, { success: true, dashboard });
      }

      // ==========================================
      // REST API: PROCUREMENT, SETTLEMENT, INTELLIGENCE
      // ==========================================
      if (method === 'POST' && url.pathname === '/api/v1/procurement/tickets') {
        const payload = await readBody();
        const ticket = procurementService.createAndCommitTicket(payload);
        return sendJson(201, { success: true, ticket });
      }

      if (method === 'POST' && url.pathname === '/api/v1/settlement/execute') {
        const payload = await readBody();
        const result = procurementService.executeTicketSettlement(payload);
        return sendJson(200, { success: true, ticket: result.ticket, transaction: result.transaction });
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/financing/readiness/')) {
        const partyId = url.pathname.split('/').pop();
        if (!partyId) return sendJson(400, { error: 'partyId required' });
        const profile = financingService.generatePartyCreditProfile(partyId);
        return sendJson(200, { success: true, profile });
      }

      if (method === 'GET' && url.pathname.startsWith('/api/v1/intelligence/insights/')) {
        const partyId = url.pathname.split('/').pop();
        if (!partyId) return sendJson(400, { error: 'partyId required' });
        const insights = repo.getInsightsForParty(partyId);
        return sendJson(200, { success: true, partyId, insights });
      }

      // 404 Route Not Found
      return sendJson(404, { error: 'Route not found' });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Internal Server Error';
      return sendJson(400, { success: false, error: errorMsg });
    }
  });
}
