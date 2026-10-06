import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';

describe('MATIP REST API Server Endpoints', () => {
  let server: http.Server;
  let baseUrl: string;
  const repo = new MatipRepository();
  const treasuryId = 'pty_treasury';
  const farmerId = 'pty_api_farmer';
  const aggId = 'pty_api_agg';

  before(async () => {
    // Seed parties
    repo.saveParty({
      partyId: treasuryId,
      partyType: 'ORGANIZATION',
      legalName: 'Madox Treasury',
      phoneNumber: '+2348000000001',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['MADOX_ADMIN'],
      settlementAccount: {
        channel: 'BANK_TRANSFER',
        accountNumber: '1111111111',
        bankOrNetworkCode: '058',
        accountName: 'Madox Treasury'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    repo.saveParty({
      partyId: farmerId,
      partyType: 'INDIVIDUAL',
      legalName: 'Aliyu Musa',
      phoneNumber: '+2348022222222',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['FARMER'],
      settlementAccount: {
        channel: 'MOBILE_MONEY',
        accountNumber: '08022222222',
        bankOrNetworkCode: 'MTN',
        accountName: 'Aliyu Musa'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    repo.saveParty({
      partyId: aggId,
      partyType: 'ORGANIZATION',
      legalName: 'Kano Aggregators',
      phoneNumber: '+2348033333334',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['AGGREGATOR'],
      settlementAccount: {
        channel: 'BANK_TRANSFER',
        accountNumber: '3333333333',
        bankOrNetworkCode: '033',
        accountName: 'Kano Aggregators'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    server = createServer(repo, treasuryId);
    await new Promise<void>((resolve) => {
      server.listen(0, () => {
        const address = server.address();
        if (address && typeof address === 'object') {
          baseUrl = `http://127.0.0.1:${address.port}`;
        }
        resolve();
      });
    });
  });

  after(() => {
    server.close();
  });

  it('GET /api/v1/health should report UP status and audit stats', async () => {
    const res = await fetch(`${baseUrl}/api/v1/health`);
    assert.strictEqual(res.status, 200);
    const data = await res.json() as { status: string; platform: string; auditIntegrity: boolean };
    assert.strictEqual(data.status, 'UP');
    assert.strictEqual(data.platform, 'MATIP');
    assert.strictEqual(data.auditIntegrity, true);
  });

  it('POST /api/v1/procurement/tickets should intake ticket and run ACE', async () => {
    const res = await fetch(`${baseUrl}/api/v1/procurement/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmerPartyId: farmerId,
        aggregatorPartyId: aggId,
        commodityCode: 'MAIZE',
        rawScaleGrossKg: 4200,
        rawScaleTareKg: 200,
        rawMoisturePct: 12.5,
        rawForeignMatterPct: 2.0,
        rawBaseUnitPrice: 450,
        capturedByPartyId: 'usr_agent_01',
        captureDeviceId: 'DEVICE_01'
      })
    });

    assert.strictEqual(res.status, 201);
    const data = await res.json() as { success: boolean; ticket: { calcNetWeightKg: number; calcTotalPayableValue: number } };
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.ticket.calcNetWeightKg, 4000);
    assert.strictEqual(data.ticket.calcTotalPayableValue, 1800000);
  });

  it('GET /api/v1/financing/readiness/:partyId should return FRI dossier', async () => {
    const res = await fetch(`${baseUrl}/api/v1/financing/readiness/${farmerId}`);
    assert.strictEqual(res.status, 200);
    const data = await res.json() as { success: boolean; profile: { compositeFriScore: number; riskCategory: string } };
    assert.strictEqual(data.success, true);
    assert.ok(data.profile.compositeFriScore > 0);
  });
});
