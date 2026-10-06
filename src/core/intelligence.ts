/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Intelligence & Explainability Engine
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements Level 2 & Level 3 Intelligence synthesis with
 * strict epistemic lineage and audit traceability.
 */

import type { IntelligenceInsight } from '../types/intelligence.ts';
import type { Farm, HarvestEvent, ProcurementTicket } from '../types/entities.ts';
import { AutomaticCalculationEngine } from './ace.ts';

export class IntelligenceEngine {
  /**
   * Generates a fully traceable Yield Anomaly Insight
   */
  public static analyzeYieldPerformance(params: {
    farm: Farm;
    harvest: HarvestEvent;
    commodityCode: string;
    agroBaselineMtPerHa: number;
  }): IntelligenceInsight | null {
    const calculatedYield = AutomaticCalculationEngine.calculateYieldPerHectare(
      params.harvest.recordedNetWeightKg,
      params.farm.calculatedAreaHa
    );

    const variancePct = AutomaticCalculationEngine.round2(
      ((calculatedYield - params.agroBaselineMtPerHa) / params.agroBaselineMtPerHa) * 100.0
    );

    // If yield is severely below baseline (e.g. > 35% shortfall)
    if (variancePct < -35.0) {
      return {
        insightId: `ins_yield_${params.farm.farmId}_${Date.now()}`,
        insightType: 'RISK_ALERT',
        subjectPartyId: params.farm.ownerPartyId,
        title: 'Severe Yield Anomaly Detected',
        summary: `Recorded yield of ${calculatedYield} MT/ha is ${Math.abs(variancePct)}% below regional baseline (${params.agroBaselineMtPerHa} MT/ha).`,
        confidenceScore: 0.95,
        epistemicLevel: 'LEVEL_2_INTERPRETATION_FLAG',
        explainability: {
          targetMetric: 'yield_per_hectare',
          calculatedValue: calculatedYield,
          unit: 'MT/ha',
          formulaIdentifier: 'ACE_AGRONOMIC_YIELD_V1',
          formulaExpression: 'harvest_net_weight_mt / verified_farm_area_ha',
          inputs: [
            {
              symbol: 'harvest_net_weight_mt',
              value: params.harvest.recordedNetWeightKg / 1000.0,
              sourceRecordType: 'harvest_events',
              sourceRecordId: params.harvest.harvestEventId,
              captureTimestamp: params.harvest.harvestDate,
              capturedBy: params.harvest.recordedByPartyId
            },
            {
              symbol: 'verified_farm_area_ha',
              value: params.farm.calculatedAreaHa,
              sourceRecordType: 'farms',
              sourceRecordId: params.farm.farmId,
              captureTimestamp: params.farm.createdAt
            }
          ],
          benchmarkComparison: {
            benchmarkName: `REGIONAL_${params.commodityCode}_AGRO_BASELINE`,
            benchmarkValue: params.agroBaselineMtPerHa,
            variancePct,
            dateRange: {
              from: params.harvest.harvestDate.substring(0, 7) + '-01',
              to: params.harvest.harvestDate
            }
          }
        },
        recommendedActions: [
          'Dispatch Field Officer to inspect farm for undeclared crop retention or storage.',
          'Audit subsidized input application logs to verify whether allocated fertilizers/seeds were diverted.',
          'Cross-reference local microclimate weather records for localized hail or pest infestation.'
        ],
        createdAt: new Date().toISOString()
      };
    }

    return null;
  }

  /**
   * Generates a Moisture Hazard Insight for warehouse safety
   */
  public static analyzeWarehouseIntakeRisk(ticket: ProcurementTicket): IntelligenceInsight | null {
    if (ticket.rawMoisturePct > 14.5) {
      return {
        insightId: `ins_moist_${ticket.ticketId}_${Date.now()}`,
        insightType: 'RISK_ALERT',
        subjectPartyId: ticket.farmerPartyId,
        title: 'High Moisture Biological Spoilage Hazard',
        summary: `Grain intake moisture of ${ticket.rawMoisturePct}% exceeds safe silo storage threshold (13.0%). High risk of mycotoxin/mold germination.`,
        confidenceScore: 0.99,
        epistemicLevel: 'LEVEL_2_INTERPRETATION_FLAG',
        explainability: {
          targetMetric: 'raw_moisture_pct',
          calculatedValue: ticket.rawMoisturePct,
          unit: '%',
          formulaIdentifier: 'WMS_SAFE_MOISTURE_RULE_V1',
          formulaExpression: 'raw_moisture_pct > safe_storage_threshold',
          inputs: [
            {
              symbol: 'raw_moisture_pct',
              value: ticket.rawMoisturePct,
              sourceRecordType: 'procurement_tickets',
              sourceRecordId: ticket.ticketId,
              captureTimestamp: ticket.capturedAt,
              capturedBy: ticket.capturedByPartyId
            }
          ]
        },
        recommendedActions: [
          'Direct grain immediately to drying patio or mechanical aeration bin before silo transfer.',
          'Re-test moisture content prior to bin blending.'
        ],
        createdAt: new Date().toISOString()
      };
    }
    return null;
  }
}
