/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * The Automatic Calculation Engine (ACE)
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements deterministic Level 1 derivations.
 * Zero user-entered calculated values allowed.
 */

import type { FriScoreBreakdown, FinancingReadinessProfile } from '../types/intelligence.ts';

export interface CommodityMoistureRule {
  standardMoisturePct: number;
  maxAcceptableMoisturePct: number;
  maxAcceptableForeignMatterPct: number;
  foreignMatterPenaltyRate: number; // Penalty per 1% excess foreign matter
}

export const COMMODITY_STANDARDS: Record<string, CommodityMoistureRule> = {
  MAIZE: {
    standardMoisturePct: 12.5,
    maxAcceptableMoisturePct: 15.0,
    maxAcceptableForeignMatterPct: 2.0,
    foreignMatterPenaltyRate: 0.01
  },
  SOYBEANS: {
    standardMoisturePct: 11.0,
    maxAcceptableMoisturePct: 13.5,
    maxAcceptableForeignMatterPct: 2.0,
    foreignMatterPenaltyRate: 0.015
  },
  PADDY_RICE: {
    standardMoisturePct: 14.0,
    maxAcceptableMoisturePct: 16.0,
    maxAcceptableForeignMatterPct: 3.0,
    foreignMatterPenaltyRate: 0.01
  },
  SORGHUM: {
    standardMoisturePct: 12.0,
    maxAcceptableMoisturePct: 14.5,
    maxAcceptableForeignMatterPct: 2.5,
    foreignMatterPenaltyRate: 0.01
  }
};

export class AutomaticCalculationEngine {
  /**
   * Helper: Round number to 2 decimal places with banker's/commercial rounding precision
   */
  public static round2(val: number): number {
    return Math.round((val + Number.EPSILON) * 100) / 100;
  }

  /**
   * Helper: Round number to 4 decimal places
   */
  public static round4(val: number): number {
    return Math.round((val + Number.EPSILON) * 10000) / 10000;
  }

  // ==========================================
  // 1. AGRONOMIC & PRODUCTION DERIVATIONS
  // ==========================================

  public static calculateNetWeight(grossKg: number, tareKg: number): number {
    if (grossKg <= tareKg) {
      throw new Error(`Gross weight (${grossKg} kg) must be strictly greater than tare weight (${tareKg} kg).`);
    }
    return this.round2(grossKg - tareKg);
  }

  public static calculateAdjustedStandardWeight(
    netKg: number,
    actualMoisturePct: number,
    commodityCode: string
  ): { adjustedWeightKg: number; shrinkageAllowanceKg: number; standardMoisturePct: number } {
    const std = COMMODITY_STANDARDS[commodityCode.toUpperCase()] || {
      standardMoisturePct: 12.5,
      maxAcceptableMoisturePct: 15.0,
      maxAcceptableForeignMatterPct: 2.0,
      foreignMatterPenaltyRate: 0.01
    };

    if (actualMoisturePct > std.standardMoisturePct) {
      // Commodity contains excess water weight. Standard equilibrium formula:
      // Adjusted_Weight = Net_Weight * (100 - Actual_Moisture) / (100 - Standard_Moisture)
      const factor = (100 - actualMoisturePct) / (100 - std.standardMoisturePct);
      const adjustedWeightKg = this.round2(netKg * factor);
      const shrinkageAllowanceKg = this.round2(netKg - adjustedWeightKg);
      return {
        adjustedWeightKg,
        shrinkageAllowanceKg,
        standardMoisturePct: std.standardMoisturePct
      };
    }

    return {
      adjustedWeightKg: netKg,
      shrinkageAllowanceKg: 0,
      standardMoisturePct: std.standardMoisturePct
    };
  }

  public static calculateYieldPerHectare(harvestWeightKg: number, farmHectares: number): number {
    if (farmHectares <= 0) {
      throw new Error(`Farm area must be greater than zero. Received: ${farmHectares} ha.`);
    }
    const harvestMetricTons = harvestWeightKg / 1000.0;
    return this.round4(harvestMetricTons / farmHectares);
  }

  public static calculateProductionVariance(actualHarvestKg: number, expectedHarvestKg: number): number {
    if (expectedHarvestKg <= 0) {
      throw new Error(`Expected harvest must be greater than zero. Received: ${expectedHarvestKg} kg.`);
    }
    const variance = ((actualHarvestKg - expectedHarvestKg) / expectedHarvestKg) * 100.0;
    return this.round2(variance);
  }

  // ==========================================
  // 2. PROCUREMENT & QUALITY PRICING DERIVATIONS
  // ==========================================

  public static calculateProcurementPricing(
    grossKg: number,
    tareKg: number,
    moisturePct: number,
    foreignMatterPct: number,
    baseUnitPrice: number,
    commodityCode: string
  ): {
    netWeightKg: number;
    standardMoistureTargetPct: number;
    adjustedStandardWeightKg: number;
    shrinkageAllowanceKg: number;
    qualityDiscountFactor: number;
    effectiveUnitPrice: number;
    totalPayableValue: number;
  } {
    const netWeightKg = this.calculateNetWeight(grossKg, tareKg);
    const { adjustedWeightKg, shrinkageAllowanceKg, standardMoisturePct } = 
      this.calculateAdjustedStandardWeight(netWeightKg, moisturePct, commodityCode);

    const std = COMMODITY_STANDARDS[commodityCode.toUpperCase()] || {
      standardMoisturePct: 12.5,
      maxAcceptableMoisturePct: 15.0,
      maxAcceptableForeignMatterPct: 2.0,
      foreignMatterPenaltyRate: 0.01
    };

    // Quality Discount Factor calculation
    const excessFm = Math.max(0, foreignMatterPct - std.maxAcceptableForeignMatterPct);
    const fmPenalty = excessFm * std.foreignMatterPenaltyRate;
    const qualityDiscountFactor = this.round4(Math.max(0.5, 1.0 - fmPenalty));

    const effectiveUnitPrice = this.round2(baseUnitPrice * qualityDiscountFactor);
    const totalPayableValue = this.round2(adjustedWeightKg * effectiveUnitPrice);

    return {
      netWeightKg,
      standardMoistureTargetPct: standardMoisturePct,
      adjustedStandardWeightKg: adjustedWeightKg,
      shrinkageAllowanceKg,
      qualityDiscountFactor,
      effectiveUnitPrice,
      totalPayableValue
    };
  }

  // ==========================================
  // 3. INVENTORY & STORAGE DERIVATIONS
  // ==========================================

  public static calculateInventoryShrinkageRate(intakeKg: number, dispatchKg: number): number {
    if (intakeKg <= 0) return 0;
    const loss = intakeKg - dispatchKg;
    return this.round2((loss / intakeKg) * 100.0);
  }

  public static calculateInventoryTurnover(cogs: number, averageInventoryValue: number): number {
    if (averageInventoryValue <= 0) return 0;
    return this.round2(cogs / averageInventoryValue);
  }

  public static calculateDaysSalesOfInventory(inventoryTurnover: number): number {
    if (inventoryTurnover <= 0) return 0;
    return this.round2(365.0 / inventoryTurnover);
  }

  // ==========================================
  // 4. FINANCIAL & MARGIN DERIVATIONS
  // ==========================================

  public static calculateFarmerGrossMarginPerHectare(
    grossRevenue: number,
    inputCosts: number,
    laborCosts: number,
    farmHectares: number
  ): number {
    if (farmHectares <= 0) return 0;
    const netMargin = grossRevenue - (inputCosts + laborCosts);
    return this.round2(netMargin / farmHectares);
  }

  public static calculateAggregatorNetOperatingMargin(
    salesRevenue: number,
    procurementOutlay: number,
    logisticsCost: number,
    handlingCost: number,
    transitLossCost: number
  ): { netMargin: number; marginPct: number } {
    const totalOutlay = procurementOutlay + logisticsCost + handlingCost + transitLossCost;
    const netMargin = this.round2(salesRevenue - totalOutlay);
    const marginPct = salesRevenue > 0 ? this.round2((netMargin / salesRevenue) * 100.0) : 0;
    return { netMargin, marginPct };
  }

  public static calculateLoanRepaymentCoverageRatio(harvestPayableValue: number, totalDebtOutstanding: number): number {
    if (totalDebtOutstanding <= 0) return 999.0; // Fully covered / no debt
    return this.round2(harvestPayableValue / totalDebtOutstanding);
  }

  // ==========================================
  // 5. FINANCING-READINESS INDEX (FRI)
  // ==========================================

  public static calculateFinancingReadinessIndex(params: {
    partyId: string;
    historicalYieldVariancePct: number; // e.g. -5% vs agro-baseline
    consecutiveSuccessfulSeasons: number; // e.g. 3 seasons
    averageQualityGradeScore: number; // e.g. 90 (Grade 1 = 100, Grade 2 = 75, Grade 3 = 50)
    loanRepaymentCoverageRatio: number; // e.g. 1.85
    kycTierScore: number; // TIER_3 = 100, TIER_2 = 70, TIER_1 = 40
    annualTurnover: number;
    currency?: string;
  }): FinancingReadinessProfile {
    // 1. Production Reliability (Weight 0.25)
    // Baseline 70 + variance adjustment (capped at 0 - 100)
    let pr = 70 + params.historicalYieldVariancePct;
    pr = Math.min(100, Math.max(0, pr));

    // 2. Transaction Regularity (Weight 0.25)
    // 25 pts per season, max 100
    const tr = Math.min(100, params.consecutiveSuccessfulSeasons * 25);

    // 3. Quality Compliance (Weight 0.15)
    const qc = Math.min(100, Math.max(0, params.averageQualityGradeScore));

    // 4. Debt & Recovery Capacity (Weight 0.20)
    // LRCR >= 1.5 -> 100 pts, 1.2 -> 80 pts, 1.0 -> 60 pts, < 1.0 -> 20 pts
    let dc = 50;
    if (params.loanRepaymentCoverageRatio >= 1.5) dc = 100;
    else if (params.loanRepaymentCoverageRatio >= 1.2) dc = 80;
    else if (params.loanRepaymentCoverageRatio >= 1.0) dc = 60;
    else dc = 25;

    // 5. KYC & Collateral Verification (Weight 0.15)
    const kv = Math.min(100, Math.max(0, params.kycTierScore));

    // Composite Weighted Score
    const compositeScore = this.round2(
      (pr * 0.25) +
      (tr * 0.25) +
      (qc * 0.15) +
      (dc * 0.20) +
      (kv * 0.15)
    );

    // Risk Categorization
    let riskCategory: 'PRIME_A' | 'SUBPRIME_B' | 'WATCHLIST_C' | 'UNBANKABLE_D';
    let capacityFactor = 0.0;

    if (compositeScore >= 80.0) {
      riskCategory = 'PRIME_A';
      capacityFactor = 0.40; // Can borrow up to 40% of annual turnover
    } else if (compositeScore >= 65.0) {
      riskCategory = 'SUBPRIME_B';
      capacityFactor = 0.25;
    } else if (compositeScore >= 50.0) {
      riskCategory = 'WATCHLIST_C';
      capacityFactor = 0.10;
    } else {
      riskCategory = 'UNBANKABLE_D';
      capacityFactor = 0.0;
    }

    const creditCapacityCeiling = this.round2(params.annualTurnover * capacityFactor);

    const breakdown: FriScoreBreakdown = {
      productionReliability: {
        score: this.round2(pr),
        weight: 0.25,
        weightedValue: this.round2(pr * 0.25),
        details: `Yield variance against baseline: ${params.historicalYieldVariancePct}%`
      },
      transactionRegularity: {
        score: this.round2(tr),
        weight: 0.25,
        weightedValue: this.round2(tr * 0.25),
        details: `${params.consecutiveSuccessfulSeasons} consecutive seasons with verified platform sales`
      },
      qualityCompliance: {
        score: this.round2(qc),
        weight: 0.15,
        weightedValue: this.round2(qc * 0.15),
        details: `Average inspection grade rating: ${params.averageQualityGradeScore}/100`
      },
      debtRecoveryCapacity: {
        score: this.round2(dc),
        weight: 0.20,
        weightedValue: this.round2(dc * 0.20),
        details: `Loan Repayment Coverage Ratio: ${params.loanRepaymentCoverageRatio}x`
      },
      kycCollateralVerification: {
        score: this.round2(kv),
        weight: 0.15,
        weightedValue: this.round2(kv * 0.15),
        details: `KYC tier score: ${params.kycTierScore}/100`
      }
    };

    return {
      partyId: params.partyId,
      compositeFriScore: compositeScore,
      riskCategory,
      breakdown,
      creditCapacityCeiling,
      currency: params.currency || 'NGN',
      evaluatedAt: new Date().toISOString(),
      explainabilityLineageId: `lin_fri_${params.partyId}_${Date.now()}`
    };
  }
}
