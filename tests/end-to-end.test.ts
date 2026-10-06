import { describe, it } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { ProcurementService } from '../src/services/procurement-service.ts';
import { FinancingService } from '../src/services/financing-service.ts';
import { IntelligenceEngine } from '../src/core/intelligence.ts';
import type { Party, Farm, HarvestEvent } from '../src/types/entities.ts';

describe('MATIP End-to-End Lifecycle & Intelligence Integration', () => {
  it('should execute full lifecycle: Farm -> Harvest -> Procurement -> Settlement -> FRI -> Intelligence', () => {
    const repo = new MatipRepository();
    const treasuryPartyId = 'pty_madox_treasury_001';

    // 0. Register Treasury
    repo.saveParty({
      partyId: treasuryPartyId,
      partyType: 'ORGANIZATION',
      legalName: 'Madox Consulting Ltd Treasury',
      phoneNumber: '+2348000000000',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['MADOX_ADMIN'],
      settlementAccount: {
        channel: 'BANK_TRANSFER',
        accountNumber: '0123456789',
        bankOrNetworkCode: '058',
        accountName: 'Madox Consulting Ltd'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // 1. Register Farmer
    const farmerId = 'pty_farmer_ibrahim';
    const farmer: Party = {
      partyId: farmerId,
      partyType: 'INDIVIDUAL',
      legalName: 'Ibrahim Danladi',
      phoneNumber: '+2348012345678',
      nationalIdOrRegNumber: 'NIN-12345678901',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['FARMER'],
      settlementAccount: {
        channel: 'MOBILE_MONEY',
        accountNumber: '08012345678',
        bankOrNetworkCode: 'MTN_MOMO',
        accountName: 'Ibrahim Danladi'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(farmer);

    // 2. Register Aggregator
    const aggregatorId = 'pty_aggregator_kaduna';
    const aggregator: Party = {
      partyId: aggregatorId,
      partyType: 'ORGANIZATION',
      legalName: 'Kaduna Grain Aggregation Hub Ltd',
      phoneNumber: '+2348099887766',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['AGGREGATOR'],
      settlementAccount: {
        channel: 'BANK_TRANSFER',
        accountNumber: '9988776655',
        bankOrNetworkCode: '033',
        accountName: 'Kaduna Grain Hub'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(aggregator);

    // 3. Register Farm with 3.0 Hectares
    const farm: Farm = {
      farmId: 'frm_kaduna_001',
      ownerPartyId: farmerId,
      farmName: 'Danladi Family Farmland',
      stateProvince: 'Kaduna',
      lgaDistrict: 'Giwa',
      boundaryCoordinates: [
        { lat: 11.284, lon: 7.421 },
        { lat: 11.289, lon: 7.421 },
        { lat: 11.289, lon: 7.428 },
        { lat: 11.284, lon: 7.428 }
      ],
      calculatedAreaHa: 3.0,
      createdAt: new Date().toISOString()
    };
    repo.saveFarm(farm);

    // 4. Record Harvest Event (3,300 kg total net harvest)
    const harvest: HarvestEvent = {
      harvestEventId: 'hrv_2026_001',
      cropCycleId: 'cc_maize_2026',
      harvestDate: '2026-10-04',
      grossBags: 34,
      tareBagWeightKg: 1.0,
      fieldMoisturePct: 13.0,
      recordedNetWeightKg: 3300.0,
      recordedByPartyId: 'usr_field_agent_007'
    };
    repo.saveHarvestEvent(harvest);

    // 5. Run Procurement Workflow via ProcurementService
    const procurementService = new ProcurementService(repo, treasuryPartyId);
    const ticket = procurementService.createAndCommitTicket({
      farmerPartyId: farmerId,
      aggregatorPartyId: aggregatorId,
      commodityCode: 'MAIZE',
      rawScaleGrossKg: 3450.0,
      rawScaleTareKg: 150.0,
      rawMoisturePct: 13.5, // 1% above 12.5% standard
      rawForeignMatterPct: 1.5, // within 2.0% threshold
      rawBaseUnitPrice: 480.0,
      capturedByPartyId: 'usr_field_agent_007',
      captureDeviceId: 'POS-TERMINAL-01'
    });

    assert.strictEqual(ticket.ticketStatus, 'COMMITTED');
    assert.strictEqual(ticket.calcNetWeightKg, 3300.0);
    // Adjusted weight: 3300 * (100 - 13.5) / (100 - 12.5) = 3300 * 86.5 / 87.5 = 3262.29
    assert.strictEqual(ticket.calcAdjustedStdWeightKg, 3262.29);
    assert.strictEqual(ticket.calcEffectiveUnitPrice, 480.0);
    assert.strictEqual(ticket.calcTotalPayableValue, 1565899.20);

    // 6. Execute Multi-Party Settlement with Loan Recovery
    const lenderId = 'pty_boa_microfinance';
    repo.saveParty({
      partyId: lenderId,
      partyType: 'ORGANIZATION',
      legalName: 'Bank of Agriculture Microfinance',
      phoneNumber: '+2348033333333',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['FINANCIER'],
      settlementAccount: {
        channel: 'BANK_TRANSFER',
        accountNumber: '2233445566',
        bankOrNetworkCode: '057',
        accountName: 'BOA Microfinance'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const { ticket: settledTicket, transaction: clearedTx } = procurementService.executeTicketSettlement({
      ticketId: ticket.ticketId,
      distributionConfig: {
        aggregatorCommissionPct: 0.03, // 3%
        platformFeePct: 0.015,         // 1.5%
        loanRecoveryAmount: 300000.00  // 300,000 NGN input loan recovery
      },
      lenderPartyId: lenderId
    });

    assert.strictEqual(settledTicket.ticketStatus, 'DISBURSED');
    assert.strictEqual(clearedTx.status, 'EXECUTED_CLEARED');
    assert.strictEqual(clearedTx.totalClearingAmount, 1565899.20);

    // Verify all 4 splits sum to the exact cent
    const sumSplits = Math.round(clearedTx.splits.reduce((acc, s) => acc + s.amount, 0) * 100) / 100;
    assert.strictEqual(sumSplits, clearedTx.totalClearingAmount);

    // 7. Intelligence Engine: Detect Yield Anomaly
    // Actual yield: 3.3 MT / 3.0 ha = 1.10 MT/ha. Regional baseline = 2.85 MT/ha.
    // Variance: ((1.10 - 2.85) / 2.85) * 100 = -61.40%
    const insight = IntelligenceEngine.analyzeYieldPerformance({
      farm,
      harvest,
      commodityCode: 'MAIZE',
      agroBaselineMtPerHa: 2.85
    });

    assert.ok(insight);
    assert.strictEqual(insight?.insightType, 'RISK_ALERT');
    assert.strictEqual(insight?.explainability.targetMetric, 'yield_per_hectare');
    assert.strictEqual(insight?.explainability.calculatedValue, 1.10);
    assert.strictEqual(insight?.explainability.benchmarkComparison?.variancePct, -61.40);

    // 8. Financing-Readiness Scoring (FRI)
    const financingService = new FinancingService(repo);
    const friProfile = financingService.generatePartyCreditProfile(farmerId);

    assert.strictEqual(friProfile.partyId, farmerId);
    assert.ok(friProfile.compositeFriScore > 0 && friProfile.compositeFriScore <= 100);
    assert.ok(friProfile.creditCapacityCeiling > 0);

    // 9. Verify Cryptographic Audit Journal
    assert.ok(repo.verifyAuditJournalIntegrity());
    assert.ok(repo.getAuditJournalLength() >= 5);
  });
});
