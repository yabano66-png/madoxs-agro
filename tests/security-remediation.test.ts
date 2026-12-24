/**
 * Security Remediation Regression Suite
 *
 * Focused, evidence-oriented tests for the audit findings that are enforced at the
 * service layer and had no dedicated regression coverage yet:
 *   - Finding 23: requiresApprovalOnChange must be backed by an independently
 *     approved, entity-bound ApprovalRequest before a consequential setting can change.
 *   - Finding 25: every previously unconsumed seeded configuration setting must
 *     demonstrably alter runtime behaviour of its declared consumer service.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { SystemConfigurationService } from '../src/services/system-configuration-service.ts';
import { ComplianceApprovalService } from '../src/services/compliance-approval-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { CustomerCareService } from '../src/services/customer-care-service.ts';
import { SettlementReconciliationService } from '../src/services/settlement-reconciliation-service.ts';
import { InventoryService } from '../src/services/inventory-service.ts';
import { QualityControlService } from '../src/services/quality-service.ts';
import { WarehouseService } from '../src/services/warehouse-service.ts';
import { FinancingService } from '../src/services/financing-service.ts';
import { ReportingAnalyticsService } from '../src/services/reporting-analytics-service.ts';
import { PaymentService } from '../src/services/payment-service.ts';
import { PaymentProviderRegistry } from '../src/services/payment-provider-adapter.ts';
import { SudoAfricaPaymentAdapter } from '../src/services/sudo-africa-adapter.ts';
import type { AuthorizationContext } from '../src/types/authorization.ts';

const REQUESTER: AuthorizationContext = {
  userId: 'usr_madox_admin',
  partyId: 'pty_madox_admin',
  roles: ['MADOX_ADMIN'],
  organizationId: 'ORG-MADOX-HQ'
};

const INDEPENDENT_APPROVER: AuthorizationContext = {
  userId: 'usr_madox_admin_2',
  partyId: 'pty_madox_admin_2',
  roles: ['MADOX_ADMIN'],
  organizationId: 'ORG-MADOX-HQ'
};

const THIRD_ADMIN: AuthorizationContext = {
  userId: 'usr_madox_admin_3',
  partyId: 'pty_madox_admin_3',
  roles: ['MADOX_ADMIN'],
  organizationId: 'ORG-MADOX-HQ'
};

// AuthContext-shaped admin used by operational services (inventory, settlement, etc.)
const ADMIN_AUTH: any = {
  user: {
    userId: 'usr_madox_admin',
    partyId: 'pty_madox_admin',
    email: 'admin@madox.ng',
    fullName: 'Madox Super Administrator'
  },
  roles: ['MADOX_ADMIN'],
  activeRole: 'MADOX_ADMIN',
  sessionToken: 'tok_sec_remediation_admin',
  activeOrganizationId: 'ORG-MADOX-HQ',
  organization: { organizationId: 'ORG-MADOX-HQ' }
};

function setPlainConfig(
  repo: MatipRepository,
  key: string,
  value: unknown,
  scope: 'PLATFORM_DEFAULT' = 'PLATFORM_DEFAULT'
): void {
  const service = new SystemConfigurationService(repo);
  service.upsertConfigurationValue(REQUESTER, {
    key,
    scope,
    value,
    changeReason: `Security remediation test change for ${key}`
  } as any);
}

function platformConfigId(key: string): string {
  return `cfg_plat_${key.replace(/\./g, '_')}`;
}

function submitConfigApproval(
  repo: MatipRepository,
  key: string,
  linkedEntityId = platformConfigId(key),
  linkedEntityTable = 'ConfigScopedValue'
): string {
  const compliance = new ComplianceApprovalService(repo);
  const request = compliance.createApprovalRequest(
    {
      requestType: 'CONFIGURATION_CHANGE',
      title: `Approve change to ${key}`,
      description: 'Independent dual-control approval for consequential platform configuration change.',
      linkedEntityTable,
      linkedEntityId
    } as any,
    REQUESTER
  );
  return request.requestId;
}

function approveConfigRequest(repo: MatipRepository, requestId: string): void {
  const compliance = new ComplianceApprovalService(repo);
  compliance.processApprovalDecision(
    requestId,
    { decision: 'APPROVE', notes: 'Independently reviewed and approved.' } as any,
    INDEPENDENT_APPROVER
  );
}

function seedStockFixture(
  repo: MatipRepository,
  warehouseId: string,
  lotId: string,
  onHandKg: number,
  commodityCode = 'MAIZE'
): void {
  const now = new Date().toISOString();
  repo.saveCommodityLot({
    lotId,
    lotCode: `LOT-${lotId}`,
    commodityCode,
    cropCycleId: `cc_${lotId}`,
    originFarmId: `farm_${lotId}`,
    harvestDate: '2026-09-01',
    initialWeightKg: onHandKg,
    currentAvailableWeightKg: onHandKg,
    qualityGrade: 'GRADE_A',
    lotStatus: 'RECEIVED',
    createdAt: now
  } as any);
  repo.recordInventoryMovement({
    entryId: `inv_${lotId}`,
    warehouseId,
    lotId,
    commodityCode,
    movementType: 'INTAKE',
    quantityDeltaKg: onHandKg,
    runningBalanceKg: onHandKg,
    ownerPartyId: 'pty_madox_agro',
    userId: 'usr_madox_admin',
    recordedAt: now
  } as any);
}

function setGatedConfig(
  repo: MatipRepository,
  key: string,
  value: unknown
): { approvalRequestId: string; configId: string } {
  const configId = platformConfigId(key);
  const approvalRequestId = submitConfigApproval(repo, key, configId);
  approveConfigRequest(repo, approvalRequestId);
  const service = new SystemConfigurationService(repo);
  service.upsertConfigurationValue(REQUESTER, {
    key,
    scope: 'PLATFORM_DEFAULT',
    value,
    changeReason: `Approved remediation test change for ${key}`,
    approvalRequestId
  } as any);
  return { approvalRequestId, configId };
}

// ============================================================
// FINDING 23 — requiresApprovalOnChange enforcement
// ============================================================

describe('Finding 23 — requiresApprovalOnChange dual-control enforcement', () => {
  const GATED_KEY = 'business_rules.default_platform_service_fee_bps';

  it('23.1 rejects a consequential platform change with no approval and persists nothing', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      150
    );

    assert.throws(
      () =>
        service.upsertConfigurationValue(REQUESTER, {
          key: GATED_KEY,
          scope: 'PLATFORM_DEFAULT',
          value: 900,
          changeReason: 'Attempted unapproved change'
        }),
      /APPROVAL_REQUIRED/
    );

    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      150,
      'Value must remain unchanged after rejected write'
    );
    const seeded = repo.getConfigScopedValueById(platformConfigId(GATED_KEY));
    assert.ok(seeded, 'Seeded platform default record exists');
    assert.equal(seeded!.value, 150);
    assert.equal(seeded!.version, 1);
  });

  it('23.2 blocks self-approval even for MADOX_ADMIN and cannot apply an unapproved request', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);
    const compliance = new ComplianceApprovalService(repo);
    const requestId = submitConfigApproval(repo, GATED_KEY);

    assert.throws(
      () =>
        compliance.processApprovalDecision(
          requestId,
          { decision: 'APPROVE', notes: 'Self approval attempt' } as any,
          REQUESTER
        ),
      /Self-approval/
    );

    // Still SUBMITTED -> applying the request id must be rejected
    assert.throws(
      () =>
        service.upsertConfigurationValue(REQUESTER, {
          key: GATED_KEY,
          scope: 'PLATFORM_DEFAULT',
          value: 900,
          changeReason: 'Attempted use of unapproved request',
          approvalRequestId: requestId
        } as any),
      /must be APPROVED/
    );
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      150
    );
  });

  it('23.3 rejects unknown, unbound, non-requester and approver-applied requests; accepts valid independent approval', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);
    const compliance = new ComplianceApprovalService(repo);
    const configId = platformConfigId(GATED_KEY);

    // Unknown approval request id
    assert.throws(
      () =>
        service.upsertConfigurationValue(REQUESTER, {
          key: GATED_KEY,
          scope: 'PLATFORM_DEFAULT',
          value: 200,
          changeReason: 'Unknown request',
          approvalRequestId: 'appr_does_not_exist'
        } as any),
      /was not found/
    );

    // Wrong linked entity id
    const wrongTargetId = submitConfigApproval(repo, GATED_KEY, platformConfigId('general.default_currency'));
    approveConfigRequest(repo, wrongTargetId);
    assert.throws(
      () =>
        service.upsertConfigurationValue(REQUESTER, {
          key: GATED_KEY,
          scope: 'PLATFORM_DEFAULT',
          value: 200,
          changeReason: 'Wrong target binding',
          approvalRequestId: wrongTargetId
        } as any),
      /not bound to configuration/
    );

    // Wrong linked entity table
    const wrongTableId = submitConfigApproval(repo, GATED_KEY, configId, 'Order');
    approveConfigRequest(repo, wrongTableId);
    assert.throws(
      () =>
        service.upsertConfigurationValue(REQUESTER, {
          key: GATED_KEY,
          scope: 'PLATFORM_DEFAULT',
          value: 200,
          changeReason: 'Wrong table binding',
          approvalRequestId: wrongTableId
        } as any),
      /not bound to configuration/
    );

    // Valid, bound, independently approved request
    const validRequestId = submitConfigApproval(repo, GATED_KEY, configId);
    approveConfigRequest(repo, validRequestId);

    // Another admin (neither requester nor approver) cannot apply it
    assert.throws(
      () =>
        service.upsertConfigurationValue(THIRD_ADMIN, {
          key: GATED_KEY,
          scope: 'PLATFORM_DEFAULT',
          value: 200,
          changeReason: 'Non-requester applies',
          approvalRequestId: validRequestId
        } as any),
      /Only the requester/
    );

    // The approver cannot also apply the change
    assert.throws(
      () =>
        service.upsertConfigurationValue(INDEPENDENT_APPROVER, {
          key: GATED_KEY,
          scope: 'PLATFORM_DEFAULT',
          value: 200,
          changeReason: 'Approver applies',
          approvalRequestId: validRequestId
        } as any),
      /approver of a configuration change cannot also apply it/
    );

    // Value untouched by all rejected attempts
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      150
    );

    // Requester applies the approved change
    const applied = service.upsertConfigurationValue(REQUESTER, {
      key: GATED_KEY,
      scope: 'PLATFORM_DEFAULT',
      value: 200,
      changeReason: 'Requester applies approved change',
      approvalRequestId: validRequestId
    } as any);
    assert.equal(applied.scopedValue.value, 200);
    assert.equal(applied.scopedValue.version, 2, 'Seeded v1 is incremented to v2 on first applied change');
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      200
    );
  });

  it('23.4 batch update is atomic: one unapproved consequential item rejects the whole batch', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);
    const compliance = new ComplianceApprovalService(repo);
    const SLA_KEY = 'general.support_sla_critical_hours';

    assert.throws(
      () =>
        service.batchUpdateConfiguration(REQUESTER, [
          {
            key: SLA_KEY,
            scope: 'PLATFORM_DEFAULT',
            value: 6,
            changeReason: 'Batch item 1 (non-consequential)'
          },
          {
            key: GATED_KEY,
            scope: 'PLATFORM_DEFAULT',
            value: 220,
            changeReason: 'Batch item 2 (consequential, no approval)'
          }
        ]),
      /APPROVAL_REQUIRED/
    );

    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, SLA_KEY).effectiveValue,
      4,
      'Non-consequential batch item must not be committed when another item lacks approval'
    );
    const seededSla = repo.getConfigScopedValueById(platformConfigId(SLA_KEY));
    assert.ok(seededSla, 'Seeded SLA platform default record exists');
    assert.equal(seededSla!.value, 4);
    assert.equal(seededSla!.version, 1, 'No partial batch writes may persist');
    assert.equal(
      repo.getConfigScopedValueById(platformConfigId(GATED_KEY))!.value,
      150,
      'Consequential batch item must not be committed without approval'
    );

    // Now supply a valid independent approval for the consequential item
    const configId = platformConfigId(GATED_KEY);
    const requestId = submitConfigApproval(repo, GATED_KEY, configId);
    approveConfigRequest(repo, requestId);

    const results = service.batchUpdateConfiguration(REQUESTER, [
      {
        key: SLA_KEY,
        scope: 'PLATFORM_DEFAULT',
        value: 6,
        changeReason: 'Batch item 1 (non-consequential)'
      },
      {
        key: GATED_KEY,
        scope: 'PLATFORM_DEFAULT',
        value: 220,
        changeReason: 'Batch item 2 (approved)',
        approvalRequestId: requestId
      } as any
    ]);
    assert.equal(results.length, 2);
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, SLA_KEY).effectiveValue,
      6
    );
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      220
    );
  });

  it('23.5 rollback of a consequential setting requires fresh independent approval', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);

    setGatedConfig(repo, GATED_KEY, 200);
    setGatedConfig(repo, GATED_KEY, 250);
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      250
    );

    const history = repo.getConfigVersionHistory({ key: GATED_KEY });
    const twoHundredVersion = history.find(v => v.newValue === 200 && v.versionNumber === 2);
    assert.ok(twoHundredVersion, 'v2 (200 bps) version record must exist');

    // Rollback to v2 (200 bps) without an approval request must be rejected
    assert.throws(
      () =>
        service.rollbackConfigurationVersion(REQUESTER, {
          versionId: twoHundredVersion!.versionId,
          changeReason: 'Unapproved rollback attempt'
        }),
      /APPROVAL_REQUIRED/
    );
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      250
    );

    // Rollback with a valid bound approval succeeds and creates v4
    const approvalRequestId = submitConfigApproval(repo, GATED_KEY);
    approveConfigRequest(repo, approvalRequestId);
    const rolledBack = service.rollbackConfigurationVersion(REQUESTER, {
      versionId: twoHundredVersion!.versionId,
      changeReason: 'Approved rollback',
      approvalRequestId
    } as any);
    assert.equal(rolledBack.scopedValue.value, 200);
    assert.equal(rolledBack.scopedValue.version, 4);
    assert.equal(rolledBack.versionRecord.isRollback, true);
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      200
    );
  });

  it('23.6 rollback of a non-consequential setting still works without approval', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);
    const SLA_KEY = 'general.support_sla_critical_hours';

    setPlainConfig(repo, SLA_KEY, 6);
    setPlainConfig(repo, SLA_KEY, 8);
    const sixHourVersion = repo
      .getConfigVersionHistory({ key: SLA_KEY })
      .find(v => v.newValue === 6 && v.versionNumber === 2);
    assert.ok(sixHourVersion);

    const rolledBack = service.rollbackConfigurationVersion(REQUESTER, {
      versionId: sixHourVersion!.versionId,
      changeReason: 'Routine rollback'
    });
    assert.equal(rolledBack.scopedValue.value, 6);
    assert.equal(rolledBack.versionRecord.isRollback, true);
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, SLA_KEY).effectiveValue,
      6
    );
  });

  it('23.7 re-saving an unchanged value on a consequential setting does not require approval', () => {
    const repo = new MatipRepository();
    const service = new SystemConfigurationService(repo);

    setGatedConfig(repo, GATED_KEY, 200);
    const reApplied = service.upsertConfigurationValue(REQUESTER, {
      key: GATED_KEY,
      scope: 'PLATFORM_DEFAULT',
      value: 200,
      changeReason: 'Idempotent re-save with no effective change'
    });
    assert.equal(reApplied.scopedValue.version, 3);
    assert.equal(
      service.resolveEffectiveConfiguration<number>(REQUESTER, GATED_KEY).effectiveValue,
      200
    );
  });
});

// ============================================================
// FINDING 25 — previously unconsumed seeded settings now drive runtime
// ============================================================

describe('Finding 25 — seeded configuration settings are consumed at runtime', () => {
  it('25.1 general.support_sla_critical_hours controls URGENT ticket SLA target', () => {
    const repo = new MatipRepository();
    const care = new CustomerCareService(repo, new AuthorizationService(repo));

    assert.equal(care.getSlaTargetHours('URGENT'), 4);
    setPlainConfig(repo, 'general.support_sla_critical_hours', 2);
    assert.equal(care.getSlaTargetHours('URGENT'), 2);
  });

  it('25.2 security.session_idle_timeout_minutes governs session inactivity expiry', () => {
    const repo = new MatipRepository();
    const authService = new AuthService(repo);
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    repo.saveSession({
      token: 'tok_idle_timeout_test',
      userId: 'usr_idle_test',
      partyId: 'pty_idle_test',
      roles: ['BUYER'] as any,
      createdAt: tenMinutesAgo,
      lastActivityAt: tenMinutesAgo,
      expiresAt,
      isRevoked: false
    });

    // Default timeout is 30 minutes -> a 10 minute idle session remains valid
    assert.ok(authService.validateSession('tok_idle_timeout_test'));

    // Age the session again, then tighten the platform idle timeout to 5 minutes
    const session = repo.getSession('tok_idle_timeout_test')!;
    session.lastActivityAt = tenMinutesAgo;
    repo.saveSession(session);

    setPlainConfig(repo, 'security.session_idle_timeout_minutes', 5);
    assert.equal(authService.validateSession('tok_idle_timeout_test'), undefined);
    assert.equal(repo.getSession('tok_idle_timeout_test'), undefined);
  });

  it('25.3 integrations.preferred_payment_provider selects the payment adapter when none is passed', async () => {
    const repo = new MatipRepository();
    const registry = PaymentProviderRegistry.getInstance();
    registry.registerAdapter(
      new SudoAfricaPaymentAdapter({
        apiKey: 'test-only-sudo-api-key',
        webhookSecret: 'test-only-sudo-webhook-secret',
        useLiveNetwork: false
      })
    );
    const payments = new PaymentService(repo, registry);

    const now = new Date().toISOString();
    repo.saveParty({
      partyId: 'pty_buyer_provider_test',
      partyType: 'INDIVIDUAL',
      legalName: 'Provider Preference Buyer',
      phoneNumber: '+2348000000101',
      email: 'provider.buyer@example.ng',
      roles: ['BUYER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveUser({
      userId: 'usr_buyer_provider_test',
      partyId: 'pty_buyer_provider_test',
      email: 'provider.buyer@example.ng',
      passwordHash: 'not-a-real-hash',
      firstName: 'Provider',
      lastName: 'Buyer',
      phone: '+2348000000101',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['BUYER'],
      createdAt: now,
      updatedAt: now
    } as any);
    const buyerAuth: any = {
      user: {
        userId: 'usr_buyer_provider_test',
        partyId: 'pty_buyer_provider_test',
        email: 'provider.buyer@example.ng',
        fullName: 'Provider Preference Buyer'
      },
      roles: ['BUYER'],
      activeRole: 'BUYER'
    };

    const before = await payments.createPaymentIntent(
      {
        amount: 5000,
        currency: 'NGN',
        purpose: 'WALLET_FUNDING',
        payerPartyId: 'pty_buyer_provider_test',
        idempotencyKey: 'provider-pref-default'
      } as any,
      buyerAuth
    );
    assert.equal(before.selectedProvider, 'MADOX_SANDBOX');

    setPlainConfig(repo, 'integrations.preferred_payment_provider', 'SUDO_AFRICA');

    const after = await payments.createPaymentIntent(
      {
        amount: 5000,
        currency: 'NGN',
        purpose: 'WALLET_FUNDING',
        payerPartyId: 'pty_buyer_provider_test',
        idempotencyKey: 'provider-pref-configured'
      } as any,
      buyerAuth
    );
    assert.equal(after.selectedProvider, 'SUDO_AFRICA');
  });

  it('25.4 business_rules.default_platform_service_fee_bps drives fallback fee calculation', () => {
    const repo = new MatipRepository();
    const settlement = new SettlementReconciliationService(repo);

    const before = settlement.calculateFee(
      { baseAmount: 1_000_000, transactionType: 'WITHDRAWAL' },
      ADMIN_AUTH
    );
    assert.equal(before.ruleId, 'CONFIG_DEFAULT_FEE');
    assert.equal(before.rateApplied, 1.5);
    assert.equal(before.calculatedFee, 15000);

    setGatedConfig(repo, 'business_rules.default_platform_service_fee_bps', 200);

    const after = settlement.calculateFee(
      { baseAmount: 1_000_000, transactionType: 'WITHDRAWAL' },
      ADMIN_AUTH
    );
    assert.equal(after.rateApplied, 2);
    assert.equal(after.calculatedFee, 20000);
  });

  it('25.5 general.default_currency drives settlement fee currency denomination', () => {
    const repo = new MatipRepository();
    const settlement = new SettlementReconciliationService(repo);

    const before = settlement.calculateFee(
      { baseAmount: 1_000_000, transactionType: 'WITHDRAWAL' },
      ADMIN_AUTH
    );
    assert.equal(before.currency, 'NGN');

    setPlainConfig(repo, 'general.default_currency', 'USD');

    const after = settlement.calculateFee(
      { baseAmount: 1_000_000, transactionType: 'WITHDRAWAL' },
      ADMIN_AUTH
    );
    assert.equal(after.currency, 'USD');
    assert.equal(after.lineage?.currency, 'USD');
  });

  it('25.6 organization.require_verified_kyc_for_payout gates withdrawal previews for unverified payees', () => {
    const repo = new MatipRepository();
    const settlement = new SettlementReconciliationService(repo);
    const now = new Date().toISOString();
    const partyId = 'pty_payout_pending_kyc';

    repo.saveParty({
      partyId,
      partyType: 'INDIVIDUAL',
      legalName: 'Pending KYC Payee',
      phoneNumber: '+2348000000202',
      email: 'pending.kyc@example.ng',
      kycStatus: 'PENDING',
      roles: ['FARMER'],
      isActive: true,
      settlementAccount: {
        bankCode: '058',
        bankName: 'GTBank',
        accountNumber: '0123456789',
        accountName: 'Pending KYC Payee',
        currency: 'NGN',
        isVerified: true
      },
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveWallet({
      walletId: 'wal_payout_pending_kyc',
      partyId,
      currency: 'NGN',
      availableBalance: 1_000_000,
      escrowLockedBalance: 0,
      reservedWithdrawalBalance: 0,
      isFrozen: false,
      createdAt: now,
      updatedAt: now
    } as any);

    // Default (platform regulatory guardrail): verified KYC required for payout
    assert.throws(
      () => settlement.previewWithdrawal({ partyId, amount: 500_000 }, ADMIN_AUTH),
      /Verified KYC is required for settlement payout/
    );

    // Only an independently approved platform change may relax the guardrail
    setGatedConfig(repo, 'organization.require_verified_kyc_for_payout', false);

    const preview = settlement.previewWithdrawal({ partyId, amount: 500_000 }, ADMIN_AUTH);
    assert.equal(preview.isEligible, true);
    assert.equal(preview.requestedAmount, 500_000);
    assert.equal(preview.feeAmount, 7_500);
    assert.equal(preview.netPayoutAmount, 492_500);
  });

  it('25.7 business_rules.settlement_auto_approval_cap_ngn sets the withdrawal admin-approval threshold', () => {
    const repo = new MatipRepository();
    const settlement = new SettlementReconciliationService(repo);
    const now = new Date().toISOString();
    const partyId = 'pty_payout_cap_test';

    repo.saveParty({
      partyId,
      partyType: 'INDIVIDUAL',
      legalName: 'Verified Cap Payee',
      phoneNumber: '+2348000000303',
      email: 'cap.payee@example.ng',
      kycStatus: 'VERIFIED',
      roles: ['FARMER'],
      isActive: true,
      settlementAccount: {
        bankCode: '058',
        bankName: 'GTBank',
        accountNumber: '0123456789',
        accountName: 'Verified Cap Payee',
        currency: 'NGN',
        isVerified: true
      },
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveWallet({
      walletId: 'wal_payout_cap_test',
      partyId,
      currency: 'NGN',
      availableBalance: 1_000_000,
      escrowLockedBalance: 0,
      reservedWithdrawalBalance: 0,
      isFrozen: false,
      createdAt: now,
      updatedAt: now
    } as any);

    const before = settlement.previewWithdrawal({ partyId, amount: 500_000 }, ADMIN_AUTH);
    assert.equal(before.requiresAdminApproval, false);

    setGatedConfig(repo, 'business_rules.settlement_auto_approval_cap_ngn', 100_000);

    const after = settlement.previewWithdrawal({ partyId, amount: 500_000 }, ADMIN_AUTH);
    assert.equal(after.requiresAdminApproval, true);
  });

  it('25.8 inventory.max_shrinkage_tolerance_pct drives physical stock reconciliation variance flag', () => {
    const repo = new MatipRepository();
    const inventory = new InventoryService(repo);
    const warehouseId = 'wh_sec_shrinkage';
    const lotId = 'lot_sec_shrinkage';
    seedStockFixture(repo, warehouseId, lotId, 45000);
    const pos = repo.getInventoryPosition(warehouseId, lotId);
    assert.equal(pos.onHandKg, 45000);

    // 3% physical shortage (43,650 kg counted): above default 1.5% tolerance,
    // but within a configured 5% tolerance.
    const physicalCountKg = 43650;

    const before = inventory.reconcilePhysicalStock(
      ADMIN_AUTH,
      warehouseId,
      lotId,
      physicalCountKg,
      'pty_count_officer',
      'Shrinkage tolerance regression check'
    );
    assert.equal(before.variancePct, -3);
    assert.equal(before.shrinkageTolerancePct, 1.5);
    assert.equal(before.exceedsShrinkageTolerance, true);

    setPlainConfig(repo, 'inventory.max_shrinkage_tolerance_pct', 5);

    const after = inventory.reconcilePhysicalStock(
      ADMIN_AUTH,
      warehouseId,
      lotId,
      physicalCountKg,
      'pty_count_officer',
      'Shrinkage tolerance regression check'
    );
    assert.equal(after.shrinkageTolerancePct, 5);
    assert.equal(after.exceedsShrinkageTolerance, false);
  });

  it('25.9 general.default_weight_unit drives inventory dashboard preferred unit', () => {
    const repo = new MatipRepository();
    const inventory = new InventoryService(repo);

    assert.equal(inventory.getInventoryDashboardData(ADMIN_AUTH).preferredWeightUnit, 'MT');
    setPlainConfig(repo, 'general.default_weight_unit', 'KG');
    assert.equal(inventory.getInventoryDashboardData(ADMIN_AUTH).preferredWeightUnit, 'KG');
  });

  it('25.10 agriculture.max_moisture_maize_grade_a_pct changes maize Grade 1 moisture eligibility', () => {
    const repo = new MatipRepository();
    const authz = new AuthorizationService(repo);
    const warehouse = new WarehouseService(repo);
    const quality = new QualityControlService(repo, authz, warehouse);
    const warehouseId = 'wh_sec_moisture';
    const lotId = 'lot_sec_moisture';
    seedStockFixture(repo, warehouseId, lotId, 20000);

    const saveInspection = (inspectionId: string, moisturePct: number): void => {
      const now = new Date().toISOString();
      const readings: Array<[string, number, string]> = [
        ['MOISTURE', moisturePct, '%'],
        ['FOREIGN_MATTER', 0.5, '%'],
        ['BROKEN_KERNELS', 1.0, '%'],
        ['INSECT_DAMAGED', 0.5, '%'],
        ['AFLATOXIN', 3.0, 'ppb']
      ];
      repo.saveQualityInspection({
        inspectionId,
        inspectionNumber: `QI-${inspectionId}`,
        standardId: 'qs_maize_std_01',
        standardVersion: 1,
        commodityCode: 'MAIZE',
        lotId,
        ownerPartyId: 'pty_madox_agro',
        stage: 'RECEIVING',
        status: 'IN_PROGRESS',
        samples: [],
        measurements: readings.map(([attributeCode, numericValue, unit], index) => ({
          measurementId: `${inspectionId}_m${index}`,
          inspectionId,
          attributeCode,
          numericValue,
          unit,
          inspectorUserId: 'usr_quality_inspector',
          observedAt: now,
          isCompliant: true
        })),
        evidenceDocumentIds: [],
        requestedAt: now,
        createdAt: now,
        updatedAt: now
      } as any);
    };

    // 14.0% moisture: above default 13.5% Grade 1 ceiling -> Grade 2
    saveInspection('qi_moisture_default', 14.0);
    const before = quality.completeInspection(ADMIN_AUTH, { inspectionId: 'qi_moisture_default' });
    assert.equal(before.finalGrade, 'GRADE_2');

    // Raise Grade A moisture ceiling to 15.0% -> same sample is now Grade 1
    setPlainConfig(repo, 'agriculture.max_moisture_maize_grade_a_pct', 15.0);
    saveInspection('qi_moisture_relaxed', 14.0);
    const after = quality.completeInspection(ADMIN_AUTH, { inspectionId: 'qi_moisture_relaxed' });
    assert.equal(after.finalGrade, 'GRADE_1');
  });

  it('25.11 workflow.stock_adjustment_dual_control_mt controls dual-control routing for adjustments', () => {
    const repo = new MatipRepository();
    const warehouse = new WarehouseService(repo);
    const warehouseId = 'wh_sec_adjustment';
    const lotId = 'lot_sec_adjustment';
    seedStockFixture(repo, warehouseId, lotId, 20000);

    const before = warehouse.requestStockAdjustment(ADMIN_AUTH, {
      warehouseId,
      lotId,
      quantityDeltaKg: 6000,
      category: 'NATURAL_LOSS',
      reason: 'Dual-control threshold regression check (6 MT)'
    });
    assert.equal(before.requiresDualControl, true);

    setPlainConfig(repo, 'workflow.stock_adjustment_dual_control_mt', 10);

    const after = warehouse.requestStockAdjustment(ADMIN_AUTH, {
      warehouseId,
      lotId,
      quantityDeltaKg: 6000,
      category: 'NATURAL_LOSS',
      reason: 'Dual-control threshold regression check (6 MT, 10 MT threshold)'
    });
    assert.equal(after.requiresDualControl, false);
  });

  it('25.12 project.max_input_credit_per_hectare_ngn caps financing readiness credit capacity', () => {
    const repo = new MatipRepository();
    const financing = new FinancingService(repo);
    const now = new Date().toISOString();

    // Reuse seeded seller 'supplier_01' (has PAID marketplace order turnover)
    repo.saveParticipant({
      participantId: 'part_credit_cap_test',
      partyId: 'supplier_01',
      participantType: 'FARMER',
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      kycTier: 'TIER_3_ENTERPRISE',
      creditRating: 'GROWTH_B',
      financingReadinessScore: 70,
      primaryCrops: ['MAIZE'],
      specializedProfile: {},
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveFarm({
      farmId: 'farm_credit_cap_test',
      participantId: 'part_credit_cap_test',
      farmName: 'Credit Cap Test Plot',
      operationalRelationship: 'OWNER',
      country: 'NG',
      stateProvince: 'Kano',
      lgaDistrict: 'Wudil',
      calculatedAreaHa: 0.5,
      status: 'ACTIVE',
      verificationStatus: 'VERIFIED',
      createdAt: now,
      updatedAt: now
    } as any);
    const ownerAuth: any = {
      user: { userId: 'usr_credit_cap_owner', partyId: 'supplier_01' },
      roles: ['FARMER']
    };

    // 0.5 ha * 450,000 NGN/ha = 225,000 NGN ceiling (below uncapped FRI ceiling)
    const before = financing.getFinancingReadinessProfile('part_credit_cap_test', ownerAuth);
    assert.equal(before.totalHectares, 0.5);
    assert.equal(before.creditCapacityCeilingEstimate, 225_000);

    setPlainConfig(repo, 'project.max_input_credit_per_hectare_ngn', 50_000);

    // 0.5 ha * 50,000 NGN/ha = 25,000 NGN ceiling
    const after = financing.getFinancingReadinessProfile('part_credit_cap_test', ownerAuth);
    assert.equal(after.creditCapacityCeilingEstimate, 25_000);
  });

  it('25.13 general.default_timezone is applied to newly scheduled reports', () => {
    const repo = new MatipRepository();
    const reporting = new ReportingAnalyticsService(repo);
    const input = {
      name: 'Timezone regression report',
      reportType: 'EXECUTIVE_OVERVIEW',
      format: 'CSV',
      frequency: 'DAILY',
      recipientEmails: ['ops@madox.ng']
    } as any;

    const before = reporting.createScheduledReport({ ...input, name: 'TZ default' }, REQUESTER);
    assert.equal(before.timezone, 'Africa/Lagos');

    setPlainConfig(repo, 'general.default_timezone', 'UTC');

    const after = reporting.createScheduledReport({ ...input, name: 'TZ configured' }, REQUESTER);
    assert.equal(after.timezone, 'UTC');
  });

  it('25.14 security.enforce_immutable_audit_chain fails closed if tampered off', () => {
    const repo = new MatipRepository();
    const now = new Date().toISOString();

    // Attempt to persist the protected invariant as false (simulating direct store tampering)
    assert.throws(
      () =>
        repo.saveConfigScopedValue({
          configId: platformConfigId('security.enforce_immutable_audit_chain'),
          key: 'security.enforce_immutable_audit_chain',
          category: 'SECURITY',
          scope: 'PLATFORM_DEFAULT',
          value: false,
          version: 1,
          effectiveFrom: now,
          isActive: true,
          approvalStatus: 'APPLIED',
          changeReason: 'Tamper attempt against protected audit invariant',
          updatedByUserId: 'usr_attacker',
          updatedAt: now,
          createdAt: now
        } as any),
      /SECURITY_INVARIANT_VIOLATION/
    );

    // Even after the attempted tamper, further audit writes must refuse to operate
    assert.throws(
      () => repo.recordAudit('TamperProbe', 'probe_1', { detail: 'audit chain must refuse to operate' }),
      /SECURITY_INVARIANT_VIOLATION/
    );

    // A clean repository still satisfies the invariant
    const cleanRepo = new MatipRepository();
    assert.doesNotThrow(() =>
      cleanRepo.recordAudit('IntegrityProbe', 'probe_2', { detail: 'clean chain operational' })
    );
  });
});

// ============================================================
// FINDING 17 — ORGANIZATION and ASSIGNED authorization scopes
// ============================================================

describe('Finding 17 — ORGANIZATION and ASSIGNED scopes fail closed without a positive target match', () => {
  it('17.1 ORGANIZATION scope denies when targetOrganizationId is omitted or mismatched', () => {
    const repo = new MatipRepository();
    const authz = new AuthorizationService(repo);
    const fieldOfficer = {
      userId: 'usr_field_officer_17',
      partyId: 'pty_field_officer_17',
      roles: ['FIELD_OFFICER' as const],
      organizationId: 'org_alpha'
    };

    // Omitted targetOrganizationId must NOT grant ORGANIZATION-scoped access.
    const omitted = authz.can(fieldOfficer, 'read', 'farms');
    assert.equal(omitted.allowed, false);
    assert.match(String(omitted.reason), /ORGANIZATION scope requires targetOrganizationId/);

    // Mismatched organization is still denied.
    const otherOrg = authz.can(fieldOfficer, 'read', 'farms', { targetOrganizationId: 'org_beta' });
    assert.equal(otherOrg.allowed, false);
    assert.match(String(otherOrg.reason), /ORGANIZATION scope violation/);

    // Matching organization is granted.
    const ownOrg = authz.can(fieldOfficer, 'read', 'farms', { targetOrganizationId: 'org_alpha' });
    assert.equal(ownOrg.allowed, true);
    assert.equal(ownOrg.evaluatedScope, 'ORGANIZATION');
  });

  it('17.2 ASSIGNED scope denies unless the target explicitly lists the caller', () => {
    const repo = new MatipRepository();
    const authz = new AuthorizationService(repo);
    const fieldOfficer = {
      userId: 'usr_field_officer_17',
      partyId: 'pty_field_officer_17',
      roles: ['FIELD_OFFICER' as const],
      organizationId: 'org_alpha'
    };

    // Omitted targetAssignedIds must not grant ASSIGNED-scoped access.
    const omitted = authz.can(fieldOfficer, 'manage', 'crop_cycles');
    assert.equal(omitted.allowed, false);
    assert.match(String(omitted.reason), /ASSIGNED scope requires targetAssignedIds/);

    // Assigned to a different user is denied.
    const otherAssignee = authz.can(fieldOfficer, 'manage', 'crop_cycles', {
      targetAssignedIds: ['usr_someone_else']
    });
    assert.equal(otherAssignee.allowed, false);
    assert.match(String(otherAssignee.reason), /ASSIGNED scope violation/);

    // Empty assignment list is denied.
    const emptyAssignment = authz.can(fieldOfficer, 'manage', 'crop_cycles', { targetAssignedIds: [] });
    assert.equal(emptyAssignment.allowed, false);
    assert.match(String(emptyAssignment.reason), /ASSIGNED scope requires targetAssignedIds/);

    // Explicitly assigned to the caller is granted.
    const assigned = authz.can(fieldOfficer, 'manage', 'crop_cycles', {
      targetAssignedIds: ['usr_field_officer_17']
    });
    assert.equal(assigned.allowed, true);
    assert.equal(assigned.evaluatedScope, 'ASSIGNED');
  });
});

// ============================================================
// FINDING 29 — Settlement permission check fails closed without auth
// ============================================================

describe('Finding 29 — settlement operations reject a missing authorization context', () => {
  it('29.1 checkPermission throws instead of silently skipping when auth is undefined', () => {
    const repo = new MatipRepository();
    const settlement = new SettlementReconciliationService(repo);

    assert.throws(
      () => settlement.calculateFee({ baseAmount: 100_000, transactionType: 'WITHDRAWAL' } as any),
      /Authentication required for settlement and wallet operations/
    );
  });

  it('29.2 settlement preview also rejects a missing authorization context', () => {
    const repo = new MatipRepository();
    const settlement = new SettlementReconciliationService(repo);

    assert.throws(
      () => settlement.previewWithdrawal({ partyId: 'pty_madox_treasury', amount: 1_000 } as any, undefined),
      /Authentication required to preview a withdrawal/
    );
  });
});

// ============================================================
// FINDING 10 (route-level) — Wallet checkout ownership & underpayment
// ============================================================

describe('Finding 10 — wallet checkout route enforces ownership and exact order total', () => {
  it('10.1 rejects cross-buyer orders and amount tampering before any wallet debit', async () => {
    const repo = new MatipRepository();
    const now = new Date().toISOString();
    const buyerPartyId = 'pty_wallet_regression_buyer';
    const otherBuyerPartyId = 'pty_wallet_regression_other';
    const sellerPartyId = 'pty_wallet_regression_seller';
    const buyerToken = 'tok_wallet_regression_buyer';

    repo.saveSession({
      token: buyerToken,
      userId: 'usr_wallet_regression_buyer',
      partyId: buyerPartyId,
      roles: ['BUYER'] as any,
      createdAt: now,
      lastActivityAt: now,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      isRevoked: false
    } as any);

    repo.saveWallet({
      walletId: 'wal_regression_buyer',
      partyId: buyerPartyId,
      currency: 'NGN',
      availableBalance: 10_000,
      escrowLockedBalance: 0,
      reservedWithdrawalBalance: 0,
      isFrozen: false,
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveWallet({
      walletId: 'wal_regression_other',
      partyId: otherBuyerPartyId,
      currency: 'NGN',
      availableBalance: 10_000,
      escrowLockedBalance: 0,
      reservedWithdrawalBalance: 0,
      isFrozen: false,
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveWallet({
      walletId: 'wal_regression_seller',
      partyId: sellerPartyId,
      currency: 'NGN',
      availableBalance: 0,
      escrowLockedBalance: 0,
      reservedWithdrawalBalance: 0,
      isFrozen: false,
      createdAt: now,
      updatedAt: now
    } as any);

    repo.saveOrder({
      orderId: 'ord_wallet_regression_mine',
      orderNumber: 'ORD-WALLET-MINE',
      buyerPartyId,
      sellerPartyId,
      currency: 'NGN',
      subtotal: 5_000,
      totalOrderValue: 5_000,
      paymentStatus: 'UNPAID',
      status: 'PENDING',
      createdAt: now,
      updatedAt: now
    } as any);
    repo.saveOrder({
      orderId: 'ord_wallet_regression_other',
      orderNumber: 'ORD-WALLET-OTHER',
      buyerPartyId: otherBuyerPartyId,
      sellerPartyId,
      currency: 'NGN',
      subtotal: 5_000,
      totalOrderValue: 5_000,
      paymentStatus: 'UNPAID',
      status: 'PENDING',
      createdAt: now,
      updatedAt: now
    } as any);

    const server = createServer(repo);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const address = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const post = (
      path: string,
      body: Record<string, unknown>,
      token?: string
    ): Promise<{ status: number; json: any }> =>
      new Promise((resolve, reject) => {
        const payload = JSON.stringify(body);
        const req = http.request(
          `${baseUrl}${path}`,
          {
            method: 'POST',
            headers: {
              ...(token ? { Cookie: `matip_session=${token}` } : {}),
              'Content-Type': 'application/json',
              'Content-Length': String(Buffer.byteLength(payload))
            }
          },
          res => {
            const chunks: Buffer[] = [];
            res.on('data', c => chunks.push(c));
            res.on('end', () => {
              const text = Buffer.concat(chunks).toString('utf8');
              let parsed: any;
              try { parsed = JSON.parse(text); } catch { parsed = text; }
              resolve({ status: res.statusCode || 500, json: parsed });
            });
          }
        );
        req.on('error', reject);
        req.write(payload);
        req.end();
      });

    try {
      // 1. Anonymous caller is rejected.
      const anonymous = await post('/api/v1/payments/wallet-pay', {
        orderId: 'ord_wallet_regression_mine',
        amount: 5_000
      });
      assert.equal(anonymous.status, 401);

      // 2. Caller cannot pay an order owned by another buyer, even at full price.
      const crossBuyer = await post(
        '/api/v1/payments/wallet-pay',
        { orderId: 'ord_wallet_regression_other', amount: 5_000 },
        buyerToken
      );
      assert.equal(crossBuyer.status, 403);
      assert.match(String(crossBuyer.json?.error || ''), /own orders/i);
      assert.equal(repo.getWallet('wal_regression_other')!.availableBalance, 10_000);
      assert.equal(repo.getOrder('ord_wallet_regression_other')!.paymentStatus, 'UNPAID');

      // 3. Caller's own order with an underpayment amount is rejected (no debit, no PAID status).
      const underpay = await post(
        '/api/v1/payments/wallet-pay',
        { orderId: 'ord_wallet_regression_mine', amount: 4_999 },
        buyerToken
      );
      assert.equal(underpay.status, 400);
      assert.match(String(underpay.json?.error || ''), /does not match the order total/i);
      assert.equal(repo.getWallet('wal_regression_buyer')!.availableBalance, 10_000);
      assert.equal(repo.getOrder('ord_wallet_regression_mine')!.paymentStatus, 'UNPAID');

      // 4. Overpayment is likewise rejected.
      const overpay = await post(
        '/api/v1/payments/wallet-pay',
        { orderId: 'ord_wallet_regression_mine', amount: 5_001 },
        buyerToken
      );
      assert.equal(overpay.status, 400);
      assert.match(String(overpay.json?.error || ''), /does not match the order total/i);
      assert.equal(repo.getWallet('wal_regression_buyer')!.availableBalance, 10_000);

      // 5. Exact authoritative total succeeds: buyer is debited exactly the order total.
      const exact = await post(
        '/api/v1/payments/wallet-pay',
        { orderId: 'ord_wallet_regression_mine', amount: 5_000 },
        buyerToken
      );
      assert.equal(exact.status, 200, `Exact wallet payment must succeed: ${JSON.stringify(exact.json)}`);
      assert.equal(exact.json?.success, true);
      assert.equal(repo.getWallet('wal_regression_buyer')!.availableBalance, 5_000);
      assert.equal(repo.getOrder('ord_wallet_regression_mine')!.paymentStatus, 'PAID');
      assert.equal(repo.getOrder('ord_wallet_regression_mine')!.status, 'CONFIRMED');
      assert.equal(repo.getWallet('wal_regression_seller')!.availableBalance, 5_000);
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });
});
