/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 38 — System Configuration, Business Rules & Platform Settings Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { SystemConfigurationService } from '../src/services/system-configuration-service.ts';
import { ReportingAnalyticsService } from '../src/services/reporting-analytics-service.ts';
import { ComplianceApprovalService } from '../src/services/compliance-approval-service.ts';
import { InventoryService } from '../src/services/inventory-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthorizationContext } from '../src/types/authorization.ts';

function requestJson(
  port: number,
  method: string,
  path: string,
  body?: unknown,
  cookie?: string,
  accept = 'application/json'
): Promise<{ status: number; data: any; raw: string }> {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : undefined;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          Accept: accept,
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
              }
            : {}),
          ...(cookie ? { Cookie: cookie } : {})
        }
      },
      res => {
        let raw = '';
        res.on('data', chunk => (raw += chunk));
        res.on('end', () => {
          let data: any = null;
          try {
            data = JSON.parse(raw);
          } catch {
            data = raw;
          }
          resolve({ status: res.statusCode || 500, data, raw });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Module 38: System Configuration, Business Rules & Platform Settings', () => {
  const adminCtx: AuthorizationContext = {
    userId: 'usr_madox_admin',
    partyId: 'pty_madox_admin',
    roles: ['MADOX_ADMIN'],
    organizationId: 'ORG-MADOX-HQ'
  };

  const financierCtx: AuthorizationContext = {
    userId: 'usr_financier_01',
    partyId: 'pty_financier_01',
    roles: ['FINANCIER'],
    organizationId: 'ORG-MADOX-HQ'
  };

  const kanoPmCtx: AuthorizationContext = {
    userId: 'usr_pm_kano',
    partyId: 'pty_pm_kano',
    roles: ['PROGRAMME_MANAGER'],
    organizationId: 'ORG-KANO-01',
    projectId: 'PROJ-KANO-2026'
  };

  const farmerCtx: AuthorizationContext = {
    userId: 'usr_farmer_01',
    partyId: 'pty_farmer_01',
    roles: ['FARMER']
  };

  it('1. resolves 4-tier configuration inheritance accurately (Platform Default -> Organization -> Project -> Operational Context)', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);
    const key = 'reporting.warehouse_utilization_warning_pct';

    // Tier 1: Platform Default (85%)
    const baseRes = service.resolveEffectiveConfiguration<number>(adminCtx, key);
    assert.equal(baseRes.effectiveValue, 85);
    assert.equal(baseRes.effectiveSourceScope, 'PLATFORM_DEFAULT');
    assert.equal(baseRes.isOverridden, false);

    // Tier 2: Organization Override (80% for ORG-KANO-01)
    service.upsertConfigurationValue(kanoPmCtx, {
      key,
      scope: 'ORGANIZATION',
      organizationId: 'ORG-KANO-01',
      value: 80,
      changeReason: 'Tighter warehouse congestion warning for Kano Cooperative Union'
    });

    const orgRes = service.resolveEffectiveConfiguration<number>(adminCtx, key, {
      organizationId: 'ORG-KANO-01'
    });
    assert.equal(orgRes.effectiveValue, 80);
    assert.equal(orgRes.effectiveSourceScope, 'ORGANIZATION');
    assert.equal(orgRes.isOverridden, true);

    // Other organizations still inherit Platform Default (85%)
    const otherOrgRes = service.resolveEffectiveConfiguration<number>(adminCtx, key, {
      organizationId: 'ORG-KADUNA-02'
    });
    assert.equal(otherOrgRes.effectiveValue, 85);
    assert.equal(otherOrgRes.effectiveSourceScope, 'PLATFORM_DEFAULT');

    // Tier 3: Project Override (75% for PROJ-KANO-2026)
    service.upsertConfigurationValue(kanoPmCtx, {
      key,
      scope: 'PROJECT',
      organizationId: 'ORG-KANO-01',
      projectId: 'PROJ-KANO-2026',
      value: 75,
      changeReason: 'Peak wet-season harvest intake buffer for Kano 2026 project'
    });

    const projRes = service.resolveEffectiveConfiguration<number>(adminCtx, key, {
      organizationId: 'ORG-KANO-01',
      projectId: 'PROJ-KANO-2026'
    });
    assert.equal(projRes.effectiveValue, 75);
    assert.equal(projRes.effectiveSourceScope, 'PROJECT');

    // Tier 4: Operational Context Override (70% for WH-KANO-BONDED-01)
    service.upsertConfigurationValue(kanoPmCtx, {
      key,
      scope: 'OPERATIONAL_CONTEXT',
      organizationId: 'ORG-KANO-01',
      projectId: 'PROJ-KANO-2026',
      operationalContextId: 'WH-KANO-BONDED-01',
      value: 70,
      changeReason: 'Specific silo ventilation ceiling at Kano Bonded Warehouse 01'
    });

    const opRes = service.resolveEffectiveConfiguration<number>(adminCtx, key, {
      organizationId: 'ORG-KANO-01',
      projectId: 'PROJ-KANO-2026',
      operationalContextId: 'WH-KANO-BONDED-01'
    });
    assert.equal(opRes.effectiveValue, 70);
    assert.equal(opRes.effectiveSourceScope, 'OPERATIONAL_CONTEXT');
    assert.equal(opRes.inheritanceChain.length, 4);
    const winningStep = opRes.inheritanceChain.find(s => s.isWinningValue);
    assert.equal(winningStep?.scope, 'OPERATIONAL_CONTEXT');
    assert.equal(winningStep?.value, 70);
  });

  it('2. blocks lower-level overrides on protected platform rules and enforces allowedScopes & secret exclusion guardrails', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);

    // Protected Platform Rule cannot be overridden at ORGANIZATION or PROJECT scope even by MADOX_ADMIN
    assert.throws(
      () =>
        service.upsertConfigurationValue(adminCtx, {
          key: 'organization.require_verified_kyc_for_payout',
          scope: 'ORGANIZATION',
          organizationId: 'ORG-KANO-01',
          value: false,
          changeReason: 'Attempt to bypass KYC for organization'
        }),
      /PROTECTED_PLATFORM_RULE/
    );

    assert.throws(
      () =>
        service.upsertConfigurationValue(adminCtx, {
          key: 'security.enforce_immutable_audit_chain',
          scope: 'PROJECT',
          projectId: 'PROJ-KANO-2026',
          value: false,
          changeReason: 'Attempt to disable immutable audit chain'
        }),
      /PROTECTED_PLATFORM_RULE/
    );

    // Scope restriction: general.support_sla_critical_hours only allows PLATFORM_DEFAULT and ORGANIZATION
    assert.throws(
      () =>
        service.upsertConfigurationValue(adminCtx, {
          key: 'general.support_sla_critical_hours',
          scope: 'PROJECT',
          projectId: 'PROJ-KANO-2026',
          value: 8,
          changeReason: 'Attempt project-level override on org-only SLA setting'
        }),
      /SCOPE_NOT_ALLOWED/
    );

    // Secret / Credential Guardrail blocks secret keys and connection strings
    assert.throws(
      () =>
        service.upsertConfigurationValue(adminCtx, {
          key: 'payment.sudo_africa_api_key',
          scope: 'PLATFORM_DEFAULT',
          value: 'val_123',
          changeReason: 'Attempt to store API key in config'
        }),
      /SECURITY_GUARDRAIL_VIOLATION/
    );

    assert.throws(
      () =>
        service.resolveEffectiveConfiguration(adminCtx, 'security.jwt_signing_key'),
      /SECURITY_GUARDRAIL_VIOLATION/
    );
  });

  it('3. enforces server-side value validation, previews effective outcomes, and supports atomic batch updates', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);

    // Out-of-range numeric value (min 50, max 99)
    const badPreview = service.previewConfigurationChange(adminCtx, {
      key: 'reporting.warehouse_utilization_warning_pct',
      scope: 'PLATFORM_DEFAULT',
      value: 120,
      changeReason: 'Testing invalid percentage above 100'
    });
    assert.equal(badPreview.validationPassed, false);
    assert.ok(badPreview.validationErrors.some(e => e.includes('exceeds maximum allowed ceiling')));

    // Valid preview shows affected consumer services and effective outcome transition
    const validPreview = service.previewConfigurationChange(adminCtx, {
      key: 'inventory.low_stock_warning_threshold_mt',
      scope: 'ORGANIZATION',
      organizationId: 'ORG-KANO-01',
      value: 25,
      changeReason: 'Increase low-stock buffer for Kano cooperative'
    });
    assert.equal(validPreview.validationPassed, true);
    assert.equal(validPreview.currentEffectiveValue, 10);
    assert.equal(validPreview.proposedEffectiveValue, 25);
    assert.equal(validPreview.willChangeEffectiveOutcome, true);
    assert.ok(validPreview.affectedConsumerServices.includes('InventoryService'));

    // Atomic batch update: if second item fails validation, first item must NOT be applied
    assert.throws(
      () =>
        service.batchUpdateConfiguration(adminCtx, [
          {
            key: 'general.default_currency',
            scope: 'ORGANIZATION',
            organizationId: 'ORG-KANO-01',
            value: 'USD',
            changeReason: 'Valid currency override in batch'
          },
          {
            key: 'general.default_currency',
            scope: 'PLATFORM_DEFAULT',
            value: 'INVALID_CURRENCY',
            changeReason: 'Invalid currency code in batch'
          }
        ]),
      /BATCH_VALIDATION_FAILED/
    );

    const afterFailedBatch = service.resolveEffectiveConfiguration(adminCtx, 'general.default_currency', {
      organizationId: 'ORG-KANO-01'
    });
    assert.equal(afterFailedBatch.effectiveValue, 'NGN');
    assert.equal(afterFailedBatch.effectiveSourceScope, 'PLATFORM_DEFAULT');
  });

  it('4. enforces optimistic concurrency, tracks version history, and performs safe forward-versioned rollback', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);
    const key = 'notifications.expiry_reminder_lead_days';

    // Update Platform Default from v1 (30 days) -> v2 (45 days)
    const v2Result = service.upsertConfigurationValue(adminCtx, {
      key,
      scope: 'PLATFORM_DEFAULT',
      value: 45,
      expectedVersion: 1,
      changeReason: 'Extend compliance expiry lead time to 45 days'
    });
    assert.equal(v2Result.scopedValue.version, 2);
    assert.equal(v2Result.effectiveResolution.effectiveValue, 45);

    // Stale expectedVersion (v1 instead of v2) must throw CONCURRENCY_CONFLICT
    assert.throws(
      () =>
        service.upsertConfigurationValue(adminCtx, {
          key,
          scope: 'PLATFORM_DEFAULT',
          value: 60,
          expectedVersion: 1,
          changeReason: 'Stale concurrent update attempt'
        }),
      /CONCURRENCY_CONFLICT/
    );

    // Update v2 (45) -> v3 (60)
    const v3Result = service.upsertConfigurationValue(adminCtx, {
      key,
      scope: 'PLATFORM_DEFAULT',
      value: 60,
      expectedVersion: 2,
      changeReason: 'Extend compliance expiry lead time to 60 days'
    });
    assert.equal(v3Result.scopedValue.version, 3);

    // Rollback to v1 (30 days) creates forward version v4
    const history = service.getVersionHistory(adminCtx, { key, scope: 'PLATFORM_DEFAULT' });
    const v1Record = history.find(h => h.versionNumber === 1);
    assert.ok(v1Record);

    const rollbackResult = service.rollbackConfigurationVersion(adminCtx, {
      versionId: v1Record.versionId,
      changeReason: 'Restore standard 30-day compliance expiry window'
    });
    assert.equal(rollbackResult.scopedValue.version, 4);
    assert.equal(rollbackResult.effectiveResolution.effectiveValue, 30);
    assert.equal(rollbackResult.versionRecord.isRollback, true);
    assert.equal(rollbackResult.versionRecord.rolledBackFromVersion, 1);
  });

  it('5. dynamically drives authoritative domain services and preserves historical FeeRule versions', () => {
    const repo = new MatipRepository();
    const authz = new AuthorizationService(repo);
    const configService = new SystemConfigurationService(repo, authz);
    const complianceService = new ComplianceApprovalService(repo, authz);
    const reportingService = new ReportingAnalyticsService(repo);
    const inventoryService = new InventoryService(repo, authz);

    // A. ComplianceApprovalService & ReportingAnalyticsService consume notifications.expiry_reminder_lead_days
    const future40DaysIso = new Date(Date.now() + 40 * 86400000).toISOString();
    repo.saveDocumentRecord({
      documentId: 'doc_permit_2026_cfg',
      title: 'Bonded Warehouse Operating Permit 2026',
      category: 'WAREHOUSE_RECEIPT_DOC',
      documentStatus: 'VERIFIED',
      verificationStatus: 'VERIFIED',
      linkedEntityTable: 'warehouses',
      linkedEntityId: 'wh_kano_01',
      uploadedByPartyId: 'pty_madox_admin',
      originalFilename: 'permit-2026.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 2048,
      sha256Checksum: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      storagePath: '/storage/permit-2026.pdf',
      version: 1,
      expirationDate: future40DaysIso,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as any);

    // Under default 30-day lead time, a document expiring in 40 days is NOT flagged
    const expiringAt30 = complianceService.getExpiringDocuments(undefined, adminCtx);
    assert.equal(expiringAt30.some(d => d.title === 'Bonded Warehouse Operating Permit 2026'), false);

    // Update notifications.expiry_reminder_lead_days to 60 days
    configService.upsertConfigurationValue(adminCtx, {
      key: 'notifications.expiry_reminder_lead_days',
      scope: 'PLATFORM_DEFAULT',
      value: 60,
      changeReason: 'Expand expiry warning horizon to 60 days'
    });

    // Now ComplianceApprovalService and ReportingAnalyticsService both flag the 40-day document!
    const expiringAt60 = complianceService.getExpiringDocuments(undefined, adminCtx);
    assert.equal(expiringAt60.some(d => d.title === 'Bonded Warehouse Operating Permit 2026'), true);

    const platformInsights = reportingService.generatePlatformIntelligence({}, adminCtx);
    const complianceInsight = platformInsights.find(i =>
      i.title.includes('Impending Regulatory Compliance Expirations')
    );
    assert.ok(complianceInsight);
    assert.ok(complianceInsight.summary.includes('60 days'));

    // B. InventoryService consumes inventory.low_stock_warning_threshold_mt
    repo.recordInventoryMovement({
      entryId: 'led_cfg_test_1',
      warehouseId: 'wh_kano_01',
      binId: 'bin_kano_01',
      lotId: 'lot_maize_cfg_1',
      commodityCode: 'MAIZE',
      movementType: 'RECEIPT',
      quantityDeltaKg: 15000, // 15 MT
      runningBalanceKg: 15000,
      referenceType: 'RECEIVING',
      referenceId: 'rec_cfg_1',
      actorPartyId: 'pty_madox_admin',
      recordedAt: new Date().toISOString()
    });

    const invAuthCtx: any = {
      user: { userId: 'usr_madox_admin', partyId: 'pty_madox_admin' },
      party: { partyId: 'pty_madox_admin' },
      roles: ['MADOX_ADMIN'],
      organization: { organizationId: 'ORG-KANO-01' }
    };

    // Under default 10 MT threshold, 15 MT does not trigger LOW_STOCK_WARNING
    const insightsAt10Mt = inventoryService.generateExplainableInventoryIntelligence(invAuthCtx, {
      warehouseId: 'wh_kano_01'
    });
    assert.equal(insightsAt10Mt.some(i => i.insightType === 'LOW_STOCK_WARNING'), false);

    // Override inventory.low_stock_warning_threshold_mt to 25 MT for ORG-KANO-01
    configService.upsertConfigurationValue(adminCtx, {
      key: 'inventory.low_stock_warning_threshold_mt',
      scope: 'ORGANIZATION',
      organizationId: 'ORG-KANO-01',
      value: 25,
      changeReason: 'Raise Kano cooperative low-stock alert threshold to 25 MT'
    });

    const insightsAt25Mt = inventoryService.generateExplainableInventoryIntelligence(invAuthCtx, {
      warehouseId: 'wh_kano_01'
    });
    assert.equal(insightsAt25Mt.some(i => i.insightType === 'LOW_STOCK_WARNING'), true);

    // C. Versioned FeeRule preserves historical transaction calculations
    const pastRule = configService.upsertVersionedFeeRule(financierCtx, {
      name: 'Special Soybeans Export Handling Fee',
      feeType: 'HANDLING_FEE',
      calculationMethod: 'PERCENTAGE',
      rateValue: 1.0, // 1.0%
      currency: 'NGN',
      scope: 'ORGANIZATION',
      organizationId: 'ORG-KANO-01',
      commodityCode: 'SOYBEANS',
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      changeReason: 'Initial 1.0% handling fee for Q1 2026'
    });
    assert.equal(pastRule.version, 1);

    // Publish v2 (2.5%) effective from 2026-06-01
    const v2Rule = configService.upsertVersionedFeeRule(financierCtx, {
      previousRuleId: pastRule.ruleId,
      name: 'Special Soybeans Export Handling Fee',
      feeType: 'HANDLING_FEE',
      calculationMethod: 'PERCENTAGE',
      rateValue: 2.5, // 2.5%
      currency: 'NGN',
      scope: 'ORGANIZATION',
      organizationId: 'ORG-KANO-01',
      commodityCode: 'SOYBEANS',
      effectiveFrom: '2026-06-01T00:00:00.000Z',
      changeReason: 'Mid-year handling fee adjustment to 2.5%'
    });
    assert.equal(v2Rule.version, 2);

    const allFeeRules = repo.getAllFeeRules();
    // Historical transaction in March 2026 must still evaluate at v1 (1.0% = 10,000 NGN on 1,000,000 NGN)
    const marchEval = AutomaticCalculationEngine.evaluateFeeRules(
      1000000,
      allFeeRules,
      {
        organizationId: 'ORG-KANO-01',
        date: '2026-03-15T12:00:00.000Z'
      }
    );
    assert.equal(marchEval.rateApplied, 1.0);
    assert.equal(marchEval.calculatedFee, 10000);
    assert.equal(marchEval.ruleVersion, 1);

    // New transaction in July 2026 evaluates at v2 (2.5% = 25,000 NGN on 1,000,000 NGN)
    const julyEval = AutomaticCalculationEngine.evaluateFeeRules(
      1000000,
      allFeeRules,
      {
        organizationId: 'ORG-KANO-01',
        date: '2026-07-15T12:00:00.000Z'
      }
    );
    assert.equal(julyEval.rateApplied, 2.5);
    assert.equal(julyEval.calculatedFee, 25000);
    assert.equal(julyEval.ruleVersion, 2);
  });

  it('6. enforces RBAC, multi-tenant isolation, feature flag governance, and audit trail logging', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);

    // Ordinary FARMER cannot read or modify settings
    assert.throws(
      () => service.listEffectiveConfigurations(farmerCtx),
      /FORBIDDEN/
    );
    assert.throws(
      () =>
        service.upsertConfigurationValue(farmerCtx, {
          key: 'general.default_currency',
          scope: 'ORGANIZATION',
          organizationId: 'ORG-KANO-01',
          value: 'USD',
          changeReason: 'Unauthorized farmer attempt'
        }),
      /FORBIDDEN/
    );

    // PROGRAMME_MANAGER for ORG-KANO-01 cannot modify PLATFORM_DEFAULT or another organization (ORG-KADUNA-02)
    assert.throws(
      () =>
        service.upsertConfigurationValue(kanoPmCtx, {
          key: 'general.default_currency',
          scope: 'PLATFORM_DEFAULT',
          value: 'USD',
          changeReason: 'PM attempting platform default override'
        }),
      /FORBIDDEN/
    );

    assert.throws(
      () =>
        service.upsertConfigurationValue(kanoPmCtx, {
          key: 'general.default_currency',
          scope: 'ORGANIZATION',
          organizationId: 'ORG-KADUNA-02',
          value: 'USD',
          changeReason: 'PM attempting cross-tenant override'
        }),
      /FORBIDDEN/
    );

    // Feature flag evaluation & MADOX_ADMIN-only mutation
    assert.equal(
      service.evaluateFeatureFlag('FF_COOPERATIVE_BULK_PROCUREMENT_BIDDING', {
        organizationId: 'ORG-KANO-01'
      }),
      true
    );
    assert.equal(
      service.evaluateFeatureFlag('FF_COOPERATIVE_BULK_PROCUREMENT_BIDDING', {
        organizationId: 'ORG-KADUNA-02'
      }),
      false
    );

    assert.throws(
      () =>
        service.updateFeatureFlag(kanoPmCtx, {
          flagCode: 'FF_COOPERATIVE_BULK_PROCUREMENT_BIDDING',
          globalEnabled: true,
          changeReason: 'PM trying to enable global feature flag'
        }),
      /FORBIDDEN/
    );

    const updatedFlag = service.updateFeatureFlag(adminCtx, {
      flagCode: 'FF_COOPERATIVE_BULK_PROCUREMENT_BIDDING',
      globalEnabled: true,
      expectedVersion: 1,
      changeReason: 'Promote bulk procurement bidding to general availability'
    });
    assert.equal(updatedFlag.globalEnabled, true);
    assert.equal(updatedFlag.version, 2);

    // Verify tamper-evident audit journal integrity
    const integrity = repo.verifyAuditJournalDetailed();
    assert.equal(integrity.valid, true);
  });

  it('7. serves Module 38 UI (/admin/settings) and REST API endpoints end-to-end over HTTP', async () => {
    const repo = new MatipRepository();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 3600_000).toISOString();

    repo.saveParty({
      partyId: 'pty_admin_38',
      partyType: 'PERSON',
      displayName: 'Adaeze Okafor (Admin)',
      roles: ['MADOX_ADMIN'],
      status: 'ACTIVE',
      createdAt: now.toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_admin_38',
      partyId: 'pty_admin_38',
      email: 'admin.config@madox.ng',
      phone: '+2348099887701',
      firstName: 'Adaeze',
      lastName: 'Okafor',
      passwordHash: 'hash',
      salt: 'salt',
      isEmailVerified: true,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      onboardingStep: 'COMPLETED',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    } as any);
    const adminToken = 'tok_admin_38_http';
    repo.saveSession({
      sessionId: 'ses_admin_38',
      userId: 'usr_admin_38',
      partyId: 'pty_admin_38',
      roles: ['MADOX_ADMIN'],
      token: adminToken,
      createdAt: now.toISOString(),
      expiresAt,
      isRevoked: false
    } as any);
    const adminCookie = `matip_session=${adminToken}`;

    repo.saveParty({
      partyId: 'pty_farmer_38',
      partyType: 'PERSON',
      displayName: 'Musa Ibrahim (Farmer)',
      roles: ['FARMER'],
      status: 'ACTIVE',
      createdAt: now.toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_farmer_38',
      partyId: 'pty_farmer_38',
      email: 'farmer.config@madox.ng',
      phone: '+2348099887702',
      firstName: 'Musa',
      lastName: 'Ibrahim',
      passwordHash: 'hash',
      salt: 'salt',
      isEmailVerified: true,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      onboardingStep: 'COMPLETED',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    } as any);
    const farmerToken = 'tok_farmer_38_http';
    repo.saveSession({
      sessionId: 'ses_farmer_38',
      userId: 'usr_farmer_38',
      partyId: 'pty_farmer_38',
      roles: ['FARMER'],
      token: farmerToken,
      createdAt: now.toISOString(),
      expiresAt,
      isRevoked: false
    } as any);
    const farmerCookie = `matip_session=${farmerToken}`;

    const server = createServer(repo, 'pty_treasury');
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as any).port;

    try {
      // 1. Admin can load GET /admin/settings HTML workspace
      const uiRes = await requestJson(port, 'GET', '/admin/settings', undefined, adminCookie, 'text/html');
      assert.equal(uiRes.status, 200, `Unexpected status ${uiRes.status}: ${uiRes.raw}`);
      assert.ok(uiRes.raw.includes('System Configuration, Business Rules &amp; Platform Settings'));
      assert.ok(uiRes.raw.includes('reporting.warehouse_utilization_warning_pct'));

      // 2. Farmer is denied access to GET /admin/settings (403)
      const farmerUiRes = await requestJson(port, 'GET', '/admin/settings', undefined, farmerCookie, 'text/html');
      assert.equal(farmerUiRes.status, 403);

      // 3. POST /api/v1/settings/values creates an organization override
      const saveRes = await requestJson(
        port,
        'POST',
        '/api/v1/settings/values',
        {
          key: 'reporting.warehouse_utilization_warning_pct',
          scope: 'ORGANIZATION',
          organizationId: 'ORG-KANO-01',
          value: 78,
          changeReason: 'Set Kano warehouse utilization warning to 78%'
        },
        adminCookie
      );
      assert.equal(saveRes.status, 200);
      assert.equal(saveRes.data.effectiveResolution.effectiveValue, 78);
      assert.equal(saveRes.data.effectiveResolution.effectiveSourceScope, 'ORGANIZATION');

      // 4. GET /api/v1/settings/effective/:key resolves the override for ORG-KANO-01
      const getEffRes = await requestJson(
        port,
        'GET',
        '/api/v1/settings/effective/reporting.warehouse_utilization_warning_pct?organizationId=ORG-KANO-01',
        undefined,
        adminCookie
      );
      assert.equal(getEffRes.status, 200);
      assert.equal(getEffRes.data.resolution.effectiveValue, 78);

      // 5. GET /api/v1/business-rules returns unified business rules
      const rulesRes = await requestJson(port, 'GET', '/api/v1/business-rules', undefined, adminCookie);
      assert.equal(rulesRes.status, 200);
      assert.ok(Array.isArray(rulesRes.data.feeRules));
      assert.ok(Array.isArray(rulesRes.data.approvalRules));

      // 6. GET /api/v1/feature-flags returns controlled feature flags
      const flagsRes = await requestJson(
        port,
        'GET',
        '/api/v1/feature-flags?flagCode=FF_SUDO_AFRICA_INSTANT_PAYOUT',
        undefined,
        adminCookie
      );
      assert.equal(flagsRes.status, 200);
      assert.equal(flagsRes.data.evaluated.enabled, true);
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });
});
