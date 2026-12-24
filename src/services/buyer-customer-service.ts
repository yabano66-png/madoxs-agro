import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { MarketplaceListing, Order, OrderItem, PaymentIntent } from '../types/entities.ts';
import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto';

export class BuyerCustomerService {
  private repository: MatipRepository;
  private authService: AuthorizationService;
  private webhookSecret: string;

  constructor(repository: MatipRepository, webhookSecret?: string) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
    this.webhookSecret = webhookSecret ?? (process.env.BUYER_PAYMENT_WEBHOOK_SECRET || process.env.MADOX_WEBHOOK_SECRET || '');
  }

  /**
   * Verifies an HMAC-SHA256 signature over the raw webhook payload.
   * Fails closed when no signing secret is configured.
   */
  public verifyWebhookSignature(rawPayload: string, signature?: string): boolean {
    if (!this.webhookSecret || !signature || typeof rawPayload !== 'string') return false;
    const expected = createHmac('sha256', this.webhookSecret).update(rawPayload).digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(String(signature).replace(/^sha256=/, '').trim(), 'utf8');
    return a.length === b.length && timingSafeEqual(a, b);
  }

  // =====================================
  // BUYER DASHBOARD & DISCOVERY
  // =====================================

  public getBuyerDashboard(context: AuthContext) {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'orders', { targetPartyId: context.user.partyId }
    );

    const buyerPartyId = context.organization?.organizationId || context.user.partyId;

    // Fetch orders where buyer is this user/org
    const allOrders = (this.repository as any).orders ? Array.from((this.repository as any).orders.values() as Iterable<Order>) : [];
    const buyerOrders = allOrders.filter(o => o.buyerPartyId === buyerPartyId);

    const pendingOrders = buyerOrders.filter(o => o.status === 'CONFIRMED' || o.status === 'DRAFT' || o.status === 'IN_FULFILMENT');
    const completedOrders = buyerOrders.filter(o => o.status === 'COMPLETED' || o.status === 'DELIVERED');
    
    const totalSpent = completedOrders.reduce((sum, o) => sum + o.totalOrderValue, 0);

    // Fetch marketplace listings (GLOBAL read permission required)
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'marketplace_listings', { targetPartyId: 'GLOBAL' }
    );
    const allListings = (this.repository as any).marketplaceListings ? Array.from((this.repository as any).marketplaceListings.values() as Iterable<MarketplaceListing>) : [];
    const activeListings = allListings
      .filter(l => l.status === 'ACTIVE' && l.availableQuantityMt > 0)
      .map(l => {
        const vendor = this.repository.getParty(l.sellerPartyId);
        const commodity = this.repository.getCommodityMaster(l.commodityCode);
        return {
          ...l,
          vendorName: vendor?.legalName || l.sellerPartyId,
          commodityName: commodity?.commonName || l.commodityCode,
          qualityGrade: (l as any).qualityGrade || 'GRADE_1',
          unit: 'MT'
        };
      });

    return {
      pendingOrdersCount: pendingOrders.length,
      completedOrdersCount: completedOrders.length,
      totalSpent,
      recentOrders: buyerOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5),
      availableListings: activeListings.slice(0, 10) // show top 10 listings
    };
  }

  // =====================================
  // CHECKOUT & ORDER CREATION
  // =====================================

  public checkout(
    listingId: string,
    quantityMt: number,
    context: AuthContext
  ): { order: Order, paymentIntent: PaymentIntent } {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'create', 'orders', { targetPartyId: context.user.partyId }
    );

    const buyerPartyId = context.organization?.organizationId || context.user.partyId;

    // 1. Fetch Authoritative Listing
    const listingsMap = (this.repository as any).marketplaceListings as Map<string, MarketplaceListing> | undefined;
    if (!listingsMap) throw new Error('No listings found.');
    const listing = listingsMap.get(listingId);
    if (!listing) throw new Error('Listing not found.');
    if (listing.status !== 'ACTIVE') throw new Error('Listing is not active.');

    // 2. Validate Inventory / Availability Server-Side
    if (!Number.isFinite(quantityMt) || quantityMt <= 0) throw new Error('Invalid quantity.');
    if (listing.minOrderQuantityMt && quantityMt < listing.minOrderQuantityMt) {
      throw new Error(`Minimum order quantity for this listing is ${listing.minOrderQuantityMt} MT.`);
    }
    if (listing.availableQuantityMt < quantityMt) {
      throw new Error('Insufficient quantity available for this listing.');
    }

    // 3. Recalculate totals
    const totalOrderValue = quantityMt * listing.unitPrice;
    
    // 4. Reserve Inventory (optimistic lock equivalent in this mock)
    listing.availableQuantityMt -= quantityMt;
    if (listing.availableQuantityMt === 0) {
      listing.status = 'FULFILLED';
    }
    listingsMap.set(listing.listingId, listing);

    // 5. Create Order
    const now = new Date().toISOString();
    const order: Order = {
      orderId: `ord_${randomUUID().split('-')[0]}`,
      orderNumber: `ORD-${new Date().getFullYear()}-${Math.floor(Math.random() * 100000).toString().padStart(5, '0')}`,
      orderType: 'MARKETPLACE',
      source: 'MARKETPLACE',
      buyerPartyId,
      sellerPartyId: listing.sellerPartyId,
      subtotal: totalOrderValue,
      deliveryFee: 0,
      platformFee: 0,
      taxAmount: 0,
      discountAmount: 0,
      totalOrderValue,
      currency: listing.currency || 'NGN',
      paymentStatus: 'PENDING',
      fulfillmentStatus: 'UNFULFILLED',
      status: 'DRAFT',
      createdAt: now,
      updatedAt: now
    };

    if (!(this.repository as any).orders) {
      (this.repository as any).orders = new Map<string, Order>();
    }
    (this.repository as any).orders.set(order.orderId, order);

    const orderItem: OrderItem = {
      itemId: `itm_${randomUUID().split('-')[0]}`,
      orderId: order.orderId,
      listingId: listing.listingId,
      sellerPartyId: listing.sellerPartyId,
      commodityCode: listing.commodityCode,
      commodityName: listing.commodityCode,
      lotId: listing.lotId,
      quantityMt,
      quantityKg: quantityMt * 1000,
      unitPrice: listing.unitPrice,
      qualityGrade: 'GRADE_1', // mocked for now, should pull from lot
      subtotalValue: totalOrderValue,
      status: 'RESERVED'
    };
    if (typeof (this.repository as any).saveOrderItems === 'function') {
      (this.repository as any).saveOrderItems(order.orderId, [orderItem]);
    } else {
      if (!(this.repository as any).orderItems) {
        (this.repository as any).orderItems = new Map<string, OrderItem[]>();
      }
      (this.repository as any).orderItems.set(order.orderId, [orderItem]);
    }

    // 6. Create Payment Intent (Simulating Madox Payment Layer)
    const paymentIntent: PaymentIntent = {
      intentId: `pi_${randomUUID().split('-')[0]}`,
      intentReference: `ref_${order.orderId}`,
      payerPartyId: buyerPartyId,
      amount: totalOrderValue,
      currency: listing.currency,
      purpose: 'MARKETPLACE_ORDER',
      status: 'CREATED',
      idempotencyKey: randomUUID(),
      createdAt: new Date().toISOString()
    };
    if (!(this.repository as any).paymentIntents) {
      (this.repository as any).paymentIntents = new Map<string, PaymentIntent>();
    }
    (this.repository as any).paymentIntents.set(paymentIntent.intentId, paymentIntent);

    this.repository.recordAudit('Order', order.orderId, { action: 'CREATED_VIA_CHECKOUT', performedBy: context.user.userId });
    
    return { order, paymentIntent };
  }

  // =====================================
  // PAYMENT WEBHOOK (MOCK)
  // =====================================

  public processPaymentWebhook(
    intentId: string,
    status: 'SUCCEEDED' | 'FAILED',
    rawPayload?: string,
    signature?: string
  ): Order {
    // SECURITY: Only process webhook events carrying a valid HMAC signature over the raw payload.
    if (!this.verifyWebhookSignature(rawPayload ?? '', signature)) {
      throw new Error('Unauthorized webhook: invalid or missing signature.');
    }
    const intentsMap = (this.repository as any).paymentIntents as Map<string, PaymentIntent> | undefined;
    if (!intentsMap) throw new Error('No payment intents found.');
    
    const intent = intentsMap.get(intentId);
    if (!intent) throw new Error('Payment Intent not found.');
    if (intent.status !== 'CREATED' && intent.status !== 'PROCESSING') {
      throw new Error('Payment already processed.');
    }

    intent.status = status;
    intentsMap.set(intent.intentId, intent);

    const orderId = intent.intentReference.replace('ref_', '');
    const ordersMap = (this.repository as any).orders as Map<string, Order>;
    const order = ordersMap.get(orderId);
    if (!order) throw new Error('Order not found for payment.');

    if (status === 'SUCCEEDED') {
      order.status = 'CONFIRMED';
      order.paymentStatus = 'PAID';
    } else {
      order.status = 'CANCELLED';
      order.paymentStatus = 'FAILED';
      // Release inventory lock
      const orderItemsMap = (this.repository as any).orderItems as Map<string, OrderItem | OrderItem[]> | undefined;
      let item: OrderItem | undefined;
      if (orderItemsMap) {
        const direct = orderItemsMap.get(order.orderId);
        if (Array.isArray(direct)) {
          item = direct[0];
        } else {
          for (const val of orderItemsMap.values()) {
            if (Array.isArray(val)) {
              const found = val.find(i => i.orderId === order.orderId);
              if (found) { item = found; break; }
            } else if (val && val.orderId === order.orderId) {
              item = val;
              break;
            }
          }
        }
      }
      if (item) {
        // Find listing to return stock (mocked simple rollback)
        const listingsMap = (this.repository as any).marketplaceListings as Map<string, MarketplaceListing>;
        const listing = Array.from(listingsMap.values()).find(l => l.sellerPartyId === order.sellerPartyId && l.commodityCode === item!.commodityCode);
        if (listing) {
          listing.availableQuantityMt += item.quantityMt;
          if (listing.status === 'FULFILLED') listing.status = 'ACTIVE';
          listingsMap.set(listing.listingId, listing);
        }
      }
    }
    
    ordersMap.set(order.orderId, order);
    this.repository.recordAudit('Order', order.orderId, { action: `PAYMENT_${status}`, system: 'PAYMENT_GATEWAY' });
    
    return order;
  }
}
