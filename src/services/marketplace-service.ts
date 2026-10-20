import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { MarketplaceListing, Order, OrderItem, PaymentIntent, Cart, CartItem, InventoryBalance } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';
import { WarehouseService } from './warehouse-service.ts';

export class MarketplaceService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // MARKETPLACE DISCOVERY & SEARCH
  // =====================================

  public searchListings(
    context: AuthContext,
    filters: {
      commodityCode?: string;
      vendorPartyId?: string;
      minPrice?: number;
      maxPrice?: number;
      stateProvince?: string;
      searchQuery?: string;
      sortBy?: 'newest' | 'price_asc' | 'price_desc' | 'qty_desc';
    } = {}
  ) {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'marketplace_listings', { targetPartyId: 'GLOBAL' }
    );

    const allListings = (this.repository as any).marketplaceListings ? Array.from((this.repository as any).marketplaceListings.values() as Iterable<MarketplaceListing>) : [];
    
    let activeListings = allListings.filter(l => l.status === 'ACTIVE' && l.availableQuantityMt > 0);

    if (filters.commodityCode) {
      activeListings = activeListings.filter(l => l.commodityCode.toUpperCase() === filters.commodityCode!.toUpperCase());
    }
    if (filters.vendorPartyId) {
      activeListings = activeListings.filter(l => l.sellerPartyId === filters.vendorPartyId);
    }
    if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) {
      activeListings = activeListings.filter(l => l.unitPrice >= filters.minPrice!);
    }
    if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
      activeListings = activeListings.filter(l => l.unitPrice <= filters.maxPrice!);
    }
    if (filters.stateProvince && filters.stateProvince.trim().length > 0) {
      const targetState = filters.stateProvince.trim().toLowerCase();
      activeListings = activeListings.filter(l => (l.stateProvince || '').toLowerCase().includes(targetState));
    }
    if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
      const q = filters.searchQuery.trim().toLowerCase();
      activeListings = activeListings.filter(l => {
        const vendor = this.repository.getParty(l.sellerPartyId);
        const commodity = this.repository.getCommodityMaster(l.commodityCode);
        return (
          l.commodityCode.toLowerCase().includes(q) ||
          (commodity?.commonName || '').toLowerCase().includes(q) ||
          (l.stateProvince || '').toLowerCase().includes(q) ||
          (l.listingType || '').toLowerCase().includes(q) ||
          (vendor?.legalName || l.sellerPartyId || '').toLowerCase().includes(q)
        );
      });
    }

    const sortBy = filters.sortBy || 'newest';
    if (sortBy === 'price_asc') {
      activeListings.sort((a, b) => a.unitPrice - b.unitPrice);
    } else if (sortBy === 'price_desc') {
      activeListings.sort((a, b) => b.unitPrice - a.unitPrice);
    } else if (sortBy === 'qty_desc') {
      activeListings.sort((a, b) => b.availableQuantityMt - a.availableQuantityMt);
    } else {
      activeListings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return activeListings.map(l => {
      const vendor = this.repository.getParty(l.sellerPartyId);
      const commodity = this.repository.getCommodityMaster(l.commodityCode);
      const lot = l.lotId ? this.repository.getCommodityLot(l.lotId) : undefined;
      return {
        ...l,
        vendorName: vendor?.legalName || l.sellerPartyId,
        commodityName: commodity?.commonName || l.commodityCode,
        qualityGrade: (l as any).qualityGrade || lot?.qualityGrade || 'GRADE_1',
        unit: 'MT'
      };
    });
  }

  // =====================================
  // CART MANAGEMENT
  // =====================================

  public getCart(context: AuthContext): Cart {
    const buyerPartyId = context.organization?.organizationId || context.user.partyId;
    let cartsMap = (this.repository as any).carts as Map<string, Cart>;
    if (!cartsMap) {
      cartsMap = new Map<string, Cart>();
      (this.repository as any).carts = cartsMap;
    }

    let cart = cartsMap.get(buyerPartyId);
    if (!cart) {
      cart = {
        cartId: `crt_${buyerPartyId}`,
        buyerPartyId,
        items: [],
        updatedAt: new Date().toISOString()
      };
      cartsMap.set(buyerPartyId, cart);
    }
    return cart;
  }

  public addToCart(context: AuthContext, listingId: string, quantityMt: number): Cart {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'orders', { targetPartyId: context.user.partyId } // Requires ability to buy/order
    );

    if (!Number.isFinite(quantityMt) || quantityMt <= 0) throw new Error('Quantity must be greater than zero.');

    const listingsMap = (this.repository as any).marketplaceListings as Map<string, MarketplaceListing> | undefined;
    if (!listingsMap) throw new Error('No listings available.');
    
    const listing = listingsMap.get(listingId);
    if (!listing) throw new Error('Listing not found.');
    if (listing.status !== 'ACTIVE') throw new Error('Listing is not active.');
    if (listing.minOrderQuantityMt && quantityMt < listing.minOrderQuantityMt) {
      throw new Error(`Minimum order quantity for this listing is ${listing.minOrderQuantityMt} MT.`);
    }
    if (listing.availableQuantityMt < quantityMt) throw new Error('Insufficient quantity available.');

    const cart = this.getCart(context);
    
    const existingItem = cart.items.find(i => i.listingId === listingId);
    if (existingItem) {
      if (listing.availableQuantityMt < (existingItem.quantityMt + quantityMt)) {
        throw new Error('Total requested quantity exceeds available stock.');
      }
      existingItem.quantityMt += quantityMt;
    } else {
      cart.items.push({
        itemId: `ci_${randomUUID().split('-')[0]}`,
        listingId,
        quantityMt
      });
    }
    
    cart.updatedAt = new Date().toISOString();
    return cart;
  }

  public removeFromCart(context: AuthContext, itemIdOrListingId: string): Cart {
    const cart = this.getCart(context);
    cart.items = cart.items.filter(i => i.itemId !== itemIdOrListingId && i.listingId !== itemIdOrListingId);
    cart.updatedAt = new Date().toISOString();
    return cart;
  }

  public clearCart(context: AuthContext): void {
    const buyerPartyId = context.organization?.organizationId || context.user.partyId;
    const cartsMap = (this.repository as any).carts as Map<string, Cart>;
    if (cartsMap && cartsMap.has(buyerPartyId)) {
      const cart = cartsMap.get(buyerPartyId)!;
      cart.items = [];
      cart.updatedAt = new Date().toISOString();
    }
  }

  // =====================================
  // MULTI-VENDOR CHECKOUT
  // =====================================

  public checkoutCart(context: AuthContext): { orders: Order[], paymentIntents: PaymentIntent[] } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'orders', { targetPartyId: context.user.partyId }
    );

    const buyerPartyId = context.organization?.organizationId || context.user.partyId;
    const cart = this.getCart(context);
    
    if (cart.items.length === 0) throw new Error('Cart is empty.');

    const listingsMap = (this.repository as any).marketplaceListings as Map<string, MarketplaceListing>;
    
    // Group items by vendor
    const itemsByVendor = new Map<string, CartItem[]>();
    for (const item of cart.items) {
      const listing = listingsMap.get(item.listingId);
      if (!listing) throw new Error(`Listing ${item.listingId} not found.`);
      if (listing.status !== 'ACTIVE') throw new Error(`Listing for commodity ${listing.commodityCode} is no longer active.`);
      if (listing.availableQuantityMt < item.quantityMt) throw new Error(`Insufficient stock for commodity ${listing.commodityCode}.`);
      
      const vendorItems = itemsByVendor.get(listing.sellerPartyId) || [];
      vendorItems.push(item);
      itemsByVendor.set(listing.sellerPartyId, vendorItems);
    }

    const createdOrders: Order[] = [];
    const createdPaymentIntents: PaymentIntent[] = [];

    // Create 1 order per vendor to preserve separate fulfillment and settlement
    for (const [vendorId, items] of itemsByVendor.entries()) {
      const orderId = `ord_${randomUUID().split('-')[0]}`;
      let vendorOrderTotal = 0;
      const orderItems: OrderItem[] = [];
      let currency = '';

      for (const item of items) {
        const listing = listingsMap.get(item.listingId)!;
        
        // 1. Recalculate server-side
        const lineTotal = item.quantityMt * listing.unitPrice;
        vendorOrderTotal += lineTotal;
        currency = listing.currency; // Assuming same currency per vendor for simplicity

        // 2. Reduce inventory lock
        // Instead of maintaining duplicate stock, rely on authoritative warehouse reservation
        const warehouseService = new WarehouseService(this.repository);
        if (listing.lotId) {
           const balances = Array.from(((this.repository as any).inventoryBalances as Map<string, InventoryBalance>)?.values() || []);
           const positions = this.repository.listInventoryPositions ? this.repository.listInventoryPositions() : [];
           const bal = balances.find(b => b.lotId === listing.lotId) || positions.find(p => p.lotId === listing.lotId);
           if (!bal) throw new Error(`Inventory balance not found for lot ${listing.lotId}`);
           
           // Reserve physical stock
           warehouseService.reserveForOrder(
             context,
             orderId,
             bal.warehouseId,
             listing.lotId,
             listing.commodityCode,
             item.quantityMt * 1000 // Convert MT to Kg
           );
        }
        
        listing.availableQuantityMt -= item.quantityMt; // Still reduce the marketplace "offer cap"
        if (listing.availableQuantityMt <= 0) listing.status = 'FULFILLED';
        listingsMap.set(listing.listingId, listing);

        orderItems.push({
          itemId: `itm_${randomUUID().split('-')[0]}`,
          orderId,
          commodityCode: listing.commodityCode,
          lotId: listing.lotId,
          quantityMt: item.quantityMt,
          unitPrice: listing.unitPrice,
          qualityGrade: (listing as any).qualityGrade || 'GRADE_1',
          subtotalValue: lineTotal
        });
      }

      // 3. Create Order for Vendor
      const order: Order = {
        orderId,
        orderNumber: `ORD-${new Date().getFullYear()}-${Math.floor(Math.random() * 100000).toString().padStart(5, '0')}`,
        buyerPartyId,
        sellerPartyId: vendorId,
        totalOrderValue: vendorOrderTotal,
        currency,
        status: 'DRAFT',
        createdAt: new Date().toISOString()
      };

      if (!(this.repository as any).orders) (this.repository as any).orders = new Map<string, Order>();
      (this.repository as any).orders.set(order.orderId, order);

      // Link and save items
      if (!(this.repository as any).orderItems) (this.repository as any).orderItems = new Map<string, OrderItem>();
      for (const oi of orderItems) {
        oi.orderId = order.orderId;
        (this.repository as any).orderItems.set(oi.itemId, oi);
      }

      // 4. Create Payment Intent
      const paymentIntent: PaymentIntent = {
        intentId: `pi_${randomUUID().split('-')[0]}`,
        intentReference: `ref_${order.orderId}`,
        payerPartyId: buyerPartyId,
        amount: vendorOrderTotal,
        currency,
        purpose: 'MARKETPLACE_ORDER',
        status: 'CREATED',
        idempotencyKey: randomUUID(),
        createdAt: new Date().toISOString()
      };

      if (!(this.repository as any).paymentIntents) (this.repository as any).paymentIntents = new Map<string, PaymentIntent>();
      (this.repository as any).paymentIntents.set(paymentIntent.intentId, paymentIntent);

      this.repository.recordAudit('Order', order.orderId, { action: 'CREATED_VIA_MARKETPLACE_CHECKOUT', performedBy: context.user.userId });
      
      createdOrders.push(order);
      createdPaymentIntents.push(paymentIntent);
    }

    // Clear cart upon successful multi-vendor checkout
    this.clearCart(context);

    return { orders: createdOrders, paymentIntents: createdPaymentIntents };
  }
}
