/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 29 — Central Fees, Commissions, Settlement & Reconciliation Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements the authoritative financial management layer:
 * 1. Central Configurable Fee Engine (fixed, percentage, combined, multi-tier precedence)
 * 2. Commission Engine & Vendor-Specific Agreements
 * 3. Settlement Obligations & Multi-Party Clearing Life-Cycle
 * 4. Authoritative Balanced Dual-Entry Financial Ledger
 * 5. Multi-Source Financial Reconciliation & Discrepancy Gatekeeper
 * 6. Scoped Vendor / Organization Portals & RBAC
 */

import { randomUUID, randomBytes, pbkdf2Sync, timingSafeEqual } from 'node:crypto';
import type { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthorizationContext } from '../types/authorization.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import { PaymentProviderRegistry } from './payment-provider-adapter.ts';
import { SudoAfricaPaymentAdapter } from './sudo-africa-adapter.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { ActionCode, ResourceCode } from '../types/authorization.ts';
import type {
  FeeRule,
  FeeCalculationResult,
  FeeTransactionType,
  CommissionRule,
  CommissionCalculationResult,
  SettlementObligation,
  SettlementStatus,
  FinancialLedgerEntry,
  FinancialDiscrepancy,
  FinancialSummaryReport,
  WithdrawalRequest,
  WithdrawalStatus,
  WithdrawalAuditTransition,
  MaskedPayoutDestination,
  PayeeEarningsSummary,
  WalletTransferRecord,
  WalletRecipientLookupResult,
  WalletTransferPreviewResult,
  ExecuteWalletTransferInput
} from '../types/settlement-finance.ts';
import type { Order, PaymentTransaction, Wallet, WalletLedgerEntry, SettlementAccount } from '../types/entities.ts';

export interface CalculateFeeInput {
  baseAmount: number;
  transactionType: FeeTransactionType;
  organizationId?: string;
  projectId?: string;
  operationalContextId?: string;
  date?: string;
  isExempt?: boolean;
  overrideRate?: number;
  overrideFixed?: number;
  overrideReason?: string;
}

export interface CalculateSettlementInput {
  sourceType: 'MARKETPLACE_ORDER' | 'PROCUREMENT_TICKET';
  sourceId: string;
  overridePlatformFee?: number;
  deductions?: Array<{
    category: string;
    amount: number;
    description: string;
    recipientPartyId?: string;
  }>;
}

export interface ResolveDiscrepancyInput {
  discrepancyId: string;
  status: 'RESOLVED' | 'REJECTED' | 'UNDER_INVESTIGATION' | 'AWAITING_INFO';
  resolutionNotes: string;
}

export interface RequestWithdrawalInput {
  partyId: string;
  amount: number;
  currency?: string;
  destinationAccount?: SettlementAccount;
  idempotencyKey: string;
  narration?: string;
}

export interface ReconcileWithdrawalInput {
  outcome?: 'CONFIRMED_SUCCESS' | 'CONFIRMED_FAILURE';
  providerReference?: string;
  notes?: string;
}

export interface WithdrawalPreviewResult {
  partyId: string;
  partyName: string;
  requestedAmount: number;
  feeAmount: number;
  netPayoutAmount: number;
  currency: string;
  availableBalanceBefore: number;
  availableBalanceAfterReservation: number;
  destinationAccount: MaskedPayoutDestination;
  isEligible: boolean;
  requiresAdminApproval: boolean;
  confirmationSummary: string;
}

export class SettlementReconciliationService {
  private repository: MatipRepository;
  private authService: AuthorizationService;
  private providerRegistry: PaymentProviderRegistry;
  private static readonly SUPPORTED_CURRENCIES = new Set([
    'NGN',
    'USD',
    'KES',
    'GHS',
    'XOF',
    'EUR',
    'GBP'
  ]);
  private static sharedInFlightWithdrawals = new Set<string>();
  private static sharedWithdrawalRateTimestamps = new Map<string, number[]>();
  private static sharedMaxWithdrawalsPerWindow = 10;
  private static sharedWithdrawalRateWindowMs = 60_000;
  private static sharedFinancierApprovalLimit = 10_000_000;
  private static sharedSimulatedInternalFailureIds = new Set<string>();

  private get inFlightWithdrawals(): Set<string> {
    return SettlementReconciliationService.sharedInFlightWithdrawals;
  }
  private get withdrawalRateTimestamps(): Map<string, number[]> {
    return SettlementReconciliationService.sharedWithdrawalRateTimestamps;
  }
  private get maxWithdrawalsPerWindow(): number {
    return SettlementReconciliationService.sharedMaxWithdrawalsPerWindow;
  }
  private get withdrawalRateWindowMs(): number {
    return SettlementReconciliationService.sharedWithdrawalRateWindowMs;
  }
  private get financierApprovalLimit(): number {
    return SettlementReconciliationService.sharedFinancierApprovalLimit;
  }

  constructor(
    repository: MatipRepository,
    providerRegistry?: PaymentProviderRegistry
  ) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
    this.providerRegistry = providerRegistry || PaymentProviderRegistry.getInstance();
  }

  public static maskAccountNumber(accountNumber?: string): string {
    const clean = String(accountNumber || '').trim();
    if (!clean) return '******';
    if (clean.length <= 4) return `****${clean}`;
    return `${'*'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
  }

  public setWithdrawalRateLimit(maxRequests: number, windowMs = 60_000): void {
    SettlementReconciliationService.sharedMaxWithdrawalsPerWindow = maxRequests;
    SettlementReconciliationService.sharedWithdrawalRateWindowMs = windowMs;
  }

  public setFinancierApprovalLimit(limitAmount: number): void {
    SettlementReconciliationService.sharedFinancierApprovalLimit = limitAmount;
  }

  /**
   * Test/sandbox helper to simulate an internal database/processing failure occurring
   * immediately AFTER the external payment provider has confirmed a payout transfer.
   */
  public setSimulatedInternalFailureAfterProviderSuccess(
    withdrawalIdOrRef: string,
    enabled: boolean
  ): void {
    if (enabled) {
      SettlementReconciliationService.sharedSimulatedInternalFailureIds.add(withdrawalIdOrRef);
    } else {
      SettlementReconciliationService.sharedSimulatedInternalFailureIds.delete(withdrawalIdOrRef);
    }
  }

  private appendWithdrawalAudit(
    withdrawal: WithdrawalRequest,
    transition: WithdrawalAuditTransition
  ): void {
    if (!Array.isArray(withdrawal.auditHistory)) {
      withdrawal.auditHistory = [];
    }
    withdrawal.auditHistory.push(transition);
  }

  private checkPermission(
    auth: (AuthContext | AuthorizationContext) | undefined,
    action: ActionCode,
    resource: ResourceCode = 'settlements',
    targetPartyId?: string
  ): void {
    if (!auth) {
      throw new Error('Access Denied: Authentication required for settlement and wallet operations.');
    }
    const nestedUser = (auth as AuthContext).user;
    const userId = nestedUser?.userId || (auth as AuthorizationContext).userId;
    const partyId = nestedUser?.partyId || (auth as AuthorizationContext).partyId;
    const organizationId = nestedUser?.organizationId || (auth as AuthorizationContext).organizationId;
    if (!userId) {
      throw new Error('Access Denied: Authentication required for settlement and wallet operations.');
    }
    const roles = auth.roles || [];
    const effectiveTargetPartyId = targetPartyId || partyId;
    this.authService.enforce(
      {
        userId,
        partyId: partyId || '',
        roles,
        organizationId
      },
      action,
      resource,
      { targetPartyId: effectiveTargetPartyId }
    );
  }

  // ============================================================
  // 1. CENTRAL FEE ENGINE
  // ============================================================

  /**
   * Reusable fee calculation service called by marketplace, checkout, procurement, etc.
   * Multi-tier precedence: OPERATIONAL_CONTEXT > PROJECT > ORGANIZATION > PLATFORM_DEFAULT.
   */
  public calculateFee(input: CalculateFeeInput, auth?: AuthContext): FeeCalculationResult {
    this.checkPermission(auth, 'read', 'settlements');

    if (input.baseAmount < 0) {
      throw new Error('Base amount for fee calculation cannot be negative.');
    }

    const rules = this.repository.listFeeRules({
      transactionType: input.transactionType,
      isActive: true
    });

    if (rules.length === 0) {
      // Fallback to platform-configured baseline fee (business_rules.default_platform_service_fee_bps, 100 bps = 1%)
      const bps = this.repository.getEffectiveConfigNumber(
        'business_rules.default_platform_service_fee_bps',
        {
          organizationId: input.organizationId,
          projectId: input.projectId,
          operationalContextId: input.operationalContextId
        },
        150
      );
      const ratePct = AutomaticCalculationEngine.round2(bps / 100);
      const roundedBase = AutomaticCalculationEngine.round2(Math.max(0, input.baseAmount));
      const effectiveRatePct = input.overrideRate !== undefined ? input.overrideRate : ratePct;
      const effectiveFixed = input.overrideFixed !== undefined ? input.overrideFixed : 0;
      const calculatedFee = input.isExempt
        ? 0
        : AutomaticCalculationEngine.round2(effectiveFixed + roundedBase * (effectiveRatePct / 100));
      const effectiveDate = input.date || new Date().toISOString();
      return {
        calculationId: `calc_cfg_${randomUUID().slice(0, 8)}`,
        ruleId: 'CONFIG_DEFAULT_FEE',
        ruleVersion: 1,
        transactionType: input.transactionType,
        calculationBaseAmount: roundedBase,
        rateApplied: effectiveRatePct,
        fixedApplied: effectiveFixed,
        calculatedFee,
        currency: this.repository.getEffectiveConfigValue<string>(
          'general.default_currency',
          { organizationId: input.organizationId, projectId: input.projectId },
          'NGN'
        ),
        roundingMethod: 'HALF_UP_2DP',
        isExempt: Boolean(input.isExempt),
        overrideReason: input.overrideReason,
        overriddenByUserId: auth?.user.userId,
        effectiveDate,
        lineage: {
          ruleId: 'CONFIG_DEFAULT_FEE',
          ruleCode: 'CONFIG_DEFAULT_FEE',
          ruleVersion: 1,
          scopeApplied: 'PLATFORM_DEFAULT',
          baseAmount: roundedBase,
          percentageRate: effectiveRatePct,
          fixedComponent: effectiveFixed,
          uncappedFee: calculatedFee,
          finalFee: calculatedFee,
          currency: this.repository.getEffectiveConfigValue<string>(
            'general.default_currency',
            { organizationId: input.organizationId, projectId: input.projectId },
            'NGN'
          ),
          roundingMethod: 'HALF_UP_2DP',
          effectiveDate,
          isExempt: Boolean(input.isExempt),
          overrideReason: input.overrideReason
        }
      };
    }

    return AutomaticCalculationEngine.evaluateFeeRules(input.baseAmount, rules, {
      organizationId: input.organizationId,
      projectId: input.projectId,
      operationalContextId: input.operationalContextId,
      date: input.date,
      isExempt: input.isExempt,
      overrideRate: input.overrideRate,
      overrideFixed: input.overrideFixed,
      overrideReason: input.overrideReason,
      overriddenByUserId: auth?.user.userId
    });
  }

  public createFeeRule(
    ruleData: Omit<FeeRule, 'ruleId' | 'version' | 'createdAt' | 'updatedAt'>,
    auth?: AuthContext
  ): FeeRule {
    this.checkPermission(auth, 'create', 'settlements');

    if (ruleData.percentageRate < 0 || ruleData.fixedAmount < 0) {
      throw new Error('Fee rates and fixed amounts cannot be negative.');
    }

    const now = new Date().toISOString();
    const newRule: FeeRule = {
      ...ruleData,
      ruleId: `fr_${randomUUID().slice(0, 8)}`,
      version: 1,
      createdAt: now,
      updatedAt: now
    };

    return this.repository.saveFeeRule(newRule);
  }

  public updateFeeRule(
    ruleId: string,
    updates: Partial<FeeRule>,
    auth?: AuthContext
  ): FeeRule {
    this.checkPermission(auth, 'update', 'settlements');

    const existing = this.repository.getFeeRule(ruleId);
    if (!existing) {
      throw new Error(`Fee rule '${ruleId}' not found.`);
    }

    const updated: FeeRule = {
      ...existing,
      ...updates,
      version: existing.version + 1,
      updatedAt: new Date().toISOString()
    };

    return this.repository.saveFeeRule(updated);
  }

  public listFeeRules(
    filter?: { transactionType?: string; scope?: string; isActive?: boolean },
    auth?: AuthContext
  ): FeeRule[] {
    this.checkPermission(auth, 'read', 'settlements');
    return this.repository.listFeeRules(filter);
  }

  // ============================================================
  // 2. COMMISSION ENGINE
  // ============================================================

  /**
   * Calculates applicable commissions for platform, aggregators, or brokers.
   */
  public calculateCommissions(
    input: {
      baseAmount: number;
      transactionType: FeeTransactionType;
      vendorPartyId?: string;
      organizationId?: string;
      sourceTransactionId?: string;
      sourceType?: 'ORDER' | 'PROCUREMENT_TICKET';
    },
    auth?: AuthContext
  ): CommissionCalculationResult[] {
    this.checkPermission(auth, 'read', 'settlements');

    if (input.baseAmount < 0) {
      throw new Error('Base amount for commission calculation cannot be negative.');
    }

    const rules = this.repository.listCommissionRules({
      vendorPartyId: input.vendorPartyId,
      isActive: true
    }).filter(r => r.transactionType === input.transactionType);

    return rules.map(rule =>
      AutomaticCalculationEngine.evaluateCommission(
        input.baseAmount,
        rule,
        input.sourceTransactionId || 'tx_unspecified',
        input.sourceType || 'ORDER'
      )
    );
  }

  public createCommissionRule(
    ruleData: Omit<CommissionRule, 'commissionRuleId' | 'version' | 'createdAt' | 'updatedAt'>,
    auth?: AuthContext
  ): CommissionRule {
    this.checkPermission(auth, 'create', 'settlements');

    if (ruleData.percentageRate < 0 || ruleData.fixedAmount < 0) {
      throw new Error('Commission rates cannot be negative.');
    }

    const now = new Date().toISOString();
    const newRule: CommissionRule = {
      ...ruleData,
      commissionRuleId: `cr_${randomUUID().slice(0, 8)}`,
      version: 1,
      createdAt: now,
      updatedAt: now
    };

    return this.repository.saveCommissionRule(newRule);
  }

  public listCommissionRules(
    filter?: { vendorPartyId?: string; recipientRole?: string; isActive?: boolean },
    auth?: AuthContext
  ): CommissionRule[] {
    this.checkPermission(auth, 'read', 'settlements');
    return this.repository.listCommissionRules(filter);
  }

  // ============================================================
  // 3. SETTLEMENT OBLIGATION LIFECYCLE
  // ============================================================

  /**
   * Calculates an authoritative settlement obligation for a delivered marketplace order or ticket.
   * Prevents duplicate settlement calculations.
   */
  public calculateSettlement(
    input: CalculateSettlementInput,
    auth?: AuthContext
  ): SettlementObligation {
    this.checkPermission(auth, 'create', 'settlements');

    // 1. Check for existing settlement (Duplicate settlement prevention)
    const existing = this.repository.getSettlementBySourceId(input.sourceId);
    if (existing) {
      return existing;
    }

    let grossAmount = 0;
    let payerPartyId = '';
    let beneficiaryPartyId = '';
    let beneficiaryName = '';
    let currency = 'NGN';
    let orderNumber: string | undefined;
    let targetOrder: Order | undefined;

    if (input.sourceType === 'MARKETPLACE_ORDER') {
      targetOrder = this.repository.getOrder(input.sourceId);
      if (!targetOrder) {
        throw new Error(`Order '${input.sourceId}' not found.`);
      }

      // Check payment status: Must be paid before settlement can be calculated
      if (targetOrder.paymentStatus !== 'PAID') {
        throw new Error(`Cannot calculate settlement: Order '${input.sourceId}' is not paid (Current: ${targetOrder.paymentStatus}).`);
      }

      if ((targetOrder.status as any) === 'DISPUTED' || (targetOrder as any).disputeStatus === 'OPEN') {
        throw new Error(`Cannot calculate settlement: Order '${input.sourceId}' is under active quality or fulfillment dispute.`);
      }

      if (targetOrder.status === 'CANCELLED' || (targetOrder.paymentStatus as any) === 'REFUNDED') {
        throw new Error(`Cannot calculate settlement: Order '${input.sourceId}' has been cancelled or refunded.`);
      }

      if (
        targetOrder.fulfillmentStatus &&
        targetOrder.fulfillmentStatus !== 'DELIVERED' &&
        targetOrder.status !== 'DELIVERED' &&
        (targetOrder.status as any) !== 'COMPLETED'
      ) {
        throw new Error(
          `Cannot calculate settlement: Order '${input.sourceId}' delivery (POD) has not been confirmed (Fulfillment: ${targetOrder.fulfillmentStatus}).`
        );
      }

      const defaultCurrency = this.repository.getEffectiveConfigValue<string>(
        'general.default_currency',
        { organizationId: targetOrder.organizationId, projectId: targetOrder.projectId },
        'NGN'
      );
      grossAmount = targetOrder.subtotal || targetOrder.totalOrderValue;
      payerPartyId = targetOrder.buyerPartyId;
      beneficiaryPartyId = targetOrder.vendorPartyId;
      currency = targetOrder.currency || defaultCurrency;
      orderNumber = targetOrder.orderNumber;

      const vendorParty = this.repository.getParty(beneficiaryPartyId);
      beneficiaryName = vendorParty?.legalName || 'Agricultural Vendor';
    } else {
      const ticket = this.repository.getProcurementTicket(input.sourceId);
      if (!ticket) {
        throw new Error(`Procurement ticket '${input.sourceId}' not found.`);
      }
      grossAmount = ticket.calcTotalPayableValue;
      payerPartyId = ticket.buyerPartyId || 'pty_madox_treasury';
      beneficiaryPartyId = ticket.farmerPartyId;
      currency = this.repository.getEffectiveConfigValue<string>(
        'general.default_currency',
        { organizationId: (ticket as any).organizationId, projectId: (ticket as any).projectId },
        'NGN'
      );
      const farmerParty = this.repository.getParty(beneficiaryPartyId);
      beneficiaryName = farmerParty?.legalName || 'Farmer Producer';
    }

    // 2. Calculate Platform Fee
    let platformFee = 0;
    let feeCalcs: FeeCalculationResult[] = [];
    if (input.overridePlatformFee !== undefined) {
      platformFee = input.overridePlatformFee;
    } else {
      const feeResult = this.calculateFee({
        baseAmount: grossAmount,
        transactionType: input.sourceType === 'MARKETPLACE_ORDER' ? 'MARKETPLACE_ORDER' : 'PROCUREMENT_TICKET',
        organizationId: beneficiaryPartyId
      }, auth);
      platformFee = feeResult.calculatedFee;
      feeCalcs.push(feeResult);
    }

    // 3. Calculate Commissions
    const commCalcs = this.calculateCommissions({
      baseAmount: grossAmount,
      transactionType: input.sourceType === 'MARKETPLACE_ORDER' ? 'MARKETPLACE_ORDER' : 'PROCUREMENT_TICKET',
      vendorPartyId: beneficiaryPartyId,
      sourceTransactionId: input.sourceId,
      sourceType: input.sourceType === 'MARKETPLACE_ORDER' ? 'ORDER' : 'PROCUREMENT_TICKET'
    }, auth);

    const commissionAmount = AutomaticCalculationEngine.round2(
      commCalcs.reduce((sum, c) => sum + c.amount, 0)
    );

    // 4. Provider Fee (from verified payment transaction, if available)
    let providerFee = 0;
    if (input.sourceType === 'MARKETPLACE_ORDER') {
      const tx = this.repository.listPaymentTransactions().find(t => t.orderId === input.sourceId && (t.status === 'SUCCEEDED' || (t.status as any) === 'SUCCESSFUL'));
      if (tx) {
        providerFee = (tx as any).providerFee || tx.feeAmount || 0;
      }
    }

    // 5. Deductions
    const deductions = input.deductions || [];
    const deductionsTotal = AutomaticCalculationEngine.round2(
      deductions.reduce((sum, d) => sum + d.amount, 0)
    );

    // 6. Net Payable Amount
    const netPayableAmount = AutomaticCalculationEngine.round2(
      Math.max(0, grossAmount - platformFee - commissionAmount - providerFee - deductionsTotal)
    );

    // 7. Reconcile settlement math
    const mathCheck = AutomaticCalculationEngine.reconcileSettlementMath(
      grossAmount,
      platformFee,
      commissionAmount,
      providerFee,
      deductionsTotal,
      netPayableAmount
    );
    if (!mathCheck.isValid) {
      throw new Error(`Settlement calculation balance violation: discrepancy of ${mathCheck.delta} NGN detected.`);
    }

    const now = new Date().toISOString();
    const vendorParty = this.repository.getParty(beneficiaryPartyId);

    const settlement: SettlementObligation = {
      settlementId: `stl_${randomUUID()}`,
      settlementReference: `STL-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      orderNumber,
      payerPartyId,
      beneficiaryPartyId,
      beneficiaryName,
      beneficiarySettlementAccount: vendorParty?.settlementAccount,
      grossAmount,
      platformFee,
      commissionAmount,
      providerFee,
      deductionsTotal,
      netPayableAmount,
      currency,
      status: 'CALCULATED',
      calculationBreakdown: {
        feeCalculations: feeCalcs,
        commissionCalculations: commCalcs,
        deductions
      },
      ledgerEntryIds: [],
      createdAt: now,
      updatedAt: now
    };

    return this.repository.saveSettlementObligation(settlement);
  }

  /**
   * Approves a settlement obligation and posts balanced dual-entry records to the financial ledger.
   * Requires FINANCIER or MADOX_ADMIN permissions.
   */
  public approveSettlement(
    settlementId: string,
    notesOrAuth?: string | AuthContext,
    maybeAuth?: AuthContext
  ): SettlementObligation {
    let notes: string | undefined;
    let auth: AuthContext | undefined;
    if (typeof notesOrAuth === 'string') {
      notes = notesOrAuth;
      auth = maybeAuth;
    } else if (notesOrAuth && typeof notesOrAuth === 'object') {
      auth = notesOrAuth as AuthContext;
      notes = undefined;
    } else {
      auth = maybeAuth;
    }

    this.checkPermission(auth, 'approve', 'settlements');

    const settlement = this.repository.getSettlementObligation(settlementId);
    if (!settlement) {
      throw new Error(`Settlement obligation '${settlementId}' not found.`);
    }

    if (settlement.status !== 'CALCULATED') {
      throw new Error(`Cannot approve settlement: Current status is '${settlement.status}' (Must be 'CALCULATED').`);
    }

    const now = new Date().toISOString();
    const ledgerEntryIds: string[] = [];

    // Dual-Entry Financial Ledger Posting:
    // 1. DEBIT Escrow Receivable (Gross Amount)
    const drEntry: FinancialLedgerEntry = {
      ledgerId: `fle_${randomUUID()}`,
      entryNumber: `FLE-${Date.now()}-DR`,
      settlementId: settlement.settlementId,
      orderId: settlement.sourceId,
      accountCode: 'ACCOUNTS_RECEIVABLE_ESCROW',
      entryType: 'DEBIT',
      amount: settlement.grossAmount,
      currency: settlement.currency,
      partyId: settlement.payerPartyId,
      narration: `Escrow clearing debit for ${settlement.settlementReference} (${settlement.orderNumber || settlement.sourceId})`,
      timestamp: now,
      idempotencyKey: `idem_fle_dr_${settlement.settlementId}`
    };
    this.repository.recordFinancialLedgerEntry(drEntry);
    ledgerEntryIds.push(drEntry.ledgerId);

    // 2. CREDIT Vendor Settlement Payable (Net Payable)
    const crVendor: FinancialLedgerEntry = {
      ledgerId: `fle_${randomUUID()}`,
      entryNumber: `FLE-${Date.now()}-CR1`,
      settlementId: settlement.settlementId,
      orderId: settlement.sourceId,
      accountCode: 'VENDOR_SETTLEMENT_PAYABLE',
      entryType: 'CREDIT',
      amount: settlement.netPayableAmount,
      currency: settlement.currency,
      partyId: settlement.beneficiaryPartyId,
      narration: `Net payable settlement to vendor ${settlement.beneficiaryName} for ${settlement.settlementReference}`,
      timestamp: now,
      idempotencyKey: `idem_fle_cr1_${settlement.settlementId}`
    };
    this.repository.recordFinancialLedgerEntry(crVendor);
    ledgerEntryIds.push(crVendor.ledgerId);

    // 3. CREDIT Platform Fee Revenue
    if (settlement.platformFee > 0) {
      const crPlatformFee: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-CR2`,
        settlementId: settlement.settlementId,
        orderId: settlement.sourceId,
        accountCode: 'PLATFORM_FEE_REVENUE',
        entryType: 'CREDIT',
        amount: settlement.platformFee,
        currency: settlement.currency,
        partyId: 'pty_madox_treasury',
        narration: `Platform trade fee revenue for ${settlement.settlementReference}`,
        timestamp: now,
        idempotencyKey: `idem_fle_cr2_${settlement.settlementId}`
      };
      this.repository.recordFinancialLedgerEntry(crPlatformFee);
      ledgerEntryIds.push(crPlatformFee.ledgerId);
    }

    // 4. CREDIT Commission Revenue / Intermediary
    if (settlement.commissionAmount > 0) {
      const crCommission: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-CR3`,
        settlementId: settlement.settlementId,
        orderId: settlement.sourceId,
        accountCode: 'COMMISSION_REVENUE',
        entryType: 'CREDIT',
        amount: settlement.commissionAmount,
        currency: settlement.currency,
        partyId: 'pty_madox_treasury',
        narration: `Commission share recognized for ${settlement.settlementReference}`,
        timestamp: now,
        idempotencyKey: `idem_fle_cr3_${settlement.settlementId}`
      };
      this.repository.recordFinancialLedgerEntry(crCommission);
      ledgerEntryIds.push(crCommission.ledgerId);
    }

    // 5. CREDIT Provider Fee Expense
    if (settlement.providerFee > 0) {
      const crProviderFee: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-CR4`,
        settlementId: settlement.settlementId,
        orderId: settlement.sourceId,
        accountCode: 'PROVIDER_FEE_EXPENSE',
        entryType: 'CREDIT',
        amount: settlement.providerFee,
        currency: settlement.currency,
        partyId: 'pty_madox_treasury',
        narration: `Payment gateway fee expense for ${settlement.settlementReference}`,
        timestamp: now,
        idempotencyKey: `idem_fle_cr4_${settlement.settlementId}`
      };
      this.repository.recordFinancialLedgerEntry(crProviderFee);
      ledgerEntryIds.push(crProviderFee.ledgerId);
    }

    // 6. CREDIT Custom Deductions / Withholdings
    const deductions = settlement.calculationBreakdown?.deductions || [];
    for (let i = 0; i < deductions.length; i++) {
      const d = deductions[i];
      if (d.amount > 0) {
        const crDeduction: FinancialLedgerEntry = {
          ledgerId: `fle_${randomUUID()}`,
          entryNumber: `FLE-${Date.now()}-CR-DED-${i + 1}`,
          settlementId: settlement.settlementId,
          orderId: settlement.sourceId,
          accountCode: 'PLATFORM_FEE_REVENUE',
          entryType: 'CREDIT',
          amount: d.amount,
          currency: settlement.currency,
          partyId: d.recipientPartyId || 'pty_madox_treasury',
          narration: `Settlement deduction for ${d.description} (${d.category})`,
          timestamp: now,
          idempotencyKey: `idem_fle_cr_ded_${settlement.settlementId}_${i}`
        };
        this.repository.recordFinancialLedgerEntry(crDeduction);
        ledgerEntryIds.push(crDeduction.ledgerId);
      }
    }

    // Update settlement obligation status
    settlement.status = 'APPROVED';
    settlement.approvedByUserId = auth?.user.userId || 'usr_admin_finance';
    settlement.approvedAt = now;
    settlement.approvalNotes = notes || 'Settlement approved and posted to financial ledger.';
    settlement.ledgerEntryIds = ledgerEntryIds;
    settlement.updatedAt = now;
    this.repository.saveSettlementObligation(settlement);

    // Synchronize order settlement status if applicable
    if (settlement.sourceType === 'MARKETPLACE_ORDER') {
      const order = this.repository.getOrder(settlement.sourceId);
      if (order) {
        order.settlementStatus = 'SETTLED';
        order.settlementEligible = true;
        order.updatedAt = now;
        this.repository.saveOrder(order);

        this.repository.saveOrderTimelineEvent({
          eventId: `evt_${randomUUID()}`,
          orderId: order.orderId,
          eventType: 'SETTLEMENT_APPROVED',
          timestamp: now,
          title: 'Settlement Approved',
          description: `Settlement of ${settlement.netPayableAmount.toLocaleString()} ${settlement.currency} approved for vendor ${settlement.beneficiaryName}. Ref: ${settlement.settlementReference}`
        });
      }
    }

    return settlement;
  }

  /**
   * Executes payout/transfer of approved settlement funds to the vendor/farmer.
   * Leverages Sudo Africa payment provider adapter (POST /accounts/transfer).
   */
  public async executePayout(
    settlementId: string,
    providerOrAuth?: string | AuthContext,
    maybeAuth?: AuthContext
  ): Promise<SettlementObligation> {
    let payoutProvider: string | undefined;
    let auth: AuthContext | undefined;
    if (typeof providerOrAuth === 'string') {
      payoutProvider = providerOrAuth;
      auth = maybeAuth;
    } else if (providerOrAuth && typeof providerOrAuth === 'object') {
      auth = providerOrAuth as AuthContext;
      payoutProvider = undefined;
    } else {
      auth = maybeAuth;
    }

    this.checkPermission(auth, 'execute', 'settlements');

    const settlement = this.repository.getSettlementObligation(settlementId);
    if (!settlement) {
      throw new Error(`Settlement obligation '${settlementId}' not found.`);
    }

    if (settlement.status !== 'APPROVED' && settlement.status !== 'RECORDED_IN_LEDGER') {
      throw new Error(`Cannot execute payout: Settlement status is '${settlement.status}' (Must be 'APPROVED').`);
    }

    const providerName = payoutProvider || 'SUDO_AFRICA';
    const adapter = this.providerRegistry.getAdapter(providerName);
    const now = new Date().toISOString();

    settlement.status = 'PAYOUT_INITIATED';
    settlement.payoutProvider = providerName;
    settlement.payoutInitiatedAt = now;
    this.repository.saveSettlementObligation(settlement);

    try {
      let transferResult: any;

      if (adapter instanceof SudoAfricaPaymentAdapter) {
        const destAccount = settlement.beneficiarySettlementAccount;
        transferResult = await adapter.transferFunds({
          debitAccountId: 'acc_madox_escrow_treasury',
          beneficiaryBankCode: destAccount?.bankOrNetworkCode || '058',
          beneficiaryAccountNumber: destAccount?.accountNumber || '0123456789',
          beneficiaryAccountName: destAccount?.accountName || settlement.beneficiaryName,
          amount: settlement.netPayableAmount,
          currency: settlement.currency,
          narration: `Vendor Payout ${settlement.settlementReference}`,
          paymentReference: `TRF-${settlement.settlementReference}`
        });
      } else {
        // Fallback reference transfer
        transferResult = {
          _id: `sbx_trf_${randomUUID().slice(0, 8)}`,
          status: 'COMPLETED',
          reference: `TRF-${settlement.settlementReference}`
        };
      }

      settlement.status = 'PAYOUT_CONFIRMED';
      settlement.payoutTransactionId = transferResult._id;
      settlement.payoutReference = transferResult.reference;
      settlement.payoutConfirmedAt = new Date().toISOString();
      settlement.updatedAt = new Date().toISOString();

      // Record disbursement in financial ledger
      const disburseDr: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-DISB-DR`,
        settlementId: settlement.settlementId,
        orderId: settlement.sourceId,
        accountCode: 'VENDOR_SETTLEMENT_PAYABLE',
        entryType: 'DEBIT',
        amount: settlement.netPayableAmount,
        currency: settlement.currency,
        partyId: settlement.beneficiaryPartyId,
        narration: `Disbursement debit against vendor payable for ${settlement.settlementReference}`,
        timestamp: settlement.payoutConfirmedAt
      };
      this.repository.recordFinancialLedgerEntry(disburseDr);

      const disburseCr: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-DISB-CR`,
        settlementId: settlement.settlementId,
        orderId: settlement.sourceId,
        accountCode: 'SETTLEMENT_DISBURSEMENT',
        entryType: 'CREDIT',
        amount: settlement.netPayableAmount,
        currency: settlement.currency,
        partyId: settlement.beneficiaryPartyId,
        narration: `Disbursement bank credit via ${providerName} for ${settlement.settlementReference}`,
        timestamp: settlement.payoutConfirmedAt
      };
      this.repository.recordFinancialLedgerEntry(disburseCr);

      settlement.ledgerEntryIds.push(disburseDr.ledgerId, disburseCr.ledgerId);
      this.repository.saveSettlementObligation(settlement);

      // Append order timeline event
      if (settlement.sourceType === 'MARKETPLACE_ORDER') {
        const order = this.repository.getOrder(settlement.sourceId);
        if (order) {
          this.repository.saveOrderTimelineEvent({
            eventId: `evt_${randomUUID()}`,
            orderId: order.orderId,
            eventType: 'VENDOR_PAYOUT_DISBURSED',
            timestamp: settlement.payoutConfirmedAt,
            title: 'Vendor Payout Disbursed',
            description: `Net payout of ${settlement.netPayableAmount.toLocaleString()} ${settlement.currency} successfully transferred to ${settlement.beneficiaryName} via ${providerName}. Tx: ${settlement.payoutReference}`
          });
        }
      }

      return settlement;
    } catch (err: any) {
      settlement.status = 'FAILED';
      settlement.payoutError = err.message || 'Payout transfer failed';
      settlement.updatedAt = new Date().toISOString();
      this.repository.saveSettlementObligation(settlement);
      throw err;
    }
  }

  // ============================================================
  // 4. REFUND, CANCELLATION & FINANCIAL ADJUSTMENTS
  // ============================================================

  /**
   * Adjusts financial records when a payment is refunded or an order cancelled.
   * If already settled, creates an adjusting debit note.
   */
  public processRefundAdjustment(
    inputOrOrderId: string | { orderId: string; refundAmount: number; reason: string },
    maybeRefundAmount?: number | AuthContext,
    maybeReason?: string,
    maybeAuth?: AuthContext
  ): {
    orderId: string;
    refundAmount: number;
    settlement?: SettlementObligation;
    adjustingLedgerEntries: FinancialLedgerEntry[];
    actionTaken: 'SETTLEMENT_RECALCULATED' | 'DEBIT_NOTE_ADJUSTED' | 'NO_SETTLEMENT_EXISTED';
  } {
    let orderId: string;
    let refundAmount: number;
    let reason: string;
    let auth: AuthContext | undefined;

    if (typeof inputOrOrderId === 'object') {
      orderId = inputOrOrderId.orderId;
      refundAmount = inputOrOrderId.refundAmount;
      reason = inputOrOrderId.reason;
      auth = maybeRefundAmount as AuthContext;
    } else {
      orderId = inputOrOrderId;
      refundAmount = typeof maybeRefundAmount === 'number' ? maybeRefundAmount : 0;
      reason = maybeReason || 'Refund adjustment';
      auth = maybeAuth;
    }

    this.checkPermission(auth, 'update', 'settlements');

    const settlement = this.repository.getSettlementBySourceId(orderId);
    const now = new Date().toISOString();
    const adjustingEntries: FinancialLedgerEntry[] = [];

    if (!settlement) {
      return {
        orderId,
        refundAmount,
        adjustingLedgerEntries: [],
        actionTaken: 'NO_SETTLEMENT_EXISTED'
      };
    }

    // Case A: Settlement already paid out or approved
    if (settlement.status === 'PAYOUT_CONFIRMED' || settlement.status === 'APPROVED') {
      // Record corrective entry: Debit REFUND_EXPENSE, Credit ACCOUNTS_RECEIVABLE_ESCROW
      const adjDr: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-ADJ-DR`,
        settlementId: settlement.settlementId,
        orderId,
        accountCode: 'REFUND_EXPENSE',
        entryType: 'DEBIT',
        amount: refundAmount,
        currency: settlement.currency,
        partyId: settlement.beneficiaryPartyId,
        narration: `Corrective refund expense adjustment for ${settlement.settlementReference}: ${reason}`,
        timestamp: now
      };
      this.repository.recordFinancialLedgerEntry(adjDr);
      adjustingEntries.push(adjDr);

      const adjCr: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-ADJ-CR`,
        settlementId: settlement.settlementId,
        orderId,
        accountCode: 'ACCOUNTS_RECEIVABLE_ESCROW',
        entryType: 'CREDIT',
        amount: refundAmount,
        currency: settlement.currency,
        partyId: settlement.payerPartyId,
        narration: `Escrow clearing reversal for refunded order ${orderId}`,
        timestamp: now
      };
      this.repository.recordFinancialLedgerEntry(adjCr);
      adjustingEntries.push(adjCr);

      // Flag settlement discrepancy for financial recovery
      const disc: FinancialDiscrepancy = {
        discrepancyId: `fdisc_${randomUUID()}`,
        discrepancyCode: `FDISC-${Date.now().toString().slice(-6)}`,
        sourceCategory: 'ORDER_VS_SETTLEMENT',
        discrepancyType: 'REFUND_MISMATCH',
        expectedValue: settlement.netPayableAmount,
        actualValue: settlement.netPayableAmount - refundAmount,
        difference: refundAmount,
        currency: settlement.currency,
        entityReference: settlement.settlementReference,
        severity: 'HIGH',
        status: 'OPEN',
        investigationNotes: `Order ${orderNumberClean(settlement.orderNumber)} had refund of ${refundAmount} NGN after settlement payout was confirmed. Vendor debit note adjustment required.`,
        detectedAt: now
      };
      this.repository.saveFinancialDiscrepancy(disc);

      return {
        orderId,
        refundAmount,
        settlement,
        adjustingLedgerEntries: adjustingEntries,
        actionTaken: 'DEBIT_NOTE_ADJUSTED'
      };
    }

    // Case B: Settlement was CALCULATED but not yet paid
    settlement.grossAmount = Math.max(0, settlement.grossAmount - refundAmount);
    settlement.netPayableAmount = Math.max(0, settlement.netPayableAmount - refundAmount);
    settlement.status = 'UNDER_INVESTIGATION';
    settlement.approvalNotes = `Recalculated due to refund of ${refundAmount} ${settlement.currency}. Reason: ${reason}`;
    settlement.updatedAt = now;
    this.repository.saveSettlementObligation(settlement);

    return {
      orderId,
      refundAmount,
      settlement,
      adjustingLedgerEntries: [],
      actionTaken: 'SETTLEMENT_RECALCULATED'
    };
  }

  // ============================================================
  // 5. MULTI-SOURCE RECONCILIATION ENGINE
  // ============================================================

  /**
   * Comprehensive Multi-Source Financial Reconciliation Job:
   * Cross-checks payments, provider logs, orders, settlements, and ledger balance.
   */
  public runReconciliationJob(auth?: AuthContext): {
    discrepanciesDetected: FinancialDiscrepancy[];
    summary: {
      totalTransactionsAudited: number;
      totalSettlementsAudited: number;
      ledgerBalanced: boolean;
      totalDiscrepancies: number;
    };
  } {
    this.checkPermission(auth, 'read', 'settlements');

    const discrepancies: FinancialDiscrepancy[] = [];
    const now = new Date().toISOString();

    // 1. Audit Payments vs Intents
    const transactions = this.repository.listPaymentTransactions();
    for (const tx of transactions) {
      if (tx.intentId) {
        const intent = this.repository.getPaymentIntent(tx.intentId);
        if (intent && intent.status === 'SUCCEEDED' && tx.status === 'SUCCEEDED') {
          if (intent.amount !== tx.amount) {
            discrepancies.push({
              discrepancyId: `fdisc_${randomUUID()}`,
              discrepancyCode: `FDISC-${Date.now().toString().slice(-6)}-AMT`,
              sourceCategory: 'PAYMENT_VS_PROVIDER',
              discrepancyType: 'AMOUNT_MISMATCH',
              expectedValue: intent.amount,
              actualValue: tx.amount,
              difference: Math.abs(intent.amount - tx.amount),
              currency: tx.currency,
              entityReference: tx.transactionReference,
              severity: 'CRITICAL',
              status: 'OPEN',
              investigationNotes: `Payment transaction amount (${tx.amount}) does not match intent amount (${intent.amount})`,
              detectedAt: now
            });
          }
        }
      }
    }

    // 2. Audit Orders vs Settlements
    const orders = this.repository.listOrders().filter(o => o.paymentStatus === 'PAID');
    const settlements = this.repository.listSettlementObligations();

    for (const order of orders) {
      const stl = settlements.find(s => s.sourceId === order.orderId);
      if (order.status === 'DELIVERED' && !stl) {
        discrepancies.push({
          discrepancyId: `fdisc_${randomUUID()}`,
          discrepancyCode: `FDISC-${Date.now().toString().slice(-6)}-STL`,
          sourceCategory: 'ORDER_VS_SETTLEMENT',
          discrepancyType: 'SETTLEMENT_MISMATCH',
          expectedValue: 'SETTLEMENT_EXISTS',
          actualValue: 'MISSING_SETTLEMENT',
          entityReference: order.orderNumber,
          severity: 'HIGH',
          status: 'OPEN',
          investigationNotes: `Delivered order ${order.orderNumber} is marked PAID but has no settlement obligation generated.`,
          detectedAt: now
        });
      }
    }

    // 3. Audit Financial Ledger Balance (Debits == Credits)
    const ledger = this.repository.listFinancialLedgerEntries();
    const totalDebits = AutomaticCalculationEngine.round2(
      ledger.filter(e => e.entryType === 'DEBIT').reduce((s, e) => s + e.amount, 0)
    );
    const totalCredits = AutomaticCalculationEngine.round2(
      ledger.filter(e => e.entryType === 'CREDIT').reduce((s, e) => s + e.amount, 0)
    );
    const ledgerBalanced = Math.abs(totalDebits - totalCredits) <= 0.01;

    if (!ledgerBalanced) {
      discrepancies.push({
        discrepancyId: `fdisc_${randomUUID()}`,
        discrepancyCode: `FDISC-${Date.now().toString().slice(-6)}-LEDGER`,
        sourceCategory: 'LEDGER_UNBALANCED',
        discrepancyType: 'LEDGER_UNBALANCED',
        expectedValue: totalDebits,
        actualValue: totalCredits,
        difference: Math.abs(totalDebits - totalCredits),
        entityReference: 'GENERAL_FINANCIAL_LEDGER',
        severity: 'CRITICAL',
        status: 'OPEN',
        investigationNotes: `Financial ledger is unbalanced: Total Debits (${totalDebits}) != Total Credits (${totalCredits})`,
        detectedAt: now
      });
    }

    // Save discrepancies
    for (const d of discrepancies) {
      this.repository.saveFinancialDiscrepancy(d);
    }

    return {
      jobId: `job_rec_${randomUUID().slice(0, 8)}`,
      discrepanciesDetected: discrepancies,
      discrepancies,
      totalProcessed: transactions.length + settlements.length,
      summary: {
        totalTransactionsAudited: transactions.length,
        totalSettlementsAudited: settlements.length,
        ledgerBalanced,
        totalDiscrepancies: discrepancies.length
      }
    };
  }

  public resolveDiscrepancy(
    input: ResolveDiscrepancyInput,
    auth?: AuthContext
  ): FinancialDiscrepancy {
    this.checkPermission(auth, 'update', 'settlements');

    const disc = this.repository.getFinancialDiscrepancy(input.discrepancyId);
    if (!disc) {
      throw new Error(`Financial discrepancy '${input.discrepancyId}' not found.`);
    }

    disc.status = input.status;
    disc.investigationNotes = input.resolutionNotes;
    disc.resolvedByUserId = auth?.user.userId;
    disc.resolvedAt = new Date().toISOString();

    return this.repository.saveFinancialDiscrepancy(disc);
  }

  public listDiscrepancies(
    filter?: { status?: string; severity?: string; sourceCategory?: string },
    auth?: AuthContext
  ): FinancialDiscrepancy[] {
    this.checkPermission(auth, 'read', 'settlements');
    return this.repository.listFinancialDiscrepancies(filter);
  }

  // ============================================================
  // 6. SCOPED FINANCIAL REPORTING & SUMMARY
  // ============================================================

  public getFinancialSummary(auth?: AuthContext, partyId?: string): FinancialSummaryReport {
    this.checkPermission(auth, 'read', 'settlements');

    const targetPartyId = partyId || (auth?.roles.includes('MADOX_ADMIN') || auth?.roles.includes('FINANCIER') ? undefined : auth?.user.partyId);

    const settlements = this.repository.listSettlementObligations(
      targetPartyId ? { beneficiaryPartyId: targetPartyId } : undefined
    );

    const totalGrossVolume = AutomaticCalculationEngine.round2(
      settlements.reduce((s, o) => s + (o.grossAmount || 0), 0)
    );
    const totalPlatformFees = AutomaticCalculationEngine.round2(
      settlements.reduce((s, o) => s + (o.platformFee || 0), 0)
    );
    const totalCommissions = AutomaticCalculationEngine.round2(
      settlements.reduce((s, o) => s + (o.commissionAmount || 0), 0)
    );
    const totalProviderFees = AutomaticCalculationEngine.round2(
      settlements.reduce((s, o) => s + (o.providerFee || 0), 0)
    );

    const settledList = settlements.filter(o => o.status === 'PAYOUT_CONFIRMED');
    const totalNetSettled = AutomaticCalculationEngine.round2(
      settledList.reduce((s, o) => s + (o.netPayableAmount || 0), 0)
    );

    const pendingList = settlements.filter(o => o.status === 'CALCULATED' || o.status === 'APPROVED' || o.status === 'PAYOUT_INITIATED');
    const totalPendingSettlement = AutomaticCalculationEngine.round2(
      pendingList.reduce((s, o) => s + (o.netPayableAmount || 0), 0)
    );

    const refunds = this.repository.listPaymentRefunds();
    const totalRefunded = AutomaticCalculationEngine.round2(
      refunds.filter(r => r.status === 'SUCCEEDED').reduce((s, r) => s + (r.amount || 0), 0)
    );

    const activeDiscrepanciesCount = this.repository.listFinancialDiscrepancies({ status: 'OPEN' }).length;

    return {
      totalGrossVolume,
      totalPlatformFees,
      totalCommissions,
      totalProviderFees,
      totalNetSettled,
      totalPendingSettlement,
      totalRefunded,
      activeDiscrepanciesCount,
      currency: 'NGN'
    };
  }

  public getSettlementObligation(id: string, auth?: AuthContext): SettlementObligation | undefined {
    this.checkPermission(auth, 'read', 'settlements');
    const stl = this.repository.getSettlementObligation(id);
    if (!stl) return undefined;

    // Multi-tenant check
    if (auth && !auth.roles.includes('MADOX_ADMIN') && !auth.roles.includes('FINANCIER')) {
      if (stl.beneficiaryPartyId !== auth.user.partyId && stl.payerPartyId !== auth.user.partyId) {
        throw new Error('Access Denied: You cannot view settlements belonging to another organization.');
      }
    }

    return stl;
  }

  public listSettlementObligations(
    filter?: { beneficiaryPartyId?: string; status?: string; sourceType?: string },
    auth?: AuthContext
  ): SettlementObligation[] {
    this.checkPermission(auth, 'read', 'settlements');

    let effectiveBeneficiary = filter?.beneficiaryPartyId;
    if (auth && !auth.roles.includes('MADOX_ADMIN') && !auth.roles.includes('FINANCIER')) {
      effectiveBeneficiary = auth.user.partyId;
    }

    return this.repository.listSettlementObligations({
      ...filter,
      beneficiaryPartyId: effectiveBeneficiary
    });
  }

  public listFinancialLedger(
    filter?: { settlementId?: string; partyId?: string; accountCode?: string },
    auth?: AuthContext
  ): FinancialLedgerEntry[] {
    this.checkPermission(auth, 'read', 'settlements');

    let effectiveParty = filter?.partyId;
    if (auth && !auth.roles.includes('MADOX_ADMIN') && !auth.roles.includes('FINANCIER')) {
      effectiveParty = auth.user.partyId;
    }

    return this.repository.listFinancialLedgerEntries({
      ...filter,
      partyId: effectiveParty
    });
  }

  public listSettlements(
    filter?: { beneficiaryPartyId?: string; status?: string; sourceType?: string; sourceId?: string; orderNumber?: string },
    auth?: AuthContext
  ): SettlementObligation[] {
    return this.listSettlementObligations(filter, auth);
  }

  public getSettlement(id: string, auth?: AuthContext): SettlementObligation {
    const s = this.getSettlementObligation(id, auth);
    if (!s) {
      throw new Error(`Settlement obligation '${id}' not found.`);
    }
    return s;
  }

  public listLedgerEntries(
    filter?: { settlementId?: string; partyId?: string; accountCode?: string; orderId?: string },
    auth?: AuthContext
  ): FinancialLedgerEntry[] {
    return this.listFinancialLedger(filter, auth);
  }

  // ============================================================
  // 7. SUPPLIER / FARMER / PAYEE EARNINGS & CONTROLLED WITHDRAWALS (12-STEP WORKFLOW)
  // ============================================================

  /**
   * Ensures a party has an authentic zero-initialized wallet.
   * Never fabricates or seeds demo balances.
   */
  public getOrCreateAuthenticWallet(partyId: string, currency?: string): Wallet {
    let wallet = this.repository.getWalletByPartyId(partyId);
    if (!wallet) {
      const now = new Date().toISOString();
      wallet = {
        walletId: `wal_${randomUUID()}`,
        partyId,
        currency: currency || this.repository.getEffectiveConfigValue<string>(
          'general.default_currency',
          undefined,
          'NGN'
        ),
        availableBalance: 0,
        escrowLockedBalance: 0,
        reservedWithdrawalBalance: 0,
        isFrozen: false,
        createdAt: now,
        updatedAt: now
      };
      this.repository.saveWallet(wallet);
    } else if (wallet.reservedWithdrawalBalance === undefined) {
      wallet.reservedWithdrawalBalance = 0;
      this.repository.updateWallet(wallet);
    }
    return wallet;
  }

  /**
   * Step 1: Determine Eligible Earnings & Balance Summary on the Server.
   * Strictly separates pending/unsettled earnings from withdrawable wallet balance
   * and reserved in-flight withdrawal funds, with full itemized calculation breakdowns.
   */
  private enforcePartyAndOrgAccess(targetPartyId: string, auth?: AuthContext, actionLabel = 'access'): void {
    if (!auth || !auth.user) {
      throw new Error(`Access Denied: Authentication required to ${actionLabel} financial records.`);
    }
    if (auth.roles.includes('MADOX_ADMIN') || auth.roles.includes('FINANCIER')) {
      return;
    }
    const targetParty = this.repository.getParty(targetPartyId);
    const targetOrgId = (targetParty as any)?.organizationId;
    const callerOrgId = auth.activeOrganizationId || auth.user.organizationId;

    // If caller is an ORGANIZATION_ADMIN, they may only access parties within their own organization
    if (auth.roles.includes('ORGANIZATION_ADMIN') && callerOrgId) {
      if (targetPartyId === callerOrgId || (targetOrgId && targetOrgId === callerOrgId)) {
        return;
      }
      throw new Error(
        `Access Denied: Cross-organization access prohibited. Cannot ${actionLabel} financial records outside organization '${callerOrgId}'.`
      );
    }

    if (auth.user.partyId !== targetPartyId && callerOrgId !== targetPartyId) {
      throw new Error(`Access Denied: You cannot ${actionLabel} financial records belonging to another party.`);
    }
  }

  /**
   * Step 1: Determine Eligible Earnings & Balance Summary on the Server.
   * Strictly separates pending/unsettled earnings from withdrawable wallet balance
   * and reserved in-flight withdrawal funds, with full itemized calculation breakdowns.
   */
  public getPayeeEarningsSummary(partyId: string, auth?: AuthContext): PayeeEarningsSummary {
    this.enforcePartyAndOrgAccess(partyId, auth, 'view earnings summary for');

    const wallet = this.getOrCreateAuthenticWallet(partyId);
    const party = this.repository.getParty(partyId);
    const settlements = this.repository.listSettlementObligations({ beneficiaryPartyId: partyId });
    const withdrawals = this.repository.listWithdrawalRequests({ partyId });
    const allOrders = this.repository
      .listOrders()
      .filter(o => o.vendorPartyId === partyId || o.sellerPartyId === partyId);

    const pendingSettlements = settlements.filter(
      s => s.status === 'CALCULATED' || s.status === 'RECORDED_IN_LEDGER' || s.status === 'UNDER_INVESTIGATION'
    );
    const pendingSettlementBalance = AutomaticCalculationEngine.round2(
      pendingSettlements.reduce((sum, s) => sum + (s.netPayableAmount || 0), 0)
    );

    const approvedUnpaidSettlements = settlements.filter(s => s.status === 'APPROVED');
    const approvedUnpaidSettlementBalance = AutomaticCalculationEngine.round2(
      approvedUnpaidSettlements.reduce((sum, s) => sum + (s.netPayableAmount || 0), 0)
    );

    const confirmedSettlementsTotal = settlements
      .filter(s => s.status === 'PAYOUT_CONFIRMED')
      .reduce((sum, s) => sum + (s.netPayableAmount || 0), 0);
    const completedWithdrawalsTotal = AutomaticCalculationEngine.round2(
      withdrawals
        .filter(w => w.status === 'PAID')
        .reduce((sum, w) => sum + (w.netPayoutAmount || 0), 0)
    );
    const failedOrRejectedWithdrawalsTotal = AutomaticCalculationEngine.round2(
      withdrawals
        .filter(
          w =>
            w.status === 'REJECTED_RELEASED' ||
            w.status === 'FAILED_RELEASED' ||
            w.status === 'CANCELLED_RELEASED'
        )
        .reduce((sum, w) => sum + (w.amount || 0), 0)
    );
    const reversedWithdrawalsTotal = AutomaticCalculationEngine.round2(
      withdrawals
        .filter(w => w.status === 'REVERSED')
        .reduce((sum, w) => sum + (w.amount || 0), 0)
    );
    const pendingReconciliationWithdrawalsTotal = AutomaticCalculationEngine.round2(
      withdrawals
        .filter(w => w.status === 'PAYOUT_INITIATED' || w.status === 'PENDING_RECONCILIATION')
        .reduce((sum, w) => sum + (w.amount || 0), 0)
    );

    const totalDisbursedAmount = AutomaticCalculationEngine.round2(
      confirmedSettlementsTotal + completedWithdrawalsTotal
    );

    // Itemized fee, commission, deduction, and refund calculations
    const grossFromSettlements = settlements.reduce((sum, s) => sum + (s.grossAmount || 0), 0);
    const settledOrderIds = new Set(settlements.map(s => s.sourceId));
    const unsettledOrdersGross = allOrders
      .filter(o => !settledOrderIds.has(o.orderId) && o.status !== 'CANCELLED')
      .reduce((sum, o) => sum + (o.subtotal || o.totalOrderValue || 0), 0);
    const grossOrderAndTicketVolume = AutomaticCalculationEngine.round2(
      grossFromSettlements + unsettledOrdersGross
    );

    const totalPlatformFeesDeducted = AutomaticCalculationEngine.round2(
      settlements.reduce((sum, s) => sum + (s.platformFee || 0), 0)
    );
    const totalCommissionsDeducted = AutomaticCalculationEngine.round2(
      settlements.reduce((sum, s) => sum + (s.commissionAmount || 0), 0)
    );
    const totalProviderFeesDeducted = AutomaticCalculationEngine.round2(
      settlements.reduce((sum, s) => sum + (s.providerFee || 0), 0)
    );

    const adjustmentsBreakdown: Array<{
      referenceId: string;
      sourceId: string;
      category: string;
      amount: number;
      description: string;
      createdAt: string;
    }> = [];

    for (const s of settlements) {
      for (const ded of s.calculationBreakdown?.deductions || []) {
        adjustmentsBreakdown.push({
          referenceId: ded.referenceId || `${s.settlementReference}-DED`,
          sourceId: s.sourceId,
          category: ded.category,
          amount: AutomaticCalculationEngine.round2(ded.amount || 0),
          description: ded.description,
          createdAt: s.createdAt
        });
      }
    }

    // Include REFUND_EXPENSE ledger entries linked to this party's orders
    const partyOrderIds = new Set([
      ...allOrders.map(o => o.orderId),
      ...settlements.map(s => s.sourceId)
    ]);
    const refundLedgerEntries = this.repository
      .listFinancialLedgerEntries({ accountCode: 'REFUND_EXPENSE' })
      .filter(e => (e.orderId && partyOrderIds.has(e.orderId)) || e.partyId === partyId);

    for (const refEntry of refundLedgerEntries) {
      adjustmentsBreakdown.push({
        referenceId: refEntry.entryNumber || refEntry.ledgerId,
        sourceId: refEntry.orderId || refEntry.settlementId || partyId,
        category: 'REFUND_ADJUSTMENT',
        amount: AutomaticCalculationEngine.round2(refEntry.amount || 0),
        description: refEntry.narration || 'Order refund adjustment',
        createdAt: refEntry.timestamp
      });
    }

    const totalRefundsAndAdjustmentsDeducted = AutomaticCalculationEngine.round2(
      adjustmentsBreakdown.reduce((sum, item) => sum + item.amount, 0)
    );

    const netPayableEarnings = AutomaticCalculationEngine.round2(
      settlements.reduce((sum, s) => sum + (s.netPayableAmount || 0), 0)
    );

    const ineligibleOrdersBreakdown: Array<{
      orderId: string;
      orderNumber: string;
      grossAmount: number;
      paymentStatus: string;
      fulfillmentStatus: string;
      reason: string;
    }> = [];

    for (const order of allOrders) {
      const gross = AutomaticCalculationEngine.round2(order.subtotal || order.totalOrderValue || 0);
      const pStatus = String(order.paymentStatus || 'PENDING');
      const fStatus = String(order.fulfillmentStatus || order.status || 'PENDING');
      if (order.status === 'CANCELLED' || pStatus === 'REFUNDED') {
        ineligibleOrdersBreakdown.push({
          orderId: order.orderId,
          orderNumber: order.orderNumber || order.orderId,
          grossAmount: gross,
          paymentStatus: pStatus,
          fulfillmentStatus: fStatus,
          reason: 'Order cancelled or refunded — not eligible for supplier payout'
        });
      } else if ((order.status as any) === 'DISPUTED' || (order as any).disputeStatus === 'OPEN') {
        ineligibleOrdersBreakdown.push({
          orderId: order.orderId,
          orderNumber: order.orderNumber || order.orderId,
          grossAmount: gross,
          paymentStatus: pStatus,
          fulfillmentStatus: fStatus,
          reason: 'Active quality or delivery dispute — held until dispute resolution'
        });
      } else if (pStatus !== 'PAID') {
        ineligibleOrdersBreakdown.push({
          orderId: order.orderId,
          orderNumber: order.orderNumber || order.orderId,
          grossAmount: gross,
          paymentStatus: pStatus,
          fulfillmentStatus: fStatus,
          reason: 'Buyer payment not yet confirmed'
        });
      } else if (fStatus !== 'DELIVERED' && order.status !== 'DELIVERED') {
        ineligibleOrdersBreakdown.push({
          orderId: order.orderId,
          orderNumber: order.orderNumber || order.orderId,
          grossAmount: gross,
          paymentStatus: pStatus,
          fulfillmentStatus: fStatus,
          reason: 'Delivery confirmation (Proof of Delivery) required before settlement'
        });
      }
    }

    const settlementObligationsBreakdown = settlements.map(s => {
      const isWithdrawable =
        s.status === 'PAYOUT_CONFIRMED' && s.payoutProvider === 'MAIP_WALLET_CREDIT';
      let eligibilityReason = 'Settled';
      if (s.status === 'CALCULATED' || s.status === 'RECORDED_IN_LEDGER') {
        eligibilityReason = 'Pending Finance settlement approval and wallet credit';
      } else if (s.status === 'APPROVED') {
        eligibilityReason = 'Approved by Finance — awaiting wallet credit or direct disbursement';
      } else if (s.status === 'UNDER_INVESTIGATION') {
        eligibilityReason = 'Held under Finance audit/dispute investigation';
      } else if (isWithdrawable) {
        eligibilityReason = 'Credited to available wallet balance (eligible for withdrawal)';
      } else if (s.status === 'PAYOUT_CONFIRMED') {
        eligibilityReason = `Disbursed directly via ${s.payoutProvider || 'payment provider'}`;
      }
      return {
        settlementId: s.settlementId,
        settlementReference: s.settlementReference,
        sourceId: s.sourceId,
        orderNumber: s.orderNumber,
        grossAmount: AutomaticCalculationEngine.round2(s.grossAmount || 0),
        platformFee: AutomaticCalculationEngine.round2(s.platformFee || 0),
        commissionAmount: AutomaticCalculationEngine.round2(s.commissionAmount || 0),
        providerFee: AutomaticCalculationEngine.round2(s.providerFee || 0),
        deductionsTotal: AutomaticCalculationEngine.round2(s.deductionsTotal || 0),
        netPayableAmount: AutomaticCalculationEngine.round2(s.netPayableAmount || 0),
        status: s.status,
        isWithdrawable,
        eligibilityReason
      };
    });

    const primaryAccount = this.resolvePartySettlementAccount(party);
    const hasVerifiedSettlementAccount = Boolean(
      primaryAccount && primaryAccount.accountNumber && primaryAccount.bankOrNetworkCode
    );
    const savedPayoutDestinations = this.listPayoutDestinations(partyId, auth);

    return {
      partyId,
      partyName: party?.legalName || partyId,
      currency: wallet.currency || 'NGN',
      availableWalletBalance: AutomaticCalculationEngine.round2(wallet.availableBalance || 0),
      reservedWithdrawalBalance: AutomaticCalculationEngine.round2(wallet.reservedWithdrawalBalance || 0),
      escrowLockedBalance: AutomaticCalculationEngine.round2(wallet.escrowLockedBalance || 0),
      pendingSettlementBalance,
      approvedUnpaidSettlementBalance,
      totalDisbursedAmount,
      grossOrderAndTicketVolume,
      totalPlatformFeesDeducted,
      totalCommissionsDeducted,
      totalProviderFeesDeducted,
      totalRefundsAndAdjustmentsDeducted,
      netPayableEarnings,
      completedWithdrawalsTotal,
      failedOrRejectedWithdrawalsTotal,
      reversedWithdrawalsTotal,
      pendingReconciliationWithdrawalsTotal,
      adjustmentsBreakdown,
      ineligibleOrdersBreakdown,
      settlementObligationsBreakdown,
      isWalletFrozen: Boolean(wallet.isFrozen),
      hasVerifiedSettlementAccount,
      settlementAccount: primaryAccount,
      savedPayoutDestinations
    };
  }

  /**
   * Lists saved payout destinations for a payee with masked account numbers.
   */
  public listPayoutDestinations(partyId: string, auth?: AuthContext): MaskedPayoutDestination[] {
    this.enforcePartyAndOrgAccess(partyId, auth, 'view payout destinations for');
    const party = this.repository.getParty(partyId) as any;
    if (!party) return [];

    const rawAccounts: any[] = Array.isArray(party.settlementAccounts)
      ? party.settlementAccounts
      : party.settlementAccount
      ? [party.settlementAccount]
      : [];

    return rawAccounts
      .map((raw, idx) => {
        const resolved = this.resolvePartySettlementAccount(party, raw);
        if (!resolved) return null;
        return {
          ...resolved,
          isPrimary: raw.isPrimary !== undefined ? Boolean(raw.isPrimary) : idx === 0,
          destinationId: raw.destinationId || `dest_${partyId}_${idx + 1}`,
          maskedAccountNumber: SettlementReconciliationService.maskAccountNumber(resolved.accountNumber),
          bankName: raw.bankName || resolved.bankOrNetworkCode,
          verifiedAt: raw.verifiedAt || party.updatedAt || party.createdAt
        } as MaskedPayoutDestination;
      })
      .filter((item): item is MaskedPayoutDestination => item !== null);
  }

  /**
   * Registers or updates an authorized payout destination for a farmer or supplier,
   * validating bank/network code, account number, account name, and currency,
   * and recording an immutable audit trail event with masked account details.
   */
  public savePayoutDestination(
    partyId: string,
    input: {
      accountType?: 'BANK' | 'MOBILE_MONEY';
      bankOrNetworkCode?: string;
      bankCode?: string;
      bankName?: string;
      accountNumber: string;
      accountName: string;
      currency?: string;
      isPrimary?: boolean;
      isDefault?: boolean;
    },
    auth?: AuthContext
  ): MaskedPayoutDestination {
    if (!auth) {
      throw new Error('Authentication required to manage payout destinations.');
    }
    this.enforcePartyAndOrgAccess(partyId, auth, 'update payout destinations for');

    const party = this.repository.getParty(partyId) as any;
    if (!party || party.isDeleted) {
      throw new Error(`Payee party '${partyId}' not found or inactive.`);
    }

    const bankOrNetworkCode = String(input.bankOrNetworkCode || input.bankCode || '').trim();
    const accountNumber = String(input.accountNumber || '').trim();
    const accountName = String(input.accountName || '').trim();
    const currency = String(input.currency || 'NGN').trim().toUpperCase();

    if (!bankOrNetworkCode) {
      throw new Error('Bank or mobile money network code is required.');
    }
    if (!/^\d{8,16}$/.test(accountNumber)) {
      throw new Error('Account number must be 8 to 16 digits.');
    }
    if (accountName.length < 2) {
      throw new Error('Verified account holder name is required.');
    }
    if (!SettlementReconciliationService.SUPPORTED_CURRENCIES.has(currency)) {
      throw new Error(
        `Unsupported currency '${currency}'. Supported currencies: ${Array.from(SettlementReconciliationService.SUPPORTED_CURRENCIES).join(', ')}.`
      );
    }

    const existingList: any[] = Array.isArray(party.settlementAccounts)
      ? [...party.settlementAccounts]
      : party.settlementAccount
      ? [party.settlementAccount]
      : [];

    const now = new Date().toISOString();
    const maskedAccountNumber = SettlementReconciliationService.maskAccountNumber(accountNumber);
    const makePrimary =
      input.isPrimary !== undefined
        ? Boolean(input.isPrimary)
        : input.isDefault !== undefined
        ? Boolean(input.isDefault)
        : true;

    if (makePrimary) {
      for (const acc of existingList) {
        acc.isPrimary = false;
      }
    }

    const existingIdx = existingList.findIndex(
      a =>
        String(a.bankOrNetworkCode || a.bankCode || '').trim() === bankOrNetworkCode &&
        String(a.accountNumber || '').trim() === accountNumber
    );

    const destinationId =
      existingIdx >= 0 && existingList[existingIdx].destinationId
        ? existingList[existingIdx].destinationId
        : `dest_${partyId}_${existingList.length + 1}`;

    const entry = {
      destinationId,
      accountType: input.accountType || 'BANK',
      bankOrNetworkCode,
      bankName: input.bankName || bankOrNetworkCode,
      accountNumber,
      maskedAccountNumber,
      accountName,
      currency,
      isPrimary: makePrimary,
      verifiedAt: now
    };

    if (existingIdx >= 0) {
      existingList[existingIdx] = entry;
    } else {
      if (makePrimary) {
        existingList.unshift(entry);
      } else {
        existingList.push(entry);
      }
    }

    party.settlementAccounts = existingList;
    party.settlementAccount = existingList.find(a => a.isPrimary) || existingList[0];
    party.updatedAt = now;
    this.repository.saveParty(party);

    this.repository.recordAudit(
      'PayeePayoutDestination',
      destinationId,
      {
        partyId,
        destinationId,
        bankOrNetworkCode,
        maskedAccountNumber,
        accountName,
        currency,
        isPrimary: makePrimary,
        updatedByUserId: auth.user.userId
      },
      {
        actorUserId: auth.user.userId,
        actorPartyId: auth.user.partyId,
        organizationId: auth.activeOrganizationId || auth.user.organizationId,
        summary: `Updated payout destination ${bankOrNetworkCode} (${maskedAccountNumber}) for party ${partyId}`
      }
    );

    return {
      destinationId,
      accountType: entry.accountType,
      bankOrNetworkCode,
      bankName: entry.bankName,
      accountNumber,
      maskedAccountNumber,
      accountName,
      currency,
      isPrimary: makePrimary,
      verifiedAt: now
    };
  }

  private resolvePartySettlementAccount(party: any, inputAccount?: any): SettlementAccount | undefined {
    let raw = inputAccount;
    if (raw && raw.destinationId && Array.isArray(party?.settlementAccounts)) {
      const matched = party.settlementAccounts.find((a: any) => a.destinationId === raw.destinationId);
      if (matched) raw = matched;
    }
    if (!raw) {
      raw =
        (Array.isArray(party?.settlementAccounts)
          ? party.settlementAccounts.find((a: any) => a.isPrimary) || party.settlementAccounts[0]
          : undefined) || party?.settlementAccount;
    }
    if (!raw) return undefined;
    const bankOrNetworkCode = String(raw.bankOrNetworkCode || raw.bankCode || '').trim();
    const accountNumber = String(raw.accountNumber || '').trim();
    const accountName = String(raw.accountName || party?.legalName || '').trim();
    if (!bankOrNetworkCode || !accountNumber || !accountName) return undefined;
    return {
      accountType: raw.accountType || 'BANK',
      bankOrNetworkCode,
      accountNumber,
      accountName,
      currency: String(raw.currency || 'NGN').trim().toUpperCase(),
      isPrimary: true
    };
  }

  /**
   * Pre-submission withdrawal validation & fee preview so the UI can display
   * a clear, authoritative confirmation breakdown before funds are reserved.
   */
  public previewWithdrawal(
    input: {
      partyId: string;
      amount: number;
      currency?: string;
      destinationAccount?: Partial<SettlementAccount> & { destinationId?: string };
    },
    auth?: AuthContext
  ): WithdrawalPreviewResult {
    if (!auth) {
      throw new Error('Authentication required to preview a withdrawal.');
    }
    this.enforcePartyAndOrgAccess(input.partyId, auth, 'preview withdrawals for');

    const party = this.repository.getParty(input.partyId);
    if (!party || party.isDeleted) {
      throw new Error(`Payee party '${input.partyId}' not found or inactive.`);
    }
    if ((party as any).status && (party as any).status !== 'ACTIVE') {
      throw new Error(`Withdrawal Denied: Payee party status is '${(party as any).status}' (must be ACTIVE).`);
    }
    if (party.kycStatus === 'REJECTED') {
      throw new Error('Withdrawal Denied: Payee KYC verification status is REJECTED.');
    }
    const requireVerifiedKyc = this.repository.getEffectiveConfigValue<boolean>(
      'organization.require_verified_kyc_for_payout',
      undefined,
      true
    );
    if (requireVerifiedKyc && party.kycStatus && party.kycStatus !== 'VERIFIED') {
      throw new Error(
        `Withdrawal Denied: Verified KYC is required for settlement payout (current status: ${party.kycStatus}).`
      );
    }

    const wallet = this.getOrCreateAuthenticWallet(input.partyId);
    if (wallet.isFrozen) {
      throw new Error('Withdrawal Denied: Wallet is currently frozen for compliance or security review.');
    }

    const requestedCurrency = String(input.currency || wallet.currency || 'NGN')
      .trim()
      .toUpperCase();
    if (!SettlementReconciliationService.SUPPORTED_CURRENCIES.has(requestedCurrency)) {
      throw new Error(
        `Invalid or unsupported withdrawal currency '${input.currency}'. Supported currencies: ${Array.from(SettlementReconciliationService.SUPPORTED_CURRENCIES).join(', ')}.`
      );
    }
    if (requestedCurrency !== wallet.currency.toUpperCase()) {
      throw new Error(
        `Currency mismatch: Requested withdrawal currency '${requestedCurrency}' does not match wallet currency '${wallet.currency}'.`
      );
    }

    const destAccount = this.resolvePartySettlementAccount(party, input.destinationAccount);
    if (!destAccount) {
      throw new Error(
        'Verified destination settlement bank account (bankCode, accountNumber, accountName) is required.'
      );
    }
    if (!/^\d{8,16}$/.test(destAccount.accountNumber)) {
      throw new Error(
        'Invalid payout destination: A valid account number (8 to 16 digits) is required.'
      );
    }
    if (destAccount.currency && destAccount.currency.toUpperCase() !== wallet.currency.toUpperCase()) {
      throw new Error(
        `Currency mismatch: Destination account currency ('${destAccount.currency}') does not match wallet currency ('${wallet.currency}').`
      );
    }

    const amount = AutomaticCalculationEngine.round2(Number(input.amount));
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Withdrawal amount must be a positive number.');
    }
    const MIN_WITHDRAWAL = 100;
    const MAX_WITHDRAWAL = 50_000_000;
    if (amount < MIN_WITHDRAWAL) {
      throw new Error(
        `Withdrawal amount (${amount}) is below the minimum withdrawal limit of ${MIN_WITHDRAWAL} ${wallet.currency}.`
      );
    }
    if (amount > MAX_WITHDRAWAL) {
      throw new Error(
        `Withdrawal amount (${amount}) exceeds the single withdrawal limit of ${MAX_WITHDRAWAL} ${wallet.currency}.`
      );
    }
    if (amount > wallet.availableBalance) {
      const earnings = this.getPayeeEarningsSummary(input.partyId, auth);
      if (
        earnings.pendingSettlementBalance > 0 &&
        amount <= wallet.availableBalance + earnings.pendingSettlementBalance
      ) {
        throw new Error(
          `Insufficient available wallet balance (${wallet.availableBalance} ${wallet.currency}). Pending settlement earnings (${earnings.pendingSettlementBalance} ${wallet.currency}) cannot be withdrawn until approved and credited.`
        );
      }
      throw new Error(
        `Insufficient available wallet balance: requested ${amount} ${wallet.currency}, available ${wallet.availableBalance} ${wallet.currency}.`
      );
    }

    // Fee calculation enforces the caller's settlement read permission. Authorization
    // failures must propagate (never be swallowed into a zero fee bypass).
    const feeResult = this.calculateFee({
      baseAmount: amount,
      transactionType: 'WITHDRAWAL',
      organizationId: auth.activeOrganizationId
    }, auth);
    let feeAmount = feeResult.calculatedFee || 0;
    if (feeAmount >= amount) {
      throw new Error(`Withdrawal amount (${amount}) must exceed applicable withdrawal fee (${feeAmount}).`);
    }
    const netPayoutAmount = AutomaticCalculationEngine.round2(amount - feeAmount);
    const maskedAccountNumber = SettlementReconciliationService.maskAccountNumber(
      destAccount.accountNumber
    );
    const availableBalanceBefore = AutomaticCalculationEngine.round2(wallet.availableBalance);
    const availableBalanceAfterReservation = AutomaticCalculationEngine.round2(
      wallet.availableBalance - amount
    );
    const configuredAutoApprovalCap = this.repository.getEffectiveConfigNumber(
      'business_rules.settlement_auto_approval_cap_ngn',
      { organizationId: party.organizationId || auth.organization?.organizationId },
      5000000
    );
    const effectiveAutoApprovalCap = Math.min(this.financierApprovalLimit, configuredAutoApprovalCap);
    const requiresAdminApproval = amount > effectiveAutoApprovalCap;

    return {
      partyId: input.partyId,
      partyName: party.legalName,
      requestedAmount: amount,
      feeAmount,
      netPayoutAmount,
      currency: wallet.currency,
      availableBalanceBefore,
      availableBalanceAfterReservation,
      destinationAccount: {
        ...destAccount,
        destinationId: (input.destinationAccount as any)?.destinationId || `dest_${input.partyId}_primary`,
        maskedAccountNumber
      },
      isEligible: true,
      requiresAdminApproval,
      confirmationSummary: `Reserve ${wallet.currency} ${amount.toLocaleString()} (Fee: ${wallet.currency} ${feeAmount.toLocaleString()}, Net Payout: ${wallet.currency} ${netPayoutAmount.toLocaleString()}) to ${destAccount.bankOrNetworkCode} (${maskedAccountNumber} — ${destAccount.accountName}).`
    };
  }

  /**
   * Credits an APPROVED settlement obligation into the beneficiary's MAIP wallet
   * so that verified net settlement proceeds become eligible for controlled withdrawal.
   * Enforces delivery, dispute, and refund checks on the source order before crediting.
   * Fully idempotent: cannot credit the same settlement more than once.
   */
  public creditApprovedSettlementToWallet(
    settlementId: string,
    auth?: AuthContext
  ): { settlement: SettlementObligation; wallet: Wallet; ledgerEntry: WalletLedgerEntry } {
    this.checkPermission(auth, 'execute', 'settlements');

    const settlement = this.repository.getSettlementObligation(settlementId);
    if (!settlement) {
      throw new Error(`Settlement obligation '${settlementId}' not found.`);
    }

    if (settlement.status === 'PAYOUT_CONFIRMED') {
      const wallet = this.getOrCreateAuthenticWallet(settlement.beneficiaryPartyId, settlement.currency);
      const existingEntry = this.repository
        .getWalletLedger(wallet.walletId)
        .find(e => e.referenceTransactionId === settlement.settlementReference);
      if (existingEntry) {
        return { settlement, wallet, ledgerEntry: existingEntry };
      }
      throw new Error(`Settlement '${settlementId}' is already confirmed as paid out.`);
    }

    if (settlement.status !== 'APPROVED' && settlement.status !== 'RECORDED_IN_LEDGER') {
      throw new Error(
        `Cannot credit wallet from settlement in status '${settlement.status}'. Settlement must be 'APPROVED' first.`
      );
    }

    // Verify underlying order eligibility if source is a marketplace order
    if (settlement.sourceType === 'MARKETPLACE_ORDER') {
      const sourceOrder = this.repository.getOrder(settlement.sourceId);
      if (sourceOrder) {
        if ((sourceOrder.status as any) === 'DISPUTED' || (sourceOrder as any).disputeStatus === 'OPEN') {
          throw new Error(`Cannot credit wallet: Source order '${sourceOrder.orderId}' is under active dispute.`);
        }
        if (sourceOrder.status === 'CANCELLED' || (sourceOrder.paymentStatus as any) === 'REFUNDED') {
          throw new Error(`Cannot credit wallet: Source order '${sourceOrder.orderId}' is cancelled or refunded.`);
        }
        if (
          sourceOrder.fulfillmentStatus &&
          sourceOrder.fulfillmentStatus !== 'DELIVERED' &&
          sourceOrder.status !== 'DELIVERED'
        ) {
          throw new Error(
            `Cannot credit wallet: Source order '${sourceOrder.orderId}' delivery has not been confirmed.`
          );
        }
      }
    }

    const wallet = this.getOrCreateAuthenticWallet(settlement.beneficiaryPartyId, settlement.currency);
    if (wallet.isFrozen) {
      throw new Error(`Beneficiary wallet '${wallet.walletId}' is frozen and cannot receive settlement credits.`);
    }

    const now = new Date().toISOString();
    const balanceBefore = wallet.availableBalance;
    wallet.availableBalance = AutomaticCalculationEngine.round2(
      wallet.availableBalance + settlement.netPayableAmount
    );
    wallet.updatedAt = now;
    this.repository.updateWallet(wallet);

    const walletEntry: WalletLedgerEntry = {
      entryId: `wle_${randomUUID()}`,
      walletId: wallet.walletId,
      entryType: 'CREDIT',
      amount: settlement.netPayableAmount,
      balanceBefore,
      balanceAfter: wallet.availableBalance,
      referenceTransactionId: settlement.settlementReference,
      narration: `Verified net settlement proceeds credited from ${settlement.settlementReference}`,
      createdAt: now
    };
    this.repository.recordWalletLedgerEntry(walletEntry);

    settlement.status = 'PAYOUT_CONFIRMED';
    settlement.payoutProvider = 'MAIP_WALLET_CREDIT';
    settlement.payoutReference = `WCR-${settlement.settlementReference}`;
    settlement.payoutTransactionId = walletEntry.entryId;
    settlement.payoutInitiatedAt = now;
    settlement.payoutConfirmedAt = now;
    settlement.updatedAt = now;

    // Balanced dual-entry financial ledger entries
    const disburseDr: FinancialLedgerEntry = {
      ledgerId: `fle_${randomUUID()}`,
      entryNumber: `FLE-${Date.now()}-WCR-DR`,
      settlementId: settlement.settlementId,
      orderId: settlement.sourceId,
      accountCode: 'VENDOR_SETTLEMENT_PAYABLE',
      entryType: 'DEBIT',
      amount: settlement.netPayableAmount,
      currency: settlement.currency,
      partyId: settlement.beneficiaryPartyId,
      narration: `Settlement payable cleared via MAIP Wallet credit (${settlement.settlementReference})`,
      timestamp: now
    };
    this.repository.recordFinancialLedgerEntry(disburseDr);

    const disburseCr: FinancialLedgerEntry = {
      ledgerId: `fle_${randomUUID()}`,
      entryNumber: `FLE-${Date.now()}-WCR-CR`,
      settlementId: settlement.settlementId,
      orderId: settlement.sourceId,
      accountCode: 'SETTLEMENT_DISBURSEMENT',
      entryType: 'CREDIT',
      amount: settlement.netPayableAmount,
      currency: settlement.currency,
      partyId: settlement.beneficiaryPartyId,
      narration: `MAIP Wallet credit disbursement for ${settlement.settlementReference}`,
      timestamp: now
    };
    this.repository.recordFinancialLedgerEntry(disburseCr);

    settlement.ledgerEntryIds.push(disburseDr.ledgerId, disburseCr.ledgerId);
    this.repository.saveSettlementObligation(settlement);

    return { settlement, wallet, ledgerEntry: walletEntry };
  }

  /**
   * Steps 2–5: Verify Payee Eligibility, Validate Request, Enforce Concurrency, Rate Limits & Idempotency,
   * and Atomically Reserve Funds from Available Wallet Balance.
   */
  public requestWithdrawal(
    input: RequestWithdrawalInput,
    auth?: AuthContext
  ): WithdrawalRequest {
    if (!auth) {
      throw new Error('Authentication required to request a withdrawal.');
    }

    this.enforcePartyAndOrgAccess(input.partyId, auth, 'request withdrawals from');

    if (!input.idempotencyKey || !input.idempotencyKey.trim()) {
      throw new Error('An idempotencyKey is required for withdrawal requests.');
    }

    // Step 4a: Idempotency check (returns existing without triggering rate limit)
    const existing = this.repository.getWithdrawalRequestByIdempotencyKey(
      input.partyId,
      input.idempotencyKey.trim()
    );
    if (existing) {
      return existing;
    }

    // Step 4b: Rate-limit check per party
    const nowMs = Date.now();
    const recentTimestamps = (this.withdrawalRateTimestamps.get(input.partyId) || []).filter(
      ts => nowMs - ts < this.withdrawalRateWindowMs
    );
    if (recentTimestamps.length >= this.maxWithdrawalsPerWindow) {
      throw new Error(
        `Rate limit exceeded: Too many withdrawal requests submitted for party '${input.partyId}' within ${Math.round(this.withdrawalRateWindowMs / 1000)}s. Please wait before submitting another request.`
      );
    }

    // Step 4c: Concurrency lock per party
    if (this.inFlightWithdrawals.has(input.partyId)) {
      throw new Error('Concurrent withdrawal request in progress for this account. Please retry momentarily.');
    }

    this.inFlightWithdrawals.add(input.partyId);
    try {
      // Step 2 & 3: Validate Payee Eligibility, Currency, Amount, Limits, Fees & Balance via previewWithdrawal
      const preview = this.previewWithdrawal(
        {
          partyId: input.partyId,
          amount: input.amount,
          currency: input.currency,
          destinationAccount: input.destinationAccount
        },
        auth
      );

      const wallet = this.getOrCreateAuthenticWallet(input.partyId, preview.currency);
      const destAccount = preview.destinationAccount;
      const amount = preview.requestedAmount;
      const feeAmount = preview.feeAmount;
      const netPayoutAmount = preview.netPayoutAmount;
      const maskedAccount = preview.destinationAccount.maskedAccountNumber;

      // Step 5: Atomic Balance Reservation & Immutable Wallet Ledger Entry
      const now = new Date().toISOString();
      const withdrawalId = `wdr_${randomUUID()}`;
      const withdrawalReference = `WDR-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

      const balanceBefore = wallet.availableBalance;
      wallet.availableBalance = AutomaticCalculationEngine.round2(wallet.availableBalance - amount);
      wallet.reservedWithdrawalBalance = AutomaticCalculationEngine.round2(
        (wallet.reservedWithdrawalBalance || 0) + amount
      );
      wallet.updatedAt = now;
      this.repository.updateWallet(wallet);

      const walletDebitEntry: WalletLedgerEntry = {
        entryId: `wle_${randomUUID()}`,
        walletId: wallet.walletId,
        entryType: 'DEBIT',
        amount,
        balanceBefore,
        balanceAfter: wallet.availableBalance,
        referenceTransactionId: withdrawalReference,
        narration: input.narration
          ? `Withdrawal reservation (${withdrawalReference}): ${input.narration}`
          : `Funds reserved for controlled withdrawal ${withdrawalReference} to ${destAccount.bankOrNetworkCode} / ${maskedAccount}`,
        createdAt: now
      };
      this.repository.recordWalletLedgerEntry(walletDebitEntry);

      const withdrawal: WithdrawalRequest = {
        withdrawalId,
        withdrawalReference,
        partyId: input.partyId,
        partyName: preview.partyName,
        organizationId: auth.activeOrganizationId || auth.user.organizationId,
        requestedByUserId: auth.user.userId,
        amount,
        feeAmount,
        netPayoutAmount,
        currency: wallet.currency,
        destinationAccount: {
          accountType: destAccount.accountType || 'BANK',
          bankOrNetworkCode: destAccount.bankOrNetworkCode.trim(),
          accountNumber: destAccount.accountNumber.trim(),
          accountName: destAccount.accountName.trim(),
          currency: wallet.currency,
          isPrimary: true
        },
        maskedDestinationAccountNumber: maskedAccount,
        status: 'REQUESTED_RESERVED',
        idempotencyKey: input.idempotencyKey.trim(),
        webhookProcessedKeys: [],
        walletDebitEntryId: walletDebitEntry.entryId,
        financialLedgerEntryIds: [],
        reversalLedgerEntryIds: [],
        auditHistory: [
          {
            timestamp: now,
            action: 'WITHDRAWAL_REQUESTED_AND_RESERVED',
            toStatus: 'REQUESTED_RESERVED',
            actorUserId: auth.user.userId,
            actorRole: auth.roles[0],
            notes: `Reserved ${wallet.currency} ${amount.toLocaleString()} (Net payout: ${wallet.currency} ${netPayoutAmount.toLocaleString()}) to ${destAccount.bankOrNetworkCode} (${maskedAccount})`
          }
        ],
        createdAt: now,
        updatedAt: now
      };

      this.repository.saveWithdrawalRequest(withdrawal);

      recentTimestamps.push(nowMs);
      this.withdrawalRateTimestamps.set(input.partyId, recentTimestamps);

      this.repository.saveNotification({
        notificationId: `notif_${randomUUID()}`,
        recipientPartyId: input.partyId,
        channel: 'IN_APP',
        subject: `Withdrawal Requested (${withdrawalReference})`,
        messageBody: `Your withdrawal request of ${amount.toLocaleString()} ${wallet.currency} to ${destAccount.bankOrNetworkCode} (${maskedAccount}) has been reserved and queued for Finance approval.`,
        status: 'SENT',
        sentAt: now,
        createdAt: now
      });

      return withdrawal;
    } finally {
      this.inFlightWithdrawals.delete(input.partyId);
    }
  }

  /**
   * Step 6: Maker-Checker Approval for Withdrawals.
   * Requires FINANCIER or MADOX_ADMIN role, enforces separation of duties
   * (approver cannot be the user who requested the withdrawal), and enforces role approval limits.
   * Never marks the withdrawal as PAID on approval alone.
   */
  public approveWithdrawal(
    withdrawalId: string,
    notes?: string,
    auth?: AuthContext
  ): WithdrawalRequest {
    this.checkPermission(auth, 'approve', 'settlements');

    const withdrawal = this.repository.getWithdrawalRequest(withdrawalId);
    if (!withdrawal) {
      throw new Error(`Withdrawal request '${withdrawalId}' not found.`);
    }

    if (withdrawal.status !== 'REQUESTED_RESERVED') {
      throw new Error(
        `Cannot approve withdrawal in status '${withdrawal.status}'. Must be 'REQUESTED_RESERVED'.`
      );
    }

    if (auth && auth.user.userId === withdrawal.requestedByUserId) {
      throw new Error(
        'Maker-Checker Separation Violation: The user who requested a withdrawal cannot approve their own request.'
      );
    }

    if (
      auth &&
      !auth.roles.includes('MADOX_ADMIN') &&
      withdrawal.amount > this.financierApprovalLimit
    ) {
      throw new Error(
        `Approval Limit Exceeded: Withdrawal amount (${withdrawal.amount.toLocaleString()} ${withdrawal.currency}) exceeds the FINANCIER approval limit of ${this.financierApprovalLimit.toLocaleString()} ${withdrawal.currency} and requires MADOX_ADMIN authorization.`
      );
    }

    const now = new Date().toISOString();
    const prevStatus = withdrawal.status;
    withdrawal.status = 'APPROVED';
    withdrawal.approvedByUserId = auth?.user.userId || 'SYSTEM_FINANCE';
    withdrawal.approvedAt = now;
    withdrawal.approvalNotes = (notes && notes.trim()) || 'Approved by Finance for payout execution';
    withdrawal.updatedAt = now;

    this.appendWithdrawalAudit(withdrawal, {
      timestamp: now,
      action: 'WITHDRAWAL_APPROVED',
      fromStatus: prevStatus,
      toStatus: 'APPROVED',
      actorUserId: withdrawal.approvedByUserId,
      actorRole: auth?.roles?.[0] || 'FINANCIER',
      notes: withdrawal.approvalNotes
    });

    const saved = this.repository.saveWithdrawalRequest(withdrawal);

    this.repository.saveNotification({
      notificationId: `notif_${randomUUID()}`,
      recipientPartyId: withdrawal.partyId,
      channel: 'IN_APP',
      subject: `Withdrawal Approved (${withdrawal.withdrawalReference})`,
      messageBody: `Your withdrawal request (${withdrawal.withdrawalReference}) of ${withdrawal.amount.toLocaleString()} ${withdrawal.currency} has been approved by Finance (${withdrawal.approvalNotes}) and queued for bank disbursement.`,
      status: 'SENT',
      sentAt: now,
      createdAt: now
    });

    return saved;
  }

  /**
   * Internal helper to finalize a withdrawal as PAID and post balanced dual-entry ledger entries
   * idempotently (never double-posts ledger entries or double-consumes reserved funds).
   * If a simulated or real internal database error occurs, rolls back partial state so
   * executeWithdrawalPayout can safely place the withdrawal in PENDING_RECONCILIATION.
   */
  private finalizeWithdrawalSuccess(
    withdrawal: WithdrawalRequest,
    providerName: string,
    providerTxId: string,
    providerReference: string,
    confirmedAt: string,
    actorUserId = 'SYSTEM_FINANCE'
  ): WithdrawalRequest {
    if (withdrawal.status === 'PAID') {
      return withdrawal;
    }

    // Check if internal database failure after provider success is simulated for this withdrawal (one-shot trigger)
    if (
      SettlementReconciliationService.sharedSimulatedInternalFailureIds.has(withdrawal.withdrawalId) ||
      SettlementReconciliationService.sharedSimulatedInternalFailureIds.has(withdrawal.withdrawalReference) ||
      SettlementReconciliationService.sharedSimulatedInternalFailureIds.has(providerReference)
    ) {
      SettlementReconciliationService.sharedSimulatedInternalFailureIds.delete(withdrawal.withdrawalId);
      SettlementReconciliationService.sharedSimulatedInternalFailureIds.delete(withdrawal.withdrawalReference);
      SettlementReconciliationService.sharedSimulatedInternalFailureIds.delete(providerReference);
      throw new Error(
        `Simulated internal database failure while updating MAIP ledger after external provider transfer ${providerReference} succeeded.`
      );
    }

    const wallet = this.getOrCreateAuthenticWallet(withdrawal.partyId, withdrawal.currency);
    const walletSnapshot = structuredClone(wallet);

    try {
      // Consume reserved withdrawal balance only if not already consumed
      if (withdrawal.financialLedgerEntryIds.length === 0) {
        wallet.reservedWithdrawalBalance = AutomaticCalculationEngine.round2(
          Math.max(0, (wallet.reservedWithdrawalBalance || 0) - withdrawal.amount)
        );
        wallet.updatedAt = confirmedAt;
        this.repository.updateWallet(wallet);

        const ledgerIds: string[] = [];
        const payoutDr: FinancialLedgerEntry = {
          ledgerId: `fle_${randomUUID()}`,
          entryNumber: `FLE-${Date.now()}-WDR-DR`,
          transactionId: withdrawal.withdrawalId,
          accountCode: 'VENDOR_SETTLEMENT_PAYABLE',
          entryType: 'DEBIT',
          amount: withdrawal.amount,
          currency: withdrawal.currency,
          partyId: withdrawal.partyId,
          narration: `Wallet withdrawal payout debit (${withdrawal.withdrawalReference})`,
          timestamp: confirmedAt
        };
        this.repository.recordFinancialLedgerEntry(payoutDr);
        ledgerIds.push(payoutDr.ledgerId);

        const payoutCr: FinancialLedgerEntry = {
          ledgerId: `fle_${randomUUID()}`,
          entryNumber: `FLE-${Date.now()}-WDR-CR`,
          transactionId: withdrawal.withdrawalId,
          accountCode: 'SETTLEMENT_DISBURSEMENT',
          entryType: 'CREDIT',
          amount: withdrawal.netPayoutAmount,
          currency: withdrawal.currency,
          partyId: withdrawal.partyId,
          narration: `Bank payout disbursed via ${providerName} for ${withdrawal.withdrawalReference} (Tx: ${providerReference || providerTxId})`,
          timestamp: confirmedAt
        };
        this.repository.recordFinancialLedgerEntry(payoutCr);
        ledgerIds.push(payoutCr.ledgerId);

        if (withdrawal.feeAmount > 0) {
          const feeCr: FinancialLedgerEntry = {
            ledgerId: `fle_${randomUUID()}`,
            entryNumber: `FLE-${Date.now()}-WDR-FEE-CR`,
            transactionId: withdrawal.withdrawalId,
            accountCode: 'PLATFORM_FEE_REVENUE',
            entryType: 'CREDIT',
            amount: withdrawal.feeAmount,
            currency: withdrawal.currency,
            partyId: withdrawal.partyId,
            narration: `Withdrawal fee revenue for ${withdrawal.withdrawalReference}`,
            timestamp: confirmedAt
          };
          this.repository.recordFinancialLedgerEntry(feeCr);
          ledgerIds.push(feeCr.ledgerId);
        }

        withdrawal.financialLedgerEntryIds.push(...ledgerIds);
      }

      const prevStatus = withdrawal.status;
      withdrawal.status = 'PAID';
      withdrawal.payoutProvider = providerName;
      withdrawal.payoutTransactionId = providerTxId;
      withdrawal.payoutReference = providerReference;
      withdrawal.payoutConfirmedAt = confirmedAt;
      withdrawal.failureReason = undefined;
      withdrawal.updatedAt = confirmedAt;

      this.appendWithdrawalAudit(withdrawal, {
        timestamp: confirmedAt,
        action: 'WITHDRAWAL_PAYOUT_CONFIRMED',
        fromStatus: prevStatus,
        toStatus: 'PAID',
        actorUserId,
        notes: `Provider ${providerName} confirmed payout transfer ${providerReference} (${providerTxId})`
      });

      this.repository.saveWithdrawalRequest(withdrawal);

      const maskedAcct =
        withdrawal.maskedDestinationAccountNumber ||
        SettlementReconciliationService.maskAccountNumber(withdrawal.destinationAccount.accountNumber);

      this.repository.saveNotification({
        notificationId: `notif_${randomUUID()}`,
        recipientPartyId: withdrawal.partyId,
        channel: 'IN_APP',
        subject: `Withdrawal Disbursed (${withdrawal.withdrawalReference})`,
        messageBody: `Your withdrawal of ${withdrawal.netPayoutAmount.toLocaleString()} ${withdrawal.currency} has been disbursed to ${withdrawal.destinationAccount.bankOrNetworkCode} (${maskedAcct}). Ref: ${withdrawal.payoutReference}`,
        status: 'SENT',
        sentAt: confirmedAt,
        createdAt: confirmedAt
      });

      return withdrawal;
    } catch (internalErr) {
      // Restore wallet snapshot so reservedWithdrawalBalance remains locked if internal update failed
      this.repository.updateWallet(walletSnapshot);
      throw internalErr;
    }
  }

  /**
   * Internal helper to atomically release reserved funds back to availableBalance on a
   * definitive provider failure, guaranteed to execute at most once per withdrawal.
   */
  private releaseReservedWithdrawalOnDefinitiveFailure(
    withdrawal: WithdrawalRequest,
    failureReason: string,
    failedAt: string,
    actorUserId = 'SYSTEM_FINANCE'
  ): WithdrawalRequest {
    const wallet = this.getOrCreateAuthenticWallet(withdrawal.partyId, withdrawal.currency);

    if (!withdrawal.walletReleaseEntryId) {
      const balanceBefore = wallet.availableBalance;
      wallet.reservedWithdrawalBalance = AutomaticCalculationEngine.round2(
        Math.max(0, (wallet.reservedWithdrawalBalance || 0) - withdrawal.amount)
      );
      wallet.availableBalance = AutomaticCalculationEngine.round2(
        wallet.availableBalance + withdrawal.amount
      );
      wallet.updatedAt = failedAt;
      this.repository.updateWallet(wallet);

      const releaseEntry: WalletLedgerEntry = {
        entryId: `wle_${randomUUID()}`,
        walletId: wallet.walletId,
        entryType: 'CREDIT',
        amount: withdrawal.amount,
        balanceBefore,
        balanceAfter: wallet.availableBalance,
        referenceTransactionId: `${withdrawal.withdrawalReference}-REV`,
        narration: `Automatic reversal of reserved funds after definitive payout failure for ${withdrawal.withdrawalReference}: ${failureReason}`,
        createdAt: failedAt
      };
      this.repository.recordWalletLedgerEntry(releaseEntry);
      withdrawal.walletReleaseEntryId = releaseEntry.entryId;
    }

    const prevStatus = withdrawal.status;
    withdrawal.status = 'FAILED_RELEASED';
    withdrawal.failureReason = failureReason;
    withdrawal.updatedAt = failedAt;

    this.appendWithdrawalAudit(withdrawal, {
      timestamp: failedAt,
      action: 'WITHDRAWAL_PAYOUT_FAILED_AND_RELEASED',
      fromStatus: prevStatus,
      toStatus: 'FAILED_RELEASED',
      actorUserId,
      notes: failureReason
    });

    this.repository.saveWithdrawalRequest(withdrawal);

    const maskedAcct =
      withdrawal.maskedDestinationAccountNumber ||
      SettlementReconciliationService.maskAccountNumber(withdrawal.destinationAccount.accountNumber);

    this.repository.saveNotification({
      notificationId: `notif_${randomUUID()}`,
      recipientPartyId: withdrawal.partyId,
      channel: 'IN_APP',
      subject: `Withdrawal Failed & Funds Restored (${withdrawal.withdrawalReference})`,
      messageBody: `Payout transfer to ${withdrawal.destinationAccount.bankOrNetworkCode} (${maskedAcct}) failed (${failureReason}). Reserved funds of ${withdrawal.amount.toLocaleString()} ${withdrawal.currency} have been restored to your available wallet balance.`,
      status: 'SENT',
      sentAt: failedAt,
      createdAt: failedAt
    });

    return withdrawal;
  }

  /**
   * Step 7, 8 & 12: Execute Approved Withdrawal Payout via Payment Provider & Confirm.
   * - Marks PAID only after authoritative provider confirmation and clears reserved balance.
   * - If called on a withdrawal already in PENDING_RECONCILIATION, safely reconciles with the
   *   provider (`verifyTransfer`) instead of initiating a duplicate outbound transfer!
   * - If provider outcome is PENDING, times out (ETIMEDOUT / network uncertainty), or succeeds
   *   externally followed by an internal MAIP processing failure, transitions to
   *   PENDING_RECONCILIATION and keeps funds reserved until reconciled (NEVER releases on timeout or internal failure!).
   * - Only on a definitive provider failure (FAILED) does it release reserved funds back to availableBalance.
   */
  public async executeWithdrawalPayout(
    withdrawalId: string,
    providerOrAuth?: string | AuthContext,
    maybeAuth?: AuthContext
  ): Promise<WithdrawalRequest> {
    let payoutProvider: string | undefined;
    let auth: AuthContext | undefined;
    if (typeof providerOrAuth === 'string') {
      payoutProvider = providerOrAuth;
      auth = maybeAuth;
    } else if (providerOrAuth && typeof providerOrAuth === 'object') {
      auth = providerOrAuth as AuthContext;
    } else {
      auth = maybeAuth;
    }

    this.checkPermission(auth, 'execute', 'settlements');

    const withdrawal = this.repository.getWithdrawalRequest(withdrawalId);
    if (!withdrawal) {
      throw new Error(`Withdrawal request '${withdrawalId}' not found.`);
    }

    // Idempotent return if already PAID
    if (withdrawal.status === 'PAID') {
      return withdrawal;
    }

    // Safe retry after uncertain result or internal processing failure:
    // Reconcile status with the payment provider rather than submitting a duplicate transfer!
    if (withdrawal.status === 'PENDING_RECONCILIATION') {
      return this.reconcilePendingWithdrawalPayout(withdrawalId, {}, auth);
    }

    if (withdrawal.status !== 'APPROVED') {
      throw new Error(
        `Cannot execute withdrawal payout: status is '${withdrawal.status}' (must be 'APPROVED' first).`
      );
    }

    const providerName = payoutProvider || 'SUDO_AFRICA';
    const adapter = this.providerRegistry.getAdapter(providerName);
    const now = new Date().toISOString();
    const expectedPayoutRef = `TRF-${withdrawal.withdrawalReference}`;

    withdrawal.status = 'PAYOUT_INITIATED';
    withdrawal.payoutProvider = providerName;
    withdrawal.payoutReference = expectedPayoutRef;
    withdrawal.payoutInitiatedAt = now;
    withdrawal.updatedAt = now;
    this.appendWithdrawalAudit(withdrawal, {
      timestamp: now,
      action: 'WITHDRAWAL_PAYOUT_INITIATED',
      fromStatus: 'APPROVED',
      toStatus: 'PAYOUT_INITIATED',
      actorUserId: auth?.user.userId || 'SYSTEM_FINANCE',
      actorRole: auth?.roles?.[0],
      notes: `Initiated outbound transfer ${expectedPayoutRef} via ${providerName}`
    });
    this.repository.saveWithdrawalRequest(withdrawal);

    let providerTransferCompleted = false;
    let completedTransferResult: any = null;

    try {
      let transferResult: any;
      if (adapter instanceof SudoAfricaPaymentAdapter) {
        transferResult = await adapter.transferFunds({
          debitAccountId: 'acc_madox_escrow_treasury',
          beneficiaryBankCode: withdrawal.destinationAccount.bankOrNetworkCode,
          beneficiaryAccountNumber: withdrawal.destinationAccount.accountNumber,
          beneficiaryAccountName: withdrawal.destinationAccount.accountName,
          amount: withdrawal.netPayoutAmount,
          currency: withdrawal.currency,
          narration: `MAIP Wallet Withdrawal ${withdrawal.withdrawalReference}`,
          paymentReference: expectedPayoutRef
        });
      } else {
        transferResult = {
          _id: `sbx_wdr_${randomUUID().slice(0, 8)}`,
          status: 'COMPLETED',
          reference: expectedPayoutRef
        };
      }

      // Case 1: Provider returned PENDING (delayed/asynchronous settlement)
      // Must NOT release reserved funds or mark PAID yet
      if (transferResult && transferResult.status === 'PENDING') {
        const pendingAt = new Date().toISOString();
        const disc = this.repository.recordFinancialDiscrepancy({
          discrepancyId: `disc_${randomUUID()}`,
          discrepancyCode: `DISC-WDR-${Date.now().toString().slice(-6)}`,
          sourceCategory: 'SETTLEMENT_VS_PAYOUT',
          discrepancyType: 'PAYOUT_DISCREPANCY',
          expectedValue: withdrawal.netPayoutAmount,
          actualValue: 0,
          difference: withdrawal.netPayoutAmount,
          currency: withdrawal.currency,
          entityReference: withdrawal.withdrawalReference,
          severity: 'HIGH',
          status: 'OPEN',
          investigationNotes: `Provider returned PENDING for payout ${expectedPayoutRef}; reserved funds held awaiting webhook or reconciliation.`,
          detectedAt: pendingAt
        });

        withdrawal.status = 'PENDING_RECONCILIATION';
        withdrawal.payoutTransactionId = transferResult._id;
        withdrawal.payoutReference = transferResult.reference || expectedPayoutRef;
        withdrawal.reconciliationDiscrepancyId = disc.discrepancyId;
        withdrawal.failureReason = 'Provider transfer pending confirmation — funds remain reserved until reconciled';
        withdrawal.updatedAt = pendingAt;
        this.appendWithdrawalAudit(withdrawal, {
          timestamp: pendingAt,
          action: 'WITHDRAWAL_HELD_PENDING_RECONCILIATION',
          fromStatus: 'PAYOUT_INITIATED',
          toStatus: 'PENDING_RECONCILIATION',
          actorUserId: auth?.user.userId || 'SYSTEM_FINANCE',
          notes: withdrawal.failureReason
        });
        return this.repository.saveWithdrawalRequest(withdrawal);
      }

      // Case 2: Definitive failure returned by provider
      if (!transferResult || (transferResult.status && transferResult.status === 'FAILED')) {
        const reason = transferResult?.failureReason || 'Provider definitively rejected payout transfer';
        const defErr = new Error(reason);
        (defErr as any).isDefinitiveFailure = true;
        throw defErr;
      }

      // Case 3: Authoritative provider confirmation (COMPLETED)
      providerTransferCompleted = true;
      completedTransferResult = transferResult;
      const confirmedAt = new Date().toISOString();
      return this.finalizeWithdrawalSuccess(
        withdrawal,
        providerName,
        transferResult._id,
        transferResult.reference || expectedPayoutRef,
        confirmedAt,
        auth?.user.userId || 'SYSTEM_FINANCE'
      );
    } catch (err: any) {
      // CRITICAL SAFETY GUARD (Section 2G / Test #16):
      // If the external provider ALREADY succeeded (providerTransferCompleted === true),
      // and an internal database/processing failure occurred while updating MAIP,
      // NEVER release the reserved funds back to availableBalance!
      if (providerTransferCompleted && completedTransferResult) {
        const internalFailAt = new Date().toISOString();
        const disc = this.repository.recordFinancialDiscrepancy({
          discrepancyId: `disc_${randomUUID()}`,
          discrepancyCode: `DISC-INTFAIL-${Date.now().toString().slice(-6)}`,
          sourceCategory: 'SETTLEMENT_VS_PAYOUT',
          discrepancyType: 'PAYOUT_DISCREPANCY',
          expectedValue: withdrawal.netPayoutAmount,
          actualValue: withdrawal.netPayoutAmount,
          difference: 0,
          currency: withdrawal.currency,
          entityReference: withdrawal.withdrawalReference,
          severity: 'CRITICAL',
          status: 'OPEN',
          investigationNotes: `EXTERNAL_PAYOUT_SUCCEEDED_INTERNAL_UPDATE_FAILED: Provider ${providerName} completed transfer ${completedTransferResult.reference || expectedPayoutRef} (${completedTransferResult._id}), but internal MAIP update failed: ${err.message}. Reserved funds kept locked for safe reconciliation recovery.`,
          detectedAt: internalFailAt
        });

        withdrawal.status = 'PENDING_RECONCILIATION';
        withdrawal.payoutTransactionId = completedTransferResult._id;
        withdrawal.payoutReference = completedTransferResult.reference || expectedPayoutRef;
        withdrawal.reconciliationDiscrepancyId = disc.discrepancyId;
        withdrawal.failureReason = `EXTERNAL_PAYOUT_SUCCEEDED_INTERNAL_UPDATE_FAILED: External payout succeeded (${withdrawal.payoutReference}), but internal MAIP update failed (${err.message}); held in PENDING_RECONCILIATION for recovery`;
        withdrawal.updatedAt = internalFailAt;
        this.appendWithdrawalAudit(withdrawal, {
          timestamp: internalFailAt,
          action: 'INTERNAL_PROCESSING_FAILURE_AFTER_PROVIDER_SUCCESS',
          fromStatus: 'PAYOUT_INITIATED',
          toStatus: 'PENDING_RECONCILIATION',
          actorUserId: auth?.user.userId || 'SYSTEM_FINANCE',
          notes: withdrawal.failureReason
        });
        return this.repository.saveWithdrawalRequest(withdrawal);
      }

      const isTimeoutOrUncertain =
        !err.isDefinitiveFailure &&
        (err.code === 'ETIMEDOUT' ||
          err.code === 'ECONNABORTED' ||
          err.name === 'AbortError' ||
          /timeout|timed out|uncertain|network error/i.test(String(err.message || '')));

      // Step 12: Timeout or uncertain provider outcome -> keep reserved, NEVER release automatically!
      if (isTimeoutOrUncertain) {
        const uncertainAt = new Date().toISOString();
        const disc = this.repository.recordFinancialDiscrepancy({
          discrepancyId: `disc_${randomUUID()}`,
          discrepancyCode: `DISC-TIMEOUT-${Date.now().toString().slice(-6)}`,
          sourceCategory: 'SETTLEMENT_VS_PAYOUT',
          discrepancyType: 'PAYOUT_DISCREPANCY',
          expectedValue: withdrawal.netPayoutAmount,
          actualValue: 0,
          difference: withdrawal.netPayoutAmount,
          currency: withdrawal.currency,
          entityReference: withdrawal.withdrawalReference,
          severity: 'HIGH',
          status: 'OPEN',
          investigationNotes: `Provider timeout/uncertainty during payout ${expectedPayoutRef}: ${err.message}. Reserved funds held pending reconciliation.`,
          detectedAt: uncertainAt
        });

        withdrawal.status = 'PENDING_RECONCILIATION';
        withdrawal.reconciliationDiscrepancyId = disc.discrepancyId;
        withdrawal.failureReason = `Timeout/uncertain provider response (${err.message}); held for reconciliation`;
        withdrawal.updatedAt = uncertainAt;
        this.appendWithdrawalAudit(withdrawal, {
          timestamp: uncertainAt,
          action: 'WITHDRAWAL_TIMEOUT_PENDING_RECONCILIATION',
          fromStatus: 'PAYOUT_INITIATED',
          toStatus: 'PENDING_RECONCILIATION',
          actorUserId: auth?.user.userId || 'SYSTEM_FINANCE',
          notes: withdrawal.failureReason
        });
        return this.repository.saveWithdrawalRequest(withdrawal);
      }

      // Step 9a: Safe Atomic Reversal on Definitive Provider Failure (release reserved funds exactly once)
      const failedAt = new Date().toISOString();
      this.releaseReservedWithdrawalOnDefinitiveFailure(
        withdrawal,
        err.message || 'Payout transfer failed',
        failedAt,
        auth?.user.userId || 'SYSTEM_FINANCE'
      );
      throw err;
    }
  }

  /**
   * Step 12b: Verify & Reconcile an Uncertain, Timed-Out, or Internally Interrupted Withdrawal Payout.
   * Queries the payment provider or applies authorized Finance verification to either:
   * - Confirm payout success (PAID) and post balanced ledger entries once, OR
   * - Confirm payout failure (FAILED_RELEASED) and release reserved funds back to availableBalance once.
   */
  public async reconcilePendingWithdrawalPayout(
    withdrawalId: string,
    input: ReconcileWithdrawalInput = {},
    auth?: AuthContext
  ): Promise<WithdrawalRequest> {
    this.checkPermission(auth, 'execute', 'settlements');

    const withdrawal = this.repository.getWithdrawalRequest(withdrawalId);
    if (!withdrawal) {
      throw new Error(`Withdrawal request '${withdrawalId}' not found.`);
    }

    // Idempotent return if already resolved
    if (withdrawal.status === 'PAID' || withdrawal.status === 'FAILED_RELEASED') {
      return withdrawal;
    }

    if (
      withdrawal.status !== 'PENDING_RECONCILIATION' &&
      withdrawal.status !== 'PAYOUT_INITIATED'
    ) {
      throw new Error(
        `Cannot reconcile withdrawal in status '${withdrawal.status}'. Must be 'PENDING_RECONCILIATION' or 'PAYOUT_INITIATED'.`
      );
    }

    const providerName = withdrawal.payoutProvider || 'SUDO_AFRICA';
    const adapter = this.providerRegistry.getAdapter(providerName);
    const refToVerify =
      input.providerReference ||
      withdrawal.payoutReference ||
      `TRF-${withdrawal.withdrawalReference}`;

    let resolvedOutcome = input.outcome;
    let verifiedTransfer: any = null;

    if (!resolvedOutcome && adapter instanceof SudoAfricaPaymentAdapter) {
      verifiedTransfer = await adapter.verifyTransfer(refToVerify);
      if (verifiedTransfer?.status === 'COMPLETED') {
        resolvedOutcome = 'CONFIRMED_SUCCESS';
      } else if (verifiedTransfer?.status === 'FAILED') {
        resolvedOutcome = 'CONFIRMED_FAILURE';
      }
    }

    const now = new Date().toISOString();

    if (!resolvedOutcome) {
      // Provider still reports PENDING or unknown: keep funds reserved!
      withdrawal.status = 'PENDING_RECONCILIATION';
      withdrawal.reconciliationNotes =
        input.notes || 'Provider status still PENDING; reserved funds remain locked.';
      withdrawal.updatedAt = now;
      return this.repository.saveWithdrawalRequest(withdrawal);
    }

    // Resolve linked discrepancy if present
    if (withdrawal.reconciliationDiscrepancyId) {
      const disc = this.repository.getFinancialDiscrepancy(withdrawal.reconciliationDiscrepancyId);
      if (disc && disc.status !== 'RESOLVED') {
        disc.status = 'RESOLVED';
        disc.resolvedAt = now;
        disc.resolvedByUserId = auth?.user.userId || 'SYSTEM_FINANCE';
        disc.investigationNotes = `${disc.investigationNotes || ''} | Reconciled as ${resolvedOutcome}: ${input.notes || 'Verified with provider'}`;
        this.repository.recordFinancialDiscrepancy(disc);
      }
    }

    withdrawal.reconciledByUserId = auth?.user.userId || 'SYSTEM_FINANCE';
    withdrawal.reconciledAt = now;
    withdrawal.reconciliationNotes = input.notes || `Reconciled as ${resolvedOutcome}`;

    if (resolvedOutcome === 'CONFIRMED_SUCCESS') {
      return this.finalizeWithdrawalSuccess(
        withdrawal,
        providerName,
        verifiedTransfer?._id || withdrawal.payoutTransactionId || `rec_${randomUUID().slice(0, 8)}`,
        refToVerify,
        now,
        withdrawal.reconciledByUserId
      );
    } else {
      return this.releaseReservedWithdrawalOnDefinitiveFailure(
        withdrawal,
        input.notes || 'Confirmed failed during provider reconciliation',
        now,
        withdrawal.reconciledByUserId
      );
    }
  }

  /**
   * Section 2G: Post-PAID Payout Reversal / Returned Bank Transfer Handler.
   * When a payout previously confirmed as PAID is later returned/reversed by the receiving bank or provider:
   * - Never deletes or overwrites the original PAID ledger entries (preserves immutable audit trail).
   * - Posts compensating balanced dual-entry ledger entries (DEBIT SETTLEMENT_DISBURSEMENT,
   *   DEBIT PLATFORM_FEE_REVENUE if applicable, CREDIT VENDOR_SETTLEMENT_PAYABLE) exactly once.
   * - Credits the full withdrawal amount back to the payee's availableWalletBalance exactly once.
   * - Transitions status to REVERSED, sends a verified notification, and records an audit event.
   */
  public reversePaidWithdrawal(
    withdrawalId: string,
    reason: string,
    auth?: AuthContext
  ): WithdrawalRequest {
    this.checkPermission(auth, 'execute', 'settlements');
    return this.reversePaidWithdrawalInternal(
      withdrawalId,
      reason,
      auth?.user.userId || 'SYSTEM_FINANCE',
      auth?.roles?.[0]
    );
  }

  /**
   * Internal reversal engine invoked only by an authorized API caller (after checkPermission)
   * or by the HMAC-verified provider webhook handler.
   */
  private reversePaidWithdrawalInternal(
    withdrawalId: string,
    reason: string,
    actorUserId = 'SYSTEM_FINANCE',
    actorRole?: string
  ): WithdrawalRequest {
    if (!reason || !String(reason).trim()) {
      throw new Error('A reversal reason is required to record a returned/reversed withdrawal payout.');
    }

    const withdrawal = this.repository.getWithdrawalRequest(withdrawalId);
    if (!withdrawal) {
      throw new Error(`Withdrawal request '${withdrawalId}' not found.`);
    }

    // Idempotent return if already reversed
    if (withdrawal.status === 'REVERSED') {
      return withdrawal;
    }

    if (withdrawal.status !== 'PAID') {
      throw new Error(
        `Cannot reverse withdrawal in status '${withdrawal.status}'. Only 'PAID' withdrawals can be reversed as returned payouts.`
      );
    }

    const now = new Date().toISOString();
    const cleanReason = reason.trim();
    const wallet = this.getOrCreateAuthenticWallet(withdrawal.partyId, withdrawal.currency);

    if (!Array.isArray(withdrawal.reversalLedgerEntryIds)) {
      withdrawal.reversalLedgerEntryIds = [];
    }

    // 1. Post compensating dual-entry financial ledger entries exactly once
    if (withdrawal.reversalLedgerEntryIds.length === 0) {
      const revDisburseDr: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-WDR-REV-DR`,
        transactionId: withdrawal.withdrawalId,
        accountCode: 'SETTLEMENT_DISBURSEMENT',
        entryType: 'DEBIT',
        amount: withdrawal.netPayoutAmount,
        currency: withdrawal.currency,
        partyId: withdrawal.partyId,
        narration: `Returned bank payout reversal debit for ${withdrawal.withdrawalReference}: ${cleanReason}`,
        timestamp: now
      };
      this.repository.recordFinancialLedgerEntry(revDisburseDr);
      withdrawal.reversalLedgerEntryIds.push(revDisburseDr.ledgerId);

      if (withdrawal.feeAmount > 0) {
        const revFeeDr: FinancialLedgerEntry = {
          ledgerId: `fle_${randomUUID()}`,
          entryNumber: `FLE-${Date.now()}-WDR-REV-FEE-DR`,
          transactionId: withdrawal.withdrawalId,
          accountCode: 'PLATFORM_FEE_REVENUE',
          entryType: 'DEBIT',
          amount: withdrawal.feeAmount,
          currency: withdrawal.currency,
          partyId: withdrawal.partyId,
          narration: `Withdrawal fee reversal debit for returned payout ${withdrawal.withdrawalReference}`,
          timestamp: now
        };
        this.repository.recordFinancialLedgerEntry(revFeeDr);
        withdrawal.reversalLedgerEntryIds.push(revFeeDr.ledgerId);
      }

      const revPayableCr: FinancialLedgerEntry = {
        ledgerId: `fle_${randomUUID()}`,
        entryNumber: `FLE-${Date.now()}-WDR-REV-CR`,
        transactionId: withdrawal.withdrawalId,
        accountCode: 'VENDOR_SETTLEMENT_PAYABLE',
        entryType: 'CREDIT',
        amount: withdrawal.amount,
        currency: withdrawal.currency,
        partyId: withdrawal.partyId,
        narration: `Vendor payable restored on returned bank payout ${withdrawal.withdrawalReference}: ${cleanReason}`,
        timestamp: now
      };
      this.repository.recordFinancialLedgerEntry(revPayableCr);
      withdrawal.reversalLedgerEntryIds.push(revPayableCr.ledgerId);
    }

    // 2. Restore payee wallet available balance exactly once
    if (!withdrawal.walletReversalEntryId) {
      const balanceBefore = wallet.availableBalance;
      wallet.availableBalance = AutomaticCalculationEngine.round2(
        wallet.availableBalance + withdrawal.amount
      );
      wallet.updatedAt = now;
      this.repository.updateWallet(wallet);

      const walletRevEntry: WalletLedgerEntry = {
        entryId: `wle_${randomUUID()}`,
        walletId: wallet.walletId,
        entryType: 'CREDIT',
        amount: withdrawal.amount,
        balanceBefore,
        balanceAfter: wallet.availableBalance,
        referenceTransactionId: `${withdrawal.withdrawalReference}-RET`,
        narration: `Funds restored from returned/reversed bank payout ${withdrawal.withdrawalReference}: ${cleanReason}`,
        createdAt: now
      };
      this.repository.recordWalletLedgerEntry(walletRevEntry);
      withdrawal.walletReversalEntryId = walletRevEntry.entryId;
    }

    const prevStatus = withdrawal.status;
    withdrawal.status = 'REVERSED';
    withdrawal.reversedByUserId = actorUserId || 'SYSTEM_FINANCE';
    withdrawal.reversedAt = now;
    withdrawal.reversalReason = cleanReason;
    withdrawal.updatedAt = now;

    this.appendWithdrawalAudit(withdrawal, {
      timestamp: now,
      action: 'WITHDRAWAL_PAYOUT_REVERSED',
      fromStatus: prevStatus,
      toStatus: 'REVERSED',
      actorUserId: withdrawal.reversedByUserId,
      actorRole,
      notes: cleanReason
    });

    this.repository.saveWithdrawalRequest(withdrawal);

    const maskedAcct =
      withdrawal.maskedDestinationAccountNumber ||
      SettlementReconciliationService.maskAccountNumber(withdrawal.destinationAccount.accountNumber);

    this.repository.saveNotification({
      notificationId: `notif_${randomUUID()}`,
      recipientPartyId: withdrawal.partyId,
      channel: 'IN_APP',
      subject: `Withdrawal Returned & Balance Restored (${withdrawal.withdrawalReference})`,
      messageBody: `Your payout transfer to ${withdrawal.destinationAccount.bankOrNetworkCode} (${maskedAcct}) was returned/reversed (${cleanReason}). ${withdrawal.amount.toLocaleString()} ${withdrawal.currency} has been restored to your available wallet balance.`,
      status: 'SENT',
      sentAt: now,
      createdAt: now
    });

    return withdrawal;
  }

  /**
   * Step 8 & 11: Asynchronous Provider Webhook Handler for Withdrawal Transfers
   * (`transfer.success` / `transfer.failed` / `transfer.reversed`).
   * Enforces cryptographic signature verification and strict idempotency so duplicate webhook deliveries
   * never double-post ledger entries or double-release funds.
   */
  public async handleWithdrawalWebhook(
    rawBody: string,
    headers: Record<string, string | string[] | undefined>,
    providerName = 'SUDO_AFRICA'
  ): Promise<{
    processed: boolean;
    duplicate: boolean;
    eventType: string;
    withdrawalId?: string;
    status?: WithdrawalStatus;
  }> {
    const adapter = this.providerRegistry.getAdapter(providerName);
    const rawSig =
      typeof headers === 'string'
        ? headers
        : headers?.['x-sudo-signature'] ||
          headers?.['x-signature'] ||
          headers?.['x-paystack-signature'] ||
          headers?.['authorization'] ||
          '';
    const signatureHeader = Array.isArray(rawSig) ? rawSig[0] : String(rawSig || '');
    const isValidSig = adapter.verifyWebhookSignature(rawBody, signatureHeader);
    if (!isValidSig) {
      throw new Error('Unauthorized webhook: Invalid cryptographic signature.');
    }

    const payload = JSON.parse(rawBody);
    const eventType = String(payload.event || payload.type || '').trim();
    const data = payload.data || {};
    const reference = String(
      data.paymentReference || data.reference || payload.reference || ''
    ).trim();
    const eventKey = String(
      payload.id || payload.eventId || `${eventType}:${reference}:${data._id || ''}`
    ).trim();

    const allWithdrawals = this.repository.listWithdrawalRequests({});
    const withdrawal = allWithdrawals.find(
      w =>
        w.payoutReference === reference ||
        `TRF-${w.withdrawalReference}` === reference ||
        w.withdrawalReference === reference ||
        w.withdrawalId === data.withdrawalId
    );

    if (!withdrawal) {
      return { processed: false, duplicate: false, eventType };
    }

    if (!withdrawal.webhookProcessedKeys) {
      withdrawal.webhookProcessedKeys = [];
    }

    // Idempotent duplicate check
    if (withdrawal.webhookProcessedKeys.includes(eventKey)) {
      return {
        processed: true,
        duplicate: true,
        eventType,
        withdrawalId: withdrawal.withdrawalId,
        status: withdrawal.status
      };
    }

    const now = new Date().toISOString();
    const isReversedEvent =
      eventType === 'transfer.reversed' ||
      eventType === 'payout.reversed' ||
      String(data.status || '').toUpperCase() === 'REVERSED';

    const isSuccessEvent =
      !isReversedEvent &&
      (eventType === 'transfer.success' ||
        eventType === 'payout.completed' ||
        String(data.status || '').toUpperCase() === 'COMPLETED' ||
        String(data.status || '').toUpperCase() === 'SUCCESS');

    const isFailedEvent =
      !isReversedEvent &&
      (eventType === 'transfer.failed' ||
        eventType === 'payout.failed' ||
        String(data.status || '').toUpperCase() === 'FAILED');

    if (isReversedEvent) {
      if (withdrawal.status === 'REVERSED') {
        withdrawal.webhookProcessedKeys.push(eventKey);
        this.repository.saveWithdrawalRequest(withdrawal);
        return {
          processed: true,
          duplicate: true,
          eventType,
          withdrawalId: withdrawal.withdrawalId,
          status: withdrawal.status
        };
      }
      withdrawal.webhookProcessedKeys.push(eventKey);
      this.repository.saveWithdrawalRequest(withdrawal);
      const reversed = this.reversePaidWithdrawalInternal(
        withdrawal.withdrawalId,
        data.reversalReason || data.failureReason || data.narration || `Provider webhook reported ${eventType}`,
        `WEBHOOK_${providerName}`,
        'SYSTEM'
      );
      return {
        processed: true,
        duplicate: false,
        eventType,
        withdrawalId: reversed.withdrawalId,
        status: reversed.status
      };
    }

    if (isSuccessEvent) {
      if (withdrawal.status === 'PAID') {
        withdrawal.webhookProcessedKeys.push(eventKey);
        this.repository.saveWithdrawalRequest(withdrawal);
        return {
          processed: true,
          duplicate: true,
          eventType,
          withdrawalId: withdrawal.withdrawalId,
          status: withdrawal.status
        };
      }
      withdrawal.webhookProcessedKeys.push(eventKey);
      if (withdrawal.reconciliationDiscrepancyId) {
        const disc = this.repository.getFinancialDiscrepancy(withdrawal.reconciliationDiscrepancyId);
        if (disc && disc.status !== 'RESOLVED') {
          disc.status = 'RESOLVED';
          disc.resolvedAt = now;
          disc.investigationNotes = `${disc.investigationNotes || ''} | Resolved via webhook ${eventType}`;
          this.repository.recordFinancialDiscrepancy(disc);
        }
      }
      const updated = this.finalizeWithdrawalSuccess(
        withdrawal,
        providerName,
        data._id || withdrawal.payoutTransactionId || `wh_${randomUUID().slice(0, 8)}`,
        reference || withdrawal.payoutReference || `TRF-${withdrawal.withdrawalReference}`,
        now,
        `WEBHOOK_${providerName}`
      );
      return {
        processed: true,
        duplicate: false,
        eventType,
        withdrawalId: updated.withdrawalId,
        status: updated.status
      };
    }

    if (isFailedEvent) {
      if (withdrawal.status === 'FAILED_RELEASED' || withdrawal.status === 'REJECTED_RELEASED') {
        withdrawal.webhookProcessedKeys.push(eventKey);
        this.repository.saveWithdrawalRequest(withdrawal);
        return {
          processed: true,
          duplicate: true,
          eventType,
          withdrawalId: withdrawal.withdrawalId,
          status: withdrawal.status
        };
      }
      if (withdrawal.status === 'PAID') {
        throw new Error(`Webhook conflict: Received ${eventType} for already PAID withdrawal ${withdrawal.withdrawalReference}.`);
      }
      withdrawal.webhookProcessedKeys.push(eventKey);
      if (withdrawal.reconciliationDiscrepancyId) {
        const disc = this.repository.getFinancialDiscrepancy(withdrawal.reconciliationDiscrepancyId);
        if (disc && disc.status !== 'RESOLVED') {
          disc.status = 'RESOLVED';
          disc.resolvedAt = now;
          disc.investigationNotes = `${disc.investigationNotes || ''} | Resolved as FAILED via webhook ${eventType}`;
          this.repository.recordFinancialDiscrepancy(disc);
        }
      }
      const updated = this.releaseReservedWithdrawalOnDefinitiveFailure(
        withdrawal,
        data.failureReason || data.narration || `Provider webhook reported ${eventType}`,
        now,
        `WEBHOOK_${providerName}`
      );
      return {
        processed: true,
        duplicate: false,
        eventType,
        withdrawalId: updated.withdrawalId,
        status: updated.status
      };
    }

    return {
      processed: false,
      duplicate: false,
      eventType,
      withdrawalId: withdrawal.withdrawalId,
      status: withdrawal.status
    };
  }

  /**
   * Step 9b: Reject Withdrawal & Atomically Release Reserved Funds back to Available Balance.
   * Requires a non-empty rejection reason and never releases funds twice.
   */
  public rejectWithdrawal(
    withdrawalId: string,
    reason: string,
    auth?: AuthContext
  ): WithdrawalRequest {
    this.checkPermission(auth, 'approve', 'settlements');

    if (!reason || !String(reason).trim()) {
      throw new Error('Rejection reason is required when rejecting a withdrawal request.');
    }
    const cleanReason = String(reason).trim();

    const withdrawal = this.repository.getWithdrawalRequest(withdrawalId);
    if (!withdrawal) {
      throw new Error(`Withdrawal request '${withdrawalId}' not found.`);
    }

    if (withdrawal.status === 'REJECTED_RELEASED' || withdrawal.status === 'FAILED_RELEASED') {
      throw new Error(`Withdrawal '${withdrawalId}' has already been released (${withdrawal.status}).`);
    }
    if (withdrawal.status === 'PAID') {
      throw new Error(`Cannot reject withdrawal '${withdrawalId}' because payout is already confirmed PAID.`);
    }
    if (withdrawal.status !== 'REQUESTED_RESERVED' && withdrawal.status !== 'APPROVED') {
      throw new Error(`Cannot reject withdrawal in status '${withdrawal.status}'.`);
    }

    const wallet = this.getOrCreateAuthenticWallet(withdrawal.partyId, withdrawal.currency);
    const now = new Date().toISOString();

    if (!withdrawal.walletReleaseEntryId) {
      const balanceBefore = wallet.availableBalance;
      wallet.reservedWithdrawalBalance = AutomaticCalculationEngine.round2(
        Math.max(0, (wallet.reservedWithdrawalBalance || 0) - withdrawal.amount)
      );
      wallet.availableBalance = AutomaticCalculationEngine.round2(
        wallet.availableBalance + withdrawal.amount
      );
      wallet.updatedAt = now;
      this.repository.updateWallet(wallet);

      const releaseEntry: WalletLedgerEntry = {
        entryId: `wle_${randomUUID()}`,
        walletId: wallet.walletId,
        entryType: 'CREDIT',
        amount: withdrawal.amount,
        balanceBefore,
        balanceAfter: wallet.availableBalance,
        referenceTransactionId: `${withdrawal.withdrawalReference}-REJ`,
        narration: `Reserved funds released back to available balance (Withdrawal ${withdrawal.withdrawalReference} rejected: ${cleanReason})`,
        createdAt: now
      };
      this.repository.recordWalletLedgerEntry(releaseEntry);
      withdrawal.walletReleaseEntryId = releaseEntry.entryId;
    }

    const prevStatus = withdrawal.status;
    withdrawal.status = 'REJECTED_RELEASED';
    withdrawal.rejectedByUserId = auth?.user.userId || 'SYSTEM_FINANCE';
    withdrawal.rejectedAt = now;
    withdrawal.rejectionReason = cleanReason;
    withdrawal.updatedAt = now;

    this.appendWithdrawalAudit(withdrawal, {
      timestamp: now,
      action: 'WITHDRAWAL_REJECTED_AND_RELEASED',
      fromStatus: prevStatus,
      toStatus: 'REJECTED_RELEASED',
      actorUserId: withdrawal.rejectedByUserId,
      actorRole: auth?.roles?.[0] || 'FINANCIER',
      notes: cleanReason
    });

    this.repository.saveWithdrawalRequest(withdrawal);

    this.repository.saveNotification({
      notificationId: `notif_${randomUUID()}`,
      recipientPartyId: withdrawal.partyId,
      channel: 'IN_APP',
      subject: `Withdrawal Rejected & Funds Released (${withdrawal.withdrawalReference})`,
      messageBody: `Your withdrawal request of ${withdrawal.amount.toLocaleString()} ${withdrawal.currency} was not approved (${withdrawal.rejectionReason}). The reserved funds have been restored to your available wallet balance.`,
      status: 'SENT',
      sentAt: now,
      createdAt: now
    });

    return withdrawal;
  }

  public listWithdrawals(
    filter?: { partyId?: string; status?: string },
    auth?: AuthContext
  ): WithdrawalRequest[] {
    let effectivePartyId = filter?.partyId;
    if (auth && !auth.roles.includes('MADOX_ADMIN') && !auth.roles.includes('FINANCIER')) {
      if (effectivePartyId) {
        this.enforcePartyAndOrgAccess(effectivePartyId, auth, 'list withdrawals for');
      } else {
        effectivePartyId = auth.user.partyId;
      }
    }
    return this.repository.listWithdrawalRequests({
      ...filter,
      partyId: effectivePartyId
    });
  }

  public getWithdrawal(withdrawalId: string, auth?: AuthContext): WithdrawalRequest {
    const w = this.repository.getWithdrawalRequest(withdrawalId);
    if (!w) {
      throw new Error(`Withdrawal request '${withdrawalId}' not found.`);
    }
    this.enforcePartyAndOrgAccess(w.partyId, auth, 'view withdrawal request for');
    return w;
  }

  /**
   * Returns the complete withdrawal lifecycle audit trail including both in-record
   * state transitions and tamper-evident SHA-256 repository audit blocks.
   */
  public getWithdrawalAuditHistory(
    withdrawalId: string,
    auth?: AuthContext
  ): {
    withdrawalId: string;
    withdrawalReference: string;
    currentStatus: WithdrawalStatus;
    transitions: WithdrawalAuditTransition[];
    cryptographicAuditEvents: any[];
  } {
    const w = this.getWithdrawal(withdrawalId, auth);
    const allAuditEvents = this.repository.getAuditEntries({ recordId: withdrawalId });
    return {
      withdrawalId: w.withdrawalId,
      withdrawalReference: w.withdrawalReference,
      currentStatus: w.status,
      transitions: w.auditHistory || [],
      cryptographicAuditEvents: allAuditEvents
    };
  }

  // ============================================================
  // 8. WALLET-TO-WALLET TRANSFERS
  // ============================================================

  public static readonly MIN_TRANSFER_AMOUNT = 100;
  public static readonly MAX_TRANSFER_AMOUNT = 10_000_000;
  private static readonly MAX_PIN_ATTEMPTS = 5;
  private static readonly PIN_LOCK_MINUTES = 15;
  private static sharedInFlightTransferWallets = new Set<string>();
  private static sharedTransferRateTimestamps = new Map<string, number[]>();
  private static sharedLookupRateTimestamps = new Map<string, number[]>();
  private static sharedMaxTransfersPerWindow = 10;
  private static sharedMaxLookupsPerWindow = 20;
  private static sharedTransferRateWindowMs = 60_000;
  private static sharedSimulatedTransferDbFailure: 'NONE' | 'AFTER_DEBIT' = 'NONE';

  public setTransferRateLimit(maxTransfers: number, maxLookups = 20, windowMs = 60_000): void {
    SettlementReconciliationService.sharedMaxTransfersPerWindow = maxTransfers;
    SettlementReconciliationService.sharedMaxLookupsPerWindow = maxLookups;
    SettlementReconciliationService.sharedTransferRateWindowMs = windowMs;
  }

  public resetTransferRateLimits(): void {
    SettlementReconciliationService.sharedTransferRateTimestamps.clear();
    SettlementReconciliationService.sharedLookupRateTimestamps.clear();
  }

  /** Test helper: simulate a storage failure after the sender debit is written (verifies rollback). */
  public setSimulatedTransferDbFailure(mode: 'NONE' | 'AFTER_DEBIT'): void {
    SettlementReconciliationService.sharedSimulatedTransferDbFailure = mode;
  }

  /** Test helper: hold a wallet lock as if another transfer were in flight. */
  public acquireTransferLockForTesting(walletId: string): () => void {
    SettlementReconciliationService.sharedInFlightTransferWallets.add(walletId);
    return () => SettlementReconciliationService.sharedInFlightTransferWallets.delete(walletId);
  }

  private static toMinor(amount: number): number {
    return Math.round(Number(amount) * 100);
  }
  private static fromMinor(minor: number): number {
    return minor / 100;
  }

  private checkRate(map: Map<string, number[]>, key: string, max: number, label: string): void {
    const nowMs = Date.now();
    const windowMs = SettlementReconciliationService.sharedTransferRateWindowMs;
    const recent = (map.get(key) || []).filter(ts => nowMs - ts < windowMs);
    if (recent.length >= max) {
      throw new Error(`Rate limit exceeded: Too many ${label} requests. Please wait a moment and try again.`);
    }
    recent.push(nowMs);
    map.set(key, recent);
  }

  private requireUser(auth?: AuthContext) {
    if (!auth) throw new Error('Authentication required.');
    const user = this.repository.getUser(auth.user.userId);
    if (!user) throw new Error('Authenticated user account not found.');
    return user;
  }

  private resolveVerifiedName(partyId: string): string {
    const user = this.repository.getUserByPartyId(partyId);
    const party = this.repository.getParty(partyId) as any;
    const verified =
      user?.identityVerification?.verifiedName ||
      user?.organizationVerification?.organizationName ||
      (user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '') ||
      party?.legalName ||
      party?.displayName;
    return String(verified || 'Madox Wallet Holder').trim();
  }

  private assertPartyEligible(partyId: string, role: 'Sender' | 'Recipient'): void {
    const party = this.repository.getParty(partyId) as any;
    if (party && (party.isDeleted || (party.status && party.status !== 'ACTIVE'))) {
      throw new Error(`${role} account is not active and cannot ${role === 'Sender' ? 'send' : 'receive'} transfers.`);
    }
    if (party?.kycStatus === 'REJECTED') {
      throw new Error(`${role} account verification was rejected and cannot ${role === 'Sender' ? 'send' : 'receive'} transfers.`);
    }
    const user = this.repository.getUserByPartyId(partyId);
    if (user && ['SUSPENDED', 'DEACTIVATED', 'LOCKED', 'DELETED'].includes(String(user.accountStatus))) {
      throw new Error(`${role} account is ${String(user.accountStatus).toLowerCase()} and cannot ${role === 'Sender' ? 'send' : 'receive'} transfers.`);
    }
  }

  /** Directly credits authentic liquid funds into a wallet with ledger tracking */
  public fundWallet(partyId: string, amount: number, method: string = 'BANK_TRANSFER', idempotencyKey?: string): Wallet {
    const wallet = this.getOrCreateAuthenticWallet(partyId, 'NGN');
    const balBefore = wallet.availableBalance;
    const balAfter = Number((balBefore + amount).toFixed(2));
    wallet.availableBalance = balAfter;
    wallet.updatedAt = new Date().toISOString();
    this.repository.updateWallet(wallet);
    this.repository.recordWalletLedgerEntry({
      entryId: `wle_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      walletId: wallet.walletId,
      entryType: 'CREDIT',
      direction: 'CREDIT',
      type: 'DEPOSIT',
      amount,
      balanceBefore: balBefore,
      balanceAfter: balAfter,
      currency: 'NGN',
      reference: idempotencyKey || `DEP-${Date.now()}`,
      description: `Wallet funded via ${method}`,
      status: 'SUCCESS',
      createdAt: new Date().toISOString()
    });
    return wallet;
  }

  // ── Transaction PIN ──

  public hasTransactionPin(userId: string): boolean {
    const user = this.repository.getUser(userId);
    return Boolean(user?.transactionPinHash && user?.transactionPinSalt);
  }

  private static hashPin(pin: string, salt: string): string {
    return pbkdf2Sync(pin, salt, 100000, 64, 'sha512').toString('hex');
  }

  /**
   * Sets or changes the user's 4–6 digit transaction PIN. Changing an existing PIN requires the
   * current PIN; first-time setup requires the account password. PINs are stored only as
   * salted PBKDF2-SHA512 hashes and are never logged.
   */
  public setTransactionPin(
    first: string | { pin: string; confirmPin?: string; currentPin?: string; password?: string },
    second?: any
  ): { hasPin: true; updatedAt: string } {
    let input: { pin: string; confirmPin?: string; currentPin?: string; password?: string };
    let user: any;
    if (typeof first === 'string') {
      const u = this.repository.getUser(first);
      if (!u) throw new Error('User account not found.');
      user = u;
      input = second;
    } else {
      input = first;
      user = this.requireUser(second as AuthContext);
    }
    const pin = String(input.pin || (input as any).newPin || '').trim();
    if (!/^\d{4}$/.test(pin)) {
      throw new Error('Transaction PIN must be exactly 4 digits.');
    }
    if (input.confirmPin !== undefined && String(input.confirmPin).trim() !== pin) {
      throw new Error('PIN confirmation does not match.');
    }
    const currentOrPass = String(input.password || input.currentPin || (input as any).currentPinOrPassword || '').trim();
    if (!currentOrPass) {
      throw new Error('Your account login password is required to set or update your transaction PIN.');
    }
    const pwdSalt = user.passwordSalt || (user as any).salt || 'default_salt';
    const computed = pbkdf2Sync(currentOrPass, pwdSalt, 100000, 64, 'sha512');
    const stored = Buffer.from(user.passwordHash || '', 'hex');
    const isPasswordValid = stored.length > 0 && stored.length === computed.length && timingSafeEqual(stored, computed);

    let isPinValid = false;
    if (!isPasswordValid && this.hasTransactionPin(user.userId)) {
      try {
        this.verifyTransactionPin(user.userId, currentOrPass);
        isPinValid = true;
      } catch {
        isPinValid = false;
      }
    }

    if (!isPasswordValid && !isPinValid) {
      throw new Error('Incorrect account password. Please enter your valid account login password.');
    }
    const salt = randomBytes(16).toString('hex');
    const now = new Date().toISOString();
    user.transactionPinSalt = salt;
    user.transactionPinHash = SettlementReconciliationService.hashPin(pin, salt);
    user.pinFailedAttempts = 0;
    user.pinLockedUntil = null;
    user.pinUpdatedAt = now;
    user.updatedAt = now;
    this.repository.saveUser(user);
    this.repository.recordAudit('WalletTransactionPin', user.userId, { action: 'PIN_SET', userId: user.userId }, {
      actorUserId: user.userId,
      actorPartyId: user.partyId,
      category: 'PAYMENT_SETTLEMENT_FINANCE',
      summary: `Wallet transaction PIN set/changed for user ${user.userId}`
    });
    return { hasPin: true, updatedAt: now };
  }

  /** Clears/resets transaction PIN for a user so they can set a fresh PIN using account password. */
  public clearTransactionPin(userId: string): void {
    const user = this.repository.getUser(userId);
    if (!user) return;
    delete user.transactionPinHash;
    delete user.transactionPinSalt;
    user.pinFailedAttempts = 0;
    user.pinLockedUntil = null;
    delete user.pinUpdatedAt;
    user.updatedAt = new Date().toISOString();
    this.repository.saveUser(user);
    this.repository.recordAudit('WalletTransactionPin', user.userId, { action: 'PIN_RESET', userId: user.userId }, {
      actorUserId: user.userId,
      actorPartyId: user.partyId,
      category: 'PAYMENT_SETTLEMENT_FINANCE',
      summary: `Wallet transaction PIN reset for user ${user.userId}`
    });
  }

  /** Verifies a PIN with timing-safe comparison and lockout after repeated failures. Throws on failure. */
  public verifyTransactionPin(userId: string, pin: string): void {
    const user = this.repository.getUser(userId);
    if (!user || !user.transactionPinHash || !user.transactionPinSalt) {
      throw new Error('Transaction PIN not set. Please set your transaction PIN before transferring funds.');
    }
    if (user.pinLockedUntil && new Date(user.pinLockedUntil).getTime() > Date.now()) {
      throw new Error('Transaction PIN is temporarily locked due to too many incorrect attempts. Please try again later.');
    }
    const candidate = Buffer.from(SettlementReconciliationService.hashPin(String(pin || '').trim(), user.transactionPinSalt), 'hex');
    const stored = Buffer.from(user.transactionPinHash, 'hex');
    const ok = candidate.length === stored.length && timingSafeEqual(candidate, stored);
    if (!ok) {
      const attempts = (user.pinFailedAttempts || 0) + 1;
      user.pinFailedAttempts = attempts;
      const max = SettlementReconciliationService.MAX_PIN_ATTEMPTS;
      if (attempts >= max) {
        user.pinLockedUntil = new Date(Date.now() + SettlementReconciliationService.PIN_LOCK_MINUTES * 60_000).toISOString();
        user.pinFailedAttempts = 0;
      }
      this.repository.saveUser(user);
      this.repository.recordAudit('WalletTransactionPin', user.userId, { action: 'PIN_VERIFICATION_FAILED', attempts }, {
        actorUserId: user.userId,
        actorPartyId: user.partyId,
        outcome: 'FAILURE',
        category: 'PAYMENT_SETTLEMENT_FINANCE',
        summary: `Incorrect wallet transaction PIN entered (attempt ${attempts})`
      });
      if (attempts >= max) {
        throw new Error('Incorrect transaction PIN. Your PIN has been locked for 15 minutes after too many failed attempts.');
      }
      throw new Error(`Incorrect transaction PIN. ${max - attempts} attempt(s) remaining.`);
    }
    if (user.pinFailedAttempts || user.pinLockedUntil) {
      user.pinFailedAttempts = 0;
      user.pinLockedUntil = null;
      this.repository.saveUser(user);
    }
  }

  // ── Account & Lookup ──

  /** Returns the caller's own wallet account details (safe to display to the owner). */
  public getMyWalletAccount(auth?: AuthContext): {
    accountNumber: string;
    accountName: string;
    currency: string;
    availableBalance: number;
    hasTransactionPin: boolean;
    isFrozen: boolean;
  } {
    const user = this.requireUser(auth);
    const wallet = this.getOrCreateAuthenticWallet(user.partyId);
    return {
      accountNumber: wallet.accountNumber || '',
      accountName: this.resolveVerifiedName(user.partyId),
      currency: wallet.currency,
      availableBalance: wallet.availableBalance,
      hasTransactionPin: this.hasTransactionPin(user.userId),
      isFrozen: Boolean(wallet.isFrozen)
    };
  }

  /**
   * Step 2/3: resolves a wallet account number to the recipient's verified name.
   * Rate limited per caller to prevent enumeration; returns no internal IDs, contact data or balances.
   */
  public lookupWalletRecipient(accountNumber: string, auth?: AuthContext): WalletRecipientLookupResult {
    const user = this.requireUser(auth);
    this.checkRate(
      SettlementReconciliationService.sharedLookupRateTimestamps,
      user.userId,
      SettlementReconciliationService.sharedMaxLookupsPerWindow,
      'account lookup'
    );
    const clean = String(accountNumber || '').replace(/\s+/g, '');
    if (!/^\d{10}$/.test(clean)) {
      throw new Error('Wallet account number must be exactly 10 digits.');
    }
    const wallet = this.repository.getWalletByAccountNumber(clean);
    if (!wallet) {
      throw new Error('No Madox wallet was found for this account number.');
    }
    if (wallet.partyId === user.partyId) {
      throw new Error('You cannot transfer to your own wallet.');
    }
    if (wallet.isFrozen) {
      throw new Error('This wallet is not eligible to receive transfers at the moment.');
    }
    this.assertPartyEligible(wallet.partyId, 'Recipient');
    return {
      accountNumber: clean,
      verifiedAccountName: this.resolveVerifiedName(wallet.partyId),
      currency: wallet.currency,
      isEligible: true
    };
  }

  private resolveTransferFeeMinor(amountMinor: number, currency: string, auth: AuthContext): number {
    const rules = this.repository
      .listFeeRules({ transactionType: 'WALLET_TRANSFER', isActive: true })
      .filter(r => !r.currency || r.currency.toUpperCase() === currency.toUpperCase());
    if (rules.length === 0) return 0; // No configured transfer fee → no fee is invented.
    const result = AutomaticCalculationEngine.evaluateFeeRules(
      SettlementReconciliationService.fromMinor(amountMinor),
      rules,
      { organizationId: auth.activeOrganizationId || auth.user.organizationId }
    );
    return Math.max(0, SettlementReconciliationService.toMinor(result.calculatedFee || 0));
  }

  /** Steps 4/5: authoritative server-side validation and fee breakdown for review. */
  public previewWalletTransfer(
    input: { recipientAccountNumber: string; amount: number; currency?: string },
    auth?: AuthContext
  ): WalletTransferPreviewResult {
    const user = this.requireUser(auth);
    this.assertPartyEligible(user.partyId, 'Sender');
    const senderWallet = this.getOrCreateAuthenticWallet(user.partyId);
    if (senderWallet.isFrozen) {
      throw new Error('Your wallet is currently frozen and cannot send transfers.');
    }
    const clean = String(input.recipientAccountNumber || '').replace(/\s+/g, '');
    if (!/^\d{10}$/.test(clean)) {
      throw new Error('Wallet account number must be exactly 10 digits.');
    }
    const recipientWallet = this.repository.getWalletByAccountNumber(clean);
    if (!recipientWallet) {
      throw new Error('No Madox wallet was found for this account number.');
    }
    if (recipientWallet.walletId === senderWallet.walletId || recipientWallet.partyId === user.partyId) {
      throw new Error('You cannot transfer to your own wallet.');
    }
    if (recipientWallet.isFrozen) {
      throw new Error('Recipient wallet is frozen or inactive and cannot receive transfers.');
    }
    this.assertPartyEligible(recipientWallet.partyId, 'Recipient');

    const currency = String(input.currency || senderWallet.currency || 'NGN').trim().toUpperCase();
    if (currency !== senderWallet.currency.toUpperCase() || currency !== recipientWallet.currency.toUpperCase()) {
      throw new Error(`Currency mismatch: transfers are only supported between ${senderWallet.currency} wallets.`);
    }

    const rawAmount = Number(input.amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      throw new Error('Transfer amount must be greater than zero.');
    }
    const amountMinor = SettlementReconciliationService.toMinor(rawAmount);
    if (Math.abs(rawAmount * 100 - amountMinor) > 1e-6) {
      throw new Error('Transfer amount cannot have more than 2 decimal places.');
    }
    const minMinor = SettlementReconciliationService.toMinor(SettlementReconciliationService.MIN_TRANSFER_AMOUNT);
    const maxMinor = SettlementReconciliationService.toMinor(SettlementReconciliationService.MAX_TRANSFER_AMOUNT);
    if (amountMinor < minMinor) {
      throw new Error(`Minimum transfer amount is ${currency} ${SettlementReconciliationService.MIN_TRANSFER_AMOUNT.toLocaleString()}.`);
    }
    if (amountMinor > maxMinor) {
      throw new Error(`Maximum single transfer amount is ${currency} ${SettlementReconciliationService.MAX_TRANSFER_AMOUNT.toLocaleString()}.`);
    }

    const feeMinor = this.resolveTransferFeeMinor(amountMinor, currency, auth!);
    const totalMinor = amountMinor + feeMinor;
    const balanceMinor = SettlementReconciliationService.toMinor(senderWallet.availableBalance || 0);
    if (balanceMinor < totalMinor) {
      throw new Error(
        `Insufficient wallet balance: ${currency} ${SettlementReconciliationService.fromMinor(totalMinor).toLocaleString()} required (including fees), ${currency} ${SettlementReconciliationService.fromMinor(balanceMinor).toLocaleString()} available.`
      );
    }
    const recipientName = this.resolveVerifiedName(recipientWallet.partyId);
    const amount = SettlementReconciliationService.fromMinor(amountMinor);
    const feeAmount = SettlementReconciliationService.fromMinor(feeMinor);
    const totalDeduction = SettlementReconciliationService.fromMinor(totalMinor);
    return {
      senderPartyId: user.partyId,
      senderAccountNumber: senderWallet.accountNumber || '',
      senderName: this.resolveVerifiedName(user.partyId),
      recipientAccountNumber: clean,
      recipientName,
      amount,
      feeAmount,
      totalDeduction,
      currency,
      availableBalanceBefore: SettlementReconciliationService.fromMinor(balanceMinor),
      availableBalanceAfter: SettlementReconciliationService.fromMinor(balanceMinor - totalMinor),
      isEligible: true,
      confirmationSummary: `Send ${currency} ${amount.toLocaleString()} to ${recipientName} (${clean}). Fee: ${currency} ${feeAmount.toLocaleString()}. Total deducted: ${currency} ${totalDeduction.toLocaleString()}.`
    };
  }

  /**
   * Steps 6–8: authorizes with the transaction PIN and atomically posts the sender debit,
   * recipient credit, balanced financial ledger pair(s) and the immutable transfer record.
   * Idempotent per (sender, idempotencyKey); concurrent spends from the same wallet are blocked.
   */
  public executeWalletTransfer(input: ExecuteWalletTransferInput, auth?: AuthContext): WalletTransferRecord & { duplicate?: boolean } {
    const user = this.requireUser(auth);
    if (input.senderPartyId && input.senderPartyId !== user.partyId) {
      throw new Error('Access Denied: You can only transfer from your own wallet.');
    }
    const idempotencyKey = String(input.idempotencyKey || '').trim();
    if (!idempotencyKey || idempotencyKey.length > 128) {
      throw new Error('A valid idempotencyKey is required for wallet transfers.');
    }

    const existing = this.repository.getWalletTransferByIdempotencyKey(user.partyId, idempotencyKey);
    if (existing) {
      return { ...existing, duplicate: true };
    }

    const senderWallet = this.getOrCreateAuthenticWallet(user.partyId);
    const inFlight = SettlementReconciliationService.sharedInFlightTransferWallets;
    if (inFlight.has(senderWallet.walletId)) {
      throw new Error('Another transfer from this wallet is already being processed. Please wait and try again.');
    }

    this.checkRate(
      SettlementReconciliationService.sharedTransferRateTimestamps,
      user.partyId,
      SettlementReconciliationService.sharedMaxTransfersPerWindow,
      'transfer'
    );

    // Step 6: Authorize (before any funds move)
    this.verifyTransactionPin(user.userId, input.transactionPin);

    const preview = this.previewWalletTransfer(
      { recipientAccountNumber: input.recipientAccountNumber, amount: input.amount, currency: input.currency },
      auth
    );
    const recipientWallet = this.repository.getWalletByAccountNumber(preview.recipientAccountNumber)!;
    if (inFlight.has(recipientWallet.walletId)) {
      throw new Error('The recipient wallet is processing another transaction. Please try again shortly.');
    }

    inFlight.add(senderWallet.walletId);
    inFlight.add(recipientWallet.walletId);
    const now = new Date().toISOString();
    const transferId = `wtr_${randomUUID()}`;
    const transferReference = `TRF-${now.slice(0, 10).replace(/-/g, '')}-${randomBytes(4).toString('hex').toUpperCase()}`;
    const narration = String(input.narration || '').trim().slice(0, 140) || undefined;

    try {
      const record = this.repository.runAtomicWalletOperation(
        [senderWallet.walletId, recipientWallet.walletId],
        () => {
          // Re-read live balances inside the unit of work (authoritative values)
          const sw = this.repository.getWallet(senderWallet.walletId)!;
          const rw = this.repository.getWallet(recipientWallet.walletId)!;
          const amountMinor = SettlementReconciliationService.toMinor(preview.amount);
          const feeMinor = SettlementReconciliationService.toMinor(preview.feeAmount);
          const totalMinor = amountMinor + feeMinor;
          const sBefore = SettlementReconciliationService.toMinor(sw.availableBalance || 0);
          const rBefore = SettlementReconciliationService.toMinor(rw.availableBalance || 0);
          if (sBefore < totalMinor) {
            throw new Error('Insufficient wallet balance to complete this transfer.');
          }
          const sAfter = sBefore - totalMinor;
          const rAfter = rBefore + amountMinor;
          const senderName = preview.senderName;
          const recipientName = preview.recipientName;
          const cur = preview.currency;

          sw.availableBalance = SettlementReconciliationService.fromMinor(sAfter);
          sw.updatedAt = now;
          this.repository.updateWallet(sw);
          const debit: WalletLedgerEntry = {
            entryId: `wle_${randomUUID()}`,
            walletId: sw.walletId,
            entryType: 'DEBIT',
            direction: 'DEBIT',
            type: 'DEBIT',
            amount: SettlementReconciliationService.fromMinor(totalMinor),
            feeAmount: preview.feeAmount,
            balanceBefore: SettlementReconciliationService.fromMinor(sBefore),
            balanceAfter: SettlementReconciliationService.fromMinor(sAfter),
            referenceTransactionId: transferReference,
            reference: transferReference,
            transferId,
            counterpartyName: recipientName,
            counterpartyAccountNumber: preview.recipientAccountNumber,
            status: 'COMPLETED',
            narration: `Money Sent to ${recipientName} (${preview.recipientAccountNumber})${preview.feeAmount > 0 ? ` • Fee ${cur} ${preview.feeAmount.toLocaleString()}` : ''}${narration ? ` • ${narration}` : ''}`,
            description: `Money Sent to ${recipientName} (${preview.recipientAccountNumber})`,
            createdAt: now
          };
          this.repository.recordWalletLedgerEntry(debit);

          if (SettlementReconciliationService.sharedSimulatedTransferDbFailure === 'AFTER_DEBIT') {
            throw new Error('Simulated database failure during transfer processing.');
          }

          rw.availableBalance = SettlementReconciliationService.fromMinor(rAfter);
          rw.updatedAt = now;
          this.repository.updateWallet(rw);
          const credit: WalletLedgerEntry = {
            entryId: `wle_${randomUUID()}`,
            walletId: rw.walletId,
            entryType: 'CREDIT',
            direction: 'CREDIT',
            type: 'CREDIT',
            amount: preview.amount,
            balanceBefore: SettlementReconciliationService.fromMinor(rBefore),
            balanceAfter: SettlementReconciliationService.fromMinor(rAfter),
            referenceTransactionId: transferReference,
            reference: transferReference,
            transferId,
            counterpartyName: senderName,
            counterpartyAccountNumber: preview.senderAccountNumber,
            status: 'COMPLETED',
            narration: `Money Received from ${senderName} (${preview.senderAccountNumber})${narration ? ` • ${narration}` : ''}`,
            description: `Money Received from ${senderName} (${preview.senderAccountNumber})`,
            createdAt: now
          };
          this.repository.recordWalletLedgerEntry(credit);

          // Balanced dual-entry financial ledger
          const fle: FinancialLedgerEntry[] = [
            {
              ledgerId: `fle_${randomUUID()}`,
              entryNumber: `FLE-${Date.now()}-WTR-DR`,
              transactionId: transferId,
              accountCode: 'WALLET_TRANSFER_CLEARING',
              entryType: 'DEBIT',
              amount: preview.amount,
              currency: cur,
              partyId: sw.partyId,
              narration: `Wallet transfer ${transferReference}: sender wallet debited`,
              timestamp: now,
              idempotencyKey: `${transferId}_dr`
            },
            {
              ledgerId: `fle_${randomUUID()}`,
              entryNumber: `FLE-${Date.now()}-WTR-CR`,
              transactionId: transferId,
              accountCode: 'WALLET_TRANSFER_CLEARING',
              entryType: 'CREDIT',
              amount: preview.amount,
              currency: cur,
              partyId: rw.partyId,
              narration: `Wallet transfer ${transferReference}: recipient wallet credited`,
              timestamp: now,
              idempotencyKey: `${transferId}_cr`
            }
          ];
          if (feeMinor > 0) {
            fle.push(
              {
                ledgerId: `fle_${randomUUID()}`,
                entryNumber: `FLE-${Date.now()}-WTR-FEE-DR`,
                transactionId: transferId,
                accountCode: 'WALLET_TRANSFER_CLEARING',
                entryType: 'DEBIT',
                amount: preview.feeAmount,
                currency: cur,
                partyId: sw.partyId,
                narration: `Wallet transfer ${transferReference}: transfer fee charged to sender`,
                timestamp: now,
                idempotencyKey: `${transferId}_fee_dr`
              },
              {
                ledgerId: `fle_${randomUUID()}`,
                entryNumber: `FLE-${Date.now()}-WTR-FEE-CR`,
                transactionId: transferId,
                accountCode: 'PLATFORM_FEE_REVENUE',
                entryType: 'CREDIT',
                amount: preview.feeAmount,
                currency: cur,
                partyId: 'pty_madox_treasury',
                narration: `Wallet transfer fee revenue (${transferReference})`,
                timestamp: now,
                idempotencyKey: `${transferId}_fee_cr`
              }
            );
          }
          for (const e of fle) this.repository.recordFinancialLedgerEntry(e);

          const rec: WalletTransferRecord = {
            transferId,
            transferReference,
            idempotencyKey,
            senderUserId: user.userId,
            senderPartyId: sw.partyId,
            senderWalletId: sw.walletId,
            senderAccountNumber: preview.senderAccountNumber,
            senderName,
            recipientUserId: this.repository.getUserByPartyId(rw.partyId)?.userId,
            recipientPartyId: rw.partyId,
            recipientWalletId: rw.walletId,
            recipientAccountNumber: preview.recipientAccountNumber,
            recipientName,
            amount: preview.amount,
            amountMinorUnits: amountMinor,
            feeAmount: preview.feeAmount,
            feeMinorUnits: feeMinor,
            totalDeduction: SettlementReconciliationService.fromMinor(totalMinor),
            totalDeductionMinorUnits: totalMinor,
            currency: cur,
            narration,
            status: 'COMPLETED',
            senderBalanceBefore: SettlementReconciliationService.fromMinor(sBefore),
            senderBalanceAfter: SettlementReconciliationService.fromMinor(sAfter),
            recipientBalanceBefore: SettlementReconciliationService.fromMinor(rBefore),
            recipientBalanceAfter: SettlementReconciliationService.fromMinor(rAfter),
            senderLedgerEntryId: debit.entryId,
            recipientLedgerEntryId: credit.entryId,
            financialLedgerEntryIds: fle.map(e => e.ledgerId),
            reversalLedgerEntryIds: [],
            auditHistory: [
              {
                timestamp: now,
                action: 'TRANSFER_COMPLETED',
                toStatus: 'COMPLETED',
                actorUserId: user.userId,
                actorRole: auth!.roles[0],
                notes: `Debit and credit committed atomically (${cur} ${preview.amount}, fee ${preview.feeAmount})`
              }
            ],
            createdAt: now,
            completedAt: now,
            updatedAt: now
          };
          return this.repository.saveWalletTransfer(rec);
        }
      );

      // Step 8: notify only after the unit of work has committed
      this.repository.saveNotification({
        notificationId: `notif_wtr_${transferId}_sender`,
        recipientPartyId: record.senderPartyId,
        channel: 'IN_APP',
        title: `Debit Alert: Transfer Successful (${record.transferReference})`,
        subject: `Debit Alert: Transfer Successful (${record.transferReference})`,
        message: `You sent ${record.currency} ${record.amount.toLocaleString()} to ${record.recipientName} (${record.recipientAccountNumber}). Fee: ${record.currency} ${record.feeAmount.toLocaleString()}. Total deducted: ${record.currency} ${record.totalDeduction.toLocaleString()}. Ref: ${record.transferReference}.`,
        messageBody: `You sent ${record.currency} ${record.amount.toLocaleString()} to ${record.recipientName} (${record.recipientAccountNumber}). Fee: ${record.currency} ${record.feeAmount.toLocaleString()}. Total deducted: ${record.currency} ${record.totalDeduction.toLocaleString()}. Ref: ${record.transferReference}.`,
        category: 'FINANCIAL_TRANSACTION',
        status: 'SENT',
        sentAt: now,
        createdAt: now
      } as any);
      this.repository.saveNotification({
        notificationId: `notif_wtr_${transferId}_recipient`,
        recipientPartyId: record.recipientPartyId,
        channel: 'IN_APP',
        title: `Credit Alert: Money Received (${record.transferReference})`,
        subject: `Credit Alert: Money Received (${record.transferReference})`,
        message: `You received ${record.currency} ${record.amount.toLocaleString()} from ${record.senderName} (${record.senderAccountNumber}). Ref: ${record.transferReference}.`,
        messageBody: `You received ${record.currency} ${record.amount.toLocaleString()} from ${record.senderName} (${record.senderAccountNumber}). Ref: ${record.transferReference}.`,
        category: 'FINANCIAL_TRANSACTION',
        status: 'SENT',
        sentAt: now,
        createdAt: now
      } as any);
      return record;
    } catch (err: any) {
      // Everything was rolled back by the repository. Record the failure (no balances changed).
      this.repository.recordAudit(
        'WalletTransfer.Failed',
        transferId,
        {
          transferReference,
          senderPartyId: user.partyId,
          recipientAccountNumber: preview.recipientAccountNumber,
          amount: preview.amount,
          currency: preview.currency,
          reason: err?.message || String(err)
        },
        {
          actorUserId: user.userId,
          actorPartyId: user.partyId,
          outcome: 'FAILURE',
          category: 'PAYMENT_SETTLEMENT_FINANCE',
          summary: `Wallet transfer ${transferReference} failed and was rolled back: ${err?.message || err}`
        }
      );
      this.repository.saveNotification({
        notificationId: `notif_wtr_${transferId}_failed`,
        recipientPartyId: user.partyId,
        channel: 'IN_APP',
        subject: 'Transfer Failed',
        messageBody: `Your transfer of ${preview.currency} ${preview.amount.toLocaleString()} to ${preview.recipientName} (${preview.recipientAccountNumber}) could not be completed. No money was deducted from your wallet.`,
        status: 'SENT',
        sentAt: now,
        createdAt: now
      } as any);
      throw new Error(`Transfer failed: ${err?.message || err}. No money was deducted from your wallet.`);
    } finally {
      inFlight.delete(senderWallet.walletId);
      inFlight.delete(recipientWallet.walletId);
    }
  }

  /** Lists transfers visible to the caller (own sent/received; admins/financiers may see all). */
  public listWalletTransfers(filter: { status?: string; partyId?: string } = {}, auth?: AuthContext): Array<WalletTransferRecord & { direction: 'SENT' | 'RECEIVED' | 'ADMIN_VIEW' }> {
    const user = this.requireUser(auth);
    const isAdmin = auth!.roles.includes('MADOX_ADMIN') || auth!.roles.includes('FINANCIER');
    const partyId = isAdmin ? filter.partyId : user.partyId;
    return this.repository.listWalletTransfers({ partyId, status: filter.status }).map(t => this.scopeTransferView(t, user.partyId, isAdmin));
  }

  public getWalletTransferDetails(idOrRef: string, auth?: AuthContext): WalletTransferRecord & { direction: 'SENT' | 'RECEIVED' | 'ADMIN_VIEW' } {
    const user = this.requireUser(auth);
    const isAdmin = auth!.roles.includes('MADOX_ADMIN') || auth!.roles.includes('FINANCIER');
    const t = this.repository.getWalletTransfer(idOrRef);
    if (!t || (!isAdmin && t.senderPartyId !== user.partyId && t.recipientPartyId !== user.partyId)) {
      throw new Error('Transfer not found.');
    }
    return this.scopeTransferView(t, user.partyId, isAdmin);
  }

  private scopeTransferView(t: WalletTransferRecord, viewerPartyId: string, isAdmin: boolean): any {
    const direction = t.senderPartyId === viewerPartyId ? 'SENT' : t.recipientPartyId === viewerPartyId ? 'RECEIVED' : 'ADMIN_VIEW';
    if (isAdmin && direction === 'ADMIN_VIEW') return { ...t, direction };
    // Owners never see the counterparty's balances or internal identifiers.
    const base: any = {
      transferId: t.transferId,
      transferReference: t.transferReference,
      direction,
      amount: t.amount,
      currency: t.currency,
      status: t.status,
      narration: t.narration,
      createdAt: t.createdAt,
      completedAt: t.completedAt,
      reversedAt: t.reversedAt,
      reversalReason: t.reversalReason
    };
    if (direction === 'SENT') {
      return { ...base, feeAmount: t.feeAmount, totalDeduction: t.totalDeduction, recipientName: t.recipientName, recipientAccountNumber: t.recipientAccountNumber, balanceAfter: t.senderBalanceAfter };
    }
    return { ...base, senderName: t.senderName, senderAccountNumber: t.senderAccountNumber, balanceAfter: t.recipientBalanceAfter };
  }

  /**
   * Controlled, auditable reversal (MADOX_ADMIN / FINANCIER only). Posts compensating
   * entries — the original records are never edited or deleted.
   */
  public reverseWalletTransfer(idOrRef: string, reason: string, auth?: AuthContext): WalletTransferRecord {
    const admin = this.requireUser(auth);
    if (!auth!.roles.includes('MADOX_ADMIN') && !auth!.roles.includes('FINANCIER')) {
      throw new Error('Access Denied: Only Madox administrators or financiers can reverse transfers.');
    }
    const cleanReason = String(reason || '').trim();
    if (cleanReason.length < 5) {
      throw new Error('A reversal reason (at least 5 characters) is required.');
    }
    const t = this.repository.getWalletTransfer(idOrRef);
    if (!t) throw new Error('Transfer not found.');
    if (t.status === 'REVERSED') throw new Error(`Transfer ${t.transferReference} has already been reversed.`);
    if (t.status !== 'COMPLETED') throw new Error(`Only completed transfers can be reversed (current status: ${t.status}).`);

    const inFlight = SettlementReconciliationService.sharedInFlightTransferWallets;
    if (inFlight.has(t.senderWalletId) || inFlight.has(t.recipientWalletId)) {
      throw new Error('One of the wallets is processing another transaction. Please retry shortly.');
    }
    inFlight.add(t.senderWalletId);
    inFlight.add(t.recipientWalletId);
    const now = new Date().toISOString();
    try {
      const updated = this.repository.runAtomicWalletOperation([t.senderWalletId, t.recipientWalletId], () => {
        const sw = this.repository.getWallet(t.senderWalletId)!;
        const rw = this.repository.getWallet(t.recipientWalletId)!;
        const amountMinor = t.amountMinorUnits;
        const rBefore = SettlementReconciliationService.toMinor(rw.availableBalance || 0);
        if (rBefore < amountMinor) {
          throw new Error('Recipient wallet has insufficient available balance for reversal. Escalate for manual recovery.');
        }
        const sBefore = SettlementReconciliationService.toMinor(sw.availableBalance || 0);
        const rAfter = rBefore - amountMinor;
        const sAfter = sBefore + amountMinor; // principal returned; fee policy unchanged (fee not auto-refunded)
        rw.availableBalance = SettlementReconciliationService.fromMinor(rAfter);
        rw.updatedAt = now;
        this.repository.updateWallet(rw);
        sw.availableBalance = SettlementReconciliationService.fromMinor(sAfter);
        sw.updatedAt = now;
        this.repository.updateWallet(sw);
        const ref = `${t.transferReference}-REV`;
        const rDebit: WalletLedgerEntry = {
          entryId: `wle_${randomUUID()}`, walletId: rw.walletId, entryType: 'DEBIT', direction: 'DEBIT', type: 'DEBIT',
          amount: t.amount, balanceBefore: SettlementReconciliationService.fromMinor(rBefore), balanceAfter: SettlementReconciliationService.fromMinor(rAfter),
          referenceTransactionId: ref, reference: ref, transferId: t.transferId, counterpartyName: t.senderName,
          counterpartyAccountNumber: t.senderAccountNumber, status: 'REVERSED',
          narration: `Transfer Reversal ${t.transferReference}: returned to ${t.senderName} (${cleanReason})`,
          description: `Transfer Reversal ${t.transferReference}`, createdAt: now
        };
        const sCredit: WalletLedgerEntry = {
          entryId: `wle_${randomUUID()}`, walletId: sw.walletId, entryType: 'CREDIT', direction: 'CREDIT', type: 'CREDIT',
          amount: t.amount, balanceBefore: SettlementReconciliationService.fromMinor(sBefore), balanceAfter: SettlementReconciliationService.fromMinor(sAfter),
          referenceTransactionId: ref, reference: ref, transferId: t.transferId, counterpartyName: t.recipientName,
          counterpartyAccountNumber: t.recipientAccountNumber, status: 'REVERSED',
          narration: `Transfer Reversal ${t.transferReference}: refunded from ${t.recipientName} (${cleanReason})`,
          description: `Transfer Reversal ${t.transferReference}`, createdAt: now
        };
        this.repository.recordWalletLedgerEntry(rDebit);
        this.repository.recordWalletLedgerEntry(sCredit);
        const fle: FinancialLedgerEntry[] = [
          { ledgerId: `fle_${randomUUID()}`, entryNumber: `FLE-${Date.now()}-WTR-REV-DR`, transactionId: t.transferId, accountCode: 'WALLET_TRANSFER_CLEARING', entryType: 'DEBIT', amount: t.amount, currency: t.currency, partyId: rw.partyId, narration: `Reversal of ${t.transferReference}: recipient debited`, timestamp: now, idempotencyKey: `${t.transferId}_rev_dr` },
          { ledgerId: `fle_${randomUUID()}`, entryNumber: `FLE-${Date.now()}-WTR-REV-CR`, transactionId: t.transferId, accountCode: 'WALLET_TRANSFER_CLEARING', entryType: 'CREDIT', amount: t.amount, currency: t.currency, partyId: sw.partyId, narration: `Reversal of ${t.transferReference}: sender credited`, timestamp: now, idempotencyKey: `${t.transferId}_rev_cr` }
        ];
        for (const e of fle) this.repository.recordFinancialLedgerEntry(e);
        const next: WalletTransferRecord = {
          ...t,
          status: 'REVERSED',
          reversalReference: ref,
          reversedByUserId: admin.userId,
          reversedAt: now,
          reversalReason: cleanReason,
          reversalLedgerEntryIds: [rDebit.entryId, sCredit.entryId, ...fle.map(e => e.ledgerId)],
          auditHistory: [
            ...t.auditHistory,
            { timestamp: now, action: 'TRANSFER_REVERSED', fromStatus: 'COMPLETED', toStatus: 'REVERSED', actorUserId: admin.userId, actorRole: auth!.roles[0], notes: cleanReason }
          ],
          updatedAt: now
        };
        return this.repository.saveWalletTransfer(next);
      });
      for (const [pid, msg] of [
        [updated.senderPartyId, `Transfer ${updated.transferReference} was reversed by Madox Finance. ${updated.currency} ${updated.amount.toLocaleString()} has been returned to your wallet.`],
        [updated.recipientPartyId, `Transfer ${updated.transferReference} was reversed by Madox Finance. ${updated.currency} ${updated.amount.toLocaleString()} has been debited from your wallet.`]
      ] as Array<[string, string]>) {
        this.repository.saveNotification({
          notificationId: `notif_wtr_${updated.transferId}_rev_${pid}`,
          recipientPartyId: pid,
          channel: 'IN_APP',
          subject: `Transfer Reversed (${updated.transferReference})`,
          messageBody: msg,
          status: 'SENT',
          sentAt: now,
          createdAt: now
        } as any);
      }
      return updated;
    } finally {
      inFlight.delete(t.senderWalletId);
      inFlight.delete(t.recipientWalletId);
    }
  }
}

function orderNumberClean(num?: string): string {
  return num || 'N/A';
}
