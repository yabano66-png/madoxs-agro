/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Native REST API Server
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Exposes core platform endpoints using built-in node:http.
 */

import http from 'node:http';
import { MatipRepository } from '../database/in-memory-store.ts';
import { ProcurementService } from '../services/procurement-service.ts';
import { FinancingService } from '../services/financing-service.ts';

export function createServer(repo: MatipRepository, platformTreasuryPartyId: string): http.Server {
  const procurementService = new ProcurementService(repo, platformTreasuryPartyId);
  const financingService = new FinancingService(repo);

  return http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const method = req.method;

    const sendJson = (status: number, data: unknown) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };

    try {
      // 1. Health & Audit Status
      if (method === 'GET' && url.pathname === '/api/v1/health') {
        return sendJson(200, {
          status: 'UP',
          platform: 'MATIP',
          version: '1.0.0',
          auditJournalBlocks: repo.getAuditJournalLength(),
          auditIntegrity: repo.verifyAuditJournalIntegrity()
        });
      }

      // 2. Submit Procurement Ticket
      if (method === 'POST' && url.pathname === '/api/v1/procurement/tickets') {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
        }
        const payload = JSON.parse(body || '{}');

        const ticket = procurementService.createAndCommitTicket(payload);
        return sendJson(201, {
          success: true,
          ticket
        });
      }

      // 3. Execute Multi-Party Settlement
      if (method === 'POST' && url.pathname === '/api/v1/settlement/execute') {
        let body = '';
        for await (const chunk of req) {
          body += chunk;
        }
        const payload = JSON.parse(body || '{}');

        const result = procurementService.executeTicketSettlement(payload);
        return sendJson(200, {
          success: true,
          ticket: result.ticket,
          transaction: result.transaction
        });
      }

      // 4. Get Financing-Readiness Profile (FRI)
      if (method === 'GET' && url.pathname.startsWith('/api/v1/financing/readiness/')) {
        const partyId = url.pathname.split('/').pop();
        if (!partyId) return sendJson(400, { error: 'partyId required' });

        const profile = financingService.generatePartyCreditProfile(partyId);
        return sendJson(200, {
          success: true,
          profile
        });
      }

      // 5. Get Intelligence Insights for Party
      if (method === 'GET' && url.pathname.startsWith('/api/v1/intelligence/insights/')) {
        const partyId = url.pathname.split('/').pop();
        if (!partyId) return sendJson(400, { error: 'partyId required' });

        const insights = repo.getInsightsForParty(partyId);
        return sendJson(200, {
          success: true,
          partyId,
          insights
        });
      }

      // 404 Route Not Found
      return sendJson(404, { error: 'Route not found' });
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Internal Server Error';
      return sendJson(400, { success: false, error: errorMsg });
    }
  });
}
