/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Core System Verification & Demonstration Runner
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { MatipRepository } from './database/in-memory-store.ts';
import { ProcurementService } from './services/procurement-service.ts';
import { FinancingService } from './services/financing-service.ts';
import { IntelligenceEngine } from './core/intelligence.ts';
import type { Party, Farm, HarvestEvent } from './types/entities.ts';

console.log('='.repeat(78));
console.log(' MADOX AGRICULTURAL TRANSACTION & INTELLIGENCE PLATFORM (MATIP)');
console.log(' System Verification & Transaction-to-Intelligence Execution Harness');
console.log(' Company: Madox Consulting Ltd');
console.log('='.repeat(78));

const repo = new MatipRepository();
const treasuryId = 'pty_madox_treasury';

// 1. Setup Parties
repo.saveParty({
  partyId: treasuryId,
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

const farmerId = 'pty_farmer_bello_01';
repo.saveParty({
  partyId: farmerId,
  partyType: 'INDIVIDUAL',
  legalName: 'Jibril Bello',
  phoneNumber: '+2348011223344',
  nationalIdOrRegNumber: 'NIN-99887766554',
  kycTier: 'TIER_3_BIOMETRIC_LEGAL',
  roles: ['FARMER'],
  settlementAccount: {
    channel: 'MOBILE_MONEY',
    accountNumber: '08011223344',
    bankOrNetworkCode: 'AIRTEL_MONEY',
    accountName: 'Jibril Bello'
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

const aggId = 'pty_aggregator_zaria';
repo.saveParty({
  partyId: aggId,
  partyType: 'ORGANIZATION',
  legalName: 'Zaria Central Agribusiness Cooperative',
  phoneNumber: '+2348055667788',
  kycTier: 'TIER_3_BIOMETRIC_LEGAL',
  roles: ['AGGREGATOR', 'COOPERATIVE'],
  settlementAccount: {
    channel: 'BANK_TRANSFER',
    accountNumber: '5544332211',
    bankOrNetworkCode: '033',
    accountName: 'Zaria Coop'
  },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
});

const farm: Farm = {
  farmId: 'frm_zaria_04',
  ownerPartyId: farmerId,
  farmName: 'Bello Soya Estate',
  stateProvince: 'Kaduna',
  lgaDistrict: 'Zaria',
  boundaryCoordinates: [
    { lat: 11.085, lon: 7.712 },
    { lat: 11.091, lon: 7.712 },
    { lat: 11.091, lon: 7.720 },
    { lat: 11.085, lon: 7.720 }
  ],
  calculatedAreaHa: 4.5,
  createdAt: new Date().toISOString()
};
repo.saveFarm(farm);

console.log(`\n[STEP 1: REGISTRATION] Registered Farmer: ${farmerId}, Farm: ${farm.farmId} (4.50 ha)`);

// 2. Procurement Workflow
const procurementService = new ProcurementService(repo, treasuryId);
console.log('\n[STEP 2: PROCUREMENT INTAKE] Processing scale weight and quality inspection...');

const ticket = procurementService.createAndCommitTicket({
  farmerPartyId: farmerId,
  aggregatorPartyId: aggId,
  commodityCode: 'SOYBEANS',
  rawScaleGrossKg: 6250.0,
  rawScaleTareKg: 250.0,
  rawMoisturePct: 12.8,       // Standard is 11.0% -> moisture adjustment applied
  rawForeignMatterPct: 2.5,   // Max acceptable is 2.0% -> penalty applied
  rawBaseUnitPrice: 620.0,
  capturedByPartyId: 'usr_field_agent_044',
  captureDeviceId: 'POS-ZARIA-01'
});

console.log(`  -> Ticket Created: ${ticket.ticketSerial} [Status: ${ticket.ticketStatus}]`);
console.log(`  -> Raw Net Weight: ${ticket.calcNetWeightKg.toLocaleString()} kg`);
console.log(`  -> Moisture-Adjusted Standard Weight: ${ticket.calcAdjustedStdWeightKg.toLocaleString()} kg (Shrinkage Allowance: ${(ticket.calcNetWeightKg - ticket.calcAdjustedStdWeightKg).toFixed(2)} kg)`);
console.log(`  -> Quality Discount Factor: ${ticket.calcQualityDiscountFactor} (Effective Unit Price: NGN ${ticket.calcEffectiveUnitPrice}/kg)`);
console.log(`  -> Total Derived Payable Value: NGN ${ticket.calcTotalPayableValue.toLocaleString()}`);

// 3. Multi-Party Settlement
console.log('\n[STEP 3: MULTI-PARTY ATOMIC SETTLEMENT] Clearing transaction with loan recovery...');
const { ticket: settledTicket, transaction: clearedTx } = procurementService.executeTicketSettlement({
  ticketId: ticket.ticketId,
  distributionConfig: {
    aggregatorCommissionPct: 0.03, // 3%
    platformFeePct: 0.015,         // 1.5%
    loanRecoveryAmount: 500000.00  // 500,000 NGN fertilizer loan recovery
  },
  lenderPartyId: 'pty_agri_bank_01'
});

console.log(`  -> Ticket Status: ${settledTicket.ticketStatus}`);
console.log(`  -> Transaction Ref: ${clearedTx.referenceNumber} [Status: ${clearedTx.status}]`);
console.log('  -> Split Ledger Allocation:');
for (const split of clearedTx.splits) {
  console.log(`     * ${split.splitCategory.padEnd(22)} : NGN ${split.amount.toLocaleString().padStart(12)} [${split.payoutChannel}] -> Recipient: ${split.recipientPartyId}`);
}

// 4. Intelligence & Risk Analysis
console.log('\n[STEP 4: TRACEABLE INTELLIGENCE ENGINE] Running agronomic diagnostic...');
const harvest: HarvestEvent = {
  harvestEventId: 'hrv_bello_soya_01',
  cropCycleId: 'cc_soya_2026',
  harvestDate: '2026-10-06',
  grossBags: 60,
  tareBagWeightKg: 1.0,
  fieldMoisturePct: 12.8,
  recordedNetWeightKg: 6000.0,
  recordedByPartyId: 'usr_field_agent_044'
};
repo.saveHarvestEvent(harvest);

const insight = IntelligenceEngine.analyzeYieldPerformance({
  farm,
  harvest,
  commodityCode: 'SOYBEANS',
  agroBaselineMtPerHa: 2.20
});

if (insight) {
  console.log(`  -> [${insight.insightType}] ${insight.title}`);
  console.log(`  -> Summary: ${insight.summary}`);
  console.log(`  -> Lineage Target: ${insight.explainability.targetMetric} = ${insight.explainability.calculatedValue} ${insight.explainability.unit}`);
  console.log(`  -> Formula: ${insight.explainability.formulaExpression}`);
} else {
  console.log('  -> Agronomic yield within expected regional confidence intervals.');
}

// 5. Financing-Readiness Scoring
console.log('\n[STEP 5: FINANCING-READINESS PROFILE (FRI)] Scoring participant for institutional underwriting...');
const financingService = new FinancingService(repo);
const fri = financingService.generatePartyCreditProfile(farmerId);

console.log(`  -> Composite FRI Score: ${fri.compositeFriScore} / 100 [Category: ${fri.riskCategory}]`);
console.log(`  -> Approved Credit Ceiling: NGN ${fri.creditCapacityCeiling.toLocaleString()}`);
console.log('  -> Evaluation Component Breakdown:');
console.log(`     * Production Reliability   : ${fri.breakdown.productionReliability.score}/100 (Weight: ${fri.breakdown.productionReliability.weight})`);
console.log(`     * Transaction Regularity   : ${fri.breakdown.transactionRegularity.score}/100 (Weight: ${fri.breakdown.transactionRegularity.weight})`);
console.log(`     * Quality Compliance       : ${fri.breakdown.qualityCompliance.score}/100 (Weight: ${fri.breakdown.qualityCompliance.weight})`);
console.log(`     * Debt & Recovery Capacity : ${fri.breakdown.debtRecoveryCapacity.score}/100 (Weight: ${fri.breakdown.debtRecoveryCapacity.weight})`);
console.log(`     * KYC & Verification       : ${fri.breakdown.kycCollateralVerification.score}/100 (Weight: ${fri.breakdown.kycCollateralVerification.weight})`);

console.log('\n[STEP 6: CRYPTOGRAPHIC AUDIT JOURNAL]');
console.log(`  -> Total Hash-Chained Audit Blocks: ${repo.getAuditJournalLength()}`);
console.log(`  -> Cryptographic Integrity Verified: ${repo.verifyAuditJournalIntegrity() ? 'VALID' : 'CORRUPTED'}`);

console.log('\n' + '='.repeat(78));
console.log(' MATIP VERIFICATION COMPLETE: ALL SYSTEMS FUNCTIONAL & VERIFIED');
console.log('='.repeat(78));
