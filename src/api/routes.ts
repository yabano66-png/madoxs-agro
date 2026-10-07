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
  renderResetPasswordPage,
  renderOnboardingPage,
  renderUnauthorizedPage,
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

    const setSessionCookie = (token: string, maxAgeSeconds: number = 7 * 24 * 3600) => {
      res.setHeader('Set-Cookie', `matip_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAgeSeconds}`);
    };

    const clearSessionCookie = () => {
      res.setHeader('Set-Cookie', `matip_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
    };

    try {
      // ==========================================
      // HTML WEB PAGES (SECTION 6, 7, 8 & MODULE 6)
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
      if (method === 'GET' && url.pathname === '/reset-password') {
        const token = url.searchParams.get('token') || '';
        return sendHtml(200, renderResetPasswordPage({ token }));
      }
      if (method === 'GET' && url.pathname === '/unauthorized') {
        const session = getAuthSession();
        const userRole = session ? session.roles[0] : 'GUEST';
        return sendHtml(403, renderUnauthorizedPage({ userRole }));
      }
      if (method === 'GET' && url.pathname === '/onboarding') {
        const session = getAuthSession();
        if (!session) {
          res.writeHead(302, { Location: `/login?returnUrl=${encodeURIComponent('/onboarding')}` });
          return res.end();
        }
        return sendHtml(200, renderOnboardingPage());
      }
      if (method === 'GET' && url.pathname === '/profile') {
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
        const profile = profileService.getUserProfile(user.userId);
        return sendHtml(200, renderProfilePage(profile));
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
        const role = url.searchParams.get('role') as any || session.roles[0];
        const dashboard = dashboardService.getDashboard(user.userId, role);
        return sendHtml(200, renderDashboardPage(dashboard));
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
        const partyId = user.partyId || 'pty_default';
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
            fullName: `${user.firstName} ${user.lastName}`,
            partyId
          }
        }));
      }
      if (method === 'GET' && url.pathname === '/admin') {
        const session = getAuthSession();
        if (!session) {
          res.writeHead(302, { Location: `/login?returnUrl=/admin` });
          return res.end();
        }
        if (!session.roles.includes('MADOX_ADMIN')) {
          return sendHtml(403, renderUnauthorizedPage({ userRole: session.roles[0], requiredRoles: ['MADOX_ADMIN'] }));
        }
        const dashboard = dashboardService.getDashboard(session.userId, 'MADOX_ADMIN');
        return sendHtml(200, renderDashboardPage(dashboard));
      }
      if (method === 'GET' && url.pathname === '/finance') {
        const session = getAuthSession();
        if (!session) {
          res.writeHead(302, { Location: `/login?returnUrl=/finance` });
          return res.end();
        }
        if (!session.roles.includes('FINANCIER') && !session.roles.includes('MADOX_ADMIN')) {
          return sendHtml(403, renderUnauthorizedPage({ userRole: session.roles[0], requiredRoles: ['FINANCIER', 'MADOX_ADMIN'] }));
        }
        const dashboard = dashboardService.getDashboard(session.userId, 'FINANCIER');
        return sendHtml(200, renderDashboardPage(dashboard));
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
        const body = await readBody();
        const clientIp = (req.socket?.remoteAddress || req.headers['x-forwarded-for'] as string) || '127.0.0.1';
        const userAgent = req.headers['user-agent'] || 'Unknown';
        const result = await authService.login({
          email: body.email,
          password: body.password,
          rememberMe: !!body.rememberMe,
          returnUrl: body.returnUrl,
          ipAddress: clientIp,
          userAgent
        });
        const maxAge = result.session.rememberMe ? 7 * 24 * 3600 : 24 * 3600;
        setSessionCookie(result.session.token, maxAge);
        return sendJson(200, { success: true, ...result });
      }

      if (method === 'POST' && url.pathname === '/api/v1/auth/logout') {
        const token = getSessionToken();
        const success = token ? authService.logout(token) : false;
        clearSessionCookie();
        return sendJson(200, { success });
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
        return sendJson(200, { success: true, context });
      }

      if (method === 'GET' && url.pathname === '/api/v1/admin/overview') {
        const session = getAuthSession();
        if (!session) return sendJson(401, { error: 'Authentication required' });
        if (!session.roles.includes('MADOX_ADMIN')) {
          return sendJson(403, { error: 'Forbidden: MADOX_ADMIN role required' });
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
        return sendJson(200, {
          success: true,
          message: result.message,
          ...(result.resetToken ? { resetToken: result.resetToken, expiresAt: result.expiresAt } : {})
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
