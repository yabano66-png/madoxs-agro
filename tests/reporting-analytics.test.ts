/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 34 — Reporting, Analytics & Intelligence Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { ReportingAnalyticsService } from '../src/services/reporting-analytics-service.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import { createServer } from '../src/api/routes.ts';

describe('MATIP Module 34 — Reporting, Analytics & Intelligence', () => {
  let repo: MatipRepository;
  let authService: AuthService;
  let reportingService: ReportingAnalyticsService;
  let server: http.Server;
  let baseUrl: string;

  // Session Tokens
  let adminToken: string;
  let pmToken: string;
  let coopToken: string;
  let farmerToken: string;
  let buyerToken: string;

  let adminPartyId: string;
  let pmPartyId: string;
  let coopPartyId: string;
  let farmerPartyId: string;

  before(async () => {
    repo = new MatipRepository();
    authService = new AuthService(repo);
    reportingService = new ReportingAnalyticsService(repo);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    adminPartyId = 'pty_admin_rep_34';
    pmPartyId = 'pty_pm_rep_34';
    coopPartyId = 'pty_coop_rep_34';
    farmerPartyId = 'pty_farmer_rep_34';
    const buyerPartyId = 'pty_buyer_rep_34';

    // 1. Setup Parties
    repo.saveParty({ partyId: adminPartyId, partyType: 'INDIVIDUAL', legalName: 'Dr. Madox Analytics Admin', roles: ['MADOX_ADMIN'], isActive: true, createdAt: now, updatedAt: now } as any);
    repo.saveParty({ partyId: pmPartyId, partyType: 'INDIVIDUAL', legalName: 'Amina Bello PM', roles: ['PROGRAMME_MANAGER'], isActive: true, createdAt: now, updatedAt: now } as any);
    repo.saveParty({ partyId: coopPartyId, partyType: 'ORGANIZATION', legalName: 'Kaduna Grain Farmers Cooperative', roles: ['COOPERATIVE'], isActive: true, createdAt: now, updatedAt: now } as any);
    repo.saveParty({ partyId: farmerPartyId, partyType: 'INDIVIDUAL', legalName: 'Ibrahim Danladi Farmer', roles: ['FARMER'], isActive: true, createdAt: now, updatedAt: now } as any);
    repo.saveParty({ partyId: buyerPartyId, partyType: 'INDIVIDUAL', legalName: 'Dangote Agro Mills Buyer', roles: ['BUYER'], isActive: true, createdAt: now, updatedAt: now } as any);

    // 2. Setup Organization & Membership for Coop
    repo.saveOrganization({ organizationId: 'org_coop_34', name: 'Kaduna Grain Farmers Cooperative', primaryContactPartyId: coopPartyId, isActive: true, createdAt: now, updatedAt: now } as any);
    repo.saveOrgMember({ membershipId: 'mem_coop_34', organizationId: 'org_coop_34', partyId: coopPartyId, roleInOrg: 'ADMIN', joinedAt: now } as any);
    repo.saveOrgMember({ membershipId: 'mem_farmer_34', organizationId: 'org_coop_34', partyId: farmerPartyId, roleInOrg: 'MEMBER', joinedAt: now } as any);

    // 3. Setup Users
    repo.saveUser({ userId: 'usr_admin_rep', partyId: adminPartyId, email: 'reporting.admin@madox.ng', firstName: 'Admin', lastName: 'Analytics', roles: ['MADOX_ADMIN'], accountStatus: 'ACTIVE', createdAt: now, updatedAt: now } as any);
    repo.saveUser({ userId: 'usr_pm_rep', partyId: pmPartyId, email: 'reporting.pm@madox.ng', firstName: 'Amina', lastName: 'Bello', roles: ['PROGRAMME_MANAGER'], accountStatus: 'ACTIVE', createdAt: now, updatedAt: now } as any);
    repo.saveUser({ userId: 'usr_coop_rep', partyId: coopPartyId, email: 'reporting.coop@madox.ng', firstName: 'Kaduna', lastName: 'Coop', roles: ['COOPERATIVE'], organizationId: 'org_coop_34', accountStatus: 'ACTIVE', createdAt: now, updatedAt: now } as any);
    repo.saveUser({ userId: 'usr_farmer_rep', partyId: farmerPartyId, email: 'reporting.farmer@madox.ng', firstName: 'Ibrahim', lastName: 'Danladi', roles: ['FARMER'], accountStatus: 'ACTIVE', createdAt: now, updatedAt: now } as any);
    repo.saveUser({ userId: 'usr_buyer_rep', partyId: buyerPartyId, email: 'reporting.buyer@madox.ng', firstName: 'Dangote', lastName: 'Buyer', roles: ['BUYER'], accountStatus: 'ACTIVE', createdAt: now, updatedAt: now } as any);

    // 4. Setup Sessions & Tokens
    adminToken = 'tok_admin_rep_34';
    repo.saveSession({ token: adminToken, userId: 'usr_admin_rep', partyId: adminPartyId, roles: ['MADOX_ADMIN'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    pmToken = 'tok_pm_rep_34';
    repo.saveSession({ token: pmToken, userId: 'usr_pm_rep', partyId: pmPartyId, roles: ['PROGRAMME_MANAGER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    coopToken = 'tok_coop_rep_34';
    repo.saveSession({ token: coopToken, userId: 'usr_coop_rep', partyId: coopPartyId, roles: ['COOPERATIVE'] as any, organizationId: 'org_coop_34', expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    farmerToken = 'tok_farmer_rep_34';
    repo.saveSession({ token: farmerToken, userId: 'usr_farmer_rep', partyId: farmerPartyId, roles: ['FARMER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    buyerToken = 'tok_buyer_rep_34';
    repo.saveSession({ token: buyerToken, userId: 'usr_buyer_rep', partyId: buyerPartyId, roles: ['BUYER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    // 5. Seed Participants
    repo.saveParticipant({
      participantId: 'par_farmer_rep_01',
      partyId: farmerPartyId,
      participantType: 'FARMER',
      kycTier: 'TIER_3_VERIFIED',
      kycStatus: 'VERIFIED',
      createdAt: now
    } as any);

    // Seed test farm & harvest for agricultural calculations
    repo.saveFarm({
      farmId: 'frm_test_yield_01',
      ownerPartyId: farmerPartyId,
      name: 'Danladi Maize Plantation',
      calculatedAreaHa: 10.0,
      declaredAreaHa: 10.0,
      verificationStatus: 'VERIFIED',
      primaryCropType: 'MAIZE',
      createdAt: now
    } as any);

    repo.saveHarvestEvent({
      harvestEventId: 'hrv_test_01',
      farmId: 'frm_test_yield_01',
      cropCycleId: 'cc_maize_01',
      harvestDate: now.substring(0, 10),
      recordedNetWeightKg: 38000, // 38 MT on 10 Ha = 3.8 MT/Ha
      recordedByPartyId: farmerPartyId,
      createdAt: now
    } as any);

    // Seed crop cycle
    repo.saveCropCycle({
      cropCycleId: 'cc_maize_01',
      farmId: 'frm_test_yield_01',
      commodityCode: 'MAIZE',
      cycleName: '2026 Wet Season Maize',
      startDate: now.substring(0, 10),
      status: 'HARVESTED',
      createdAt: now
    } as any);

    // Seed test warehouse
    repo.saveWarehouse({
      warehouseId: 'wh_test_rep_01',
      code: 'WH-KAD-01',
      name: 'Kaduna Central Grain Silo',
      operatorPartyId: coopPartyId,
      state: 'Kaduna',
      capacityMt: 5000,
      occupiedMt: 1200,
      quarantinedMt: 15,
      valuationNgn: 450000000,
      status: 'ACTIVE',
      createdAt: now
    } as any);

    // Seed test order
    repo.saveOrder({
      orderId: 'ord_test_report_01',
      orderNumber: 'ORD-2026-REP01',
      buyerPartyId: buyerPartyId,
      supplierPartyId: coopPartyId,
      status: 'DELIVERED',
      paymentStatus: 'PAID',
      totalAmount: 12500000,
      totalQuantity: 25,
      createdAt: now
    } as any);

    // Start HTTP Server
    server = createServer(repo, 'pty_platform_treasury');
    await new Promise<void>(resolve => {
      server.listen(0, () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });

  // ────────────────────────────────────────────────────────────
  // A. CALCULATION CORRECTNESS & AGRICULTURAL PERFORMANCE
  // ────────────────────────────────────────────────────────────

  describe('A. Calculation Correctness & Agricultural Performance (Phase 3)', () => {
    it('1. should calculate authoritative agricultural metrics with correct units and deterministic ACE yield', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const agri = reportingService.getAgriculturalPerformanceMetrics({}, adminAuth);

      assert.ok(agri.totalRegisteredParticipants > 0);
      assert.ok(agri.totalCultivatedAreaHa > 0);
      assert.ok(agri.totalHarvestWeightKg > 0);
      assert.strictEqual(agri.totalHarvestWeightMt, AutomaticCalculationEngine.round2(agri.totalHarvestWeightKg / 1000.0));
      assert.ok(agri.overallAverageYieldMtPerHa > 0);
      assert.strictEqual(agri.epistemicLevel, 'DERIVED_L1');
      assert.strictEqual(agri.dataSource, 'AUTHORITATIVE_VERIFIED_RECORDS');
      assert.strictEqual(agri.isComplete, true);
    });

    it('2. should accurately compute yield per hectare and production variance against regional baseline', () => {
      // 38,000 kg on 10 Ha = 3.80 MT/Ha
      const yieldPerHa = AutomaticCalculationEngine.calculateYieldPerHectare(38000, 10.0);
      assert.strictEqual(yieldPerHa, 3.80);

      // Expected on 10 Ha at 3.20 MT/Ha baseline = 32,000 kg
      const variancePct = AutomaticCalculationEngine.calculateProductionVariance(38000, 32000);
      assert.strictEqual(variancePct, 18.75); // (38000 - 32000) / 32000 * 100 = +18.75%
    });

    it('3. should generate crop-by-crop yield breakdown with quality grading distribution', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const agri = reportingService.getAgriculturalPerformanceMetrics({}, adminAuth);

      assert.ok(agri.crops.length > 0);
      const maize = agri.crops.find(c => c.commodityCode === 'MAIZE');
      assert.ok(maize);
      assert.strictEqual(maize.commodityCode, 'MAIZE');
      assert.ok(maize.cultivatedAreaHa >= 10.0);
      assert.ok(maize.totalHarvestMt >= 38.0);
      assert.ok(maize.gradeADistributionPct >= 0);
    });

    it('4. should handle zero-cultivation scope honestly without inventing figures', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const filtered = reportingService.getAgriculturalPerformanceMetrics({
        farmerId: 'pty_non_existent_farmer'
      }, adminAuth);

      assert.strictEqual(filtered.totalRegisteredFarms, 0);
      assert.strictEqual(filtered.totalCultivatedAreaHa, 0);
      assert.strictEqual(filtered.totalHarvestWeightKg, 0);
      assert.strictEqual(filtered.overallAverageYieldMtPerHa, 0);
      assert.strictEqual(filtered.isComplete, false);
      assert.ok(filtered.missingDataNotes?.some(n => n.includes('Zero farms registered')));
    });
  });

  // ────────────────────────────────────────────────────────────
  // B. FINANCIAL TRANSACTION & OPERATIONAL CLEARING
  // ────────────────────────────────────────────────────────────

  describe('B. Financial Transaction & Operational Clearing (Phase 4)', () => {
    it('5. should rigorously distinguish requested, authorized, initiated, confirmed, and settled amounts', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const fin = reportingService.getTransactionAnalytics({}, adminAuth);

      assert.strictEqual(fin.currency, 'NGN');
      assert.ok(typeof fin.requestedAmount === 'number');
      assert.ok(typeof fin.authorizedAmount === 'number');
      assert.ok(typeof fin.initiatedAmount === 'number');
      assert.ok(typeof fin.confirmedSuccessfulAmount === 'number');
      assert.ok(typeof fin.settledAmount === 'number');
      assert.ok(typeof fin.outstandingBalance === 'number');

      // Outstanding balance formula verification: max(0, confirmed - settled)
      const expectedOutstanding = Math.max(0, fin.confirmedSuccessfulAmount - fin.settledAmount);
      assert.strictEqual(fin.outstandingBalance, expectedOutstanding);
      assert.strictEqual(fin.epistemicLevel, 'DERIVED_L1');
    });

    it('6. should calculate platform economics (fees collected and commissions earned)', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const fin = reportingService.getTransactionAnalytics({}, adminAuth);

      assert.ok(typeof fin.feesCollected === 'number');
      assert.ok(typeof fin.commissionsEarned === 'number');
      assert.ok(typeof fin.escrowHeldBalance === 'number');
      assert.ok(fin.reconciliationMatchRatePct >= 0 && fin.reconciliationMatchRatePct <= 100);
    });

    it('7. should calculate operational metrics across orders, warehouses, logistics, quality, and care', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const ops = reportingService.getOperationalAnalytics({}, adminAuth);

      assert.ok(ops.totalOrders > 0);
      assert.ok(ops.deliveredOrders > 0);
      assert.ok(ops.orderFulfillmentRatePct > 0);
      assert.ok(ops.totalWarehouses > 0);
      assert.ok(ops.warehouseUtilizationPct >= 0);
      assert.ok(ops.onTimeDeliveryRatePct >= 0);
      assert.ok(ops.inspectionPassRatePct >= 0);
      assert.ok(ops.totalSupportTickets >= 0);
      assert.ok(ops.totalDocuments >= 0);
    });
  });

  // ────────────────────────────────────────────────────────────
  // C. UNIFIED EPISTEMIC INTELLIGENCE & ANOMALY DETECTION
  // ────────────────────────────────────────────────────────────

  describe('C. Unified Epistemic Intelligence & Anomaly Detection (Phase 5)', () => {
    it('8. should synthesize diagnostic intelligence insights with full mathematical explainability contracts', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const insights = reportingService.generatePlatformIntelligence({}, adminAuth);

      assert.ok(Array.isArray(insights));
      assert.ok(insights.length > 0);

      const first = insights[0];
      assert.ok(first.insightId);
      assert.ok(['RISK_ALERT', 'OPPORTUNITY', 'PERFORMANCE_TREND', 'FORECAST'].includes(first.insightType));
      assert.ok(first.title);
      assert.ok(first.summary);
      assert.ok(first.confidenceScore >= 0.0 && first.confidenceScore <= 1.0);
      assert.ok(['FACT_L0', 'DERIVED_L1', 'INTERPRETATION_L2', 'FORECAST_L3'].includes(first.epistemicLevel as any));

      // Explainability Contract
      assert.ok(first.explainability);
      assert.ok(first.explainability.targetMetric);
      assert.ok(first.explainability.formulaIdentifier);
      assert.ok(first.explainability.formulaExpression);
      assert.ok(Array.isArray(first.explainability.inputs));
      assert.ok(first.recommendedActions.length > 0);
    });

    it('9. should trigger expiring compliance document alert when documents expire within 30 days', () => {
      const now = new Date();
      const expDate = new Date(now.getTime() + 15 * 86400000).toISOString(); // 15 days out

      repo.saveDocumentRecord({
        documentId: 'doc_test_exp_01',
        title: 'NASC Seed Dealer License (Renewable)',
        category: 'SUPPLIER_AGREEMENT',
        uploadedByPartyId: farmerPartyId,
        documentStatus: 'VERIFIED',
        verificationStatus: 'VERIFIED',
        expirationDate: expDate,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      } as any);

      const adminAuth = authService.getAuthContext(adminToken)!;
      const insights = reportingService.generatePlatformIntelligence({}, adminAuth);
      const expAlert = insights.find(i => i.title.includes('Compliance Expiration') || i.explainability.formulaIdentifier.includes('EXPIRY'));
      assert.ok(expAlert, 'Expected 30-day compliance expiry alert to be generated');
      assert.strictEqual(expAlert.epistemicLevel, 'FACT_L0');
    });
  });

  // ────────────────────────────────────────────────────────────
  // D. STATISTICAL FORECASTING ENGINE
  // ────────────────────────────────────────────────────────────

  describe('D. Statistical Forecasting Engine (Phase 6)', () => {
    it('10. should generate linear trend projections with 80% uncertainty bounds and FORECAST_L3 labeling', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const forecast = reportingService.generateForecastingModel('HARVEST_VOLUME_MT', 3, {}, adminAuth);

      assert.strictEqual(forecast.metricIdentifier, 'HARVEST_VOLUME_MT');
      assert.strictEqual(forecast.status, 'SUCCESS');
      assert.strictEqual(forecast.epistemicLevel, 'FORECAST_L3');
      assert.strictEqual(forecast.projections.length, 3);

      const p1 = forecast.projections[0];
      assert.ok(p1.projectedValue > 0);
      assert.ok(p1.lowerConfidenceBound <= p1.projectedValue);
      assert.ok(p1.upperConfidenceBound >= p1.projectedValue);
      assert.strictEqual(p1.unit, 'MT');
    });

    it('11. should refuse to produce misleading forecast when historical points are insufficient', () => {
      // Create empty repository without harvest records
      const emptyRepo = new MatipRepository();
      // Remove default harvests to test insufficient data
      const emptyReportingService = new ReportingAnalyticsService(emptyRepo);
      const adminAuth = authService.getAuthContext(adminToken)!;

      const emptyForecast = emptyReportingService.generateForecastingModel('HARVEST_VOLUME_MT', 3, {
        farmerId: 'pty_non_existent_farmer'
      }, adminAuth);

      assert.strictEqual(emptyForecast.status, 'INSUFFICIENT_DATA');
      assert.ok(emptyForecast.insufficientDataReason?.includes('Minimum 3 historical seasonal data points required'));
      assert.strictEqual(emptyForecast.projections.length, 0);
    });
  });

  // ────────────────────────────────────────────────────────────
  // E. DATA SECURITY, PERMISSIONS & TENANT BOUNDARIES
  // ────────────────────────────────────────────────────────────

  describe('E. Data Security, Permissions & Tenant Boundaries (Phase 10)', () => {
    it('12. should allow Madox Super Admin to query global platform metrics', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const overview = reportingService.getExecutiveOverviewMetrics({}, adminAuth);
      assert.ok(overview.platformHealthScore > 0);
      assert.ok(overview.generatedAt);
    });

    it('13. should prevent unauthorized participant (Buyer) from accessing financial transaction analytics', () => {
      const buyerAuth = authService.getAuthContext(buyerToken)!;
      assert.throws(
        () => reportingService.getTransactionAnalytics({}, buyerAuth),
        /Unauthorized: You do not have permission to view financial transaction analytics/
      );
    });

    it('14. should enforce organization boundary when non-admin queries another organization', () => {
      const coopAuth = authService.getAuthContext(coopToken)!;
      assert.throws(
        () => reportingService.getAgriculturalPerformanceMetrics({
          organizationId: 'org_different_forbidden_01'
        }, coopAuth),
        /Access denied: You are not authorized to view reports for organization/
      );
    });
  });

  // ────────────────────────────────────────────────────────────
  // F. DATA QUALITY & CSV FORMULA INJECTION PROTECTION
  // ────────────────────────────────────────────────────────────

  describe('F. Data Quality & CSV Formula Injection Protection (Phase 8 & 9)', () => {
    it('15. should sanitize dangerous formula injection characters in CSV exports (=, +, -, @, \\t, \\r)', () => {
      assert.strictEqual(reportingService.sanitizeCsvField('=SUM(A1:A10)'), "''=SUM(A1:A10)");
      assert.strictEqual(reportingService.sanitizeCsvField('+1234567890'), "''+1234567890");
      assert.strictEqual(reportingService.sanitizeCsvField('-CMD|calc'), "''-CMD|calc");
      assert.strictEqual(reportingService.sanitizeCsvField('@EVIL_FORMULA'), "''@EVIL_FORMULA");
      assert.strictEqual(reportingService.sanitizeCsvField('\tTAB_INJECT'), "''\tTAB_INJECT");
      assert.strictEqual(reportingService.sanitizeCsvField('Normal Safe Field'), 'Normal Safe Field');
    });

    it('16. should export Agricultural Performance Report as clean sanitized CSV', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const exp = reportingService.exportReport('AGRICULTURAL_PERFORMANCE', 'CSV', {}, adminAuth);

      assert.strictEqual(exp.mimeType, 'text/csv; charset=utf-8');
      assert.ok(exp.filename.startsWith('matip_agricultural_performance_'));
      assert.ok(exp.content.includes('Commodity Code,Commodity Name'));
      assert.ok(exp.content.includes('MAIZE'));
      assert.ok(exp.recordCount > 0);
    });

    it('17. should export Financial Transactions Report as clean formatted JSON', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const exp = reportingService.exportReport('FINANCIAL_TRANSACTIONS', 'JSON', {}, adminAuth);

      assert.strictEqual(exp.mimeType, 'application/json');
      assert.ok(exp.filename.startsWith('matip_financial_transactions_'));
      const parsed = JSON.parse(exp.content);
      assert.strictEqual(parsed.currency, 'NGN');
      assert.ok(parsed.confirmedSuccessfulAmount >= 0);
    });
  });

  // ────────────────────────────────────────────────────────────
  // G. SCHEDULED REPORTS MANAGEMENT & EXECUTION
  // ────────────────────────────────────────────────────────────

  describe('G. Scheduled Reports Management & Execution (Phase 8)', () => {
    let createdConfigId: string;

    it('18. should create scheduled report configuration with valid cadence and recipients', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const sched = reportingService.createScheduledReport({
        name: 'Weekly Agribusiness Executive Briefing',
        reportType: 'EXECUTIVE_OVERVIEW',
        format: 'CSV',
        frequency: 'WEEKLY',
        filters: {},
        recipientEmails: ['agri-exec@madox.ng', 'cfo@madox.ng'],
        isActive: true,
        createdByPartyId: adminPartyId
      }, adminAuth);

      assert.ok(sched.configId);
      createdConfigId = sched.configId;
      assert.strictEqual(sched.name, 'Weekly Agribusiness Executive Briefing');
      assert.strictEqual(sched.frequency, 'WEEKLY');
      assert.strictEqual(sched.format, 'CSV');
      assert.strictEqual(sched.isActive, true);
    });

    it('19. should list active scheduled reports with organization filtering', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const list = reportingService.listScheduledReports(adminAuth);
      assert.ok(list.length >= 3); // 3 master seeds + 1 created
    });

    it('20. should execute scheduled report and produce immutable ReportExecutionRecord', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const execution = reportingService.triggerScheduledReportExecution(createdConfigId, adminAuth);

      assert.ok(execution.executionId);
      assert.strictEqual(execution.configId, createdConfigId);
      assert.strictEqual(execution.status, 'COMPLETED');
      assert.ok(execution.fileSizeBytes > 0);
      assert.ok(execution.downloadUrl);
      assert.strictEqual(execution.executedByPartyId, adminPartyId);

      // Verify execution is stored in repository
      const saved = repo.getReportExecution(execution.executionId);
      assert.ok(saved);
      assert.strictEqual(saved.executionId, execution.executionId);
    });
  });

  // ────────────────────────────────────────────────────────────
  // H. REST API ENDPOINTS
  // ────────────────────────────────────────────────────────────

  describe('H. REST API Endpoints (Phase 2 & 10)', () => {
    it('21. GET /api/v1/analytics/overview — should return executive platform metrics over HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/v1/analytics/overview`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      assert.ok(json.metrics.platformHealthScore > 0);
    });

    it('22. GET /api/v1/analytics/agriculture — should return agricultural metrics over HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/v1/analytics/agriculture`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      assert.ok(json.agriculture.totalHarvestWeightMt > 0);
    });

    it('23. GET /api/v1/analytics/transactions — should enforce role security and return financial metrics', async () => {
      // 1. Success for Admin
      const res = await fetch(`${baseUrl}/api/v1/analytics/transactions`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      assert.strictEqual(json.financial.currency, 'NGN');

      // 2. Denied for Farmer
      const denied = await fetch(`${baseUrl}/api/v1/analytics/transactions`, {
        headers: { 'Authorization': `Bearer ${farmerToken}` }
      });
      assert.strictEqual(denied.status, 403);
    });

    it('24. GET /api/v1/analytics/operations — should return operational metrics over HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/v1/analytics/operations`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      assert.ok(json.operational.orderFulfillmentRatePct > 0);
    });

    it('25. GET /api/v1/analytics/intelligence — should return platform diagnostic insights over HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/v1/analytics/intelligence`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      assert.ok(Array.isArray(json.insights));
    });

    it('26. GET /api/v1/analytics/forecast — should return statistical trend forecast over HTTP', async () => {
      const res = await fetch(`${baseUrl}/api/v1/analytics/forecast?metricType=HARVEST_VOLUME_MT&horizonMonths=3`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const json = await res.json() as any;
      assert.strictEqual(json.success, true);
      assert.strictEqual(json.forecast.epistemicLevel, 'FORECAST_L3');
      assert.strictEqual(json.forecast.projections.length, 3);
    });

    it('27. GET /api/v1/reports/export — should stream CSV file download with correct attachment headers', async () => {
      const res = await fetch(`${baseUrl}/api/v1/reports/export?reportType=AGRICULTURAL_PERFORMANCE&format=CSV`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      assert.ok(res.headers.get('content-type')?.includes('text/csv'));
      assert.ok(res.headers.get('content-disposition')?.includes('attachment; filename="matip_agricultural_performance_'));
      const text = await res.text();
      assert.ok(text.includes('Commodity Code,Commodity Name'));
    });

    it('28. GET & POST /api/v1/reports/scheduled — should list and create scheduled reports over HTTP', async () => {
      // 1. List
      const listRes = await fetch(`${baseUrl}/api/v1/reports/scheduled`, {
        headers: { 'Authorization': `Bearer ${adminToken}` }
      });
      assert.strictEqual(listRes.status, 200);
      const listJson = await listRes.json() as any;
      assert.strictEqual(listJson.success, true);
      assert.ok(listJson.configs.length > 0);

      // 2. Create
      const createRes = await fetch(`${baseUrl}/api/v1/reports/scheduled`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: 'Monthly Logistics Performance Review',
          reportType: 'EXECUTIVE_OVERVIEW',
          format: 'CSV',
          frequency: 'MONTHLY',
          recipientEmails: ['logistics@madox.ng'],
          isActive: true
        })
      });
      assert.strictEqual(createRes.status, 201);
      const createJson = await createRes.json() as any;
      assert.strictEqual(createJson.success, true);
      assert.strictEqual(createJson.config.frequency, 'MONTHLY');
    });
  });

  // ────────────────────────────────────────────────────────────
  // I. HTML WEB WORKSPACES & SHELL INTEGRATION
  // ────────────────────────────────────────────────────────────

  describe('I. HTML Web Workspaces & Shell Integration (Phase 7)', () => {
    it('29. GET /analytics — should render 7-tab enterprise analytics dashboard workspace', async () => {
      const res = await fetch(`${baseUrl}/analytics`, {
        headers: { 'Cookie': `matip_session=${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const html = await res.text();

      assert.ok(html.includes('Platform Reporting, Analytics & Intelligence'));
      assert.ok(html.includes('Platform Health Score'));
      assert.ok(html.includes('Executive Overview'));
      assert.ok(html.includes('Agricultural & Yield'));
      assert.ok(html.includes('Financial Clearing'));
      assert.ok(html.includes('Intelligence & Forecasts'));
      assert.ok(html.includes('Export CSV'));
    });

    it('30. GET /analytics?tab=agriculture — should render agricultural performance view with crop matrix', async () => {
      const res = await fetch(`${baseUrl}/analytics?tab=agriculture`, {
        headers: { 'Cookie': `matip_session=${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const html = await res.text();

      assert.ok(html.includes('Commodity Production & Agronomic Yield Performance'));
      assert.ok(html.includes('Cultivated Farm Area'));
      assert.ok(html.includes('Average Farm Yield'));
    });

    it('31. GET /analytics?tab=intelligence — should render epistemic diagnostic feed and forecasts', async () => {
      const res = await fetch(`${baseUrl}/analytics?tab=intelligence`, {
        headers: { 'Cookie': `matip_session=${adminToken}` }
      });
      assert.strictEqual(res.status, 200);
      const html = await res.text();

      assert.ok(html.includes('Level 2 & Level 3 Epistemic Intelligence & Risk Signals'));
      assert.ok(html.includes('Statistical Trend Projections & Forecasting'));
      assert.ok(html.includes('STATISTICAL ESTIMATE (UNCONFIRMED)'));
    });

    it('32. GET /analytics — should redirect unauthenticated guest to login', async () => {
      const res = await fetch(`${baseUrl}/analytics`, {
        redirect: 'manual'
      });
      assert.strictEqual(res.status, 302);
      assert.ok(res.headers.get('location')?.includes('/login?returnUrl=/analytics'));
    });
  });
});
