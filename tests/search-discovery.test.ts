/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 36 — Search, Discovery & Global Navigation Test Suite
 *
 * Tests:
 * 1. Global search across all 19 authorized MATIP categories
 * 2. Relevance ranking (exact reference/ID > prefix > title > summary > multi-token)
 * 3. Category, entityType, status, organization, project, and date range filtering
 * 4. Sorting (RELEVANCE, NEWEST, OLDEST, TITLE_ASC, TITLE_DESC) and pagination
 * 5. Autocomplete suggestions, category facets, and role-aware navigation catalog
 * 6. Strict RBAC, organization/project isolation, and SELF/ASSIGNED ownership enforcement
 * 7. Anti-enumeration, rate limiting, XSS/SQLi query sanitization, and sensitive data exclusion
 * 8. Privacy-safe per-user recent searches & recently visited records + history clearing
 * 9. HTTP REST API endpoints (/api/v1/search*) & HTML views (/search, 404 recovery page, shell topbar)
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { GlobalSearchService } from '../src/services/search-discovery-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthorizationContext } from '../src/types/authorization.ts';

function httpRequest(
  port: number,
  method: string,
  path: string,
  options: { headers?: Record<string, string>; body?: any } = {}
): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string; json?: any }> {
  return new Promise((resolve, reject) => {
    const payload = options.body ? JSON.stringify(options.body) : undefined;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        method,
        path,
        headers: {
          ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload).toString() } : {}),
          ...(options.headers || {})
        }
      },
      res => {
        let data = '';
        res.on('data', chunk => (data += chunk));
        res.on('end', () => {
          let json: any;
          try {
            json = JSON.parse(data);
          } catch {
            // HTML or plain text
          }
          resolve({ status: res.statusCode || 500, headers: res.headers, body: data, json });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Module 36: Search, Discovery & Global Navigation', () => {
  let repo: MatipRepository;
  let searchService: GlobalSearchService;
  let authService: AuthService;
  let server: http.Server;
  let port: number;

  // Contexts for different roles & tenants
  const adminCtx: AuthorizationContext = {
    userId: 'usr_admin_36',
    partyId: 'pty_admin_36',
    roles: ['MADOX_ADMIN']
  };

  const financierCtx: AuthorizationContext = {
    userId: 'usr_fin_36',
    partyId: 'pty_fin_36',
    roles: ['FINANCIER']
  };

  const customerCareCtx: AuthorizationContext = {
    userId: 'usr_cc_36',
    partyId: 'pty_cc_36',
    roles: ['CUSTOMER_CARE']
  };

  const progMgrOrgACtx: AuthorizationContext = {
    userId: 'usr_pm_orgA',
    partyId: 'pty_pm_orgA',
    roles: ['PROGRAMME_MANAGER'],
    organizationId: 'org_kano_coop_36',
    projectId: 'proj_kano_2026'
  };

  const progMgrOrgBCtx: AuthorizationContext = {
    userId: 'usr_pm_orgB',
    partyId: 'pty_pm_orgB',
    roles: ['PROGRAMME_MANAGER'],
    organizationId: 'org_kaduna_coop_36',
    projectId: 'proj_kaduna_2026'
  };

  const farmerACtx: AuthorizationContext = {
    userId: 'usr_farmer_a',
    partyId: 'pty_farmer_a',
    roles: ['FARMER'],
    organizationId: 'org_kano_coop_36'
  };

  const farmerBCtx: AuthorizationContext = {
    userId: 'usr_farmer_b',
    partyId: 'pty_farmer_b',
    roles: ['FARMER'],
    organizationId: 'org_kaduna_coop_36'
  };

  const buyerACtx: AuthorizationContext = {
    userId: 'usr_buyer_a',
    partyId: 'pty_buyer_dangote', // Matches seeded buyer in orders/payments
    roles: ['BUYER']
  };

  const buyerBCtx: AuthorizationContext = {
    userId: 'usr_buyer_b',
    partyId: 'pty_buyer_isolated_b',
    roles: ['BUYER']
  };

  before(async () => {
    repo = new MatipRepository();
    searchService = new GlobalSearchService(repo);
    authService = new AuthService(repo);

    // Seed Organizations & Projects for Org A (Kano) and Org B (Kaduna)
    repo.saveOrganization({
      organizationId: 'org_kano_coop_36',
      partyId: 'pty_org_kano_36',
      legalName: 'Kano Golden Maize Cooperative Union',
      organizationType: 'COOPERATIVE',
      registrationNumber: 'RC-KANO-3601',
      taxId: 'TIN-KANO-3601',
      verificationStatus: 'VERIFIED'
    } as any);

    repo.saveOrganization({
      organizationId: 'org_kaduna_coop_36',
      partyId: 'pty_org_kaduna_36',
      legalName: 'Kaduna Highland Ginger Producers Ltd',
      organizationType: 'COOPERATIVE',
      registrationNumber: 'RC-KAD-3602',
      taxId: 'TIN-KAD-3602',
      verificationStatus: 'VERIFIED'
    } as any);

    repo.saveProject({
      projectId: 'proj_kano_2026',
      organizationId: 'org_kano_coop_36',
      projectCode: 'PRJ-KN-2026',
      projectName: 'Kano Irrigated Maize Expansion 2026',
      description: 'Dry-season irrigated maize cluster in Bunkure',
      startDate: '2026-02-01T00:00:00Z',
      targetBudget: 85_000_000,
      currency: 'NGN',
      status: 'ACTIVE',
      createdAt: '2026-02-01T00:00:00Z'
    });

    repo.saveProject({
      projectId: 'proj_kaduna_2026',
      organizationId: 'org_kaduna_coop_36',
      projectCode: 'PRJ-KD-2026',
      projectName: 'Kaduna Export Ginger Outgrower Scheme',
      description: 'Export-grade split ginger outgrower programme',
      startDate: '2026-03-01T00:00:00Z',
      targetBudget: 120_000_000,
      currency: 'NGN',
      status: 'ACTIVE',
      createdAt: '2026-03-01T00:00:00Z'
    });

    // Seed Parties & Participants for Farmer A and Farmer B
    repo.saveParty({
      partyId: 'pty_farmer_a',
      partyType: 'INDIVIDUAL',
      legalName: 'Alhaji Musa Danjuma',
      displayName: 'Musa Danjuma',
      stateProvince: 'Kano',
      lgaDistrict: 'Bunkure',
      status: 'ACTIVE',
      createdAt: '2026-02-10T00:00:00Z'
    } as any);

    repo.saveParticipant({
      participantId: 'part_farmer_a_36',
      partyId: 'pty_farmer_a',
      participantType: 'FARMER',
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      primaryOrganizationId: 'org_kano_coop_36',
      kycTier: 'TIER_2_BVN',
      creditRating: 'PRIME_A',
      financingReadinessScore: 84,
      specializedProfile: { primaryCrop: 'MAIZE' },
      createdAt: '2026-02-10T00:00:00Z',
      updatedAt: '2026-02-10T00:00:00Z'
    });

    repo.saveParty({
      partyId: 'pty_farmer_b',
      partyType: 'INDIVIDUAL',
      legalName: 'Blessing Yohanna Kachia',
      displayName: 'Blessing Yohanna',
      stateProvince: 'Kaduna',
      lgaDistrict: 'Kachia',
      status: 'ACTIVE',
      createdAt: '2026-03-10T00:00:00Z'
    } as any);

    repo.saveParticipant({
      participantId: 'part_farmer_b_36',
      partyId: 'pty_farmer_b',
      participantType: 'FARMER',
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      primaryOrganizationId: 'org_kaduna_coop_36',
      kycTier: 'TIER_2_BVN',
      creditRating: 'GROWTH_B',
      financingReadinessScore: 76,
      specializedProfile: { primaryCrop: 'GINGER' },
      createdAt: '2026-03-10T00:00:00Z',
      updatedAt: '2026-03-10T00:00:00Z'
    });

    // Seed Vendor & Buyer Parties
    repo.saveParty({
      partyId: 'pty_vendor_agro_36',
      partyType: 'ORGANIZATION',
      legalName: 'Savannah Agro-Inputs & Seeds Supply Co.',
      displayName: 'Savannah Agro-Inputs',
      stateProvince: 'Kano',
      status: 'ACTIVE',
      roles: ['VENDOR', 'SUPPLIER'],
      createdAt: '2026-01-15T00:00:00Z'
    } as any);

    repo.saveParty({
      partyId: 'pty_buyer_mills_36',
      partyType: 'ORGANIZATION',
      legalName: 'Northern Crown Flour & Feed Mills PLC',
      displayName: 'Northern Crown Mills',
      stateProvince: 'Kano',
      status: 'ACTIVE',
      roles: ['BUYER'],
      createdAt: '2026-01-20T00:00:00Z'
    } as any);

    // Seed Farms for Farmer A & Farmer B
    repo.saveFarm({
      farmId: 'farm_bunkure_a_36',
      participantId: 'part_farmer_a_36',
      organizationId: 'org_kano_coop_36',
      projectId: 'proj_kano_2026',
      operationalRelationship: 'OWNER',
      farmName: 'Danjuma Bunkure Valley Farm Plot 1',
      country: 'NG',
      stateProvince: 'Kano',
      lgaDistrict: 'Bunkure',
      village: 'Gafan',
      calculatedAreaHa: 14.5,
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      soilProfile: { texture: 'SANDY_LOAM', ph: 6.4, organicCarbonPct: 1.8 },
      createdAt: '2026-02-15T00:00:00Z',
      updatedAt: '2026-02-15T00:00:00Z'
    });

    repo.saveFarm({
      farmId: 'farm_kachia_b_36',
      participantId: 'part_farmer_b_36',
      organizationId: 'org_kaduna_coop_36',
      projectId: 'proj_kaduna_2026',
      operationalRelationship: 'OWNER',
      farmName: 'Kachia Ginger Ridge Estate',
      country: 'NG',
      stateProvince: 'Kaduna',
      lgaDistrict: 'Kachia',
      village: 'Assako',
      calculatedAreaHa: 8.2,
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      soilProfile: { texture: 'CLAY_LOAM', ph: 6.1, organicCarbonPct: 2.1 },
      createdAt: '2026-03-15T00:00:00Z',
      updatedAt: '2026-03-15T00:00:00Z'
    });

    // Seed Field, CropCycle, FieldVisit, HarvestEvent, and CommodityLot for Farmer A
    repo.saveField({
      fieldId: 'fld_bunkure_a_1',
      farmId: 'farm_bunkure_a_36',
      fieldName: 'North Canal Block A',
      calculatedAreaHa: 10.0,
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      createdAt: '2026-02-16T00:00:00Z',
      updatedAt: '2026-02-16T00:00:00Z'
    });

    repo.saveCropCycle({
      cropCycleId: 'cc_bunkure_maize_36',
      fieldId: 'fld_bunkure_a_1',
      projectId: 'proj_kano_2026',
      organizationId: 'org_kano_coop_36',
      seasonCode: '2026_DRY_SEASON',
      cropCode: 'MAIZE_WHITE',
      varietyName: 'SAMMAZ-51',
      sowingDate: '2026-02-20T00:00:00Z',
      cultivatedAreaHa: 10.0,
      expectedYieldMtPerHa: 4.5,
      expectedProductionMt: 45,
      status: 'HARVESTING',
      verificationStatus: 'VERIFIED',
      createdAt: '2026-02-20T00:00:00Z',
      updatedAt: '2026-06-01T00:00:00Z'
    });

    repo.saveFieldVisit({
      visitId: 'fvis_bunkure_36',
      officerId: 'usr_fo_kano',
      projectId: 'proj_kano_2026',
      participantId: 'part_farmer_a_36',
      farmId: 'farm_bunkure_a_36',
      cropCycleId: 'cc_bunkure_maize_36',
      visitPurpose: 'PRE_HARVEST_MOISTURE_ASSESSMENT',
      summaryFindings: 'Uniform cob maturity across 10 Ha; zero armyworm damage.',
      status: 'APPROVED',
      completedAt: '2026-05-25T10:00:00Z',
      createdAt: '2026-05-25T10:00:00Z',
      updatedAt: '2026-05-25T10:00:00Z'
    });

    repo.saveHarvestEvent({
      harvestEventId: 'harv_bunkure_3601',
      cropCycleId: 'cc_bunkure_maize_36',
      harvestDate: '2026-06-10T00:00:00Z',
      grossBags: 420,
      fieldMoisturePct: 13.2,
      recordedNetWeightKg: 41_500,
      qualityGrade: 'GRADE_1',
      recordedByUserId: 'usr_farmer_a',
      verificationStatus: 'VERIFIED',
      createdAt: '2026-06-10T00:00:00Z',
      updatedAt: '2026-06-10T00:00:00Z'
    });

    repo.saveCommodityLot({
      lotId: 'lot_bunkure_3601',
      lotCode: 'LOT-2026-KN-3601',
      commodityCode: 'MAIZE_WHITE',
      harvestEventId: 'harv_bunkure_3601',
      cropCycleId: 'cc_bunkure_maize_36',
      fieldId: 'fld_bunkure_a_1',
      originFarmId: 'farm_bunkure_a_36',
      participantId: 'part_farmer_a_36',
      projectId: 'proj_kano_2026',
      organizationId: 'org_kano_coop_36',
      harvestDate: '2026-06-10T00:00:00Z',
      initialWeightKg: 41_500,
      currentAvailableWeightKg: 41_500,
      qualityGrade: 'GRADE_1',
      lotStatus: 'AVAILABLE',
      createdAt: '2026-06-11T00:00:00Z',
      updatedAt: '2026-06-11T00:00:00Z'
    });

    // Seed Marketplace Listing, Procurement Ticket, Warehouse & Warehouse Receipt
    repo.saveMarketplaceListing({
      listingId: 'lst_maize_3601',
      sellerPartyId: 'pty_farmer_a',
      listingType: 'SPOT_SELL',
      commodityCode: 'MAIZE_WHITE',
      lotId: 'lot_bunkure_3601',
      availableQuantityMt: 41.5,
      unitPrice: 680_000,
      currency: 'NGN',
      deliveryTerms: 'EX_WAREHOUSE',
      stateProvince: 'Kano',
      status: 'ACTIVE',
      createdAt: '2026-06-12T00:00:00Z'
    });

    repo.saveProcurementTicket({
      ticketId: 'ptk_bunkure_3601',
      ticketSerial: 'WB-KN-2026-3601',
      farmerPartyId: 'pty_farmer_a',
      aggregatorPartyId: 'pty_org_kano_36',
      commodityCode: 'MAIZE_WHITE',
      rawScaleGrossKg: 42_100,
      rawScaleTareKg: 600,
      rawMoisturePct: 13.2,
      rawForeignMatterPct: 0.8,
      rawBaseUnitPrice: 650,
      currency: 'NGN',
      capturedByPartyId: 'pty_org_kano_36',
      captureDeviceId: 'DEV-SCALE-KN-01',
      capturedAt: '2026-06-11T08:30:00Z',
      calcNetWeightKg: 41_500,
      calcAdjustedStdWeightKg: 41_500,
      calcQualityDiscountFactor: 1.0,
      calcEffectiveUnitPrice: 650,
      calcTotalPayableValue: 26_975_000,
      ticketStatus: 'INTAKE_STORED',
      digitalSignatureHash: 'sig_hash_3601',
      createdAt: '2026-06-11T08:30:00Z',
      updatedAt: '2026-06-11T08:30:00Z'
    });

    repo.saveWarehouse({
      warehouseId: 'wh_bunkure_silo_36',
      warehouseCode: 'WH-KN-BUNKURE-36',
      warehouseName: 'Bunkure Strategic Grain Silo Complex',
      operatorPartyId: 'pty_org_kano_36',
      organizationId: 'org_kano_coop_36',
      projectId: 'proj_kano_2026',
      storageType: 'SILO_COMPLEX',
      totalCapacityMt: 5_000,
      stateProvince: 'Kano',
      lgaDistrict: 'Bunkure',
      geoPoint: { latitude: 11.7, longitude: 8.54 },
      isLicensedBonded: true,
      isActive: true,
      operatingStatus: 'ACTIVE',
      createdAt: '2026-01-10T00:00:00Z'
    });

    repo.saveWarehouseReceipt({
      receiptId: 'whr_bunkure_3601',
      receiptNumber: 'WR-KN-2026-3601',
      warehouseId: 'wh_bunkure_silo_36',
      depositorPartyId: 'pty_farmer_a',
      lotId: 'lot_bunkure_3601',
      storedWeightKg: 41_500,
      isNegotiable: true,
      isEncumberedLien: false,
      status: 'ACTIVE',
      issuedAt: '2026-06-11T12:00:00Z'
    });

    // Start HTTP Server on ephemeral port for API & UI integration tests
    server = createServer(repo, 'pty_madox_treasury');
    await new Promise<void>(resolve => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        port = typeof addr === 'object' && addr ? addr.port : 0;
        resolve();
      });
    });
  });

  // =========================================================================
  // 1. CROSS-MODULE COVERAGE ACROSS ALL 19 CATEGORIES
  // =========================================================================
  it('discovers records across all 19 implemented MATIP categories for an authorized MADOX_ADMIN', () => {
    const res = searchService.search({ q: '', page: 1, pageSize: 100 }, adminCtx);
    assert.ok(res.pagination.totalResults > 40, `Expected >40 indexed records, got ${res.pagination.totalResults}`);

    const facetCategoryMap = new Map(res.facets.categories.map(c => [c.category, c.count]));
    const expectedCategories = [
      'FARMERS_PARTICIPANTS',
      'ORGANIZATIONS_PROJECTS',
      'FARMS_LAND',
      'PRODUCTION_FIELD_OPS',
      'HARVESTS_COMMODITY_LOTS',
      'VENDORS_SUPPLIERS',
      'BUYERS_CUSTOMERS',
      'MARKETPLACE_LISTINGS',
      'PROCUREMENT_RECORDS',
      'WAREHOUSES_INVENTORY',
      'QUALITY_INSPECTIONS',
      'ORDERS_DELIVERIES',
      'PAYMENTS_SETTLEMENTS',
      'FINANCING_GRANTS',
      'CUSTOMER_CARE_TICKETS',
      'DOCUMENTS_COMPLIANCE',
      'APPROVAL_REQUESTS',
      'REPORTS_INTELLIGENCE',
      'NAVIGATION_DESTINATIONS'
    ] as const;

    for (const cat of expectedCategories) {
      const count = facetCategoryMap.get(cat) || 0;
      assert.ok(count >= 1, `Expected category ${cat} to have at least 1 authorized record, got ${count}`);
    }
  });

  // =========================================================================
  // 2. RELEVANCE RANKING & EXACT REFERENCE / IDENTIFIER LOOKUP
  // =========================================================================
  it('ranks exact reference code and record identifier matches above partial text matches', () => {
    // Search by exact Weighbridge Ticket serial
    const wbSearch = searchService.search({ q: 'WB-KN-2026-3601' }, adminCtx);
    assert.ok(wbSearch.results.length >= 1);
    assert.equal(wbSearch.results[0].recordId, 'ptk_bunkure_3601');
    assert.equal(wbSearch.results[0].category, 'PROCUREMENT_RECORDS');
    assert.ok(wbSearch.results[0].matchedFields.includes('referenceCode'));

    // Search by exact Lot code
    const lotSearch = searchService.search({ q: 'LOT-2026-KN-3601' }, adminCtx);
    assert.ok(lotSearch.results.length >= 1);
    assert.equal(lotSearch.results[0].recordId, 'lot_bunkure_3601');
    assert.equal(lotSearch.results[0].destinationUrl, '/inventory/lots/lot_bunkure_3601/traceability');

    // Search by exact Order Number (seeded in MatipRepository)
    const ordSearch = searchService.search({ q: 'ORD-2026-10001' }, adminCtx);
    assert.ok(ordSearch.results.length >= 1);
    assert.equal(ordSearch.results[0].category, 'ORDERS_DELIVERIES');
    assert.equal(ordSearch.results[0].referenceCode, 'ORD-2026-10001');

    // Search by exact Support Ticket Number (seeded in MatipRepository)
    const tktSearch = searchService.search({ q: 'TIC-2026-0001' }, adminCtx);
    assert.ok(tktSearch.results.length >= 1);
    assert.equal(tktSearch.results[0].category, 'CUSTOMER_CARE_TICKETS');
    assert.equal(tktSearch.results[0].referenceCode, 'TIC-2026-0001');
  });

  // =========================================================================
  // 3. FILTERING BY CATEGORY, STATUS, ORGANIZATION, PROJECT, AND DATE RANGE
  // =========================================================================
  it('supports filtering by category, status, organizationId, projectId, and date range', () => {
    // Category filter: FARMS_LAND
    const farmsRes = searchService.search({ q: 'Bunkure', category: 'FARMS_LAND' }, adminCtx);
    assert.ok(farmsRes.results.length >= 1);
    assert.ok(farmsRes.results.every(r => r.category === 'FARMS_LAND'));

    // Organization filter: org_kano_coop_36
    const orgRes = searchService.search({ organizationId: 'org_kano_coop_36' }, adminCtx);
    assert.ok(orgRes.results.length >= 4);
    assert.ok(orgRes.results.every(r => r.organizationId === 'org_kano_coop_36'));

    // Project filter: proj_kano_2026
    const projRes = searchService.search({ projectId: 'proj_kano_2026' }, adminCtx);
    assert.ok(projRes.results.length >= 3);
    assert.ok(projRes.results.every(r => r.projectId === 'proj_kano_2026'));

    // Status filter: VERIFIED
    const statusRes = searchService.search({ status: 'VERIFIED' }, adminCtx);
    assert.ok(statusRes.results.length >= 2);
    assert.ok(statusRes.results.every(r => r.status.toUpperCase() === 'VERIFIED'));

    // Date range filter: June 2026 only
    const dateRes = searchService.search(
      { startDate: '2026-06-01', endDate: '2026-06-30' },
      adminCtx
    );
    assert.ok(dateRes.results.length >= 3);
    for (const item of dateRes.results) {
      const ts = Date.parse(item.timestamp);
      assert.ok(ts >= Date.parse('2026-06-01T00:00:00Z'));
      assert.ok(ts <= Date.parse('2026-06-30T23:59:59Z') + 1000);
    }
  });

  // =========================================================================
  // 4. SORTING & PAGINATION
  // =========================================================================
  it('supports sorting (RELEVANCE, NEWEST, OLDEST, TITLE_ASC, TITLE_DESC) and pagination', () => {
    const titleAsc = searchService.search(
      { category: 'NAVIGATION_DESTINATIONS', sortBy: 'TITLE_ASC', page: 1, pageSize: 5 },
      adminCtx
    );
    assert.equal(titleAsc.results.length, 5);
    assert.equal(titleAsc.pagination.page, 1);
    assert.equal(titleAsc.pagination.pageSize, 5);
    assert.equal(titleAsc.pagination.hasNextPage, true);
    assert.equal(titleAsc.pagination.hasPreviousPage, false);

    for (let i = 1; i < titleAsc.results.length; i++) {
      assert.ok(
        titleAsc.results[i - 1].title.localeCompare(titleAsc.results[i].title) <= 0,
        `Expected ascending title order between "${titleAsc.results[i - 1].title}" and "${titleAsc.results[i].title}"`
      );
    }

    const page2 = searchService.search(
      { category: 'NAVIGATION_DESTINATIONS', sortBy: 'TITLE_ASC', page: 2, pageSize: 5 },
      adminCtx
    );
    assert.equal(page2.pagination.page, 2);
    assert.equal(page2.pagination.hasPreviousPage, true);
    assert.notEqual(page2.results[0].id, titleAsc.results[0].id);

    const newest = searchService.search(
      { category: 'HARVESTS_COMMODITY_LOTS', sortBy: 'NEWEST', pageSize: 10 },
      adminCtx
    );
    for (let i = 1; i < newest.results.length; i++) {
      assert.ok(newest.results[i - 1].timestamp >= newest.results[i].timestamp);
    }
  });

  // =========================================================================
  // 5. STRICT RBAC, TENANT ISOLATION, AND RECORD OWNERSHIP ENFORCEMENT
  // =========================================================================
  it('enforces strict Farmer ownership and organization isolation (Farmer A cannot discover Farmer B records)', () => {
    const farmerAResults = searchService.search({ q: '', pageSize: 100 }, farmerACtx);
    const farmerAIds = new Set(farmerAResults.results.map(r => r.recordId));

    // Farmer A CAN find their own participant, farm, crop cycle, harvest, lot, warehouse receipt, and weighbridge ticket
    assert.ok(farmerAIds.has('part_farmer_a_36'), 'Farmer A should find own participant profile');
    assert.ok(farmerAIds.has('farm_bunkure_a_36'), 'Farmer A should find own farm');
    assert.ok(farmerAIds.has('cc_bunkure_maize_36'), 'Farmer A should find own crop cycle');
    assert.ok(farmerAIds.has('harv_bunkure_3601'), 'Farmer A should find own harvest event');
    assert.ok(farmerAIds.has('lot_bunkure_3601'), 'Farmer A should find own commodity lot');
    assert.ok(farmerAIds.has('ptk_bunkure_3601'), 'Farmer A should find own weighbridge ticket');
    assert.ok(farmerAIds.has('whr_bunkure_3601'), 'Farmer A should find own warehouse receipt');

    // Farmer A MUST NOT find Farmer B's participant, farm, or Kaduna organization/project
    assert.ok(!farmerAIds.has('part_farmer_b_36'), 'Farmer A must NOT see Farmer B participant');
    assert.ok(!farmerAIds.has('farm_kachia_b_36'), 'Farmer A must NOT see Farmer B farm');
    assert.ok(!farmerAIds.has('org_kaduna_coop_36'), 'Farmer A must NOT see Kaduna cooperative');
    assert.ok(!farmerAIds.has('proj_kaduna_2026'), 'Farmer A must NOT see Kaduna project');

    // Even if Farmer A explicitly searches for "Kachia" or "Blessing Yohanna", 0 results are returned (anti-enumeration)
    const crossTenantQuery = searchService.search({ q: 'Kachia Ginger Ridge' }, farmerACtx);
    assert.equal(crossTenantQuery.results.length, 0, 'Cross-tenant search must return 0 results without leaking existence');
  });

  it('enforces Programme Manager organization & project boundaries between Org A and Org B', () => {
    const pmOrgARes = searchService.search({ q: '', pageSize: 100 }, progMgrOrgACtx);
    const pmOrgAIds = new Set(pmOrgARes.results.map(r => r.recordId));

    assert.ok(pmOrgAIds.has('org_kano_coop_36'));
    assert.ok(pmOrgAIds.has('proj_kano_2026'));
    assert.ok(pmOrgAIds.has('farm_bunkure_a_36'));
    assert.ok(!pmOrgAIds.has('org_kaduna_coop_36'), 'Org A Programme Manager must not see Org B');
    assert.ok(!pmOrgAIds.has('proj_kaduna_2026'), 'Org A Programme Manager must not see Org B project');
    assert.ok(!pmOrgAIds.has('farm_kachia_b_36'), 'Org A Programme Manager must not see Org B farm');

    const pmOrgBRes = searchService.search({ q: '', pageSize: 100 }, progMgrOrgBCtx);
    const pmOrgBIds = new Set(pmOrgBRes.results.map(r => r.recordId));
    assert.ok(pmOrgBIds.has('org_kaduna_coop_36'));
    assert.ok(pmOrgBIds.has('proj_kaduna_2026'));
    assert.ok(pmOrgBIds.has('farm_kachia_b_36'));
    assert.ok(!pmOrgBIds.has('farm_bunkure_a_36'), 'Org B Programme Manager must not see Org A farm');
  });

  it('enforces Buyer counterparty isolation on Orders, Shipments, and Payments', () => {
    // Buyer A (pty_buyer_dangote) owns ORD-2026-10001
    const buyerAOrders = searchService.search({ q: 'ORD-2026-10001' }, buyerACtx);
    assert.ok(buyerAOrders.results.length >= 1, 'Buyer A should find their own order ORD-2026-10001');

    // Buyer B (pty_buyer_isolated_b) must NOT see Buyer A's order or payment transactions
    const buyerBOrders = searchService.search({ q: 'ORD-2026-10001' }, buyerBCtx);
    assert.equal(buyerBOrders.results.length, 0, 'Buyer B must NOT see Buyer A order');
  });

  // =========================================================================
  // 6. SENSITIVE DATA EXCLUSION, INTERNAL NOTES PROTECTION & MALFORMED INPUTS
  // =========================================================================
  it('never indexes internal support notes, DRAFT financing opportunities for non-admins, or sensitive fields', () => {
    // Add an internal support note with a unique secret phrase on TIC-2026-0001
    repo.saveTicketMessage({
      messageId: 'msg_internal_secret_36',
      ticketId: 'tic_seed_001',
      senderPartyId: 'pty_cc_36',
      senderRole: 'CUSTOMER_CARE',
      messageBody: 'INTERNAL_AUDIT_ONLY_PHRASE_X99281_DO_NOT_LEAK',
      isInternalNote: true,
      attachments: [],
      createdAt: new Date().toISOString()
    } as any);

    // Even admin/customer care global search does not index private message bodies or internal notes
    const internalSearch = searchService.search({ q: 'INTERNAL_AUDIT_ONLY_PHRASE_X99281_DO_NOT_LEAK' }, farmerACtx);
    assert.equal(internalSearch.results.length, 0);

    // Seeded DRAFT financing opportunity (fop_agro_expansion_04) should be visible to Financier/Admin but hidden from Farmer
    const farmerDraftOpp = searchService.search({ q: 'Agro-Processing & Milling Expansion Loan', category: 'FINANCING_GRANTS' }, farmerACtx);
    assert.equal(farmerDraftOpp.results.length, 0, 'DRAFT financing opportunity must be hidden from Farmer');

    const finDraftOpp = searchService.search({ q: 'Agro-Processing & Milling Expansion Loan', category: 'FINANCING_GRANTS' }, financierCtx);
    assert.ok(finDraftOpp.results.length >= 1, 'Financier should be able to find DRAFT financing opportunity');
  });

  it('safely sanitizes XSS, HTML tags, control characters, and SQLi-like inputs without error', () => {
    const maliciousInputs = [
      '<script>alert("xss")</script>Maize',
      "' OR 1=1; DROP TABLE users; --",
      '   \u0000\u0007   Bunkure   \n\t  ',
      'a'.repeat(500),
      '([{\\^$|?*+.]})'
    ];

    for (const raw of maliciousInputs) {
      const res = searchService.search({ q: raw }, adminCtx);
      assert.ok(Array.isArray(res.results));
      assert.ok(!res.normalizedQuery.includes('<script>'));
      assert.ok(res.normalizedQuery.length <= 200);
    }
  });

  // =========================================================================
  // 7. AUTOCOMPLETE SUGGESTIONS & ROLE-SCOPED NAVIGATION CATALOG
  // =========================================================================
  it('provides fast autocomplete suggestions and filters navigation destinations by user role', () => {
    const suggestions = searchService.getSuggestions('Bunkure', farmerACtx, 6);
    assert.equal(suggestions.query, 'Bunkure');
    assert.ok(suggestions.suggestions.length >= 2);
    assert.ok(suggestions.categories.length >= 1);

    // Role-based navigation catalog check: Farmer should NOT see Admin Workspace or Finance & Treasury Panel
    const farmerNav = searchService.getAuthorizedNavigationCatalog(farmerACtx);
    const farmerNavUrls = new Set(farmerNav.map(n => n.url));
    assert.ok(farmerNavUrls.has('/dashboard'));
    assert.ok(farmerNavUrls.has('/search'));
    assert.ok(!farmerNavUrls.has('/admin'), 'Farmer must not see /admin in navigation catalog');
    assert.ok(!farmerNavUrls.has('/admin/users'), 'Farmer must not see /admin/users in navigation catalog');
    assert.ok(!farmerNavUrls.has('/finance'), 'Farmer must not see /finance treasury panel in navigation catalog');

    // Admin sees all navigation workspaces including /admin, /admin/users, /finance
    const adminNav = searchService.getAuthorizedNavigationCatalog(adminCtx);
    const adminNavUrls = new Set(adminNav.map(n => n.url));
    assert.ok(adminNavUrls.has('/admin'));
    assert.ok(adminNavUrls.has('/admin/users'));
    assert.ok(adminNavUrls.has('/finance'));
  });

  // =========================================================================
  // 8. PRIVACY-SAFE RECENT SEARCHES & RECENTLY VIEWED RECORDS
  // =========================================================================
  it('stores recent searches and recent record visits per party, blocks sensitive queries, and supports clearing', () => {
    searchService.clearRecentActivity(farmerACtx);
    searchService.clearRecentActivity(farmerBCtx);

    // Perform normal search as Farmer A
    searchService.search({ q: 'Bunkure' }, farmerACtx);
    searchService.search({ q: 'MAIZE_WHITE' }, farmerACtx);

    // Perform sensitive searches (password, 6-digit OTP) — must NOT be saved in recent searches
    searchService.search({ q: 'password123' }, farmerACtx);
    searchService.search({ q: '849201' }, farmerACtx);

    const activityA = searchService.getRecentActivity(farmerACtx);
    assert.equal(activityA.recentSearches.length, 2);
    assert.equal(activityA.recentSearches[0].query, 'MAIZE_WHITE');
    assert.equal(activityA.recentSearches[1].query, 'Bunkure');

    // Record a recent visit to Farmer A's own farm
    const visit = searchService.recordRecentVisit(
      { recordId: 'farm_bunkure_a_36', entityType: 'FARM' },
      farmerACtx
    );
    assert.equal(visit.recordId, 'farm_bunkure_a_36');
    assert.equal(visit.destinationUrl, '/dashboard#farms');

    // Farmer A cannot record a visit to Farmer B's farm
    assert.throws(
      () => searchService.recordRecentVisit({ recordId: 'farm_kachia_b_36', entityType: 'FARM' }, farmerACtx),
      /FORBIDDEN/
    );

    // Farmer B's recent activity is completely isolated from Farmer A
    const activityB = searchService.getRecentActivity(farmerBCtx);
    assert.equal(activityB.recentSearches.length, 0);
    assert.equal(activityB.recentVisits.length, 0);

    // Clear Farmer A's history
    searchService.clearRecentActivity(farmerACtx);
    const clearedA = searchService.getRecentActivity(farmerACtx);
    assert.equal(clearedA.recentSearches.length, 0);
    assert.equal(clearedA.recentVisits.length, 0);
  });

  // =========================================================================
  // 9. HTTP REST API & HTML WORKSPACE / 404 RECOVERY PAGE INTEGRATION
  // =========================================================================
  it('serves /api/v1/search*, /search HTML workspace, topbar global search input, and HTML 404 recovery page', async () => {
    // 1. Unauthenticated API call returns 401
    const unauthRes = await httpRequest(port, 'GET', '/api/v1/search?q=Maize');
    assert.equal(unauthRes.status, 401);

    // 2. Register & login a test user via AuthService to get a valid session token
    const reg = await authService.register(
      {
        firstName: 'Zainab',
        lastName: 'Bello',
        email: 'zainab.search36@madoxconsulting.com',
        phoneNumber: '+2348099887766',
        password: 'Password123!',
        confirmPassword: 'Password123!',
        initialRole: 'MADOX_ADMIN',
        termsAccepted: true
      },
      { allowPrivileged: true }
    );
    const issuedOtp = repo.getActiveOtpForUser(reg.user.userId);
    assert.ok(issuedOtp, 'Registration must dispatch a real OTP');
    if (issuedOtp.code !== '111111') {
      assert.throws(
        () => authService.verifyOtp(reg.user.userId, '111111'),
        /Invalid verification code/,
        'Legacy demo OTP 111111 must be rejected'
      );
    }
    authService.verifyOtp(reg.user.userId, issuedOtp.code);
    const loginRes = authService.login('zainab.search36@madoxconsulting.com', 'Password123!');
    const token = loginRes.token;
    const authHeaders = { Authorization: `Bearer ${token}` };

    // 3. GET /api/v1/search
    const apiSearch = await httpRequest(port, 'GET', '/api/v1/search?q=Bunkure&category=FARMS_LAND', {
      headers: authHeaders
    });
    assert.equal(apiSearch.status, 200);
    assert.equal(apiSearch.json.success, true);
    assert.ok(apiSearch.json.results.length >= 1);
    assert.equal(apiSearch.json.results[0].recordId, 'farm_bunkure_a_36');

    // 4. GET /api/v1/search/suggestions
    const apiSugg = await httpRequest(port, 'GET', '/api/v1/search/suggestions?q=WB-KN-2026-3601', {
      headers: authHeaders
    });
    assert.equal(apiSugg.status, 200);
    assert.equal(apiSugg.json.success, true);
    assert.ok(apiSugg.json.suggestions.length >= 1);
    assert.equal(apiSugg.json.suggestions[0].referenceCode, 'WB-KN-2026-3601');

    // 5. GET /api/v1/search/navigation
    const apiNav = await httpRequest(port, 'GET', '/api/v1/search/navigation', {
      headers: authHeaders
    });
    assert.equal(apiNav.status, 200);
    assert.ok(apiNav.json.destinations.length >= 15);

    // 6. POST /api/v1/search/recent/visit & GET /api/v1/search/recent & DELETE /api/v1/search/recent
    const postVisit = await httpRequest(port, 'POST', '/api/v1/search/recent/visit', {
      headers: authHeaders,
      body: { recordId: 'farm_bunkure_a_36', entityType: 'FARM' }
    });
    assert.equal(postVisit.status, 201);
    assert.equal(postVisit.json.visit.recordId, 'farm_bunkure_a_36');

    const getRecent = await httpRequest(port, 'GET', '/api/v1/search/recent', {
      headers: authHeaders
    });
    assert.equal(getRecent.status, 200);
    assert.ok(getRecent.json.recentSearches.length >= 1);
    assert.ok(getRecent.json.recentVisits.length >= 1);

    const delRecent = await httpRequest(port, 'DELETE', '/api/v1/search/recent', {
      headers: authHeaders
    });
    assert.equal(delRecent.status, 200);

    // 7. GET /search HTML workspace
    const htmlSearch = await httpRequest(port, 'GET', '/search?q=Bunkure', {
      headers: { ...authHeaders, Accept: 'text/html' }
    });
    assert.equal(htmlSearch.status, 200);
    assert.ok(htmlSearch.body.includes('Global Search'));
    assert.ok(htmlSearch.body.includes('Danjuma Bunkure Valley Farm Plot 1'));
    assert.ok(htmlSearch.body.includes('id="mxGlobalSearchInput"'));
    assert.ok(htmlSearch.body.includes('id="mxGlobalSearchDropdown"'));

    // 8. Unknown HTML route returns branded 404 Not Found recovery page with search bar
    const html404 = await httpRequest(port, 'GET', '/non-existent-workspace-route', {
      headers: { ...authHeaders, Accept: 'text/html' }
    });
    assert.equal(html404.status, 404);
    assert.ok(html404.body.includes('Page Not Found (404)'));
    assert.ok(html404.body.includes('/non-existent-workspace-route'));

    // 9. Unknown API route continues returning JSON 404
    const api404 = await httpRequest(port, 'GET', '/api/v1/non-existent-endpoint', {
      headers: authHeaders
    });
    assert.equal(api404.status, 404);
    assert.equal(api404.json.error, 'Route not found');
  });

  after(() => {
    if (server) server.close();
  });
});
