import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { MarketplaceListing, Order, CommodityLot } from '../types/entities.ts';

export class VendorSupplierService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // VENDOR DASHBOARD
  // =====================================

  public getVendorDashboard(context: AuthContext) {
    // Only users with SUPPLIER, AGGREGATOR, or VENDOR-like roles should access this.
    // We enforce read access on marketplace/orders for their own party.
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'orders', { targetPartyId: context.user.partyId }
    );

    const vendorPartyId = context.organization?.organizationId || context.user.partyId;

    // Fetch listings
    const allListings = (this.repository as any).marketplaceListings ? Array.from((this.repository as any).marketplaceListings.values() as Iterable<MarketplaceListing>) : [];
    const vendorListings = allListings.filter(l => l.sellerPartyId === vendorPartyId);
    
    const activeListingsCount = vendorListings.filter(l => l.status === 'ACTIVE').length;

    // Fetch lots belonging to vendor
    const allLots = this.repository.getAllCommodityLots();
    const vendorLots = allLots.filter(l => l.organizationId === vendorPartyId || l.participantId === vendorPartyId);
    const availableLotsCount = vendorLots.filter(l => l.lotStatus === 'AVAILABLE' || l.lotStatus === 'VERIFIED').length;
    const totalAvailableWeightKg = vendorLots
      .filter(l => l.lotStatus === 'AVAILABLE' || l.lotStatus === 'VERIFIED')
      .reduce((sum, l) => sum + l.currentAvailableWeightKg, 0);

    // Fetch orders (seller side)
    const allOrders = (this.repository as any).orders ? Array.from((this.repository as any).orders.values() as Iterable<Order>) : [];
    const vendorOrders = allOrders.filter(o => o.sellerPartyId === vendorPartyId);
    
    const pendingOrdersCount = vendorOrders.filter(o => o.status === 'CONFIRMED' || o.status === 'DRAFT').length;
    const inProgressOrdersCount = vendorOrders.filter(o => o.status === 'IN_FULFILMENT').length;
    const completedOrdersCount = vendorOrders.filter(o => o.status === 'COMPLETED' || o.status === 'DELIVERED').length;

    const totalSalesValue = vendorOrders
      .filter(o => o.status === 'COMPLETED' || o.status === 'DELIVERED')
      .reduce((sum, o) => sum + o.totalOrderValue, 0);

    const enrolledFarmers = this.getVendorFarmers(context);

    return {
      activeListingsCount,
      availableLotsCount,
      totalAvailableWeightMt: totalAvailableWeightKg / 1000,
      pendingOrdersCount,
      inProgressOrdersCount,
      completedOrdersCount,
      totalSalesValue,
      recentOrders: vendorOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5),
      recentListings: vendorListings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5),
      enrolledFarmers,
      subscriptionPolicy: this.repository.getVendorSubscriptionPolicy()
    };
  }

  // =====================================
  // LISTING MANAGEMENT
  // =====================================

  public createListing(
    data: Omit<MarketplaceListing, 'listingId' | 'sellerPartyId' | 'status' | 'createdAt'>,
    context: AuthContext
  ): MarketplaceListing {
    // Enforce identity verification for vendor accounts
    if (context.user?.accountType === 'VENDOR' && context.user?.identityVerification?.status !== 'VERIFIED' && (context.party as any)?.kycStatus !== 'VERIFIED') {
      throw new Error('Vendor identity verification required. Please verify your NIN or BVN in your profile before adding commodities to sell.');
    }

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'marketplace_listings', { targetPartyId: context.user.partyId }
    );

    const vendorPartyId = context.organization?.organizationId || context.user.partyId;

    // Enforce max products per vendor from subscription policy
    const policy = this.repository.getVendorSubscriptionPolicy();
    const allListings = (this.repository as any).marketplaceListings
      ? Array.from((this.repository as any).marketplaceListings.values() as Iterable<MarketplaceListing>)
      : [];
    const activeVendorListings = allListings.filter(l => l.sellerPartyId === vendorPartyId && l.status === 'ACTIVE');
    if (activeVendorListings.length >= policy.maxProductsPerVendor) {
      throw new Error(`Vendor subscription limit reached: You can list up to ${policy.maxProductsPerVendor} products.`);
    }

    // Auto-provision standard agro-input/commodity catalog codes if selected from the UI
    const standardCatalogNames: Record<string, string> = {
      NPK_15: 'NPK 15-15-15 Fertilizer',
      UREA_46: 'Urea 46% Nitrogen Fertilizer',
      MZ_01: 'Yellow Maize',
      WH_MZ_01: 'White Maize',
      SY_01: 'Soybean',
      SB_01: 'Soybean Grade 1',
      RC_01: 'Paddy Rice',
      MAIZE: 'White / Yellow Maize',
      SOYBEANS: 'Grain Soybeans',
      PADDY_RICE: 'Paddy Rice',
      SORGHUM: 'Red / White Sorghum',
      SESAME: 'White / Brown Sesame Seeds',
      COWPEA: 'Brown / White Eye Cowpea'
    };
    if (!this.repository.getCommodityMaster(data.commodityCode) && standardCatalogNames[data.commodityCode]) {
      this.repository.saveCommodityMaster({
        commodityCode: data.commodityCode,
        commonName: standardCatalogNames[data.commodityCode],
        standardMoisturePct: 12.0,
        maxAcceptableMoisturePct: 14.5,
        maxAcceptableForeignMatterPct: 2.0,
        foreignMatterPenaltyRate: 0.01,
        pricingUnit: 'METRIC_TON'
      } as any);
    }

    // Verify commodity exists
    if (!this.repository.getCommodityMaster(data.commodityCode)) {
      throw new Error('Invalid commodity code.');
    }

    if (!Number.isFinite(Number(data.availableQuantityMt)) || Number(data.availableQuantityMt) <= 0) {
      throw new Error('Available quantity (MT) must be greater than zero.');
    }
    if (!Number.isFinite(Number(data.unitPrice)) || Number(data.unitPrice) <= 0) {
      throw new Error('Unit price must be greater than zero.');
    }

    // Verify lot if provided
    if (data.lotId) {
      const lot = this.repository.getCommodityLot(data.lotId);
      if (!lot) throw new Error('Lot not found.');
      const vendorPositions = this.repository.listInventoryPositions().filter(
        p => p.lotId === data.lotId && p.ownerPartyId === vendorPartyId
      );
      const vendorPositionAvailableKg = vendorPositions.reduce((sum, p) => sum + p.availableKg, 0);
      const isLotOwner =
        lot.organizationId === vendorPartyId ||
        lot.participantId === vendorPartyId ||
        vendorPositions.length > 0;
      if (!isLotOwner) {
        throw new Error('Unauthorized lot access.');
      }
      const effectiveAvailableKg = Math.max(lot.currentAvailableWeightKg || 0, vendorPositionAvailableKg);
      if (effectiveAvailableKg < Number(data.availableQuantityMt) * 1000) {
        throw new Error('Insufficient lot quantity.');
      }
    }

    const listing: MarketplaceListing = {
      ...data,
      availableQuantityMt: Number(data.availableQuantityMt),
      unitPrice: Number(data.unitPrice),
      minOrderQuantityMt: data.minOrderQuantityMt ? Number(data.minOrderQuantityMt) : undefined,
      listingId: `lst_${Math.random().toString(36).substring(2, 9)}`,
      sellerPartyId: vendorPartyId,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    if (!(this.repository as any).marketplaceListings) {
      (this.repository as any).marketplaceListings = new Map<string, MarketplaceListing>();
    }
    (this.repository as any).marketplaceListings.set(listing.listingId, listing);
    this.repository.recordAudit('MarketplaceListing', listing.listingId, { action: 'CREATED', performedBy: context.user.userId });

    return listing;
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
      .filter(f => f.vendorPartyId === vendorPartyId)
      .sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime());
  }

  public enrollFarmer(
    data: {
      firstName: string;
      lastName: string;
      phoneNumber: string;
      ninNumber?: string;
      gender?: string;
      stateProvince: string;
      lgaOrCommunity: string;
      primaryCrop: string;
      farmName?: string;
      assignedHectares: number;
      latitude: number;
      longitude: number;
      farmerPhotoDataUrl?: string;
      farmPhotoDataUrl?: string;
      bankName?: string;
      bankAccountNumber?: string;
      bankAccountName?: string;
    },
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
  // ORDER FULFILLMENT
  // =====================================

  public updateOrderStatus(
    orderId: string,
    newStatus: 'IN_FULFILMENT' | 'DELIVERED', // Vendor can mark as fulfilling or delivered
    context: AuthContext
  ): Order {
    const ordersMap = (this.repository as any).orders as Map<string, Order> | undefined;
    if (!ordersMap) throw new Error('No orders found.');
    
    const order = ordersMap.get(orderId);
    if (!order) throw new Error('Order not found.');

    const vendorPartyId = context.organization?.organizationId || context.user.partyId;

    if (order.sellerPartyId !== vendorPartyId) {
      throw new Error('Access Denied: You do not own this order.');
    }

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'update', 'orders', { targetPartyId: vendorPartyId }
    );

    order.status = newStatus;
    ordersMap.set(order.orderId, order);
    
    this.repository.recordAudit('Order', order.orderId, { action: 'STATUS_UPDATED', newStatus, performedBy: context.user.userId });
    
    return order;
  }
}
