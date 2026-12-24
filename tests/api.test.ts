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
  const adminToken = 'tok_api_admin_wh';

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

    // Seed an authenticated platform administrator session for protected endpoints.
    repo.saveUser({
      userId: 'usr_api_wh_admin',
      personId: 'per_wh_admin',
      partyId: treasuryId,
      email: 'admin.wh@madox.com',
      passwordHash: 'hash',
      isActive: true,
      roles: ['MADOX_ADMIN'],
      accountStatus: 'ACTIVE',
      isEmailVerified: true,
      isPhoneVerified: true,
      createdAt: new Date().toISOString()
    } as any);
    repo.saveSession({
      token: adminToken,
      userId: 'usr_api_wh_admin',
      partyId: treasuryId,
      roles: ['MADOX_ADMIN'],
      createdAt: new Date().toISOString(),
      lastActivityAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 86400000).toISOString()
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
    const unauthenticatedRes = await fetch(`${baseUrl}/api/v1/procurement/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.strictEqual(unauthenticatedRes.status, 401);

    const res = await fetch(`${baseUrl}/api/v1/procurement/tickets`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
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

  it('Module 22 — Warehouse API endpoints should create facility, receive goods, and report inventory', async () => {
    // 1. POST /api/v1/warehouses
    const createWhRes = await fetch(`${baseUrl}/api/v1/warehouses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        warehouseCode: 'WH-API-01',
        warehouseName: 'Abuja Central Terminal',
        totalCapacityMt: 2000,
        stateProvince: 'FCT',
        lgaDistrict: 'Municipal'
      })
    });
    assert.strictEqual(createWhRes.status, 201);
    const whData = await createWhRes.json() as any;
    assert.strictEqual(whData.success, true);
    const whId = whData.warehouse.warehouseId;

    // 2. GET /api/v1/warehouses
    const listWhRes = await fetch(`${baseUrl}/api/v1/warehouses`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(listWhRes.status, 200);
    const listWhData = await listWhRes.json() as any;
    assert.ok(listWhData.warehouses.length > 0);

    // 3. Seed lot for receiving
    const lotId = 'lot_api_wh_001';
    repo.saveCommodityLot({
      lotId,
      lotCode: 'LOT-API-001',
      commodityCode: 'MAIZE',
      initialWeightKg: 50000,
      currentAvailableWeightKg: 50000,
      qualityGrade: 'GRADE_A',
      lotStatus: 'RECEIVED',
      createdAt: new Date().toISOString()
    } as any);

    // 4. POST /api/v1/warehouses/receiving
    const recvRes = await fetch(`${baseUrl}/api/v1/warehouses/receiving`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        warehouseId: whId,
        lotId,
        commodityCode: 'MAIZE',
        sourceType: 'PROCUREMENT',
        sourceReferenceId: 'PO-API-100',
        ownerPartyId: treasuryId,
        expectedQuantityKg: 10000,
        receivedQuantityKg: 10000,
        acceptedQuantityKg: 10000,
        idempotencyKey: 'rcv_api_idemp_01'
      })
    });
    assert.strictEqual(recvRes.status, 201);
    const recvData = await recvRes.json() as any;
    assert.strictEqual(recvData.success, true);
    assert.strictEqual(recvData.receiving.acceptedQuantityKg, 10000);

    // 5. GET /api/v1/warehouses/inventory
    const invRes = await fetch(`${baseUrl}/api/v1/warehouses/inventory?warehouseId=${whId}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(invRes.status, 200);
    const invData = await invRes.json() as any;
    assert.strictEqual(invData.success, true);
    assert.strictEqual(invData.positions[0].onHandKg, 10000);

    // 6. GET /warehouses HTML view
    const htmlRes = await fetch(`${baseUrl}/warehouses?warehouseId=${whId}`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    assert.strictEqual(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.ok(html.includes('Abuja Central Terminal'));
    assert.ok(html.includes('Total Physical On-Hand'));
  });

  it('Farmer Account registration and Farm Verification workflow', async () => {
    const farmerEmail = `farmer_${Date.now()}@example.com`;
    const farmerPhone = `+23480${Math.floor(10000000 + Math.random() * 90000000)}`;

    // 1. Register Farmer Account
    const regRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        firstName: 'Musa',
        lastName: 'Danladi',
        email: farmerEmail,
        phoneNumber: farmerPhone,
        password: 'Password123!',
        confirmPassword: 'Password123!',
        accountType: 'FARMER',
        country: 'Nigeria',
        state: 'Kaduna',
        address: 'Zaria Farm Settlement',
        termsAccepted: true
      })
    });
    assert.strictEqual(regRes.status, 201);
    const regData = await regRes.json() as any;
    assert.strictEqual(regData.success, true);
    assert.strictEqual(regData.user.accountType, 'FARMER');
    assert.strictEqual(regData.verificationRequired, true);
    assert.strictEqual(regData.devOtpCode, undefined, 'Registration must not leak the OTP code');
    assert.strictEqual((regData.user as any).passwordHash, undefined);
    assert.strictEqual((regData.user as any).salt, undefined);

    const farmerUid = regData.user.userId;
    // Read the legitimately dispatched OTP from the server-side repository in this test harness.
    const issuedOtp = repo.getActiveOtpForUser(farmerUid);
    assert.ok(issuedOtp, 'An active OTP should be dispatched on registration');
    const otpCode = issuedOtp.code;

    // A guessed demo OTP must be rejected and must not verify the account.
    const badOtpRes = await fetch(`${baseUrl}/api/v1/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: farmerUid, code: otpCode === '111111' ? '000000' : '111111' })
    });
    assert.notStrictEqual(badOtpRes.status, 200);

    // 2. Verify OTP
    const otpRes = await fetch(`${baseUrl}/api/v1/auth/verify-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: farmerUid, code: otpCode })
    });
    assert.strictEqual(otpRes.status, 200);
    const otpData = await otpRes.json() as any;
    assert.strictEqual(otpData.success, true);
    const farmerToken = otpData.session.token;
    assert.ok(otpData.session.roles.includes('FARMER'));
    assert.ok(otpData.session.roles.includes('BUYER'));

    // 3. GET /farm-verification HTML page
    const pageRes = await fetch(`${baseUrl}/farm-verification`, {
      headers: { 'Authorization': `Bearer ${farmerToken}` }
    });
    assert.strictEqual(pageRes.status, 200);
    const pageHtml = await pageRes.text();
    assert.ok(pageHtml.includes('Farm Verification'));
    assert.ok(pageHtml.includes('Farm Information'));
    assert.ok(pageHtml.includes('Capture Current Farm Location'));
    assert.ok(pageHtml.includes('Farmer Face Photograph'));

    // 4. POST /api/v1/farmer/verification
    const submitRes = await fetch(`${baseUrl}/api/v1/farmer/verification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${farmerToken}`
      },
      body: JSON.stringify({
        farmName: 'Danladi Grain Farms',
        farmType: 'Crop Farming',
        farmAddress: 'Km 5 Zaria Road',
        state: 'Kaduna',
        lga: 'Zaria',
        farmSize: 12.5,
        sizeUnit: 'HECTARES',
        cropsOrLivestock: 'Maize, Sorghum, Cowpea',
        gpsLocation: {
          latitude: 11.0855,
          longitude: 7.7199,
          accuracyMeters: 8,
          capturedAt: new Date().toISOString()
        }
      })
    });
    assert.strictEqual(submitRes.status, 200);
    const submitData = await submitRes.json() as any;
    assert.strictEqual(submitData.success, true);
    assert.strictEqual(submitData.record.status, 'SUBMITTED');
    assert.strictEqual(submitData.record.farmName, 'Danladi Grain Farms');
    const verifId = submitData.record.verificationId;

    // 5. GET /api/v1/farmer/verification
    const getRes = await fetch(`${baseUrl}/api/v1/farmer/verification`, {
      headers: { 'Authorization': `Bearer ${farmerToken}` }
    });
    assert.strictEqual(getRes.status, 200);
    const getData = await getRes.json() as any;
    assert.strictEqual(getData.success, true);
    assert.strictEqual(getData.record.verificationId, verifId);

    // 6. Admin Review: Approve verification (using authenticated platform administrator session)
    const reviewRes = await fetch(`${baseUrl}/api/v1/farmer/verification/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        verificationId: verifId,
        status: 'VERIFIED',
        reviewerFeedback: 'Land coordinates and crops verified by Kaduna field office.'
      })
    });
    assert.strictEqual(reviewRes.status, 200);
    const reviewData = await reviewRes.json() as any;
    assert.strictEqual(reviewData.success, true);
    assert.strictEqual(reviewData.record.status, 'VERIFIED');
  });
});
