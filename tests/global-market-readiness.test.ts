/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP)
 * Phase 5 — Global Agricultural Market Readiness & Explainable Intelligence Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Verifies:
 * 1. Multi-currency configuration, exchange rates, decimal precision, stale rate protection & formatting
 * 2. Cross-currency settlement restrictions & payment rail guardrails
 * 3. Agricultural measurement units, dimensions & incompatible dimension rejection
 * 4. Commodity-specific packaging bridging (Tomato crates, Egg trays) & organization overrides
 * 5. 4-Tier regional configuration hierarchy resolution (Platform -> Country -> Org -> Project)
 * 6. Explainable intelligence taxonomy (VERIFIED_FACT, CALCULATED_METRIC, ESTIMATED_FORECAST)
 * 7. Epistemic honesty & insufficient data rejection for forecasts (< 3 observations)
 * 8. Global market trends, price indicators, storage risk & regional comparisons
 * 9. REST API endpoints for all market readiness capabilities
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { MarketReadinessService } from '../src/services/market-readiness-service.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';

describe('MAIP Phase 5 — Global Agricultural Market Readiness & Explainable Intelligence', () => {
  let repo: MatipRepository;
  let authService: AuthService;
  let authzService: AuthorizationService;
  let marketService: MarketReadinessService;
  let server: http.Server;
  let baseUrl: string;

  // Test admin account & token
  let adminToken: string;
  let adminUserId: string;
  let adminPartyId: string;
  const adminAuthCtx = {
    userId: 'usr_admin_p5',
    partyId: 'party_admin_p5',
    roles: ['MADOX_ADMIN']
  };

  const requestHelper = async (
    urlPath: string,
    options: {
      method?: string;
      headers?: Record<string, string>;
      body?: any;
    } = {}
  ): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: any; rawBody: string }> => {
    return new Promise((resolve, reject) => {
      const fullUrl = new URL(urlPath, baseUrl);
      const req = http.request(
        fullUrl,
        {
          method: options.method || 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...(options.headers || {})
          }
        },
        (res) => {
          let rawData = '';
          res.on('data', (chunk) => {
            rawData += chunk;
          });
          res.on('end', () => {
            let parsedBody = null;
            try {
              parsedBody = JSON.parse(rawData);
            } catch {
              parsedBody = rawData;
            }
            resolve({
              status: res.statusCode || 500,
              headers: res.headers,
              body: parsedBody,
              rawBody: rawData
            });
          });
        }
      );

      req.on('error', reject);
      if (options.body) {
        req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
      }
      req.end();
    });
  };

  before(async () => {
    repo = new MatipRepository();
    authService = new AuthService(repo);
    authzService = new AuthorizationService(repo);
    marketService = new MarketReadinessService(repo, authzService);

    const treasuryPartyId = 'party_treasury_p5';
    repo.saveParty({
      partyId: treasuryPartyId,
      legalName: 'MAIP Platform Treasury',
      partyType: 'INTERNAL_TREASURY',
      roles: ['PLATFORM_OPERATOR'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    server = createServer(repo, treasuryPartyId);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const address = server.address() as any;
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });

    // Create Admin User for authenticated tests
    adminUserId = 'usr_admin_p5';
    adminPartyId = 'party_admin_p5';
    repo.saveUser({
      userId: adminUserId,
      email: 'admin.market@madox.com',
      passwordHash: 'hashed_pw',
      firstName: 'Amina',
      lastName: 'Balarabe',
      phone: '+2348099990001',
      accountStatus: 'ACTIVE',
      roles: ['MADOX_ADMIN'],
      partyId: adminPartyId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    repo.saveParty({
      partyId: adminPartyId,
      legalName: 'Madox Platform Governance',
      partyType: 'INTERNAL_ADMIN',
      roles: ['MADOX_ADMIN'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    const session = authService.createSession(adminUserId, '127.0.0.1', 'P5 Market Test Agent');
    adminToken = session.token;
  });

  after(() => {
    if (server) server.close();
  });

  // =========================================================================
  // 1. MULTI-CURRENCY SUPPORT & DECIMAL-SAFE ENGINE
  // =========================================================================
  describe('1. Multi-Currency Support & Decimal Precision', () => {
    it('1.1 should bootstrap default standardized currencies with NGN as base', () => {
      const currencies = marketService.listCurrencies();
      assert.ok(currencies.length >= 7, 'Should support at least 7 major African and international currencies');
      
      const ngn = marketService.getCurrency('NGN');
      assert.equal(ngn.code, 'NGN');
      assert.equal(ngn.isBaseCurrency, true);
      assert.equal(ngn.decimalPlaces, 2);
      assert.equal(ngn.symbol, '₦');
      assert.equal(ngn.settlementSupported, true);

      const usd = marketService.getCurrency('USD');
      assert.equal(usd.code, 'USD');
      assert.equal(usd.isBaseCurrency, false);
      assert.equal(usd.decimalPlaces, 2);
    });

    it('1.2 should format currency amounts according to currency configuration', () => {
      const ngnFormatted = marketService.formatMoney({ amount: 1250500.5, currency: 'NGN' });
      assert.equal(ngnFormatted, '₦1,250,500.50');

      const usdFormatted = marketService.formatMoney({ amount: 4500.75, currency: 'USD' });
      assert.equal(usdFormatted, '$4,500.75');

      const eurFormatted = marketService.formatMoney({ amount: 1000, currency: 'EUR' });
      assert.equal(eurFormatted, '€1.000,00');
    });

    it('1.3 should execute currency conversion and record rate provenance', () => {
      // 1 USD = 1620.50 NGN (Authoritative Seed Benchmark)
      const conversion = marketService.convertCurrency(100, 'USD', 'NGN', false, adminPartyId);
      assert.equal(conversion.originalAmount, 100);
      assert.equal(conversion.originalCurrency, 'USD');
      assert.equal(conversion.targetCurrency, 'NGN');
      assert.equal(conversion.convertedAmount, 162050);
      assert.equal(conversion.appliedRate, 1620.5);
      assert.equal(conversion.rateSource, 'CENTRAL_BANK');
      assert.ok(conversion.isStaleRate === false);

      // Inverse: 162,050 NGN to USD
      const inverse = marketService.convertCurrency(162050, 'NGN', 'USD');
      assert.equal(inverse.convertedAmount, 100);
      assert.equal(inverse.appliedRate, 1 / 1620.5);
    });

    it('1.4 should reject stale exchange rates unless allowStale is explicitly requested', () => {
      // Register a stale rate from 60 days ago
      const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 3600 * 1000).toISOString();
      marketService.setExchangeRate({
        fromCurrency: 'EUR',
        toCurrency: 'NGN',
        rate: 1600,
        source: 'Historical Stale Source',
        effectiveDate: sixtyDaysAgo,
        isVerified: true
      }, adminAuthCtx);

      // Attempting conversion without allowStale must throw STALE_EXCHANGE_RATE
      assert.throws(() => {
        marketService.convertCurrency(50, 'EUR', 'NGN', false);
      }, (err: any) => err.message.includes('STALE_EXCHANGE_RATE'));

      // If allowStale is true, conversion proceeds with explicit warning flag
      const result = marketService.convertCurrency(50, 'EUR', 'NGN', true);
      assert.equal(result.convertedAmount, 80000);
      assert.equal(result.isStaleRate, true);
      assert.ok(result.staleWarning?.includes('stale'));
    });

    it('1.5 should enforce cross-currency settlement guardrails (Sudo Africa domestic ACH)', () => {
      // NGN to NGN settlement is allowed
      const ngnCheck = marketService.checkCrossCurrencySettlementAllowed('NGN', 'NGN');
      assert.equal(ngnCheck.allowed, true);

      // USD payout on domestic NGN rails must be blocked
      const usdCheck = marketService.checkCrossCurrencySettlementAllowed('USD', 'USD');
      assert.equal(usdCheck.allowed, false);
      assert.ok(usdCheck.reason?.includes('Sudo Africa payment rail only supports domestic NGN disbursements'));

      // Cross-currency conversion at payout time (USD -> NGN payout) without pre-conversion must be rejected
      const crossCheck = marketService.checkCrossCurrencySettlementAllowed('USD', 'NGN');
      assert.equal(crossCheck.allowed, false);
      assert.ok(crossCheck.reason?.includes('Cross-currency payout requires pre-settlement currency conversion'));
    });
  });

  // =========================================================================
  // 2. AGRICULTURAL MEASUREMENT UNITS & DIMENSION INTEGRITY
  // =========================================================================
  describe('2. Agricultural Measurement Units & Dimension Safety', () => {
    it('2.1 should bootstrap standardized units across all 5 agricultural dimensions', () => {
      const massUnits = marketService.listUnits('MASS');
      assert.ok(massUnits.some(u => u.code === 'KG'));
      assert.ok(massUnits.some(u => u.code === 'MT'));
      assert.ok(massUnits.some(u => u.code === 'G'));
      assert.ok(massUnits.some(u => u.code === 'LB'));

      const areaUnits = marketService.listUnits('AREA');
      assert.ok(areaUnits.some(u => u.code === 'HA'));
      assert.ok(areaUnits.some(u => u.code === 'ACRE'));
      assert.ok(areaUnits.some(u => u.code === 'SQM'));

      const packagingUnits = marketService.listUnits('PACKAGING');
      assert.ok(packagingUnits.some(u => u.code === 'CRATE'));
      assert.ok(packagingUnits.some(u => u.code === 'BAG_50KG'));
      assert.ok(packagingUnits.some(u => u.code === 'BUNCH'));
    });

    it('2.2 should safely convert quantities within the same dimension', () => {
      // 2.5 MT to KG = 2500 KG
      const mtToKg = marketService.convertUnit(2.5, 'MT', 'KG');
      assert.equal(mtToKg.convertedQuantity, 2500);
      assert.equal(mtToKg.conversionFactor, 1000);
      assert.equal(mtToKg.originalUnit, 'MT');
      assert.equal(mtToKg.targetUnit, 'KG');

      // 10 Hectares to Acres (1 ha ~ 2.47105 acres)
      const haToAcre = marketService.convertUnit(10, 'HA', 'ACRE');
      assert.ok(Math.abs(haToAcre.convertedQuantity - 24.7105) < 0.01);

      // 5 Liters to Milliliters
      const lToMl = marketService.convertUnit(5, 'L', 'ML');
      assert.equal(lToMl.convertedQuantity, 5000);
    });

    it('2.3 should strictly reject incompatible dimension conversions (e.g. Area -> Mass)', () => {
      assert.throws(() => {
        marketService.convertUnit(10, 'HA', 'KG');
      }, (err: any) => err.message.includes('INCOMPATIBLE_DIMENSIONS_ERROR'));

      assert.throws(() => {
        marketService.convertUnit(100, 'L', 'KG'); // Volume to Mass without density
      }, (err: any) => err.message.includes('INCOMPATIBLE_DIMENSIONS_ERROR'));

      assert.throws(() => {
        marketService.convertUnit(50, 'SQM', 'COUNT');
      }, (err: any) => err.message.includes('INCOMPATIBLE_DIMENSIONS_ERROR'));
    });

    it('2.4 should convert commodity-specific packaging units with authentic bridging factors', () => {
      // Default Tomato Crate = 25 KG
      const tomatoCrates = marketService.convertUnit(10, 'CRATE', 'KG', { commodityCode: 'TOMATO' });
      assert.equal(tomatoCrates.convertedQuantity, 250);
      assert.equal(tomatoCrates.isCommoditySpecific, true);
      assert.equal(tomatoCrates.commodityCode, 'TOMATO');

      // Tomato reverse: 500 KG to Crates = 20 Crates
      const kgToTomatoCrates = marketService.convertUnit(500, 'KG', 'CRATE', { commodityCode: 'TOMATO' });
      assert.equal(kgToTomatoCrates.convertedQuantity, 20);

      // Eggs Crate = 30 COUNT (dimension bridge to COUNT)
      const eggCrates = marketService.convertUnit(4, 'CRATE', 'COUNT', { commodityCode: 'EGGS' });
      assert.equal(eggCrates.convertedQuantity, 120);

      // Standard Bag 50kg to MT
      const bagsToMt = marketService.convertUnit(40, 'BAG_50KG', 'MT');
      assert.equal(bagsToMt.convertedQuantity, 2);
    });

    it('2.5 should reject unmapped commodity packaging conversion without guessing weights', () => {
      assert.throws(() => {
        marketService.convertUnit(10, 'CRATE', 'KG', { commodityCode: 'UNKNOWN_HERB' });
      }, (err: any) => err.message.includes('No packaging definition found'));
    });

    it('2.6 should allow organization and project-level packaging definitions and enforce precedence', () => {
      // Register custom project packaging: Organic Tomato crate = 20 KG instead of default 25 KG
      marketService.registerPackagingDefinition({
        commodityCode: 'TOMATO',
        unitCode: 'CRATE',
        standardWeightKg: 20,
        organizationId: 'org_cadbury',
        projectId: 'proj_organic_tomato',
        description: 'Specially padded 20kg export tomato crates'
      }, adminAuthCtx);

      // When queried with project context, should use 20 KG/crate
      const projConversion = marketService.convertUnit(10, 'CRATE', 'KG', {
        commodityCode: 'TOMATO',
        organizationId: 'org_cadbury',
        projectId: 'proj_organic_tomato'
      });
      assert.equal(projConversion.convertedQuantity, 200);

      // When queried without project context, should fall back to platform default 25 KG/crate
      const defaultConversion = marketService.convertUnit(10, 'CRATE', 'KG', {
        commodityCode: 'TOMATO'
      });
      assert.equal(defaultConversion.convertedQuantity, 250);
    });
  });

  // =========================================================================
  // 3. 4-TIER REGIONAL CONFIGURATION HIERARCHY
  // =========================================================================
  describe('3. 4-Tier Regional Configuration Hierarchy', () => {
    it('3.1 should return platform defaults for undefined context', () => {
      const config = marketService.getRegionalConfig({});
      assert.equal(config.tier, 'PLATFORM_DEFAULT');
      assert.equal(config.countryCode, 'NG');
      assert.equal(config.defaultCurrency, 'NGN');
      assert.equal(config.timezone, 'Africa/Lagos');
      assert.equal(config.locale, 'en-NG');
      assert.equal(config.preferredMassUnit, 'KG');
      assert.equal(config.preferredAreaUnit, 'HA');
    });

    it('3.2 should resolve country-tier defaults (e.g. Kenya -> KES, Africa/Nairobi)', () => {
      const keConfig = marketService.getRegionalConfig({ countryCode: 'KE' });
      assert.equal(keConfig.tier, 'COUNTRY');
      assert.equal(keConfig.countryCode, 'KE');
      assert.equal(keConfig.countryName, 'Kenya');
      assert.equal(keConfig.defaultCurrency, 'KES');
      assert.equal(keConfig.timezone, 'Africa/Nairobi');
      assert.equal(keConfig.locale, 'en-KE');
    });

    it('3.3 should resolve organization overrides above country defaults', () => {
      // Set Org override for an international exporter
      marketService.setRegionalConfig({
        id: 'cfg_org_export',
        tier: 'ORGANIZATION',
        organizationId: 'org_global_traders',
        countryCode: 'NG',
        countryName: 'Nigeria',
        defaultCurrency: 'USD',
        supportedCurrencies: ['USD', 'EUR', 'NGN'],
        timezone: 'UTC',
        locale: 'en-GB',
        preferredMassUnit: 'MT',
        preferredAreaUnit: 'HA',
        dateFormat: 'DD/MM/YYYY',
        decimalSeparator: '.',
        thousandsSeparator: ',',
        taxAuthorityName: 'Global Revenue Hub',
        withholdingTaxRatePercent: 5,
        permittedTransactionTypes: ['COMMODITY_ORDER', 'ESCROW_PAYMENT', 'QUALITY_DISPUTE']
      }, adminAuthCtx);

      const orgConfig = marketService.getRegionalConfig({
        organizationId: 'org_global_traders',
        countryCode: 'NG'
      });
      assert.equal(orgConfig.tier, 'ORGANIZATION');
      assert.equal(orgConfig.defaultCurrency, 'USD');
      assert.equal(orgConfig.timezone, 'UTC');
      assert.equal(orgConfig.preferredMassUnit, 'MT');
    });

    it('3.4 should resolve project-tier overrides at highest priority', () => {
      // Set Project-specific configuration
      marketService.setRegionalConfig({
        id: 'cfg_proj_local',
        tier: 'PROJECT',
        organizationId: 'org_global_traders',
        projectId: 'proj_kano_sorghum',
        countryCode: 'NG',
        countryName: 'Nigeria',
        defaultCurrency: 'NGN',
        supportedCurrencies: ['NGN'],
        timezone: 'Africa/Lagos',
        locale: 'en-NG',
        preferredMassUnit: 'BAG_50KG',
        preferredAreaUnit: 'HA',
        dateFormat: 'YYYY-MM-DD',
        decimalSeparator: '.',
        thousandsSeparator: ',',
        taxAuthorityName: 'Kano State Internal Revenue Service',
        withholdingTaxRatePercent: 2.5,
        permittedTransactionTypes: ['COMMODITY_ORDER', 'ESCROW_PAYMENT']
      }, adminAuthCtx);

      const projConfig = marketService.getRegionalConfig({
        organizationId: 'org_global_traders',
        projectId: 'proj_kano_sorghum',
        countryCode: 'NG'
      });
      assert.equal(projConfig.tier, 'PROJECT');
      assert.equal(projConfig.defaultCurrency, 'NGN');
      assert.equal(projConfig.preferredMassUnit, 'BAG_50KG');
      assert.equal(projConfig.withholdingTaxRatePercent, 2.5);
    });
  });

  // =========================================================================
  // 4. EXPLAINABLE AGRICULTURAL INTELLIGENCE TAXONOMY
  // =========================================================================
  describe('4. Explainable Agricultural Intelligence Taxonomy', () => {
    it('4.1 should label authoritative empirical records as VERIFIED_FACT with zero uncertainty', () => {
      const fact = marketService.labelVerifiedFact(
        { lotId: 'LOT_TOMATO_001', netWeightKg: 1500, moistureContent: 12.4 },
        {
          dataSource: 'Certified Weighbridge Terminal #4 at Dawanau Grain Market',
          referencePeriod: '2026-10-14T08:30:00Z',
          dataFreshnessTimestamp: '2026-10-14T08:35:00Z',
          assumptions: ['Calibrated under ISO 17025 standards on 2026-10-01']
        }
      );

      assert.equal(fact.provenance.classification, 'VERIFIED_FACT');
      assert.equal(fact.provenance.confidenceScore, 1.0);
      assert.equal(fact.provenance.uncertaintyBounds.marginOfError, 0);
      assert.equal(fact.provenance.uncertaintyBounds.lowerBound, 1500);
      assert.equal(fact.provenance.uncertaintyBounds.upperBound, 1500);
      assert.equal(fact.data.netWeightKg, 1500);
    });

    it('4.2 should label derived figures as CALCULATED_METRIC with reproducible formula', () => {
      const metric = marketService.labelCalculatedMetric(
        { grossEarnings: 1500000, netSupplierPayable: 1425000 },
        'netSupplierPayable = grossEarnings - (grossEarnings * platformCommissionRate)',
        [
          { name: 'grossEarnings', value: 1500000, source: 'Order #ORD_991 payment escrow' },
          { name: 'platformCommissionRate', value: 0.05, source: 'Tier 1 Platform Commission Table' }
        ],
        {
          dataSource: 'MAIP Automated Calculation Engine (ACE)',
          referencePeriod: '2026-10-14',
          dataFreshnessTimestamp: new Date().toISOString(),
          assumptions: ['No prior dispute hold', 'Supplier standard 5% platform tier']
        }
      );

      assert.equal(metric.provenance.classification, 'CALCULATED_METRIC');
      assert.equal(metric.provenance.confidenceScore, 1.0);
      assert.equal(metric.provenance.calculationFormula, 'netSupplierPayable = grossEarnings - (grossEarnings * platformCommissionRate)');
      assert.equal(metric.provenance.calculationInputs?.length, 2);
    });

    it('4.3 should strictly reject forecasts with INSUFFICIENT_DATA when observations < 3 without fabricating estimates', () => {
      const sparseData = [
        { date: '2026-09-01', value: 25000 },
        { date: '2026-10-01', value: 26000 }
      ];

      const forecast = marketService.generateExplainableForecast({
        commodityCode: 'SESAME',
        historicalDataPoints: sparseData,
        horizonPeriods: 3,
        metricName: 'Average Price per MT',
        unit: 'MT'
      });

      assert.equal(forecast.provenance.classification, 'ESTIMATED_FORECAST');
      assert.equal(forecast.isSufficientData, false);
      assert.equal(forecast.provenance.confidenceScore, 0.0);
      assert.ok(forecast.insufficientDataReason?.includes('Insufficient historical observations'));
      assert.equal(forecast.forecastPoints.length, 0);
      assert.ok(forecast.provenance.methodExplanation.includes('Refused to estimate'));
    });

    it('4.4 should generate rigorous forecasts with statistical confidence bounds when observations >= 3', () => {
      const historicalPoints = [
        { date: '2026-05-01', value: 200000 },
        { date: '2026-06-01', value: 210000 },
        { date: '2026-07-01', value: 225000 },
        { date: '2026-08-01', value: 238000 },
        { date: '2026-09-01', value: 250000 }
      ];

      const forecast = marketService.generateExplainableForecast({
        commodityCode: 'MAIZE',
        historicalDataPoints: historicalPoints,
        horizonPeriods: 3,
        metricName: 'Maize Price per MT',
        unit: 'MT'
      });

      assert.equal(forecast.isSufficientData, true);
      assert.equal(forecast.provenance.classification, 'ESTIMATED_FORECAST');
      assert.ok(forecast.provenance.confidenceScore > 0.5);
      assert.equal(forecast.forecastPoints.length, 3);

      // Verify trend slope is positive (increasing prices)
      assert.ok((forecast.modelParameters?.trendSlope || 0) > 0);

      // Verify each forecast point has valid upper and lower bounds
      for (const pt of forecast.forecastPoints) {
        assert.ok(pt.projectedValue > 250000);
        assert.ok(pt.uncertaintyBounds.lowerBound <= pt.projectedValue);
        assert.ok(pt.uncertaintyBounds.upperBound >= pt.projectedValue);
        assert.ok(pt.confidenceScore > 0 && pt.confidenceScore <= 1.0);
      }
    });
  });

  // =========================================================================
  // 5. GLOBAL AGRICULTURAL MARKET CAPABILITIES & INDICATORS
  // =========================================================================
  describe('5. Global Agricultural Market Capabilities & Price Indicators', () => {
    it('5.1 should compute commodity market trends, price volatility and storage risk', () => {
      const trends = marketService.getCommodityMarketTrends('TOMATO', 'NG-KN');
      assert.equal(trends.commodityCode, 'TOMATO');
      assert.equal(trends.currency, 'NGN');
      assert.equal(trends.unit, 'CRATE');
      assert.ok(['BULLISH', 'BEARISH', 'STABLE'].includes(trends.trendDirection));
      assert.ok(['LOW', 'MODERATE', 'HIGH', 'CRITICAL'].includes(trends.storageRiskIndicator));
      assert.ok(trends.historicalPrices.length >= 3);
      assert.ok(trends.provenance.classification === 'CALCULATED_METRIC');
    });

    it('5.2 should compare regional agricultural markets and compute price spreads', () => {
      const comparison = marketService.compareRegionalMarkets('MAIZE', ['NG-KN', 'NG-LA', 'KE-NAI']);
      assert.equal(comparison.commodityCode, 'MAIZE');
      assert.equal(comparison.baseCurrency, 'NGN');
      assert.equal(comparison.regions.length, 3);
      assert.ok(comparison.priceSpread.absoluteSpread >= 0);
      assert.ok(comparison.priceSpread.percentageSpread >= 0);
      assert.ok(comparison.arbitrageOpportunitySummary.length > 0);
    });
  });

  // =========================================================================
  // 6. REST API ENDPOINTS
  // =========================================================================
  describe('6. Phase 5 REST API Endpoints', () => {
    it('6.1 GET /api/v1/market/currencies should return all active currencies', async () => {
      const res = await requestHelper('/api/v1/market/currencies');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.currencies));
      assert.ok(res.body.currencies.some((c: any) => c.code === 'NGN'));
      assert.ok(res.body.currencies.some((c: any) => c.code === 'USD'));
    });

    it('6.2 GET /api/v1/market/currencies/:code should return currency config or 404', async () => {
      const res = await requestHelper('/api/v1/market/currencies/NGN');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.currency.code, 'NGN');

      const notFoundRes = await requestHelper('/api/v1/market/currencies/XYZ');
      assert.equal(notFoundRes.status, 404);
    });

    it('6.3 POST /api/v1/market/currencies/convert should convert monetary amounts', async () => {
      const res = await requestHelper('/api/v1/market/currencies/convert', {
        method: 'POST',
        body: {
          amount: 200,
          from: 'USD',
          to: 'NGN'
        }
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.originalAmount, 200);
      assert.equal(res.body.convertedAmount, 324100);
    });

    it('6.4 POST /api/v1/market/settlement-check should check cross-currency payout feasibility', async () => {
      const resAllowed = await requestHelper('/api/v1/market/settlement-check', {
        method: 'POST',
        body: { sourceCurrency: 'NGN', payoutCurrency: 'NGN' }
      });
      assert.equal(resAllowed.status, 200);
      assert.equal(resAllowed.body.allowed, true);

      const resBlocked = await requestHelper('/api/v1/market/settlement-check', {
        method: 'POST',
        body: { sourceCurrency: 'USD', payoutCurrency: 'USD' }
      });
      assert.equal(resBlocked.status, 200);
      assert.equal(resBlocked.body.allowed, false);
      assert.ok(resBlocked.body.reason.includes('Sudo Africa'));
    });

    it('6.5 GET /api/v1/market/units should return units filtered by dimension', async () => {
      const res = await requestHelper('/api/v1/market/units?dimension=MASS');
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.units.every((u: any) => u.dimension === 'MASS'));
    });

    it('6.6 POST /api/v1/market/units/convert should convert units and reject incompatible dimensions', async () => {
      // Valid conversion
      const validRes = await requestHelper('/api/v1/market/units/convert', {
        method: 'POST',
        body: { quantity: 5, fromUnit: 'MT', toUnit: 'KG' }
      });
      assert.equal(validRes.status, 200);
      assert.equal(validRes.body.convertedQuantity, 5000);

      // Incompatible conversion
      const invalidRes = await requestHelper('/api/v1/market/units/convert', {
        method: 'POST',
        body: { quantity: 10, fromUnit: 'HA', toUnit: 'KG' }
      });
      assert.equal(invalidRes.status, 400);
      assert.ok(invalidRes.body.error.includes('INCOMPATIBLE_DIMENSIONS_ERROR'));
    });

    it('6.7 GET & PUT /api/v1/market/regional-config should read and update regional settings', async () => {
      // GET Kenya config
      const getRes = await requestHelper('/api/v1/market/regional-config?countryCode=KE');
      assert.equal(getRes.status, 200);
      assert.equal(getRes.body.config.countryCode, 'KE');
      assert.equal(getRes.body.config.defaultCurrency, 'KES');

      // PUT org config with auth
      const putRes = await requestHelper('/api/v1/market/regional-config', {
        method: 'PUT',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: {
          id: 'cfg_api_org',
          tier: 'ORGANIZATION',
          organizationId: 'org_api_test',
          countryCode: 'GH',
          countryName: 'Ghana',
          defaultCurrency: 'GHS',
          supportedCurrencies: ['GHS', 'USD'],
          timezone: 'Africa/Accra',
          locale: 'en-GH',
          preferredMassUnit: 'KG',
          preferredAreaUnit: 'HA',
          dateFormat: 'YYYY-MM-DD',
          decimalSeparator: '.',
          thousandsSeparator: ',',
          withholdingTaxRatePercent: 3,
          permittedTransactionTypes: ['COMMODITY_ORDER']
        }
      });
      assert.equal(putRes.status, 200);
      assert.equal(putRes.body.config.defaultCurrency, 'GHS');
    });

    it('6.8 GET /api/v1/market/trends should return market price trends', async () => {
      const res = await requestHelper('/api/v1/market/trends?commodityCode=TOMATO');
      assert.equal(res.status, 200);
      assert.equal(res.body.trends.commodityCode, 'TOMATO');
      assert.ok(res.body.trends.currentPrice > 0);
    });

    it('6.9 POST /api/v1/market/forecast should return explainable forecast results', async () => {
      const res = await requestHelper('/api/v1/market/forecast', {
        method: 'POST',
        body: {
          commodityCode: 'SOYBEANS',
          historicalDataPoints: [
            { date: '2026-06-01', value: 450000 },
            { date: '2026-07-01', value: 470000 },
            { date: '2026-08-01', value: 490000 },
            { date: '2026-09-01', value: 520000 }
          ],
          horizonPeriods: 2,
          metricName: 'Price per MT',
          unit: 'MT'
        }
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.forecast.isSufficientData, true);
      assert.equal(res.body.forecast.forecastPoints.length, 2);
    });

    it('6.10 GET /api/v1/market/regional-comparison should compare multiple markets', async () => {
      const res = await requestHelper('/api/v1/market/regional-comparison?commodityCode=MAIZE&regionCodes=NG-KN,NG-LA');
      assert.equal(res.status, 200);
      assert.equal(res.body.comparison.commodityCode, 'MAIZE');
      assert.equal(res.body.comparison.regions.length, 2);
    });
  });
});
