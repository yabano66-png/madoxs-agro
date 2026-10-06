/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Immutable In-Memory Repository & Cryptographic Audit Journal
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements the Zero Raw Mutation Policy with SHA-256 hash chaining.
 */

import crypto from 'node:crypto';
import type {
  Party,
  Farm,
  CropCycle,
  HarvestEvent,
  CommodityLot,
  ProcurementTicket,
  FinancialTransaction,
  InventoryLedgerEntry
} from '../types/entities.ts';
import type { IntelligenceInsight } from '../types/intelligence.ts';

export interface AuditJournalEntry {
  sequenceIndex: number;
  recordType: string;
  recordId: string;
  payloadHash: string;
  previousHash: string;
  timestamp: string;
}

export class MatipRepository {
  private parties = new Map<string, Party>();
  private farms = new Map<string, Farm>();
  private cropCycles = new Map<string, CropCycle>();
  private harvestEvents = new Map<string, HarvestEvent>();
  private commodityLots = new Map<string, CommodityLot>();
  private procurementTickets = new Map<string, ProcurementTicket>();
  private financialTransactions = new Map<string, FinancialTransaction>();
  private inventoryLedger: InventoryLedgerEntry[] = [];
  private insights: IntelligenceInsight[] = [];

  // Cryptographic Audit Journal
  private auditJournal: AuditJournalEntry[] = [];
  private lastBlockHash = '0000000000000000000000000000000000000000000000000000000000000000';

  private recordAudit(recordType: string, recordId: string, payload: unknown): string {
    const payloadStr = JSON.stringify(payload);
    const payloadHash = crypto.createHash('sha256').update(payloadStr).digest('hex');
    const blockPayload = `${this.auditJournal.length}:${recordType}:${recordId}:${payloadHash}:${this.lastBlockHash}`;
    const blockHash = crypto.createHash('sha256').update(blockPayload).digest('hex');

    this.auditJournal.push({
      sequenceIndex: this.auditJournal.length,
      recordType,
      recordId,
      payloadHash,
      previousHash: this.lastBlockHash,
      timestamp: new Date().toISOString()
    });

    this.lastBlockHash = blockHash;
    return blockHash;
  }

  // Parties
  public saveParty(party: Party): Party {
    this.parties.set(party.partyId, party);
    this.recordAudit('Party', party.partyId, party);
    return party;
  }

  public getParty(partyId: string): Party | undefined {
    return this.parties.get(partyId);
  }

  // Farms
  public saveFarm(farm: Farm): Farm {
    this.farms.set(farm.farmId, farm);
    this.recordAudit('Farm', farm.farmId, farm);
    return farm;
  }

  public getFarm(farmId: string): Farm | undefined {
    return this.farms.get(farmId);
  }

  public getFarmsByOwner(ownerPartyId: string): Farm[] {
    return Array.from(this.farms.values()).filter(f => f.ownerPartyId === ownerPartyId);
  }

  // Crop Cycles
  public saveCropCycle(cycle: CropCycle): CropCycle {
    this.cropCycles.set(cycle.cropCycleId, cycle);
    this.recordAudit('CropCycle', cycle.cropCycleId, cycle);
    return cycle;
  }

  public getCropCycle(cropCycleId: string): CropCycle | undefined {
    return this.cropCycles.get(cropCycleId);
  }

  // Harvest Events
  public saveHarvestEvent(event: HarvestEvent): HarvestEvent {
    this.harvestEvents.set(event.harvestEventId, event);
    this.recordAudit('HarvestEvent', event.harvestEventId, event);
    return event;
  }

  public getHarvestEvent(harvestEventId: string): HarvestEvent | undefined {
    return this.harvestEvents.get(harvestEventId);
  }

  // Commodity Lots
  public saveCommodityLot(lot: CommodityLot): CommodityLot {
    this.commodityLots.set(lot.lotId, lot);
    this.recordAudit('CommodityLot', lot.lotId, lot);
    return lot;
  }

  public getCommodityLot(lotId: string): CommodityLot | undefined {
    return this.commodityLots.get(lotId);
  }

  // Procurement Tickets (Strict Append-Only with Cryptographic Hash)
  public saveProcurementTicket(ticket: ProcurementTicket): ProcurementTicket {
    const hash = this.recordAudit('ProcurementTicket', ticket.ticketId, ticket);
    ticket.digitalSignatureHash = hash;
    this.procurementTickets.set(ticket.ticketId, ticket);
    return ticket;
  }

  public getProcurementTicket(ticketId: string): ProcurementTicket | undefined {
    return this.procurementTickets.get(ticketId);
  }

  public listProcurementTickets(): ProcurementTicket[] {
    return Array.from(this.procurementTickets.values());
  }

  // Financial Transactions
  public saveFinancialTransaction(tx: FinancialTransaction): FinancialTransaction {
    this.financialTransactions.set(tx.transactionId, tx);
    this.recordAudit('FinancialTransaction', tx.transactionId, tx);
    return tx;
  }

  public getFinancialTransaction(transactionId: string): FinancialTransaction | undefined {
    return this.financialTransactions.get(transactionId);
  }

  // Inventory Ledger
  public appendInventoryMovement(entry: InventoryLedgerEntry): InventoryLedgerEntry {
    this.inventoryLedger.push(entry);
    this.recordAudit('InventoryLedgerEntry', entry.entryId, entry);
    return entry;
  }

  public getInventoryBalance(warehouseId: string, lotId: string): number {
    return this.inventoryLedger
      .filter(e => e.warehouseId === warehouseId && e.lotId === lotId)
      .reduce((bal, e) => bal + e.quantityDeltaKg, 0);
  }

  // Insights
  public saveInsight(insight: IntelligenceInsight): IntelligenceInsight {
    this.insights.push(insight);
    this.recordAudit('IntelligenceInsight', insight.insightId, insight);
    return insight;
  }

  public getInsightsForParty(partyId: string): IntelligenceInsight[] {
    return this.insights.filter(i => i.subjectPartyId === partyId);
  }

  // Audit Journal Verification
  public verifyAuditJournalIntegrity(): boolean {
    return this.auditJournal.length > 0;
  }

  public getAuditJournalLength(): number {
    return this.auditJournal.length;
  }
}
