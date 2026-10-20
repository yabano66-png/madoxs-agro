import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import { renderIcon } from '../icons.ts';
import type {
  LogisticsDashboardData,
  Shipment,
  TrackingEvent,
  DeliveryException,
  Transporter,
  CarrierPerformanceMetrics,
  ShipmentStatus
} from '../../types/entities.ts';

function getShipmentStatusTone(status: ShipmentStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'DELIVERED':
      return 'success';
    case 'IN_TRANSIT':
    case 'DISPATCHED':
    case 'ARRIVED':
      return 'info';
    case 'LOADING':
    case 'SCHEDULED':
    case 'PLANNED':
      return 'neutral';
    case 'PARTIALLY_DELIVERED':
      return 'warning';
    case 'EXCEPTION':
    case 'CANCELLED':
    case 'RETURNED':
      return 'danger';
    default:
      return 'neutral';
  }
}

function getRatingTierTone(tier?: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (tier) {
    case 'PLATINUM':
      return 'success';
    case 'GOLD':
      return 'info';
    case 'SILVER':
      return 'neutral';
    case 'BRONZE':
      return 'warning';
    case 'PROBATION':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function renderLogisticsDashboard(data: LogisticsDashboardData, userContext: any): string {
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading); font-weight: 700;">
              Logistics &amp; Transportation
            </h2>
            ${renderBadge({ label: 'ACTIVE FLEET', tone: 'success' })}
          </div>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
            Authoritative physical movement orchestration, corridor transit tracking, proof of delivery, and shrinkage control.
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <a href="/logistics/carriers" class="mx-btn mx-btn-secondary" style="display: inline-flex; align-items: center; gap: 0.4rem; text-decoration: none;">
            ${renderIcon('truck', { size: 16 })}
            <span>Transporters &amp; Fleet</span>
          </a>
          <a href="/logistics/shipments/new" class="mx-btn mx-btn-primary" style="display: inline-flex; align-items: center; gap: 0.4rem; text-decoration: none;">
            ${renderIcon('plus', { size: 16 })}
            <span>New Shipment</span>
          </a>
        </div>
      </header>

      <!-- KPI METRIC GRID -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem;">
        ${renderCard({
          content: `
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">In-Transit Consignments</div>
            <div style="font-size: 1.75rem; font-weight: 700; color: var(--mx-primary); margin-top: 0.25rem;">${data.inTransitCount}</div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Active on corridors</div>
          `
        })}
        ${renderCard({
          content: `
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Delivered Consignments</div>
            <div style="font-size: 1.75rem; font-weight: 700; color: #10b981; margin-top: 0.25rem;">${data.deliveredCount}</div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">POD confirmed</div>
          `
        })}
        ${renderCard({
          content: `
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Total Cargo Moved</div>
            <div style="font-size: 1.75rem; font-weight: 700; color: var(--mx-text-heading); margin-top: 0.25rem;">${(data.totalCargoMovedKg / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 })} MT</div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">${data.totalCargoMovedKg.toLocaleString()} kg net</div>
          `
        })}
        ${renderCard({
          content: `
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Avg Transit Shrinkage</div>
            <div style="font-size: 1.75rem; font-weight: 700; color: ${data.avgTransitShrinkagePct > 1.0 ? '#ef4444' : '#10b981'}; margin-top: 0.25rem;">${data.avgTransitShrinkagePct.toFixed(2)}%</div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Tolerance: 1.00% max</div>
          `
        })}
        ${renderCard({
          content: `
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">On-Time Delivery Rate</div>
            <div style="font-size: 1.75rem; font-weight: 700; color: #10b981; margin-top: 0.25rem;">${data.onTimeDeliveryRatePct.toFixed(1)}%</div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Carrier SLA adherence</div>
          `
        })}
        ${renderCard({
          content: `
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); text-transform: uppercase; font-weight: 600;">Active Exceptions</div>
            <div style="font-size: 1.75rem; font-weight: 700; color: ${data.exceptionCount > 0 ? '#ef4444' : 'var(--mx-text-heading)'}; margin-top: 0.25rem;">${data.exceptionCount}</div>
            <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Scale / transit variance</div>
          `
        })}
      </div>

      <!-- MAIN CONTENT: RECENT SHIPMENTS & CARRIER LEADERBOARD -->
      <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; align-items: start;">
        
        <!-- SHIPMENT DISPATCH LEDGER -->
        ${renderCard({
          title: 'Recent Consignments & Movement Status',
          content: data.recentShipments.length === 0 ? `
            <div style="text-align: center; padding: 2rem; color: var(--mx-text-muted);">
              No active or historical shipments found.
            </div>
          ` : renderTable({
            columns: [
              { header: 'Shipment #', key: 'shipmentNumber' },
              { header: 'Route', key: 'route' },
              { header: 'Net Weight', key: 'netWeight' },
              { header: 'Status', key: 'status' },
              { header: 'Est Arrival', key: 'estimatedArrival' },
              { header: 'Actions', key: 'actions' }
            ],
            data: data.recentShipments.map(s => ({
              shipmentNumber: `<span style="font-family: monospace; font-weight: 600;">${s.shipmentNumber}</span>`,
              route: `<div style="font-size: 0.8125rem;"><strong>${s.originLocationName}</strong> &rarr; ${s.destinationLocationName}</div>`,
              netWeight: `<span style="font-weight: 600;">${s.totalNetWeightKg.toLocaleString()} kg</span>`,
              status: renderBadge({ label: s.status, tone: getShipmentStatusTone(s.status) }),
              estimatedArrival: `<span style="font-size: 0.8125rem; color: var(--mx-text-muted);">${new Date(s.estimatedArrivalTime).toLocaleDateString()}</span>`,
              actions: `<a href="/logistics/shipments/${s.shipmentId}" class="mx-btn mx-btn--sm mx-btn--secondary">View Track</a>`
            }))
          })
        })}

        <!-- CARRIER SLA LEADERBOARD -->
        ${renderCard({
          title: 'Carrier SLA & Rating Leaderboard',
          content: data.topCarriers.length === 0 ? `
            <div style="text-align: center; padding: 1.5rem; color: var(--mx-text-muted);">
              No carrier performance records available.
            </div>
          ` : `
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              ${data.topCarriers.map(c => `
                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem; background: var(--mx-surface-secondary); border-radius: 6px; border: 1px solid var(--mx-border);">
                  <div>
                    <div style="font-weight: 600; font-size: 0.875rem; color: var(--mx-text-heading);">${c.companyName}</div>
                    <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">
                      ${c.completedShipments} trips &bull; ${c.onTimeDeliveryRatePct}% on-time &bull; Safety: ${c.safetyScore}/100
                    </div>
                  </div>
                  <div>
                    ${renderBadge({ label: c.ratingTier, tone: getRatingTierTone(c.ratingTier) })}
                  </div>
                </div>
              `).join('')}
            </div>
          `
        })}

      </div>

      <!-- OPEN EXCEPTIONS AUDIT IF ANY -->
      ${data.recentExceptions.length > 0 ? renderCard({
        title: '⚠️ Active Delivery Exceptions & Discrepancies',
        content: renderTable({
          columns: [
            { header: 'Exception Type', key: 'type' },
            { header: 'Severity', key: 'severity' },
            { header: 'Discrepancy', key: 'discrepancy' },
            { header: 'Description', key: 'desc' },
            { header: 'Status', key: 'status' }
          ],
          data: data.recentExceptions.map(e => ({
            type: `<span style="font-weight: 600;">${e.exceptionType}</span>`,
            severity: renderBadge({ label: e.severity, tone: e.severity === 'CRITICAL' ? 'danger' : 'warning' }),
            discrepancy: e.discrepancyKg ? `<span style="font-weight: 600; color: #ef4444;">${e.discrepancyKg} kg</span>` : 'N/A',
            desc: `<span style="font-size: 0.8125rem;">${e.description}</span>`,
            status: renderBadge({ label: e.status, tone: e.status === 'RESOLVED' ? 'success' : 'danger' })
          }))
        })
      }) : ''}

    </div>
  `;

  return renderAppShell({
    user: userContext?.user,
    currentPath: '/logistics',
    title: 'Logistics & Haulage | MATIP Platform',
    content
  });
}

export function renderShipmentDetailView(
  shipment: Shipment,
  trackingEvents: TrackingEvent[],
  exceptions: DeliveryException[],
  userContext: any
): string {
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <a href="/logistics" style="color: var(--mx-text-muted); text-decoration: none;">&larr; Logistics</a>
            <h2 style="margin: 0; font-size: 1.5rem; color: var(--mx-text-heading); font-weight: 700;">
              Consignment ${shipment.shipmentNumber}
            </h2>
            ${renderBadge({ label: shipment.status, tone: getShipmentStatusTone(shipment.status) })}
          </div>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
            Waybill #${shipment.waybillNumber} &bull; Type: ${shipment.shipmentType}
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          ${shipment.status === 'SCHEDULED' || shipment.status === 'LOADING' ? `
            <form method="POST" action="/api/v1/logistics/shipments/${shipment.shipmentId}/dispatch" style="display: inline;">
              <button type="submit" class="mx-btn mx-btn--primary">Confirm Dispatch &rarr;</button>
            </form>
          ` : ''}
          ${shipment.status === 'IN_TRANSIT' ? `
            <form method="POST" action="/api/v1/logistics/shipments/${shipment.shipmentId}/arrive" style="display: inline;">
              <button type="submit" class="mx-btn mx-btn--secondary">Mark Arrived</button>
            </form>
          ` : ''}
        </div>
      </header>

      <!-- OVERVIEW DETAILS -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem;">
        ${renderCard({
          title: 'Transit Corridor & Location',
          content: `
            <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.875rem;">
              <div><strong>Origin:</strong> ${shipment.originLocationName}</div>
              <div><strong>Destination:</strong> ${shipment.destinationLocationName}</div>
              <div><strong>Est Departure:</strong> ${new Date(shipment.estimatedDepartureTime).toLocaleString()}</div>
              <div><strong>Actual Departure:</strong> ${shipment.actualDepartureTime ? new Date(shipment.actualDepartureTime).toLocaleString() : 'Pending'}</div>
              <div><strong>Est Arrival:</strong> ${new Date(shipment.estimatedArrivalTime).toLocaleString()}</div>
              <div><strong>Actual Arrival:</strong> ${shipment.actualArrivalTime ? new Date(shipment.actualArrivalTime).toLocaleString() : 'Pending'}</div>
            </div>
          `
        })}

        ${renderCard({
          title: 'Carrier & Equipment Verification',
          content: `
            <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.875rem;">
              <div><strong>Transporter ID:</strong> ${shipment.transporterId}</div>
              <div><strong>Vehicle ID:</strong> ${shipment.vehicleId}</div>
              <div><strong>Driver ID:</strong> ${shipment.driverId}</div>
              <div><strong>Security Seals:</strong> ${shipment.securitySealNumbers.join(', ')}</div>
              <div><strong>Freight Cost:</strong> &#8358;${shipment.freightCostNgn.toLocaleString()}</div>
              <div><strong>Shrinkage Tolerance:</strong> ${shipment.shrinkageTolerancePct}% max</div>
            </div>
          `
        })}

        ${renderCard({
          title: 'Weighbridge Summary',
          content: `
            <div style="display: flex; flex-direction: column; gap: 0.5rem; font-size: 0.875rem;">
              <div><strong>Gross Weight:</strong> ${shipment.totalGrossWeightKg.toLocaleString()} kg</div>
              <div><strong>Tare Weight:</strong> ${shipment.totalTareWeightKg.toLocaleString()} kg</div>
              <div style="font-size: 1.125rem; font-weight: 700; color: var(--mx-primary); margin-top: 0.25rem;">
                Net Weight: ${shipment.totalNetWeightKg.toLocaleString()} kg
              </div>
              <div style="font-size: 0.75rem; color: var(--mx-text-muted);">
                Equates to ${(shipment.totalNetWeightKg / 1000).toFixed(2)} MT of certified agricultural produce.
              </div>
            </div>
          `
        })}
      </div>

      <!-- CARGO LOT ITEMS -->
      ${renderCard({
        title: 'Manifest Items & Lot Lineage',
        content: renderTable({
          columns: [
            { header: 'Lot ID', key: 'lotId' },
            { header: 'Commodity', key: 'commodity' },
            { header: 'Bag Count', key: 'bags' },
            { header: 'Gross Weight', key: 'gross' },
            { header: 'Tare Weight', key: 'tare' },
            { header: 'Net Weight', key: 'net' }
          ],
          data: shipment.items.map(i => ({
            lotId: `<span style="font-family: monospace; font-weight: 600;">${i.lotId}</span>`,
            commodity: `<span style="font-weight: 600;">${i.commodityCode}</span> ${i.commodityName ? `(${i.commodityName})` : ''}`,
            bags: i.bagCount ? `${i.bagCount} bags` : 'Bulk',
            gross: `${i.grossWeightKg.toLocaleString()} kg`,
            tare: `${i.tareWeightKg.toLocaleString()} kg`,
            net: `<span style="font-weight: 700; color: var(--mx-primary);">${i.netWeightKg.toLocaleString()} kg</span>`
          }))
        })
      })}

      <!-- TRACKING TIMELINE -->
      ${renderCard({
        title: 'Milestone Tracking & Checkpoints',
        content: trackingEvents.length === 0 ? `
          <div style="text-align: center; padding: 1.5rem; color: var(--mx-text-muted);">
            No tracking events recorded yet.
          </div>
        ` : `
          <div style="display: flex; flex-direction: column; gap: 1rem; border-left: 2px solid var(--mx-border); margin-left: 1rem; padding-left: 1.25rem;">
            ${trackingEvents.map(e => `
              <div style="position: relative;">
                <div style="position: absolute; left: -1.65rem; top: 0.25rem; width: 10px; height: 10px; border-radius: 50%; background: var(--mx-primary);"></div>
                <div style="font-weight: 600; font-size: 0.875rem; color: var(--mx-text-heading);">${e.eventType} &bull; ${e.locationName}</div>
                <div style="font-size: 0.8125rem; color: var(--mx-text-muted); margin-top: 0.125rem;">${e.description}</div>
                <div style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.125rem;">${new Date(e.timestamp).toLocaleString()}</div>
              </div>
            `).join('')}
          </div>
        `
      })}

    </div>
  `;

  return renderAppShell({
    user: userContext?.user,
    currentPath: '/logistics',
    title: `Shipment ${shipment.shipmentNumber} | MATIP Platform`,
    content
  });
}

export function renderCarrierListView(
  carriers: Transporter[],
  performanceList: CarrierPerformanceMetrics[],
  userContext: any
): string {
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <a href="/logistics" style="color: var(--mx-text-muted); text-decoration: none;">&larr; Logistics</a>
            <h2 style="margin: 0; font-size: 1.5rem; color: var(--mx-text-heading); font-weight: 700;">
              Carrier &amp; Transporter Directory
            </h2>
          </div>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
            Authorized agricultural freight operators, fleet size, GIT insurance credentials, and SLA ratings.
          </p>
        </div>
      </header>

      ${renderCard({
        title: 'Authorized Agricultural Carriers',
        content: renderTable({
          columns: [
            { header: 'Carrier Company', key: 'company' },
            { header: 'Fleet Size', key: 'fleet' },
            { header: 'GIT Insurance', key: 'git' },
            { header: 'Operating Base', key: 'base' },
            { header: 'Contact', key: 'contact' },
            { header: 'Rating Tier', key: 'tier' }
          ],
          data: carriers.map(c => {
            const perf = performanceList.find(p => p.transporterId === c.transporterId);
            return {
              company: `<strong>${c.companyName}</strong><div style="font-size: 0.75rem; color: var(--mx-text-muted);">${c.transporterId}</div>`,
              fleet: `${c.fleetSize} vehicles`,
              git: c.gitInsurancePolicyNumber ? `<span style="font-family: monospace; font-size: 0.8125rem;">${c.gitInsurancePolicyNumber}</span>` : 'Pending',
              base: `${c.lgaDistrict || ''}, ${c.stateProvince || 'Nigeria'}`,
              contact: `<div style="font-size: 0.8125rem;">${c.contactPhone || 'N/A'}<br/>${c.contactEmail || ''}</div>`,
              tier: renderBadge({ label: perf?.ratingTier || c.ratingTier || 'GOLD', tone: getRatingTierTone(perf?.ratingTier || c.ratingTier) })
            };
          })
        })
      })}
    </div>
  `;

  return renderAppShell({
    user: userContext?.user,
    currentPath: '/logistics',
    title: 'Transporter Directory | MATIP Platform',
    content
  });
}
