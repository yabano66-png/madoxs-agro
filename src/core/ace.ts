/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * The Automatic Calculation Engine (ACE)
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements deterministic Level 1 derivations.
 * Zero user-entered calculated values allowed.
 *
 * Module 3 change: ACE now loads commodity standards from the shared
 * MatipRepository (commodity_master table) — eliminating the previous
 * hardcoded COMMODITY_STANDARDS dictionary (single-source-of-truth fix).
 *
 * Backward-compatibility: A static fallback registry is kept ONLY for
 * scenarios where no repository is injected (e.g. unit tests that pre-date
 * the repository wiring). It is NOT authoritative — the DB record wins.
 */

import type { FriScoreBreakdown, FinancingReadinessProfile } from '../types/intelligence.ts';
import type { MatipRepository } from '../database/in-memory-store.ts';
import type { CommodityMaster } from '../types/entities.ts';

// ──────────────────────────────────────────────────────────────
// STATIC FALLBACK — for test harness only, not authoritative
// ──────────────────────────────────────────────────────────────

export interface CommodityMoistureRule {
  standardMoisturePct: number;
  maxAcceptableMoisturePct: number;
  maxAcceptableForeignMatterPct: number;
  foreignMatterPenaltyRate: number; // Penalty per 1% excess foreign matter
}

/** @deprecated Use MatipRepository.getCommodityMaster() instead */
export const COMMODITY_STANDARDS: Record<string, CommodityMoistureRule> = {
  MAIZE:      { standardMoisturePct: 12.5, maxAcceptableMoisturePct: 15.0, maxAcceptableForeignMatterPct: 2.0, foreignMatterPenaltyRate: 0.01 },
  SOYBEANS:   { standardMoisturePct: 11.0, maxAcceptableMoisturePct: 13.5, maxAcceptableForeignMatterPct: 2.0, foreignMatterPenaltyRate: 0.015 },
  PADDY_RICE: { standardMoisturePct: 14.0, maxAcceptableMoisturePct: 16.0, maxAcceptableForeignMatterPct: 3.0, foreignMatterPenaltyRate: 0.01 },
  SORGHUM:    { standardMoisturePct: 12.0, maxAcceptableMoisturePct: 14.5, maxAcceptableForeignMatterPct: 2.5, foreignMatterPenaltyRate: 0.01 },
  SESAME:     { standardMoisturePct: 6.0,  maxAcceptableMoisturePct: 8.0,  maxAcceptableForeignMatterPct: 2.0, foreignMatterPenaltyRate: 0.02 },
  COWPEA:     { standardMoisturePct: 11.0, maxAcceptableMoisturePct: 13.0, maxAcceptableForeignMatterPct: 2.0, foreignMatterPenaltyRate: 0.015 },
};

const DEFAULT_RULE: CommodityMoistureRule = {
  standardMoisturePct: 12.5,
  maxAcceptableMoisturePct: 15.0,
  maxAcceptableForeignMatterPct: 2.0,
  foreignMatterPenaltyRate: 0.01,
};

// ──────────────────────────────────────────────────────────────
// ACE — AUTOMATIC CALCULATION ENGINE
// ──────────────────────────────────────────────────────────────

export class AutomaticCalculationEngine {
  private repo: MatipRepository | null = null;

  constructor(repo?: MatipRepository) {
    this.repo = repo ?? null;
  }

  /**
   * Load commodity rule from the repository (authoritative) with
   * transparent fallback to the static dictionary for test compatibility.
   */
  private getCommodityRule(commodityCode: string): CommodityMoistureRule {
    const key = commodityCode.toUpperCase();
    if (this.repo) {
      const master = this.repo.getCommodityMaster(key);
      if (master) return master as CommodityMoistureRule;
    }
    return COMMODITY_STANDARDS[key] ?? DEFAULT_RULE;
  }

  // ============================================================
  // STATIC HELPERS (rounding — used everywhere)
  // ============================================================

  /**
   * Round to 2 decimal places (commercial precision).
   */
  public static round2(val: number): number {
    return Math.round((val + Number.EPSILON) * 100) / 100;
  }

  /**
   * Round to 4 decimal places.
   */
  public static round4(val: number): number {
    return Math.round((val + Number.EPSILON) * 10000) / 10000;
  }

  // ============================================================
  // 1. AGRONOMIC & PRODUCTION DERIVATIONS
  // ============================================================

  public static calculateNetWeight(grossKg: number, tareKg: number): number {
    if (grossKg <= tareKg) {
      throw new Error(`Gross weight (${grossKg} kg) must be strictly greater than tare weight (${tareKg} kg).`);
    }
    return this.round2(grossKg - tareKg);
  }

  public calculateAdjustedStandardWeight(
    netKg: number,
    actualMoisturePct: number,
    commodityCode: string
  ): { adjustedWeightKg: number; shrinkageAllowanceKg: number; standardMoisturePct: number } {
    const std = this.getCommodityRule(commodityCode);

    if (actualMoisturePct > std.standardMoisturePct) {
      // Standard equilibrium formula:
      // Adjusted_Weight = Net_Weight × (100 − Actual_Moisture) / (100 − Standard_Moisture)
      const factor = (100 - actualMoisturePct) / (100 - std.standardMoisturePct);
      const adjustedWeightKg = AutomaticCalculationEngine.round2(netKg * factor);
      const shrinkageAllowanceKg = AutomaticCalculationEngine.round2(netKg - adjustedWeightKg);
      return { adjustedWeightKg, shrinkageAllowanceKg, standardMoisturePct: std.standardMoisturePct };
    }

    return { adjustedWeightKg: netKg, shrinkageAllowanceKg: 0, standardMoisturePct: std.standardMoisturePct };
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

  // ============================================================
  // 2. PROCUREMENT & QUALITY PRICING DERIVATIONS
  // ============================================================

  public calculateProcurementPricing(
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
    const netWeightKg = AutomaticCalculationEngine.calculateNetWeight(grossKg, tareKg);
    const { adjustedWeightKg, shrinkageAllowanceKg, standardMoisturePct } =
      this.calculateAdjustedStandardWeight(netWeightKg, moisturePct, commodityCode);

    const std = this.getCommodityRule(commodityCode);

    const excessFm = Math.max(0, foreignMatterPct - std.maxAcceptableForeignMatterPct);
    const fmPenalty = excessFm * std.foreignMatterPenaltyRate;
    const qualityDiscountFactor = AutomaticCalculationEngine.round4(Math.max(0.5, 1.0 - fmPenalty));

    const effectiveUnitPrice = AutomaticCalculationEngine.round2(baseUnitPrice * qualityDiscountFactor);
    const totalPayableValue = AutomaticCalculationEngine.round2(adjustedWeightKg * effectiveUnitPrice);

    return {
      netWeightKg,
      standardMoistureTargetPct: standardMoisturePct,
      adjustedStandardWeightKg: adjustedWeightKg,
      shrinkageAllowanceKg,
      qualityDiscountFactor,
      effectiveUnitPrice,
      totalPayableValue,
    };
  }

  // ============================================================
  // 3. INVENTORY & STORAGE DERIVATIONS
  // ============================================================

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

  // ============================================================
  // 4. FINANCIAL & MARGIN DERIVATIONS
  // ============================================================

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

  public static calculateLoanRepaymentCoverageRatio(
    harvestPayableValue: number,
    totalDebtOutstanding: number
  ): number {
    if (totalDebtOutstanding <= 0) return 999.0;
    return this.round2(harvestPayableValue / totalDebtOutstanding);
  }

  // ============================================================
  // 5. FINANCING-READINESS INDEX (FRI)
  // ============================================================

  public static calculateFinancingReadinessIndex(params: {
    partyId: string;
    historicalYieldVariancePct: number;
    consecutiveSuccessfulSeasons: number;
    averageQualityGradeScore: number;
    loanRepaymentCoverageRatio: number;
    kycTierScore: number;
    annualTurnover: number;
    currency?: string;
  }): FinancingReadinessProfile {
    // 1. Production Reliability (Weight 0.25)
    let pr = 70 + params.historicalYieldVariancePct;
    pr = Math.min(100, Math.max(0, pr));

    // 2. Transaction Regularity (Weight 0.25)
    const tr = Math.min(100, params.consecutiveSuccessfulSeasons * 25);

    // 3. Quality Compliance (Weight 0.15)
    const qc = Math.min(100, Math.max(0, params.averageQualityGradeScore));

    // 4. Debt & Recovery Capacity (Weight 0.20)
    let dc = 50;
    if (params.loanRepaymentCoverageRatio >= 1.5) dc = 100;
    else if (params.loanRepaymentCoverageRatio >= 1.2) dc = 80;
    else if (params.loanRepaymentCoverageRatio >= 1.0) dc = 60;
    else dc = 25;

    // 5. KYC & Collateral Verification (Weight 0.15)
    const kv = Math.min(100, Math.max(0, params.kycTierScore));

    const compositeScore = this.round2(
      (pr * 0.25) + (tr * 0.25) + (qc * 0.15) + (dc * 0.20) + (kv * 0.15)
    );

    let riskCategory: 'PRIME_A' | 'GROWTH_B' | 'CAUTION_C' | 'HIGH_RISK_D';
    let capacityFactor = 0.0;

    if (compositeScore >= 80.0) {
      riskCategory = 'PRIME_A';
      capacityFactor = 0.40;
    } else if (compositeScore >= 65.0) {
      riskCategory = 'GROWTH_B';
      capacityFactor = 0.25;
    } else if (compositeScore >= 50.0) {
      riskCategory = 'CAUTION_C';
      capacityFactor = 0.10;
    } else {
      riskCategory = 'HIGH_RISK_D';
      capacityFactor = 0.0;
    }

    const creditCapacityCeiling = this.round2(params.annualTurnover * capacityFactor);

    const breakdown: FriScoreBreakdown = {
      productionReliability: { score: this.round2(pr), weight: 0.25 },
      transactionRegularity: { score: this.round2(tr), weight: 0.25 },
      qualityCompliance: { score: this.round2(qc), weight: 0.15 },
      debtRecoveryCapacity: { score: this.round2(dc), weight: 0.20 },
      kycCollateralVerification: { score: this.round2(kv), weight: 0.15 },
    };

    return {
      profileId: `fri_${params.partyId}_${Date.now()}`,
      partyId: params.partyId,
      compositeFriScore: compositeScore,
      riskCategory,
      creditCapacityCeiling,
      breakdown,
      evaluatedAt: new Date().toISOString(),
    };
  }
}
