/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 30 — Central Finance Panel Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements the authoritative financial management workspace:
 * 1. Financial Dashboard Metrics (strict distinction: Gross vs Net vs Fees vs Obligations)
 * 2. Searchable Transaction Register & Life-Cycle Timeline
 * 3. Trial Balance & Chart of Accounts Verification
 * 4. Revenue & Expense Statements
 * 5. Financial Adjustments Workflow (Maker-Checker, corrective ledger entries)
 * 6. Financial Reporting & Scoped Exports (JSON, CSV)
 * 7. In-App Notifications with Deduplication
 */

import { randomUUID } from 'node:crypto';
import type { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { ActionCode, ResourceCode } from '../types/authorization.ts';
import type {
  FinancialAccountCode,
  FinancialLedgerEntry,
  SettlementObligation
} from '../types/settlement-finance.ts';
import type {
  FinancialDashboardMetrics,
  FinancialTimeSeriesPoint,
  MetricDefinition,
  FinancialTransactionRecord,
  FinancialTransactionTimelineEvent,
  PaginatedTransactionsResult,
  TrialBalanceReport,
  TrialBalanceAccountSummary,
  RevenueExpenseStatement,
  FinancialAdjustment,
  CreateAdjustmentInput,
  FinanceFilterParams,
  ExportReportType,
  ExportFormat
} from '../types/finance-panel.ts';
import type { NotificationRecord } from '../types/entities.ts';

export class FinancePanelService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // ============================================================
  // AUTHORIZATION HELPER
  // ============================================================

  private checkPermission(
    auth: AuthContext | undefined,
    action: ActionCode,
    resource: ResourceCode = 'finance',
    targetPartyId?: string
  ): void {
    if (!auth) return;
    const effectiveTargetPartyId = targetPartyId || auth.party?.partyId || auth.user?.partyId;
    const roles = auth.roles || (auth.user && auth.user.roles) || [];
    this.authService.enforce(
      {
        userId: auth.user.userId,
        partyId: effectiveTargetPartyId,
        roles: roles,
        organizationId: auth.organization?.organizationId || (auth.user as any).organizationId
      },
      action,
      resource,
      { targetPartyId: effectiveTargetPartyId }
    );
  }

  private isSuperAdminOrFinancier(auth: AuthContext | undefined): boolean {
    if (!auth) return false;
    const roles = auth.roles || (auth.user && auth.user.roles) || [];
    return roles.includes('MADOX_ADMIN') || roles.includes('FINANCIER');
  }

  // ============================================================
  // 1. FINANCIAL DASHBOARD METRICS
  // ============================================================

  public getFinanceDashboardMetrics(
    filters: FinanceFilterParams = {},
    auth?: AuthContext
  ): FinancialDashboardMetrics {
    this.checkPermission(auth, 'read', 'finance');

    const currency = filters.currency || 'NGN';
    const isGlobal = this.isSuperAdminOrFinancier(auth);
    const userPartyId = auth?.user.partyId;
    const userOrgId = auth?.user.organizationId;

    // Load Authoritative Records
    const allTransactions = this.repository.listPaymentTransactions();
    const allIntents = this.repository.listPaymentIntents();
    const allRefunds = this.repository.listPaymentRefunds();
    const allSettlements = this.repository.listSettlementObligations();
    const allLedger = this.repository.listFinancialLedgerEntries();
    const allDiscrepancies = this.repository.listFinancialDiscrepancies();
    const allWallets = this.repository.listWallets();

    // Apply scoping filters
    const filterByDateAndCurrency = (itemDate: string, itemCurrency: string) => {
      if (itemCurrency && itemCurrency !== currency) return false;
      if (filters.startDate && new Date(itemDate) < new Date(filters.startDate)) return false;
      if (filters.endDate && new Date(itemDate) > new Date(filters.endDate)) return false;
      return true;
    };

    // Scoped transactions
    const transactions = allTransactions.filter(tx => {
      if (!filterByDateAndCurrency(tx.createdAt, tx.currency)) return false;
      if (!isGlobal) {
        if (userPartyId && tx.payerPartyId !== userPartyId) return false;
      }
      return true;
    });

    // Scoped settlements
    const settlements = allSettlements.filter(s => {
      if (!filterByDateAndCurrency(s.createdAt, s.currency)) return false;
      if (!isGlobal) {
        if (userPartyId && s.beneficiaryPartyId !== userPartyId && s.payerPartyId !== userPartyId) return false;
      }
      return true;
    });

    // Scoped ledger entries
    const ledger = allLedger.filter(e => {
      if (!filterByDateAndCurrency(e.timestamp, e.currency)) return false;
      if (!isGlobal) {
        if (userPartyId && e.partyId !== userPartyId) return false;
      }
      return true;
    });

    // Volume & Collections Math via ACE
    let gmv = 0;
    let collections = 0;
    let pendingVolume = 0;
    let pendingCount = 0;
    let failedVolume = 0;
    let failedCount = 0;

    for (const tx of transactions) {
      if (tx.status === 'SUCCESS') {
        collections = AutomaticCalculationEngine.round2dp(collections + tx.amount);
        gmv = AutomaticCalculationEngine.round2dp(gmv + tx.amount);
      } else if (tx.status === 'PENDING' || tx.status === 'PROCESSING') {
        pendingVolume = AutomaticCalculationEngine.round2dp(pendingVolume + tx.amount);
        pendingCount++;
        gmv = AutomaticCalculationEngine.round2dp(gmv + tx.amount);
      } else if (tx.status === 'FAILED' || tx.status === 'CANCELLED') {
        failedVolume = AutomaticCalculationEngine.round2dp(failedVolume + tx.amount);
        failedCount++;
      }
    }

    // Include intents that have not reached transaction stage if any
    for (const intent of allIntents) {
      if (intent.currency !== currency) continue;
      if (intent.status === 'PENDING' && !transactions.some(t => t.paymentIntentId === intent.intentId)) {
        pendingVolume = AutomaticCalculationEngine.round2dp(pendingVolume + intent.amount);
        pendingCount++;
        gmv = AutomaticCalculationEngine.round2dp(gmv + intent.amount);
      }
    }

    // Refunds Math
    let refundTotals = 0;
    let refundCount = 0;
    for (const ref of allRefunds) {
      if (ref.currency === currency && (ref.status === 'SUCCESS' || ref.status === 'COMPLETED')) {
        refundTotals = AutomaticCalculationEngine.round2dp(refundTotals + ref.amount);
        refundCount++;
      }
    }

    // Revenue & Costs from Authoritative Dual-Entry Ledger
    let platformFees = 0;
    let commissions = 0;
    let confirmedProviderFees = 0;
    let ledgerDebits = 0;
    let ledgerCredits = 0;

    for (const entry of ledger) {
      if (entry.entryType === 'DEBIT') {
        ledgerDebits = AutomaticCalculationEngine.round2dp(ledgerDebits + entry.amount);
      } else {
        ledgerCredits = AutomaticCalculationEngine.round2dp(ledgerCredits + entry.amount);
      }

      if (entry.accountCode === 'PLATFORM_FEE_REVENUE') {
        if (entry.entryType === 'CREDIT') {
          platformFees = AutomaticCalculationEngine.round2dp(platformFees + entry.amount);
        } else {
          // Debit to revenue (e.g. fee rebate) reduces revenue
          platformFees = AutomaticCalculationEngine.round2dp(platformFees - entry.amount);
        }
      } else if (entry.accountCode === 'COMMISSION_REVENUE') {
        if (entry.entryType === 'CREDIT') {
          commissions = AutomaticCalculationEngine.round2dp(commissions + entry.amount);
        } else {
          commissions = AutomaticCalculationEngine.round2dp(commissions - entry.amount);
        }
      } else if (entry.accountCode === 'PROVIDER_FEE_EXPENSE') {
        confirmedProviderFees = AutomaticCalculationEngine.round2dp(confirmedProviderFees + entry.amount);
      }
    }

    const totalPlatformRevenue = AutomaticCalculationEngine.round2dp(platformFees + commissions);
    const netPlatformContribution = AutomaticCalculationEngine.round2dp(
      totalPlatformRevenue - confirmedProviderFees - refundTotals
    );

    // Obligations & Payouts Math
    let outstandingObligations = 0;
    let approvedUnpaid = 0;
    let confirmedPayouts = 0;

    for (const s of settlements) {
      if (s.status === 'PAYOUT_CONFIRMED' || s.status === 'RECORDED_IN_LEDGER') {
        confirmedPayouts = AutomaticCalculationEngine.round2dp(confirmedPayouts + s.netPayableAmount);
      } else if (s.status === 'APPROVED') {
        approvedUnpaid = AutomaticCalculationEngine.round2dp(approvedUnpaid + s.netPayableAmount);
        outstandingObligations = AutomaticCalculationEngine.round2dp(outstandingObligations + s.netPayableAmount);
      } else if (s.status === 'CALCULATED' || s.status === 'PAYOUT_INITIATED') {
        outstandingObligations = AutomaticCalculationEngine.round2dp(outstandingObligations + s.netPayableAmount);
      }
    }

    // Wallet Liabilities
    let walletLiabilities = 0;
    for (const w of allWallets) {
      if (w.currency === currency && w.status === 'ACTIVE') {
        walletLiabilities = AutomaticCalculationEngine.round2dp(walletLiabilities + w.balance);
      }
    }

    // Ledger Balancing Status
    const isBalanced = Math.abs(ledgerDebits - ledgerCredits) < 0.01;
    const activeDiscrepancies = allDiscrepancies.filter(d => d.status === 'OPEN' || d.status === 'UNDER_INVESTIGATION');

    // Time Series Generation
    const timeSeriesMap = new Map<string, FinancialTimeSeriesPoint>();
    for (const tx of transactions) {
      const dateKey = tx.createdAt ? tx.createdAt.split('T')[0] : '2026-10-01';
      const existing = timeSeriesMap.get(dateKey) || {
        date: dateKey,
        gmv: 0,
        collections: 0,
        platformRevenue: 0,
        settledPayable: 0,
        providerFees: 0
      };
      existing.gmv = AutomaticCalculationEngine.round2dp(existing.gmv + tx.amount);
      if (tx.status === 'SUCCESS') {
        existing.collections = AutomaticCalculationEngine.round2dp(existing.collections + tx.amount);
      }
      timeSeriesMap.set(dateKey, existing);
    }

    for (const s of settlements) {
      const dateKey = s.createdAt ? s.createdAt.split('T')[0] : '2026-10-01';
      const existing = timeSeriesMap.get(dateKey) || {
        date: dateKey,
        gmv: 0,
        collections: 0,
        platformRevenue: 0,
        settledPayable: 0,
        providerFees: 0
      };
      existing.platformRevenue = AutomaticCalculationEngine.round2dp(existing.platformRevenue + s.platformFee + s.commissionAmount);
      existing.settledPayable = AutomaticCalculationEngine.round2dp(existing.settledPayable + s.netPayableAmount);
      existing.providerFees = AutomaticCalculationEngine.round2dp(existing.providerFees + s.providerFee);
      timeSeriesMap.set(dateKey, existing);
    }

    const timeSeries = Array.from(timeSeriesMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // Metric Definitions Catalog
    const metricDefinitions: Record<string, MetricDefinition> = {
      totalTransactionVolume: {
        metricKey: 'totalTransactionVolume',
        label: 'Gross Merchandise Volume (GMV)',
        definition: 'Total value of all orders, tickets, and payment attempts placed on the platform.',
        dataSource: 'payment_transactions, payment_intents, orders',
        metricType: 'GROSS',
        currencyDependent: true
      },
      confirmedPaymentsReceived: {
        metricKey: 'confirmedPaymentsReceived',
        label: 'Confirmed Collections',
        definition: 'Authoritative monetary funds successfully collected into Madox escrow accounts.',
        dataSource: 'payment_transactions (status = SUCCESS)',
        metricType: 'GROSS',
        currencyDependent: true
      },
      pendingPaymentsVolume: {
        metricKey: 'pendingPaymentsVolume',
        label: 'Pending Inbound Payments',
        definition: 'Transactions initialized and awaiting settlement or webhook notification.',
        dataSource: 'payment_transactions, payment_intents (status = PENDING)',
        metricType: 'GROSS',
        currencyDependent: true
      },
      refundTotals: {
        metricKey: 'refundTotals',
        label: 'Refunds & Reversals',
        definition: 'Authoritative funds returned to buyers for cancelled orders or defect claims.',
        dataSource: 'payment_refunds (status = SUCCESS)',
        metricType: 'GROSS',
        currencyDependent: true
      },
      totalPlatformRevenue: {
        metricKey: 'totalPlatformRevenue',
        label: 'Platform Net Revenue',
        definition: 'Platform trade fees plus treasury commissions earned, minus fee rebates.',
        dataSource: 'financial_ledger_entries (account = PLATFORM_FEE_REVENUE, COMMISSION_REVENUE)',
        metricType: 'NET',
        currencyDependent: true
      },
      confirmedProviderFees: {
        metricKey: 'confirmedProviderFees',
        label: 'Payment Gateway Expenses',
        definition: 'Third-party processing fees charged by Sudo Africa and banking partners.',
        dataSource: 'financial_ledger_entries (account = PROVIDER_FEE_EXPENSE)',
        metricType: 'NET',
        currencyDependent: true
      },
      netPlatformContribution: {
        metricKey: 'netPlatformContribution',
        label: 'Net Platform Contribution',
        definition: 'Platform revenue minus payment gateway expenses and refund costs.',
        dataSource: 'calculated (platformRevenue - providerFees - refunds)',
        metricType: 'NET',
        currencyDependent: true
      },
      outstandingSettlementObligations: {
        metricKey: 'outstandingSettlementObligations',
        label: 'Outstanding Vendor Payables',
        definition: 'Calculated and approved net obligations due to farmers and suppliers awaiting payout.',
        dataSource: 'settlement_obligations (status != PAYOUT_CONFIRMED)',
        metricType: 'OBLIGATION',
        currencyDependent: true
      },
      walletLiabilities: {
        metricKey: 'walletLiabilities',
        label: 'Customer Wallet Liabilities',
        definition: 'Aggregate balance of unwithdrawn funds deposited across user digital wallets.',
        dataSource: 'wallets (status = ACTIVE)',
        metricType: 'BALANCE',
        currencyDependent: true
      },
      activeDiscrepanciesCount: {
        metricKey: 'activeDiscrepanciesCount',
        label: 'Reconciliation Discrepancies',
        definition: 'Number of open or under-investigation variances flagged during automated audit jobs.',
        dataSource: 'financial_discrepancies (status in OPEN, UNDER_INVESTIGATION)',
        metricType: 'COUNT',
        currencyDependent: false
      }
    };

    return {
      reportingPeriod: filters.startDate && filters.endDate ? `${filters.startDate} to ${filters.endDate}` : 'ALL_TIME',
      currency,
      organizationId: filters.organizationId || userOrgId,
      projectId: filters.projectId,
      totalTransactionVolume: gmv,
      confirmedPaymentsReceived: collections,
      pendingPaymentsVolume: pendingVolume,
      pendingPaymentsCount: pendingCount,
      failedPaymentsVolume: failedVolume,
      failedPaymentsCount: failedCount,
      refundTotals,
      refundCount,
      platformFees,
      commissions,
      totalPlatformRevenue,
      confirmedProviderFees,
      netPlatformContribution,
      outstandingSettlementObligations: outstandingObligations,
      approvedUnpaidSettlements: approvedUnpaid,
      confirmedPayouts,
      walletLiabilities,
      activeDiscrepanciesCount: activeDiscrepancies.length,
      ledgerBalanceStatus: isBalanced ? 'BALANCED' : 'UNBALANCED',
      ledgerTotalDebits: ledgerDebits,
      ledgerTotalCredits: ledgerCredits,
      timeSeries,
      metricDefinitions
    };
  }

  // ============================================================
  // 2. FINANCIAL TRANSACTION REGISTER
  // ============================================================

  public getTransactionRegister(
    filters: FinanceFilterParams = {},
    auth?: AuthContext
  ): PaginatedTransactionsResult {
    this.checkPermission(auth, 'read', 'finance');

    const isGlobal = this.isSuperAdminOrFinancier(auth);
    const userPartyId = auth?.user.partyId;
    const page = Math.max(1, filters.page || 1);
    const pageSize = Math.max(1, Math.min(100, filters.pageSize || 20));

    const rawTransactions = this.repository.listPaymentTransactions();
    const settlements = this.repository.listSettlementObligations();
    const orders = this.repository.listOrders();
    const refunds = this.repository.listPaymentRefunds();

    // Map into unified records
    let records: FinancialTransactionRecord[] = rawTransactions.map(tx => {
      const relatedOrder = tx.orderId ? orders.find(o => o.orderId === tx.orderId) : undefined;
      const relatedSettlement = tx.orderId ? settlements.find(s => s.sourceId === tx.orderId) : undefined;
      const relatedRefund = refunds.find(r => r.paymentTransactionId === tx.transactionId);

      // Mask provider reference for non-privileged users
      let providerRef = tx.providerReference;
      if (!isGlobal && providerRef) {
        providerRef = providerRef.length > 8 ? `${providerRef.slice(0, 4)}••••${providerRef.slice(-4)}` : '••••••••';
      }

      // Synthesize timeline
      const timeline: FinancialTransactionTimelineEvent[] = [
        {
          eventId: `${tx.transactionId}-init`,
          timestamp: tx.createdAt,
          eventType: 'PAYMENT_INITIALIZED',
          title: 'Payment Initialized',
          description: `Initialized ${tx.currency} ${tx.amount.toFixed(2)} via ${tx.provider} (${tx.paymentMethod})`
        }
      ];

      if (tx.status === 'SUCCESS') {
        timeline.push({
          eventId: `${tx.transactionId}-succ`,
          timestamp: tx.updatedAt || tx.createdAt,
          eventType: 'PAYMENT_CONFIRMED',
          title: 'Settlement Confirmed',
          description: `Authoritatively verified via ${tx.provider} transfer clearing`
        });
      }

      if (relatedSettlement) {
        timeline.push({
          eventId: `${tx.transactionId}-stl`,
          timestamp: relatedSettlement.createdAt,
          eventType: 'SETTLEMENT_CALCULATED',
          title: 'Settlement Obligation Calculated',
          description: `Net payable of ${relatedSettlement.currency} ${relatedSettlement.netPayableAmount.toFixed(2)} (Fees: ${relatedSettlement.platformFee.toFixed(2)})`
        });
        if (relatedSettlement.status === 'APPROVED') {
          timeline.push({
            eventId: `${tx.transactionId}-appr`,
            timestamp: relatedSettlement.approvedAt || relatedSettlement.updatedAt,
            eventType: 'SETTLEMENT_APPROVED',
            title: 'Settlement Approved',
            description: `Approved by finance officer. Dual-entry ledger posted.`
          });
        }
        if (relatedSettlement.status === 'PAYOUT_CONFIRMED') {
          timeline.push({
            eventId: `${tx.transactionId}-payout`,
            timestamp: relatedSettlement.payoutConfirmedAt || relatedSettlement.updatedAt,
            eventType: 'PAYOUT_DISBURSED',
            title: 'Payout Disbursed',
            description: `Outbound NIP transfer executed to vendor settlement account.`
          });
        }
      }

      if (relatedRefund) {
        timeline.push({
          eventId: `${tx.transactionId}-ref`,
          timestamp: relatedRefund.createdAt,
          eventType: 'REFUND_PROCESSED',
          title: 'Refund Processed',
          description: `Refund of ${relatedRefund.currency} ${relatedRefund.amount.toFixed(2)} (${relatedRefund.reason})`
        });
      }

      const rec: FinancialTransactionRecord = {
        transactionId: tx.transactionId,
        internalReference: tx.paymentReference,
        orderId: tx.orderId,
        orderNumber: relatedOrder?.orderNumber,
        payerPartyId: tx.payerPartyId,
        beneficiaryPartyId: relatedSettlement?.beneficiaryPartyId,
        transactionType: tx.orderId ? 'ORDER_PAYMENT' : 'WALLET_TOPUP',
        amount: tx.amount,
        currency: tx.currency,
        paymentStatus: tx.status as any,
        platformFee: relatedSettlement?.platformFee || 0,
        commissionAmount: relatedSettlement?.commissionAmount || 0,
        providerFee: tx.gatewayFee || 0,
        netSettlementAmount: relatedSettlement?.netPayableAmount || tx.amount,
        refundStatus: relatedRefund ? 'FULL' : 'NONE',
        settlementStatus: relatedSettlement ? relatedSettlement.status : 'UNSETTLED',
        provider: tx.provider,
        providerReference: providerRef,
        createdAt: tx.createdAt,
        completedAt: tx.status === 'SUCCESS' ? tx.updatedAt : undefined,
        timeline
      };

      return rec;
    });

    // Scoping Filter
    if (!isGlobal) {
      records = records.filter(r => r.payerPartyId === userPartyId || r.beneficiaryPartyId === userPartyId);
    }

    // Param Filters
    if (filters.currency) {
      records = records.filter(r => r.currency === filters.currency);
    }
    if (filters.paymentStatus) {
      records = records.filter(r => r.paymentStatus === filters.paymentStatus);
    }
    if (filters.transactionType) {
      records = records.filter(r => r.transactionType === filters.transactionType);
    }
    if (filters.startDate) {
      records = records.filter(r => new Date(r.createdAt) >= new Date(filters.startDate!));
    }
    if (filters.endDate) {
      records = records.filter(r => new Date(r.createdAt) <= new Date(filters.endDate!));
    }
    if (filters.searchQuery) {
      const q = filters.searchQuery.toLowerCase();
      records = records.filter(r =>
        r.internalReference.toLowerCase().includes(q) ||
        (r.orderNumber && r.orderNumber.toLowerCase().includes(q)) ||
        (r.orderId && r.orderId.toLowerCase().includes(q)) ||
        (r.transactionId && r.transactionId.toLowerCase().includes(q))
      );
    }

    // Sort descending by creation date
    records.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const total = records.length;
    const totalPages = Math.ceil(total / pageSize) || 1;
    const startIndex = (page - 1) * pageSize;
    const items = records.slice(startIndex, startIndex + pageSize);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages
    };
  }

  public getTransactionDetail(
    transactionId: string,
    auth?: AuthContext
  ): FinancialTransactionRecord | undefined {
    this.checkPermission(auth, 'read', 'finance');
    const result = this.getTransactionRegister({ searchQuery: transactionId, pageSize: 1 }, auth);
    const found = result.items.find(t => t.transactionId === transactionId || t.internalReference === transactionId);
    if (!found) {
      // Look up directly in payment transactions
      const tx = this.repository.getPaymentTransaction(transactionId);
      if (!tx) return undefined;
      // Re-query with specific reference
      const single = this.getTransactionRegister({ searchQuery: tx.paymentReference, pageSize: 1 }, auth);
      return single.items[0];
    }
    return found;
  }

  // ============================================================
  // 3. TRIAL BALANCE & CHART OF ACCOUNTS
  // ============================================================

  public getTrialBalanceReport(
    filters: FinanceFilterParams = {},
    auth?: AuthContext
  ): TrialBalanceReport {
    this.checkPermission(auth, 'read', 'finance');

    const currency = filters.currency || 'NGN';
    const allLedger = this.repository.listFinancialLedgerEntries();

    // Grouping structure for Standard Chart of Accounts
    const accountConfigs: Record<FinancialAccountCode | 'OPERATING_EXPENSE' | 'MANUAL_ADJUSTMENT_CLEARING', {
      name: string;
      classification: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
      normalBalance: 'DEBIT' | 'CREDIT';
    }> = {
      ACCOUNTS_RECEIVABLE_ESCROW: {
        name: 'Accounts Receivable (Escrow Clearing)',
        classification: 'ASSET',
        normalBalance: 'DEBIT'
      },
      VENDOR_SETTLEMENT_PAYABLE: {
        name: 'Vendor Settlements Payable',
        classification: 'LIABILITY',
        normalBalance: 'CREDIT'
      },
      FARMER_PAYOUT_PAYABLE: {
        name: 'Farmer Disbursal Payable',
        classification: 'LIABILITY',
        normalBalance: 'CREDIT'
      },
      PLATFORM_FEE_REVENUE: {
        name: 'Platform Transaction Fee Revenue',
        classification: 'REVENUE',
        normalBalance: 'CREDIT'
      },
      COMMISSION_REVENUE: {
        name: 'Treasury & Broker Commission Revenue',
        classification: 'REVENUE',
        normalBalance: 'CREDIT'
      },
      COMMISSION_EXPENSE: {
        name: 'Intermediary Commission Expense',
        classification: 'EXPENSE',
        normalBalance: 'DEBIT'
      },
      PROVIDER_FEE_EXPENSE: {
        name: 'Gateway & Provider Processing Expense',
        classification: 'EXPENSE',
        normalBalance: 'DEBIT'
      },
      SETTLEMENT_DISBURSEMENT: {
        name: 'Settlement Disbursement (Bank Clearing)',
        classification: 'ASSET',
        normalBalance: 'CREDIT'
      },
      REFUND_EXPENSE: {
        name: 'Customer Returns & Refund Expense',
        classification: 'EXPENSE',
        normalBalance: 'DEBIT'
      },
      OPERATING_EXPENSE: {
        name: 'General Operating Expense',
        classification: 'EXPENSE',
        normalBalance: 'DEBIT'
      },
      MANUAL_ADJUSTMENT_CLEARING: {
        name: 'Manual Adjustment Clearing',
        classification: 'EQUITY',
        normalBalance: 'CREDIT'
      }
    };

    const summaries = new Map<string, TrialBalanceAccountSummary>();

    // Initialize all configured accounts
    for (const [code, cfg] of Object.entries(accountConfigs)) {
      summaries.set(code, {
        accountCode: code,
        accountName: cfg.name,
        classification: cfg.classification,
        normalBalance: cfg.normalBalance,
        debitTotal: 0,
        creditTotal: 0,
        netBalance: 0
      });
    }

    // Accumulate ledger postings
    let grandDebits = 0;
    let grandCredits = 0;

    for (const entry of allLedger) {
      if (entry.currency !== currency) continue;
      if (filters.startDate && new Date(entry.timestamp) < new Date(filters.startDate)) continue;
      if (filters.endDate && new Date(entry.timestamp) > new Date(filters.endDate)) continue;

      let summary = summaries.get(entry.accountCode);
      if (!summary) {
        summary = {
          accountCode: entry.accountCode,
          accountName: entry.accountCode.replace(/_/g, ' '),
          classification: 'EXPENSE',
          normalBalance: 'DEBIT',
          debitTotal: 0,
          creditTotal: 0,
          netBalance: 0
        };
        summaries.set(entry.accountCode, summary);
      }

      if (entry.entryType === 'DEBIT') {
        summary.debitTotal = AutomaticCalculationEngine.round2dp(summary.debitTotal + entry.amount);
        grandDebits = AutomaticCalculationEngine.round2dp(grandDebits + entry.amount);
      } else {
        summary.creditTotal = AutomaticCalculationEngine.round2dp(summary.creditTotal + entry.amount);
        grandCredits = AutomaticCalculationEngine.round2dp(grandCredits + entry.amount);
      }
    }

    // Compute net balance per account
    const accounts: TrialBalanceAccountSummary[] = [];
    for (const summary of summaries.values()) {
      if (summary.normalBalance === 'DEBIT') {
        summary.netBalance = AutomaticCalculationEngine.round2dp(summary.debitTotal - summary.creditTotal);
      } else {
        summary.netBalance = AutomaticCalculationEngine.round2dp(summary.creditTotal - summary.debitTotal);
      }
      // Include all accounts with non-zero balances or major standard accounts
      if (summary.debitTotal > 0 || summary.creditTotal > 0) {
        accounts.push(summary);
      }
    }

    const variance = AutomaticCalculationEngine.round2dp(Math.abs(grandDebits - grandCredits));
    const isBalanced = variance < 0.01;

    return {
      asOfDate: new Date().toISOString(),
      currency,
      organizationId: filters.organizationId,
      accounts,
      totalDebits: grandDebits,
      totalCredits: grandCredits,
      isBalanced,
      variance
    };
  }

  // ============================================================
  // 4. REVENUE & EXPENSE REPORTING
  // ============================================================

  public getRevenueExpenseReport(
    filters: FinanceFilterParams = {},
    auth?: AuthContext
  ): RevenueExpenseStatement {
    this.checkPermission(auth, 'read', 'finance');

    const metrics = this.getFinanceDashboardMetrics(filters, auth);
    const adjustments = this.repository.listFinancialAdjustments({ status: 'APPROVED' });

    let adjustmentExpense = 0;
    for (const a of adjustments) {
      if (a.currency === metrics.currency && a.adjustmentType === 'FEE_REBATE') {
        adjustmentExpense = AutomaticCalculationEngine.round2dp(adjustmentExpense + a.amount);
      }
    }

    const totalDirectExpenses = AutomaticCalculationEngine.round2dp(
      metrics.confirmedProviderFees + metrics.refundTotals + adjustmentExpense
    );
    const netPlatformContribution = AutomaticCalculationEngine.round2dp(
      metrics.totalPlatformRevenue - totalDirectExpenses
    );

    return {
      reportingPeriod: metrics.reportingPeriod,
      currency: metrics.currency,
      organizationId: filters.organizationId,
      projectId: filters.projectId,
      grossTransactionVolume: metrics.totalTransactionVolume,
      confirmedCollections: metrics.confirmedPaymentsReceived,
      revenue: {
        platformFees: metrics.platformFees,
        commissions: metrics.commissions,
        totalRecognizedRevenue: metrics.totalPlatformRevenue
      },
      expenses: {
        providerCosts: metrics.confirmedProviderFees,
        refundsIncurred: metrics.refundTotals,
        adjustmentsExpense: adjustmentExpense,
        totalDirectExpenses
      },
      netPlatformContribution,
      outstandingVendorObligations: metrics.outstandingSettlementObligations,
      generatedAt: new Date().toISOString()
    };
  }

  // ============================================================
  // 5. FINANCIAL ADJUSTMENTS WORKFLOW (MAKER-CHECKER)
  // ============================================================

  public requestFinancialAdjustment(
    input: CreateAdjustmentInput,
    auth: AuthContext
  ): FinancialAdjustment {
    // Requires finance permission
    this.checkPermission(auth, 'create', 'finance');

    if (!input.amount || input.amount <= 0) {
      throw new Error('Financial adjustment amount must be greater than zero.');
    }
    if (!input.reason || input.reason.trim().length < 5) {
      throw new Error('A detailed business justification/reason is required for financial adjustments.');
    }

    const adjustmentId = `adj_${randomUUID().replace(/-/g, '').slice(0, 12)}`;
    const now = new Date().toISOString();
    const dateStr = now.slice(0, 10).replace(/-/g, '');
    const reference = `ADJ-${dateStr}-${Math.floor(1000 + Math.random() * 9000)}`;

    const adjustment: FinancialAdjustment = {
      adjustmentId,
      adjustmentReference: reference,
      relatedEntityType: input.relatedEntityType,
      relatedEntityId: input.relatedEntityId,
      adjustmentType: input.adjustmentType,
      direction: input.direction,
      targetAccount: input.targetAccount,
      balancingAccount: 'MANUAL_ADJUSTMENT_CLEARING',
      amount: AutomaticCalculationEngine.round2dp(input.amount),
      currency: input.currency || 'NGN',
      reason: input.reason.trim(),
      supportingDocUrl: input.supportingDocUrl,
      status: 'PENDING_APPROVAL',
      requestedByUserId: auth.user.userId,
      requestedByUserEmail: auth.user.email,
      requestedAt: now,
      createdAt: now,
      updatedAt: now
    };

    this.repository.saveFinancialAdjustment(adjustment);

    // Notify Approvers without duplicating
    this.sendNotificationOnce(
      'pty_madox_treasury',
      'FINANCE_ADJUSTMENT_REQUEST',
      `Adjustment Approval Requested: ${reference}`,
      `Adjustment of ${adjustment.currency} ${adjustment.amount.toFixed(2)} (${adjustment.adjustmentType}) submitted by ${auth.user.email}.`,
      'financial_adjustments',
      adjustmentId
    );

    return adjustment;
  }

  public approveFinancialAdjustment(
    adjustmentId: string,
    notes?: string,
    auth?: AuthContext
  ): FinancialAdjustment {
    this.checkPermission(auth, 'approve', 'finance');

    const adj = this.repository.getFinancialAdjustment(adjustmentId);
    if (!adj) {
      throw new Error(`Financial adjustment '${adjustmentId}' not found.`);
    }
    if (adj.status !== 'PENDING_APPROVAL') {
      throw new Error(`Financial adjustment '${adjustmentId}' is already in status '${adj.status}'.`);
    }

    // MAKER-CHECKER ENFORCEMENT: The user who created the adjustment CANNOT approve it!
    if (auth && adj.requestedByUserId === auth.user.userId) {
      throw new Error('Maker-Checker violation: The user requesting a financial adjustment cannot approve it. An independent finance officer must review and approve.');
    }

    const now = new Date().toISOString();
    const approverUserId = auth?.user.userId || 'usr_finance_checker';
    const approverEmail = auth?.user.email || 'checker@madox.ng';

    // Post Authoritative Balanced Dual-Entry Ledger Entries
    const ledgerDrId = `fle_adj_${randomUUID().slice(0, 8)}_dr`;
    const ledgerCrId = `fle_adj_${randomUUID().slice(0, 8)}_cr`;
    const timestampStr = now.slice(0, 10).replace(/-/g, '');

    const isTargetDebit = adj.direction === 'DEBIT';

    const entry1: FinancialLedgerEntry = {
      ledgerId: isTargetDebit ? ledgerDrId : ledgerCrId,
      entryNumber: `FLE-${timestampStr}-${Math.floor(1000 + Math.random() * 9000)}`,
      orderId: adj.relatedEntityType === 'ORDER' ? adj.relatedEntityId : undefined,
      settlementId: adj.relatedEntityType === 'SETTLEMENT' ? adj.relatedEntityId : undefined,
      accountCode: adj.targetAccount as FinancialAccountCode,
      entryType: isTargetDebit ? 'DEBIT' : 'CREDIT',
      amount: adj.amount,
      currency: adj.currency,
      narration: `Adjustment ${adj.adjustmentReference} (${adj.adjustmentType}): ${adj.reason}`,
      timestamp: now
    };

    const entry2: FinancialLedgerEntry = {
      ledgerId: isTargetDebit ? ledgerCrId : ledgerDrId,
      entryNumber: `FLE-${timestampStr}-${Math.floor(1000 + Math.random() * 9000)}`,
      orderId: adj.relatedEntityType === 'ORDER' ? adj.relatedEntityId : undefined,
      settlementId: adj.relatedEntityType === 'SETTLEMENT' ? adj.relatedEntityId : undefined,
      accountCode: adj.balancingAccount as FinancialAccountCode,
      entryType: isTargetDebit ? 'CREDIT' : 'DEBIT',
      amount: adj.amount,
      currency: adj.currency,
      narration: `Balancing offset for adjustment ${adj.adjustmentReference}`,
      timestamp: now
    };

    this.repository.recordFinancialLedgerEntry(entry1);
    this.repository.recordFinancialLedgerEntry(entry2);

    adj.status = 'APPROVED';
    adj.approvedByUserId = approverUserId;
    adj.approvedByUserEmail = approverEmail;
    adj.approvedAt = now;
    adj.updatedAt = now;
    adj.ledgerEntryIds = [entry1.ledgerId, entry2.ledgerId];

    this.repository.saveFinancialAdjustment(adj);

    // Notify requester
    this.sendNotificationOnce(
      adj.requestedByUserId,
      'FINANCE_ADJUSTMENT_APPROVED',
      `Adjustment Approved: ${adj.adjustmentReference}`,
      `Your adjustment of ${adj.currency} ${adj.amount.toFixed(2)} was approved by ${approverEmail}.`,
      'financial_adjustments',
      adj.adjustmentId
    );

    return adj;
  }

  public rejectFinancialAdjustment(
    adjustmentId: string,
    reason: string,
    auth?: AuthContext
  ): FinancialAdjustment {
    this.checkPermission(auth, 'approve', 'finance');

    const adj = this.repository.getFinancialAdjustment(adjustmentId);
    if (!adj) {
      throw new Error(`Financial adjustment '${adjustmentId}' not found.`);
    }
    if (adj.status !== 'PENDING_APPROVAL') {
      throw new Error(`Financial adjustment '${adjustmentId}' is already in status '${adj.status}'.`);
    }

    adj.status = 'REJECTED';
    adj.rejectionReason = reason;
    adj.approvedByUserId = auth?.user.userId;
    adj.updatedAt = new Date().toISOString();

    this.repository.saveFinancialAdjustment(adj);

    // Notify requester
    this.sendNotificationOnce(
      adj.requestedByUserId,
      'FINANCE_ADJUSTMENT_REJECTED',
      `Adjustment Rejected: ${adj.adjustmentReference}`,
      `Your adjustment was rejected: ${reason}`,
      'financial_adjustments',
      adj.adjustmentId
    );

    return adj;
  }

  public listFinancialAdjustments(
    filter?: { status?: string; relatedEntityType?: string; relatedEntityId?: string },
    auth?: AuthContext
  ): FinancialAdjustment[] {
    this.checkPermission(auth, 'read', 'finance');
    return this.repository.listFinancialAdjustments(filter);
  }

  // ============================================================
  // 6. REPORTS & EXPORTS
  // ============================================================

  public exportFinancialReport(
    reportType: ExportReportType,
    format: ExportFormat = 'JSON',
    filters: FinanceFilterParams = {},
    auth?: AuthContext
  ): { data: string; contentType: string; filename: string } {
    this.checkPermission(auth, 'export', 'finance');

    let payload: unknown;
    let filename = `matip_${reportType.toLowerCase()}_${new Date().toISOString().slice(0, 10)}`;

    switch (reportType) {
      case 'TRANSACTIONS': {
        const result = this.getTransactionRegister({ ...filters, pageSize: 1000 }, auth);
        payload = result.items;
        break;
      }
      case 'REVENUE_EXPENSE': {
        payload = this.getRevenueExpenseReport(filters, auth);
        break;
      }
      case 'TRIAL_BALANCE': {
        payload = this.getTrialBalanceReport(filters, auth);
        break;
      }
      case 'SETTLEMENTS': {
        payload = this.repository.listSettlementObligations();
        break;
      }
      case 'DISCREPANCIES': {
        payload = this.repository.listFinancialDiscrepancies();
        break;
      }
      default: {
        const metrics = this.getFinanceDashboardMetrics(filters, auth);
        payload = metrics;
      }
    }

    // Tamper-evident Audit Journal log for sensitive export activity
    this.repository.recordAudit('FINANCIAL_REPORT_EXPORT', filename, {
      reportType,
      format,
      userId: auth?.user.userId,
      userEmail: auth?.user.email,
      timestamp: new Date().toISOString()
    });

    if (format === 'CSV') {
      const csv = this.convertToCsv(payload);
      return {
        data: csv,
        contentType: 'text/csv',
        filename: `${filename}.csv`
      };
    }

    return {
      data: JSON.stringify(payload, null, 2),
      contentType: 'application/json',
      filename: `${filename}.json`
    };
  }

  private convertToCsv(data: unknown): string {
    if (Array.isArray(data)) {
      if (data.length === 0) return 'No data available';
      const headers = Object.keys(data[0]);
      const rows = data.map(item =>
        headers.map(h => {
          const val = (item as any)[h];
          if (val === null || val === undefined) return '';
          if (typeof val === 'object') return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
          return `"${String(val).replace(/"/g, '""')}"`;
        }).join(',')
      );
      return [headers.join(','), ...rows].join('\n');
    }

    if (typeof data === 'object' && data !== null) {
      const entries = Object.entries(data);
      const rows = entries.map(([k, v]) => `"${k}","${typeof v === 'object' ? JSON.stringify(v).replace(/"/g, '""') : String(v)}"`);
      return ['Metric,Value', ...rows].join('\n');
    }

    return String(data);
  }

  // ============================================================
  // 7. IN-APP NOTIFICATIONS WITH DEDUPLICATION
  // ============================================================

  private sendNotificationOnce(
    recipientPartyId: string,
    category: string,
    title: string,
    message: string,
    entityTable?: string,
    entityId?: string
  ): void {
    const existing = this.repository.getNotificationsForParty(recipientPartyId);
    const isDuplicate = existing.some(
      n => n.category === category && n.entityTable === entityTable && n.entityId === entityId && !n.isRead
    );

    if (isDuplicate) return; // Prevent spamming duplicate notifications

    const notification: NotificationRecord = {
      notificationId: `notif_${randomUUID().slice(0, 10)}`,
      recipientPartyId,
      category,
      title,
      message,
      entityTable,
      entityId,
      isRead: false,
      createdAt: new Date().toISOString()
    };

    this.repository.saveNotification(notification);
  }
}
