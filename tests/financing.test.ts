/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 31 — Financing, Grants & Capital Access Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { FinancingService } from '../src/services/financing-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { Participant, Farm, Party } from '../src/types/entities.ts';

describe('MATIP Module 31 — Financing, Grants & Capital Access', () => {
  let repo: MatipRepository;
  let financingService: FinancingService;
  let authService: AuthService;
  let authzService: AuthorizationService;
  let server: http.Server;
  let baseUrl: string;

  // Test Actors
  let adminAuth: AuthContext;
  let financierAuth: AuthContext;
  let farmerAAuth: AuthContext;
  let farmerBAuth: AuthContext;
  let guestAuth: AuthContext;

  let adminToken: string;
  let financierToken: string;
  let farmerAToken: string;
  let farmerBToken: string;

  // Seeded entities for testing
  let testParticipantA: Participant;
  let testParticipantB: Participant;
  let testFarmA: Farm;

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    financingService = new FinancingService(repo, authzService);
    authService = new AuthService(repo);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Parties & Participants
    const partyA: Party = {
      partyId: 'pty_farmer_a_31',
      partyType: 'INDIVIDUAL',
      legalName: 'Ibrahim Garba',
      phoneNumber: '+2348011110031',
      kycTier: 'TIER_2_GOVT_ID',
      roles: ['FARMER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(partyA);

    testParticipantA = {
      participantId: 'part_farmer_a_31',
      partyId: partyA.partyId,
      participantType: 'FARMER',
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      kycTier: 'TIER_2_GOVT_ID',
      creditRating: 'GROWTH_B',
      financingReadinessScore: 70,
      primaryCrops: ['MAIZE', 'SOYBEANS'],
      specializedProfile: {},
      createdAt: now,
      updatedAt: now
    };
    repo.saveParticipant(testParticipantA);

    testFarmA = {
      farmId: 'farm_a_31',
      participantId: testParticipantA.participantId,
      farmName: 'Garba Maize Estate',
      operationalRelationship: 'OWNER',
      country: 'NG',
      stateProvince: 'Kano',
      lgaDistrict: 'Wudil',
      calculatedAreaHa: 4.5,
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      createdAt: now,
      updatedAt: now
    };
    repo.saveFarm(testFarmA);

    const partyB: Party = {
      partyId: 'pty_farmer_b_31',
      partyType: 'INDIVIDUAL',
      legalName: 'Chidi Okafor',
      phoneNumber: '+2348022220031',
      kycTier: 'TIER_1_BASIC',
      roles: ['FARMER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(partyB);

    testParticipantB = {
      participantId: 'part_farmer_b_31',
      partyId: partyB.partyId,
      participantType: 'FARMER',
      status: 'ACTIVE',
      verificationStatus: 'PARTIAL',
      kycTier: 'TIER_1_BASIC',
      creditRating: 'UNRATED',
      financingReadinessScore: 20,
      primaryCrops: ['CASSAVA'],
      specializedProfile: {},
      createdAt: now,
      updatedAt: now
    };
    repo.saveParticipant(testParticipantB);

    // 2. Users & Sessions
    const adminUser = repo.saveUser({
      userId: 'usr_admin_31',
      partyId: 'pty_admin_31',
      email: 'admin.31@madox.ng',
      passwordHash: 'hash_admin',
      firstName: 'Amina',
      lastName: 'Admin',
      phone: '+2348099990031',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['MADOX_ADMIN'],
      createdAt: now,
      updatedAt: now
    });

    const finUser = repo.saveUser({
      userId: 'usr_fin_31',
      partyId: 'pty_fin_31',
      email: 'financier.31@madox.ng',
      passwordHash: 'hash_fin',
      firstName: 'Bello',
      lastName: 'Treasury',
      phone: '+2348088880031',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FINANCIER'],
      createdAt: now,
      updatedAt: now
    });

    const farmerAUser = repo.saveUser({
      userId: 'usr_farmer_a_31',
      partyId: partyA.partyId,
      email: 'garba@kanofarmer.ng',
      passwordHash: 'hash_fa',
      firstName: 'Ibrahim',
      lastName: 'Garba',
      phone: partyA.phoneNumber,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FARMER'],
      createdAt: now,
      updatedAt: now
    });

    const farmerBUser = repo.saveUser({
      userId: 'usr_farmer_b_31',
      partyId: partyB.partyId,
      email: 'chidi@okafor.ng',
      passwordHash: 'hash_fb',
      firstName: 'Chidi',
      lastName: 'Okafor',
      phone: partyB.phoneNumber,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FARMER'],
      createdAt: now,
      updatedAt: now
    });

    adminToken = 'tok_admin_31';
    financierToken = 'tok_fin_31';
    farmerAToken = 'tok_farmer_a_31';
    farmerBToken = 'tok_farmer_b_31';

    repo.saveSession({ token: adminToken, userId: adminUser.userId, partyId: adminUser.partyId, roles: adminUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: financierToken, userId: finUser.userId, partyId: finUser.partyId, roles: finUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: farmerAToken, userId: farmerAUser.userId, partyId: farmerAUser.partyId, roles: farmerAUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });
    repo.saveSession({ token: farmerBToken, userId: farmerBUser.userId, partyId: farmerBUser.partyId, roles: farmerBUser.roles as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    adminAuth = authService.getAuthContext(adminToken)!;
    financierAuth = authService.getAuthContext(financierToken)!;
    farmerAAuth = authService.getAuthContext(farmerAToken)!;
    farmerBAuth = authService.getAuthContext(farmerBToken)!;

    // Start HTTP Server
    server = createServer(repo, 'pty_madox_treasury');
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  });

  // Helper HTTP Request
  const makeRequest = async (
    method: string,
    path: string,
    body?: any,
    headers: Record<string, string> = {}
  ): Promise<{ status: number; data: any; headers: http.IncomingHttpHeaders }> => {
    const url = new URL(path, baseUrl);
    return new Promise((resolve, reject) => {
      const reqHeaders: Record<string, string> = { ...headers };
      let payload = '';

      if (body) {
        payload = typeof body === 'string' ? body : JSON.stringify(body);
        if (!reqHeaders['Content-Type']) {
          reqHeaders['Content-Type'] = 'application/json';
        }
        reqHeaders['Content-Length'] = Buffer.byteLength(payload).toString();
      }

      const req = http.request(
        url,
        {
          method,
          headers: reqHeaders
        },
        (res) => {
          let chunks: Buffer[] = [];
          res.on('data', chunk => chunks.push(chunk));
          res.on('end', () => {
            const buffer = Buffer.concat(chunks);
            const str = buffer.toString('utf-8');
            let parsed = str;
            if (res.headers['content-type']?.includes('application/json')) {
              try {
                parsed = JSON.parse(str);
              } catch {
                // fallback
              }
            }
            resolve({
              status: res.statusCode || 500,
              data: parsed,
              headers: res.headers
            });
          });
        }
      );

      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  };

  // ============================================================
  // 1. OPPORTUNITY CREATION, VERIFICATION & PUBLICATION
  // ============================================================

  test('1. Opportunity Management: Admin creates draft opportunity and validates provider link', () => {
    const opp = financingService.createFinancingOpportunity({
      title: 'Kaduna Smallholder Grain Facility',
      description: 'Working capital for dry-season maize cultivation.',
      providerId: 'fprov_boa_01',
      opportunityType: 'WORKING_CAPITAL',
      targetParticipants: ['FARMER'],
      supportedLocations: ['Kaduna', 'Kano'],
      supportedCommodities: ['MAIZE'],
      minAmount: 300000,
      maxAmount: 2000000,
      currency: 'NGN',
      interestRatePct: 9.0,
      tenorMonthsMin: 6,
      tenorMonthsMax: 12,
      criteria: { minFarmHectares: 1.5, minFriScore: 55 },
      requiredDocuments: ['GOVT_ID', 'FARM_TITLE_OR_LEASE'],
      applicationOpeningDate: '2026-10-01T00:00:00Z',
      applicationClosingDate: '2026-12-31T23:59:59Z',
      termsAndConditions: 'Off-take contract required.'
    }, adminAuth);

    assert.ok(opp.opportunityId);
    assert.strictEqual(opp.status, 'DRAFT');
    assert.strictEqual(opp.verificationStatus, 'UNVERIFIED');
    assert.strictEqual(opp.providerId, 'fprov_boa_01');
  });

  test('2. Opportunity Publishing: Fails to publish opportunity from unverified provider', () => {
    const unverifiedOpp = financingService.createFinancingOpportunity({
      title: 'Unverified Fund Scheme',
      description: 'Experimental loan.',
      providerId: 'fprov_sahel_04', // PENDING_VERIFICATION provider
      opportunityType: 'LOAN',
      targetParticipants: ['FARMER'],
      supportedLocations: ['Kano'],
      supportedCommodities: ['MAIZE'],
      minAmount: 100000,
      maxAmount: 500000,
      applicationOpeningDate: '2026-10-01T00:00:00Z',
      applicationClosingDate: '2026-12-31T23:59:59Z',
      termsAndConditions: 'Draft.'
    }, adminAuth);

    assert.throws(
      () => financingService.publishFinancingOpportunity(unverifiedOpp.opportunityId, adminAuth),
      /Cannot publish opportunity from unverified funding provider/
    );
  });

  test('3. Provider Verification: Admin verifies provider, enabling opportunity publication', () => {
    const verifiedProv = financingService.verifyFundingProvider(
      'fprov_sahel_04',
      'VERIFIED',
      adminAuth,
      'Compliance and legal verification passed.'
    );
    assert.strictEqual(verifiedProv.verificationStatus, 'VERIFIED');
    assert.strictEqual(verifiedProv.verifiedByUserId, adminAuth.user.userId);

    // Now publishing works
    const opp = financingService.createFinancingOpportunity({
      title: 'Sahel Verified Millet Credit',
      description: 'Concessionary credit.',
      providerId: 'fprov_sahel_04',
      opportunityType: 'LOAN',
      targetParticipants: ['FARMER'],
      supportedLocations: ['Kano'],
      supportedCommodities: ['MILLET'],
      minAmount: 200000,
      maxAmount: 1000000,
      applicationOpeningDate: '2026-10-01T00:00:00Z',
      applicationClosingDate: '2026-12-31T23:59:59Z',
      termsAndConditions: 'Standard.'
    }, adminAuth);

    const published = financingService.publishFinancingOpportunity(opp.opportunityId, adminAuth);
    assert.strictEqual(published.status, 'PUBLISHED');
    assert.strictEqual(published.verificationStatus, 'VERIFIED');
  });

  // ============================================================
  // 2. FINANCING-READINESS PROFILING & DATA SUFFICIENCY
  // ============================================================

  test('4. Readiness Profile: Participant with farms and KYC gets SUFFICIENT data and valid FRI score', () => {
    const profile = financingService.getFinancingReadinessProfile(testParticipantA.participantId, farmerAAuth);

    assert.strictEqual(profile.participantId, testParticipantA.participantId);
    assert.strictEqual(profile.dataSufficiency, 'SUFFICIENT');
    assert.ok(profile.overallReadinessScore >= 50);
    assert.ok(profile.totalHectares === 4.5);
    assert.ok(profile.factors.length === 5);
    assert.ok(profile.disclaimer.includes('algorithmic diagnostic'));
  });

  test('5. Readiness Profile: Participant with no farm polygons returns INSUFFICIENT_DATA and unrated risk', () => {
    const profile = financingService.getFinancingReadinessProfile(testParticipantB.participantId, farmerBAuth);

    assert.strictEqual(profile.participantId, testParticipantB.participantId);
    assert.strictEqual(profile.dataSufficiency, 'INSUFFICIENT_DATA');
    assert.strictEqual(profile.riskRating, 'UNRATED');
    assert.strictEqual(profile.overallReadinessScore, 20.0);
    assert.strictEqual(profile.creditCapacityCeilingEstimate, 0);
    assert.ok(profile.recommendations.some(r => r.includes('farm land boundaries')));
  });

  // ============================================================
  // 3. ELIGIBILITY ASSESSMENT ENGINE
  // ============================================================

  test('6. Eligibility Assessment: Evaluates criteria and returns ELIGIBLE for matching farmer', () => {
    const result = financingService.assessOpportunityEligibility('fop_kano_maize_01', testParticipantA.participantId, farmerAAuth);

    assert.strictEqual(result.status, 'ELIGIBLE');
    assert.strictEqual(result.opportunityId, 'fop_kano_maize_01');
    assert.ok(result.ruleEvaluations.length >= 4);

    const geoRule = result.ruleEvaluations.find(r => r.ruleCode === 'RULE_GEO_LOCATION');
    assert.ok(geoRule);
    assert.strictEqual(geoRule.status, 'PASSED');

    const scaleRule = result.ruleEvaluations.find(r => r.ruleCode === 'RULE_FARM_SCALE');
    assert.ok(scaleRule);
    assert.strictEqual(scaleRule.status, 'PASSED');
  });

  test('7. Eligibility Assessment: Returns INELIGIBLE when location or crop mismatch occurs', () => {
    // Participant B has no Kano farm and grows Cassava (not Maize/Soybeans)
    const result = financingService.assessOpportunityEligibility('fop_kano_maize_01', testParticipantB.participantId, farmerBAuth);

    assert.strictEqual(result.status, 'INELIGIBLE');
    const cropRule = result.ruleEvaluations.find(r => r.ruleCode === 'RULE_COMMODITY');
    assert.ok(cropRule);
    assert.strictEqual(cropRule.status, 'FAILED');
    assert.ok(result.missingRequirements.length > 0);
  });

  // ============================================================
  // 4. APPLICATION SUBMISSION & LIFECYCLE
  // ============================================================

  test('8. Application Draft: Participant creates application draft with snapshot', () => {
    const draft = financingService.createApplicationDraft({
      opportunityId: 'fop_kano_maize_01',
      participantId: testParticipantA.participantId,
      requestedAmount: 1200000,
      currency: 'NGN',
      purpose: 'Procurement of certified hybrid seed bags and organic fertilizer.',
      tenorMonths: 8
    }, farmerAAuth);

    assert.ok(draft.applicationId);
    assert.strictEqual(draft.status, 'DRAFT');
    assert.strictEqual(draft.requestedAmount, 1200000);
    assert.strictEqual(draft.readinessSnapshot.hectares, 4.5);
    assert.strictEqual(draft.timeline[0].event, 'APPLICATION_DRAFTED');
  });

  test('9. Application Submission: Submits complete application and transitions status', () => {
    const draft = financingService.createApplicationDraft({
      opportunityId: 'fop_climate_soy_02',
      participantId: testParticipantA.participantId,
      requestedAmount: 500000,
      currency: 'NGN',
      purpose: 'Smallholder certified soybean seed inoculation program.'
    }, farmerAAuth);

    const submitted = financingService.submitApplication(draft.applicationId, farmerAAuth);
    assert.strictEqual(submitted.status, 'SUBMITTED');
    assert.ok(submitted.submittedAt);
    assert.ok(submitted.timeline.some(t => t.event === 'APPLICATION_SUBMITTED'));
  });

  test('10. Duplicate Protection: Rejects duplicate active submission for same opportunity', () => {
    assert.throws(
      () => financingService.createApplicationDraft({
        opportunityId: 'fop_climate_soy_02', // Already submitted in test 9
        participantId: testParticipantA.participantId,
        requestedAmount: 400000,
        purpose: 'Duplicate attempt for same grant program.'
      }, farmerAAuth),
      /Duplicate submission blocked/
    );
  });

  test('11. Reviewer Workflow: Request additional info and applicant response', () => {
    // 1. Create and submit an application
    const app = financingService.createApplicationDraft({
      opportunityId: 'fop_solar_irrigation_03',
      participantId: testParticipantA.participantId,
      requestedAmount: 2500000,
      purpose: 'Solar drip irrigation equipment installation for dry-season farming.',
      submitDirectly: true
    }, farmerAAuth);

    // 2. Reviewer requests additional details
    const withReq = financingService.requestAdditionalInformation(
      app.applicationId,
      'Please upload recent water source hydrology clearance certificate.',
      adminAuth
    );
    assert.strictEqual(withReq.status, 'ADDITIONAL_INFO_REQUESTED');
    assert.strictEqual(withReq.infoRequests.length, 1);
    assert.strictEqual(withReq.infoRequests[0].message, 'Please upload recent water source hydrology clearance certificate.');

    // 3. Applicant responds
    const answered = financingService.respondToAdditionalInformation(
      app.applicationId,
      withReq.infoRequests[0].requestId,
      'Uploaded hydrology clearance ref #HYD-2026-99.',
      farmerAAuth
    );
    assert.strictEqual(answered.status, 'UNDER_INITIAL_REVIEW');
    assert.strictEqual(answered.infoRequests[0].response, 'Uploaded hydrology clearance ref #HYD-2026-99.');
  });

  // ============================================================
  // 5. DECISIONS, DISBURSEMENTS & SECURITY ISOLATION
  // ============================================================

  test('12. Funding Decisions: Authorized financier approves application with terms', () => {
    const underReview = repo.listFinancingApplications().find(a => a.status === 'UNDER_INITIAL_REVIEW')!;
    assert.ok(underReview);

    const decided = financingService.recordFundingDecision(underReview.applicationId, {
      decision: 'APPROVED',
      approvedAmount: 3000000,
      currency: 'NGN',
      interestRatePct: 7.5,
      tenorMonths: 24,
      termsAndConditions: 'Equipment hypothecated until full settlement.',
      providerReference: 'BOA-TX-9901'
    }, financierAuth);

    assert.strictEqual(decided.status, 'APPROVED');
    assert.ok(decided.fundingDecision);
    assert.strictEqual(decided.fundingDecision.decision, 'APPROVED');
    assert.strictEqual(decided.fundingDecision.approvedAmount, 3000000);
    assert.strictEqual(decided.fundingDecision.decidedByUserId, financierAuth.user.userId);
  });

  test('13. Disbursements: Records confirmed disbursement on approved application', () => {
    // Retrieve approved application from test 12
    const apps = repo.listFinancingApplications().filter(a => a.status === 'APPROVED');
    const approvedApp = apps[0];
    assert.ok(approvedApp);

    const withDisb = financingService.recordDisbursement(approvedApp.applicationId, {
      amount: 1500000,
      currency: 'NGN',
      disbursementMethod: 'BANK_TRANSFER',
      confirmDirectly: true,
      externalTransactionRef: 'NIP-DISB-998811'
    }, financierAuth);

    assert.strictEqual(withDisb.disbursements.length, 1);
    assert.strictEqual(withDisb.disbursements[0].status, 'CONFIRMED');
    assert.strictEqual(withDisb.disbursements[0].amount, 1500000);
    assert.strictEqual(withDisb.disbursements[0].externalTransactionRef, 'NIP-DISB-998811');
  });

  test('14. Disbursements: Rejects disbursement on unapproved application', () => {
    const draft = financingService.createApplicationDraft({
      opportunityId: 'fop_kano_maize_01',
      participantId: testParticipantA.participantId,
      requestedAmount: 1000000,
      purpose: 'Unapproved draft disbursement test.'
    }, adminAuth);

    assert.throws(
      () => financingService.recordDisbursement(draft.applicationId, {
        amount: 500000,
        disbursementMethod: 'BANK_TRANSFER'
      }, financierAuth),
      /Disbursements can only be recorded for approved applications/
    );
  });

  test('15. Security & Tenant Isolation: Farmer B cannot view Farmer A applications', () => {
    const farmerAApps = repo.listFinancingApplications().filter(a => a.partyId === testParticipantA.partyId);
    const targetAppId = farmerAApps[0].applicationId;

    assert.throws(
      () => financingService.getApplicationById(targetAppId, farmerBAuth),
      /Access Denied/
    );
  });

  test('16. Security & Credential Masking: Non-reviewer sees masked internal notes', () => {
    const app = repo.listFinancingApplications().find(a => a.partyId === testParticipantA.partyId)!;
    // Privileged admin sees notes
    const adminView = financingService.getApplicationById(app.applicationId, adminAuth);
    // Farmer viewing own application does NOT see internalReviewNotes
    const farmerView = financingService.getApplicationById(app.applicationId, farmerAAuth);

    assert.strictEqual(farmerView.internalReviewNotes, '');
  });

  test('17. Portfolio Analytics: Accurately calculates requested vs approved vs disbursed', () => {
    const analytics = financingService.getFinancingAnalytics(adminAuth);

    assert.ok(analytics.totalOpportunities >= 3);
    assert.ok(analytics.totalApplications >= 3);
    assert.ok(analytics.totalRequestedFunding > 0);
    assert.ok(analytics.totalApprovedFunding > 0);
    assert.ok(analytics.totalConfirmedDisbursed > 0);
    assert.ok(analytics.approvalRatePct >= 0 && analytics.approvalRatePct <= 100);
    assert.strictEqual(analytics.currency, 'NGN');
  });

  // ============================================================
  // 6. REST API ENDPOINTS
  // ============================================================

  test('18. REST API: GET /api/v1/financing/opportunities returns JSON opportunities list', async () => {
    const res = await makeRequest('GET', '/api/v1/financing/opportunities', undefined, {
      Authorization: `Bearer ${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.opportunities));
    assert.ok(res.data.opportunities.length >= 3);
  });

  test('19. REST API: GET /api/v1/financing/opportunities/:id returns single opportunity', async () => {
    const res = await makeRequest('GET', '/api/v1/financing/opportunities/fop_kano_maize_01', undefined, {
      Authorization: `Bearer ${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.opportunity.opportunityId, 'fop_kano_maize_01');
  });

  test('20. REST API: GET /api/v1/financing/providers returns funding providers', async () => {
    const res = await makeRequest('GET', '/api/v1/financing/providers', undefined, {
      Authorization: `Bearer ${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(Array.isArray(res.data.providers));
  });

  test('21. REST API: GET /api/v1/financing/readiness/:participantId returns readiness profile', async () => {
    const res = await makeRequest('GET', `/api/v1/financing/readiness/${testParticipantA.participantId}`, undefined, {
      Authorization: `Bearer ${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.profile.participantId, testParticipantA.participantId);
    assert.ok(res.data.profile.overallReadinessScore >= 0);
  });

  test('22. REST API: POST /api/v1/financing/assess-eligibility evaluates criteria', async () => {
    const res = await makeRequest('POST', '/api/v1/financing/assess-eligibility', {
      opportunityId: 'fop_kano_maize_01',
      participantId: testParticipantA.participantId
    }, {
      Authorization: `Bearer ${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.assessment.status, 'ELIGIBLE');
  });

  test('23. REST API: POST /api/v1/financing/applications creates application', async () => {
    const res = await makeRequest('POST', '/api/v1/financing/applications', {
      opportunityId: 'fop_kano_maize_01',
      participantId: testParticipantB.participantId,
      requestedAmount: 750000,
      currency: 'NGN',
      purpose: 'Cassava intercropping working capital facility.',
      submitDirectly: false
    }, {
      Authorization: `Bearer ${farmerBToken}`
    });

    assert.strictEqual(res.status, 201);
    assert.strictEqual(res.data.success, true);
    assert.strictEqual(res.data.application.status, 'DRAFT');
  });

  test('24. REST API: GET /api/v1/financing/analytics returns portfolio KPIs', async () => {
    const res = await makeRequest('GET', '/api/v1/financing/analytics', undefined, {
      Authorization: `Bearer ${adminToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.success, true);
    assert.ok(res.data.analytics.totalOpportunities > 0);
    assert.ok(res.data.analytics.totalRequestedFunding > 0);
  });

  test('25. REST API Security: Rejects unauthorized request without token with 401', async () => {
    const res = await makeRequest('GET', '/api/v1/financing/analytics');
    assert.strictEqual(res.status, 401);
  });

  // ============================================================
  // 7. HTML UI VIEWS
  // ============================================================

  test('26. HTML Views: GET /financing renders Capital Access Hub', async () => {
    const res = await makeRequest('GET', '/financing', undefined, {
      Cookie: `matip_session=${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.data.includes('Financing, Grants & Capital Access Hub'));
    assert.ok(res.data.includes('Explore Opportunities'));
    assert.ok(res.data.includes('Readiness Dossier (FRI)'));
  });

  test('27. HTML Views: GET /financing/opportunities renders Opportunities Catalog', async () => {
    const res = await makeRequest('GET', '/financing/opportunities', undefined, {
      Cookie: `matip_session=${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.data.includes('Financing & Grants Opportunities Catalog'));
    assert.ok(res.data.includes('Kano Commercial Grain Cluster'));
  });

  test('28. HTML Views: GET /financing/opportunities/:id renders Facility Detail & Eligibility Drawer', async () => {
    const res = await makeRequest('GET', '/financing/opportunities/fop_kano_maize_01', undefined, {
      Cookie: `matip_session=${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.data.includes('Bank of Agriculture'));
    assert.ok(res.data.includes('Apply for this Facility'));
  });

  test('29. HTML Views: GET /financing/readiness renders Financing Readiness Dossier (FRI)', async () => {
    const res = await makeRequest('GET', '/financing/readiness', undefined, {
      Cookie: `matip_session=${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.data.includes('Financing Readiness Dossier (FRI)'));
    assert.ok(res.data.includes('Readiness Factor Diagnostic Breakdown'));
  });

  test('30. HTML Views: GET /financing/applications renders Applications Register', async () => {
    const res = await makeRequest('GET', '/financing/applications', undefined, {
      Cookie: `matip_session=${farmerAToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.data.includes('Financing & Grants Applications Register'));
    assert.ok(res.data.includes('Application Submissions Pipeline'));
  });

  test('31. HTML Views: GET /financing/analytics renders Portfolio Analytics Dashboard', async () => {
    const res = await makeRequest('GET', '/financing/analytics', undefined, {
      Cookie: `matip_session=${adminToken}`
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.data.includes('Portfolio Analytics'));
    assert.ok(res.data.includes('Total Capital Requested'));
  });

  test('32. HTML Views: Unauthenticated request redirects to /login', async () => {
    const res = await makeRequest('GET', '/financing');
    assert.strictEqual(res.status, 302);
    assert.ok(res.headers.location?.includes('/login'));
  });
});
