/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Epistemic Taxonomy, Lineage & Intelligence Types
 * Module 3 update: aligned FriScoreBreakdown & FinancingReadinessProfile with
 * the canonical entities.ts definition.
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type EpistemicLevel =
  | 'FACT_L0'
  | 'DERIVED_L1'
  | 'INTERPRETATION_L2'
  | 'FORECAST_L3';

export interface LineageInputRecord {
  symbol: string;
  value: number | string;
  sourceRecordType: string;
  sourceRecordId: string;
  captureTimestamp: string;
  capturedBy?: string;
  hashSignature?: string;
}

export interface ExplainabilityContract {
  targetMetric: string;
  calculatedValue: number | string;
  unit: string;
  formulaIdentifier: string;
  formulaExpression: string;
  inputs: LineageInputRecord[];
  benchmarkComparison?: {
    benchmarkName: string;
    benchmarkValue: number;
    variancePct: number;
    dateRange: { from: string; to: string };
  };
}

export interface IntelligenceInsight {
  insightId: string;
  insightType: 'RISK_ALERT' | 'OPPORTUNITY' | 'PERFORMANCE_TREND' | 'FORECAST';
  subjectPartyId: string;
  title: string;
  summary: string;
  confidenceScore: number; // 0.0 to 1.0
  epistemicLevel: EpistemicLevel;
  explainability: ExplainabilityContract;
  recommendedActions: string[];
  createdAt: string;
}

export interface FriScoreBreakdown {
  productionReliability: { score: number; weight: number };
  transactionRegularity: { score: number; weight: number };
  qualityCompliance: { score: number; weight: number };
  debtRecoveryCapacity: { score: number; weight: number };
  kycCollateralVerification: { score: number; weight: number };
}

export interface FinancingReadinessProfile {
  profileId: string;
  partyId: string;
  compositeFriScore: number; // 0 to 100
  riskCategory: 'PRIME_A' | 'GROWTH_B' | 'CAUTION_C' | 'HIGH_RISK_D';
  breakdown: FriScoreBreakdown;
  creditCapacityCeiling: number;
  evaluatedAt: string;
}
