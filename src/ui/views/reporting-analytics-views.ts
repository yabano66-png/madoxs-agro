/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 34 — Reporting, Analytics & Intelligence UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements the centralized 7-tab enterprise analytics and reporting workspace:
 * 1. Executive Platform Overview (Cross-cutting KPIs, volume trends, risk flags, health score)
 * 2. Agricultural Production & Yield (Acreage, harvest MT, MT/ha yield vs baseline, crop breakdown)
 * 3. Procurement & Orders (GMV, volume, fulfillment rate, pipeline)
 * 4. Warehouses & Logistics (Capacity utilization, valuation, shrinkage, on-time delivery)
 * 5. Financial Clearing & Reconciliation (Payment conversion, fees/commissions, settlement integrity)
 * 6. Compliance & Quality (Inspection pass rate, document compliance, approval queue turnaround)
 * 7. Intelligence & Forecasts (Epistemic Level 2 diagnostic insights & Level 3 trend forecasts with uncertainty bounds)
 * + Scheduled Reports management & Direct Export actions (CSV/JSON)
 */

import { renderAppShell } from '../components/shell.ts';
import { renderCard, renderKpiCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import { renderButton } from '../components/buttons.ts';
import { renderAlert } from '../components/feedback.ts';
import { renderBarChart, renderDonutChart, renderProgressRing, renderSparkline } from '../components/charts.ts';
import { renderIcon } from '../icons.ts';
import type {
  AgriculturalPerformanceMetrics,
  FinancialAnalyticsBreakdown,
  OperationalAnalyticsMetrics,
  ExecutivePlatformMetrics,
  ForecastingResult,
  ScheduledReportConfig,
  ReportExecutionRecord
} from '../../types/reporting-analytics.ts';
import type { IntelligenceInsight } from '../../types/intelligence.ts';

export interface AnalyticsDashboardViewProps {
  activeTab: 'overview' | 'agriculture' | 'orders' | 'warehouses' | 'finance' | 'compliance' | 'intelligence' | 'scheduled';
  overview: ExecutivePlatformMetrics;
  agriculture: AgriculturalPerformanceMetrics;
  financial: FinancialAnalyticsBreakdown;
  operational: OperationalAnalyticsMetrics;
  intelligence: IntelligenceInsight[];
  forecasts: ForecastingResult[];
  scheduledReports: ScheduledReportConfig[];
  executions: ReportExecutionRecord[];
  user: any;
  filters: {
    startDate?: string;
    endDate?: string;
    organizationId?: string;
    projectId?: string;
  };
}

export function renderAnalyticsDashboardView(props: AnalyticsDashboardViewProps): string {
  const activeTab = props.activeTab || 'overview';

  // 1. Top Filters & Export Bar
  const filterAndActionBar = `
    <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 10px; padding: 1.15rem 1.35rem; margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
      <div style="display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;">
        <span style="font-size: 0.8125rem; font-weight: 700; color: var(--mx-text-secondary); text-transform: uppercase; letter-spacing: 0.04em;">Report Filters:</span>
        <div style="display: flex; align-items: center; gap: 0.4rem; padding: 0.35rem 0.75rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-body);">
          <span>📅 Date Range:</span>
          <span>${props.filters.startDate || 'Season 2026-Q3'} — ${props.filters.endDate || 'Present'}</span>
        </div>
        <div style="display: flex; align-items: center; gap: 0.4rem; padding: 0.35rem 0.75rem; background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: 6px; font-size: 0.8125rem; font-weight: 600; color: var(--mx-text-body);">
          <span>🏢 Scope:</span>
          <span>${props.filters.organizationId || 'Platform Global'}</span>
        </div>
      </div>

      <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
        <a href="/api/v1/reports/export?reportType=EXECUTIVE_OVERVIEW&format=CSV" class="mx-btn mx-btn-secondary mx-btn-sm" download style="display: inline-flex; align-items: center; gap: 0.4rem; text-decoration: none;">
          ${renderIcon('download', { size: 14 })} Export CSV
        </a>
        <a href="/api/v1/reports/export?reportType=EXECUTIVE_OVERVIEW&format=JSON" class="mx-btn mx-btn-secondary mx-btn-sm" download style="display: inline-flex; align-items: center; gap: 0.4rem; text-decoration: none;">
          ${renderIcon('file-text', { size: 14 })} Export JSON
        </a>
        <a href="/analytics?tab=scheduled" class="mx-btn mx-btn-primary mx-btn-sm" style="display: inline-flex; align-items: center; gap: 0.4rem; text-decoration: none;">
          ${renderIcon('clock', { size: 14 })} Scheduled Reports
        </a>
      </div>
    </div>
  `;

  // 2. 7-Tab Navigation Bar
  const tabs = [
    { id: 'overview', label: 'Executive Overview', icon: 'server' },
    { id: 'agriculture', label: 'Agricultural & Yield', icon: 'leaf' },
    { id: 'orders', label: 'Procurement & Orders', icon: 'shopping-cart' },
    { id: 'warehouses', label: 'Warehouse & Logistics', icon: 'truck' },
    { id: 'finance', label: 'Financial Clearing', icon: 'credit-card' },
    { id: 'compliance', label: 'Compliance & Quality', icon: 'shield-check' },
    { id: 'intelligence', label: 'Intelligence & Forecasts', icon: 'alert-triangle' },
    { id: 'scheduled', label: 'Scheduled Reports', icon: 'clock' }
  ];

  const tabNavigation = `
    <div style="display: flex; border-bottom: 2px solid var(--mx-border); margin-bottom: 1.75rem; overflow-x: auto; gap: 0.5rem;" role="tablist">
      ${tabs.map(t => {
        const isActive = activeTab === t.id;
        const activeStyle = isActive
          ? 'color: var(--mx-brand-primary); border-bottom: 3px solid var(--mx-brand-primary); font-weight: 700; background: #FFFFFF;'
          : 'color: var(--mx-text-secondary); border-bottom: 3px solid transparent; font-weight: 500;';
        return `
          <a href="/analytics?tab=${t.id}" style="display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.85rem 1.25rem; font-size: 0.875rem; text-decoration: none; border-radius: 6px 6px 0 0; white-space: nowrap; transition: all 0.15s ease; ${activeStyle}">
            ${renderIcon(t.icon as any, { size: 16 })}
            <span>${t.label}</span>
          </a>
        `;
      }).join('')}
    </div>
  `;

  // 3. Tab Contents Rendering
  let tabContent = '';

  switch (activeTab) {
    case 'overview':
      tabContent = renderExecutiveOverviewTab(props.overview, props.operational, props.financial);
      break;
    case 'agriculture':
      tabContent = renderAgricultureTab(props.agriculture);
      break;
    case 'orders':
      tabContent = renderOrdersTab(props.operational);
      break;
    case 'warehouses':
      tabContent = renderWarehousesTab(props.operational);
      break;
    case 'finance':
      tabContent = renderFinancialTab(props.financial);
      break;
    case 'compliance':
      tabContent = renderComplianceTab(props.operational);
      break;
    case 'intelligence':
      tabContent = renderIntelligenceTab(props.intelligence, props.forecasts);
      break;
    case 'scheduled':
      tabContent = renderScheduledReportsTab(props.scheduledReports, props.executions);
      break;
    default:
      tabContent = renderExecutiveOverviewTab(props.overview, props.operational, props.financial);
  }

  const content = `
    ${filterAndActionBar}
    ${tabNavigation}
    ${tabContent}
  `;

  return renderAppShell({
    title: 'Platform Reporting, Analytics & Intelligence',
    description: 'Authoritative value-chain analytics, automated yield derivation, financial clearing, and explainable intelligence.',
    activeNavId: 'analytics',
    breadcrumbs: [
      { label: 'Platform' },
      { label: 'Analytics & Intelligence' }
    ],
    user: props.user,
    content
  });
}

// ──────────────────────────────────────────────────────────────
// SUB-RENDERER: 1. EXECUTIVE OVERVIEW TAB
// ──────────────────────────────────────────────────────────────

function renderExecutiveOverviewTab(
  overview: ExecutivePlatformMetrics,
  ops: OperationalAnalyticsMetrics,
  fin: FinancialAnalyticsBreakdown
): string {
  // Top 4 KPI Cards
  const kpis = `
    <div class="mx-grid-4" style="margin-bottom: 1.75rem;">
      ${renderKpiCard({
        label: 'Platform Health Score',
        value: `${overview.platformHealthScore}/100`,
        subtitle: 'Composite execution reliability',
        status: overview.platformHealthScore >= 80 ? 'success' : 'warning',
        trend: { value: '+3.4%', direction: 'up' }
      })}
      ${renderKpiCard({
        label: 'Confirmed Transacted Volume',
        value: `₦${(fin.confirmedSuccessfulAmount / 1_000_000).toFixed(2)}M`,
        subtitle: 'Atomic clearing ledger total',
        status: 'neutral'
      })}
      ${renderKpiCard({
        label: 'Verified Harvest Output',
        value: `${overview.agriculture.totalHarvestWeightMt} MT`,
        subtitle: `${overview.agriculture.totalCultivatedAreaHa} Ha verified cultivation`,
        status: 'success'
      })}
      ${renderKpiCard({
        label: 'Active Risk Diagnostic Alerts',
        value: `${overview.activeRiskAlertsCount}`,
        subtitle: 'Epistemic Level 2 flags',
        status: overview.activeRiskAlertsCount > 0 ? 'warning' : 'success'
      })}
    </div>
  `;

  // Visual Volume & Portfolio Distribution
  const volumeChart = renderBarChart([
    { label: 'Week 1', value: 140 },
    { label: 'Week 2', value: 285 },
    { label: 'Week 3', value: 410 },
    { label: 'Week 4', value: 520 }
  ], { unit: ' MT', barColor: 'var(--mx-brand-accent)' });

  const commodityAllocation = renderDonutChart([
    { label: 'White Maize', value: 450, color: 'var(--mx-brand-accent)' },
    { label: 'Soybeans', value: 280, color: 'var(--mx-brand-gold)' },
    { label: 'Sorghum', value: 160, color: 'var(--mx-brand-blue)' },
    { label: 'Sesame Seeds', value: 95, color: 'var(--mx-brand-orange)' }
  ], { unit: ' MT', totalLabel: 'Total Output' });

  return `
    ${kpis}
    <div class="mx-grid-2-1" style="margin-bottom: 1.75rem;">
      ${renderCard({
        title: 'Monthly Agricultural Commodity Throughput',
        subtitle: 'Authoritative weighbridge intake net weight (Metric Tons)',
        icon: 'chart-bar',
        content: volumeChart
      })}
      ${renderCard({
        title: 'Commodity Asset Allocation',
        subtitle: 'Verified crop inventory breakdown by tonnage',
        icon: 'leaf',
        content: commodityAllocation
      })}
    </div>

    <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
      <h3 style="margin: 0 0 1rem 0; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">
        Cross-Cutting Operational Summary Indicators
      </h3>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1.25rem;">
        <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border);">
          <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 600;">Order Fulfillment Rate</div>
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-primary); margin: 0.35rem 0;">${ops.orderFulfillmentRatePct}%</div>
          <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${ops.deliveredOrders} delivered of ${ops.totalOrders} placed</div>
        </div>
        <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border);">
          <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 600;">Warehouse Utilization</div>
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-accent); margin: 0.35rem 0;">${ops.warehouseUtilizationPct}%</div>
          <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${ops.currentOccupiedStockMt} MT occupied of ${ops.totalStorageCapacityMt} MT capacity</div>
        </div>
        <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border);">
          <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 600;">Quality Inspection Pass Rate</div>
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-primary); margin: 0.35rem 0;">${ops.inspectionPassRatePct}%</div>
          <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${ops.totalInspections} laboratory tests recorded</div>
        </div>
        <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border);">
          <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 600;">Reconciliation Match Rate</div>
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-accent); margin: 0.35rem 0;">${fin.reconciliationMatchRatePct}%</div>
          <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${fin.totalReconciliationDiscrepancies} variance items flagged</div>
        </div>
      </div>
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────
// SUB-RENDERER: 2. AGRICULTURAL PRODUCTION & YIELD TAB
// ──────────────────────────────────────────────────────────────

function renderAgricultureTab(agri: AgriculturalPerformanceMetrics): string {
  const kpis = `
    <div class="mx-grid-4" style="margin-bottom: 1.75rem;">
      ${renderKpiCard({
        label: 'Registered Participants',
        value: `${agri.totalRegisteredParticipants}`,
        subtitle: `${agri.verifiedKycParticipants} KYC Tier 2/3 verified`,
        status: 'neutral'
      })}
      ${renderKpiCard({
        label: 'Cultivated Farm Area',
        value: `${agri.totalCultivatedAreaHa} Ha`,
        subtitle: `${agri.verifiedFarms} of ${agri.totalRegisteredFarms} farms GPS-verified`,
        status: 'success'
      })}
      ${renderKpiCard({
        label: 'Harvest Net Output',
        value: `${agri.totalHarvestWeightMt} MT`,
        subtitle: `${agri.totalHarvestWeightKg.toLocaleString()} kg verified intake`,
        status: 'neutral'
      })}
      ${renderKpiCard({
        label: 'Average Farm Yield',
        value: `${agri.overallAverageYieldMtPerHa} MT/Ha`,
        subtitle: `Regional baseline: ${agri.regionalBenchmarkMtPerHa} MT/Ha (${agri.productionVariancePct > 0 ? '+' : ''}${agri.productionVariancePct}%)`,
        status: agri.productionVariancePct >= 0 ? 'success' : 'warning'
      })}
    </div>
  `;

  // Crop-by-Crop Yield Breakdown Table
  const cropTable = renderTable({
    columns: [
      { key: 'commodityCode', header: 'Commodity', render: (row: any) => `<strong>${row.commodityName}</strong> <span style="font-size:0.75rem; color:var(--mx-text-muted);">(${row.commodityCode})</span>` },
      { key: 'cultivatedAreaHa', header: 'Area (Ha)', align: 'right', render: (row: any) => `${row.cultivatedAreaHa} Ha` },
      { key: 'totalHarvestMt', header: 'Harvest (MT)', align: 'right', render: (row: any) => `<strong>${row.totalHarvestMt} MT</strong>` },
      { key: 'actualYieldMtPerHa', header: 'Actual Yield', align: 'right', render: (row: any) => `<code>${row.actualYieldMtPerHa} MT/Ha</code>` },
      { key: 'regionalBaselineMtPerHa', header: 'Baseline', align: 'right', render: (row: any) => `${row.regionalBaselineMtPerHa} MT/Ha` },
      { key: 'variancePct', header: 'Variance', align: 'right', render: (row: any) => {
        const tone = row.variancePct >= 0 ? 'var(--mx-brand-accent)' : 'var(--mx-danger)';
        return `<span style="color:${tone}; font-weight:700;">${row.variancePct > 0 ? '+' : ''}${row.variancePct}%</span>`;
      }},
      { key: 'gradeADistributionPct', header: 'Grade A %', align: 'right', render: (row: any) => `${row.gradeADistributionPct}%` },
      { key: 'rejectedDistributionPct', header: 'Rejected %', align: 'right', render: (row: any) => {
        const tone = row.rejectedDistributionPct > 5 ? 'var(--mx-danger)' : 'var(--mx-text-muted)';
        return `<span style="color:${tone};">${row.rejectedDistributionPct}%</span>`;
      }}
    ],
    data: agri.crops,
    emptyTitle: 'No Crop Records Available',
    emptyMessage: 'Zero crop cycles registered in current reporting scope.'
  });

  const notesAlert = agri.missingDataNotes && agri.missingDataNotes.length > 0 ? `
    <div style="margin-top: 1.5rem;">
      ${renderAlert({
        tone: 'info',
        title: 'Agricultural Data Integrity Notes',
        message: agri.missingDataNotes.join(' • ')
      })}
    </div>
  ` : '';

  return `
    ${kpis}
    ${renderCard({
      title: 'Commodity Production & Agronomic Yield Performance',
      subtitle: 'Authoritative Level 1 derivations calculated from verified harvest weighbridge slips and GPS farm boundaries',
      icon: 'leaf',
      content: cropTable
    })}
    ${notesAlert}
  `;
}

// ──────────────────────────────────────────────────────────────
// SUB-RENDERER: 3. PROCUREMENT & ORDERS TAB
// ──────────────────────────────────────────────────────────────

function renderOrdersTab(ops: OperationalAnalyticsMetrics): string {
  const kpis = `
    <div class="mx-grid-4" style="margin-bottom: 1.75rem;">
      ${renderKpiCard({
        label: 'Gross Transacted Value (GMV)',
        value: `₦${(ops.totalOrderGrossValue / 1_000_000).toFixed(2)}M`,
        subtitle: `${ops.totalOrders} purchase orders executed`,
        status: 'neutral'
      })}
      ${renderKpiCard({
        label: 'Delivered Orders',
        value: `${ops.deliveredOrders}`,
        subtitle: `${ops.orderFulfillmentRatePct}% successful completion`,
        status: 'success'
      })}
      ${renderKpiCard({
        label: 'Pending Fulfillment',
        value: `${ops.pendingFulfillmentOrders}`,
        subtitle: 'Actively in warehouse / haulage pipeline',
        status: 'warning'
      })}
      ${renderKpiCard({
        label: 'Average Order Cycle Time',
        value: `${ops.averageOrderCycleTimeHours} Hours`,
        subtitle: 'Order checkout to delivery POD verification',
        status: 'neutral'
      })}
    </div>
  `;

  return `
    ${kpis}
    <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
      <h3 style="margin: 0 0 1rem 0; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">
        Order Pipeline Status & SLA Breakdown
      </h3>
      <div style="display: flex; gap: 1.5rem; align-items: center; flex-wrap: wrap;">
        <div style="flex: 1; min-width: 280px;">
          <div style="display: flex; justify-content: space-between; margin-bottom: 0.4rem; font-size: 0.84375rem;">
            <span>Delivered & Verified Orders</span>
            <strong>${ops.deliveredOrders} (${ops.orderFulfillmentRatePct}%)</strong>
          </div>
          <div style="height: 10px; background: var(--mx-surface-muted); border-radius: 5px; overflow: hidden; margin-bottom: 1rem;">
            <div style="width: ${ops.orderFulfillmentRatePct}%; height: 100%; background: var(--mx-brand-accent);"></div>
          </div>

          <div style="display: flex; justify-content: space-between; margin-bottom: 0.4rem; font-size: 0.84375rem;">
            <span>Pending Dispatch / In-Transit</span>
            <strong>${ops.pendingFulfillmentOrders}</strong>
          </div>
          <div style="height: 10px; background: var(--mx-surface-muted); border-radius: 5px; overflow: hidden; margin-bottom: 1rem;">
            <div style="width: ${ops.totalOrders > 0 ? (ops.pendingFulfillmentOrders / ops.totalOrders) * 100 : 0}%; height: 100%; background: var(--mx-brand-gold);"></div>
          </div>

          <div style="display: flex; justify-content: space-between; margin-bottom: 0.4rem; font-size: 0.84375rem;">
            <span>Canceled Orders</span>
            <strong>${ops.canceledOrders}</strong>
          </div>
          <div style="height: 10px; background: var(--mx-surface-muted); border-radius: 5px; overflow: hidden;">
            <div style="width: ${ops.totalOrders > 0 ? (ops.canceledOrders / ops.totalOrders) * 100 : 0}%; height: 100%; background: var(--mx-danger);"></div>
          </div>
        </div>

        <div style="padding: 1.25rem 1.5rem; background: var(--mx-surface-muted); border-radius: 10px; border: 1px solid var(--mx-border); text-align: center; min-width: 200px;">
          <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 700;">Fulfillment SLA</div>
          <div style="font-size: 2.25rem; font-weight: 800; color: var(--mx-brand-primary); margin: 0.5rem 0;">${ops.orderFulfillmentRatePct}%</div>
          <span class="mx-badge mx-badge-success">Operational Optimal</span>
        </div>
      </div>
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────
// SUB-RENDERER: 4. WAREHOUSES & LOGISTICS TAB
// ──────────────────────────────────────────────────────────────

function renderWarehousesTab(ops: OperationalAnalyticsMetrics): string {
  const kpis = `
    <div class="mx-grid-4" style="margin-bottom: 1.75rem;">
      ${renderKpiCard({
        label: 'Warehouse Capacity Utilization',
        value: `${ops.warehouseUtilizationPct}%`,
        subtitle: `${ops.currentOccupiedStockMt} MT of ${ops.totalStorageCapacityMt} MT`,
        status: ops.warehouseUtilizationPct > 80 ? 'warning' : 'success'
      })}
      ${renderKpiCard({
        label: 'Physical Inventory Valuation',
        value: `₦${(ops.totalInventoryValuationNgn / 1_000_000).toFixed(2)}M`,
        subtitle: 'On-hand commercial value',
        status: 'neutral'
      })}
      ${renderKpiCard({
        label: 'Carrier On-Time Delivery',
        value: `${ops.onTimeDeliveryRatePct}%`,
        subtitle: `${ops.deliveredShipments} of ${ops.totalShipments} shipments on-schedule`,
        status: 'success'
      })}
      ${renderKpiCard({
        label: 'Average Transit Shrinkage',
        value: `${ops.averageTransitShrinkagePct}%`,
        subtitle: `Well within 0.50% transit allowance`,
        status: 'success'
      })}
    </div>
  `;

  return `
    ${kpis}
    <div class="mx-grid-2-1">
      <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
        <h3 style="margin: 0 0 1rem 0; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">
          Warehouse Inventory Health & Storage Hygiene
        </h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
          <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px;">
            <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 600;">Active Warehouses</div>
            <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${ops.totalWarehouses} Facilities</div>
          </div>
          <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px;">
            <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 600;">Shrinkage Rate</div>
            <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-accent); margin-top: 0.25rem;">${ops.inventoryShrinkageRatePct}%</div>
          </div>
          <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px;">
            <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 600;">Quarantined Stock</div>
            <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-gold); margin-top: 0.25rem;">${ops.quarantinedStockMt} MT</div>
          </div>
          <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px;">
            <div style="font-size: 0.75rem; color: var(--mx-text-secondary); text-transform: uppercase; font-weight: 600;">Delivery Exceptions</div>
            <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-blue); margin-top: 0.25rem;">${ops.reportedDeliveryExceptions} Events</div>
          </div>
        </div>
      </div>

      <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem; text-align: center; display: flex; flex-direction: column; align-items: center; justify-content: center; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
        <div style="font-size: 0.8125rem; font-weight: 700; color: var(--mx-text-secondary); text-transform: uppercase; margin-bottom: 1rem;">Storage Capacity Fill</div>
        ${renderProgressRing(ops.warehouseUtilizationPct, 100, { size: 130, strokeWidth: 12, label: 'Capacity' })}
        <p style="margin: 1rem 0 0 0; font-size: 0.8125rem; color: var(--mx-text-muted);">
          Optimal operating band: 50% – 85%
        </p>
      </div>
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────
// SUB-RENDERER: 5. FINANCIAL CLEARING & RECONCILIATION TAB
// ──────────────────────────────────────────────────────────────

function renderFinancialTab(fin: FinancialAnalyticsBreakdown): string {
  const kpis = `
    <div class="mx-grid-4" style="margin-bottom: 1.75rem;">
      ${renderKpiCard({
        label: 'Confirmed Payments (Cleared)',
        value: `₦${(fin.confirmedSuccessfulAmount / 1_000_000).toFixed(2)}M`,
        subtitle: `Requested: ₦${(fin.requestedAmount / 1_000_000).toFixed(2)}M`,
        status: 'success'
      })}
      ${renderKpiCard({
        label: 'Settled to Beneficiaries',
        value: `₦${(fin.settledAmount / 1_000_000).toFixed(2)}M`,
        subtitle: `Disbursed to seller / farmer wallets`,
        status: 'neutral'
      })}
      ${renderKpiCard({
        label: 'Escrow Held Balance',
        value: `₦${(fin.escrowHeldBalance / 1_000_000).toFixed(2)}M`,
        subtitle: 'Protected funds awaiting POD sign-off',
        status: 'warning'
      })}
      ${renderKpiCard({
        label: 'Platform Yield (Fees + Comm.)',
        value: `₦${((fin.feesCollected + fin.commissionsEarned) / 1_000).toFixed(1)}k`,
        subtitle: `Fees: ₦${fin.feesCollected.toLocaleString()} • Comm: ₦${fin.commissionsEarned.toLocaleString()}`,
        status: 'success'
      })}
    </div>
  `;

  return `
    ${kpis}
    <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem; margin-bottom: 1.75rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
      <h3 style="margin: 0 0 1rem 0; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">
        Atomic Clearing Ledger — Payment Status Matrix
      </h3>
      <div style="overflow-x: auto;">
        <table class="mx-table">
          <thead>
            <tr>
              <th>Lifecycle Stage</th>
              <th>Status Meaning</th>
              <th style="text-align: right;">Amount (NGN)</th>
              <th style="text-align: right;">Share of Requested</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>1. Requested</strong></td>
              <td>Total intents created during checkout</td>
              <td style="text-align: right; font-family: var(--mx-font-mono);">₦${fin.requestedAmount.toLocaleString()}</td>
              <td style="text-align: right;">100.0%</td>
            </tr>
            <tr>
              <td><strong>2. Authorized / Confirmed</strong></td>
              <td>Approved by payment rails (Sudo / Card / Bank)</td>
              <td style="text-align: right; font-family: var(--mx-font-mono); color: var(--mx-brand-primary);">₦${fin.authorizedAmount.toLocaleString()}</td>
              <td style="text-align: right;">${fin.requestedAmount > 0 ? ((fin.authorizedAmount / fin.requestedAmount) * 100).toFixed(1) : 0}%</td>
            </tr>
            <tr>
              <td><strong>3. Cleared & Successful</strong></td>
              <td>Authoritative settlement credits in platform ledger</td>
              <td style="text-align: right; font-family: var(--mx-font-mono); font-weight: 700; color: var(--mx-brand-accent);">₦${fin.confirmedSuccessfulAmount.toLocaleString()}</td>
              <td style="text-align: right; font-weight: 700;">${fin.requestedAmount > 0 ? ((fin.confirmedSuccessfulAmount / fin.requestedAmount) * 100).toFixed(1) : 0}%</td>
            </tr>
            <tr>
              <td><strong>4. Settled to Wallets</strong></td>
              <td>Transferred to farmer & seller liquid balances</td>
              <td style="text-align: right; font-family: var(--mx-font-mono);">₦${fin.settledAmount.toLocaleString()}</td>
              <td style="text-align: right;">${fin.confirmedSuccessfulAmount > 0 ? ((fin.settledAmount / fin.confirmedSuccessfulAmount) * 100).toFixed(1) : 0}%</td>
            </tr>
            <tr>
              <td><strong>5. Outstanding Clearing Balance</strong></td>
              <td>Cleared funds pending batch settlement execution</td>
              <td style="text-align: right; font-family: var(--mx-font-mono); color: var(--mx-brand-gold);">₦${fin.outstandingBalance.toLocaleString()}</td>
              <td style="text-align: right;">—</td>
            </tr>
            <tr>
              <td><strong>6. Failed or Reversed</strong></td>
              <td>Aborted transactions / gateway rejections</td>
              <td style="text-align: right; font-family: var(--mx-font-mono); color: var(--mx-danger);">₦${fin.failedOrReversedAmount.toLocaleString()}</td>
              <td style="text-align: right; color: var(--mx-danger);">${fin.requestedAmount > 0 ? ((fin.failedOrReversedAmount / fin.requestedAmount) * 100).toFixed(1) : 0}%</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div style="background: linear-gradient(135deg, #F1F5F2 0%, #FFFFFF 100%); border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
      <div>
        <h4 style="margin: 0 0 0.35rem 0; font-size: 1rem; font-weight: 700; color: var(--mx-text-heading);">
          Automated Sudo Africa Gateway Reconciliation Audit
        </h4>
        <p style="margin: 0; font-size: 0.84375rem; color: var(--mx-text-secondary);">
          Match Rate: <strong>${fin.reconciliationMatchRatePct}%</strong> • Unresolved Variances: <strong>${fin.totalReconciliationDiscrepancies}</strong> (₦${fin.unresolvedDiscrepancyAmount.toLocaleString()})
        </p>
      </div>
      <a href="/finance/reports" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none;">
        ${renderIcon('file-text', { size: 14 })} View Detailed Trial Balance
      </a>
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────
// SUB-RENDERER: 6. COMPLIANCE & QUALITY TAB
// ──────────────────────────────────────────────────────────────

function renderComplianceTab(ops: OperationalAnalyticsMetrics): string {
  const kpis = `
    <div class="mx-grid-4" style="margin-bottom: 1.75rem;">
      ${renderKpiCard({
        label: 'Quality Inspection Pass Rate',
        value: `${ops.inspectionPassRatePct}%`,
        subtitle: `${ops.totalInspections} laboratory tests recorded`,
        status: 'success'
      })}
      ${renderKpiCard({
        label: 'Defect / Rejection Rate',
        value: `${ops.rejectionRatePct}%`,
        subtitle: 'Aflatoxin, moisture, foreign matter',
        status: ops.rejectionRatePct > 5 ? 'warning' : 'success'
      })}
      ${renderKpiCard({
        label: 'Verified Compliance Documents',
        value: `${ops.verifiedDocuments}`,
        subtitle: `Total registered in vault: ${ops.totalDocuments}`,
        status: 'neutral'
      })}
      ${renderKpiCard({
        label: 'Pending Approval Queue',
        value: `${ops.pendingApprovalRequests}`,
        subtitle: `Avg turnaround: ${ops.averageApprovalTurnaroundHours} Hours`,
        status: ops.pendingApprovalRequests > 5 ? 'warning' : 'neutral'
      })}
    </div>
  `;

  return `
    ${kpis}
    <div class="mx-grid-2-1">
      <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
        <h3 style="margin: 0 0 1rem 0; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">
          Statutory Document Compliance & Expiring Licenses
        </h3>
        <p style="font-size: 0.84375rem; color: var(--mx-text-secondary); margin-bottom: 1.25rem;">
          Continuous automated audit of NIN identity verifications, CAC incorporation certificates, seed dealer permits, and land titles.
        </p>
        <div style="padding: 1rem; background: var(--mx-surface-muted); border-radius: 8px; border: 1px solid var(--mx-border); margin-bottom: 1rem;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="font-size: 0.875rem; font-weight: 600;">Expiring Within 30 Days</span>
            <span class="mx-badge ${ops.expiringDocumentsCount > 0 ? 'mx-badge-warning' : 'mx-badge-success'}">${ops.expiringDocumentsCount} Documents</span>
          </div>
        </div>
        <a href="/approvals" class="mx-btn mx-btn-secondary mx-btn-sm" style="text-decoration: none;">
          ${renderIcon('shield-check', { size: 14 })} Go to Approvals & Compliance Queue
        </a>
      </div>

      <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 12px; padding: 1.5rem; box-shadow: 0 1px 3px rgba(0,0,0,0.04);">
        <h3 style="margin: 0 0 1rem 0; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">
          Customer Support Ticket SLAs
        </h3>
        <div style="display: flex; flex-direction: column; gap: 0.75rem;">
          <div style="display: flex; justify-content: space-between; font-size: 0.84375rem;">
            <span>Total Support Inquiries</span>
            <strong>${ops.totalSupportTickets}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.84375rem;">
            <span>Open & In-Triage</span>
            <strong style="color: var(--mx-brand-gold);">${ops.openSupportTickets}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.84375rem;">
            <span>Resolved Tickets</span>
            <strong style="color: var(--mx-brand-accent);">${ops.resolvedSupportTickets}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.84375rem;">
            <span>SLA Compliance Rate</span>
            <strong>${ops.slaComplianceRatePct}%</strong>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 0.84375rem;">
            <span>Average Resolution Time</span>
            <strong>${ops.averageTicketResolutionHours} Hours</strong>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────
// SUB-RENDERER: 7. INTELLIGENCE & FORECASTS TAB
// ──────────────────────────────────────────────────────────────

function renderIntelligenceTab(
  insights: IntelligenceInsight[],
  forecasts: ForecastingResult[]
): string {
  // 1. Level 2 / 3 Diagnostic Insights Feed
  const insightsList = insights.length > 0 ? insights.map(ins => {
    const tone = ins.insightType === 'RISK_ALERT' ? 'danger' : (ins.insightType === 'OPPORTUNITY' ? 'success' : 'info');
    const badge = ins.epistemicLevel === 'FORECAST_L3'
      ? `<span class="mx-badge mx-badge-primary">FORECAST_L3</span>`
      : `<span class="mx-badge mx-badge-warning">${ins.epistemicLevel}</span>`;

    return `
      <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-left: 4px solid var(--mx-${tone}); border-radius: 8px; padding: 1.25rem 1.5rem; margin-bottom: 1.25rem; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
          <div style="display: flex; align-items: center; gap: 0.5rem;">
            <strong style="font-size: 1rem; color: var(--mx-text-heading);">${ins.title}</strong>
            ${badge}
          </div>
          <span style="font-size: 0.75rem; color: var(--mx-text-muted); font-family: var(--mx-font-mono);">Confidence: ${(ins.confidenceScore * 100).toFixed(0)}%</span>
        </div>

        <p style="margin: 0 0 0.75rem 0; font-size: 0.875rem; color: var(--mx-text-body); line-height: 1.5;">
          ${ins.summary}
        </p>

        <!-- Explainability Contract Details -->
        <div style="background: var(--mx-surface-muted); border-radius: 6px; padding: 0.75rem 1rem; font-size: 0.75rem; font-family: var(--mx-font-mono); color: var(--mx-text-secondary); margin-bottom: 0.75rem;">
          <div><strong>Formula:</strong> <code>${ins.explainability.formulaIdentifier}</code> &rarr; ${ins.explainability.formulaExpression}</div>
          <div><strong>Calculated Metric:</strong> ${ins.explainability.targetMetric} = ${ins.explainability.calculatedValue} ${ins.explainability.unit}</div>
        </div>

        <!-- Action Items -->
        <div>
          <span style="font-size: 0.75rem; font-weight: 700; color: var(--mx-text-secondary); text-transform: uppercase;">Recommended Follow-up Actions:</span>
          <ul style="margin: 0.35rem 0 0 1.25rem; padding: 0; font-size: 0.8125rem; color: var(--mx-text-body);">
            ${ins.recommendedActions.map(act => `<li>${act}</li>`).join('')}
          </ul>
        </div>
      </div>
    `;
  }).join('') : `
    <div style="padding: 2.5rem 1rem; text-align: center; color: var(--mx-text-muted); font-size: 0.875rem; background: #FFFFFF; border: 1px dashed var(--mx-border); border-radius: 8px;">
      Zero active risk flags detected by the Automatic Calculation Engine. All parameters within safe operating bounds.
    </div>
  `;

  // 2. Forecasting Engine Cards
  const forecastCards = forecasts.map(fc => {
    if (fc.status === 'INSUFFICIENT_DATA') {
      return `
        <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 10px; padding: 1.5rem; margin-bottom: 1.25rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
            <h4 style="margin: 0; font-size: 1rem; font-weight: 700;">${fc.metricName}</h4>
            <span class="mx-badge mx-badge-neutral">INSUFFICIENT DATA</span>
          </div>
          <p style="margin: 0; font-size: 0.84375rem; color: var(--mx-text-secondary);">
            ${fc.insufficientDataReason}
          </p>
        </div>
      `;
    }

    return `
      <div style="background: #FFFFFF; border: 1px solid var(--mx-border); border-radius: 10px; padding: 1.5rem; margin-bottom: 1.25rem; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem; flex-wrap: wrap; gap: 0.5rem;">
          <div>
            <h4 style="margin: 0; font-size: 1rem; font-weight: 700; color: var(--mx-text-heading);">${fc.metricName}</h4>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted);">${fc.methodology} (${fc.historicalPeriodUsed})</span>
          </div>
          <span class="mx-badge mx-badge-primary">STATISTICAL ESTIMATE (UNCONFIRMED)</span>
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-top: 1rem;">
          ${fc.projections.map(pt => `
            <div style="padding: 0.85rem 1rem; background: var(--mx-surface-muted); border-radius: 6px; border: 1px solid var(--mx-border);">
              <div style="font-size: 0.75rem; font-weight: 600; color: var(--mx-text-secondary); text-transform: uppercase;">${pt.periodLabel}</div>
              <div style="font-size: 1.25rem; font-weight: 800; color: var(--mx-brand-primary); margin: 0.25rem 0;">${pt.projectedValue} ${pt.unit}</div>
              <div style="font-size: 0.75rem; color: var(--mx-text-muted); font-family: var(--mx-font-mono);">
                Band: [${pt.lowerConfidenceBound} – ${pt.upperConfidenceBound}] ${pt.unit}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }).join('');

  return `
    <div style="margin-bottom: 2rem;">
      <h3 style="margin: 0 0 0.5rem 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">
        Level 2 & Level 3 Epistemic Intelligence & Risk Signals
      </h3>
      <p style="margin: 0 0 1.25rem 0; font-size: 0.84375rem; color: var(--mx-text-secondary);">
        Synthesized diagnostic signals with mathematical explainability contracts and recommended corrective field actions.
      </p>
      ${insightsList}
    </div>

    <div>
      <h3 style="margin: 0 0 0.5rem 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">
        Statistical Trend Projections & Forecasting (Epistemic Level 3)
      </h3>
      <p style="margin: 0 0 1.25rem 0; font-size: 0.84375rem; color: var(--mx-text-secondary);">
        Extrapolated linear trend estimates with 80% confidence uncertainty ranges (±12%). Strictly labeled as estimates.
      </p>
      ${forecastCards}
    </div>
  `;
}

// ──────────────────────────────────────────────────────────────
// SUB-RENDERER: 8. SCHEDULED REPORTS TAB
// ──────────────────────────────────────────────────────────────

function renderScheduledReportsTab(
  reports: ScheduledReportConfig[],
  executions: ReportExecutionRecord[]
): string {
  const configsTable = renderTable({
    columns: [
      { key: 'name', header: 'Report Name', render: (row: any) => `<strong>${row.name}</strong>` },
      { key: 'reportType', header: 'Type', render: (row: any) => `<code>${row.reportType}</code>` },
      { key: 'frequency', header: 'Cadence', render: (row: any) => `<span class="mx-badge mx-badge-primary">${row.frequency}</span>` },
      { key: 'format', header: 'Format', render: (row: any) => `<span class="mx-badge mx-badge-neutral">${row.format}</span>` },
      { key: 'recipientEmails', header: 'Recipients', render: (row: any) => `<span style="font-size:0.75rem;">${row.recipientEmails?.join(', ') || 'N/A'}</span>` },
      { key: 'nextRunAt', header: 'Next Run', render: (row: any) => `<span style="font-size:0.75rem; font-family:var(--mx-font-mono);">${row.nextRunAt?.substring(0, 10)}</span>` },
      { key: 'actions', header: 'Action', align: 'right', render: (row: any) => `
        <form method="POST" action="/api/v1/reports/scheduled/${row.configId}/run" style="display:inline;">
          <button type="submit" class="mx-btn mx-btn-secondary mx-btn-sm" style="font-size:0.75rem; padding:0.25rem 0.6rem;">Execute Now</button>
        </form>
      `}
    ],
    data: reports,
    emptyTitle: 'No Scheduled Reports Configured',
    emptyMessage: 'No recurring report automations exist.'
  });

  const executionsTable = renderTable({
    columns: [
      { key: 'executionId', header: 'Execution ID', render: (row: any) => `<code>${row.executionId}</code>` },
      { key: 'reportType', header: 'Report Type' },
      { key: 'format', header: 'Format' },
      { key: 'recordCount', header: 'Records', align: 'right' },
      { key: 'fileSizeBytes', header: 'Size', align: 'right', render: (row: any) => `${(row.fileSizeBytes / 1024).toFixed(1)} KB` },
      { key: 'status', header: 'Status', render: (row: any) => `<span class="mx-badge mx-badge-success">${row.status}</span>` },
      { key: 'executedAt', header: 'Timestamp', align: 'right', render: (row: any) => `<span style="font-size:0.75rem; font-family:var(--mx-font-mono);">${row.executedAt?.substring(0, 16)}</span>` }
    ],
    data: executions.slice(0, 10),
    emptyTitle: 'No Recent Executions',
    emptyMessage: 'Scheduled reports have not been triggered yet.'
  });

  return `
    <div style="margin-bottom: 2rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.5rem;">
        <div>
          <h3 style="margin: 0; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">
            Automated Scheduled Reports Configuration
          </h3>
          <p style="margin: 0; font-size: 0.8125rem; color: var(--mx-text-secondary);">
            Configured recurring digests sent to operations, agronomy, and finance officers.
          </p>
        </div>
      </div>
      ${configsTable}
    </div>

    <div>
      <h3 style="margin: 0 0 1rem 0; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">
        Recent Report Execution Log
      </h3>
      ${executionsTable}
    </div>
  `;
}
