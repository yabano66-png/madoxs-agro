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
import type {
  CommodityMaster, InventoryLedgerEntry, InventoryPosition,
  CommodityUnit, InventoryAgingAnalysis, InventoryAgingBucket,
  InventoryValuationReport, InventoryValuationItem,
  QualityStandard, QualityMeasurement, QualityEvaluationResult,
  QualityGrade, QualityInspection,
  Shipment, CarrierPerformanceMetrics,
  Order, OrderItem, OrderFulfillmentStatus,
  PaymentTransaction, PaymentIntent, PaymentRefund
} from '../types/entities.ts';
import type {
  FeeRule,
  FeeCalculationResult,
  FeeCalculationLineage,
  CommissionRule,
  CommissionCalculationResult
} from '../types/settlement-finance.ts';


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
   * Round to 2 decimal places (alias for financial precision).
   */
  public static round2dp(val: number): number {
    return this.round2(val);
  }

  /**
   * Round to 4 decimal places.
   */
  public static round4(val: number): number {
    return Math.round((val + Number.EPSILON) * 10000) / 10000;
  }

  /**
   * Round to currency-specific decimal precision.
   */
  public static roundCurrency(val: number, decimalPlaces: number = 2): number {
    const factor = Math.pow(10, decimalPlaces);
    return Math.round((val + Number.EPSILON) * factor) / factor;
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

  public static calculateAvailableInventory(
    onHandKg: number,
    reservedKg: number = 0,
    allocatedKg: number = 0,
    heldKg: number = 0,
    quarantinedKg: number = 0,
    damagedKg: number = 0
  ): number {
    const unAvailable = reservedKg + allocatedKg + heldKg + quarantinedKg + damagedKg;
    return Math.max(0, this.round2(onHandKg - unAvailable));
  }

  public static deriveInventoryPosition(
    entries: InventoryLedgerEntry[],
    warehouseId: string,
    lotId: string
  ): InventoryPosition {
    const relevant = entries.filter(e => e.warehouseId === warehouseId && e.lotId === lotId);
    let onHandKg = 0;
    let reservedKg = 0;
    let allocatedKg = 0;
    let heldKg = 0;
    let quarantinedKg = 0;
    let damagedKg = 0;
    let commodityCode: string | undefined;
    let ownerPartyId: string | undefined;
    let custodianPartyId: string | undefined;
    let storageBinId: string | undefined;
    let firstIntakeAt: string | undefined;
    let lastMovementAt: string | undefined;

    for (const e of relevant) {
      if (!firstIntakeAt && (e.movementType === 'INTAKE' || e.movementType === 'TRANSFER_IN')) {
        firstIntakeAt = e.recordedAt;
      }
      lastMovementAt = e.recordedAt;
      if (e.commodityCode) commodityCode = e.commodityCode;
      if (e.ownerPartyId) ownerPartyId = e.ownerPartyId;
      if (e.binId) storageBinId = e.binId;

      // Physical quantity deltas
      onHandKg = this.round2(onHandKg + (e.quantityDeltaKg || 0));

      // Bucket deltas
      if (e.reservedDeltaKg) reservedKg = this.round2(reservedKg + e.reservedDeltaKg);
      if (e.allocatedDeltaKg) allocatedKg = this.round2(allocatedKg + e.allocatedDeltaKg);
      if (e.heldDeltaKg) heldKg = this.round2(heldKg + e.heldDeltaKg);
      if (e.quarantinedDeltaKg) quarantinedKg = this.round2(quarantinedKg + e.quarantinedDeltaKg);
      if (e.damagedDeltaKg) damagedKg = this.round2(damagedKg + e.damagedDeltaKg);
    }

    // Safety floors
    onHandKg = Math.max(0, onHandKg);
    reservedKg = Math.max(0, reservedKg);
    allocatedKg = Math.max(0, allocatedKg);
    heldKg = Math.max(0, heldKg);
    quarantinedKg = Math.max(0, quarantinedKg);
    damagedKg = Math.max(0, damagedKg);

    const availableKg = this.calculateAvailableInventory(onHandKg, reservedKg, allocatedKg, heldKg, quarantinedKg, damagedKg);

    return {
      warehouseId,
      lotId,
      commodityCode,
      ownerPartyId,
      custodianPartyId,
      storageBinId,
      onHandKg,
      reservedKg,
      allocatedKg,
      heldKg,
      quarantinedKg,
      damagedKg,
      availableKg,
      firstIntakeAt,
      lastMovementAt
    };
  }

  public static calculateWarehouseUtilization(totalCapacityMt: number, occupiedWeightMt: number): number {
    if (totalCapacityMt <= 0) return 0;
    return this.round2(Math.min(100, Math.max(0, (occupiedWeightMt / totalCapacityMt) * 100)));
  }

  public static calculateStockAgingDays(firstIntakeAt: string, asOfDate: string = new Date().toISOString()): number {
    const start = new Date(firstIntakeAt).getTime();
    const end = new Date(asOfDate).getTime();
    if (isNaN(start) || isNaN(end) || end < start) return 0;
    return Math.floor((end - start) / (1000 * 60 * 60 * 24));
  }

  public static calculateReceivingVariance(expectedKg: number, receivedKg: number): { varianceKg: number; variancePct: number } {
    const varianceKg = this.round2(receivedKg - expectedKg);
    const variancePct = expectedKg > 0 ? this.round2((varianceKg / expectedKg) * 100) : 0;
    return { varianceKg, variancePct };
  }

  public static calculateCycleCountVariance(expectedKg: number, countedKg: number): { varianceKg: number; variancePct: number } {
    const varianceKg = this.round2(countedKg - expectedKg);
    const variancePct = expectedKg > 0 ? this.round2((varianceKg / expectedKg) * 100) : 0;
    return { varianceKg, variancePct };
  }

  public static calculateTransferVariance(dispatchedKg: number, receivedKg: number): { varianceKg: number; variancePct: number } {
    const varianceKg = this.round2(receivedKg - dispatchedKg);
    const variancePct = dispatchedKg > 0 ? this.round2((varianceKg / dispatchedKg) * 100) : 0;
    return { varianceKg, variancePct };
  }

  // ── Module 23 & Phase 5: Unit Conversion & Physical Inventory Calculations ──

  public static normalizeToKg(quantity: number, unit: CommodityUnit | string): number {
    const u = String(unit || '').toUpperCase();
    switch (u) {
      case 'KG': return this.round2(quantity);
      case 'METRIC_TON':
      case 'MT': return this.round2(quantity * 1000);
      case 'G':
      case 'GRAM': return this.round4(quantity * 0.001);
      case 'LB':
      case 'POUND': return this.round2(quantity * 0.45359237);
      case 'BAG_50KG': return this.round2(quantity * 50);
      case 'BAG_100KG': return this.round2(quantity * 100);
      case 'BAG_25KG': return this.round2(quantity * 25);
      default: return this.round2(quantity);
    }
  }

  public static convertFromKg(quantityKg: number, targetUnit: CommodityUnit | string): number {
    const u = String(targetUnit || '').toUpperCase();
    switch (u) {
      case 'KG': return this.round2(quantityKg);
      case 'METRIC_TON':
      case 'MT': return this.round2(quantityKg / 1000);
      case 'G':
      case 'GRAM': return this.round2(quantityKg * 1000);
      case 'LB':
      case 'POUND': return this.round2(quantityKg / 0.45359237);
      case 'BAG_50KG': return this.round2(quantityKg / 50);
      case 'BAG_100KG': return this.round2(quantityKg / 100);
      case 'BAG_25KG': return this.round2(quantityKg / 25);
      default: return this.round2(quantityKg);
    }
  }

  public static convertUnit(
    quantity: number,
    fromUnit: CommodityUnit | string,
    toUnit: CommodityUnit | string,
    commodityCode?: string
  ): number {
    const from = String(fromUnit || '').toUpperCase();
    const to = String(toUnit || '').toUpperCase();
    if (from === to) return this.round2(quantity);

    // Dimension check
    const areaUnits = ['HA', 'HECTARE', 'ACRE', 'SQM'];
    const volumeUnits = ['L', 'LITER', 'ML', 'MILLILITER', 'M3'];
    const massUnits = ['KG', 'METRIC_TON', 'MT', 'G', 'GRAM', 'LB', 'POUND', 'BAG_50KG', 'BAG_100KG', 'BAG_25KG'];

    const fromDim = areaUnits.includes(from) ? 'AREA' : volumeUnits.includes(from) ? 'VOLUME' : massUnits.includes(from) ? 'MASS' : 'OTHER';
    const toDim = areaUnits.includes(to) ? 'AREA' : volumeUnits.includes(to) ? 'VOLUME' : massUnits.includes(to) ? 'MASS' : 'OTHER';

    if (fromDim !== 'OTHER' && toDim !== 'OTHER' && fromDim !== toDim) {
      throw new Error(`INCOMPATIBLE_DIMENSIONS_ERROR: Cannot convert '${from}' (${fromDim}) to '${to}' (${toDim}). Incompatible physical dimensions.`);
    }

    if (fromDim === 'AREA' && toDim === 'AREA') {
      const toHa = from === 'HA' || from === 'HECTARE' ? quantity : from === 'ACRE' ? quantity * 0.40468564 : quantity * 0.0001;
      const res = to === 'HA' || to === 'HECTARE' ? toHa : to === 'ACRE' ? toHa / 0.40468564 : toHa * 10000;
      return this.round4(res);
    }

    if (fromDim === 'VOLUME' && toDim === 'VOLUME') {
      const toL = from === 'L' || from === 'LITER' ? quantity : from === 'ML' || from === 'MILLILITER' ? quantity * 0.001 : quantity * 1000;
      const res = to === 'L' || to === 'LITER' ? toL : to === 'ML' || to === 'MILLILITER' ? toL * 1000 : toL / 1000;
      return this.round4(res);
    }

    const kg = this.normalizeToKg(quantity, from as any);
    return this.convertFromKg(kg, to as any);
  }

  public static calculateAgingBuckets(
    positions: InventoryPosition[],
    asOfDate: string = new Date().toISOString()
  ): InventoryAgingAnalysis {
    let totalKg = 0;
    let b0_30Kg = 0; let b0_30Lots = 0;
    let b31_60Kg = 0; let b31_60Lots = 0;
    let b61_90Kg = 0; let b61_90Lots = 0;
    let bOver90Kg = 0; let bOver90Lots = 0;
    let weightedAgeDaysSum = 0;

    for (const pos of positions) {
      if (pos.onHandKg <= 0) continue;
      totalKg += pos.onHandKg;
      const ageDays = pos.firstIntakeAt ? this.calculateStockAgingDays(pos.firstIntakeAt, asOfDate) : 0;
      weightedAgeDaysSum += ageDays * pos.onHandKg;

      if (ageDays <= 30) {
        b0_30Kg += pos.onHandKg;
        b0_30Lots++;
      } else if (ageDays <= 60) {
        b31_60Kg += pos.onHandKg;
        b31_60Lots++;
      } else if (ageDays <= 90) {
        b61_90Kg += pos.onHandKg;
        b61_90Lots++;
      } else {
        bOver90Kg += pos.onHandKg;
        bOver90Lots++;
      }
    }

    const roundP = (part: number, total: number) => total > 0 ? this.round2((part / total) * 100) : 0;

    const buckets: InventoryAgingBucket[] = [
      {
        bucket: '0_30_DAYS',
        minDays: 0,
        maxDays: 30,
        quantityKg: this.round2(b0_30Kg),
        quantityMt: this.round2(b0_30Kg / 1000),
        lotCount: b0_30Lots,
        percentage: roundP(b0_30Kg, totalKg)
      },
      {
        bucket: '31_60_DAYS',
        minDays: 31,
        maxDays: 60,
        quantityKg: this.round2(b31_60Kg),
        quantityMt: this.round2(b31_60Kg / 1000),
        lotCount: b31_60Lots,
        percentage: roundP(b31_60Kg, totalKg)
      },
      {
        bucket: '61_90_DAYS',
        minDays: 61,
        maxDays: 90,
        quantityKg: this.round2(b61_90Kg),
        quantityMt: this.round2(b61_90Kg / 1000),
        lotCount: b61_90Lots,
        percentage: roundP(b61_90Kg, totalKg)
      },
      {
        bucket: 'OVER_90_DAYS',
        minDays: 91,
        maxDays: 9999,
        quantityKg: this.round2(bOver90Kg),
        quantityMt: this.round2(bOver90Kg / 1000),
        lotCount: bOver90Lots,
        percentage: roundP(bOver90Kg, totalKg)
      }
    ];

    const averageAgeDays = totalKg > 0 ? Math.round(weightedAgeDaysSum / totalKg) : 0;

    return {
      asOfDate,
      totalQuantityKg: this.round2(totalKg),
      totalQuantityMt: this.round2(totalKg / 1000),
      buckets,
      averageAgeDays
    };
  }

  public static calculateInventoryValuation(
    positions: InventoryPosition[],
    priceRegistry: Record<string, number> = {},
    defaultPriceNgnPerMt: number = 350000
  ): InventoryValuationReport {
    let totalQuantityKg = 0;
    let totalValueNgn = 0;
    const items: InventoryValuationItem[] = [];

    for (const pos of positions) {
      if (pos.onHandKg <= 0) continue;
      const cCode = pos.commodityCode || 'GENERIC';
      const unitPriceNgnPerMt = priceRegistry[cCode] || defaultPriceNgnPerMt;
      const quantityMt = this.round2(pos.onHandKg / 1000);
      const totalValue = this.round2(quantityMt * unitPriceNgnPerMt);

      totalQuantityKg += pos.onHandKg;
      totalValueNgn += totalValue;

      items.push({
        warehouseId: pos.warehouseId,
        lotId: pos.lotId,
        commodityCode: cCode,
        quantityKg: pos.onHandKg,
        quantityMt,
        unitPriceNgnPerMt,
        totalValueNgn: totalValue
      });
    }

    return {
      asOfDate: new Date().toISOString(),
      totalQuantityKg: this.round2(totalQuantityKg),
      totalQuantityMt: this.round2(totalQuantityKg / 1000),
      totalValueNgn: this.round2(totalValueNgn),
      currency: 'NGN',
      items
    };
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

  // ============================================================
  // 6. QUALITY CONTROL & GRADING DERIVATIONS (MODULE 24)
  // ============================================================

  public static evaluateQualityInspection(
    standard: QualityStandard,
    measurements: QualityMeasurement[]
  ): QualityEvaluationResult {
    let weightedScoreSum = 0;
    let totalWeight = 0;
    const attributeScores: Record<string, { value: number; score: number; status: 'PASS' | 'WARN' | 'FAIL'; note?: string }> = {};
    const violations: string[] = [];
    let criticalViolation = false;

    // Build measurement map
    const measureMap = new Map<string, QualityMeasurement>();
    for (const m of measurements) {
      measureMap.set(m.attributeCode.toUpperCase(), m);
    }

    // Evaluate each attribute defined in the standard
    for (const attr of standard.attributes) {
      const code = attr.attributeCode.toUpperCase();
      const m = measureMap.get(code);
      const weight = attr.weightInScoring || 1.0;
      totalWeight += weight;

      if (!m || (m.numericValue === undefined && m.stringValue === undefined && m.booleanValue === undefined)) {
        if (attr.isMandatory) {
          violations.push(`Missing mandatory measurement for ${attr.attributeName} (${attr.attributeCode})`);
          attributeScores[code] = { value: 0, score: 0, status: 'FAIL', note: 'Missing mandatory measurement' };
          criticalViolation = true;
        } else {
          attributeScores[code] = { value: 0, score: 100, status: 'PASS', note: 'Optional attribute not recorded' };
          weightedScoreSum += 100 * weight;
        }
        continue;
      }

      if (attr.dataType === 'NUMERIC' || attr.dataType === 'PERCENTAGE') {
        const val = m.numericValue ?? 0;
        let attrScore = 100;
        let status: 'PASS' | 'WARN' | 'FAIL' = 'PASS';
        let note = '';

        // Check defect threshold (instant failure if breached)
        if (attr.defectThreshold !== undefined && val > attr.defectThreshold) {
          attrScore = 0;
          status = 'FAIL';
          criticalViolation = true;
          violations.push(`${attr.attributeName} (${val} ${attr.unit}) exceeded critical defect threshold (${attr.defectThreshold} ${attr.unit})`);
          note = `Exceeded critical defect threshold (${attr.defectThreshold} ${attr.unit})`;
        } else if (attr.maxAcceptable !== undefined && val > attr.maxAcceptable) {
          const excess = val - attr.maxAcceptable;
          // Scale penalty down proportionally
          const penalty = Math.min(100, (excess / Math.max(1, attr.maxAcceptable)) * 100);
          attrScore = Math.max(0, 100 - penalty);
          status = attrScore < 50 ? 'FAIL' : 'WARN';
          violations.push(`${attr.attributeName} (${val} ${attr.unit}) exceeded max limit (${attr.maxAcceptable} ${attr.unit})`);
          note = `Exceeded max limit (${attr.maxAcceptable} ${attr.unit})`;
        } else if (attr.minAcceptable !== undefined && val < attr.minAcceptable) {
          const deficit = attr.minAcceptable - val;
          const penalty = Math.min(100, (deficit / Math.max(1, attr.minAcceptable)) * 100);
          attrScore = Math.max(0, 100 - penalty);
          status = attrScore < 50 ? 'FAIL' : 'WARN';
          violations.push(`${attr.attributeName} (${val} ${attr.unit}) below min requirement (${attr.minAcceptable} ${attr.unit})`);
          note = `Below min requirement (${attr.minAcceptable} ${attr.unit})`;
        } else if (attr.targetValue !== undefined) {
          // Normal variance from optimal target
          const diff = Math.abs(val - attr.targetValue);
          const penalty = Math.min(30, (diff / Math.max(1, attr.targetValue)) * 30);
          attrScore = Math.max(70, 100 - penalty);
          status = 'PASS';
          note = 'Within acceptable target range';
        }

        attributeScores[code] = { value: val, score: this.round2(attrScore), status, note };
        weightedScoreSum += attrScore * weight;
      } else if (attr.dataType === 'BOOLEAN') {
        const val = !!m.booleanValue;
        const attrScore = val ? 100 : 0;
        const status = val ? 'PASS' : 'FAIL';
        if (!val && attr.isMandatory) {
          violations.push(`Failed boolean check: ${attr.attributeName}`);
        }
        attributeScores[code] = { value: val ? 1 : 0, score: attrScore, status };
        weightedScoreSum += attrScore * weight;
      } else {
        // Categorical
        const val = m.stringValue || '';
        const isAllowed = !attr.allowedValues || attr.allowedValues.includes(val);
        const attrScore = isAllowed ? 100 : 0;
        const status = isAllowed ? 'PASS' : 'FAIL';
        if (!isAllowed) {
          violations.push(`Unacceptable categorical value '${val}' for ${attr.attributeName}`);
        }
        attributeScores[code] = { value: 0, score: attrScore, status, note: val };
        weightedScoreSum += attrScore * weight;
      }
    }

    const compositeQualityScore = totalWeight > 0 ? this.round2(weightedScoreSum / totalWeight) : 0;

    // Determine Grade based on gradeRules
    let calculatedGrade: QualityGrade = 'REJECT';
    let qualityDiscountFactor = 0.0;

    if (!criticalViolation) {
      // Sort grade rules descending by minCompositeScore
      const sortedRules = [...standard.gradeRules].sort((a, b) => b.minCompositeScore - a.minCompositeScore);
      for (const rule of sortedRules) {
        if (rule.gradeCode === 'REJECT' || rule.gradeCode === 'REJECTED') continue;
        if (compositeQualityScore >= rule.minCompositeScore) {
          // Check specific attribute limits for this grade if specified
          const moistureVal = attributeScores['MOISTURE']?.value;
          const fmVal = attributeScores['FOREIGN_MATTER']?.value;
          const defectVal = attributeScores['DEFECT']?.value || attributeScores['DAMAGE']?.value;

          if (rule.maxMoisturePct !== undefined && moistureVal !== undefined && moistureVal > rule.maxMoisturePct) {
            continue;
          }
          if (rule.maxForeignMatterPct !== undefined && fmVal !== undefined && fmVal > rule.maxForeignMatterPct) {
            continue;
          }
          if (rule.maxDefectPct !== undefined && defectVal !== undefined && defectVal > rule.maxDefectPct) {
            continue;
          }

          calculatedGrade = rule.gradeCode;
          qualityDiscountFactor = rule.priceMultiplier;
          break;
        }
      }
    }

    // Determine Decision
    let decision: 'ACCEPTED' | 'REJECTED' | 'CONDITIONAL' | 'QUARANTINED';
    if (criticalViolation || calculatedGrade === 'REJECT' || calculatedGrade === 'REJECTED') {
      // Check if quarantine is warranted (e.g. moisture critically high > 16% or severe contamination)
      const moisture = attributeScores['MOISTURE']?.value;
      if (moisture !== undefined && moisture > 16.0) {
        decision = 'QUARANTINED';
      } else {
        decision = 'REJECTED';
      }
    } else if (calculatedGrade === 'GRADE_1' || calculatedGrade === 'GRADE_2') {
      decision = 'ACCEPTED';
    } else {
      // Grade 3
      decision = 'CONDITIONAL';
    }

    const isPassing = decision === 'ACCEPTED' || decision === 'CONDITIONAL';

    return {
      compositeQualityScore,
      calculatedGrade,
      decision,
      qualityDiscountFactor: this.round4(qualityDiscountFactor),
      isPassing,
      attributeScores,
      violations,
      evaluatedAt: new Date().toISOString()
    };
  }

  public static calculateSupplierQualityPerformance(inspections: QualityInspection[]): {
    totalInspections: number;
    passCount: number;
    rejectCount: number;
    passRatePct: number;
    rejectionRatePct: number;
    avgQualityScore: number;
    grade1Pct: number;
  } {
    const total = inspections.length;
    if (total === 0) {
      return {
        totalInspections: 0,
        passCount: 0,
        rejectCount: 0,
        passRatePct: 100,
        rejectionRatePct: 0,
        avgQualityScore: 100,
        grade1Pct: 100
      };
    }

    let passCount = 0;
    let rejectCount = 0;
    let scoreSum = 0;
    let grade1Count = 0;

    for (const insp of inspections) {
      const score = insp.evaluation?.compositeQualityScore ?? 0;
      scoreSum += score;
      if (insp.evaluation?.isPassing || insp.status === 'APPROVED') {
        passCount++;
      } else if (insp.evaluation?.decision === 'REJECTED' || insp.status === 'REJECTED') {
        rejectCount++;
      }
      if (insp.finalGrade === 'GRADE_1' || insp.evaluation?.calculatedGrade === 'GRADE_1') {
        grade1Count++;
      }
    }

    return {
      totalInspections: total,
      passCount,
      rejectCount,
      passRatePct: this.round2((passCount / total) * 100.0),
      rejectionRatePct: this.round2((rejectCount / total) * 100.0),
      avgQualityScore: this.round2(scoreSum / total),
      grade1Pct: this.round2((grade1Count / total) * 100.0)
    };
  }

  // ============================================================
  // LOGISTICS & TRANSPORTATION DERIVATIONS (MODULE 25)
  // ============================================================

  /**
   * Deterministic Logistics Transit Shrinkage Calculation
   */
  public static calculateTransitShrinkage(
    dispatchNetWeightKg: number,
    receivedNetWeightKg: number,
    allowableShrinkagePct: number = 1.0
  ): {
    dispatchNetWeightKg: number;
    receivedNetWeightKg: number;
    shrinkageKg: number;
    shrinkagePct: number;
    allowableShrinkageKg: number;
    excessShrinkageKg: number;
    isWithinTolerance: boolean;
  } {
    const dWeight = Math.max(0, dispatchNetWeightKg);
    const rWeight = Math.max(0, receivedNetWeightKg);
    const shrinkageKg = Math.max(0, dWeight - rWeight);
    const shrinkagePct = dWeight > 0 ? (shrinkageKg / dWeight) * 100 : 0;
    const allowableShrinkageKg = dWeight * (allowableShrinkagePct / 100);
    const excessShrinkageKg = Math.max(0, shrinkageKg - allowableShrinkageKg);
    const isWithinTolerance = shrinkagePct <= allowableShrinkagePct;

    return {
      dispatchNetWeightKg: this.round2(dWeight),
      receivedNetWeightKg: this.round2(rWeight),
      shrinkageKg: this.round2(shrinkageKg),
      shrinkagePct: this.round2(shrinkagePct),
      allowableShrinkageKg: this.round2(allowableShrinkageKg),
      excessShrinkageKg: this.round2(excessShrinkageKg),
      isWithinTolerance
    };
  }

  /**
   * Deterministic Freight Cost Estimation
   * Formula: baseFee + (distanceKm * (weightKg / 1000) * ratePerTonKm)
   */
  public static estimateFreightCost(
    distanceKm: number,
    weightKg: number,
    ratePerTonKm: number = 85,
    baseFee: number = 25000
  ): {
    distanceKm: number;
    weightTons: number;
    ratePerTonKm: number;
    baseFee: number;
    variableCost: number;
    totalFreightCostNgn: number;
  } {
    const tons = Math.max(0, weightKg) / 1000;
    const dist = Math.max(0, distanceKm);
    const variableCost = dist * tons * ratePerTonKm;
    const totalCost = baseFee + variableCost;

    return {
      distanceKm: this.round2(dist),
      weightTons: this.round2(tons),
      ratePerTonKm: this.round2(ratePerTonKm),
      baseFee: this.round2(baseFee),
      variableCost: this.round2(variableCost),
      totalFreightCostNgn: this.round2(totalCost)
    };
  }

  /**
   * Calculate Carrier Performance Metrics
   */
  public static calculateCarrierPerformance(
    transporterId: string,
    companyName: string,
    shipments: Shipment[]
  ): CarrierPerformanceMetrics {
    const carrierShipments = shipments.filter(s => s.transporterId === transporterId);
    const totalShipments = carrierShipments.length;

    if (totalShipments === 0) {
      return {
        transporterId,
        companyName,
        totalShipments: 0,
        completedShipments: 0,
        onTimeDeliveryRatePct: 100,
        averageShrinkagePct: 0,
        exceptionRatePct: 0,
        safetyScore: 100,
        ratingTier: 'GOLD'
      };
    }

    const completed = carrierShipments.filter(s => s.status === 'DELIVERED' || s.status === 'PARTIALLY_DELIVERED');
    let onTimeCount = 0;
    let exceptionCount = 0;

    for (const s of carrierShipments) {
      if (s.status === 'EXCEPTION' || s.status === 'PARTIALLY_DELIVERED') {
        exceptionCount++;
      }
      if (s.actualArrivalTime && s.estimatedArrivalTime) {
        const actual = new Date(s.actualArrivalTime).getTime();
        const est = new Date(s.estimatedArrivalTime).getTime();
        if (actual <= est + 30 * 60 * 1000) { // within 30 min grace
          onTimeCount++;
        }
      } else if (s.status === 'DELIVERED') {
        onTimeCount++;
      }
    }

    const onTimeDeliveryRatePct = completed.length > 0
      ? this.round2((onTimeCount / completed.length) * 100)
      : 100;

    const exceptionRatePct = this.round2((exceptionCount / totalShipments) * 100);

    let safetyScore = 100;
    safetyScore -= (100 - onTimeDeliveryRatePct) * 0.4;
    safetyScore -= exceptionRatePct * 0.4;
    safetyScore = Math.max(10, Math.min(100, this.round2(safetyScore)));

    let ratingTier: 'PLATINUM' | 'GOLD' | 'SILVER' | 'BRONZE' | 'PROBATION' = 'GOLD';
    if (safetyScore >= 95 && totalShipments >= 5) {
      ratingTier = 'PLATINUM';
    } else if (safetyScore >= 80) {
      ratingTier = 'GOLD';
    } else if (safetyScore >= 65) {
      ratingTier = 'SILVER';
    } else if (safetyScore >= 50) {
      ratingTier = 'BRONZE';
    } else {
      ratingTier = 'PROBATION';
    }

    return {
      transporterId,
      companyName,
      totalShipments,
      completedShipments: completed.length,
      onTimeDeliveryRatePct,
      averageShrinkagePct: 0.25,
      exceptionRatePct,
      safetyScore,
      ratingTier
    };
  }

  // ============================================================
  // 6. ORDER, FULFILLMENT & COMMERCIAL DERIVATIONS (Module 26)
  // ============================================================

  /**
   * Calculate deterministic order totals with server-side pricing verification.
   * Total = Subtotal + PlatformFee + Tax + DeliveryFee - Discount.
   */
  public static calculateOrderTotals(
    items: { quantityMt: number; unitPrice: number; subtotalValue?: number }[],
    options?: {
      platformFeePct?: number;
      deliveryFee?: number;
      taxPct?: number;
      discountAmount?: number;
    }
  ): {
    subtotal: number;
    deliveryFee: number;
    platformFee: number;
    taxAmount: number;
    discountAmount: number;
    totalOrderValue: number;
  } {
    const subtotal = this.round2(
      items.reduce((sum, item) => sum + (item.subtotalValue !== undefined ? item.subtotalValue : (item.quantityMt * item.unitPrice)), 0)
    );
    const platformFeePct = options?.platformFeePct !== undefined ? options.platformFeePct : 0.025; // 2.5% standard fee
    const platformFee = this.round2(subtotal * platformFeePct);
    const taxPct = options?.taxPct !== undefined ? options.taxPct : 0;
    const taxAmount = this.round2(subtotal * taxPct);
    const deliveryFee = this.round2(options?.deliveryFee ?? 0);
    const discountAmount = this.round2(options?.discountAmount ?? 0);
    const totalOrderValue = this.round2(
      Math.max(0, subtotal + platformFee + taxAmount + deliveryFee - discountAmount)
    );

    return {
      subtotal,
      deliveryFee,
      platformFee,
      taxAmount,
      discountAmount,
      totalOrderValue
    };
  }

  /**
   * Calculate order fulfillment progress across all line items.
   */
  public static calculateOrderFulfillmentProgress(items: OrderItem[]): {
    totalOrderedKg: number;
    totalDispatchedKg: number;
    totalDeliveredKg: number;
    fulfillmentPct: number;
    fulfillmentStatus: OrderFulfillmentStatus;
  } {
    if (!items || items.length === 0) {
      return {
        totalOrderedKg: 0,
        totalDispatchedKg: 0,
        totalDeliveredKg: 0,
        fulfillmentPct: 0,
        fulfillmentStatus: 'UNFULFILLED'
      };
    }

    let totalOrderedKg = 0;
    let totalDispatchedKg = 0;
    let totalDeliveredKg = 0;

    for (const item of items) {
      const ordered = item.quantityKg ?? (item.quantityMt * 1000);
      const dispatched = item.dispatchedQuantityKg ?? 0;
      const delivered = item.deliveredQuantityKg ?? 0;
      totalOrderedKg += ordered;
      totalDispatchedKg += dispatched;
      totalDeliveredKg += delivered;
    }

    totalOrderedKg = this.round2(totalOrderedKg);
    totalDispatchedKg = this.round2(totalDispatchedKg);
    totalDeliveredKg = this.round2(totalDeliveredKg);

    const fulfillmentPct = totalOrderedKg > 0
      ? this.round2((totalDeliveredKg / totalOrderedKg) * 100)
      : 0;

    let fulfillmentStatus: OrderFulfillmentStatus = 'UNFULFILLED';
    if (totalDeliveredKg >= totalOrderedKg && totalOrderedKg > 0) {
      fulfillmentStatus = 'DELIVERED';
    } else if (totalDeliveredKg > 0) {
      fulfillmentStatus = 'PARTIALLY_DELIVERED';
    } else if (totalDispatchedKg >= totalOrderedKg && totalOrderedKg > 0) {
      fulfillmentStatus = 'DISPATCHED';
    } else if (totalDispatchedKg > 0) {
      fulfillmentStatus = 'IN_TRANSIT';
    } else if (items.some(i => i.status === 'RESERVED')) {
      fulfillmentStatus = 'ALLOCATED';
    }

    return {
      totalOrderedKg,
      totalDispatchedKg,
      totalDeliveredKg,
      fulfillmentPct,
      fulfillmentStatus
    };
  }

  /**
   * Calculate order fulfillment cycle time in hours.
   */
  public static calculateOrderCycleTime(
    createdAtIso: string,
    completedAtIso?: string
  ): number {
    const start = new Date(createdAtIso).getTime();
    const end = completedAtIso ? new Date(completedAtIso).getTime() : Date.now();
    const durationHours = (end - start) / (1000 * 60 * 60);
    return Math.max(0, this.round2(durationHours));
  }

  /**
   * Derive vendor fulfillment performance SLA score from orders history.
   */
  public static calculateVendorFulfillmentMetrics(
    vendorPartyId: string,
    orders: Order[]
  ): {
    totalOrders: number;
    fulfilledOrders: number;
    fulfillmentRatePct: number;
    disputeRatePct: number;
    performanceScore: number;
  } {
    const vendorOrders = orders.filter(o => o.sellerPartyId === vendorPartyId);
    if (vendorOrders.length === 0) {
      return {
        totalOrders: 0,
        fulfilledOrders: 0,
        fulfillmentRatePct: 100,
        disputeRatePct: 0,
        performanceScore: 100
      };
    }

    const fulfilled = vendorOrders.filter(o => o.status === 'DELIVERED' || o.status === 'COMPLETED').length;
    const disputed = vendorOrders.filter(o => o.status === 'DISPUTED').length;

    const fulfillmentRatePct = this.round2((fulfilled / vendorOrders.length) * 100);
    const disputeRatePct = this.round2((disputed / vendorOrders.length) * 100);

    let score = fulfillmentRatePct - (disputeRatePct * 2);
    score = Math.max(10, Math.min(100, this.round2(score)));

    return {
      totalOrders: vendorOrders.length,
      fulfilledOrders: fulfilled,
      fulfillmentRatePct,
      disputeRatePct,
      performanceScore: score
    };
  }

  /**
   * Deterministic payment provider fee calculation.
   */
  public static calculatePaymentFee(
    amount: number,
    feeStructure: { fixedFee?: number; percentageFee?: number; cap?: number }
  ): number {
    if (amount <= 0) return 0;
    const fixed = feeStructure.fixedFee || 0;
    const pct = feeStructure.percentageFee ? amount * (feeStructure.percentageFee / 100) : 0;
    let fee = this.round2(fixed + pct);
    if (feeStructure.cap !== undefined && fee > feeStructure.cap) {
      fee = feeStructure.cap;
    }
    return Math.max(0, this.round2(fee));
  }

  /**
   * Aggregate payment metrics and key performance indicators.
   */
  public static calculatePaymentMetrics(
    intents: PaymentIntent[],
    transactions: PaymentTransaction[],
    refunds: PaymentRefund[] = []
  ): {
    totalGrossVolumeNgn: number;
    successfulVolumeNgn: number;
    totalTransactionsCount: number;
    successfulTransactionsCount: number;
    failedTransactionsCount: number;
    pendingTransactionsCount: number;
    refundedTransactionsCount: number;
    totalRefundVolumeNgn: number;
    totalProviderFeesNgn: number;
    successRatePct: number;
    refundRatePct: number;
    averageTransactionValueNgn: number;
  } {
    const totalTransactionsCount = transactions.length;
    const successfulTx = transactions.filter(t => t.status === 'SUCCEEDED');
    const failedTx = transactions.filter(t => t.status === 'FAILED');
    const pendingTx = transactions.filter(t => t.status === 'PENDING' || t.status === 'PROCESSING' || t.status === 'REQUIRES_ACTION');
    const refundedTx = transactions.filter(t => t.status === 'REFUNDED' || t.status === 'PARTIALLY_REFUNDED');

    const totalGrossVolumeNgn = this.round2(transactions.reduce((s, t) => s + (t.amount || 0), 0));
    const successfulVolumeNgn = this.round2(successfulTx.reduce((s, t) => s + (t.amount || 0), 0));
    const totalProviderFeesNgn = this.round2(successfulTx.reduce((s, t) => s + (t.providerFee || 0), 0));

    const successfulRefunds = refunds.filter(r => r.status === 'SUCCEEDED');
    const totalRefundVolumeNgn = this.round2(successfulRefunds.reduce((s, r) => s + (r.amount || 0), 0));

    const successRatePct = totalTransactionsCount > 0
      ? this.round2((successfulTx.length / totalTransactionsCount) * 100)
      : 100;

    const refundRatePct = successfulTx.length > 0
      ? this.round2((refundedTx.length / successfulTx.length) * 100)
      : 0;

    const averageTransactionValueNgn = successfulTx.length > 0
      ? this.round2(successfulVolumeNgn / successfulTx.length)
      : 0;

    return {
      totalGrossVolumeNgn,
      successfulVolumeNgn,
      totalTransactionsCount,
      successfulTransactionsCount: successfulTx.length,
      failedTransactionsCount: failedTx.length,
      pendingTransactionsCount: pendingTx.length,
      refundedTransactionsCount: refundedTx.length,
      totalRefundVolumeNgn,
      totalProviderFeesNgn,
      successRatePct,
      refundRatePct,
      averageTransactionValueNgn
    };
  }

  // ============================================================
  // MODULE 29: CENTRAL FEE & COMMISSION CALCULATION ENGINES
  // ============================================================

  /**
   * Deterministic Central Fee Engine with multi-tier precedence resolution:
   * OPERATIONAL_CONTEXT (4) > PROJECT (3) > ORGANIZATION (2) > PLATFORM_DEFAULT (1).
   * Generates immutable, auditable calculation lineage.
   */
  public static evaluateFeeRules(
    baseAmount: number,
    rules: FeeRule[],
    context?: {
      organizationId?: string;
      projectId?: string;
      operationalContextId?: string;
      date?: string;
      isExempt?: boolean;
      overrideRate?: number;
      overrideFixed?: number;
      overrideReason?: string;
      overriddenByUserId?: string;
    }
  ): FeeCalculationResult {
    const calculationDate = context?.date || new Date().toISOString();
    const validTime = new Date(calculationDate).getTime();

    // Early check: Exemption
    if (context?.isExempt) {
      return {
        calculationId: `calc_exempt_${Math.random().toString(36).substring(2, 8)}`,
        ruleId: 'EXEMPT',
        ruleVersion: 1,
        transactionType: rules[0]?.transactionType || 'MARKETPLACE_ORDER',
        calculationBaseAmount: baseAmount,
        rateApplied: 0,
        fixedApplied: 0,
        calculatedFee: 0,
        currency: rules[0]?.currency || 'NGN',
        roundingMethod: 'HALF_UP_2DP',
        isExempt: true,
        overrideReason: context.overrideReason || 'Exempt from fees',
        effectiveDate: calculationDate,
        lineage: {
          ruleId: 'EXEMPT',
          ruleCode: 'EXEMPT',
          ruleVersion: 1,
          scope: 'PLATFORM_DEFAULT',
          calculationBaseAmount: baseAmount,
          rateApplied: 0,
          fixedApplied: 0,
          calculatedFee: 0,
          isExempt: true,
          overrideReason: context.overrideReason
        }
      };
    }

    // 1. Filter active rules within effective date range
    const candidateRules = rules.filter(r => {
      if (!r.isActive) return false;
      const fromTime = new Date(r.effectiveFrom).getTime();
      if (validTime < fromTime) return false;
      if (r.effectiveTo) {
        const toTime = new Date(r.effectiveTo).getTime();
        if (validTime > toTime) return false;
      }
      // Check scope matching
      if (r.scope === 'OPERATIONAL_CONTEXT') {
        const rCtx = r.operationalContextId || (r as any).targetOperationalContextId;
        if (!context?.operationalContextId || rCtx !== context.operationalContextId) return false;
      }
      if (r.scope === 'PROJECT') {
        const rPrj = r.projectId || (r as any).targetProjectId;
        if (!context?.projectId || rPrj !== context.projectId) return false;
      }
      if (r.scope === 'ORGANIZATION') {
        const rOrg = r.organizationId || (r as any).targetOrganizationId;
        if (!context?.organizationId || rOrg !== context.organizationId) return false;
      }
      return true;
    });

    if (candidateRules.length === 0) {
      throw new Error(`No active fee rules found matching calculation criteria at ${calculationDate}`);
    }

    // 2. Precedence Sort: OPERATIONAL_CONTEXT > PROJECT > ORGANIZATION > PLATFORM_DEFAULT
    const scopeWeight: Record<string, number> = {
      OPERATIONAL_CONTEXT: 4,
      PROJECT: 3,
      ORGANIZATION: 2,
      PLATFORM_DEFAULT: 1
    };

    candidateRules.sort((a, b) => {
      const weightDiff = (scopeWeight[b.scope] || 0) - (scopeWeight[a.scope] || 0);
      if (weightDiff !== 0) return weightDiff;
      // Higher version wins
      return (b.version || 1) - (a.version || 1);
    });

    const selectedRule = candidateRules[0];

    // 3. Rate & Fixed determination (supporting authorized override)
    const overrideApplied = Boolean(context?.overrideRate !== undefined || context?.overrideFixed !== undefined);
    const rate = context?.overrideRate !== undefined ? context.overrideRate : selectedRule.percentageRate;
    const fixed = context?.overrideFixed !== undefined ? context.overrideFixed : selectedRule.fixedAmount;

    // 4. Computation
    const roundedBase = this.round2(Math.max(0, baseAmount));
    let uncappedFee = this.round2(fixed + (roundedBase * (rate / 100)));

    let finalFee = uncappedFee;
    let minApplied: number | undefined;
    let capApplied: number | undefined;

    if (selectedRule.minFee !== undefined && finalFee < selectedRule.minFee) {
      finalFee = selectedRule.minFee;
      minApplied = selectedRule.minFee;
    }
    if (selectedRule.maxFee !== undefined && finalFee > selectedRule.maxFee) {
      finalFee = selectedRule.maxFee;
      capApplied = selectedRule.maxFee;
    }

    const isExempt = Boolean(context?.isExempt || selectedRule.isExempt);
    if (isExempt) {
      finalFee = 0;
    }

    finalFee = this.round2(finalFee);

    const lineage: FeeCalculationLineage = {
      ruleId: selectedRule.ruleId,
      ruleCode: selectedRule.ruleCode,
      ruleVersion: selectedRule.version,
      scopeApplied: selectedRule.scope,
      baseAmount: roundedBase,
      percentageRate: rate,
      fixedComponent: fixed,
      uncappedFee,
      minApplied,
      capApplied,
      finalFee,
      currency: selectedRule.currency || 'NGN',
      roundingMethod: 'HALF_UP_2DP',
      effectiveDate: calculationDate,
      isExempt,
      overrideApplied,
      overrideReason: context?.overrideReason
    };

    return {
      calculationId: `fcalc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ruleId: selectedRule.ruleId,
      ruleVersion: selectedRule.version,
      transactionType: selectedRule.transactionType,
      calculationBaseAmount: roundedBase,
      rateApplied: rate,
      fixedApplied: fixed,
      calculatedFee: finalFee,
      currency: selectedRule.currency || 'NGN',
      roundingMethod: 'HALF_UP_2DP',
      isExempt,
      overrideReason: context?.overrideReason,
      overriddenByUserId: context?.overriddenByUserId,
      effectiveDate: calculationDate,
      lineage
    };
  }

  /**
   * Deterministic Commission Calculation:
   * Evaluates platform, aggregator, or intermediary commissions against trade volume.
   */
  public static evaluateCommission(
    baseAmount: number,
    rule: CommissionRule,
    sourceTransactionId: string = 'tx_unspecified',
    sourceType: 'ORDER' | 'PROCUREMENT_TICKET' = 'ORDER'
  ): CommissionCalculationResult {
    const roundedBase = this.round2(Math.max(0, baseAmount));
    let amount = this.round2(rule.fixedAmount + (roundedBase * (rule.percentageRate / 100)));

    if (rule.minCommission !== undefined && amount < rule.minCommission) {
      amount = rule.minCommission;
    }
    if (rule.maxCommission !== undefined && amount > rule.maxCommission) {
      amount = rule.maxCommission;
    }

    amount = this.round2(Math.max(0, amount));

    return {
      commissionId: `comm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      ruleId: rule.commissionRuleId,
      recipientPartyId: rule.recipientPartyId,
      recipientRole: rule.recipientRole,
      baseAmount: roundedBase,
      rateApplied: rule.percentageRate,
      fixedApplied: rule.fixedAmount,
      amount,
      currency: rule.currency || 'NGN',
      status: 'CALCULATED',
      sourceTransactionId,
      sourceTransactionType: sourceType,
      calculatedAt: new Date().toISOString()
    };
  }

  /**
   * Mathematical settlement balance verification:
   * Gross - PlatformFee - Commission - ProviderFee - Deductions == NetPayable.
   */
  public static reconcileSettlementMath(
    gross: number,
    platformFee: number,
    commission: number,
    providerFee: number,
    deductions: number,
    netPayable: number
  ): { isValid: boolean; delta: number; expectedNet: number } {
    const expected = this.round2(gross - platformFee - commission - providerFee - deductions);
    const actual = this.round2(netPayable);
    const delta = this.round2(Math.abs(expected - actual));
    return {
      isValid: delta <= 0.01,
      delta,
      expectedNet: expected
    };
  }
}


