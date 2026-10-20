import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { AuthService } from '../src/services/auth-service.ts';
import type { Party } from '../src/types/entities.ts';
import type { UserAccount } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module — Comprehensive Multi-Account Wallet Funding (>= ₦500)', () => {
  let server: http.Server;
  let baseUrl: string;
  let repo: MatipRepository;
  let authService: AuthService;

  // Test Entities
  let personalParty: Party;
  let personalUser: UserAccount;
  let personalToken: string;

  let vendorParty: Party;
  let vendorUser: UserAccount;
  let vendorToken: string;

  let orgParty: Party;
  let orgUser: UserAccount;
  let orgToken: string;

  before(async () => {
    repo = new MatipRepository();
    authService = new AuthService(repo as any);

    // 1. Setup Personal User (Buyer)
    personalParty = {
      partyId: 'pty_buyer_fund_test',
      partyType: 'INDIVIDUAL',
      legalName: 'Chidi Okafor',
      tradeName: 'Chidi Retail',
      roles: ['BUYER'],
      contactEmail: 'chidi@example.com',
      contactPhone: '+2348031112233',
      countryCode: 'NG',
      stateProvince: 'Enugu',
      kycTier: 'TIER_2',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(personalParty);

    const pwdChidi = AuthService.hashPassword('ChidiPass123!');
    personalUser = {
      userId: 'usr_buyer_fund_test',
      partyId: personalParty.partyId,
      username: 'chidi_buyer',
      email: 'chidi@example.com',
      phoneNumber: '+2348031112233',
      passwordHash: pwdChidi.hash,
      passwordSalt: pwdChidi.salt,
      firstName: 'Chidi',
      lastName: 'Okafor',
      accountType: 'PERSONAL',
      assignedRole: 'BUYER',
      isEmailVerified: true,
      isPhoneVerified: true,
      status: 'ACTIVE',
      twoFactorEnabled: false,
      loginAttempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(personalUser);
    const personalSession = authService.createSessionForUser(personalUser.userId);
    personalToken = personalSession.token;

    // 2. Setup Vendor User
    vendorParty = {
      partyId: 'pty_vendor_fund_test',
      partyType: 'INDIVIDUAL',
      legalName: 'Amina Bello Farms',
      tradeName: 'Amina Agro Supplies',
      roles: ['SUPPLIER'],
      contactEmail: 'amina@example.com',
      contactPhone: '+2348041112244',
      countryCode: 'NG',
      stateProvince: 'Kaduna',
      kycTier: 'TIER_2',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(vendorParty);

    const pwdAmina = AuthService.hashPassword('AminaPass123!');
    vendorUser = {
      userId: 'usr_vendor_fund_test',
      partyId: vendorParty.partyId,
      username: 'amina_vendor',
      email: 'amina@example.com',
      phoneNumber: '+2348041112244',
      passwordHash: pwdAmina.hash,
      passwordSalt: pwdAmina.salt,
      firstName: 'Amina',
      lastName: 'Bello',
      accountType: 'VENDOR',
      assignedRole: 'SUPPLIER',
      isEmailVerified: true,
      isPhoneVerified: true,
      status: 'ACTIVE',
      twoFactorEnabled: false,
      loginAttempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(vendorUser);
    const vendorSession = authService.createSessionForUser(vendorUser.userId);
    vendorToken = vendorSession.token;

    // 3. Setup Organization User
    orgParty = {
      partyId: 'pty_org_fund_test',
      partyType: 'ORGANIZATION',
      legalName: 'Apex Agritech Cooperatives Ltd',
      tradeName: 'Apex Agro Org',
      roles: ['ORGANIZATION_ADMIN', 'AGGREGATOR'],
      contactEmail: 'admin@apexagro.ng',
      contactPhone: '+2348051112255',
      countryCode: 'NG',
      stateProvince: 'Abuja',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(orgParty);

    const pwdOrg = AuthService.hashPassword('ApexAdmin123!');
    orgUser = {
      userId: 'usr_org_fund_test',
      partyId: orgParty.partyId,
      username: 'apex_org_admin',
      email: 'admin@apexagro.ng',
      phoneNumber: '+2348051112255',
      passwordHash: pwdOrg.hash,
      passwordSalt: pwdOrg.salt,
      firstName: 'Apex',
      lastName: 'Admin',
      accountType: 'ORGANIZATION',
      assignedRole: 'ORGANIZATION_ADMIN',
      organizationId: orgParty.partyId,
      isEmailVerified: true,
      isPhoneVerified: true,
      status: 'ACTIVE',
      twoFactorEnabled: false,
      loginAttempts: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(orgUser);
    const orgSession = authService.createSessionForUser(orgUser.userId);
    orgToken = orgSession.token;

    // Start HTTP test server
    server = createServer(repo, 'pty_treasury');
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

  it('rejects deposit amounts under ₦500 with 400 Bad Request', async () => {
    // Test ₦100 deposit attempt
    const res100 = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${personalToken}`
      },
      body: JSON.stringify({
        amount: 100,
        paymentMethod: 'BANK_TRANSFER'
      })
    });
    assert.strictEqual(res100.status, 400);
    const body100 = await res100.json() as any;
    assert.match(body100.error, /Minimum deposit amount is ₦500/i);

    // Test ₦499 deposit attempt
    const res499 = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${vendorToken}`
      },
      body: JSON.stringify({
        amount: 499,
        paymentMethod: 'CARD'
      })
    });
    assert.strictEqual(res499.status, 400);
    const body499 = await res499.json() as any;
    assert.match(body499.error, /Minimum deposit amount is ₦500/i);

    // Test 0 or negative deposit attempt
    const res0 = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${orgToken}`
      },
      body: JSON.stringify({
        amount: -50,
        paymentMethod: 'USSD'
      })
    });
    assert.strictEqual(res0.status, 400);
  });

  it('allows Personal (Buyer) account to fund ₦500 via Bank Transfer', async () => {
    const res = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${personalToken}`
      },
      body: JSON.stringify({
        amount: 500,
        paymentMethod: 'BANK_TRANSFER'
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.status, 'SUCCEEDED');
    assert.strictEqual(body.wallet.partyId, personalParty.partyId);
    assert.strictEqual(body.wallet.availableBalance, 500);

    // Verify wallet ledger entry
    const ledger = repo.getWalletLedger(body.wallet.walletId);
    assert.ok(ledger.length >= 1);
    const entry = ledger.find(e => e.entryType === 'CREDIT' && e.amount === 500);
    assert.ok(entry, 'Credit ledger entry must exist for ₦500');
    assert.strictEqual(entry?.referenceType, 'PAYMENT_TOPUP');
  });

  it('allows Personal account to fund ₦1,500 via Debit Card', async () => {
    const res = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${personalToken}`
      },
      body: JSON.stringify({
        amount: 1500,
        paymentMethod: 'CARD'
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    // Previous balance was 500, now 500 + 1500 = 2000
    assert.strictEqual(body.wallet.availableBalance, 2000);
  });

  it('allows Vendor account to fund ₦2,500 via USSD', async () => {
    const res = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${vendorToken}`
      },
      body: JSON.stringify({
        amount: 2500,
        paymentMethod: 'USSD'
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.wallet.partyId, vendorParty.partyId);
    assert.strictEqual(body.wallet.availableBalance, 2500);
  });

  it('allows Vendor account to fund ₦10,000 via QR Code', async () => {
    const res = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${vendorToken}`
      },
      body: JSON.stringify({
        amount: 10000,
        paymentMethod: 'QR_CODE'
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    // Previous balance was 2500, now 2500 + 10000 = 12500
    assert.strictEqual(body.wallet.availableBalance, 12500);
  });

  it('allows Organization account to fund ₦50,000 via Corporate Bank Transfer', async () => {
    const res = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${orgToken}`
      },
      body: JSON.stringify({
        partyId: orgParty.partyId,
        amount: 50000,
        paymentMethod: 'BANK_TRANSFER'
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    assert.strictEqual(body.wallet.partyId, orgParty.partyId);
    assert.strictEqual(body.wallet.availableBalance, 50000);
  });

  it('allows Organization account to fund via route alias /api/v1/settlements/wallet/fund', async () => {
    const res = await fetch(`${baseUrl}/api/v1/settlements/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${orgToken}`
      },
      body: JSON.stringify({
        amount: 25000,
        paymentMethod: 'CARD'
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    // 50000 + 25000 = 75000
    assert.strictEqual(body.wallet.availableBalance, 75000);
  });

  it('allows user to fund arbitrary amount higher than ₦500 (e.g. ₦6,777)', async () => {
    const res = await fetch(`${baseUrl}/api/v1/wallet/fund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${personalToken}`
      },
      body: JSON.stringify({
        partyId: personalParty.partyId,
        amount: 6777,
        paymentMethod: 'CARD'
      })
    });
    assert.strictEqual(res.status, 201);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
    // Previous balance was 2000 (500 + 1500), now 2000 + 6777 = 8777
    assert.strictEqual(body.wallet.availableBalance, 8777);
  });

  it('sets a 4-digit transaction PIN successfully using account password', async () => {
    const res = await fetch(`${baseUrl}/api/v1/wallet/pin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${personalToken}`
      },
      body: JSON.stringify({
        pin: '4826',
        newPin: '4826',
        confirmPin: '4826',
        password: 'ChidiPass123!'
      })
    });
    assert.strictEqual(res.status, 200);
    const body = await res.json() as any;
    assert.strictEqual(body.success, true);
  });

  it('allows repeated or sequential digits (e.g. 1122, 1234, 6699) but enforces exactly 4 digits', async () => {
    // 6 digits rejected
    const res6 = await fetch(`${baseUrl}/api/v1/wallet/pin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${vendorToken}`
      },
      body: JSON.stringify({
        pin: '123456',
        confirmPin: '123456',
        password: 'AminaPass123!'
      })
    });
    assert.strictEqual(res6.status, 400);

    // 3 digits rejected
    const res3 = await fetch(`${baseUrl}/api/v1/wallet/pin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${vendorToken}`
      },
      body: JSON.stringify({
        pin: '123',
        confirmPin: '123',
        password: 'AminaPass123!'
      })
    });
    assert.strictEqual(res3.status, 400);

    // Sequential 4-digit PIN (1234) is allowed
    const resSeq = await fetch(`${baseUrl}/api/v1/wallet/pin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${vendorToken}`
      },
      body: JSON.stringify({
        pin: '1234',
        confirmPin: '1234',
        password: 'AminaPass123!'
      })
    });
    assert.strictEqual(resSeq.status, 200);

    // Repeated/pattern 4-digit PINs (1122, 6699, 1111) are allowed
    const res1122 = await fetch(`${baseUrl}/api/v1/wallet/pin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${vendorToken}`
      },
      body: JSON.stringify({
        pin: '1122',
        confirmPin: '1122',
        currentPin: '1234'
      })
    });
    assert.strictEqual(res1122.status, 200);

    const res6699 = await fetch(`${baseUrl}/api/v1/wallet/pin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cookie': `matip_session=${vendorToken}`
      },
      body: JSON.stringify({
        pin: '6699',
        confirmPin: '6699',
        currentPin: '1122'
      })
    });
    assert.strictEqual(res6699.status, 200);
  });
});

