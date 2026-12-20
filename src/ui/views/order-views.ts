import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import type {
  Order,
  OrderItem,
  OrderFulfillment,
  OrderTimelineEvent,
  OrderDashboardData,
  OrderStatus,
  OrderPaymentStatus,
  OrderFulfillmentStatus
} from '../../types/entities.ts';

function getOrderStatusTone(status: OrderStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'COMPLETED':
    case 'DELIVERED':
      return 'success';
    case 'IN_FULFILMENT':
    case 'PROCESSING':
    case 'CONFIRMED':
      return 'info';
    case 'PARTIALLY_FULFILLED':
    case 'PENDING_CONFIRMATION':
      return 'warning';
    case 'DISPUTED':
    case 'RETURNED':
    case 'CANCELLED':
      return 'danger';
    case 'DRAFT':
    default:
      return 'neutral';
  }
}

function getPaymentStatusTone(status?: OrderPaymentStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'PAID':
      return 'success';
    case 'AUTHORIZED':
    case 'PARTIALLY_PAID':
      return 'info';
    case 'PENDING':
      return 'warning';
    case 'FAILED':
    case 'REFUNDED':
    case 'PARTIALLY_REFUNDED':
      return 'danger';
    default:
      return 'neutral';
  }
}

function getFulfillmentStatusTone(status?: OrderFulfillmentStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'DELIVERED':
      return 'success';
    case 'DISPATCHED':
    case 'IN_TRANSIT':
      return 'info';
    case 'READY_FOR_DISPATCH':
    case 'ALLOCATED':
    case 'PARTIALLY_DELIVERED':
    case 'PARTIALLY_ALLOCATED':
      return 'warning';
    case 'RETURNED':
    case 'CANCELLED':
      return 'danger';
    case 'UNFULFILLED':
    default:
      return 'neutral';
  }
}

/**
 * Render centralized Orders & Fulfillment Dashboard
 */
export function renderOrderDashboard(data: OrderDashboardData, userContext: any): string {
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <h1 style="margin: 0; font-size: 1.75rem; font-weight: 700; color: var(--mx-text-primary);">Commercial Orders & Fulfillment</h1>
            <span style="font-size: 0.8rem; background: var(--mx-primary-100); color: var(--mx-primary-800); padding: 0.2rem 0.6rem; border-radius: 999px; font-weight: 600;">Module 26</span>
          </div>
          <p style="margin: 0.25rem 0 0; color: var(--mx-text-muted); font-size: 0.95rem;">
            Authoritative order tracking, physical inventory allocation, logistics execution, and Proof of Delivery.
          </p>
        </div>
        <div style="display: flex; gap: 0.75rem;">
          <a href="/#marketplace" class="mx-btn mx-btn-secondary" style="text-decoration: none; padding: 0.5rem 1rem; border-radius: 6px; font-weight: 600;">
            Browse Marketplace
          </a>
        </div>
      </header>

      <!-- KPI Summary Cards -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Total Active Orders',
          value: data.totalOrdersCount.toString(),
          subtitle: `${data.pendingOrdersCount} pending allocation`,
          status: 'info',
          icon: 'shopping-cart'
        })}
        ${renderCard({
          title: 'In Fulfilment / Transit',
          value: data.inFulfilmentOrdersCount.toString(),
          subtitle: 'Dispatched via haulage network',
          status: 'warning',
          icon: 'truck'
        })}
        ${renderCard({
          title: 'Delivered / Completed',
          value: (data.deliveredOrdersCount + data.completedOrdersCount).toString(),
          subtitle: `${data.onTimeDeliveryRatePct}% on-time rate`,
          status: 'success',
          icon: 'check-circle'
        })}
        ${renderCard({
          title: 'Active Disputes',
          value: data.disputedOrdersCount.toString(),
          subtitle: data.disputedOrdersCount === 0 ? 'Zero active disputes' : 'Requires intervention',
          status: data.disputedOrdersCount > 0 ? 'danger' : 'neutral',
          icon: 'alert-triangle'
        })}
        ${renderCard({
          title: 'Gross Order Value (NGN)',
          value: `₦${(data.totalGrossMerchandiseValueNgn / 1000000).toFixed(1)}M`,
          subtitle: `Avg cycle: ${data.averageOrderCycleTimeHours}h`,
          status: 'info',
          icon: 'dollar-sign'
        })}
      </div>

      <!-- Orders Directory Table -->
      <div class="mx-card" style="background: var(--mx-bg-surface); border: 1px solid var(--mx-border-default); border-radius: 8px; padding: 1.25rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem;">
          <h2 style="margin: 0; font-size: 1.15rem; font-weight: 600; color: var(--mx-text-primary);">Order Records & Fulfillments</h2>
          <div style="font-size: 0.85rem; color: var(--mx-text-muted);">
            Showing ${data.recentOrders.length} recent records
          </div>
        </div>

        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem;">
            <thead>
              <tr style="border-bottom: 2px solid var(--mx-border-default); color: var(--mx-text-muted);">
                <th style="padding: 0.75rem;">Order Number</th>
                <th style="padding: 0.75rem;">Date</th>
                <th style="padding: 0.75rem;">Destination</th>
                <th style="padding: 0.75rem;">Total Value</th>
                <th style="padding: 0.75rem;">Payment</th>
                <th style="padding: 0.75rem;">Fulfillment</th>
                <th style="padding: 0.75rem;">Order Status</th>
                <th style="padding: 0.75rem; text-align: right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${data.recentOrders.length === 0 ? `
                <tr>
                  <td colspan="8" style="padding: 2rem; text-align: center; color: var(--mx-text-muted);">
                    No orders found in this workspace.
                  </td>
                </tr>
              ` : data.recentOrders.map(order => `
                <tr style="border-bottom: 1px solid var(--mx-border-light);">
                  <td style="padding: 0.75rem;">
                    <a href="/orders/${order.orderId}" style="color: var(--mx-primary-700); font-weight: 600; font-family: monospace; text-decoration: none;">
                      ${order.orderNumber}
                    </a>
                  </td>
                  <td style="padding: 0.75rem; color: var(--mx-text-muted); font-size: 0.85rem;">
                    ${new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td style="padding: 0.75rem;">
                    ${order.deliveryAddress ? `${order.deliveryAddress.city}, ${order.deliveryAddress.stateProvince}` : 'Standard Receiving'}
                  </td>
                  <td style="padding: 0.75rem; font-weight: 600;">
                    ₦${order.totalOrderValue.toLocaleString()}
                  </td>
                  <td style="padding: 0.75rem;">
                    ${renderBadge({ text: order.paymentStatus || 'PAID', tone: getPaymentStatusTone(order.paymentStatus) })}
                  </td>
                  <td style="padding: 0.75rem;">
                    ${renderBadge({ text: order.fulfillmentStatus || 'UNFULFILLED', tone: getFulfillmentStatusTone(order.fulfillmentStatus) })}
                  </td>
                  <td style="padding: 0.75rem;">
                    ${renderBadge({ text: order.status, tone: getOrderStatusTone(order.status) })}
                  </td>
                  <td style="padding: 0.75rem; text-align: right;">
                    <a href="/orders/${order.orderId}" class="mx-btn mx-btn-sm mx-btn-secondary" style="text-decoration: none; padding: 0.35rem 0.75rem; border-radius: 4px; font-size: 0.85rem;">
                      Details
                    </a>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  return renderAppShell({
    title: 'Commercial Orders & Fulfillment — MATIP',
    activeNavId: 'orders',
    user: userContext,
    content
  });
}

/**
 * Render complete Order Detail & Fulfillment view
 */
export function renderOrderDetailView(
  order: Order,
  items: OrderItem[],
  fulfillments: OrderFulfillment[],
  timeline: OrderTimelineEvent[],
  userContext: any
): string {
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <a href="/orders" style="color: var(--mx-text-muted); text-decoration: none; font-size: 0.9rem;">&larr; Back to Orders</a>
          </div>
          <div style="display: flex; align-items: center; gap: 1rem; margin-top: 0.5rem;">
            <h1 style="margin: 0; font-size: 1.75rem; font-weight: 700; font-family: monospace; color: var(--mx-text-primary);">
              ${order.orderNumber}
            </h1>
            ${renderBadge({ text: order.status, tone: getOrderStatusTone(order.status) })}
            ${renderBadge({ text: `Payment: ${order.paymentStatus || 'PAID'}`, tone: getPaymentStatusTone(order.paymentStatus) })}
            ${renderBadge({ text: `Fulfillment: ${order.fulfillmentStatus || 'UNFULFILLED'}`, tone: getFulfillmentStatusTone(order.fulfillmentStatus) })}
          </div>
          <div style="font-size: 0.85rem; color: var(--mx-text-muted); margin-top: 0.35rem;">
            Created on ${new Date(order.createdAt).toLocaleString()} | Type: ${order.orderType || 'MARKETPLACE'}
            ${order.settlementEligible ? ' | <span style="color: var(--mx-success-700); font-weight: 600;">✓ Settlement Eligible</span>' : ''}
          </div>
        </div>

        <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
          ${order.status === 'CONFIRMED' || order.status === 'PROCESSING' ? `
            <button onclick="if(window.showToast)window.showToast('Picking and packing workflows can be triggered from operational controls.');else console.log('Picking and packing');" class="mx-btn mx-btn-secondary" style="padding: 0.5rem 1rem; border-radius: 6px; font-weight: 600;">
              Fulfill / Pick
            </button>
          ` : ''}
          ${order.status === 'DELIVERED' ? `
            <button onclick="if(window.showToast)window.showToast('Order completion confirms buyer acceptance.');else console.log('Order complete');" class="mx-btn mx-btn-primary" style="padding: 0.5rem 1rem; border-radius: 6px; font-weight: 600;">
              Complete Order
            </button>
          ` : ''}
          ${order.status !== 'CANCELLED' && order.status !== 'COMPLETED' ? `
            <button onclick="if(window.showToast)window.showToast('To open a customer care dispute, select Report Issue.');else console.log('Dispute');" class="mx-btn mx-btn-outline" style="padding: 0.5rem 1rem; border-radius: 6px; font-weight: 600; color: var(--mx-danger-700);">
              Report Dispute
            </button>
          ` : ''}
        </div>
      </div>

      <!-- Main Layout Grid -->
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; align-items: start;">
        
        <!-- Left Column: Items, Pricing & Logistics -->
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
          
          <!-- Order Line Items -->
          <div class="mx-card" style="background: var(--mx-bg-surface); border: 1px solid var(--mx-border-default); border-radius: 8px; padding: 1.25rem;">
            <h2 style="margin: 0 0 1rem; font-size: 1.15rem; font-weight: 600;">Order Items & Allocation</h2>
            <div style="overflow-x: auto;">
              <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem;">
                <thead>
                  <tr style="border-bottom: 2px solid var(--mx-border-default); color: var(--mx-text-muted);">
                    <th style="padding: 0.5rem;">Commodity</th>
                    <th style="padding: 0.5rem;">Grade / Lot</th>
                    <th style="padding: 0.5rem;">Unit Price</th>
                    <th style="padding: 0.5rem;">Qty (MT)</th>
                    <th style="padding: 0.5rem;">Subtotal</th>
                    <th style="padding: 0.5rem; text-align: right;">Allocation</th>
                  </tr>
                </thead>
                <tbody>
                  ${items.map(item => `
                    <tr style="border-bottom: 1px solid var(--mx-border-light);">
                      <td style="padding: 0.75rem 0.5rem;">
                        <strong>${item.commodityName || item.commodityCode}</strong>
                        <div style="font-size: 0.75rem; color: var(--mx-text-muted);">Vendor: ${item.sellerName || item.sellerPartyId}</div>
                      </td>
                      <td style="padding: 0.75rem 0.5rem;">
                        <span style="font-size: 0.8rem; background: var(--mx-bg-subtle); padding: 0.15rem 0.4rem; border-radius: 4px;">${item.qualityGrade}</span>
                        ${item.lotId ? `<div style="font-size: 0.75rem; color: var(--mx-text-muted); font-family: monospace;">${item.lotId}</div>` : ''}
                      </td>
                      <td style="padding: 0.75rem 0.5rem;">₦${item.unitPrice.toLocaleString()}/MT</td>
                      <td style="padding: 0.75rem 0.5rem; font-weight: 600;">${item.quantityMt} MT (${((item.quantityKg || item.quantityMt * 1000)).toLocaleString()} kg)</td>
                      <td style="padding: 0.75rem 0.5rem; font-weight: 600;">₦${item.subtotalValue.toLocaleString()}</td>
                      <td style="padding: 0.75rem 0.5rem; text-align: right;">
                        ${renderBadge({ text: item.status || 'RESERVED', tone: item.status === 'DELIVERED' ? 'success' : 'info' })}
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>

            <!-- Financial Summary -->
            <div style="margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--mx-border-default); display: flex; justify-content: flex-end;">
              <div style="width: 280px; display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.9rem;">
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--mx-text-muted);">Subtotal:</span>
                  <span>₦${(order.subtotal || order.totalOrderValue).toLocaleString()}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--mx-text-muted);">Logistics & Freight:</span>
                  <span>₦${(order.deliveryFee || 0).toLocaleString()}</span>
                </div>
                <div style="display: flex; justify-content: space-between;">
                  <span style="color: var(--mx-text-muted);">Platform Service Fee:</span>
                  <span>₦${(order.platformFee || 0).toLocaleString()}</span>
                </div>
                ${order.discountAmount ? `
                  <div style="display: flex; justify-content: space-between; color: var(--mx-success-700);">
                    <span>Discount:</span>
                    <span>-₦${order.discountAmount.toLocaleString()}</span>
                  </div>
                ` : ''}
                <div style="display: flex; justify-content: space-between; font-weight: 700; font-size: 1.1rem; border-top: 2px solid var(--mx-border-default); padding-top: 0.5rem;">
                  <span>Total Order:</span>
                  <span style="color: var(--mx-primary-800);">₦${order.totalOrderValue.toLocaleString()} ${order.currency}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Logistics & Shipments Section -->
          <div class="mx-card" style="background: var(--mx-bg-surface); border: 1px solid var(--mx-border-default); border-radius: 8px; padding: 1.25rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
              <h2 style="margin: 0; font-size: 1.15rem; font-weight: 600;">Haulage & Shipments</h2>
              <span style="font-size: 0.85rem; color: var(--mx-text-muted);">Module 25 Logistics Engine</span>
            </div>

            ${fulfillments.length === 0 ? `
              <div style="padding: 1.5rem; text-align: center; color: var(--mx-text-muted); background: var(--mx-bg-subtle); border-radius: 6px;">
                No shipment booked yet. Inventory allocated and awaiting carrier assignment.
              </div>
            ` : fulfillments.map(f => `
              <div style="border: 1px solid var(--mx-border-light); border-radius: 6px; padding: 1rem; margin-bottom: 0.75rem; background: var(--mx-bg-subtle);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                  <div>
                    <span style="font-weight: 600; font-family: monospace;">Waybill: ${f.waybillNumber || 'Pending'}</span>
                    <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Carrier: ${f.carrierName || 'Assigned Transporter'}</div>
                  </div>
                  <div>
                    ${renderBadge({ text: f.status, tone: getFulfillmentStatusTone(f.status) })}
                    ${f.shipmentId ? `<a href="/logistics/shipments/${f.shipmentId}" class="mx-btn mx-btn-sm mx-btn-secondary" style="margin-left: 0.5rem; text-decoration: none; font-size: 0.8rem; padding: 0.25rem 0.5rem;">Track Waybill</a>` : ''}
                  </div>
                </div>
                <div style="font-size: 0.85rem; color: var(--mx-text-secondary); display: flex; gap: 1.5rem;">
                  ${f.dispatchedAt ? `<span>Dispatched: ${new Date(f.dispatchedAt).toLocaleString()}</span>` : ''}
                  ${f.deliveredAt ? `<span>Delivered: ${new Date(f.deliveredAt).toLocaleString()}</span>` : ''}
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Delivery Address & Recipient Card -->
          <div class="mx-card" style="background: var(--mx-bg-surface); border: 1px solid var(--mx-border-default); border-radius: 8px; padding: 1.25rem;">
            <h2 style="margin: 0 0 0.75rem; font-size: 1.15rem; font-weight: 600;">Delivery Destination & Recipient</h2>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; font-size: 0.9rem;">
              <div>
                <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Recipient Contact</div>
                <div style="font-weight: 600; margin-top: 0.2rem;">${order.deliveryAddress?.recipientName || 'Authorized Receiver'}</div>
                <div style="color: var(--mx-text-secondary);">${order.deliveryAddress?.recipientPhone || '+234 800 000 0000'}</div>
                ${order.deliveryAddress?.recipientEmail ? `<div style="color: var(--mx-text-muted); font-size: 0.85rem;">${order.deliveryAddress.recipientEmail}</div>` : ''}
              </div>
              <div>
                <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Physical Location</div>
                <div style="margin-top: 0.2rem;">${order.deliveryAddress?.deliveryAddress || 'Central Terminal'}</div>
                <div style="font-weight: 600;">${order.deliveryAddress?.city}, ${order.deliveryAddress?.stateProvince} (${order.deliveryAddress?.country || 'NGA'})</div>
                ${order.deliveryAddress?.deliveryInstructions ? `<div style="font-size: 0.8rem; color: var(--mx-warning-800); margin-top: 0.25rem;">Note: ${order.deliveryAddress.deliveryInstructions}</div>` : ''}
              </div>
            </div>
          </div>
        </div>

        <!-- Right Column: Audit Timeline -->
        <div style="display: flex; flex-direction: column; gap: 1.5rem;">
          <div class="mx-card" style="background: var(--mx-bg-surface); border: 1px solid var(--mx-border-default); border-radius: 8px; padding: 1.25rem;">
            <h2 style="margin: 0 0 1rem; font-size: 1.15rem; font-weight: 600;">Fulfillment Timeline</h2>
            
            <div style="display: flex; flex-direction: column; gap: 1.25rem; position: relative; padding-left: 0.5rem;">
              ${timeline.length === 0 ? `
                <div style="color: var(--mx-text-muted); font-size: 0.85rem;">No timeline events recorded yet.</div>
              ` : timeline.map((evt, idx) => `
                <div style="display: flex; gap: 0.75rem; align-items: flex-start; position: relative;">
                  <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--mx-primary-600); margin-top: 0.35rem; flex-shrink: 0;"></div>
                  <div>
                    <div style="font-weight: 600; font-size: 0.9rem; color: var(--mx-text-primary);">${evt.title}</div>
                    <div style="font-size: 0.85rem; color: var(--mx-text-muted); margin-top: 0.15rem;">${evt.description}</div>
                    <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">
                      ${new Date(evt.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

      </div>
    </div>
  `;

  return renderAppShell({
    title: `Order ${order.orderNumber} — MATIP`,
    activeNavId: 'orders',
    user: userContext,
    content
  });
}

/**
 * Render dedicated Vendor Fulfillment Workspace
 */
export function renderVendorOrderWorkspace(orders: Order[], userContext: any): string {
  const pendingCount = orders.filter(o => o.status === 'CONFIRMED' || o.status === 'PROCESSING').length;
  const inTransitCount = orders.filter(o => o.status === 'IN_FULFILMENT').length;
  const deliveredCount = orders.filter(o => o.status === 'DELIVERED' || o.status === 'COMPLETED').length;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header>
        <h1 style="margin: 0; font-size: 1.75rem; font-weight: 700;">Vendor Fulfillment Workspace</h1>
        <p style="margin: 0.25rem 0 0; color: var(--mx-text-muted);">
          Manage sales orders, prepare dispatches, and coordinate haulage pickups.
        </p>
      </header>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Pending Dispatch',
          value: pendingCount.toString(),
          subtitle: 'Awaiting packing & loading',
          status: 'warning',
          icon: 'clock'
        })}
        ${renderCard({
          title: 'Goods In Transit',
          value: inTransitCount.toString(),
          subtitle: 'Active on haulage corridors',
          status: 'info',
          icon: 'truck'
        })}
        ${renderCard({
          title: 'Completed Deliveries',
          value: deliveredCount.toString(),
          subtitle: 'Proof of Delivery verified',
          status: 'success',
          icon: 'check-circle'
        })}
      </div>

      <div class="mx-card" style="background: var(--mx-bg-surface); border: 1px solid var(--mx-border-default); border-radius: 8px; padding: 1.25rem;">
        <h2 style="margin: 0 0 1rem; font-size: 1.15rem; font-weight: 600;">Fulfillment Queue</h2>
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 0.9rem;">
            <thead>
              <tr style="border-bottom: 2px solid var(--mx-border-default); color: var(--mx-text-muted);">
                <th style="padding: 0.75rem;">Order Number</th>
                <th style="padding: 0.75rem;">Date</th>
                <th style="padding: 0.75rem;">Delivery Destination</th>
                <th style="padding: 0.75rem;">Order Value</th>
                <th style="padding: 0.75rem;">Fulfillment State</th>
                <th style="padding: 0.75rem; text-align: right;">Action</th>
              </tr>
            </thead>
            <tbody>
              ${orders.map(o => `
                <tr style="border-bottom: 1px solid var(--mx-border-light);">
                  <td style="padding: 0.75rem; font-family: monospace; font-weight: 600;">${o.orderNumber}</td>
                  <td style="padding: 0.75rem; color: var(--mx-text-muted);">${new Date(o.createdAt).toLocaleDateString()}</td>
                  <td style="padding: 0.75rem;">${o.deliveryAddress ? `${o.deliveryAddress.city}, ${o.deliveryAddress.stateProvince}` : 'Direct'}</td>
                  <td style="padding: 0.75rem; font-weight: 600;">₦${o.totalOrderValue.toLocaleString()}</td>
                  <td style="padding: 0.75rem;">
                    ${renderBadge({ text: o.fulfillmentStatus || 'UNFULFILLED', tone: getFulfillmentStatusTone(o.fulfillmentStatus) })}
                  </td>
                  <td style="padding: 0.75rem; text-align: right;">
                    <a href="/orders/${o.orderId}" class="mx-btn mx-btn-sm mx-btn-secondary" style="text-decoration: none; padding: 0.35rem 0.75rem; border-radius: 4px;">
                      Process
                    </a>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  return renderAppShell({
    title: 'Vendor Fulfillment — MATIP',
    activeNavId: 'orders',
    user: userContext,
    content
  });
}
