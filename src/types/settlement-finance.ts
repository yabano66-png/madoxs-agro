/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 29 — Fees, Commissions, Settlement & Reconciliation Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Defines authoritative domain types for:
 * 1. Configurable Fee Engine (fixed, percentage, combined, multi-tier precedence)
 * 2. Commission Agreements & Calculations (platform, aggregators, brokers)
 * 3. Settlement Obligations & Multi-Party Clearing Life-Cycle
 * 4. Authoritative Financial Ledger (dual-entry balanced ledger entries)
 * 5. Multi-Source Reconciliation Discrepancies & Resolutions
 */

import type { SettlementAccount } from './entities.ts';
import type { PaymentDiscrepancyType } from './payment.ts';

// ============================================================
// 1. FEE ENGINE TYPES
// ============================================================

export type FeeScope =
  | 'PLATFORM_DEFAULT'
  | 'ORGANIZATION'
  | 'PROJECT'
  | 'OPERATIONAL_CONTEXT';

export type FeeTransactionType =
  | 'MARKETPLACE_ORDER'
  | 'PROCUREMENT_TICKET'
  | 'WALLET_TOPUP'
  | 'LOGISTICS_FEE'
  | 'INPUT_PURCHASE'
  | 'WITHDRAWAL'
  | 'WALLET_TRANSFER';

export type FeeStructureType =
  | 'FIXED'
  | 'PERCENTAGE'
  | 'COMBINED';

export interface FeeRule {
  ruleId: string;
  ruleCode: string;
  name: string;
  description?: string;
  scope: FeeScope;
  organizationId?: string;
  projectId?: string;
  transactionType: FeeTransactionType;
  feeType: FeeStructureType;
  percentageRate: number; // e.g. 2.5 for 2.5%
  fixedAmount: number;    // e.g. 100 for NGN 100
  minFee?: number;
  maxFee?: number;        // Cap
  currency: string;
  effectiveFrom: string;  // ISO timestamp
  effectiveTo?: string;    // ISO timestamp (undefined = perpetual)
  version: number;
  isActive: boolean;
  isExempt?: boolean;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface FeeCalculationLineage {
  ruleId: string;
  ruleCode: string;
  ruleVersion: number;
  scopeApplied: FeeScope;
  baseAmount: number;
  percentageRate: number;
  fixedComponent: number;
  uncappedFee: number;
  minApplied?: number;
  capApplied?: number;
  finalFee: number;
  currency: string;
  roundingMethod: 'HALF_UP_2DP';
  effectiveDate: string;
  isExempt: boolean;
  overrideApplied?: boolean;
  overrideReason?: string;
}

export interface FeeCalculationResult {
  calculationId: string;
  ruleId: string;
  ruleVersion: number;
  transactionType: FeeTransactionType;
  calculationBaseAmount: number;
  rateApplied: number;
  fixedApplied: number;
  calculatedFee: number;
  currency: string;
  roundingMethod: 'HALF_UP_2DP';
  isExempt: boolean;
  overrideReason?: string;
  overriddenByUserId?: string;
  effectiveDate: string;
  lineage: FeeCalculationLineage;
}

// ============================================================
// 2. COMMISSION ENGINE TYPES
// ============================================================

export type CommissionRecipientRole =
  | 'PLATFORM_TREASURY'
  | 'AGGREGATOR'
  | 'COOPERATIVE'
  | 'BROKER'
  | 'LOGISTICS_PARTNER';

export interface CommissionRule {
  commissionRuleId: string;
  ruleCode: string;
  name: string;
  recipientPartyId: string;
  recipientRole: CommissionRecipientRole;
  transactionType: FeeTransactionType;
  vendorPartyId?: string;       // Specific vendor agreement
  organizationId?: string;
  percentageRate: number;       // e.g. 3.0 for 3%
  fixedAmount: number;
  minCommission?: number;
  maxCommission?: number;       // Cap
  currency: string;
  effectiveFrom: string;
  effectiveTo?: string;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CommissionCalculationResult {
  commissionId: string;
  ruleId: string;
  recipientPartyId: string;
  recipientRole: CommissionRecipientRole;
  baseAmount: number;
  rateApplied: number;
  fixedApplied: number;
  amount: number;
  currency: string;
  status: 'CALCULATED' | 'ACCRUED' | 'SETTLED' | 'REVERSED';
  sourceTransactionId: string;
  sourceTransactionType: 'ORDER' | 'PROCUREMENT_TICKET';
  calculatedAt: string;
  reversalReason?: string;
}

// ============================================================
// 3. SETTLEMENT OBLIGATION & CLEARING TYPES
// ============================================================

export type SettlementStatus =
  | 'CALCULATED'
  | 'APPROVED'
  | 'RECORDED_IN_LEDGER'
  | 'PAYOUT_INITIATED'
  | 'PAYOUT_CONFIRMED'
  | 'FAILED'
  | 'UNDER_INVESTIGATION'
  | 'REVERSED';

export interface SettlementObligation {
  settlementId: string;
  settlementReference: string;
  sourceType: 'MARKETPLACE_ORDER' | 'PROCUREMENT_TICKET' | 'LOGISTICS_TRIP';
  sourceId: string;             // orderId or procurementTicketId
  orderNumber?: string;
  payerPartyId: string;          // Buyer / counterparty who paid
  beneficiaryPartyId: string;    // Vendor / Farmer receiving net settlement
  beneficiaryName?: string;
  beneficiarySettlementAccount?: SettlementAccount;
  grossAmount: number;
  platformFee: number;
  commissionAmount: number;
  providerFee: number;
  deductionsTotal: number;       // Loan recovery, penalty, damage adjustment
  netPayableAmount: number;      // grossAmount - platformFee - commission - providerFee - deductions
  currency: string;
  status: SettlementStatus;
  calculationBreakdown: {
    feeCalculations: FeeCalculationResult[];
    commissionCalculations: CommissionCalculationResult[];
    deductions: Array<{
      category: string;
      amount: number;
      description: string;
      recipientPartyId?: string;
    }>;
  };
  approvedByUserId?: string;
  approvedAt?: string;
  approvalNotes?: string;
  payoutTransactionId?: string;
  payoutProvider?: string;       // e.g. 'SUDO_AFRICA' or 'MADOX_SANDBOX'
  payoutReference?: string;
  payoutInitiatedAt?: string;
  payoutConfirmedAt?: string;
  payoutError?: string;
  ledgerEntryIds: string[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// 4. FINANCIAL LEDGER TYPES
// ============================================================

export type FinancialAccountCode =
  | 'ACCOUNTS_RECEIVABLE_ESCROW'
  | 'PLATFORM_FEE_REVENUE'
  | 'COMMISSION_EXPENSE'
  | 'COMMISSION_REVENUE'
  | 'PROVIDER_FEE_EXPENSE'
  | 'VENDOR_SETTLEMENT_PAYABLE'
  | 'FARMER_PAYOUT_PAYABLE'
  | 'SETTLEMENT_DISBURSEMENT'
  | 'REFUND_EXPENSE'
  | 'WALLET_TRANSFER_CLEARING';

export interface FinancialLedgerEntry {
  ledgerId: string;
  entryNumber: string;
  settlementId?: string;
  orderId?: string;
  transactionId?: string;
  accountCode: FinancialAccountCode;
  entryType: 'DEBIT' | 'CREDIT';
  amount: number;
  currency: string;
  partyId?: string;
  narration: string;
  timestamp: string;
  idempotencyKey?: string;
  blockHash?: string;
}

// ============================================================
// 5. RECONCILIATION DISCREPANCY TYPES
// ============================================================

export type FinancialDiscrepancyType =
  | PaymentDiscrepancyType
  | 'FEE_MISMATCH'
  | 'COMMISSION_MISMATCH'
  | 'SETTLEMENT_MISMATCH'
  | 'REFUND_MISMATCH'
  | 'PAYOUT_DISCREPANCY'
  | 'UNRESOLVED_PROVIDER_DATA'
  | 'MISSING_INTERNAL_TRANSACTION'
  | 'LEDGER_UNBALANCED';

export type DiscrepancySourceCategory =
  | 'PAYMENT_VS_PROVIDER'
  | 'ORDER_VS_SETTLEMENT'
  | 'FEE_CALCULATION'
  | 'COMMISSION_CALCULATION'
  | 'PAYOUT_DISCREPANCY'
  | 'LEDGER_UNBALANCED';

export interface FinancialDiscrepancy {
  discrepancyId: string;
  discrepancyCode: string;
  sourceCategory: DiscrepancySourceCategory;
  discrepancyType: FinancialDiscrepancyType;
  expectedValue: number | string;
  actualValue: number | string;
  difference?: number;
  currency?: string;
  entityReference: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'OPEN' | 'UNDER_INVESTIGATION' | 'AWAITING_INFO' | 'RESOLVED' | 'REJECTED';
  investigationNotes?: string;
  resolvedByUserId?: string;
  detectedAt: string;
  resolvedAt?: string;
}

// ============================================================
// 6. REPORTING & SUMMARY TYPES
// ============================================================

export interface FinancialSummaryReport {
  totalGrossVolume: number;
  totalPlatformFees: number;
  totalCommissions: number;
  totalProviderFees: number;
  totalNetSettled: number;
  totalPendingSettlement: number;
  totalRefunded: number;
  activeDiscrepanciesCount: number;
  currency: string;
}

// ============================================================
// 7. SUPPLIER / PAYEE EARNINGS & CONTROLLED WITHDRAWAL TYPES
// ============================================================

export type WithdrawalStatus =
  | 'REQUESTED_RESERVED'
  | 'APPROVED'
  | 'PAYOUT_INITIATED'
  | 'PENDING_RECONCILIATION'
  | 'PAID'
  | 'REVERSED'
  | 'REJECTED_RELEASED'
  | 'FAILED_RELEASED'
  | 'CANCELLED_RELEASED';

export interface WithdrawalAuditTransition {
  timestamp: string;
  action: string;
  fromStatus?: string;
  toStatus: WithdrawalStatus;
  actorUserId: string;
  actorRole?: string;
  notes?: string;
}

export interface MaskedPayoutDestination extends SettlementAccount {
  destinationId: string;
  maskedAccountNumber: string;
  bankName?: string;
  verifiedAt?: string;
}

export interface WithdrawalRequest {
  withdrawalId: string;
  withdrawalReference: string;
  partyId: string;
  partyName: string;
  organizationId?: string;
  projectId?: string;
  requestedByUserId: string;
  amount: number;
  feeAmount: number;
  netPayoutAmount: number;
  currency: string;
  destinationAccount: SettlementAccount;
  maskedDestinationAccountNumber?: string;
  status: WithdrawalStatus;
  idempotencyKey: string;
  approvedByUserId?: string;
  approvedAt?: string;
  approvalNotes?: string;
  rejectedByUserId?: string;
  rejectedAt?: string;
  rejectionReason?: string;
  payoutProvider?: string;
  payoutTransactionId?: string;
  payoutReference?: string;
  payoutInitiatedAt?: string;
  payoutConfirmedAt?: string;
  failureReason?: string;
  reconciliationDiscrepancyId?: string;
  reconciledByUserId?: string;
  reconciledAt?: string;
  reconciliationNotes?: string;
  reversedByUserId?: string;
  reversedAt?: string;
  reversalReason?: string;
  webhookProcessedKeys?: string[];
  walletDebitEntryId: string;
  walletReleaseEntryId?: string;
  walletReversalEntryId?: string;
  financialLedgerEntryIds: string[];
  reversalLedgerEntryIds?: string[];
  auditHistory?: WithdrawalAuditTransition[];
  createdAt: string;
  updatedAt: string;
}

export interface EarningsAdjustmentReference {
  referenceId: string;
  sourceId: string;
  category: string;
  amount: number;
  description: string;
  createdAt: string;
}

export interface IneligibleOrderExplanation {
  orderId: string;
  orderNumber: string;
  grossAmount: number;
  paymentStatus: string;
  fulfillmentStatus: string;
  reason: string;
}

export interface SettlementBreakdownItem {
  settlementId: string;
  settlementReference: string;
  sourceId: string;
  orderNumber?: string;
  grossAmount: number;
  platformFee: number;
  commissionAmount: number;
  providerFee: number;
  deductionsTotal: number;
  netPayableAmount: number;
  status: SettlementStatus;
  isWithdrawable: boolean;
  eligibilityReason: string;
}

export interface PayeeEarningsSummary {
  partyId: string;
  partyName?: string;
  currency: string;
  /** Liquid balance in wallet ready for withdrawal (from verified funding or wallet-credited settlements). */
  availableWalletBalance: number;
  /** Funds atomically reserved for in-flight withdrawal requests. */
  reservedWithdrawalBalance: number;
  /** Escrow-locked balance committed to active orders/tickets. */
  escrowLockedBalance: number;
  /** Calculated settlement obligations or delivered orders not yet approved/credited (NOT withdrawable). */
  pendingSettlementBalance: number;
  /** Approved settlement obligations awaiting direct payout or wallet credit. */
  approvedUnpaidSettlementBalance: number;
  /** Historical total of confirmed settlement payouts and paid withdrawals. */
  totalDisbursedAmount: number;
  /** Gross order & commodity ticket value attributable to this payee. */
  grossOrderAndTicketVolume: number;
  /** Total platform fees deducted from payee settlements. */
  totalPlatformFeesDeducted: number;
  /** Total intermediary commissions deducted from payee settlements. */
  totalCommissionsDeducted: number;
  /** Total payment provider fees deducted from payee settlements. */
  totalProviderFeesDeducted: number;
  /** Total refunds, debit adjustments, and other authorized deductions. */
  totalRefundsAndAdjustmentsDeducted: number;
  /** Net payable earnings calculated across all payee settlement obligations. */
  netPayableEarnings: number;
  /** Total amount of completed (PAID) withdrawal payouts. */
  completedWithdrawalsTotal: number;
  /** Total amount of failed, rejected, or cancelled withdrawal requests. */
  failedOrRejectedWithdrawalsTotal: number;
  /** Total amount of returned/reversed withdrawal payouts after PAID. */
  reversedWithdrawalsTotal: number;
  /** Total amount held in PAYOUT_INITIATED / PENDING_RECONCILIATION awaiting provider verification. */
  pendingReconciliationWithdrawalsTotal: number;
  /** Traceable itemized adjustments, refunds, and deductions. */
  adjustmentsBreakdown: EarningsAdjustmentReference[];
  /** Orders belonging to this payee that are not yet withdrawable and why. */
  ineligibleOrdersBreakdown: IneligibleOrderExplanation[];
  /** Itemized settlement obligations with calculation breakdown. */
  settlementObligationsBreakdown: SettlementBreakdownItem[];
  isWalletFrozen: boolean;
  hasVerifiedSettlementAccount: boolean;
  settlementAccount?: SettlementAccount;
  savedPayoutDestinations?: MaskedPayoutDestination[];
}

// ============================================================
// 8. WALLET-TO-WALLET TRANSFER TYPES
// ============================================================

export type WalletTransferStatus =
  | 'PENDING'
  | 'COMPLETED'
  | 'FAILED'
  | 'REVERSED';

export interface WalletTransferAuditTransition {
  timestamp: string;
  action: string;
  fromStatus?: string;
  toStatus: WalletTransferStatus;
  actorUserId: string;
  actorRole?: string;
  notes?: string;
}

export interface WalletTransferRecord {
  transferId: string;
  transferReference: string;
  idempotencyKey: string;
  senderUserId: string;
  senderPartyId: string;
  senderWalletId: string;
  senderAccountNumber: string;
  senderName: string;
  recipientUserId?: string;
  recipientPartyId: string;
  recipientWalletId: string;
  recipientAccountNumber: string;
  recipientName: string;
  amount: number;
  amountMinorUnits: number;
  feeAmount: number;
  feeMinorUnits: number;
  totalDeduction: number;
  totalDeductionMinorUnits: number;
  currency: string;
  narration?: string;
  status: WalletTransferStatus;
  senderBalanceBefore: number;
  senderBalanceAfter: number;
  recipientBalanceBefore: number;
  recipientBalanceAfter: number;
  senderLedgerEntryId: string;
  recipientLedgerEntryId: string;
  financialLedgerEntryIds: string[];
  reversalReference?: string;
  reversalLedgerEntryIds?: string[];
  reversedByUserId?: string;
  reversedAt?: string;
  reversalReason?: string;
  failureReason?: string;
  auditHistory: WalletTransferAuditTransition[];
  createdAt: string;
  completedAt?: string;
  updatedAt: string;
}

export interface WalletRecipientLookupResult {
  accountNumber: string;
  verifiedAccountName: string;
  currency: string;
  isEligible: boolean;
}

export interface WalletTransferPreviewResult {
  senderPartyId: string;
  senderAccountNumber: string;
  senderName: string;
  recipientAccountNumber: string;
  recipientName: string;
  amount: number;
  feeAmount: number;
  totalDeduction: number;
  currency: string;
  availableBalanceBefore: number;
  availableBalanceAfter: number;
  isEligible: boolean;
  confirmationSummary: string;
}

export interface ExecuteWalletTransferInput {
  senderPartyId?: string;
  recipientAccountNumber: string;
  amount: number;
  currency?: string;
  narration?: string;
  transactionPin: string;
  idempotencyKey: string;
}



