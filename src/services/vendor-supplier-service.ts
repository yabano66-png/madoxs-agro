/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP/MATIP)
 * Vendor, Organization & Supplier Service — Commodity, Inventory & Order Management
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { MarketplaceListing, Order, CommodityLot, OrderItem, InventoryPosition } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class VendorSupplierService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // VENDOR & ORGANIZATION DASHBOARD METRICS
  // =====================================

  public getVendorDashboard(context: AuthContext) {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'orders', { targetPartyId: context.user.partyId }
    );

    const vendorPartyId = context.organization?.organizationId || context.user.partyId;

    // Fetch all listings belonging to this seller
    const allListings = (this.repository as any).marketplaceListings
      ? Array.from((this.repository as any).marketplaceListings.values() as Iterable<MarketplaceListing>)
      : [];
    const vendorListings = allListings.filter(l => l.sellerPartyId === vendorPartyId || l.sellerPartyId === context.user.partyId);

    const activeListingsCount = vendorListings.filter(l => l.status === 'ACTIVE').length;

    // Fetch lots belonging to vendor/org
    const allLots = this.repository.getAllCommodityLots();
    const vendorLots = allLots.filter(l => l.organizationId === vendorPartyId || l.participantId === vendorPartyId);
    const availableLotsCount = vendorLots.filter(l => l.lotStatus === 'AVAILABLE' || l.lotStatus === 'VERIFIED').length;
    const totalAvailableWeightKg = vendorLots
      .filter(l => l.lotStatus === 'AVAILABLE' || l.lotStatus === 'VERIFIED')
      .reduce((sum, l) => sum + l.currentAvailableWeightKg, 0);

    // Compute real inventory metrics across vendor listings
    const totalAvailableStockMt = vendorListings
      .filter(l => l.status === 'ACTIVE')
      .reduce((sum, l) => sum + (Number(l.availableQuantityMt) || 0), 0);

    const totalReservedStockMt = vendorListings
      .reduce((sum, l) => sum + (Number(l.reservedQuantityMt) || 0), 0);

    const totalSoldStockMt = vendorListings
      .reduce((sum, l) => sum + (Number(l.soldQuantityMt) || 0), 0);

    const totalOnHandStockMt = totalAvailableStockMt + totalReservedStockMt;

    const lowStockThresholdMt = 5;
    const lowStockListings = vendorListings.filter(
      l => l.status === 'ACTIVE' && (l.availableQuantityMt <= (l.minOrderQuantityMt || lowStockThresholdMt))
    );

    // Fetch orders (seller side)
    const allOrders = (this.repository as any).orders
      ? Array.from((this.repository as any).orders.values() as Iterable<Order>)
      : [];
    const vendorOrders = allOrders.filter(o => o.sellerPartyId === vendorPartyId || o.sellerPartyId === context.user.partyId);

    const pendingOrdersCount = vendorOrders.filter(o => o.status === 'CONFIRMED' || o.status === 'DRAFT').length;
    const inProgressOrdersCount = vendorOrders.filter(o => o.status === 'IN_FULFILMENT' || o.status === 'PROCESSING').length;
    const completedOrdersCount = vendorOrders.filter(o => o.status === 'COMPLETED' || o.status === 'DELIVERED').length;

    const totalSalesValue = vendorOrders
      .filter(o => o.status === 'COMPLETED' || o.status === 'DELIVERED')
      .reduce((sum, o) => sum + o.totalOrderValue, 0);

    const enrolledFarmers = this.getVendorFarmers(context);

    return {
      activeListingsCount,
      availableLotsCount,
      totalAvailableWeightMt: totalAvailableStockMt || (totalAvailableWeightKg / 1000),
      totalOnHandStockMt,
      totalReservedStockMt,
      totalSoldStockMt,
      lowStockWarningsCount: lowStockListings.length,
      pendingOrdersCount,
      inProgressOrdersCount,
      completedOrdersCount,
      totalSalesValue,
      recentOrders: vendorOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 50),
      recentListings: vendorListings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      enrolledFarmers,
      subscriptionPolicy: this.repository.getVendorSubscriptionPolicy()
    };
  }

  // =====================================
  // COMMODITY & INVENTORY REGISTRATION
  // =====================================

  public createListing(
    data: any,
    context: AuthContext
  ): MarketplaceListing {
    const isVendor = context.user?.accountType === 'VENDOR' || context.roles?.includes('SUPPLIER') || context.roles?.includes('AGGREGATOR');
    const isOrg = context.user?.accountType === 'ORGANIZATION' ||
      context.roles?.includes('ORGANIZATION_ADMIN') ||
      context.roles?.includes('COOPERATIVE') ||
      context.roles?.includes('PROGRAMME_MANAGER');
    const isAdmin = context.roles?.includes('MADOX_ADMIN');

    if (!isVendor && !isOrg && !isAdmin) {
      throw new Error('Access Denied: Only verified vendors and organizations can upload or post commodities and stocks to the platform. Farmers and personal accounts cannot add or remove stocks.');
    }

    // 1. Enforce verified account check
    if (isVendor) {
      const isVerified = context.user?.identityVerification?.status === 'VERIFIED' ||
        context.user?.identityVerification?.verified === true ||
        (context.party as any)?.kycStatus === 'VERIFIED';
      if (!isVerified) {
        throw new Error('Vendor identity verification required. Please verify your NIN or BVN in your profile before adding commodities to sell.');
      }
    }

    if (isOrg) {
      const orgVerification = (context.user as any)?.organizationVerification || (context.party as any)?.organizationVerification;
      const isOrgVerified = (orgVerification?.status === 'VERIFIED' && orgVerification?.verified) ||
        Boolean(context.organization?.registrationNumber && context.organization?.taxId) ||
        context.roles?.includes('MADOX_ADMIN') ||
        (context.organization as any)?.status === 'ACTIVE';
      if (!isOrgVerified && !context.roles?.includes('MADOX_ADMIN')) {
        throw new Error('Organization verification required. Please complete your CAC registration and TIN verification in your profile before publishing commodities.');
      }
    }

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'marketplace_listings', { targetPartyId: context.user.partyId }
    );

    const sellerPartyId = context.organization?.organizationId || context.user.partyId;

    // Enforce max products per vendor/org from policy
    const policy = this.repository.getVendorSubscriptionPolicy();
    const allListings = (this.repository as any).marketplaceListings
      ? Array.from((this.repository as any).marketplaceListings.values() as Iterable<MarketplaceListing>)
      : [];
    const activeSellerListings = allListings.filter(l => l.sellerPartyId === sellerPartyId && l.status === 'ACTIVE');
    if (isVendor && activeSellerListings.length >= policy.maxProductsPerVendor) {
      throw new Error(`Vendor subscription limit reached: You can list up to ${policy.maxProductsPerVendor} products.`);
    }

    // Commodity identification
    const rawCommodityName = (data.commodityName || data.name || '').trim();
    let commodityCode = (data.commodityCode || '').trim().toUpperCase();
    if (!commodityCode && rawCommodityName) {
      commodityCode = rawCommodityName.replace(/[^a-zA-Z0-9]/g, '_').substring(0, 16).toUpperCase();
    }
    if (!commodityCode) {
      throw new Error('Commodity name or code is required.');
    }

    const commodityName = rawCommodityName || this.getStandardCommodityName(commodityCode) || commodityCode;
    const category = (data.category || this.inferCategory(commodityCode)).toUpperCase();
    const measurementUnit = (data.measurementUnit || data.unit || 'METRIC_TON').toUpperCase();

    // Quantity validation & conversion to Metric Tons (MT)
    const rawQuantity = Number(data.quantity || data.availableQuantityMt || data.availableQuantity);
    if (!Number.isFinite(rawQuantity) || rawQuantity <= 0) {
      throw new Error('Quantity must be a positive number.');
    }

    const availableQuantityMt = this.convertToMetricTons(rawQuantity, measurementUnit);
    if (availableQuantityMt <= 0) {
      throw new Error('Computed quantity in Metric Tons must be greater than zero.');
    }

    const unitPrice = Number(data.unitPrice || data.price);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new Error('Unit price must be greater than zero.');
    }

    const minOrderQuantityMt = data.minOrderQuantityMt ? Number(data.minOrderQuantityMt) : 1;
    if (minOrderQuantityMt > availableQuantityMt) {
      throw new Error(`Minimum order quantity (${minOrderQuantityMt} MT) cannot exceed total available stock (${availableQuantityMt} MT).`);
    }

    // Auto-provision CommodityMaster if needed
    if (!this.repository.getCommodityMaster(commodityCode)) {
      this.repository.saveCommodityMaster({
        commodityCode,
        commonName: commodityName,
        standardMoisturePct: 12.0,
        maxAcceptableMoisturePct: 14.5,
        maxAcceptableForeignMatterPct: 2.0,
        foreignMatterPenaltyRate: 0.01,
        pricingUnit: measurementUnit === 'KG' ? 'KG' : 'METRIC_TON'
      } as any);
    }

    const now = new Date().toISOString();
    const warehouseId = (data.warehouseId || 'wh_01').trim();
    const qualityGrade = data.qualityGrade || data.grade || 'GRADE_1';

    // 2. Register CommodityLot for genuine traceability
    const lotId = data.lotId || `lot_${randomUUID().split('-')[0]}`;
    const lotCode = `LOT-${new Date().getFullYear()}-${sellerPartyId.slice(-4)}-${Math.floor(Math.random() * 8999 + 1000)}`;
    const lotWeightKg = availableQuantityMt * 1000;

    const commodityLot: CommodityLot = {
      lotId,
      lotCode,
      commodityCode,
      organizationId: sellerPartyId,
      participantId: context.user.partyId,
      harvestDate: data.harvestPeriod || now.split('T')[0],
      initialWeightKg: lotWeightKg,
      currentAvailableWeightKg: lotWeightKg,
      qualityGrade: qualityGrade as any,
      lotStatus: 'AVAILABLE',
      createdAt: now,
      updatedAt: now
    };
    this.repository.saveCommodityLot(commodityLot);

    // 3. Register Initial Physical Inventory Intake in Ledger
    try {
      this.repository.saveInventoryLedgerEntry({
        entryId: `ent_${randomUUID().split('-')[0]}`,
        warehouseId,
        lotId,
        commodityCode,
        ownerPartyId: sellerPartyId,
        entryType: 'INTAKE',
        quantityDeltaKg: lotWeightKg,
        newOnHandKg: lotWeightKg,
        newAvailableKg: lotWeightKg,
        newReservedKg: 0,
        referenceId: lotId,
        reason: `Initial commodity stock intake: ${commodityName}`,
        userId: context.user.userId,
        recordedAt: now
      });
    } catch {
      // Graceful fallback if inventory ledger has unique constraint
    }

    // 4. Create and publish Marketplace Listing (Published as ACTIVE immediately)
    const listingId = `lst_${randomUUID().split('-')[0]}`;
    const listing: MarketplaceListing = {
      listingId,
      id: listingId,
      sellerPartyId,
      listingType: data.listingType || (category === 'INPUTS' || category === 'FERTILIZER' || category === 'SEEDS' ? 'INPUT_OFFER' : 'SPOT_SELL'),
      commodityCode,
      commodityName,
      category,
      description: data.description || `High-grade ${commodityName} available for immediate offtake.`,
      specifications: data.specifications || `Grade: ${qualityGrade}, Moisture: <=12%, Purity: >=98%`,
      measurementUnit,
      initialStockQuantity: rawQuantity,
      availableQuantityMt,
      reservedQuantityMt: 0,
      soldQuantityMt: 0,
      dispatchedQuantityMt: 0,
      deliveredQuantityMt: 0,
      unitPrice,
      currency: 'NGN',
      deliveryTerms: data.deliveryTerms || 'EX_WAREHOUSE',
      stateProvince: (data.stateProvince || data.origin || 'Kano').trim(),
      origin: (data.origin || data.stateProvince || 'Nigeria').trim(),
      harvestPeriod: data.harvestPeriod || 'Current Season',
      packaging: data.packaging || (measurementUnit.includes('BAG') ? 'Standard Woven Sacks' : 'Bulk Off-take Container'),
      storageRequirements: data.storageRequirements || 'Dry ventilated storage, moisture controlled',
      supplyPeriod: data.supplyPeriod || 'Immediate / Year-Round',
      traceability: data.traceability || `Traceable to Lot ${lotCode}`,
      certification: data.certification || 'Quality Inspected / MAIP Verified',
      qualityGrade,
      quality: data.quality || 'Standard Commercial Export Quality',
      lotId,
      warehouseId,
      commodityPhotoUrl: data.commodityPhotoUrl || data.photoUrl || this.getDefaultCommodityPhoto(category, commodityCode),
      photoUrl: data.commodityPhotoUrl || data.photoUrl || this.getDefaultCommodityPhoto(category, commodityCode),
      minOrderQuantityMt,
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now
    };

    if (!(this.repository as any).marketplaceListings) {
      (this.repository as any).marketplaceListings = new Map<string, MarketplaceListing>();
    }
    (this.repository as any).marketplaceListings.set(listing.listingId, listing);
    if (typeof (this.repository as any).flushRuntimePersistence === 'function') {
      (this.repository as any).flushRuntimePersistence();
    }

    // 5. Audit Trail & Notification
    this.repository.recordAudit('MarketplaceListing', listing.listingId, {
      action: 'COMMODITY_PUBLISHED_AND_INVENTORY_REGISTERED',
      sellerPartyId,
      commodityName,
      commodityCode,
      availableQuantityMt,
      lotId,
      performedBy: context.user.userId
    });

    try {
      this.repository.saveNotification({
        notificationId: `notif_${randomUUID().split('-')[0]}`,
        partyId: sellerPartyId,
        title: 'Commodity Published to Marketplace',
        message: `Your commodity listing "${commodityName}" (${availableQuantityMt} MT) is now live on the marketplace with initial stock registered.`,
        type: 'COMMODITY_PUBLISHED',
        isRead: false,
        createdAt: now
      });
    } catch {}

    return listing;
  }

  // =====================================
  // INVENTORY RE-STOCKING & ADJUSTMENT
  // =====================================

  public restockListing(
    listingId: string,
    additionalQuantity: number,
    measurementUnit: string,
    notes: string | undefined,
    context: AuthContext
  ): MarketplaceListing {
    const listing = this.getListingOrThrow(listingId);
    this.assertOwnership(listing, context);

    const qty = Number(additionalQuantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error('Restock quantity must be a positive number.');
    }

    const unit = (measurementUnit || listing.measurementUnit || 'METRIC_TON').toUpperCase();
    const additionalMt = this.convertToMetricTons(qty, unit);
    const now = new Date().toISOString();

    listing.availableQuantityMt = Number((listing.availableQuantityMt + additionalMt).toFixed(4));
    listing.updatedAt = now;

    // Reactivate if was fulfilled or unavailable due to empty stock
    if (listing.status === 'FULFILLED' || listing.status === 'UNAVAILABLE') {
      listing.status = 'ACTIVE';
    }

    // Update underlying lot
    if (listing.lotId) {
      const lot = this.repository.getCommodityLot(listing.lotId);
      if (lot) {
        lot.currentAvailableWeightKg = Number((lot.currentAvailableWeightKg + (additionalMt * 1000)).toFixed(2));
        lot.lotStatus = 'AVAILABLE';
        lot.updatedAt = now;
        this.repository.saveCommodityLot(lot);
      }
    }

    // Append ledger intake
    try {
      this.repository.saveInventoryLedgerEntry({
        entryId: `ent_${randomUUID().split('-')[0]}`,
        warehouseId: listing.warehouseId || 'wh_01',
        lotId: listing.lotId || `lot_${listing.listingId}`,
        commodityCode: listing.commodityCode,
        ownerPartyId: listing.sellerPartyId,
        entryType: 'INTAKE',
        quantityDeltaKg: additionalMt * 1000,
        newOnHandKg: (listing.availableQuantityMt + (listing.reservedQuantityMt || 0)) * 1000,
        newAvailableKg: listing.availableQuantityMt * 1000,
        newReservedKg: (listing.reservedQuantityMt || 0) * 1000,
        referenceId: listing.listingId,
        reason: notes || `Stock replenishment: +${qty} ${unit} (${additionalMt} MT)`,
        userId: context.user.userId,
        recordedAt: now
      });
    } catch {}

    this.saveListing(listing);

    this.repository.recordAudit('MarketplaceListing', listing.listingId, {
      action: 'STOCK_REPLENISHED',
      additionalQuantity: qty,
      measurementUnit: unit,
      additionalMt,
      newAvailableQuantityMt: listing.availableQuantityMt,
      performedBy: context.user.userId
    });

    try {
      this.repository.saveNotification({
        notificationId: `notif_${randomUUID().split('-')[0]}`,
        partyId: listing.sellerPartyId,
        title: 'Stock Replenished Successfully',
        message: `Added +${qty} ${unit} to "${listing.commodityName || listing.commodityCode}". Total available: ${listing.availableQuantityMt} MT.`,
        type: 'STOCK_RESTOCKED',
        isRead: false,
        createdAt: now
      });
    } catch {}

    return listing;
  }

  public adjustStock(
    listingId: string,
    deltaQuantityMt: number,
    reason: string,
    context: AuthContext
  ): MarketplaceListing {
    const listing = this.getListingOrThrow(listingId);
    this.assertOwnership(listing, context);

    const delta = Number(deltaQuantityMt);
    if (!Number.isFinite(delta) || delta === 0) {
      throw new Error('Adjustment delta must be a non-zero number.');
    }

    const newAvailable = Number((listing.availableQuantityMt + delta).toFixed(4));
    if (newAvailable < 0) {
      throw new Error(`Negative stock prevented: Current available stock is ${listing.availableQuantityMt} MT. Cannot reduce by ${Math.abs(delta)} MT.`);
    }

    const now = new Date().toISOString();
    listing.availableQuantityMt = newAvailable;
    listing.updatedAt = now;

    if (newAvailable === 0) {
      listing.status = 'UNAVAILABLE';
    } else if (listing.status === 'UNAVAILABLE' && newAvailable > 0) {
      listing.status = 'ACTIVE';
    }

    if (listing.lotId) {
      const lot = this.repository.getCommodityLot(listing.lotId);
      if (lot) {
        lot.currentAvailableWeightKg = Math.max(0, Number((lot.currentAvailableWeightKg + (delta * 1000)).toFixed(2)));
        lot.updatedAt = now;
        this.repository.saveCommodityLot(lot);
      }
    }

    this.saveListing(listing);

    this.repository.recordAudit('MarketplaceListing', listing.listingId, {
      action: 'STOCK_ADJUSTED',
      deltaQuantityMt: delta,
      reason,
      newAvailableQuantityMt: listing.availableQuantityMt,
      performedBy: context.user.userId
    });

    return listing;
  }

  public toggleListingStatus(
    listingId: string,
    context: AuthContext
  ): MarketplaceListing {
    const listing = this.getListingOrThrow(listingId);
    this.assertOwnership(listing, context);

    if (listing.status === 'ACTIVE') {
      listing.status = 'PAUSED';
    } else if (listing.status === 'PAUSED') {
      listing.status = listing.availableQuantityMt > 0 ? 'ACTIVE' : 'UNAVAILABLE';
    } else if (listing.status === 'UNAVAILABLE' && listing.availableQuantityMt > 0) {
      listing.status = 'ACTIVE';
    } else {
      throw new Error(`Cannot toggle listing with status '${listing.status}'. Please restock available inventory first.`);
    }

    listing.updatedAt = new Date().toISOString();
    this.saveListing(listing);

    this.repository.recordAudit('MarketplaceListing', listing.listingId, {
      action: 'LISTING_STATUS_TOGGLED',
      newStatus: listing.status,
      performedBy: context.user.userId
    });

    return listing;
  }

  public updateListingDetails(
    listingId: string,
    updates: {
      unitPrice?: number;
      minOrderQuantityMt?: number;
      description?: string;
      packaging?: string;
      storageRequirements?: string;
      qualityGrade?: string;
      quality?: string;
      commodityPhotoUrl?: string;
    },
    context: AuthContext
  ): MarketplaceListing {
    const listing = this.getListingOrThrow(listingId);
    this.assertOwnership(listing, context);

    if (updates.unitPrice !== undefined) {
      const p = Number(updates.unitPrice);
      if (!Number.isFinite(p) || p <= 0) throw new Error('Unit price must be a positive number.');
      listing.unitPrice = p;
    }
    if (updates.minOrderQuantityMt !== undefined) {
      const moq = Number(updates.minOrderQuantityMt);
      if (!Number.isFinite(moq) || moq <= 0) throw new Error('Minimum order quantity must be greater than zero.');
      listing.minOrderQuantityMt = moq;
    }
    if (updates.description) listing.description = updates.description.trim();
    if (updates.packaging) listing.packaging = updates.packaging.trim();
    if (updates.storageRequirements) listing.storageRequirements = updates.storageRequirements.trim();
    if (updates.qualityGrade) listing.qualityGrade = updates.qualityGrade.trim() as any;
    if (updates.quality) listing.quality = updates.quality.trim();
    if (updates.commodityPhotoUrl) listing.commodityPhotoUrl = updates.commodityPhotoUrl.trim();

    listing.updatedAt = new Date().toISOString();
    this.saveListing(listing);

    this.repository.recordAudit('MarketplaceListing', listing.listingId, {
      action: 'LISTING_DETAILS_UPDATED',
      performedBy: context.user.userId
    });

    return listing;
  }

  // =====================================
  // ORDER FULFILLMENT & LIFECYCLE
  // =====================================

  public updateOrderStatus(
    orderId: string,
    newStatus: 'IN_FULFILMENT' | 'PROCESSING' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED',
    context: AuthContext
  ): Order {
    const ordersMap = (this.repository as any).orders as Map<string, Order> | undefined;
    if (!ordersMap) throw new Error('No orders found.');

    const order = ordersMap.get(orderId);
    if (!order) throw new Error('Order not found.');

    const sellerPartyId = context.organization?.organizationId || context.user.partyId;
    const isOwner = order.sellerPartyId === sellerPartyId || order.sellerPartyId === context.user.partyId;
    const isAdmin = context.roles?.includes('MADOX_ADMIN');

    if (!isOwner && !isAdmin) {
      throw new Error('Access Denied: You do not own this order.');
    }

    const now = new Date().toISOString();
    const oldStatus = order.status;

    // Transition handling
    if (newStatus === 'DELIVERED') {
      // 1. Calculate Escrow Settlement: 1% platform fee, 99% credited to seller wallet
      const totalVal = Number(order.totalOrderValue) || 0;
      const platformFee = Math.round(totalVal * 0.01);
      const netPayable = totalVal - platformFee;

      try {
        let wallet = this.repository.getWalletByPartyId
          ? this.repository.getWalletByPartyId(order.sellerPartyId)
          : undefined;

        if (!wallet) {
          wallet = {
            walletId: `wal_${randomUUID()}`,
            partyId: order.sellerPartyId,
            currency: order.currency || 'NGN',
            availableBalance: 0,
            escrowLockedBalance: 0,
            reservedWithdrawalBalance: 0,
            isFrozen: false,
            createdAt: now,
            updatedAt: now
          };
          if (typeof this.repository.saveWallet === 'function') {
            this.repository.saveWallet(wallet);
          }
        }

        wallet.availableBalance = Number((wallet.availableBalance + netPayable).toFixed(2));
        wallet.updatedAt = now;
        if (typeof this.repository.updateWallet === 'function') {
          this.repository.updateWallet(wallet);
        } else if (typeof this.repository.saveWallet === 'function') {
          this.repository.saveWallet(wallet);
        }

          try {
            this.repository.saveWalletLedgerEntry({
              entryId: `wle_${randomUUID().split('-')[0]}`,
              walletId: wallet.walletId,
              accountNumber: wallet.accountNumber || '',
              entryType: 'CREDIT',
              amount: netPayable,
              balanceBefore: wallet.availableBalance - netPayable,
              balanceAfter: wallet.availableBalance,
              reference: order.orderNumber || order.orderId,
              purpose: `Settlement payout for order ${order.orderNumber || order.orderId} (Gross: ₦${totalVal.toLocaleString()}, 1% Fee: ₦${platformFee.toLocaleString()})`,
              createdAt: now
            });
          } catch {}
      } catch (err: any) {
        console.warn('Wallet settlement warning:', err.message);
      }

      // Update inventory on delivery: deduct reserved stock, record sold and delivered stock
      const orderItems = (this.repository as any).orderItems
        ? Array.from(((this.repository as any).orderItems as Map<string, OrderItem>).values()).filter(i => i.orderId === orderId)
        : [];

      const allListings = (this.repository as any).marketplaceListings as Map<string, MarketplaceListing> | undefined;

      if (allListings && orderItems.length > 0) {
        for (const oi of orderItems) {
          const matchedListing = Array.from(allListings.values()).find(
            l => l.sellerPartyId === order.sellerPartyId && (l.lotId === oi.lotId || l.commodityCode === oi.commodityCode)
          );
          if (matchedListing) {
            matchedListing.reservedQuantityMt = Math.max(0, Number(((matchedListing.reservedQuantityMt || 0) - oi.quantityMt).toFixed(4)));
            matchedListing.soldQuantityMt = Number(((matchedListing.soldQuantityMt || 0) + oi.quantityMt).toFixed(4));
            matchedListing.deliveredQuantityMt = Number(((matchedListing.deliveredQuantityMt || 0) + oi.quantityMt).toFixed(4));
            matchedListing.updatedAt = now;
            allListings.set(matchedListing.listingId, matchedListing);
          }
        }
      }

      order.status = 'DELIVERED';

      try {
        this.repository.saveNotification({
          notificationId: `notif_${randomUUID().split('-')[0]}`,
          partyId: order.sellerPartyId,
          title: 'Order Delivered & Escrow Released',
          message: `Order ${order.orderNumber || order.orderId} was delivered. ₦${netPayable.toLocaleString()} has been released to your digital wallet.`,
          type: 'PAYMENT_SETTLED',
          isRead: false,
          createdAt: now
        });
      } catch {}

    } else if (newStatus === 'CANCELLED') {
      // Release reserved stock back to available stock
      const orderItems = (this.repository as any).orderItems
        ? Array.from(((this.repository as any).orderItems as Map<string, OrderItem>).values()).filter(i => i.orderId === orderId)
        : [];

      const allListings = (this.repository as any).marketplaceListings as Map<string, MarketplaceListing> | undefined;

      if (allListings && orderItems.length > 0) {
        for (const oi of orderItems) {
          // Find matching listing by lotId or commodityCode
          const matchedListing = Array.from(allListings.values()).find(
            l => l.sellerPartyId === order.sellerPartyId && (l.lotId === oi.lotId || l.commodityCode === oi.commodityCode)
          );
          if (matchedListing) {
            matchedListing.availableQuantityMt = Number((matchedListing.availableQuantityMt + oi.quantityMt).toFixed(4));
            if (matchedListing.reservedQuantityMt) {
              matchedListing.reservedQuantityMt = Math.max(0, Number((matchedListing.reservedQuantityMt - oi.quantityMt).toFixed(4)));
            }
            if (matchedListing.status === 'FULFILLED' || matchedListing.status === 'UNAVAILABLE') {
              matchedListing.status = 'ACTIVE';
            }
            matchedListing.updatedAt = now;
            allListings.set(matchedListing.listingId, matchedListing);
          }
        }
      }

      order.status = 'CANCELLED';

      try {
        this.repository.saveNotification({
          notificationId: `notif_${randomUUID().split('-')[0]}`,
          partyId: order.sellerPartyId,
          title: 'Order Cancelled — Stock Restored',
          message: `Order ${order.orderNumber || order.orderId} was cancelled. Reserved inventory has been restored to your available listings.`,
          type: 'ORDER_CANCELLED',
          isRead: false,
          createdAt: now
        });
      } catch {}

    } else {
      order.status = newStatus as any;
    }

    order.updatedAt = now;
    ordersMap.set(order.orderId, order);

    this.repository.recordAudit('Order', order.orderId, {
      action: 'ORDER_STATUS_UPDATED',
      oldStatus,
      newStatus: order.status,
      performedBy: context.user.userId
    });

    return order;
  }

  // =====================================
  // VENDOR FARMER ENROLLMENT (OUTGROWERS)
  // =====================================

  public getVendorFarmers(context: AuthContext): any[] {
    const vendorPartyId = context.organization?.organizationId || context.user.partyId;
    const storeMap = (this.repository as any).vendorEnrolledFarmers as Map<string, any> | undefined;
    if (!storeMap) return [];
    if (context.roles?.includes('MADOX_ADMIN')) {
      return Array.from(storeMap.values()).sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime());
    }
    return Array.from(storeMap.values())
      .filter(f => f.vendorPartyId === vendorPartyId || f.vendorPartyId === context.user.partyId)
      .sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime());
  }

  public enrollFarmer(
    data: any,
    context: AuthContext
  ): any {
    if (context.user?.accountType === 'VENDOR' && context.user?.identityVerification?.status !== 'VERIFIED' && (context.party as any)?.kycStatus !== 'VERIFIED') {
      throw new Error('Vendor identity verification required. Please verify your NIN or BVN in your profile before adding farmers.');
    }

    const firstName = (data.firstName || '').trim();
    const lastName = (data.lastName || '').trim();
    const phoneNumber = (data.phoneNumber || '').trim();
    const stateProvince = (data.stateProvince || '').trim() || 'Kaduna';
    const lgaOrCommunity = (data.lgaOrCommunity || '').trim() || 'Central District';
    const primaryCrop = (data.primaryCrop || '').trim() || 'MAIZE';
    const assignedHectares = Number(data.assignedHectares);
    const latitude = Number(data.latitude);
    const longitude = Number(data.longitude);

    if (!firstName || !lastName) {
      throw new Error('Farmer first name and last name are required.');
    }
    if (!phoneNumber) {
      throw new Error('Farmer phone number is required.');
    }
    if (!Number.isFinite(assignedHectares) || assignedHectares <= 0) {
      throw new Error('Assigned farm hectares must be greater than zero.');
    }
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      throw new Error('Valid GPS coordinates (latitude and longitude) are required.');
    }

    const bankAccountNumber = (data.bankAccountNumber || '').trim().replace(/\D/g, '');
    const bankName = (data.bankName || '').trim();
    const bankAccountName = (data.bankAccountName || '').trim();

    const vendorPartyId = context.organization?.organizationId || context.user.partyId;
    const enrollmentId = `vfm_${Math.random().toString(36).substring(2, 9)}`;
    const now = new Date().toISOString();

    const record = {
      enrollmentId,
      vendorPartyId,
      vendorUserId: context.user.userId,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      phoneNumber,
      ninNumber: (data.ninNumber || '').trim() || undefined,
      gender: data.gender || 'MALE',
      stateProvince,
      lgaOrCommunity,
      primaryCrop,
      farmName: (data.farmName || '').trim() || `${firstName} ${lastName} Outgrower Plot`,
      assignedHectares,
      latitude: Number(latitude.toFixed(6)),
      longitude: Number(longitude.toFixed(6)),
      gpsCoordinates: {
        latitude: Number(latitude.toFixed(6)),
        longitude: Number(longitude.toFixed(6))
      },
      farmerPhotoDataUrl: data.farmerPhotoDataUrl || undefined,
      farmPhotoDataUrl: data.farmPhotoDataUrl || undefined,
      bankAccount: (bankAccountNumber || bankName || bankAccountName) ? {
        bankName: bankName || 'Commercial Bank',
        accountNumber: bankAccountNumber,
        accountName: bankAccountName || `${firstName} ${lastName}`
      } : undefined,
      maskedBankAccountNumber: bankAccountNumber ? `••••••${bankAccountNumber.slice(-4)}` : undefined,
      status: 'ACTIVE',
      enrolledAt: now
    };

    if (!(this.repository as any).vendorEnrolledFarmers) {
      (this.repository as any).vendorEnrolledFarmers = new Map<string, any>();
    }
    (this.repository as any).vendorEnrolledFarmers.set(enrollmentId, record);
    if (typeof (this.repository as any).flushRuntimePersistence === 'function') {
      (this.repository as any).flushRuntimePersistence();
    }
    this.repository.recordAudit('VendorFarmerEnrollment', enrollmentId, {
      action: 'FARMER_ENROLLED_BY_VENDOR',
      vendorPartyId,
      fullName: record.fullName,
      assignedHectares: record.assignedHectares,
      gpsCoordinates: record.gpsCoordinates,
      performedBy: context.user.userId
    });

    return record;
  }

  // =====================================
  // PRIVATE HELPERS
  // =====================================

  private getListingOrThrow(listingId: string): MarketplaceListing {
    const allListings = (this.repository as any).marketplaceListings as Map<string, MarketplaceListing> | undefined;
    if (!allListings) throw new Error(`Listing "${listingId}" not found.`);
    const listing = allListings.get(listingId) || Array.from(allListings.values()).find(l => l.listingId === listingId || (l as any).id === listingId);
    if (!listing) throw new Error(`Listing "${listingId}" not found.`);
    return listing;
  }

  private assertOwnership(listing: MarketplaceListing, context: AuthContext): void {
    const isVendor = context.user?.accountType === 'VENDOR' || context.roles?.includes('SUPPLIER') || context.roles?.includes('AGGREGATOR');
    const isOrg = context.user?.accountType === 'ORGANIZATION' ||
      context.roles?.includes('ORGANIZATION_ADMIN') ||
      context.roles?.includes('COOPERATIVE') ||
      context.roles?.includes('PROGRAMME_MANAGER');
    const isAdmin = context.roles?.includes('MADOX_ADMIN');

    if (!isVendor && !isOrg && !isAdmin) {
      throw new Error('Access Denied: Only verified vendors and organizations can manage commodity stocks. Farmers and personal accounts cannot add or remove stocks.');
    }

    const partyId = context.organization?.organizationId || context.user.partyId;
    const isOwner = listing.sellerPartyId === partyId || listing.sellerPartyId === context.user.partyId;
    if (!isOwner && !isAdmin) {
      throw new Error('Access Denied: You do not own this commodity listing.');
    }
  }

  private saveListing(listing: MarketplaceListing): void {
    const allListings = (this.repository as any).marketplaceListings as Map<string, MarketplaceListing> | undefined;
    if (allListings) {
      allListings.set(listing.listingId, listing);
    }
    if (typeof (this.repository as any).flushRuntimePersistence === 'function') {
      (this.repository as any).flushRuntimePersistence();
    }
  }

  private convertToMetricTons(quantity: number, unit: string): number {
    switch (unit) {
      case 'BAG_50KG':
        return Number((quantity * 0.05).toFixed(4));
      case 'BAG_100KG':
        return Number((quantity * 0.1).toFixed(4));
      case 'KG':
        return Number((quantity / 1000).toFixed(4));
      case 'METRIC_TON':
      default:
        return Number(quantity.toFixed(4));
    }
  }

  private inferCategory(code: string): string {
    const c = code.toUpperCase();
    if (c.includes('NPK') || c.includes('UREA') || c.includes('FERT')) return 'FERTILIZER';
    if (c.includes('SEED')) return 'SEEDS';
    if (c.includes('MAIZE') || c.includes('MZ') || c.includes('RICE') || c.includes('SORGHUM') || c.includes('WHEAT')) return 'GRAINS';
    if (c.includes('SOY') || c.includes('SESAME') || c.includes('GROUNDNUT')) return 'OILSEEDS';
    if (c.includes('CASSAVA') || c.includes('YAM')) return 'TUBERS';
    return 'INPUTS';
  }

  private getStandardCommodityName(code: string): string | undefined {
    const names: Record<string, string> = {
      NPK_15: 'NPK 15-15-15 Fertilizer',
      UREA_46: 'Urea 46% Nitrogen Fertilizer',
      MZ_01: 'Yellow Maize Grain',
      WH_MZ_01: 'White Maize Grain',
      SY_01: 'Soybean Grade 1',
      SB_01: 'Soybean Grain',
      RC_01: 'Paddy Rice',
      MAIZE: 'White / Yellow Maize',
      SOYBEANS: 'Grain Soybeans',
      PADDY_RICE: 'Paddy Rice',
      SORGHUM: 'Red / White Sorghum',
      SESAME: 'White / Brown Sesame Seeds',
      COWPEA: 'Brown / White Eye Cowpea'
    };
    return names[code];
  }

  private getDefaultCommodityPhoto(category: string, code: string): string {
    const photos: Record<string, string> = {
      'GRAINS': 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=800&q=80',
      'OILSEEDS': 'https://images.unsplash.com/photo-1530836369250-ef72a3f5cda8?auto=format&fit=crop&w=800&q=80',
      'FERTILIZER': 'https://images.unsplash.com/photo-1615811361523-6bd03d7748e7?auto=format&fit=crop&w=800&q=80',
      'SEEDS': 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=800&q=80',
      'INPUTS': 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80'
    };
    return photos[category] || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80';
  }
}
