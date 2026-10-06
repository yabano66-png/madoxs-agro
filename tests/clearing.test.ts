import { describe, it } from 'node:test';
import assert from 'node:assert';
import { ClearingEngine } from '../src/core/clearing-engine.ts';
import type { FinancialTransaction } from '../src/types/entities.ts';

describe('Multi-Party Clearing & Settlement Engine', () => {
  it('should calculate atomic splits where split sum equals total value with zero discrepancy', () => {
    const totalTicketValue = 2475000.00;
    const splits = ClearingEngine.calculateSplits({
      totalTicketValue,
      farmerPartyId: 'pty_farmer_1',
      aggregatorPartyId: 'pty_agg_1',
      platformTreasuryPartyId: 'pty_madox_treasury',
      lenderPartyId: 'pty_bank_1',
      config: {
        aggregatorCommissionPct: 0.03, // 3% = 74,250
        platformFeePct: 0.015,         // 1.5% = 37,125
        loanRecoveryAmount: 500000.00  // 500,000 loan repayment deduction
      },
      farmerPayoutChannel: 'MOBILE_MONEY'
    });

    const sumSplits = Math.round(splits.reduce((acc, s) => acc + s.amount, 0) * 100) / 100;
    assert.strictEqual(sumSplits, totalTicketValue);

    const farmerSplit = splits.find(s => s.splitCategory === 'FARMER_PAYOUT');
    assert.ok(farmerSplit);
    // Total (2,475,000) - Agg (74,250) - Madox (37,125) - Loan (500,000) = 1,863,625
    assert.strictEqual(farmerSplit?.amount, 1863625.00);
    assert.strictEqual(farmerSplit?.payoutChannel, 'MOBILE_MONEY');
  });

  it('should execute clearing atomically across all payout splits', () => {
    const tx: FinancialTransaction = {
      transactionId: 'tx_test_001',
      referenceNumber: 'REF-001',
      totalClearingAmount: 100000,
      currency: 'NGN',
      status: 'ESCROW_LOCKED',
      splits: [
        {
          splitId: 's1',
          recipientPartyId: 'p1',
          splitCategory: 'FARMER_PAYOUT',
          amount: 95000,
          payoutChannel: 'MOBILE_MONEY',
          status: 'PENDING'
        },
        {
          splitId: 's2',
          recipientPartyId: 'p2',
          splitCategory: 'PLATFORM_FEE',
          amount: 5000,
          payoutChannel: 'BANK_TRANSFER',
          status: 'PENDING'
        }
      ],
      createdAt: new Date().toISOString()
    };

    const cleared = ClearingEngine.executeClearing(tx, split => ({
      success: true,
      channelRef: `SIM_${split.splitId}`
    }));

    assert.strictEqual(cleared.status, 'EXECUTED_CLEARED');
    assert.ok(cleared.settledAt);
    assert.strictEqual(cleared.splits[0].status, 'EXECUTED');
    assert.strictEqual(cleared.splits[1].status, 'EXECUTED');
  });
});
