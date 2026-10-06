/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Epistemic Taxonomy, Lineage & Intelligence Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type EpistemicLevel = 
  | 'LEVEL_0_RECORDED_FACT'
  | 'LEVEL_1_DETERMINISTIC_METRIC'
  | 'LEVEL_2_INTERPRETATION_FLAG'
  | 'LEVEL_3_PREDICTIVE_FORECAST';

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
  productionReliability: { score: number; weight: number; weightedValue: number; details: string };
  transactionRegularity: { score: number; weight: number; weightedValue: number; details: string };
  qualityCompliance: { score: number; weight: number; weightedValue: number; details: string };
  debtRecoveryCapacity: { score: number; weight: number; weightedValue: number; details: string };
  kycCollateralVerification: { score: number; weight: number; weightedValue: number; details: string };
}

export interface FinancingReadinessProfile {
  partyId: string;
  compositeFriScore: number; // 0 to 100
  riskCategory: 'PRIME_A' | 'SUBPRIME_B' | 'WATCHLIST_C' | 'UNBANKABLE_D';
  breakdown: FriScoreBreakdown;
  creditCapacityCeiling: number; // In base currency
  currency: string;
  evaluatedAt: string;
  explainabilityLineageId: string;
}
