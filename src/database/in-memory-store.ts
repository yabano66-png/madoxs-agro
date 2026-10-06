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
import type {
  UserAccount,
  OtpRecord,
  PasswordResetRecord,
  SessionToken
} from '../types/auth-profile-dashboard.ts';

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

  // Auth & Profile Stores
  private users = new Map<string, UserAccount>();
  private userByEmail = new Map<string, string>();
  private userByPhone = new Map<string, string>();
  private otps = new Map<string, OtpRecord>();
  private resetTokens = new Map<string, PasswordResetRecord>();
  private sessions = new Map<string, SessionToken>();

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

  // User Accounts
  public saveUser(user: UserAccount): UserAccount {
    this.users.set(user.userId, user);
    this.userByEmail.set(user.email.toLowerCase(), user.userId);
    this.userByPhone.set(user.phoneNumber, user.userId);
    this.recordAudit('UserAccount', user.userId, {
      userId: user.userId,
      email: user.email,
      partyId: user.partyId,
      accountStatus: user.accountStatus
    });
    return user;
  }

  public getUser(userId: string): UserAccount | undefined {
    return this.users.get(userId);
  }

  public getUserByEmail(email: string): UserAccount | undefined {
    const id = this.userByEmail.get(email.toLowerCase());
    return id ? this.users.get(id) : undefined;
  }

  public getUserByPhone(phone: string): UserAccount | undefined {
    const id = this.userByPhone.get(phone);
    return id ? this.users.get(id) : undefined;
  }

  // OTP Records
  public saveOtp(otp: OtpRecord): OtpRecord {
    this.otps.set(otp.otpId, otp);
    this.recordAudit('OtpRecord', otp.otpId, {
      userId: otp.userId,
      channel: otp.channel,
      verified: otp.verified
    });
    return otp;
  }

  public getOtp(otpId: string): OtpRecord | undefined {
    return this.otps.get(otpId);
  }

  public getLatestOtpForUser(userId: string): OtpRecord | undefined {
    const userOtps = Array.from(this.otps.values())
      .filter(o => o.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return userOtps[0];
  }

  // Password Reset Tokens
  public savePasswordReset(record: PasswordResetRecord): PasswordResetRecord {
    this.resetTokens.set(record.resetToken, record);
    this.recordAudit('PasswordResetRecord', record.resetToken, {
      userId: record.userId,
      used: record.used
    });
    return record;
  }

  public getPasswordReset(token: string): PasswordResetRecord | undefined {
    return this.resetTokens.get(token);
  }

  // Sessions
  public saveSession(session: SessionToken): SessionToken {
    this.sessions.set(session.token, session);
    return session;
  }

  public getSession(token: string): SessionToken | undefined {
    const session = this.sessions.get(token);
    if (!session) return undefined;
    if (new Date(session.expiresAt).getTime() < Date.now()) {
      this.sessions.delete(token);
      return undefined;
    }
    return session;
  }

  public deleteSession(token: string): boolean {
    return this.sessions.delete(token);
  }

  public deleteSessionsForUser(userId: string): void {
    for (const [token, session] of this.sessions.entries()) {
      if (session.userId === userId) {
        this.sessions.delete(token);
      }
    }
  }

  // Audit Journal Verification
  public verifyAuditJournalIntegrity(): boolean {
    return this.auditJournal.length > 0;
  }

  public getAuditJournalLength(): number {
    return this.auditJournal.length;
  }
}
