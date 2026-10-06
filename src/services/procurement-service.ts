/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Procurement Orchestrator Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements the end-to-end procurement workflow:
 * Raw capture -> ACE derivation -> State machine transition -> Multi-party settlement
 */

import { MatipRepository } from '../database/in-memory-store.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import { ProcurementTicketStateMachine } from '../core/state-machine.ts';
import { ClearingEngine } from '../core/clearing-engine.ts';
import type { SettlementDistributionConfig } from '../core/clearing-engine.ts';
import type { ProcurementTicket, FinancialTransaction, GeoCoordinate } from '../types/entities.ts';

export interface CreateTicketCommand {
  farmerPartyId: string;
  aggregatorPartyId: string;
  commodityCode: string;
  rawScaleGrossKg: number;
  rawScaleTareKg: number;
  rawMoisturePct: number;
  rawForeignMatterPct: number;
  rawBaseUnitPrice: number;
  currency?: string;
  captureGpsPoint?: GeoCoordinate;
  capturedByPartyId: string;
  captureDeviceId: string;
}

export class ProcurementService {
  private repository: MatipRepository;
  private platformTreasuryPartyId: string;
  private ace: AutomaticCalculationEngine;

  constructor(repository: MatipRepository, platformTreasuryPartyId: string) {
    this.repository = repository;
    this.platformTreasuryPartyId = platformTreasuryPartyId;
    this.ace = new AutomaticCalculationEngine(repository);
  }

  /**
   * Orchestrates procurement ticket intake, executes deterministic ACE derivations,
   * transitions state, and saves to the immutable ledger.
   */
  public createAndCommitTicket(command: CreateTicketCommand): ProcurementTicket {
    // 1. Verify Parties exist
    const farmer = this.repository.getParty(command.farmerPartyId);
    if (!farmer) throw new Error(`Farmer party ID '${command.farmerPartyId}' not found.`);

    const aggregator = this.repository.getParty(command.aggregatorPartyId);
    if (!aggregator) throw new Error(`Aggregator party ID '${command.aggregatorPartyId}' not found.`);

    // 2. Execute ACE Level 1 Deterministic Derivation (repo-backed commodity rules)
    const aceResults = this.ace.calculateProcurementPricing(
      command.rawScaleGrossKg,
      command.rawScaleTareKg,
      command.rawMoisturePct,
      command.rawForeignMatterPct,
      command.rawBaseUnitPrice,
      command.commodityCode
    );

    // 3. Assemble Procurement Ticket
    const ticketId = `tkt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const ticketSerial = `MADOX-TKT-${Date.now().toString().slice(-6)}`;
    const now = new Date().toISOString();

    let status = ProcurementTicketStateMachine.transition('DRAFT', 'WEIGHED');
    status = ProcurementTicketStateMachine.transition(status, 'GRADED');
    status = ProcurementTicketStateMachine.transition(status, 'PRICED');
    status = ProcurementTicketStateMachine.transition(status, 'COMMITTED');

    const ticket: ProcurementTicket = {
      ticketId,
      ticketSerial,
      farmerPartyId: command.farmerPartyId,
      aggregatorPartyId: command.aggregatorPartyId,
      commodityCode: command.commodityCode,

      // Raw Level 0 Data
      rawScaleGrossKg: command.rawScaleGrossKg,
      rawScaleTareKg: command.rawScaleTareKg,
      rawMoisturePct: command.rawMoisturePct,
      rawForeignMatterPct: command.rawForeignMatterPct,
      rawBaseUnitPrice: command.rawBaseUnitPrice,
      currency: command.currency || 'NGN',
      captureGpsPoint: command.captureGpsPoint,
      capturedByPartyId: command.capturedByPartyId,
      captureDeviceId: command.captureDeviceId,
      capturedAt: now,

      // Derived Level 1 Data (ACE)
      calcNetWeightKg: aceResults.netWeightKg,
      calcAdjustedStdWeightKg: aceResults.adjustedStandardWeightKg,
      calcQualityDiscountFactor: aceResults.qualityDiscountFactor,
      calcEffectiveUnitPrice: aceResults.effectiveUnitPrice,
      calcTotalPayableValue: aceResults.totalPayableValue,

      ticketStatus: status,
      digitalSignatureHash: '',
      createdAt: now,
      updatedAt: now
    };

    return this.repository.saveProcurementTicket(ticket);
  }

  /**
   * Triggers multi-party atomic settlement clearing for a committed ticket
   */
  public executeTicketSettlement(params: {
    ticketId: string;
    distributionConfig: SettlementDistributionConfig;
    lenderPartyId?: string;
  }): { ticket: ProcurementTicket; transaction: FinancialTransaction } {
    const ticket = this.repository.getProcurementTicket(params.ticketId);
    if (!ticket) throw new Error(`Ticket '${params.ticketId}' not found.`);

    const farmer = this.repository.getParty(ticket.farmerPartyId);
    if (!farmer) throw new Error(`Farmer '${ticket.farmerPartyId}' not found.`);

    // 1. Transition State Machine: COMMITTED -> ESCROW_RESERVED
    ticket.ticketStatus = ProcurementTicketStateMachine.transition(ticket.ticketStatus, 'ESCROW_RESERVED');

    // 2. Compute Atomic Dual-Entry Splits
    const splits = ClearingEngine.calculateSplits({
      totalTicketValue: ticket.calcTotalPayableValue,
      farmerPartyId: ticket.farmerPartyId,
      aggregatorPartyId: ticket.aggregatorPartyId,
      platformTreasuryPartyId: this.platformTreasuryPartyId,
      lenderPartyId: params.lenderPartyId,
      config: params.distributionConfig,
      farmerPayoutChannel: farmer.settlementAccount.channel
    });

    // 3. Assemble and Clear Financial Transaction
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const txRef = `CLR-REF-${Date.now().toString().slice(-8)}`;

    const transaction: FinancialTransaction = {
      transactionId: txId,
      referenceNumber: txRef,
      procurementTicketId: ticket.ticketId,
      totalClearingAmount: ticket.calcTotalPayableValue,
      currency: ticket.currency,
      splits,
      status: 'ESCROW_LOCKED',
      createdAt: new Date().toISOString()
    };

    // 4. Execute atomic clearing simulation
    const clearedTx = ClearingEngine.executeClearing(transaction, split => {
      // Channel disbursement simulation (Mobile Money / Bank Transfer)
      return {
        success: true,
        channelRef: `SIM_GATEWAY_${split.splitCategory}_${Date.now()}`
      };
    });

    this.repository.saveFinancialTransaction(clearedTx);

    // 5. Transition State Machine: ESCROW_RESERVED -> DISBURSED
    ticket.ticketStatus = ProcurementTicketStateMachine.transition(ticket.ticketStatus, 'DISBURSED');
    ticket.updatedAt = new Date().toISOString();

    return { ticket, transaction: clearedTx };
  }
}
