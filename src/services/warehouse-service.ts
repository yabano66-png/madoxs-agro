import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type {
  Warehouse, StorageBin, InventoryLedgerEntry, InventoryPosition,
  InventoryMovementType, WarehouseReceivingRecord, InventoryReservation,
  InventoryHold, StockTransfer, WarehouseDispatch, WarehouseDispatchItem,
  StockAdjustment, StockAdjustmentCategory, CycleCount, NotificationRecord,
  ReceivingSourceType, ReceivingQualityStatus, WorkflowInstance, IntelligenceInsight
} from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class WarehouseService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // ============================================================
  // 1. WAREHOUSE FACILITY & STORAGE LOCATION (BINS)
  // ============================================================

  public createWarehouse(
    context: AuthContext,
    data: {
      warehouseCode: string;
      warehouseName: string;
      operatorPartyId?: string;
      ownerPartyId?: string;
      organizationId?: string;
      projectId?: string;
      managerUserId?: string;
      storageType?: 'SILO_COMPLEX' | 'FLAT_WAREHOUSE' | 'COLD_CHAIN';
      totalCapacityMt: number;
      supportedCommodityCodes?: string[];
      stateProvince: string;
      lgaDistrict: string;
      address?: string;
      geoPoint?: { latitude: number; longitude: number };
      isLicensedBonded?: boolean;
    }
  ): Warehouse {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'warehouses', { targetOrganizationId: data.organizationId || context.organization?.organizationId || context.user.partyId }
    );

    const warehouseId = `wh_${randomUUID().split('-')[0]}`;
    const operatorPartyId = data.operatorPartyId || context.organization?.organizationId || context.user.partyId;
    const warehouse: Warehouse = {
      warehouseId,
      warehouseCode: data.warehouseCode,
      warehouseName: data.warehouseName,
      operatorPartyId,
      ownerPartyId: data.ownerPartyId || operatorPartyId,
      organizationId: data.organizationId || context.organization?.organizationId,
      projectId: data.projectId,
      managerUserId: data.managerUserId || context.user.userId,
      storageType: data.storageType || 'FLAT_WAREHOUSE',
      totalCapacityMt: data.totalCapacityMt || 0,
      supportedCommodityCodes: data.supportedCommodityCodes || [],
      stateProvince: data.stateProvince,
      lgaDistrict: data.lgaDistrict,
      address: data.address || '',
      geoPoint: data.geoPoint || { latitude: 9.0820, longitude: 8.6753 },
      isLicensedBonded: data.isLicensedBonded ?? false,
      isActive: true,
      operatingStatus: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    return this.repository.saveWarehouse(warehouse);
  }

  public getWarehouse(context: AuthContext, warehouseId: string): Warehouse {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'warehouses', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const wh = this.repository.getWarehouse(warehouseId);
    if (!wh) throw new Error(`Warehouse ${warehouseId} not found.`);
    return wh;
  }

  public listWarehouses(context: AuthContext): Warehouse[] {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'warehouses', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const all = this.repository.getAllWarehouses();
    const isGlobal = context.roles.some(r => r === 'MADOX_ADMIN' || r === 'FINANCIER' || r === 'CUSTOMER_CARE');
    if (isGlobal) return all;

    const orgId = context.organization?.organizationId;
    const partyId = context.user.partyId;
    return all.filter(w =>
      (orgId && w.organizationId === orgId) ||
      w.operatorPartyId === partyId ||
      w.ownerPartyId === partyId
    );
  }

  public createStorageBin(
    context: AuthContext,
    warehouseId: string,
    data: { binCode: string; zoneId: string; binCapacityMt?: number; currentCommodityCode?: string }
  ): StorageBin {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'warehouses', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const wh = this.repository.getWarehouse(warehouseId);
    if (!wh) throw new Error(`Warehouse ${warehouseId} not found.`);

    const binId = `bin_${randomUUID().split('-')[0]}`;
    const bin: StorageBin = {
      binId,
      warehouseId,
      zoneId: data.zoneId,
      binCode: data.binCode,
      binCapacityMt: data.binCapacityMt || 0,
      currentCommodityCode: data.currentCommodityCode,
      isActive: true
    };

    return this.repository.saveStorageBin(bin);
  }

  public listStorageBins(context: AuthContext, warehouseId: string): StorageBin[] {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'warehouses', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.getStorageBinsForWarehouse(warehouseId);
  }

  // ============================================================
  // 2. AUTHORITATIVE PHYSICAL RECEIVING (EVENTS + LEDGER INTAKE)
  // ============================================================

  public receiveCommodity(
    context: AuthContext,
    input: {
      warehouseId: string;
      binId?: string;
      lotId: string;
      commodityCode: string;
      sourceType: ReceivingSourceType;
      sourceReferenceId: string;
      ownerPartyId: string;
      expectedQuantityKg: number;
      receivedQuantityKg: number;
      acceptedQuantityKg: number;
      rejectedQuantityKg?: number;
      qualityStatus?: ReceivingQualityStatus;
      inspectionRecordId?: string;
      overReceiptReason?: string;
      overReceiptAuthorizedBy?: string;
      documentIds?: string[];
      idempotencyKey: string;
    }
  ): { receiving: WarehouseReceivingRecord; ledger: InventoryLedgerEntry; hold?: InventoryHold } {
    // RBAC: WAREHOUSEMAN, WAREHOUSE_OPERATOR, PROGRAMME_MANAGER, or MADOX_ADMIN
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    // 1. Idempotency Check
    const existingReceivingId = this.repository.getReceivingIdByIdempotencyKey(input.idempotencyKey);
    if (existingReceivingId) {
      const existing = this.repository.getWarehouseReceiving(existingReceivingId);
      if (existing) {
        const lotEntries = this.repository.getInventoryForLot(existing.lotId);
        const relatedLedger = lotEntries.find(e => e.referenceId === existing.receivingId) || lotEntries[lotEntries.length - 1];
        return { receiving: existing, ledger: relatedLedger };
      }
    }

    // 2. Warehouse & Lot validations
    const wh = this.repository.getWarehouse(input.warehouseId);
    if (!wh || !wh.isActive || wh.operatingStatus === 'SUSPENDED' || wh.operatingStatus === 'CLOSED') {
      throw new Error(`Warehouse ${input.warehouseId} is not active for receiving.`);
    }

    const rejectedKg = input.rejectedQuantityKg ?? 0;
    if (Math.round((input.acceptedQuantityKg + rejectedKg) * 100) !== Math.round(input.receivedQuantityKg * 100)) {
      throw new Error(`Receiving balance violation: accepted (${input.acceptedQuantityKg} kg) + rejected (${rejectedKg} kg) must equal received (${input.receivedQuantityKg} kg).`);
    }

    // 3. Over-receiving control
    if (input.receivedQuantityKg > input.expectedQuantityKg) {
      if (!input.overReceiptAuthorizedBy || !input.overReceiptReason) {
        throw new Error(
          `UNAUTHORIZED OVER-RECEIVING: Received ${input.receivedQuantityKg} kg exceeds expected ${input.expectedQuantityKg} kg. Explicit authorization and reason required.`
        );
      }
    }

    // 4. Create receiving event record
    const receivingId = `rcv_${randomUUID().split('-')[0]}`;
    const qualityStatus = input.qualityStatus || (rejectedKg > 0 ? 'CONDITIONALLY_ACCEPTED' : 'ACCEPTED');

    const receivingRecord: WarehouseReceivingRecord = {
      receivingId,
      warehouseId: input.warehouseId,
      binId: input.binId,
      lotId: input.lotId,
      commodityCode: input.commodityCode,
      sourceType: input.sourceType,
      sourceReferenceId: input.sourceReferenceId,
      ownerPartyId: input.ownerPartyId,
      expectedQuantityKg: input.expectedQuantityKg,
      receivedQuantityKg: input.receivedQuantityKg,
      acceptedQuantityKg: input.acceptedQuantityKg,
      rejectedQuantityKg: rejectedKg,
      qualityStatus,
      inspectionRecordId: input.inspectionRecordId,
      overReceipt: input.receivedQuantityKg > input.expectedQuantityKg ? {
        authorizedByUserId: input.overReceiptAuthorizedBy!,
        reason: input.overReceiptReason!,
        excessKg: input.receivedQuantityKg - input.expectedQuantityKg
      } : undefined,
      documentIds: input.documentIds || [],
      idempotencyKey: input.idempotencyKey,
      receiverUserId: context.user.userId,
      receivedAt: new Date().toISOString()
    };

    this.repository.saveWarehouseReceiving(receivingRecord);

    // 5. Authoritative Ledger Invariant Update
    const currentOnHand = this.repository.getCurrentStockKg(input.warehouseId, input.lotId);
    const newOnHand = AutomaticCalculationEngine.round2(currentOnHand + input.acceptedQuantityKg);

    let hold: InventoryHold | undefined;
    const isQuarantined = qualityStatus === 'QUARANTINED';

    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: input.warehouseId,
      binId: input.binId,
      lotId: input.lotId,
      commodityCode: input.commodityCode,
      movementType: 'INTAKE',
      quantityDeltaKg: input.acceptedQuantityKg,
      quarantinedDeltaKg: isQuarantined ? input.acceptedQuantityKg : 0,
      runningBalanceKg: newOnHand,
      ownerPartyId: input.ownerPartyId,
      referenceType: 'WAREHOUSE_RECEIVING',
      referenceId: receivingId,
      reason: `Intake from ${input.sourceType}: ref ${input.sourceReferenceId}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);

    // If quarantined, create distinct InventoryHold
    if (isQuarantined) {
      hold = {
        holdId: `hld_${randomUUID().split('-')[0]}`,
        warehouseId: input.warehouseId,
        lotId: input.lotId,
        quantityKg: input.acceptedQuantityKg,
        holdType: 'QUARANTINE',
        reason: `Quality quarantine placed upon receipt ${receivingId}`,
        sourceReceivingId: receivingId,
        status: 'ACTIVE',
        placedByUserId: context.user.userId,
        createdAt: new Date().toISOString()
      };
      this.repository.saveInventoryHold(hold);
    }

    // Legacy store compatibility
    this.syncLegacyStore(savedLedger);

    // Dispatch notification
    this.repository.saveNotification({
      notificationId: `notif_${randomUUID().split('-')[0]}`,
      recipientPartyId: wh.operatorPartyId,
      category: 'WAREHOUSE_RECEIVING',
      title: 'Commodity Received',
      message: `Received ${input.acceptedQuantityKg} kg of ${input.commodityCode} (Lot: ${input.lotId}) at ${wh.warehouseName}.`,
      entityTable: 'warehouse_receivings',
      entityId: receivingId,
      isRead: false,
      createdAt: new Date().toISOString()
    });

    return { receiving: receivingRecord, ledger: savedLedger, hold };
  }

  // ============================================================
  // 3. INVENTORY POSITION & QUERIES
  // ============================================================

  public getInventoryPosition(context: AuthContext, warehouseId: string, lotId: string): InventoryPosition {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.getInventoryPosition(warehouseId, lotId);
  }

  public listInventoryPositions(context: AuthContext, warehouseId?: string): InventoryPosition[] {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.listInventoryPositions(warehouseId);
  }

  public getInventoryHistory(context: AuthContext, warehouseId: string, lotId: string): InventoryLedgerEntry[] {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.getInventoryLedgerEntries({ warehouseId, lotId });
  }

  // ============================================================
  // 4. RESERVATIONS & ALLOCATIONS
  // ============================================================

  public createReservation(
    context: AuthContext,
    input: {
      warehouseId: string;
      lotId: string;
      commodityCode?: string;
      quantityKg: number;
      kind: 'RESERVATION' | 'ALLOCATION';
      referenceType: 'ORDER' | 'PROCUREMENT' | 'PROJECT';
      referenceId: string;
      destinationPartyId?: string;
      expiresAt?: string;
      ttlMinutes?: number;
    }
  ): { reservation: InventoryReservation; ledger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    if (input.quantityKg <= 0) throw new Error('Reservation quantity must be strictly positive.');

    const pos = this.repository.getInventoryPosition(input.warehouseId, input.lotId);
    if (pos.availableKg < input.quantityKg) {
      throw new Error(
        `INSUFFICIENT AVAILABLE INVENTORY: Requested ${input.quantityKg} kg, but only ${pos.availableKg} kg available (on-hand: ${pos.onHandKg} kg, reserved: ${pos.reservedKg} kg, held: ${pos.heldKg} kg, quarantined: ${pos.quarantinedKg} kg).`
      );
    }

    const reservationId = `res_${randomUUID().split('-')[0]}`;
    const calculatedExpiresAt = input.expiresAt || (input.ttlMinutes ? new Date(Date.now() + input.ttlMinutes * 60000).toISOString() : undefined);
    const reservation: InventoryReservation = {
      reservationId,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      commodityCode: input.commodityCode || pos.commodityCode,
      quantityKg: input.quantityKg,
      kind: input.kind,
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      destinationPartyId: input.destinationPartyId,
      expiresAt: calculatedExpiresAt,
      status: 'ACTIVE',
      createdByUserId: context.user.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.repository.saveInventoryReservation(reservation);

    // Ledger entry adjusts reservation/allocation bucket without moving physical goods (quantityDelta = 0)
    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      commodityCode: input.commodityCode || pos.commodityCode,
      movementType: input.kind === 'ALLOCATION' ? 'ALLOCATION' : 'RESERVATION',
      quantityDeltaKg: 0,
      reservedDeltaKg: input.kind === 'RESERVATION' ? input.quantityKg : 0,
      allocatedDeltaKg: input.kind === 'ALLOCATION' ? input.quantityKg : 0,
      runningBalanceKg: pos.onHandKg,
      ownerPartyId: pos.ownerPartyId,
      referenceType: 'RESERVATION',
      referenceId: reservationId,
      referenceOrderId: input.referenceType === 'ORDER' ? input.referenceId : undefined,
      reason: `${input.kind} for ${input.referenceType} ${input.referenceId}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    this.syncLegacyStore(savedLedger);

    return { reservation, ledger: savedLedger };
  }

  public releaseReservation(
    context: AuthContext,
    reservationId: string
  ): { reservation: InventoryReservation; ledger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const reservation = this.repository.getInventoryReservation(reservationId);
    if (!reservation) throw new Error(`Reservation ${reservationId} not found.`);
    if (reservation.status !== 'ACTIVE') throw new Error(`Reservation is not ACTIVE (status: ${reservation.status}).`);

    const pos = this.repository.getInventoryPosition(reservation.warehouseId, reservation.lotId);

    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: reservation.warehouseId,
      lotId: reservation.lotId,
      commodityCode: reservation.commodityCode,
      movementType: 'RESERVATION_RELEASE',
      quantityDeltaKg: 0,
      reservedDeltaKg: reservation.kind === 'RESERVATION' ? -reservation.quantityKg : 0,
      allocatedDeltaKg: reservation.kind === 'ALLOCATION' ? -reservation.quantityKg : 0,
      runningBalanceKg: pos.onHandKg,
      ownerPartyId: pos.ownerPartyId,
      referenceType: 'RESERVATION',
      referenceId: reservationId,
      reason: `Release of ${reservation.kind} ${reservationId}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    reservation.status = 'RELEASED';
    reservation.updatedAt = new Date().toISOString();
    this.repository.saveInventoryReservation(reservation);
    this.syncLegacyStore(savedLedger);

    return { reservation, ledger: savedLedger };
  }

  // ============================================================
  // 5. HOLDS & QUARANTINE
  // ============================================================

  public placeHold(
    context: AuthContext,
    input: {
      warehouseId: string;
      lotId: string;
      quantityKg: number;
      holdType: 'HOLD' | 'QUARANTINE';
      reason: string;
      sourceReceivingId?: string;
    }
  ): { hold: InventoryHold; ledger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'update', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    if (input.quantityKg <= 0) throw new Error('Hold quantity must be strictly positive.');
    const pos = this.repository.getInventoryPosition(input.warehouseId, input.lotId);
    if (pos.availableKg < input.quantityKg) {
      throw new Error(`Cannot place ${input.holdType}: only ${pos.availableKg} kg available.`);
    }

    const holdId = `hld_${randomUUID().split('-')[0]}`;
    const hold: InventoryHold = {
      holdId,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      quantityKg: input.quantityKg,
      holdType: input.holdType,
      reason: input.reason,
      sourceReceivingId: input.sourceReceivingId,
      status: 'ACTIVE',
      placedByUserId: context.user.userId,
      createdAt: new Date().toISOString()
    };
    this.repository.saveInventoryHold(hold);

    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      commodityCode: pos.commodityCode,
      movementType: input.holdType,
      quantityDeltaKg: 0,
      heldDeltaKg: input.holdType === 'HOLD' ? input.quantityKg : 0,
      quarantinedDeltaKg: input.holdType === 'QUARANTINE' ? input.quantityKg : 0,
      runningBalanceKg: pos.onHandKg,
      ownerPartyId: pos.ownerPartyId,
      referenceType: 'HOLD',
      referenceId: holdId,
      reason: input.reason,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    this.syncLegacyStore(savedLedger);

    return { hold, ledger: savedLedger };
  }

  public releaseHold(
    context: AuthContext,
    holdId: string,
    decisionReason: string
  ): { hold: InventoryHold; ledger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'approve', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const hold = this.repository.getInventoryHold(holdId);
    if (!hold) throw new Error(`Hold ${holdId} not found.`);
    if (hold.status !== 'ACTIVE') throw new Error(`Hold is not active (status: ${hold.status}).`);

    const pos = this.repository.getInventoryPosition(hold.warehouseId, hold.lotId);

    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: hold.warehouseId,
      lotId: hold.lotId,
      commodityCode: pos.commodityCode,
      movementType: hold.holdType === 'HOLD' ? 'HOLD_RELEASE' : 'QUARANTINE_RELEASE',
      quantityDeltaKg: 0,
      heldDeltaKg: hold.holdType === 'HOLD' ? -hold.quantityKg : 0,
      quarantinedDeltaKg: hold.holdType === 'QUARANTINE' ? -hold.quantityKg : 0,
      runningBalanceKg: pos.onHandKg,
      ownerPartyId: pos.ownerPartyId,
      referenceType: 'HOLD',
      referenceId: holdId,
      reason: `Release: ${decisionReason}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    hold.status = 'RELEASED';
    hold.decidedByUserId = context.user.userId;
    hold.decisionReason = decisionReason;
    hold.decidedAt = new Date().toISOString();
    this.repository.saveInventoryHold(hold);
    this.syncLegacyStore(savedLedger);

    return { hold, ledger: savedLedger };
  }

  public rejectHold(
    context: AuthContext,
    holdId: string,
    decisionReason: string
  ): { hold: InventoryHold; ledger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'approve', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const hold = this.repository.getInventoryHold(holdId);
    if (!hold) throw new Error(`Hold ${holdId} not found.`);
    if (hold.status !== 'ACTIVE') throw new Error(`Hold is not active (status: ${hold.status}).`);

    const pos = this.repository.getInventoryPosition(hold.warehouseId, hold.lotId);
    const newOnHand = AutomaticCalculationEngine.round2(pos.onHandKg - hold.quantityKg);

    // Physically write off the rejected goods and clear the hold bucket simultaneously
    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: hold.warehouseId,
      lotId: hold.lotId,
      commodityCode: pos.commodityCode,
      movementType: 'QUALITY_REJECTION',
      quantityDeltaKg: -hold.quantityKg,
      heldDeltaKg: hold.holdType === 'HOLD' ? -hold.quantityKg : 0,
      quarantinedDeltaKg: hold.holdType === 'QUARANTINE' ? -hold.quantityKg : 0,
      runningBalanceKg: newOnHand,
      ownerPartyId: pos.ownerPartyId,
      referenceType: 'HOLD',
      referenceId: holdId,
      reason: `Rejected upon inspection: ${decisionReason}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    hold.status = 'REJECTED';
    hold.decidedByUserId = context.user.userId;
    hold.decisionReason = decisionReason;
    hold.decidedAt = new Date().toISOString();
    this.repository.saveInventoryHold(hold);
    this.syncLegacyStore(savedLedger);

    return { hold, ledger: savedLedger };
  }

  // ============================================================
  // 6. INTERNAL STORAGE RELOCATION (BINS)
  // ============================================================

  public moveInternal(
    context: AuthContext,
    input: {
      warehouseId: string;
      lotId: string;
      fromBinId: string;
      toBinId: string;
      quantityKg: number;
      reason?: string;
    }
  ): { ledger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'execute', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    if (input.quantityKg <= 0) throw new Error('Transfer quantity must be strictly positive.');
    if (input.fromBinId === input.toBinId) throw new Error('Source and destination bins must be distinct.');

    const pos = this.repository.getInventoryPosition(input.warehouseId, input.lotId);
    if (pos.onHandKg < input.quantityKg) {
      throw new Error(`Insufficient physical inventory in warehouse to move ${input.quantityKg} kg.`);
    }

    // Physical total on-hand does NOT change (quantityDelta = 0)
    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: input.warehouseId,
      binId: input.toBinId,
      fromBinId: input.fromBinId,
      lotId: input.lotId,
      commodityCode: pos.commodityCode,
      movementType: 'INTERNAL_TRANSFER',
      quantityDeltaKg: 0,
      movedQuantityKg: input.quantityKg,
      runningBalanceKg: pos.onHandKg,
      ownerPartyId: pos.ownerPartyId,
      reason: input.reason || `Internal bin transfer ${input.fromBinId} -> ${input.toBinId}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    this.syncLegacyStore(savedLedger);
    return { ledger: savedLedger };
  }

  // ============================================================
  // 7. INTER-WAREHOUSE TRANSFERS (IN-TRANSIT CONTROL)
  // ============================================================

  public initiateTransfer(
    context: AuthContext,
    input: {
      sourceWarehouseId: string;
      destinationWarehouseId: string;
      fromBinId?: string;
      toBinId?: string;
      lotId: string;
      commodityCode?: string;
      quantityKg: number;
      reason?: string;
    }
  ): { transfer: StockTransfer; sourceLedger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'execute', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    if (input.sourceWarehouseId === input.destinationWarehouseId) {
      throw new Error('Inter-warehouse transfer requires distinct source and destination facilities.');
    }
    if (input.quantityKg <= 0) throw new Error('Transfer quantity must be strictly positive.');

    const sourcePos = this.repository.getInventoryPosition(input.sourceWarehouseId, input.lotId);
    if (sourcePos.availableKg < input.quantityKg) {
      throw new Error(`Insufficient available stock at source warehouse (${sourcePos.availableKg} kg available).`);
    }

    const transferId = `trf_${randomUUID().split('-')[0]}`;
    const transfer: StockTransfer = {
      transferId,
      transferType: 'INTER_WAREHOUSE',
      sourceWarehouseId: input.sourceWarehouseId,
      destinationWarehouseId: input.destinationWarehouseId,
      fromBinId: input.fromBinId,
      toBinId: input.toBinId,
      lotId: input.lotId,
      commodityCode: input.commodityCode || sourcePos.commodityCode,
      ownerPartyId: sourcePos.ownerPartyId,
      quantityKg: input.quantityKg,
      status: 'IN_TRANSIT',
      reason: input.reason,
      initiatedByUserId: context.user.userId,
      initiatedAt: new Date().toISOString()
    };
    this.repository.saveStockTransfer(transfer);

    // Deduct physically from source warehouse immediately
    const newSourceOnHand = AutomaticCalculationEngine.round2(sourcePos.onHandKg - input.quantityKg);
    const sourceLedger: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: input.sourceWarehouseId,
      binId: input.fromBinId,
      lotId: input.lotId,
      commodityCode: input.commodityCode || sourcePos.commodityCode,
      movementType: 'TRANSFER_OUT',
      quantityDeltaKg: -input.quantityKg,
      runningBalanceKg: newSourceOnHand,
      ownerPartyId: sourcePos.ownerPartyId,
      referenceType: 'STOCK_TRANSFER',
      referenceId: transferId,
      reason: `Transfer to warehouse ${input.destinationWarehouseId}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(sourceLedger);
    this.syncLegacyStore(savedLedger);

    // Notify destination warehouse
    const destWh = this.repository.getWarehouse(input.destinationWarehouseId);
    if (destWh) {
      this.repository.saveNotification({
        notificationId: `notif_${randomUUID().split('-')[0]}`,
        recipientPartyId: destWh.operatorPartyId,
        category: 'STOCK_TRANSFER',
        title: 'Inbound Transfer In-Transit',
        message: `${input.quantityKg} kg of ${transfer.commodityCode} dispatched from ${input.sourceWarehouseId}.`,
        entityTable: 'stock_transfers',
        entityId: transferId,
        isRead: false,
        createdAt: new Date().toISOString()
      });
    }

    return { transfer, sourceLedger: savedLedger };
  }

  public receiveTransfer(
    context: AuthContext,
    transferId: string,
    receivedQuantityKg: number,
    toBinId?: string
  ): { transfer: StockTransfer; destLedger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const transfer = this.repository.getStockTransfer(transferId);
    if (!transfer) throw new Error(`Transfer ${transferId} not found.`);
    if (transfer.status !== 'IN_TRANSIT') throw new Error(`Transfer is not IN_TRANSIT (status: ${transfer.status}).`);

    const variance = AutomaticCalculationEngine.calculateTransferVariance(transfer.quantityKg, receivedQuantityKg);

    const destCurrentOnHand = this.repository.getCurrentStockKg(transfer.destinationWarehouseId, transfer.lotId);
    const newDestOnHand = AutomaticCalculationEngine.round2(destCurrentOnHand + receivedQuantityKg);

    const destLedger: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: transfer.destinationWarehouseId,
      binId: toBinId || transfer.toBinId,
      lotId: transfer.lotId,
      commodityCode: transfer.commodityCode,
      movementType: 'TRANSFER_IN',
      quantityDeltaKg: receivedQuantityKg,
      runningBalanceKg: newDestOnHand,
      ownerPartyId: transfer.ownerPartyId,
      referenceType: 'STOCK_TRANSFER',
      referenceId: transferId,
      reason: `Received transfer from ${transfer.sourceWarehouseId} (Variance: ${variance.varianceKg} kg)`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(destLedger);

    transfer.status = 'COMPLETED';
    transfer.receivedQuantityKg = receivedQuantityKg;
    transfer.transitVarianceKg = variance.varianceKg;
    transfer.receivedByUserId = context.user.userId;
    transfer.completedAt = new Date().toISOString();
    this.repository.saveStockTransfer(transfer);
    this.syncLegacyStore(savedLedger);

    return { transfer, destLedger: savedLedger };
  }

  // ============================================================
  // 8. ORDER FULFILLMENT, PICKING, PACKING & DISPATCH
  // ============================================================

  public reserveForOrder(
    context: AuthContext,
    orderId: string,
    warehouseId: string,
    lotId: string,
    commodityCode: string,
    quantityKg: number
  ) {
    return this.createReservation(context, {
      warehouseId,
      lotId,
      commodityCode,
      quantityKg,
      kind: 'RESERVATION',
      referenceType: 'ORDER',
      referenceId: orderId
    });
  }

  public createDispatch(
    context: AuthContext,
    orderId: string,
    warehouseId: string,
    destinationPartyId: string,
    items?: { reservationId: string; lotId: string; quantityKg: number; packageCount?: number; packagingType?: string }[]
  ): WarehouseDispatch {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const dispatchId = `dsp_${randomUUID().split('-')[0]}`;
    const dispatch: WarehouseDispatch = {
      dispatchId,
      warehouseId,
      orderId,
      destinationPartyId,
      items: items || [],
      status: 'PENDING',
      createdByUserId: context.user.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    return this.repository.saveWarehouseDispatch(dispatch);
  }

  public recordPicking(
    context: AuthContext,
    dispatchId: string,
    pickedItems: { lotId: string; pickedFromBinId: string }[]
  ): WarehouseDispatch {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'execute', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const dispatch = this.repository.getWarehouseDispatch(dispatchId);
    if (!dispatch) throw new Error(`Dispatch ${dispatchId} not found.`);
    if (dispatch.status === 'DISPATCHED') throw new Error('Cannot update already dispatched shipment.');

    for (const p of pickedItems) {
      const item = dispatch.items.find(i => i.lotId === p.lotId);
      if (item) item.pickedFromBinId = p.pickedFromBinId;
    }

    dispatch.status = 'PICKING';
    dispatch.updatedAt = new Date().toISOString();
    return this.repository.saveWarehouseDispatch(dispatch);
  }

  public recordPacking(context: AuthContext, dispatchId: string): WarehouseDispatch {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'execute', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const dispatch = this.repository.getWarehouseDispatch(dispatchId);
    if (!dispatch) throw new Error(`Dispatch ${dispatchId} not found.`);
    if (dispatch.status === 'DISPATCHED') throw new Error('Cannot update already dispatched shipment.');

    dispatch.status = 'PACKED';
    dispatch.updatedAt = new Date().toISOString();
    return this.repository.saveWarehouseDispatch(dispatch);
  }

  public confirmDispatch(
    context: AuthContext,
    dispatchId: string,
    items?: { lotId: string; commodityCode?: string; quantityKg: number; reservationId?: string }[],
    waybillId?: string
  ): { dispatch: WarehouseDispatch; ledgers: InventoryLedgerEntry[] } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'execute', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const dispatch = this.repository.getWarehouseDispatch(dispatchId);
    if (!dispatch) throw new Error(`Dispatch ${dispatchId} not found.`);
    if (dispatch.status === 'DISPATCHED') throw new Error('Dispatch already confirmed.');

    const dispatchLines = items && items.length > 0 ? items : dispatch.items.map(i => ({
      lotId: i.lotId,
      quantityKg: i.quantityKg,
      reservationId: i.reservationId,
      commodityCode: undefined
    }));

    if (dispatchLines.length === 0) throw new Error('Cannot confirm dispatch with zero line items.');

    const ledgersToSave: InventoryLedgerEntry[] = [];

    // Atomically prepare all physical deductions & reservation releases
    for (const line of dispatchLines) {
      const pos = this.repository.getInventoryPosition(dispatch.warehouseId, line.lotId);
      if (pos.onHandKg < line.quantityKg) {
        throw new Error(`Insufficient physical stock for dispatch of lot ${line.lotId} (on-hand: ${pos.onHandKg} kg).`);
      }

      const newOnHand = AutomaticCalculationEngine.round2(pos.onHandKg - line.quantityKg);

      const ledgerEntry: InventoryLedgerEntry = {
        entryId: `inv_${randomUUID().split('-')[0]}`,
        warehouseId: dispatch.warehouseId,
        lotId: line.lotId,
        commodityCode: line.commodityCode || pos.commodityCode,
        movementType: 'DISPATCH',
        quantityDeltaKg: -line.quantityKg,
        reservedDeltaKg: -line.quantityKg, // Releases the reserved reservation
        runningBalanceKg: newOnHand,
        ownerPartyId: pos.ownerPartyId,
        referenceType: 'DISPATCH',
        referenceId: dispatchId,
        referenceOrderId: dispatch.orderId,
        referenceWaybillId: waybillId,
        reason: `Dispatched for order ${dispatch.orderId}`,
        userId: context.user.userId,
        recordedAt: new Date().toISOString()
      };

      ledgersToSave.push(ledgerEntry);

      // If tied to reservation, mark reservation CONSUMED
      if (line.reservationId) {
        const res = this.repository.getInventoryReservation(line.reservationId);
        if (res) {
          res.status = 'CONSUMED';
          res.updatedAt = new Date().toISOString();
          this.repository.saveInventoryReservation(res);
        }
      }
    }

    // Atomic batch ledger write
    const savedLedgers = this.repository.recordInventoryMovements(ledgersToSave);
    for (const l of savedLedgers) this.syncLegacyStore(l);

    dispatch.status = 'DISPATCHED';
    dispatch.waybillId = waybillId;
    dispatch.dispatchedByUserId = context.user.userId;
    dispatch.dispatchedAt = new Date().toISOString();
    dispatch.updatedAt = new Date().toISOString();
    this.repository.saveWarehouseDispatch(dispatch);

    return { dispatch, ledgers: savedLedgers };
  }

  // ============================================================
  // 9. RETURNED GOODS & DAMAGE / LOSS
  // ============================================================

  public processReturn(
    context: AuthContext,
    input: {
      warehouseId: string;
      lotId: string;
      commodityCode: string;
      orderId: string;
      returnQuantityKg: number;
      reason: string;
    }
  ): { ledger: InventoryLedgerEntry; hold: InventoryHold } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    if (input.returnQuantityKg <= 0) throw new Error('Return quantity must be strictly positive.');

    const pos = this.repository.getInventoryPosition(input.warehouseId, input.lotId);
    const newOnHand = AutomaticCalculationEngine.round2(pos.onHandKg + input.returnQuantityKg);

    // Returns are received physically into QUARANTINE (not freely available!)
    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      commodityCode: input.commodityCode,
      movementType: 'RETURN',
      quantityDeltaKg: input.returnQuantityKg,
      quarantinedDeltaKg: input.returnQuantityKg,
      runningBalanceKg: newOnHand,
      referenceType: 'ORDER',
      referenceId: input.orderId,
      referenceOrderId: input.orderId,
      reason: `Returned from order ${input.orderId}: ${input.reason}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    this.syncLegacyStore(savedLedger);

    const hold: InventoryHold = {
      holdId: `hld_${randomUUID().split('-')[0]}`,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      quantityKg: input.returnQuantityKg,
      holdType: 'QUARANTINE',
      reason: `Return quarantine for order ${input.orderId}: ${input.reason}`,
      status: 'ACTIVE',
      placedByUserId: context.user.userId,
      createdAt: new Date().toISOString()
    };
    this.repository.saveInventoryHold(hold);

    return { ledger: savedLedger, hold };
  }

  public recordLossOrDamage(
    context: AuthContext,
    input: {
      warehouseId: string;
      lotId: string;
      commodityCode?: string;
      quantityKg: number;
      category: 'DAMAGE' | 'SPOILAGE' | 'THEFT' | 'NATURAL_LOSS' | 'OPERATIONAL_LOSS';
      reason: string;
    }
  ): { ledger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'update', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    if (input.quantityKg <= 0) throw new Error('Loss quantity must be strictly positive.');

    const pos = this.repository.getInventoryPosition(input.warehouseId, input.lotId);
    if (pos.onHandKg < input.quantityKg) {
      throw new Error(`Cannot record loss exceeding on-hand inventory (${pos.onHandKg} kg on hand).`);
    }

    const newOnHand = AutomaticCalculationEngine.round2(pos.onHandKg - input.quantityKg);

    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      commodityCode: input.commodityCode || pos.commodityCode,
      movementType: input.category === 'NATURAL_LOSS' ? 'SHRINKAGE_ADJUSTMENT' : 'LOSS_DAMAGE',
      quantityDeltaKg: -input.quantityKg,
      runningBalanceKg: newOnHand,
      ownerPartyId: pos.ownerPartyId,
      reason: `Loss/Damage (${input.category}): ${input.reason}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    this.syncLegacyStore(savedLedger);

    return { ledger: savedLedger };
  }

  // ============================================================
  // 10. CONTROLLED STOCK ADJUSTMENT & WORKFLOW APPROVAL
  // ============================================================

  public requestStockAdjustment(
    context: AuthContext,
    input: {
      warehouseId: string;
      lotId: string;
      quantityDeltaKg: number;
      category: StockAdjustmentCategory;
      reason: string;
      evidenceDocumentIds?: string[];
      cycleCountId?: string;
    }
  ): StockAdjustment {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'update', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    if (input.quantityDeltaKg === 0) throw new Error('Stock adjustment quantity delta cannot be zero.');

    const pos = this.repository.getInventoryPosition(input.warehouseId, input.lotId);
    if (input.quantityDeltaKg < 0 && (pos.onHandKg + input.quantityDeltaKg) < 0) {
      throw new Error(`Negative stock adjustment would yield negative inventory (${pos.onHandKg + input.quantityDeltaKg} kg).`);
    }

    const adjustmentId = `adj_${randomUUID().split('-')[0]}`;
    const workflowInstanceId = `wf_adj_${randomUUID().split('-')[0]}`;
    const dualControlThresholdMt = this.repository.getEffectiveConfigNumber(
      'workflow.stock_adjustment_dual_control_mt',
      { organizationId: context.organization?.organizationId },
      5
    );
    const adjustmentMt = Math.abs(input.quantityDeltaKg) / 1000;
    const requiresDualControl = adjustmentMt > dualControlThresholdMt;

    const adjustment: StockAdjustment = {
      adjustmentId,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      commodityCode: pos.commodityCode,
      quantityDeltaKg: input.quantityDeltaKg,
      category: input.category,
      reason: input.reason,
      evidenceDocumentIds: input.evidenceDocumentIds || [],
      status: 'PENDING_APPROVAL',
      cycleCountId: input.cycleCountId,
      workflowInstanceId,
      requiresDualControl,
      requestedByUserId: context.user.userId,
      createdAt: new Date().toISOString()
    };

    this.repository.saveStockAdjustment(adjustment);

    // Save central workflow instance
    const workflow: WorkflowInstance = {
      instanceId: workflowInstanceId,
      workflowCode: 'STOCK_ADJUSTMENT_APPROVAL',
      entityTable: 'stock_adjustments',
      entityId: adjustmentId,
      currentStep: requiresDualControl ? 'DUAL_CONTROL_MADOX_ADMIN_APPROVAL' : 'MANAGER_APPROVAL',
      status: 'IN_PROGRESS',
      initiatorUserId: context.user.userId,
      history: [{
        step: 'SUBMITTED',
        actorUserId: context.user.userId,
        action: 'SUBMIT',
        comment: input.reason,
        timestamp: new Date().toISOString()
      }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.repository.saveWorkflowInstance(workflow);

    return adjustment;
  }

  public approveStockAdjustment(
    context: AuthContext,
    adjustmentId: string,
    decisionReason: string
  ): { adjustment: StockAdjustment; ledger: InventoryLedgerEntry } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'approve', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const adjustment = this.repository.getStockAdjustment(adjustmentId);
    if (!adjustment) throw new Error(`Stock adjustment ${adjustmentId} not found.`);
    if (adjustment.status !== 'PENDING_APPROVAL') throw new Error(`Adjustment is not pending approval (status: ${adjustment.status}).`);
    if (adjustment.requiresDualControl && !context.roles.includes('MADOX_ADMIN')) {
      throw new Error(
        'Dual-control approval required: stock adjustments above workflow.stock_adjustment_dual_control_mt require MADOX_ADMIN authorization.'
      );
    }

    const pos = this.repository.getInventoryPosition(adjustment.warehouseId, adjustment.lotId);
    const newOnHand = AutomaticCalculationEngine.round2(pos.onHandKg + adjustment.quantityDeltaKg);
    if (newOnHand < 0) throw new Error('Approval would violate non-negative inventory rule.');

    const ledgerEntry: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId: adjustment.warehouseId,
      lotId: adjustment.lotId,
      commodityCode: adjustment.commodityCode || pos.commodityCode,
      movementType: 'ADJUSTMENT',
      quantityDeltaKg: adjustment.quantityDeltaKg,
      runningBalanceKg: newOnHand,
      ownerPartyId: pos.ownerPartyId,
      referenceType: 'STOCK_ADJUSTMENT',
      referenceId: adjustmentId,
      reason: `Approved adjustment (${adjustment.category}): ${decisionReason}`,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const savedLedger = this.repository.recordInventoryMovement(ledgerEntry);
    this.syncLegacyStore(savedLedger);

    adjustment.status = 'APPROVED';
    adjustment.decidedByUserId = context.user.userId;
    adjustment.decisionReason = decisionReason;
    adjustment.decidedAt = new Date().toISOString();
    this.repository.saveStockAdjustment(adjustment);

    if (adjustment.workflowInstanceId) {
      const wf = this.repository.getWorkflowInstance(adjustment.workflowInstanceId);
      if (wf) {
        wf.status = 'COMPLETED';
        wf.currentStep = 'APPROVED';
        wf.history.push({
          step: 'MANAGER_APPROVAL',
          actorUserId: context.user.userId,
          action: 'APPROVE',
          comment: decisionReason,
          timestamp: new Date().toISOString()
        });
        wf.updatedAt = new Date().toISOString();
        this.repository.updateWorkflowInstance(wf);
      }
    }

    return { adjustment, ledger: savedLedger };
  }

  public rejectStockAdjustment(
    context: AuthContext,
    adjustmentId: string,
    decisionReason: string
  ): StockAdjustment {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'approve', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const adjustment = this.repository.getStockAdjustment(adjustmentId);
    if (!adjustment) throw new Error(`Stock adjustment ${adjustmentId} not found.`);
    if (adjustment.status !== 'PENDING_APPROVAL') throw new Error(`Adjustment is not pending approval (status: ${adjustment.status}).`);

    adjustment.status = 'REJECTED';
    adjustment.decidedByUserId = context.user.userId;
    adjustment.decisionReason = decisionReason;
    adjustment.decidedAt = new Date().toISOString();
    this.repository.saveStockAdjustment(adjustment);

    if (adjustment.workflowInstanceId) {
      const wf = this.repository.getWorkflowInstance(adjustment.workflowInstanceId);
      if (wf) {
        wf.status = 'REJECTED';
        wf.currentStep = 'REJECTED';
        wf.history.push({
          step: 'MANAGER_APPROVAL',
          actorUserId: context.user.userId,
          action: 'REJECT',
          comment: decisionReason,
          timestamp: new Date().toISOString()
        });
        wf.updatedAt = new Date().toISOString();
        this.repository.updateWorkflowInstance(wf);
      }
    }

    return adjustment;
  }

  // ============================================================
  // 11. CYCLE COUNT & INVENTORY RECONCILIATION
  // ============================================================

  public recordCycleCount(
    context: AuthContext,
    input: {
      warehouseId: string;
      lotId: string;
      countedQuantityKg: number;
    }
  ): { cycleCount: CycleCount; adjustmentRequired: boolean; adjustment?: StockAdjustment } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'update', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const expectedQuantityKg = this.repository.getCurrentStockKg(input.warehouseId, input.lotId);
    const variance = AutomaticCalculationEngine.calculateCycleCountVariance(expectedQuantityKg, input.countedQuantityKg);

    const cycleCountId = `cc_${randomUUID().split('-')[0]}`;
    const adjustmentRequired = variance.varianceKg !== 0;

    let adjustment: StockAdjustment | undefined;
    if (adjustmentRequired) {
      // Auto-initiate adjustment request for the variance
      adjustment = this.requestStockAdjustment(context, {
        warehouseId: input.warehouseId,
        lotId: input.lotId,
        quantityDeltaKg: variance.varianceKg,
        category: 'CYCLE_COUNT_VARIANCE',
        reason: `Variance detected in cycle count: Counted ${input.countedQuantityKg} kg vs expected ${expectedQuantityKg} kg (delta: ${variance.varianceKg} kg).`,
        cycleCountId
      });
    }

    const cycleCount: CycleCount = {
      cycleCountId,
      warehouseId: input.warehouseId,
      lotId: input.lotId,
      expectedQuantityKg,
      countedQuantityKg: input.countedQuantityKg,
      varianceKg: variance.varianceKg,
      variancePct: variance.variancePct,
      status: adjustmentRequired ? 'VARIANCE_PENDING_ADJUSTMENT' : 'MATCHED',
      adjustmentId: adjustment?.adjustmentId,
      countedByUserId: context.user.userId,
      countedAt: new Date().toISOString()
    };

    this.repository.saveCycleCount(cycleCount);

    return { cycleCount, adjustmentRequired, adjustment };
  }

  // ============================================================
  // 12. BACKWARD-COMPATIBILITY HARNESS (MODULE 21 COMPLIANT)
  // ============================================================

  public recordTransaction(
    context: AuthContext,
    warehouseId: string,
    lotId: string,
    commodityCode: string,
    movementType: InventoryMovementType,
    quantityDeltaKg: number,
    reservedDeltaKg: number = 0,
    referenceOrderId?: string,
    binId?: string
  ): { ledger: InventoryLedgerEntry; balance: any } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'inventory', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const currentOnHand = this.repository.getCurrentStockKg(warehouseId, lotId);
    const newOnHand = AutomaticCalculationEngine.round2(currentOnHand + quantityDeltaKg);

    const ledger: InventoryLedgerEntry = {
      entryId: `inv_${randomUUID().split('-')[0]}`,
      warehouseId,
      binId,
      lotId,
      commodityCode,
      movementType,
      quantityDeltaKg,
      reservedDeltaKg,
      runningBalanceKg: newOnHand,
      referenceOrderId,
      referenceType: referenceOrderId ? 'ORDER' : undefined,
      referenceId: referenceOrderId,
      userId: context.user.userId,
      recordedAt: new Date().toISOString()
    };

    const saved = this.repository.recordInventoryMovement(ledger);
    this.syncLegacyStore(saved);

    const pos = this.repository.getInventoryPosition(warehouseId, lotId);
    return {
      ledger: saved,
      balance: {
        balanceId: `bal_${warehouseId}_${lotId}`,
        warehouseId,
        lotId,
        commodityCode,
        onHandKg: pos.onHandKg,
        reservedKg: pos.reservedKg,
        allocatedKg: pos.allocatedKg,
        heldKg: pos.heldKg,
        quarantinedKg: pos.quarantinedKg,
        availableKg: pos.availableKg,
        lastUpdatedAt: new Date().toISOString()
      }
    };
  }

  // ============================================================
  // 13. WAREHOUSE DASHBOARD & METRICS
  // ============================================================

  public getWarehouseDashboardData(context: AuthContext, warehouseId?: string) {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'warehouses', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const warehouses = warehouseId
      ? [this.repository.getWarehouse(warehouseId)].filter((w): w is Warehouse => !!w)
      : this.listWarehouses(context);

    const targetWhId = warehouseId || (warehouses.length > 0 ? warehouses[0].warehouseId : undefined);
    const positions = this.repository.listInventoryPositions(targetWhId);

    const totalOnHandKg = positions.reduce((sum, p) => sum + p.onHandKg, 0);
    const totalAvailableKg = positions.reduce((sum, p) => sum + p.availableKg, 0);
    const totalReservedKg = positions.reduce((sum, p) => sum + p.reservedKg, 0);
    const totalHeldKg = positions.reduce((sum, p) => sum + p.heldKg, 0);
    const totalQuarantinedKg = positions.reduce((sum, p) => sum + p.quarantinedKg, 0);

    const primaryWh = targetWhId ? this.repository.getWarehouse(targetWhId) : warehouses[0];
    const totalCapacityMt = primaryWh ? primaryWh.totalCapacityMt : 0;
    const occupiedWeightMt = AutomaticCalculationEngine.round2(totalOnHandKg / 1000);
    const utilizationPct = AutomaticCalculationEngine.calculateWarehouseUtilization(totalCapacityMt, occupiedWeightMt);

    const receivings = this.repository.listWarehouseReceivings().filter(r => !targetWhId || r.warehouseId === targetWhId);
    const dispatches = this.repository.listWarehouseDispatches().filter(d => !targetWhId || d.warehouseId === targetWhId);
    const transfers = this.repository.listStockTransfers().filter(t => !targetWhId || t.sourceWarehouseId === targetWhId || t.destinationWarehouseId === targetWhId);
    const adjustments = this.repository.listStockAdjustments().filter(a => !targetWhId || a.warehouseId === targetWhId);
    const recentLedgers = this.repository.getInventoryLedgerEntries(targetWhId ? { warehouseId: targetWhId } : {}).slice(-20);

    return {
      warehouse: primaryWh,
      warehouses,
      positions,
      kpis: {
        totalOnHandKg,
        totalAvailableKg,
        totalReservedKg,
        totalHeldKg,
        totalQuarantinedKg,
        occupiedWeightMt,
        totalCapacityMt,
        utilizationPct,
        activeReceivingCount: receivings.length,
        pendingDispatchCount: dispatches.filter(d => d.status !== 'DISPATCHED' && d.status !== 'CANCELLED').length,
        inTransitTransferCount: transfers.filter(t => t.status === 'IN_TRANSIT').length,
        pendingAdjustmentCount: adjustments.filter(a => a.status === 'PENDING_APPROVAL').length
      },
      receivings: receivings.slice(-10),
      dispatches: dispatches.slice(-10),
      transfers: transfers.slice(-10),
      adjustments: adjustments.slice(-10),
      recentLedgers
    };
  }

  // ============================================================
  // 14. EXPLAINABLE AGRICULTURAL INTELLIGENCE ENGINE
  // ============================================================

  public generateWarehouseIntelligence(context: AuthContext, warehouseId?: string): IntelligenceInsight[] {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'warehouses', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const insights: IntelligenceInsight[] = [];
    const whList = warehouseId
      ? [this.repository.getWarehouse(warehouseId)].filter((w): w is Warehouse => !!w)
      : this.listWarehouses(context);

    for (const wh of whList) {
      const positions = this.repository.listInventoryPositions(wh.warehouseId);
      const totalOnHandKg = positions.reduce((s, p) => s + p.onHandKg, 0);
      const occupiedMt = totalOnHandKg / 1000;
      const utilization = AutomaticCalculationEngine.calculateWarehouseUtilization(wh.totalCapacityMt, occupiedMt);

      // Insight 1: Capacity Bottleneck
      if (wh.totalCapacityMt > 0 && utilization > 80) {
        const insight: IntelligenceInsight = {
          insightId: `ins_${randomUUID().split('-')[0]}`,
          partyId: wh.operatorPartyId,
          domain: 'MARKET',
          insightType: 'OPPORTUNITY',
          title: `High Capacity Utilization Alert (${utilization}%)`,
          narrativeSummary: `${wh.warehouseName} is operating at ${utilization}% capacity (${occupiedMt} MT occupied out of ${wh.totalCapacityMt} MT). Additional inbound intake may cause bottleneck.`,
          explainability: {
            lineageSources: [{ level: 'DERIVED', entityType: 'Warehouse', entityId: wh.warehouseId }],
            confidenceScore: 0.95,
            computationMethod: 'ACE.calculateWarehouseUtilization(totalCapacityMt, occupiedWeightMt)',
            governingPolicy: 'Capacity Bottleneck Threshold > 80%'
          },
          generatedAt: new Date().toISOString()
        };
        insights.push(this.repository.saveInsight(insight));
      }

      // Insight 2: Aging Stock & Spoilage Risk
      for (const pos of positions) {
        if (pos.onHandKg > 0 && pos.firstIntakeAt) {
          const agingDays = AutomaticCalculationEngine.calculateStockAgingDays(pos.firstIntakeAt);
          if (agingDays > 60) {
            const insight: IntelligenceInsight = {
              insightId: `ins_${randomUUID().split('-')[0]}`,
              partyId: wh.operatorPartyId,
              domain: 'AGRONOMIC',
              insightType: 'RISK_ALERT',
              title: `Stock Aging Warning (${agingDays} days in custody)`,
              narrativeSummary: `Lot ${pos.lotId} (${pos.commodityCode}) has remained in storage for ${agingDays} days (${pos.onHandKg} kg). Prolonged storage increases moisture degradation and weevil risk.`,
              explainability: {
                lineageSources: [{ level: 'DERIVED', entityType: 'InventoryPosition', entityId: `${pos.warehouseId}:${pos.lotId}` }],
                confidenceScore: 0.90,
                computationMethod: 'ACE.calculateStockAgingDays(firstIntakeAt)',
                governingPolicy: 'Commodity Storage Aging Policy > 60 days'
              },
              generatedAt: new Date().toISOString()
            };
            insights.push(this.repository.saveInsight(insight));
          }
        }
      }
    }

    return insights;
  }

  // ============================================================
  // PRIVATE STORE SYNCHRONIZATION
  // ============================================================

  private syncLegacyStore(entry: InventoryLedgerEntry): void {
    if (!(this.repository as any).inventoryLedgers) {
      (this.repository as any).inventoryLedgers = new Map<string, InventoryLedgerEntry>();
    }
    (this.repository as any).inventoryLedgers.set(entry.entryId, entry);

    if (!(this.repository as any).inventoryBalances) {
      (this.repository as any).inventoryBalances = new Map<string, any>();
    }
    const balanceKey = `bal_${entry.warehouseId}_${entry.lotId}`;
    const pos = this.repository.getInventoryPosition(entry.warehouseId, entry.lotId);
    (this.repository as any).inventoryBalances.set(balanceKey, {
      balanceId: balanceKey,
      warehouseId: entry.warehouseId,
      lotId: entry.lotId,
      commodityCode: pos.commodityCode,
      onHandKg: pos.onHandKg,
      reservedKg: pos.reservedKg,
      allocatedKg: pos.allocatedKg,
      heldKg: pos.heldKg,
      quarantinedKg: pos.quarantinedKg,
      availableKg: pos.availableKg,
      lastUpdatedAt: new Date().toISOString()
    });
  }
}
