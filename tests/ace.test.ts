import { describe, it } from 'node:test';
import assert from 'node:assert';
import { AutomaticCalculationEngine } from '../src/core/ace.ts';

/**
 * ACE Test Suite — Module 3
 * Uses new ACE instance (no repo injected → falls back to static COMMODITY_STANDARDS).
 * Static methods remain callable directly on the class.
 */

const ace = new AutomaticCalculationEngine();

describe('Automatic Calculation Engine (ACE) - Level 1 Derivations', () => {
  it('should correctly calculate net weight from gross and tare', () => {
    const net = AutomaticCalculationEngine.calculateNetWeight(5200.50, 200.50);
    assert.strictEqual(net, 5000.00);
  });

  it('should throw an error when gross weight is less than or equal to tare', () => {
    assert.throws(() => {
      AutomaticCalculationEngine.calculateNetWeight(100, 150);
    }, /Gross weight .* must be strictly greater than tare weight/);
  });

  it('should adjust commodity weight downward when moisture exceeds baseline', () => {
    // 5,000 kg Maize at 14.5% moisture (standard baseline is 12.5%)
    // Factor: (100 - 14.5) / (100 - 12.5) = 85.5 / 87.5 = 0.9771428...
    // 5000 * 0.9771428... = 4885.71 kg
    const result = ace.calculateAdjustedStandardWeight(5000, 14.5, 'MAIZE');
    assert.strictEqual(result.adjustedWeightKg, 4885.71);
    assert.strictEqual(result.shrinkageAllowanceKg, 114.29);
    assert.strictEqual(result.standardMoisturePct, 12.5);
  });

  it('should keep net weight unchanged when moisture is within standard baseline', () => {
    const result = ace.calculateAdjustedStandardWeight(5000, 12.0, 'MAIZE');
    assert.strictEqual(result.adjustedWeightKg, 5000);
    assert.strictEqual(result.shrinkageAllowanceKg, 0);
  });

  it('should calculate procurement pricing with foreign matter quality penalties', () => {
    // 5,200 gross, 200 tare → 5,000 net
    // 12.5% moisture → 5,000 adjusted
    // 3.0% foreign matter (max acceptable is 2.0% → 1.0% excess)
    // FM penalty rate = 0.01 → QDF = 1.0 - 0.01 = 0.99
    // Base price = 500 NGN → Effective price = 500 * 0.99 = 495 NGN
    // Total payable = 5000 * 495 = 2,475,000 NGN
    const pricing = ace.calculateProcurementPricing(5200, 200, 12.5, 3.0, 500, 'MAIZE');

    assert.strictEqual(pricing.netWeightKg, 5000);
    assert.strictEqual(pricing.adjustedStandardWeightKg, 5000);
    assert.strictEqual(pricing.qualityDiscountFactor, 0.99);
    assert.strictEqual(pricing.effectiveUnitPrice, 495);
    assert.strictEqual(pricing.totalPayableValue, 2475000);
  });

  it('should calculate agronomic yield per hectare accurately', () => {
    // 7,500 kg harvest on 2.5 hectares → 7.5 MT / 2.5 ha = 3.0000 MT/ha
    const yieldHa = AutomaticCalculationEngine.calculateYieldPerHectare(7500, 2.5);
    assert.strictEqual(yieldHa, 3.0);
  });

  it('should calculate composite Financing-Readiness Index (FRI) and assign PRIME_A tier', () => {
    const fri = AutomaticCalculationEngine.calculateFinancingReadinessIndex({
      partyId: 'pty_farmer_101',
      historicalYieldVariancePct: 5.0, // PR = 75
      consecutiveSuccessfulSeasons: 4,  // TR = 100
      averageQualityGradeScore: 95,     // QC = 95
      loanRepaymentCoverageRatio: 1.8,  // DC = 100
      kycTierScore: 100,                // KV = 100
      annualTurnover: 5000000,
      currency: 'NGN'
    });

    // Score: (75 * 0.25) + (100 * 0.25) + (95 * 0.15) + (100 * 0.20) + (100 * 0.15)
    // 18.75 + 25.0 + 14.25 + 20.0 + 15.0 = 93.00
    assert.strictEqual(fri.compositeFriScore, 93.0);
    assert.strictEqual(fri.riskCategory, 'PRIME_A');
    assert.strictEqual(fri.creditCapacityCeiling, 2000000); // 40% of 5,000,000
  });
});
