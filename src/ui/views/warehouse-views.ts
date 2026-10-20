import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import { renderIcon } from '../icons.ts';

export function renderWarehouseDashboard(data: any, userContext: any): string {
  const kpis = data.kpis || {};
  const warehouse = data.warehouse;
  const warehouses = data.warehouses || (warehouse ? [warehouse] : []);
  const activeSection = data.activeSection || '';
  const positions = data.positions || (data.balances ? data.balances.map((b: any) => ({
    warehouseId: b.warehouseId,
    lotId: b.lotId,
    commodityCode: b.commodityCode,
    onHandKg: b.onHandKg,
    reservedKg: b.reservedKg || 0,
    allocatedKg: b.allocatedKg || 0,
    heldKg: b.heldKg || 0,
    quarantinedKg: b.quarantinedKg || 0,
    availableKg: b.availableKg || 0
  })) : []);

  const dispatches = data.dispatches || [];
  const receivings = data.receivings || [];
  const transfers = data.transfers || [];
  const adjustments = data.adjustments || [];
  const ledgers = data.recentLedgers || data.ledgers || [];

  const totalOnHandMt = kpis.totalOnHandKg ? (kpis.totalOnHandKg / 1000) : positions.reduce((sum: number, b: any) => sum + (b.onHandKg / 1000), 0);
  const totalAvailableMt = kpis.totalAvailableKg ? (kpis.totalAvailableKg / 1000) : positions.reduce((sum: number, b: any) => sum + (b.availableKg / 1000), 0);
  const totalReservedMt = kpis.totalReservedKg ? (kpis.totalReservedKg / 1000) : positions.reduce((sum: number, b: any) => sum + ((b.reservedKg || 0) / 1000), 0);
  const totalHeldMt = kpis.totalHeldKg ? ((kpis.totalHeldKg + (kpis.totalQuarantinedKg || 0)) / 1000) : positions.reduce((sum: number, b: any) => sum + (((b.heldKg || 0) + (b.quarantinedKg || 0)) / 1000), 0);
  const utilizationPct = kpis.utilizationPct ?? (warehouse && warehouse.totalCapacityMt > 0 ? Math.round((totalOnHandMt / warehouse.totalCapacityMt) * 100) : 0);

  const inTransitCount = kpis.inTransitTransferCount ?? transfers.filter((t: any) => t.status === 'IN_TRANSIT').length;
  const defaultWhId = warehouse ? warehouse.warehouseId : 'wh_001';

  const warehouseOptions = warehouses.length > 0
    ? warehouses.map((w: any) => `<option value="${w.warehouseId}">${w.warehouseName} (${w.warehouseId})</option>`).join('')
    : `<option value="wh_001">Madox Central Silo Complex (wh_001)</option><option value="wh_002">Kano Regional Hub (wh_002)</option>`;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading); font-weight: 700;">
              ${warehouse ? warehouse.warehouseName : 'Warehouse Management'}
            </h2>
            ${warehouse ? renderBadge({ label: warehouse.operatingStatus || 'ACTIVE', tone: warehouse.operatingStatus === 'ACTIVE' ? 'success' : 'neutral' }) : ''}
          </div>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
            Authoritative physical custody, storage conditions, batch movements, and immutable inventory truth.
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button type="button" class="mx-btn mx-btn-secondary" onclick="openWhTransferModal()" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('truck', { size: 16 })}
            <span>Inter-Warehouse Transfers (${inTransitCount})</span>
          </button>
          <button type="button" class="mx-btn mx-btn-secondary" onclick="openWhAdjustmentModal()" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('refresh', { size: 16 })}
            <span>Stock Adjustments</span>
          </button>
          <button type="button" class="mx-btn mx-btn-primary" onclick="openWhReceiveModal()" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('plus', { size: 16 })}
            <span>Receive Goods</span>
          </button>
        </div>
      </header>

      <div id="wh-status-banner" role="status" aria-live="polite" style="display: none; padding: 0.875rem 1rem; border-radius: var(--mx-radius-md); font-weight: 500;"></div>

      <!-- KPI METRIC GRID -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Total Physical On-Hand',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-brand-primary); font-weight: 700;">${totalOnHandMt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Authoritative physical weight</span>
          </div>`
        })}
        ${renderCard({
          title: 'Available for Trade/Order',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-semantic-success); font-weight: 700;">${totalAvailableMt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Free uncommitted capacity</span>
          </div>`
        })}
        ${renderCard({
          title: 'Reserved & Allocated',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-semantic-info); font-weight: 700;">${totalReservedMt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Committed to orders</span>
          </div>`
        })}
        ${renderCard({
          title: 'Held & Quarantined',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: ${totalHeldMt > 0 ? 'var(--mx-semantic-danger)' : 'var(--mx-text-muted)'}; font-weight: 700;">${totalHeldMt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Isolated for QA / inspection</span>
          </div>`
        })}
        ${renderCard({
          title: 'Storage Utilization',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: ${utilizationPct > 85 ? 'var(--mx-semantic-danger)' : 'var(--mx-brand-primary)'}; font-weight: 700;">${utilizationPct}%</h3>
            <div style="background: var(--mx-border-light, #e2e8f0); height: 6px; border-radius: 3px; overflow: hidden; margin-top: 0.5rem;">
              <div style="background: ${utilizationPct > 85 ? 'var(--mx-semantic-danger)' : 'var(--mx-semantic-success)'}; width: ${Math.min(100, utilizationPct)}%; height: 100%;"></div>
            </div>
          </div>`
        })}
      </div>

      <!-- INVENTORY BALANCES & POSITIONS -->
      ${renderCard({
        title: 'Authoritative Inventory Positions (Derived from Ledger)',
        content: positions.length === 0 ? '<p style="color: var(--mx-text-muted); padding: 1rem 0;">No active commodity lots stored in this facility. Click "+ Receive Goods" to record physical intake.</p>' : renderTable({
          columns: [
            { key: 'lot', header: 'Lot Identifier' },
            { key: 'commodity', header: 'Commodity' },
            { key: 'onHand', header: 'Physical On-Hand (MT)', align: 'right' },
            { key: 'reserved', header: 'Reserved (MT)', align: 'right' },
            { key: 'held', header: 'Held / Quarantine (MT)', align: 'right' },
            { key: 'available', header: 'Available (MT)', align: 'right' },
            { key: 'status', header: 'Status' }
          ],
          data: positions.map((b: any) => ({
            lot: `<a href="/inventory/lots/${b.lotId}/traceability" style="color: var(--mx-brand-primary); font-family: monospace; text-decoration: underline;">${b.lotId}</a>`,
            commodity: b.commodityCode || 'N/A',
            onHand: (b.onHandKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            reserved: ((b.reservedKg + (b.allocatedKg || 0)) / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            held: (((b.heldKg || 0) + (b.quarantinedKg || 0)) / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            available: (b.availableKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            status: renderBadge({
              label: b.quarantinedKg > 0 ? 'QUARANTINED' : (b.heldKg > 0 ? 'HELD' : (b.availableKg > 0 ? 'AVAILABLE' : 'COMMITTED')),
              tone: b.quarantinedKg > 0 ? 'danger' : (b.heldKg > 0 ? 'warning' : (b.availableKg > 0 ? 'success' : 'neutral'))
            })
          }))
        })
      })}

      <!-- INTER-WAREHOUSE TRANSFERS & STOCK ADJUSTMENTS -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; align-items: start;">
        ${renderCard({
          title: 'Inter-Warehouse Transfers',
          content: transfers.length === 0 ? '<p style="color: var(--mx-text-muted); padding: 1rem 0;">No inter-warehouse transfers recorded.</p>' : renderTable({
            columns: [
              { key: 'id', header: 'Transfer ID' },
              { key: 'route', header: 'Route' },
              { key: 'lot', header: 'Lot / Qty' },
              { key: 'status', header: 'Status' },
              { key: 'action', header: 'Action' }
            ],
            data: transfers.map((t: any) => ({
              id: `<code>${t.transferId}</code>`,
              route: `${t.sourceWarehouseId} &rarr; ${t.destinationWarehouseId}`,
              lot: `${t.lotId} (${(t.quantityKg / 1000).toFixed(2)} MT)`,
              status: renderBadge({ label: t.status, tone: t.status === 'COMPLETED' ? 'success' : 'warning' }),
              action: t.status === 'IN_TRANSIT'
                ? `<button type="button" class="mx-btn mx-btn--primary mx-btn--sm" onclick="handleReceiveTransfer('${t.transferId}', ${t.quantityKg}, this)">Confirm Receipt</button>`
                : `<span style="font-size: 0.8rem; color: var(--mx-text-muted);">Completed</span>`
            }))
          })
        })}

        ${renderCard({
          title: 'Controlled Stock Adjustments',
          content: adjustments.length === 0 ? '<p style="color: var(--mx-text-muted); padding: 1rem 0;">No stock adjustments requested.</p>' : renderTable({
            columns: [
              { key: 'id', header: 'Adj ID' },
              { key: 'lot', header: 'Lot' },
              { key: 'delta', header: 'Delta (Kg)' },
              { key: 'status', header: 'Status' },
              { key: 'action', header: 'Approval' }
            ],
            data: adjustments.map((a: any) => ({
              id: `<code>${a.adjustmentId}</code>`,
              lot: a.lotId,
              delta: `${a.quantityDeltaKg > 0 ? '+' : ''}${a.quantityDeltaKg} kg (${a.category})`,
              status: renderBadge({ label: a.status, tone: a.status === 'APPROVED' ? 'success' : (a.status === 'REJECTED' ? 'danger' : 'warning') }),
              action: a.status === 'PENDING_APPROVAL'
                ? `<div style="display:flex;gap:0.35rem;">
                    <button type="button" class="mx-btn mx-btn--primary mx-btn--sm" onclick="handleAdjustmentDecision('${a.adjustmentId}', 'approve', this)">Approve</button>
                    <button type="button" class="mx-btn mx-btn--secondary mx-btn--sm" onclick="handleAdjustmentDecision('${a.adjustmentId}', 'reject', this)">Reject</button>
                   </div>`
                : `<span style="font-size: 0.8rem; color: var(--mx-text-muted);">${a.status}</span>`
            }))
          })
        })}
      </div>

      <!-- DISPATCH & OUTBOUND OPERATIONS -->
      ${renderCard({
        title: 'Fulfillment & Outbound Dispatches',
        content: dispatches.length === 0 ? '<p style="color: var(--mx-text-muted); padding: 1rem 0;">No dispatch operations recorded.</p>' : renderTable({
          columns: [
            { key: 'id', header: 'Dispatch Ref' },
            { key: 'order', header: 'Order Ref' },
            { key: 'destination', header: 'Destination' },
            { key: 'items', header: 'Items / Lots' },
            { key: 'status', header: 'Status' },
            { key: 'date', header: 'Dispatched Date' }
          ],
          data: dispatches.map((d: any) => ({
            id: d.dispatchId,
            order: d.orderId || '-',
            destination: d.destinationPartyId,
            items: d.items ? `${d.items.length} line(s)` : '1 line',
            status: renderBadge({
              label: d.status,
              tone: d.status === 'DISPATCHED' ? 'success' : (d.status === 'PENDING' ? 'warning' : 'info')
            }),
            date: d.dispatchedAt ? new Date(d.dispatchedAt).toLocaleDateString() : (d.createdAt ? new Date(d.createdAt).toLocaleDateString() : '-')
          }))
        })
      })}

      <!-- IMMUTABLE AUDIT LEDGER -->
      ${renderCard({
        title: 'Authoritative Physical Inventory Ledger (Append-Only SHA-256 Chained)',
        content: ledgers.length === 0 ? '<p style="color: var(--mx-text-muted); padding: 1rem 0;">No movements logged.</p>' : renderTable({
          columns: [
            { key: 'id', header: 'Entry ID' },
            { key: 'lot', header: 'Lot ID' },
            { key: 'type', header: 'Movement Type' },
            { key: 'delta', header: 'Physical Delta (MT)', align: 'right' },
            { key: 'balance', header: 'Running Balance (MT)', align: 'right' },
            { key: 'date', header: 'Timestamp' }
          ],
          data: ledgers.map((l: any) => ({
            id: l.entryId,
            lot: l.lotId,
            type: renderBadge({
              label: l.movementType,
              tone: l.quantityDeltaKg > 0 ? 'success' : (l.quantityDeltaKg < 0 ? 'danger' : 'neutral')
            }),
            delta: (l.quantityDeltaKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
            balance: (l.runningBalanceKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
            date: new Date(l.recordedAt).toLocaleString()
          }))
        })
      })}
    </div>

    <!-- Receive Goods Modal -->
    <div id="wh-receive-modal" style="display: ${activeSection === 'receiving' ? 'flex' : 'none'}; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 540px; width: 100%; padding: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.25rem;">Authoritative Warehouse Goods Receiving</h3>
          <button type="button" class="mx-btn mx-btn--secondary" onclick="closeWhReceiveModal()">Cancel</button>
        </div>
        <form onsubmit="submitWhReceiving(event)" style="display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Warehouse Facility</label>
              <select id="whr-warehouse" class="mx-input" style="width: 100%;" required>${warehouseOptions}</select>
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Commodity Code</label>
              <select id="whr-commodity" class="mx-input" style="width: 100%;" required>
                <option value="MZ_01">Yellow Maize (MZ_01)</option>
                <option value="WH_MZ_01">White Maize (WH_MZ_01)</option>
                <option value="SY_01">Soybean (SY_01)</option>
                <option value="RC_01">Paddy Rice (RC_01)</option>
              </select>
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Lot Identifier</label>
              <input id="whr-lot" type="text" class="mx-input" style="width: 100%;" value="lot_${Date.now().toString().slice(-5)}" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Source Type</label>
              <select id="whr-source-type" class="mx-input" style="width: 100%;" required>
                <option value="FARM_HARVEST">Farm Harvest Intake</option>
                <option value="PROCUREMENT_DELIVERY">Procurement Delivery</option>
                <option value="SUPPLIER_DEPOSIT">Supplier Deposit</option>
              </select>
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.6rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.8rem;">Expected (Kg)</label>
              <input id="whr-expected" type="number" min="1" step="1" class="mx-input" style="width: 100%;" value="10000" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.8rem;">Received (Kg)</label>
              <input id="whr-received" type="number" min="1" step="1" class="mx-input" style="width: 100%;" value="10000" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.8rem;">Accepted (Kg)</label>
              <input id="whr-accepted" type="number" min="1" step="1" class="mx-input" style="width: 100%;" value="10000" required />
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Rejected (Kg)</label>
              <input id="whr-rejected" type="number" min="0" step="1" class="mx-input" style="width: 100%;" value="0" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Quality Disposition</label>
              <select id="whr-quality" class="mx-input" style="width: 100%;">
                <option value="ACCEPTED">Accepted into Available Stock</option>
                <option value="QUARANTINED">Place in Quality Quarantine</option>
              </select>
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeWhReceiveModal()">Cancel</button>
            <button type="submit" id="btn-submit-whr" class="mx-btn mx-btn--primary">Record Physical Intake</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Inter-Warehouse Transfer Modal -->
    <div id="wh-transfer-modal" style="display: ${activeSection === 'transfers' ? 'flex' : 'none'}; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 520px; width: 100%; padding: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.25rem;">Initiate Inter-Warehouse Transfer</h3>
          <button type="button" class="mx-btn mx-btn--secondary" onclick="closeWhTransferModal()">Cancel</button>
        </div>
        <form onsubmit="submitWhTransfer(event)" style="display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Source Warehouse ID</label>
              <input id="wht-source" type="text" class="mx-input" style="width: 100%;" value="${defaultWhId}" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Destination Warehouse ID</label>
              <input id="wht-dest" type="text" class="mx-input" style="width: 100%;" value="wh_002" required />
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Lot Identifier</label>
              <input id="wht-lot" type="text" class="mx-input" style="width: 100%;" value="${positions[0]?.lotId || 'lot_001'}" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Transfer Quantity (Kg)</label>
              <input id="wht-qty" type="number" min="1" step="1" class="mx-input" style="width: 100%;" value="1000" required />
            </div>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Reason / Dispatch Note</label>
            <input id="wht-reason" type="text" class="mx-input" style="width: 100%;" value="Regional stock rebalancing" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeWhTransferModal()">Cancel</button>
            <button type="submit" id="btn-submit-wht" class="mx-btn mx-btn--primary">Dispatch Transfer</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Stock Adjustment Modal -->
    <div id="wh-adj-modal" style="display: ${activeSection === 'adjustments' ? 'flex' : 'none'}; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.6); z-index: 1000; align-items: center; justify-content: center; padding: 1rem;">
      <div style="background: var(--mx-surface); border-radius: var(--mx-radius-md); max-width: 520px; width: 100%; padding: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <h3 style="margin: 0; font-size: 1.25rem;">Request Controlled Stock Adjustment</h3>
          <button type="button" class="mx-btn mx-btn--secondary" onclick="closeWhAdjustmentModal()">Cancel</button>
        </div>
        <form onsubmit="submitWhAdjustment(event)" style="display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Warehouse ID</label>
              <input id="wha-warehouse" type="text" class="mx-input" style="width: 100%;" value="${defaultWhId}" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Lot Identifier</label>
              <input id="wha-lot" type="text" class="mx-input" style="width: 100%;" value="${positions[0]?.lotId || 'lot_001'}" required />
            </div>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem;">
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Quantity Delta (Kg, +/-)</label>
              <input id="wha-delta" type="number" step="1" class="mx-input" style="width: 100%;" placeholder="-250" required />
            </div>
            <div>
              <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Adjustment Category</label>
              <select id="wha-category" class="mx-input" style="width: 100%;" required>
                <option value="MOISTURE_SHRINKAGE">Moisture Shrinkage</option>
                <option value="CYCLE_COUNT_VARIANCE">Cycle Count Variance</option>
                <option value="WEIGHBRIDGE_RECALIBRATION">Weighbridge Recalibration</option>
                <option value="DAMAGE_WRITE_OFF">Damage / Spoilage Write-Off</option>
              </select>
            </div>
          </div>
          <div>
            <label style="display: block; font-weight: 500; margin-bottom: 0.25rem; font-size: 0.85rem;">Mandatory Justification</label>
            <input id="wha-reason" type="text" class="mx-input" style="width: 100%;" placeholder="Verified physical count reconciliation" required />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 0.75rem; margin-top: 0.5rem;">
            <button type="button" class="mx-btn mx-btn--secondary" onclick="closeWhAdjustmentModal()">Cancel</button>
            <button type="submit" id="btn-submit-wha" class="mx-btn mx-btn--primary">Submit for Approval</button>
          </div>
        </form>
      </div>
    </div>

    <script>
      function showWhBanner(msg, isError) {
        var el = document.getElementById('wh-status-banner');
        if (!el) return;
        el.style.display = 'block';
        el.style.background = isError ? '#fef2f2' : '#ecfdf5';
        el.style.color = isError ? '#991b1b' : '#065f46';
        el.style.border = isError ? '1px solid #f87171' : '1px solid #34d399';
        el.innerHTML = msg;
      }

      function openWhReceiveModal() { document.getElementById('wh-receive-modal').style.display = 'flex'; }
      function closeWhReceiveModal() { document.getElementById('wh-receive-modal').style.display = 'none'; }
      function openWhTransferModal() { document.getElementById('wh-transfer-modal').style.display = 'flex'; }
      function closeWhTransferModal() { document.getElementById('wh-transfer-modal').style.display = 'none'; }
      function openWhAdjustmentModal() { document.getElementById('wh-adj-modal').style.display = 'flex'; }
      function closeWhAdjustmentModal() { document.getElementById('wh-adj-modal').style.display = 'none'; }

      async function submitWhReceiving(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-whr');
        btn.disabled = true;
        btn.textContent = 'Recording...';
        try {
          var res = await fetch('/api/v1/warehouses/receiving', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              warehouseId: document.getElementById('whr-warehouse').value,
              lotId: document.getElementById('whr-lot').value.trim(),
              commodityCode: document.getElementById('whr-commodity').value,
              sourceType: document.getElementById('whr-source-type').value,
              sourceReferenceId: 'ref_' + Date.now(),
              ownerPartyId: '${userContext?.partyId || 'pty_org_001'}',
              expectedQuantityKg: parseFloat(document.getElementById('whr-expected').value),
              receivedQuantityKg: parseFloat(document.getElementById('whr-received').value),
              acceptedQuantityKg: parseFloat(document.getElementById('whr-accepted').value),
              rejectedQuantityKg: parseFloat(document.getElementById('whr-rejected').value) || 0,
              qualityStatus: document.getElementById('whr-quality').value,
              idempotencyKey: 'idem_whr_' + Date.now()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to record goods receiving');
          closeWhReceiveModal();
          showWhBanner('Physical intake recorded (' + payload.receiving.receivingId + '). Ledger entry ' + payload.ledger.entryId + ' appended. Reloading...', false);
          setTimeout(function() { window.location.href = '/warehouses'; }, 600);
        } catch (err) {
          showWhBanner(err.message || 'Receiving failed.', true);
          btn.disabled = false;
          btn.textContent = 'Record Physical Intake';
        }
      }

      async function submitWhTransfer(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-wht');
        btn.disabled = true;
        btn.textContent = 'Dispatching...';
        try {
          var res = await fetch('/api/v1/warehouses/transfers/inter-warehouse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sourceWarehouseId: document.getElementById('wht-source').value.trim(),
              destinationWarehouseId: document.getElementById('wht-dest').value.trim(),
              lotId: document.getElementById('wht-lot').value.trim(),
              quantityKg: parseFloat(document.getElementById('wht-qty').value),
              reason: document.getElementById('wht-reason').value.trim()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to initiate transfer');
          closeWhTransferModal();
          showWhBanner('Inter-warehouse transfer ' + payload.transfer.transferId + ' initiated (IN_TRANSIT). Reloading...', false);
          setTimeout(function() { window.location.href = '/warehouses'; }, 600);
        } catch (err) {
          showWhBanner(err.message || 'Transfer failed.', true);
          btn.disabled = false;
          btn.textContent = 'Dispatch Transfer';
        }
      }

      async function handleReceiveTransfer(transferId, expectedKg, btn) {
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/warehouses/transfers/' + encodeURIComponent(transferId) + '/receive', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ receivedQuantityKg: expectedKg })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to receive transfer');
          showWhBanner('Transfer ' + transferId + ' received into destination warehouse ledger. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showWhBanner(err.message || 'Receive transfer failed.', true);
          btn.disabled = false;
        }
      }

      async function submitWhAdjustment(e) {
        e.preventDefault();
        var btn = document.getElementById('btn-submit-wha');
        btn.disabled = true;
        btn.textContent = 'Submitting...';
        try {
          var res = await fetch('/api/v1/warehouses/adjustments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              warehouseId: document.getElementById('wha-warehouse').value.trim(),
              lotId: document.getElementById('wha-lot').value.trim(),
              quantityDeltaKg: parseFloat(document.getElementById('wha-delta').value),
              category: document.getElementById('wha-category').value,
              reason: document.getElementById('wha-reason').value.trim()
            })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to request stock adjustment');
          closeWhAdjustmentModal();
          showWhBanner('Stock adjustment ' + payload.adjustmentId + ' submitted for approval. Reloading...', false);
          setTimeout(function() { window.location.href = '/warehouses'; }, 600);
        } catch (err) {
          showWhBanner(err.message || 'Adjustment request failed.', true);
          btn.disabled = false;
          btn.textContent = 'Submit for Approval';
        }
      }

      async function handleAdjustmentDecision(adjId, action, btn) {
        btn.disabled = true;
        try {
          var res = await fetch('/api/v1/warehouses/adjustments/' + encodeURIComponent(adjId) + '/' + action, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ decisionReason: 'Reviewed and ' + action + 'd via Warehouse Management Console' })
          });
          var payload = await res.json();
          if (!res.ok) throw new Error(payload.error || 'Failed to process adjustment decision');
          showWhBanner('Stock adjustment ' + adjId + ' ' + action + 'd. Reloading...', false);
          setTimeout(function() { window.location.reload(); }, 600);
        } catch (err) {
          showWhBanner(err.message || 'Decision failed.', true);
          btn.disabled = false;
        }
      }
    </script>
  `;

  return renderAppShell({
    title: warehouse ? `${warehouse.warehouseName} — Warehouse Dashboard` : 'Warehouse Management',
    description: 'Authoritative Physical Custody & Inventory Management',
    activeNavId: 'warehouse',
    user: userContext,
    content
  });
}

