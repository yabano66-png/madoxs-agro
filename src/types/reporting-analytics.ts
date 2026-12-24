/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 34 — Reporting, Analytics & Intelligence Domain Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { EpistemicLevel, ExplainabilityContract, IntelligenceInsight } from './intelligence.ts';

// ──────────────────────────────────────────────────────────────
// REPORT FILTERS & BOUNDARIES
// ──────────────────────────────────────────────────────────────

export interface ReportFilterOptions {
  startDate?: string;
  endDate?: string;
  organizationId?: string;
  projectId?: string;
  commodityCode?: string;
  participantId?: string;
  farmerId?: string;
  vendorId?: string;
  buyerId?: string;
  warehouseId?: string;
  status?: string;
  region?: string;
}

// ──────────────────────────────────────────────────────────────
// AGRICULTURAL PERFORMANCE ANALYTICS (PHASE 3)
// ──────────────────────────────────────────────────────────────

export interface CropYieldBreakdown {
  commodityCode: string;
  commodityName: string;
  cultivatedAreaHa: number;
  totalHarvestKg: number;
  totalHarvestMt: number;
  actualYieldMtPerHa: number;
  regionalBaselineMtPerHa: number;
  variancePct: number;
  gradeADistributionPct: number;
  gradeBDistributionPct: number;
  rejectedDistributionPct: number;
}

export interface AgriculturalPerformanceMetrics {
  totalRegisteredParticipants: number;
  activeParticipants: number;
  verifiedKycParticipants: number;
  totalRegisteredFarms: number;
  verifiedFarms: number;
  totalCultivatedAreaHa: number;
  totalHarvestWeightKg: number;
  totalHarvestWeightMt: number;
  overallAverageYieldMtPerHa: number;
  regionalBenchmarkMtPerHa: number;
  productionVariancePct: number;
  crops: CropYieldBreakdown[];
  epistemicLevel: EpistemicLevel;
  dataSource: 'AUTHORITATIVE_VERIFIED_RECORDS';
  isComplete: boolean;
  missingDataNotes?: string[];
}

// ──────────────────────────────────────────────────────────────
// TRANSACTION & FINANCIAL ANALYTICS (PHASE 4)
// ──────────────────────────────────────────────────────────────

export interface FinancialAnalyticsBreakdown {
  currency: string;
  // Rigorous payment lifecycle status breakdown
  requestedAmount: number;
  authorizedAmount: number;
  initiatedAmount: number;
  confirmedSuccessfulAmount: number;
  pendingAmount: number;
  failedOrReversedAmount: number;
  refundedAmount: number;
  settledAmount: number;
  outstandingBalance: number;

  // Platform Economics
  feesCollected: number;
  commissionsEarned: number;
  escrowHeldBalance: number;

  // Reconciliation Integrity
  totalReconciliationDiscrepancies: number;
  unresolvedDiscrepancyAmount: number;
  reconciliationMatchRatePct: number;

  epistemicLevel: EpistemicLevel;
  dataSource: 'ATOMIC_CLEARING_LEDGER_AUTHORITATIVE';
}

// ──────────────────────────────────────────────────────────────
// OPERATIONAL ANALYTICS (PHASE 4)
// ──────────────────────────────────────────────────────────────

export interface OperationalAnalyticsMetrics {
  // Orders & Fulfillment
  totalOrders: number;
  totalOrderGrossValue: number;
  deliveredOrders: number;
  pendingFulfillmentOrders: number;
  canceledOrders: number;
  orderFulfillmentRatePct: number;
  averageOrderCycleTimeHours: number;

  // Inventory & Warehousing
  totalWarehouses: number;
  totalStorageCapacityMt: number;
  currentOccupiedStockMt: number;
  warehouseUtilizationPct: number;
  totalInventoryValuationNgn: number;
  inventoryShrinkageRatePct: number;
  quarantinedStockMt: number;

  // Logistics & Haulage
  totalShipments: number;
  deliveredShipments: number;
  inTransitShipments: number;
  onTimeDeliveryRatePct: number;
  averageTransitShrinkagePct: number;
  reportedDeliveryExceptions: number;

  // Quality & Grading
  totalInspections: number;
  inspectionPassRatePct: number;
  rejectionRatePct: number;

  // Customer Support & SLAs
  totalSupportTickets: number;
  openSupportTickets: number;
  resolvedSupportTickets: number;
  averageTicketResolutionHours: number;
  slaComplianceRatePct: number;

  // Compliance & Approvals
  totalDocuments: number;
  verifiedDocuments: number;
  expiringDocumentsCount: number;
  pendingApprovalRequests: number;
  averageApprovalTurnaroundHours: number;

  epistemicLevel: EpistemicLevel;
}

// ──────────────────────────────────────────────────────────────
// EXECUTIVE OVERVIEW DASHBOARD METRICS (PHASE 7)
// ──────────────────────────────────────────────────────────────

export interface ExecutivePlatformMetrics {
  agriculture: AgriculturalPerformanceMetrics;
  financial: FinancialAnalyticsBreakdown;
  operational: OperationalAnalyticsMetrics;
  activeRiskAlertsCount: number;
  platformHealthScore: number; // 0-100
  generatedAt: string;
}

// ──────────────────────────────────────────────────────────────
// FORECASTING MODEL (PHASE 6)
// ──────────────────────────────────────────────────────────────

export interface ForecastDataPoint {
  periodLabel: string;
  projectedValue: number;
  lowerConfidenceBound: number;
  upperConfidenceBound: number;
  unit: string;
}

export interface ForecastingResult {
  metricIdentifier: string;
  metricName: string;
  unit: string;
  status: 'SUCCESS' | 'INSUFFICIENT_DATA';
  forecastPeriod: string;
  historicalPeriodUsed: string;
  historicalDataPointsCount: number;
  methodology: string; // e.g. "Linear Trend Extrapolation with 80% Uncertainty Band"
  epistemicLevel: 'FORECAST_L3';
  projections: ForecastDataPoint[];
  insufficientDataReason?: string;
  generatedAt: string;
}

// ──────────────────────────────────────────────────────────────
// EXPORTS & SCHEDULED REPORTS (PHASE 8)
// ──────────────────────────────────────────────────────────────

export type ReportType =
  | 'EXECUTIVE_OVERVIEW'
  | 'AGRICULTURAL_PERFORMANCE'
  | 'FINANCIAL_TRANSACTIONS'
  | 'WAREHOUSE_INVENTORY'
  | 'LOGISTICS_FULFILLMENT'
  | 'QUALITY_COMPLIANCE'
  | 'CUSTOMER_CARE_TICKETS'
  | 'RECONCILIATION_AUDIT';

export type ReportExportFormat = 'CSV' | 'JSON';

export type ReportFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY';

export interface ScheduledReportConfig {
  configId: string;
  name: string;
  reportType: ReportType;
  format: ReportExportFormat;
  frequency: ReportFrequency;
  filters: ReportFilterOptions;
  recipientEmails: string[];
  organizationId?: string;
  projectId?: string;
  timezone?: string;
  isActive: boolean;
  createdByPartyId: string;
  lastRunAt?: string;
  nextRunAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportExecutionRecord {
  executionId: string;
  configId?: string;
  reportType: ReportType;
  format: ReportExportFormat;
  status: 'COMPLETED' | 'FAILED';
  recordCount: number;
  fileSizeBytes: number;
  downloadUrl?: string;
  errorMessage?: string;
  executedByPartyId: string;
  executedAt: string;
}

export interface ExportResult {
  filename: string;
  mimeType: string;
  content: string; // CSV plain string or JSON string
  recordCount: number;
}
