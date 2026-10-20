/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 30 — Finance Panel Types & Models
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Defines authoritative domain models for:
 * 1. Financial Dashboard Metrics (KPIs, time series, traceable data sources)
 * 2. Searchable Transaction Register & Life-Cycle Timeline
 * 3. Trial Balance & Chart of Accounts Classification
 * 4. Revenue & Expense Statements
 * 5. Financial Adjustments Workflow (Maker-Checker, corrective ledger postings)
 * 6. Financial Reporting & Scoped Exports
 */

import type { FinancialAccountCode, SettlementStatus } from './settlement-finance.ts';

// ============================================================
// 1. DASHBOARD METRICS & KPI DEFINITIONS
// ============================================================

export type MetricValueType = 'GROSS' | 'NET' | 'COUNT' | 'BALANCE' | 'OBLIGATION';

export interface MetricDefinition {
  metricKey: string;
  label: string;
  definition: string;
  dataSource: string;
  metricType: MetricValueType;
  currencyDependent: boolean;
}

export interface FinancialTimeSeriesPoint {
  date: string;
  gmv: number;
  collections: number;
  platformRevenue: number;
  settledPayable: number;
  providerFees: number;
}

export interface FinancialDashboardMetrics {
  reportingPeriod: string;
  currency: string;
  organizationId?: string;
  projectId?: string;
  
  // Volume & Collections
  totalTransactionVolume: number;        // GMV across marketplace & procurement
  confirmedPaymentsReceived: number;     // Gross confirmed collections into escrow
  pendingPaymentsVolume: number;         // Payments currently pending confirmation
  pendingPaymentsCount: number;
  failedPaymentsVolume: number;          // Payments that failed or cancelled
  failedPaymentsCount: number;
  refundTotals: number;                  // Settled refunds returned to buyers
  refundCount: number;

  // Revenue & Expenses
  platformFees: number;                  // Policy fees earned by platform
  commissions: number;                   // Platform treasury commission share
  totalPlatformRevenue: number;          // Fees + Commissions
  confirmedProviderFees: number;         // Sudo Africa / payment gateway costs
  netPlatformContribution: number;       // totalPlatformRevenue - confirmedProviderFees - refundTotals

  // Obligations & Disbursals
  outstandingSettlementObligations: number; // Sum of unreleased net payable to vendors
  approvedUnpaidSettlements: number;        // Approved settlements awaiting transfer execution
  confirmedPayouts: number;                 // Sum of settled funds transferred to vendor banks
  walletLiabilities: number;                // Aggregate user funds held in digital wallets

  // Audit & Ledger Health
  activeDiscrepanciesCount: number;         // Unresolved reconciliation exceptions
  ledgerBalanceStatus: 'BALANCED' | 'UNBALANCED';
  ledgerTotalDebits: number;
  ledgerTotalCredits: number;

  // Trends & Metadata
  timeSeries: FinancialTimeSeriesPoint[];
  metricDefinitions: Record<string, MetricDefinition>;
}

// ============================================================
// 2. FINANCIAL TRANSACTION REGISTER & TIMELINE
// ============================================================

export type FinanceTransactionType =
  | 'ORDER_PAYMENT'
  | 'WALLET_TOPUP'
  | 'SETTLEMENT_PAYOUT'
  | 'REFUND'
  | 'FEE_CHARGE'
  | 'MANUAL_ADJUSTMENT';

export type FinancePaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'FAILED'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export interface FinancialTransactionTimelineEvent {
  eventId: string;
  timestamp: string;
  eventType: string;
  title: string;
  description: string;
  actorRole?: string;
  actorUserId?: string;
  metadata?: Record<string, unknown>;
}

export interface FinancialTransactionRecord {
  transactionId: string;
  internalReference: string;
  orderId?: string;
  orderNumber?: string;
  organizationId?: string;
  organizationName?: string;
  projectId?: string;
  projectName?: string;
  payerPartyId?: string;
  payerName?: string;
  beneficiaryPartyId?: string;
  beneficiaryName?: string;
  transactionType: FinanceTransactionType;
  amount: number;
  currency: string;
  paymentStatus: FinancePaymentStatus;
  platformFee: number;
  commissionAmount: number;
  providerFee: number;
  netSettlementAmount: number;
  refundStatus: 'NONE' | 'PARTIAL' | 'FULL';
  settlementStatus: 'UNSETTLED' | SettlementStatus;
  provider: string;
  providerReference?: string;           // Masked if user lacks superadmin permissions
  createdAt: string;
  completedAt?: string;
  timeline: FinancialTransactionTimelineEvent[];
}

export interface PaginatedTransactionsResult {
  items: FinancialTransactionRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// ============================================================
// 3. TRIAL BALANCE & CHART OF ACCOUNTS
// ============================================================

export type AccountClassification =
  | 'ASSET'
  | 'LIABILITY'
  | 'EQUITY'
  | 'REVENUE'
  | 'EXPENSE';

export interface TrialBalanceAccountSummary {
  accountCode: string;
  accountName: string;
  classification: AccountClassification;
  normalBalance: 'DEBIT' | 'CREDIT';
  debitTotal: number;
  creditTotal: number;
  netBalance: number;
}

export interface TrialBalanceReport {
  asOfDate: string;
  currency: string;
  organizationId?: string;
  accounts: TrialBalanceAccountSummary[];
  totalDebits: number;
  totalCredits: number;
  isBalanced: boolean;
  variance: number;
}

// ============================================================
// 4. REVENUE & EXPENSE REPORT
// ============================================================

export interface RevenueExpenseStatement {
  reportingPeriod: string;
  currency: string;
  organizationId?: string;
  projectId?: string;
  grossTransactionVolume: number;
  confirmedCollections: number;
  revenue: {
    platformFees: number;
    commissions: number;
    totalRecognizedRevenue: number;
  };
  expenses: {
    providerCosts: number;
    refundsIncurred: number;
    adjustmentsExpense: number;
    totalDirectExpenses: number;
  };
  netPlatformContribution: number;
  outstandingVendorObligations: number;
  generatedAt: string;
}

// ============================================================
// 5. FINANCIAL ADJUSTMENTS (MAKER-CHECKER)
// ============================================================

export type AdjustmentType =
  | 'FEE_REBATE'
  | 'GOODWILL_CREDIT'
  | 'PENALTY_LEVY'
  | 'LEDGER_CORRECTION'
  | 'WRITE_OFF';

export type AdjustmentStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED';

export interface FinancialAdjustment {
  adjustmentId: string;
  adjustmentReference: string;
  relatedEntityType: 'ORDER' | 'SETTLEMENT' | 'WALLET' | 'GENERAL_LEDGER';
  relatedEntityId: string;
  adjustmentType: AdjustmentType;
  direction: 'DEBIT' | 'CREDIT';
  targetAccount: FinancialAccountCode | 'OPERATING_EXPENSE' | 'MANUAL_ADJUSTMENT_CLEARING';
  balancingAccount: FinancialAccountCode | 'MANUAL_ADJUSTMENT_CLEARING';
  amount: number;
  currency: string;
  reason: string;
  supportingDocUrl?: string;
  status: AdjustmentStatus;
  requestedByUserId: string;
  requestedByUserEmail?: string;
  requestedAt: string;
  approvedByUserId?: string;
  approvedByUserEmail?: string;
  approvedAt?: string;
  rejectionReason?: string;
  ledgerEntryIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateAdjustmentInput {
  relatedEntityType: 'ORDER' | 'SETTLEMENT' | 'WALLET' | 'GENERAL_LEDGER';
  relatedEntityId: string;
  adjustmentType: AdjustmentType;
  direction: 'DEBIT' | 'CREDIT';
  targetAccount: FinancialAccountCode | 'OPERATING_EXPENSE' | 'MANUAL_ADJUSTMENT_CLEARING';
  amount: number;
  currency?: string;
  reason: string;
  supportingDocUrl?: string;
}

// ============================================================
// 6. FILTERS & EXPORT PARAMS
// ============================================================

export interface FinanceFilterParams {
  startDate?: string;
  endDate?: string;
  currency?: string;
  organizationId?: string;
  projectId?: string;
  transactionType?: FinanceTransactionType;
  paymentStatus?: FinancePaymentStatus;
  settlementStatus?: string;
  searchQuery?: string;
  page?: number;
  pageSize?: number;
}

export type ExportFormat = 'JSON' | 'CSV';

export type ExportReportType =
  | 'TRANSACTIONS'
  | 'COLLECTIONS'
  | 'FEES_COMMISSIONS'
  | 'SETTLEMENTS'
  | 'PAYOUTS'
  | 'DISCREPANCIES'
  | 'REVENUE_EXPENSE'
  | 'TRIAL_BALANCE';
