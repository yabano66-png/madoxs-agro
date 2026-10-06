/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Multi-Party Atomic Clearing & Settlement Engine
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Enforces dual-entry ledger clearing where splits MUST sum exactly
 * to the total transaction value. Zero rounding discrepancies tolerated.
 */

import type { SettlementSplit, FinancialTransaction, ClearingStatus } from '../types/entities.ts';

export interface SettlementDistributionConfig {
  aggregatorCommissionPct: number; // e.g. 0.03 for 3%
  platformFeePct: number;          // e.g. 0.015 for 1.5%
  loanRecoveryAmount: number;      // Outstanding debt to recover up to maximum available
}

export class ClearingEngine {
  /**
   * Generates atomic settlement splits for a procurement ticket payout
   */
  public static calculateSplits(params: {
    totalTicketValue: number;
    farmerPartyId: string;
    aggregatorPartyId: string;
    platformTreasuryPartyId: string;
    lenderPartyId?: string;
    config: SettlementDistributionConfig;
    farmerPayoutChannel: 'BANK_TRANSFER' | 'MOBILE_MONEY';
  }): SettlementSplit[] {
    const total = Math.round(params.totalTicketValue * 100) / 100;

    // 1. Madox Platform Fee
    const platformFee = Math.round(total * params.config.platformFeePct * 100) / 100;

    // 2. Aggregator Commission
    const aggregatorFee = Math.round(total * params.config.aggregatorCommissionPct * 100) / 100;

    // 3. Loan Recovery Deduction (capped at available remaining value)
    const availableBeforeLoan = total - (platformFee + aggregatorFee);
    const actualLoanDeduction = Math.min(
      Math.max(0, params.config.loanRecoveryAmount),
      Math.max(0, availableBeforeLoan)
    );

    // 4. Farmer Net Payout (The residual remainder ensures EXACT zero delta)
    const farmerPayout = Math.round((total - platformFee - aggregatorFee - actualLoanDeduction) * 100) / 100;

    const splits: SettlementSplit[] = [
      {
        splitId: `spl_farmer_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        recipientPartyId: params.farmerPartyId,
        splitCategory: 'FARMER_PAYOUT',
        amount: farmerPayout,
        payoutChannel: params.farmerPayoutChannel,
        status: 'PENDING'
      },
      {
        splitId: `spl_agg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        recipientPartyId: params.aggregatorPartyId,
        splitCategory: 'AGGREGATOR_COMMISSION',
        amount: aggregatorFee,
        payoutChannel: 'BANK_TRANSFER',
        status: 'PENDING'
      },
      {
        splitId: `spl_madox_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        recipientPartyId: params.platformTreasuryPartyId,
        splitCategory: 'PLATFORM_FEE',
        amount: platformFee,
        payoutChannel: 'BANK_TRANSFER',
        status: 'PENDING'
      }
    ];

    if (actualLoanDeduction > 0 && params.lenderPartyId) {
      splits.push({
        splitId: `spl_loan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        recipientPartyId: params.lenderPartyId,
        splitCategory: 'INPUT_LOAN_RECOVERY',
        amount: actualLoanDeduction,
        payoutChannel: 'BANK_TRANSFER',
        status: 'PENDING'
      });
    }

    // Mathematical reconciliation check
    const sumSplits = Math.round(splits.reduce((acc, s) => acc + s.amount, 0) * 100) / 100;
    const delta = Math.abs(total - sumSplits);

    if (delta > 0.001) {
      throw new Error(
        `Clearing reconciliation violation: Total (${total}) does not match split sum (${sumSplits}). Discrepancy: ${delta}`
      );
    }

    return splits;
  }

  /**
   * Clears a financial transaction atomically
   */
  public static executeClearing(
    transaction: FinancialTransaction,
    payoutExecutor: (split: SettlementSplit) => { success: boolean; channelRef: string }
  ): FinancialTransaction {
    let allSucceeded = true;

    for (const split of transaction.splits) {
      const result = payoutExecutor(split);
      if (result.success) {
        split.status = 'EXECUTED';
        split.settlementReference = result.channelRef;
      } else {
        split.status = 'FAILED';
        allSucceeded = false;
      }
    }

    transaction.status = allSucceeded ? 'EXECUTED_CLEARED' : 'FAILED_REVERTED';
    if (allSucceeded) {
      transaction.settledAt = new Date().toISOString();
    }

    return transaction;
  }
}
