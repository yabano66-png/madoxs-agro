import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { 
  ProcurementRequirement, SupplierQuotation, ProcurementAward, ReceivingRecord,
  Order, OrderItem, CommodityLot, InventoryLedgerEntry, PaymentIntent
} from '../types/entities.ts';
import { randomUUID } from 'node:crypto';
import { WarehouseService } from './warehouse-service.ts';

export class OrganizationalProcurementService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // DASHBOARD
  // =====================================

  public getDashboardData(context: AuthContext) {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const orgId = context.organization?.organizationId || context.user.partyId;

    const requirements = (this.repository as any).procurementRequirements 
      ? Array.from(((this.repository as any).procurementRequirements as Map<string, ProcurementRequirement>).values()).filter(r => r.organizationId === orgId)
      : [];

    const awards = (this.repository as any).procurementAwards 
      ? Array.from(((this.repository as any).procurementAwards as Map<string, ProcurementAward>).values()).filter(a => requirements.some(r => r.requirementId === a.requirementId))
      : [];

    const receiving = (this.repository as any).receivingRecords
      ? Array.from(((this.repository as any).receivingRecords as Map<string, ReceivingRecord>).values()).filter(r => awards.some(a => a.awardId === r.procurementAwardId))
      : [];

    const quotations = (this.repository as any).supplierQuotations
      ? Array.from(((this.repository as any).supplierQuotations as Map<string, SupplierQuotation>).values()).filter(q => requirements.some(r => r.requirementId === q.requirementId))
      : [];

    const warehouses = this.repository.getAllWarehouses ? this.repository.getAllWarehouses() : [];

    return { requirements, quotations, awards, receiving, warehouses };
  }

  // =====================================
  // PROCUREMENT REQUIREMENTS
  // =====================================

  public createRequirement(context: AuthContext, data: Partial<ProcurementRequirement>): ProcurementRequirement {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: context.organization?.organizationId || context.user.partyId } 
    );

    const targetDeliveryDate = data.targetDeliveryDate || (data as any).requiredByDate;
    const deliveryLocation = data.deliveryLocation || (data as any).deliveryWarehouseId;
    const budgetAmount = data.budgetAmount ?? ((data as any).targetUnitPrice ? Number((data as any).targetUnitPrice) * Number(data.requiredQuantityMt) : undefined);

    if (!data.commodityCode) throw new Error('Commodity code is required.');
    if (!Number.isFinite(Number(data.requiredQuantityMt)) || Number(data.requiredQuantityMt) <= 0) {
      throw new Error('Required quantity (MT) must be strictly positive.');
    }
    if (!targetDeliveryDate) throw new Error('Target delivery date is required.');
    if (!deliveryLocation) throw new Error('Delivery location is required.');

    const req: ProcurementRequirement = {
      requirementId: `req_${randomUUID().split('-')[0]}`,
      organizationId: context.organization?.organizationId || context.user.partyId,
      projectId: data.projectId,
      commodityCode: data.commodityCode,
      requiredQuantityMt: Number(data.requiredQuantityMt),
      targetDeliveryDate,
      deliveryLocation,
      status: 'SUBMITTED',
      requesterUserId: context.user.userId,
      budgetAmount: budgetAmount !== undefined ? Number(budgetAmount) : undefined,
      currency: data.currency || 'NGN',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    if (!(this.repository as any).procurementRequirements) (this.repository as any).procurementRequirements = new Map<string, ProcurementRequirement>();
    (this.repository as any).procurementRequirements.set(req.requirementId, req);

    this.repository.recordAudit('ProcurementRequirement', req.requirementId, { action: 'CREATED', performedBy: context.user.userId });
    return req;
  }

  public updateRequirementStatus(
    context: AuthContext,
    requirementId: string,
    status: ProcurementRequirement['status']
  ): ProcurementRequirement {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const reqMap = (this.repository as any).procurementRequirements as Map<string, ProcurementRequirement>;
    const req = reqMap?.get(requirementId);
    if (!req) throw new Error('Requirement not found.');

    req.status = status;
    req.updatedAt = new Date().toISOString();
    reqMap.set(req.requirementId, req);
    this.repository.recordAudit('ProcurementRequirement', req.requirementId, { action: 'STATUS_UPDATED', status, performedBy: context.user.userId });
    return req;
  }

  // =====================================
  // QUOTATIONS
  // =====================================

  public submitQuotation(context: AuthContext, requirementId: string, data: Partial<SupplierQuotation>): SupplierQuotation {
    // Supplier submits quotation
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'marketplace_listings', { targetPartyId: context.user.partyId } 
    );

    const reqMap = (this.repository as any).procurementRequirements as Map<string, ProcurementRequirement>;
    const req = reqMap?.get(requirementId);
    if (!req) throw new Error('Requirement not found.');
    if (req.status !== 'SUBMITTED' && req.status !== 'SOURCING') throw new Error('Requirement not accepting quotations.');

    const quote: SupplierQuotation = {
      quotationId: `quo_${randomUUID().split('-')[0]}`,
      requirementId,
      supplierPartyId: data.supplierPartyId || context.organization?.organizationId || context.user.partyId,
      quantityMt: Number(data.quantityMt!),
      unitPrice: Number(data.unitPrice!),
      currency: data.currency || req.currency || 'NGN',
      deliveryDate: data.deliveryDate || req.targetDeliveryDate,
      status: 'SUBMITTED',
      createdAt: new Date().toISOString()
    };

    if (!(this.repository as any).supplierQuotations) (this.repository as any).supplierQuotations = new Map<string, SupplierQuotation>();
    (this.repository as any).supplierQuotations.set(quote.quotationId, quote);

    // Auto-update requirement state
    if (req.status === 'SUBMITTED') {
      req.status = 'SOURCING';
      reqMap.set(req.requirementId, req);
    }

    this.repository.recordAudit('SupplierQuotation', quote.quotationId, { action: 'SUBMITTED', performedBy: context.user.userId });
    return quote;
  }

  // =====================================
  // AWARD & COMMITMENT (ORDER)
  // =====================================

  public awardProcurement(
    context: AuthContext,
    requirementId: string,
    quotationId?: string,
    directQuoteData?: { supplierPartyId: string; quantityMt: number; unitPrice: number; currency?: string; deliveryDate?: string }
  ): { award: ProcurementAward, order: Order } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const reqMap = (this.repository as any).procurementRequirements as Map<string, ProcurementRequirement>;
    const req = reqMap?.get(requirementId);
    if (!req) throw new Error('Requirement not found.');
    
    if (!(this.repository as any).supplierQuotations) (this.repository as any).supplierQuotations = new Map<string, SupplierQuotation>();
    const quoMap = (this.repository as any).supplierQuotations as Map<string, SupplierQuotation>;
    let quo = quotationId ? quoMap?.get(quotationId) : undefined;
    if (!quo && directQuoteData) {
      if (!directQuoteData.supplierPartyId) throw new Error('Supplier Party ID is required for direct award.');
      if (!Number.isFinite(Number(directQuoteData.quantityMt)) || Number(directQuoteData.quantityMt) <= 0) {
        throw new Error('Award quantity (MT) must be strictly positive.');
      }
      if (!Number.isFinite(Number(directQuoteData.unitPrice)) || Number(directQuoteData.unitPrice) <= 0) {
        throw new Error('Unit price must be strictly positive.');
      }
      quo = {
        quotationId: `quo_${randomUUID().split('-')[0]}`,
        requirementId,
        supplierPartyId: directQuoteData.supplierPartyId,
        quantityMt: Number(directQuoteData.quantityMt),
        unitPrice: Number(directQuoteData.unitPrice),
        currency: directQuoteData.currency || req.currency || 'NGN',
        deliveryDate: directQuoteData.deliveryDate || req.targetDeliveryDate,
        status: 'SUBMITTED',
        createdAt: new Date().toISOString()
      };
      quoMap.set(quo.quotationId, quo);
    }
    if (!quo || quo.requirementId !== requirementId) throw new Error('Quotation not found for this requirement.');
    
    if (quo.status !== 'SUBMITTED') throw new Error('Quotation cannot be awarded.');

    quo.status = 'ACCEPTED';
    quoMap.set(quo.quotationId, quo);

    req.status = 'AWARDED';
    reqMap.set(req.requirementId, req);

    // Generate Procurement Commitment (Central Order)
    const totalOrderValue = quo.quantityMt * quo.unitPrice;
    
    const order: Order = {
      orderId: `ord_${randomUUID().split('-')[0]}`,
      orderNumber: `PROC-${new Date().getFullYear()}-${Math.floor(Math.random() * 100000).toString().padStart(5, '0')}`,
      buyerPartyId: req.organizationId,
      sellerPartyId: quo.supplierPartyId,
      totalOrderValue,
      currency: quo.currency,
      status: 'CONFIRMED', 
      createdAt: new Date().toISOString()
    };

    if (!(this.repository as any).orders) (this.repository as any).orders = new Map<string, Order>();
    (this.repository as any).orders.set(order.orderId, order);

    const orderItem: OrderItem = {
      itemId: `itm_${randomUUID().split('-')[0]}`,
      orderId: order.orderId,
      commodityCode: req.commodityCode,
      quantityMt: quo.quantityMt,
      unitPrice: quo.unitPrice,
      qualityGrade: 'GRADE_1', 
      subtotalValue: totalOrderValue
    };
    if (!(this.repository as any).orderItems) (this.repository as any).orderItems = new Map<string, OrderItem>();
    (this.repository as any).orderItems.set(orderItem.itemId, orderItem);

    const award: ProcurementAward = {
      awardId: `awd_${randomUUID().split('-')[0]}`,
      requirementId: req.requirementId,
      quotationId: quo.quotationId,
      supplierPartyId: quo.supplierPartyId,
      awardedQuantityMt: quo.quantityMt,
      awardedTotalValue: totalOrderValue,
      currency: quo.currency,
      orderId: order.orderId,
      awardedAt: new Date().toISOString(),
      awardedByUserId: context.user.userId
    };

    if (!(this.repository as any).procurementAwards) (this.repository as any).procurementAwards = new Map<string, ProcurementAward>();
    (this.repository as any).procurementAwards.set(award.awardId, award);

    const paymentIntent: PaymentIntent = {
      intentId: `pi_${randomUUID().split('-')[0]}`,
      intentReference: `ref_${order.orderId}`,
      payerPartyId: req.organizationId,
      amount: totalOrderValue,
      currency: quo.currency,
      purpose: 'PROCUREMENT_ORDER',
      status: 'CREATED',
      idempotencyKey: randomUUID(),
      createdAt: new Date().toISOString()
    };

    if (!(this.repository as any).paymentIntents) (this.repository as any).paymentIntents = new Map<string, PaymentIntent>();
    (this.repository as any).paymentIntents.set(paymentIntent.intentId, paymentIntent);

    this.repository.recordAudit('ProcurementAward', award.awardId, { action: 'CREATED', performedBy: context.user.userId });
    
    return { award, order };
  }

  // =====================================
  // RECEIVING & WAREHOUSE INVENTORY
  // =====================================

  public receiveProcurement(context: AuthContext, awardId: string, receivedQuantityMt: number, acceptedQuantityMt: number, rejectedQuantityMt: number, warehouseId: string): ReceivingRecord {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const awardMap = (this.repository as any).procurementAwards as Map<string, ProcurementAward>;
    const award = awardMap?.get(awardId);
    if (!award) throw new Error('Award not found.');

    const reqMap = (this.repository as any).procurementRequirements as Map<string, ProcurementRequirement>;
    const req = reqMap?.get(award.requirementId);
    if (!req) throw new Error('Requirement not found.');

    const receivedTotal = acceptedQuantityMt + rejectedQuantityMt;
    if (receivedTotal !== receivedQuantityMt) {
      throw new Error('Accepted + Rejected must equal Received.');
    }

    const previousReceivings = (this.repository as any).receivingRecords
      ? Array.from(((this.repository as any).receivingRecords as Map<string, ReceivingRecord>).values())
          .filter(r => r.procurementAwardId === award.awardId)
      : [];
    const previousAcceptedTotal = previousReceivings.reduce((sum, r) => sum + r.acceptedQuantityMt, 0);

    if (previousAcceptedTotal + acceptedQuantityMt > award.awardedQuantityMt) {
      throw new Error('Over-receiving is not permitted without authorization.');
    }

    // 1. Create Commodity Lot for Accepted Stock
    const lotId = `lot_${randomUUID().split('-')[0]}`;
    const lot: CommodityLot = {
      lotId,
      lotCode: `LOT-PROC-${new Date().getFullYear()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`,
      commodityCode: req.commodityCode,
      organizationId: req.organizationId,
      harvestDate: new Date().toISOString().split('T')[0],
      initialWeightKg: acceptedQuantityMt * 1000,
      currentAvailableWeightKg: acceptedQuantityMt * 1000,
      lotStatus: 'RECEIVED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    if (!(this.repository as any).commodityLots) (this.repository as any).commodityLots = new Map<string, CommodityLot>();
    (this.repository as any).commodityLots.set(lot.lotId, lot);

    // 2. Authoritative Inventory Ledger Entry
    const warehouseService = new WarehouseService(this.repository);
    warehouseService.recordTransaction(
      context,
      warehouseId,
      lot.lotId,
      req.commodityCode,
      'INTAKE',
      acceptedQuantityMt * 1000,
      0,
      award.orderId
    );

    // 3. Record Receiving
    const receiving: ReceivingRecord = {
      receivingId: `recv_${randomUUID().split('-')[0]}`,
      procurementAwardId: award.awardId,
      orderId: award.orderId,
      supplierPartyId: award.supplierPartyId,
      commodityCode: req.commodityCode,
      receivedQuantityMt,
      acceptedQuantityMt,
      rejectedQuantityMt,
      lotId: lot.lotId,
      receivedAt: new Date().toISOString(),
      receiverUserId: context.user.userId
    };

    if (!(this.repository as any).receivingRecords) (this.repository as any).receivingRecords = new Map<string, ReceivingRecord>();
    (this.repository as any).receivingRecords.set(receiving.receivingId, receiving);

    const allReceivings = Array.from(((this.repository as any).receivingRecords as Map<string, ReceivingRecord>).values())
      .filter(r => r.procurementAwardId === award.awardId);
      
    const totalAccepted = allReceivings.reduce((sum, r) => sum + r.acceptedQuantityMt, 0);

    // 4. Update order & requirement status
    if (totalAccepted >= award.awardedQuantityMt) {
      req.status = 'COMPLETED';
      reqMap.set(req.requirementId, req);

      const orderMap = (this.repository as any).orders as Map<string, Order>;
      const order = orderMap.get(award.orderId!);
      if (order) {
        order.status = 'DELIVERED';
        orderMap.set(order.orderId, order);
      }
    } else {
      req.status = 'RECEIVING';
      reqMap.set(req.requirementId, req);
    }

    this.repository.recordAudit('ReceivingRecord', receiving.receivingId, { action: 'CREATED', performedBy: context.user.userId });
    return receiving;
  }
}
