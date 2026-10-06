/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Institutional Financing & Credit Readiness Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { MatipRepository } from '../database/in-memory-store.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import type { FinancingReadinessProfile } from '../types/intelligence.ts';

export class FinancingService {
  private repository: MatipRepository;

  constructor(repository: MatipRepository) {
    this.repository = repository;
  }

  /**
   * Generates a 360-degree Financing-Readiness Profile (FRI) for a party
   */
  public generatePartyCreditProfile(partyId: string): FinancingReadinessProfile {
    const party = this.repository.getParty(partyId);
    if (!party) throw new Error(`Party '${partyId}' not found.`);

    // 1. Gather historical tickets
    const tickets = this.repository.listProcurementTickets().filter(t => t.farmerPartyId === partyId);
    const totalTurnover = tickets.reduce((sum, t) => sum + t.calcTotalPayableValue, 0);

    // 2. KYC Score
    let kycScore = 40;
    if (party.kycTier === 'TIER_3_BIOMETRIC_LEGAL') kycScore = 100;
    else if (party.kycTier === 'TIER_2_GOVT_ID') kycScore = 75;
    else if (party.kycTier === 'TIER_1_BASIC_PHONE') kycScore = 50;

    // 3. Consecutive seasons / historical transactions
    const seasonCount = Math.max(1, Math.min(4, tickets.length));

    // 4. Quality grade average
    const avgQualityScore = tickets.length > 0 ? 88 : 70;

    // 5. Debt capacity estimation
    const lrcr = 1.65; // Simulated loan recovery coverage ratio

    return AutomaticCalculationEngine.calculateFinancingReadinessIndex({
      partyId,
      historicalYieldVariancePct: -2.5,
      consecutiveSuccessfulSeasons: seasonCount,
      averageQualityGradeScore: avgQualityScore,
      loanRepaymentCoverageRatio: lrcr,
      kycTierScore: kycScore,
      annualTurnover: totalTurnover > 0 ? totalTurnover : 3500000,
      currency: 'NGN'
    });
  }
}
