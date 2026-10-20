import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import { renderIcon } from '../icons.ts';
import type { InventoryDashboardData, LotTraceabilityRecord } from '../../types/entities.ts';

export function renderInventoryDashboard(data: InventoryDashboardData, userContext: any): string {
  const aging = data.agingSummary || { buckets: [], averageAgeDays: 0 };
  const positions = data.positions || [];
  const commodities = data.commodityBreakdown || [];
  const recentMovements = data.recentMovements || [];

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading); font-weight: 700;">
              Centralized Physical Inventory
            </h2>
            ${renderBadge({ label: 'AUTHORITATIVE SINGLE TRUTH', tone: 'success' })}
          </div>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
            Authoritative transactional inventory position across all warehouses, lots, and custodians.
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button class="mx-btn mx-btn-secondary" onclick="window.location.href='/warehouses'" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('warehouse', { size: 16 })}
            <span>Warehouses</span>
          </button>
          <button class="mx-btn mx-btn-secondary" onclick="window.location.href='/api/v1/inventory/valuation'" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('file-text', { size: 16 })}
            <span>Valuation Report</span>
          </button>
          <button class="mx-btn mx-btn-secondary" onclick="window.location.href='/api/v1/inventory/aging'" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('download', { size: 16 })}
            <span>Aging Schedule</span>
          </button>
        </div>
      </header>

      <!-- TOP METRIC KPI GRID -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Total Physical On-Hand',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-brand-primary); font-weight: 700;">${(data.totalOnHandMt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">${(data.totalOnHandKg || 0).toLocaleString()} kg physical truth</span>
          </div>`
        })}
        ${renderCard({
          title: 'Authoritative Available',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-semantic-success); font-weight: 700;">${(data.totalAvailableMt || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Free uncommitted capacity</span>
          </div>`
        })}
        ${renderCard({
          title: 'Reserved & Allocated',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-semantic-info); font-weight: 700;">${((data.totalReservedKg + data.totalAllocatedKg) / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Order & procurement commitments</span>
          </div>`
        })}
        ${renderCard({
          title: 'Held, Quarantined & Damaged',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: ${(data.totalHeldKg + data.totalQuarantinedKg + data.totalDamagedKg) > 0 ? 'var(--mx-semantic-danger)' : 'var(--mx-text-muted)'}; font-weight: 700;">${((data.totalHeldKg + data.totalQuarantinedKg + data.totalDamagedKg) / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} MT</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Isolated from trade availability</span>
          </div>`
        })}
        ${renderCard({
          title: 'Inventory Valuation',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 1.75rem; margin: 0; color: var(--mx-brand-primary); font-weight: 700;">₦${(data.totalValuationNgn || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">${data.activeLotCount || 0} active lots across ${data.activeWarehouseCount || 0} facilities</span>
          </div>`
        })}
      </div>

      <!-- COMMODITY BREAKDOWN & AGING SUMMARY -->
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem;">
        ${renderCard({
          title: 'authoritative Stock by Commodity',
          content: renderTable({
            columns: [
              { key: 'commodity', label: 'Commodity' },
              { key: 'onHand', label: 'On-Hand (MT)', align: 'right' },
              { key: 'available', label: 'Available (MT)', align: 'right' },
              { key: 'reserved', label: 'Reserved (MT)', align: 'right' },
              { key: 'valuation', label: 'Valuation (NGN)', align: 'right' },
              { key: 'lots', label: 'Lots', align: 'center' }
            ],
            data: commodities.map(c => ({
              commodity: `<strong>${c.commodityCode}</strong>`,
              onHand: (c.onHandKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
              available: `<span style="color: var(--mx-semantic-success); font-weight: 600;">${(c.availableKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>`,
              reserved: (c.reservedKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
              valuation: `₦${c.valuationNgn.toLocaleString()}`,
              lots: `<span class="mx-badge mx-badge--neutral">${c.lotCount}</span>`
            }))
          })
        })}

        ${renderCard({
          title: 'Stock Aging Profile',
          content: `
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 0.5rem; border-bottom: 1px solid var(--mx-border-light);">
                <span style="color: var(--mx-text-muted); font-size: 0.875rem;">Weighted Average Age:</span>
                <strong style="color: var(--mx-text-heading); font-size: 1.1rem;">${aging.averageAgeDays || 0} Days</strong>
              </div>
              ${aging.buckets.map(b => `
                <div style="display: flex; flex-direction: column; gap: 0.25rem;">
                  <div style="display: flex; justify-content: space-between; font-size: 0.85rem;">
                    <span>${b.bucket.replace(/_/g, ' ')} (${b.lotCount} lots)</span>
                    <strong>${b.quantityMt} MT (${b.percentage}%)</strong>
                  </div>
                  <div style="background: var(--mx-border-light, #e2e8f0); height: 6px; border-radius: 3px; overflow: hidden;">
                    <div style="background: ${b.bucket === 'OVER_90_DAYS' ? 'var(--mx-semantic-danger)' : (b.bucket === '61_90_DAYS' ? 'var(--mx-semantic-warning)' : 'var(--mx-brand-primary)')}; width: ${Math.min(100, b.percentage)}%; height: 100%;"></div>
                  </div>
                </div>
              `).join('')}
            </div>
          `
        })}
      </div>

      <!-- ACTIVE INVENTORY POSITIONS -->
      ${renderCard({
        title: 'Authoritative Inventory Positions (Warehouse & Lot Level)',
        content: renderTable({
          columns: [
            { key: 'warehouse', label: 'Warehouse' },
            { key: 'lot', label: 'Lot ID' },
            { key: 'commodity', label: 'Commodity' },
            { key: 'bin', label: 'Bin' },
            { key: 'onHand', label: 'On-Hand (MT)', align: 'right' },
            { key: 'available', label: 'Available (MT)', align: 'right' },
            { key: 'reserved', label: 'Reserved (MT)', align: 'right' },
            { key: 'isolated', label: 'Isolated (MT)', align: 'right' },
            { key: 'actions', label: 'Traceability', align: 'center' }
          ],
          data: positions.map(p => {
            const isolatedKg = p.heldKg + p.quarantinedKg + (p.damagedKg || 0);
            return {
              warehouse: p.warehouseId,
              lot: `<code>${p.lotId}</code>`,
              commodity: p.commodityCode || 'GENERIC',
              bin: p.storageBinId || '—',
              onHand: (p.onHandKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
              available: `<strong style="color: var(--mx-semantic-success);">${(p.availableKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</strong>`,
              reserved: ((p.reservedKg + p.allocatedKg) / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
              isolated: isolatedKg > 0 ? `<span style="color: var(--mx-semantic-danger);">${(isolatedKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</span>` : '0.000',
              actions: `<a href="/api/v1/inventory/traceability/${p.lotId}" class="mx-btn mx-btn--small mx-btn--secondary" target="_blank">Trace Lot</a>`
            };
          })
        })
      })}

      <!-- RECENT AUTHORITATIVE LEDGER MOVEMENTS -->
      ${renderCard({
        title: 'Recent Authoritative Inventory Movements (Immutable Ledger)',
        content: renderTable({
          columns: [
            { key: 'entryId', label: 'Entry ID' },
            { key: 'warehouse', label: 'Warehouse' },
            { key: 'lot', label: 'Lot ID' },
            { key: 'type', label: 'Movement' },
            { key: 'delta', label: 'Quantity Delta (MT)', align: 'right' },
            { key: 'balance', label: 'Running Balance (MT)', align: 'right' },
            { key: 'reason', label: 'Audit Reason / Reference' },
            { key: 'date', label: 'Recorded At' }
          ],
          data: recentMovements.map(m => ({
            entryId: `<code>${m.entryId}</code>`,
            warehouse: m.warehouseId,
            lot: `<code>${m.lotId}</code>`,
            type: renderBadge({
              label: m.movementType,
              tone: m.quantityDeltaKg > 0 ? 'success' : (m.quantityDeltaKg < 0 ? 'danger' : 'neutral')
            }),
            delta: (m.quantityDeltaKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
            balance: (m.runningBalanceKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
            reason: m.reason || m.referenceType || '—',
            date: new Date(m.recordedAt).toLocaleString()
          }))
        })
      })}
    </div>
  `;

  return renderAppShell({
    title: 'Centralized Physical Inventory — MATIP',
    description: 'Authoritative physical inventory, multi-facility stock, lot traceability, and aging ledger',
    activeNavId: 'inventory',
    user: userContext,
    content
  });
}

export function renderLotTraceabilityView(record: LotTraceabilityRecord, userContext: any): string {
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading); font-weight: 700;">
              Lot Provenance & Traceability: ${record.lotCode || record.lotId}
            </h2>
            ${renderBadge({ label: record.commodityCode, tone: 'primary' })}
          </div>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
            End-to-end farm-to-warehouse lineage, intake weight tickets, current positions, and immutable ledger audit trail.
          </p>
        </div>
        <div>
          <button class="mx-btn mx-btn--secondary" onclick="window.location.href='/inventory'">Back to Inventory</button>
        </div>
      </header>

      <!-- PROVENANCE SUMMARY -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Origin Farm',
          content: `<div>
            <strong>${record.originFarm?.farmName || 'Direct Field Aggregation'}</strong><br/>
            <span style="font-size: 0.85rem; color: var(--mx-text-muted);">
              ${record.originFarm?.lga ? `${record.originFarm.lga}, ` : ''}${record.originFarm?.state || 'Verified Zone'}
            </span>
          </div>`
        })}
        ${renderCard({
          title: 'Producer / Aggregator',
          content: `<div>
            <strong>${record.producerParty?.legalName || 'Registered Producer'}</strong><br/>
            <span style="font-size: 0.85rem; color: var(--mx-text-muted);">
              Party ID: <code>${record.producerParty?.partyId || '—'}</code>
            </span>
          </div>`
        })}
        ${renderCard({
          title: 'Harvest & Intake Date',
          content: `<div>
            <strong>${record.harvestDate ? new Date(record.harvestDate).toLocaleDateString() : 'Recorded Intake'}</strong><br/>
            <span style="font-size: 0.85rem; color: var(--mx-text-muted);">
              ${record.intakeTickets.length} scale ticket(s) recorded
            </span>
          </div>`
        })}
      </div>

      <!-- CURRENT WAREHOUSE POSITIONS -->
      ${renderCard({
        title: 'Current Physical Custody Positions',
        content: renderTable({
          columns: [
            { key: 'warehouse', label: 'Facility' },
            { key: 'bin', label: 'Bin' },
            { key: 'onHand', label: 'On-Hand (MT)', align: 'right' },
            { key: 'available', label: 'Available (MT)', align: 'right' }
          ],
          data: record.currentPositions.map(p => ({
            warehouse: p.warehouseName || p.warehouseId,
            bin: p.binId || 'Default Floor',
            onHand: (p.onHandKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
            available: `<strong style="color: var(--mx-semantic-success);">${(p.availableKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</strong>`
          }))
        })
      })}

      <!-- IMMUTABLE LEDGER TIMELINE -->
      ${renderCard({
        title: 'Immutable Ledger Movement History',
        content: renderTable({
          columns: [
            { key: 'entryId', label: 'Entry' },
            { key: 'facility', label: 'Facility' },
            { key: 'type', label: 'Movement' },
            { key: 'delta', label: 'Delta (MT)', align: 'right' },
            { key: 'balance', label: 'Running Balance (MT)', align: 'right' },
            { key: 'reason', label: 'Reason / Document' },
            { key: 'time', label: 'Timestamp' }
          ],
          data: record.ledgerHistory.map(h => ({
            entryId: `<code>${h.entryId}</code>`,
            facility: h.warehouseId,
            type: renderBadge({
              label: h.movementType,
              tone: h.quantityDeltaKg > 0 ? 'success' : (h.quantityDeltaKg < 0 ? 'danger' : 'neutral')
            }),
            delta: (h.quantityDeltaKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
            balance: (h.runningBalanceKg / 1000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 }),
            reason: h.reason || '—',
            time: new Date(h.recordedAt).toLocaleString()
          }))
        })
      })}
    </div>
  `;

  return renderAppShell({
    title: `Traceability: ${record.lotCode} — MATIP`,
    description: 'Farm-to-warehouse traceability and provenance ledger',
    activeNavId: 'inventory',
    user: userContext,
    content
  });
}
