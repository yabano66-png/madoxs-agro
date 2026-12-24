import { randomUUID } from 'node:crypto';
import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type {
  InventoryPosition,
  InventoryLedgerEntry,
  InventoryReservation,
  CommodityUnit,
  InventoryAgingAnalysis,
  InventoryValuationReport,
  LotTraceabilityRecord,
  InventoryDashboardData,
  IntelligenceInsight
} from '../types/entities.ts';

export interface GlobalCommodityAvailability {
  commodityCode: string;
  totalOnHandKg: number;
  totalReservedKg: number;
  totalAllocatedKg: number;
  totalHeldKg: number;
  totalQuarantinedKg: number;
  totalDamagedKg: number;
  totalAvailableKg: number;
  totalOnHandMt: number;
  totalAvailableMt: number;
  warehouseCount: number;
  lotCount: number;
  warehouseBreakdown: {
    warehouseId: string;
    warehouseName: string;
    onHandKg: number;
    availableKg: number;
    reservedKg: number;
  }[];
}

export class InventoryService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository, authService?: AuthorizationService) {
    this.repository = repository;
    this.authService = authService || new AuthorizationService(repository);
  }

  // ============================================================
  // 1. AUTHORITATIVE INVENTORY POSITIONS & QUERIES
  // ============================================================

  public getInventoryPosition(
    context: AuthContext,
    warehouseId: string,
    lotId: string
  ): InventoryPosition {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.getInventoryPosition(warehouseId, lotId);
  }

  public listInventoryPositions(
    context: AuthContext,
    filter: {
      warehouseId?: string;
      commodityCode?: string;
      lotId?: string;
      ownerPartyId?: string;
    } = {}
  ): InventoryPosition[] {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.queryInventoryPositions(filter);
  }

  // ============================================================
  // 2. AUTHORITATIVE COMMODITY AVAILABILITY (ONE INVENTORY TRUTH)
  // ============================================================

  public getGlobalCommodityAvailability(
    context: AuthContext,
    commodityCode: string
  ): GlobalCommodityAvailability {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const positions = this.repository.queryInventoryPositions({ commodityCode });
    const warehouses = this.repository.getAllWarehouses();
    const whMap = new Map(warehouses.map(w => [w.warehouseId, w.warehouseName]));

    let totalOnHandKg = 0;
    let totalReservedKg = 0;
    let totalAllocatedKg = 0;
    let totalHeldKg = 0;
    let totalQuarantinedKg = 0;
    let totalDamagedKg = 0;
    let totalAvailableKg = 0;

    const whBreakdownMap = new Map<string, { onHandKg: number; availableKg: number; reservedKg: number }>();
    const lotSet = new Set<string>();

    for (const pos of positions) {
      totalOnHandKg += pos.onHandKg;
      totalReservedKg += pos.reservedKg;
      totalAllocatedKg += pos.allocatedKg;
      totalHeldKg += pos.heldKg;
      totalQuarantinedKg += pos.quarantinedKg;
      totalDamagedKg += pos.damagedKg || 0;
      totalAvailableKg += pos.availableKg;

      lotSet.add(pos.lotId);

      const existing = whBreakdownMap.get(pos.warehouseId) || { onHandKg: 0, availableKg: 0, reservedKg: 0 };
      existing.onHandKg += pos.onHandKg;
      existing.availableKg += pos.availableKg;
      existing.reservedKg += pos.reservedKg;
      whBreakdownMap.set(pos.warehouseId, existing);
    }

    const warehouseBreakdown = Array.from(whBreakdownMap.entries()).map(([whId, counts]) => ({
      warehouseId: whId,
      warehouseName: whMap.get(whId) || whId,
      onHandKg: AutomaticCalculationEngine.round2(counts.onHandKg),
      availableKg: AutomaticCalculationEngine.round2(counts.availableKg),
      reservedKg: AutomaticCalculationEngine.round2(counts.reservedKg)
    }));

    return {
      commodityCode,
      totalOnHandKg: AutomaticCalculationEngine.round2(totalOnHandKg),
      totalReservedKg: AutomaticCalculationEngine.round2(totalReservedKg),
      totalAllocatedKg: AutomaticCalculationEngine.round2(totalAllocatedKg),
      totalHeldKg: AutomaticCalculationEngine.round2(totalHeldKg),
      totalQuarantinedKg: AutomaticCalculationEngine.round2(totalQuarantinedKg),
      totalDamagedKg: AutomaticCalculationEngine.round2(totalDamagedKg),
      totalAvailableKg: AutomaticCalculationEngine.round2(totalAvailableKg),
      totalOnHandMt: AutomaticCalculationEngine.round2(totalOnHandKg / 1000),
      totalAvailableMt: AutomaticCalculationEngine.round2(totalAvailableKg / 1000),
      warehouseCount: whBreakdownMap.size,
      lotCount: lotSet.size,
      warehouseBreakdown
    };
  }

  /**
   * Authoritative calculation used across all consumer modules (Marketplace, Procurement, Orders).
   * AVAILABLE = ON_HAND - RESERVED - ALLOCATED - HELD - QUARANTINED - DAMAGED
   */
  public getAuthoritativeAvailableStock(commodityCode: string, warehouseId?: string): number {
    const filter: { commodityCode: string; warehouseId?: string } = { commodityCode };
    if (warehouseId) filter.warehouseId = warehouseId;
    const positions = this.repository.queryInventoryPositions(filter);

    let totalAvailable = 0;
    for (const pos of positions) {
      totalAvailable += pos.availableKg;
    }
    return AutomaticCalculationEngine.round2(Math.max(0, totalAvailable));
  }

  // ============================================================
  // 3. COMPLETE LOT TRACEABILITY & PROVENANCE
  // ============================================================

  public getLotTraceability(context: AuthContext, lotId: string): LotTraceabilityRecord {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const lot = this.repository.getCommodityLot(lotId);
    if (!lot) {
      throw new Error(`Lot not found: ${lotId}`);
    }

    const commodityCode = lot.commodityCode;
    const originFarm = lot.originFarmId
      ? this.repository.getAllFarms().find(f => f.farmId === lot.originFarmId)
      : undefined;

    const producerParticipant = lot.participantId
      ? this.repository.getParticipant(lot.participantId)
      : undefined;

    // Intake tickets linked to this lot
    const tickets = this.repository.listProcurementTickets().filter(t => (t as any).assignedLotId === lotId || t.ticketId === lotId);
    const intakeTickets = tickets.map(t => ({
      ticketId: t.ticketId,
      ticketSerial: t.ticketSerial,
      netWeightKg: t.calcNetWeightKg,
      date: t.capturedAt
    }));

    // Current positions across all warehouses
    const allPositions = this.repository.queryInventoryPositions({ lotId });
    const warehouses = this.repository.getAllWarehouses();
    const whMap = new Map(warehouses.map(w => [w.warehouseId, w.warehouseName]));

    const currentPositions = allPositions.map(p => ({
      warehouseId: p.warehouseId,
      warehouseName: whMap.get(p.warehouseId) || p.warehouseId,
      onHandKg: p.onHandKg,
      availableKg: p.availableKg,
      binId: p.storageBinId
    }));

    // Ledger history
    const ledgerHistory = this.repository.getInventoryForLot(lotId);

    // Active or historical reservations
    const reservations = this.repository.listInventoryReservations().filter(r => r.lotId === lotId);

    // Dispatches
    const allDispatches = this.repository.listWarehouseDispatches();
    const relevantDispatches: {
      dispatchId: string;
      orderId: string;
      quantityKg: number;
      status: string;
      destinationPartyId: string;
    }[] = [];

    for (const d of allDispatches) {
      const line = d.items?.find(l => l.lotId === lotId);
      if (line) {
        relevantDispatches.push({
          dispatchId: d.dispatchId,
          orderId: d.orderId,
          quantityKg: line.quantityKg,
          status: d.status,
          destinationPartyId: d.destinationPartyId
        });
      }
    }

    return {
      lotId: lot.lotId,
      lotCode: lot.lotCode,
      commodityCode,
      variety: lot.varietyId,
      harvestDate: lot.harvestDate,
      originFarm: originFarm ? {
        farmId: originFarm.farmId,
        farmName: originFarm.farmName,
        state: originFarm.stateProvince,
        lga: originFarm.lgaDistrict
      } : undefined,
      producerParty: producerParticipant ? {
        partyId: producerParticipant.partyId,
        legalName: `${producerParticipant.firstName} ${producerParticipant.lastName}`
      } : undefined,
      intakeTickets,
      currentPositions,
      ledgerHistory,
      reservations,
      dispatches: relevantDispatches
    };
  }

  // ============================================================
  // 4. RESERVATION EXPIRATION & LIFECYCLE
  // ============================================================

  public cleanupExpiredReservations(
    context: AuthContext,
    asOfDate?: string
  ): {
    releasedCount: number;
    releasedReservations: InventoryReservation[];
    ledgerEntries: InventoryLedgerEntry[];
  } {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'manage',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.releaseExpiredReservations(asOfDate);
  }

  // ============================================================
  // 5. UNIT CONVERSION CALCULATOR
  // ============================================================

  public convertQuantity(
    quantity: number,
    fromUnit: CommodityUnit,
    toUnit: CommodityUnit
  ): {
    originalQuantity: number;
    fromUnit: CommodityUnit;
    convertedQuantity: number;
    toUnit: CommodityUnit;
    quantityKg: number;
  } {
    const quantityKg = AutomaticCalculationEngine.normalizeToKg(quantity, fromUnit);
    const convertedQuantity = AutomaticCalculationEngine.convertUnit(quantity, fromUnit, toUnit);

    return {
      originalQuantity: AutomaticCalculationEngine.round2(quantity),
      fromUnit,
      convertedQuantity,
      toUnit,
      quantityKg
    };
  }

  // ============================================================
  // 6. VALUATION & AGING REPORTS
  // ============================================================

  public getInventoryValuationReport(
    context: AuthContext,
    priceRegistry?: Record<string, number>,
    defaultPriceNgnPerMt?: number
  ): InventoryValuationReport {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const effectivePrices: Record<string, number> = { ...priceRegistry };
    if (!priceRegistry) {
      for (const commodity of this.repository.getAllCommodities()) {
        if (commodity.priceBenchmarkNgnPerMt) {
          effectivePrices[commodity.commodityCode] = commodity.priceBenchmarkNgnPerMt;
        }
      }
    }

    const positions = this.repository.listInventoryPositions();
    return AutomaticCalculationEngine.calculateInventoryValuation(
      positions,
      effectivePrices,
      defaultPriceNgnPerMt
    );
  }

  public getInventoryAgingReport(
    context: AuthContext,
    warehouseId?: string,
    asOfDate?: string
  ): InventoryAgingAnalysis {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const positions = this.repository.listInventoryPositions(warehouseId);
    return AutomaticCalculationEngine.calculateAgingBuckets(positions, asOfDate);
  }

  // ============================================================
  // 7. PHYSICAL STOCK RECONCILIATION
  // ============================================================

  public reconcilePhysicalStock(
    context: AuthContext,
    warehouseId: string,
    lotId: string,
    physicalCountKg: number,
    countedByPartyId: string,
    reason: string
  ): {
    position: InventoryPosition;
    varianceKg: number;
    variancePct: number;
    requiresAdjustment: boolean;
    shrinkageTolerancePct: number;
    exceedsShrinkageTolerance: boolean;
    adjustmentSuggested?: {
      direction: 'INCREASE' | 'DECREASE';
      deltaKg: number;
    };
  } {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'manage',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const pos = this.repository.getInventoryPosition(warehouseId, lotId);
    const { varianceKg, variancePct } = AutomaticCalculationEngine.calculateCycleCountVariance(
      pos.onHandKg,
      physicalCountKg
    );

    const requiresAdjustment = Math.abs(varianceKg) > 0.01;
    const shrinkageTolerancePct = this.repository.getEffectiveConfigNumber(
      'inventory.max_shrinkage_tolerance_pct',
      {
        organizationId: context.organization?.organizationId,
        projectId: (context as any).project?.projectId
      },
      1.5
    );
    const exceedsShrinkageTolerance = Math.abs(variancePct) > shrinkageTolerancePct;
    let adjustmentSuggested: { direction: 'INCREASE' | 'DECREASE'; deltaKg: number } | undefined;

    if (requiresAdjustment) {
      adjustmentSuggested = {
        direction: varianceKg > 0 ? 'INCREASE' : 'DECREASE',
        deltaKg: Math.abs(varianceKg)
      };
    }

    return {
      position: pos,
      varianceKg,
      variancePct,
      requiresAdjustment,
      shrinkageTolerancePct,
      exceedsShrinkageTolerance,
      adjustmentSuggested
    };
  }

  // ============================================================
  // 8. DASHBOARD DATA AGGREGATION
  // ============================================================

  public getInventoryDashboardData(
    context: AuthContext,
    filter: { warehouseId?: string; commodityCode?: string } = {}
  ): InventoryDashboardData {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const positions = this.repository.queryInventoryPositions(filter);
    const agingSummary = AutomaticCalculationEngine.calculateAgingBuckets(positions);

    const effectivePrices: Record<string, number> = {};
    for (const commodity of this.repository.getAllCommodities()) {
      if (commodity.priceBenchmarkNgnPerMt) {
        effectivePrices[commodity.commodityCode] = commodity.priceBenchmarkNgnPerMt;
      }
    }
    const valuation = AutomaticCalculationEngine.calculateInventoryValuation(positions, effectivePrices);

    let totalOnHandKg = 0;
    let totalAvailableKg = 0;
    let totalReservedKg = 0;
    let totalAllocatedKg = 0;
    let totalHeldKg = 0;
    let totalQuarantinedKg = 0;
    let totalDamagedKg = 0;

    const commodityMap = new Map<string, {
      onHandKg: number;
      availableKg: number;
      reservedKg: number;
      valuationNgn: number;
      lotCount: number;
    }>();

    const whSet = new Set<string>();
    const lotSet = new Set<string>();

    for (const p of positions) {
      totalOnHandKg += p.onHandKg;
      totalAvailableKg += p.availableKg;
      totalReservedKg += p.reservedKg;
      totalAllocatedKg += p.allocatedKg;
      totalHeldKg += p.heldKg;
      totalQuarantinedKg += p.quarantinedKg;
      totalDamagedKg += p.damagedKg || 0;

      whSet.add(p.warehouseId);
      lotSet.add(p.lotId);

      const cCode = p.commodityCode || 'GENERIC';
      const existing = commodityMap.get(cCode) || {
        onHandKg: 0,
        availableKg: 0,
        reservedKg: 0,
        valuationNgn: 0,
        lotCount: 0
      };

      existing.onHandKg += p.onHandKg;
      existing.availableKg += p.availableKg;
      existing.reservedKg += p.reservedKg;
      existing.lotCount += 1;
      commodityMap.set(cCode, existing);
    }

    // Add valuations to commodity breakdown
    for (const item of valuation.items) {
      const existing = commodityMap.get(item.commodityCode);
      if (existing) {
        existing.valuationNgn += item.totalValueNgn;
      }
    }

    const commodityBreakdown = Array.from(commodityMap.entries()).map(([cCode, stats]) => ({
      commodityCode: cCode,
      onHandKg: AutomaticCalculationEngine.round2(stats.onHandKg),
      availableKg: AutomaticCalculationEngine.round2(stats.availableKg),
      reservedKg: AutomaticCalculationEngine.round2(stats.reservedKg),
      valuationNgn: AutomaticCalculationEngine.round2(stats.valuationNgn),
      lotCount: stats.lotCount
    }));

    const recentMovements = this.repository
      .getInventoryLedgerEntries({ warehouseId: filter.warehouseId })
      .slice(-15)
      .reverse();

    return {
      totalOnHandKg: AutomaticCalculationEngine.round2(totalOnHandKg),
      totalOnHandMt: AutomaticCalculationEngine.round2(totalOnHandKg / 1000),
      totalAvailableKg: AutomaticCalculationEngine.round2(totalAvailableKg),
      totalAvailableMt: AutomaticCalculationEngine.round2(totalAvailableKg / 1000),
      totalReservedKg: AutomaticCalculationEngine.round2(totalReservedKg),
      totalAllocatedKg: AutomaticCalculationEngine.round2(totalAllocatedKg),
      totalHeldKg: AutomaticCalculationEngine.round2(totalHeldKg),
      totalQuarantinedKg: AutomaticCalculationEngine.round2(totalQuarantinedKg),
      totalDamagedKg: AutomaticCalculationEngine.round2(totalDamagedKg),
      totalValuationNgn: valuation.totalValueNgn,
      activeLotCount: lotSet.size,
      activeWarehouseCount: whSet.size,
      preferredWeightUnit: this.repository.getEffectiveConfigValue<string>(
        'general.default_weight_unit',
        {
          organizationId: context.organization?.organizationId,
          projectId: (context as any).project?.projectId
        },
        'MT'
      ),
      agingSummary,
      positions,
      recentMovements,
      commodityBreakdown
    };
  }

  // ============================================================
  // 9. EXPLAINABLE INVENTORY INTELLIGENCE INSIGHTS
  // ============================================================

  public generateExplainableInventoryIntelligence(
    context: AuthContext,
    filter: { warehouseId?: string } = {}
  ): IntelligenceInsight[] {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const positions = this.repository.queryInventoryPositions(filter);
    const insights: IntelligenceInsight[] = [];

    // Insight 1: Quarantine / Damage Isolation Alert
    let quarantinedTotal = 0;
    let damagedTotal = 0;
    for (const p of positions) {
      quarantinedTotal += p.quarantinedKg;
      damagedTotal += p.damagedKg || 0;
    }

    if (quarantinedTotal > 0 || damagedTotal > 0) {
      const insight: IntelligenceInsight = {
        insightId: `ins_inv_iso_${randomUUID().split('-')[0]}`,
        partyId: context.user.partyId,
        epistemicLevel: 'INTERPRETATION_L2',
        insightType: 'INVENTORY_HEALTH',
        title: 'Non-Available Stock Isolation Alert',
        summary: `Currently ${quarantinedTotal} kg in quarantine and ${damagedTotal} kg damaged/lost is isolated from available marketplace supply.`,
        confidenceScore: 1.0,
        explainability: {
          targetMetric: 'Non-Available Stock Sum',
          calculatedValue: AutomaticCalculationEngine.round2(quarantinedTotal + damagedTotal),
          unit: 'KG',
          formulaExpression: 'UNAVAILABLE = QUARANTINED + DAMAGED',
          sourceEntityIds: positions.filter(p => p.quarantinedKg > 0 || (p.damagedKg && p.damagedKg > 0)).map(p => `${p.warehouseId}:${p.lotId}`),
          parameterSnapshot: { quarantinedTotal, damagedTotal }
        },
        lineageNodes: [
          {
            nodeId: `node_${randomUUID().split('-')[0]}`,
            nodeType: 'ACE_FORMULA',
            referenceId: 'ACE.calculateAvailableInventory',
            payloadSnapshot: { quarantinedTotal, damagedTotal }
          }
        ],
        generatedAt: new Date().toISOString()
      };
      insights.push(insight);
    }

    // Insight 2: Aging Risk (> 60 Days)
    const aging = AutomaticCalculationEngine.calculateAgingBuckets(positions);
    const over60Buckets = aging.buckets.filter(b => b.bucket === '61_90_DAYS' || b.bucket === 'OVER_90_DAYS');
    const over60Kg = over60Buckets.reduce((sum, b) => sum + b.quantityKg, 0);

    if (over60Kg > 0) {
      const insight: IntelligenceInsight = {
        insightId: `ins_inv_age_${randomUUID().split('-')[0]}`,
        partyId: context.user.partyId,
        epistemicLevel: 'INTERPRETATION_L2',
        insightType: 'AGING_RISK',
        title: `Aging Commodity Risk (${AutomaticCalculationEngine.round2(over60Kg / 1000)} MT > 60 Days)`,
        summary: `${AutomaticCalculationEngine.round2(over60Kg / 1000)} MT of inventory has been held for over 60 days. Risk of insect infestation or moisture quality degradation is elevated.`,
        confidenceScore: 0.95,
        explainability: {
          targetMetric: 'Aged Stock (>60d)',
          calculatedValue: over60Kg,
          unit: 'KG',
          formulaExpression: 'AGED_STOCK = SUM(BUCKET[61_90] + BUCKET[OVER_90])',
          sourceEntityIds: positions.map(p => `${p.warehouseId}:${p.lotId}`),
          parameterSnapshot: { over60Kg, averageAgeDays: aging.averageAgeDays }
        },
        lineageNodes: [
          {
            nodeId: `node_${randomUUID().split('-')[0]}`,
            nodeType: 'ACE_FORMULA',
            referenceId: 'ACE.calculateAgingBuckets',
            payloadSnapshot: { aging }
          }
        ],
        generatedAt: new Date().toISOString()
      };
      insights.push(insight);
    }

    // Insight 3: Valuation Liquidity
    const valuation = AutomaticCalculationEngine.calculateInventoryValuation(positions);
    if (valuation.totalValueNgn > 0) {
      const insight: IntelligenceInsight = {
        insightId: `ins_inv_val_${randomUUID().split('-')[0]}`,
        partyId: context.user.partyId,
        epistemicLevel: 'INTERPRETATION_L2',
        insightType: 'VALUATION_SUMMARY',
        title: `Physical Stock Valuation: ₦${valuation.totalValueNgn.toLocaleString()}`,
        summary: `Total on-hand stock is valued at ₦${valuation.totalValueNgn.toLocaleString()} across ${valuation.items.length} lots (${valuation.totalQuantityMt} MT).`,
        confidenceScore: 0.90,
        explainability: {
          targetMetric: 'Total Inventory Valuation',
          calculatedValue: valuation.totalValueNgn,
          unit: 'NGN',
          formulaExpression: 'VALUATION = SUM(QUANTITY_MT * UNIT_PRICE_PER_MT)',
          sourceEntityIds: valuation.items.map(i => `${i.warehouseId}:${i.lotId}`),
          parameterSnapshot: { totalQuantityMt: valuation.totalQuantityMt }
        },
        lineageNodes: [
          {
            nodeId: `node_${randomUUID().split('-')[0]}`,
            nodeType: 'ACE_FORMULA',
            referenceId: 'ACE.calculateInventoryValuation',
            payloadSnapshot: { itemsCount: valuation.items.length }
          }
        ],
        generatedAt: new Date().toISOString()
      };
      insights.push(insight);
    }

    // Insight 4: Configurable Low-Stock Replenishment Warning
    const lowStockThresholdMt = this.repository.getEffectiveConfigNumber(
      'inventory.low_stock_warning_threshold_mt',
      {
        organizationId: context.organization?.organizationId,
        operationalContextId: filter.warehouseId
      },
      10
    );
    const totalAvailableKg = positions.reduce((sum, p) => sum + p.availableKg, 0);
    const totalAvailableMt = AutomaticCalculationEngine.round2(totalAvailableKg / 1000);
    if (positions.length > 0 && totalAvailableMt < lowStockThresholdMt) {
      insights.push({
        insightId: `ins_inv_low_${randomUUID().split('-')[0]}`,
        partyId: context.user.partyId,
        epistemicLevel: 'INTERPRETATION_L2',
        insightType: 'LOW_STOCK_WARNING',
        title: `Low Available Stock Alert (${totalAvailableMt} MT < ${lowStockThresholdMt} MT Threshold)`,
        summary: `Available stock across monitored warehouse positions is ${totalAvailableMt} MT, which is below the configured ${lowStockThresholdMt} MT replenishment warning threshold.`,
        confidenceScore: 0.99,
        explainability: {
          targetMetric: 'Available Stock vs Threshold (MT)',
          calculatedValue: totalAvailableMt,
          unit: 'MT',
          formulaExpression: 'AVAILABLE_MT < CONFIG(inventory.low_stock_warning_threshold_mt)',
          sourceEntityIds: positions.map(p => `${p.warehouseId}:${p.lotId}`),
          parameterSnapshot: { totalAvailableMt, lowStockThresholdMt }
        },
        lineageNodes: [
          {
            nodeId: `node_${randomUUID().split('-')[0]}`,
            nodeType: 'CONFIG_RULE',
            referenceId: 'inventory.low_stock_warning_threshold_mt',
            payloadSnapshot: { lowStockThresholdMt, totalAvailableMt }
          }
        ],
        generatedAt: new Date().toISOString()
      });
    }

    return insights;
  }

  // ============================================================
  // 10. LEDGER AUDIT TRAIL
  // ============================================================

  public getLedgerAuditTrail(
    context: AuthContext,
    filter: { warehouseId?: string; lotId?: string } = {}
  ): InventoryLedgerEntry[] {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'inventory',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.getInventoryLedgerEntries(filter);
  }
}
