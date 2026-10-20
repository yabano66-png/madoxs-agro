/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 31 — Financing, Grants & Capital Access UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements accessible, high-contrast, responsive interfaces:
 * 1. Capital Access Hub (Opportunities gallery, readiness overview, quick actions)
 * 2. Searchable Opportunities Catalog & Details (Loans, Grants, Asset schemes)
 * 3. Financing Readiness Profile & FRI Dossier (Factor breakdown, limitations, recommendations)
 * 4. Application Register & Tracking Workspace
 * 5. Application Detail View (Timeline, attached docs, info requests, decisions, disbursements)
 * 6. Portfolio & Programme Analytics Dashboard
 */

import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import type {
  FinancingOpportunity,
  FundingProvider,
  FinancingApplication,
  FinancingReadinessProfileDetails,
  EligibilityAssessmentResult,
  FinancingPortfolioAnalytics,
  ApplicationStatus,
  OpportunityType
} from '../../types/financing.ts';

function formatMoney(amount: number, currency: string = 'NGN'): string {
  return `${currency} ${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function getAppStatusTone(status: ApplicationStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'APPROVED':
      return 'success';
    case 'SUBMITTED':
    case 'UNDER_INITIAL_REVIEW':
    case 'UNDER_PROVIDER_REVIEW':
    case 'ELIGIBLE_FOR_CONSIDERATION':
      return 'info';
    case 'ADDITIONAL_INFO_REQUESTED':
    case 'DOCUMENTS_PENDING':
      return 'warning';
    case 'DECLINED':
    case 'INELIGIBLE':
      return 'danger';
    case 'DRAFT':
    case 'WITHDRAWN':
    case 'EXPIRED':
    case 'CLOSED':
    default:
      return 'neutral';
  }
}

function getOppTypeTone(type: OpportunityType): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (type) {
    case 'GRANT':
    case 'SUBSIDY':
      return 'success';
    case 'WORKING_CAPITAL':
    case 'LOAN':
      return 'info';
    case 'EQUIPMENT_FINANCING':
      return 'warning';
    default:
      return 'neutral';
  }
}

// ============================================================
// 1. CAPITAL ACCESS & FINANCING HUB VIEW
// ============================================================

export function renderFinancingHubView(
  opportunities: FinancingOpportunity[],
  applications: FinancingApplication[],
  providers: FundingProvider[],
  readinessSummary?: { score: number; riskRating: string; sufficiency: string },
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const publishedOpps = opportunities.filter(o => o.status === 'PUBLISHED');

  const actionRibbon = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem 1.5rem; margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; box-shadow: var(--mx-shadow-xs);">
      <div>
        <h2 style="margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">Financing, Grants & Capital Access Hub</h2>
        <p style="margin: 0.25rem 0 0; font-size: 0.875rem; color: var(--mx-text-muted);">
          Discover concessionary agricultural loans, catalytic grants, asset financing, and evaluate your financing readiness.
        </p>
      </div>
      <div style="display: flex; gap: 0.65rem; flex-wrap: wrap;">
        <a href="/financing/opportunities" class="mx-btn mx-btn-primary">
          Explore Opportunities (${publishedOpps.length}) &rarr;
        </a>
        <a href="/financing/readiness" class="mx-btn mx-btn-secondary">
          Readiness Dossier (FRI)
        </a>
        <a href="/financing/applications" class="mx-btn mx-btn-secondary">
          My Applications (${applications.length})
        </a>
        <a href="/financing/analytics" class="mx-btn mx-btn-secondary">
          Portfolio Analytics
        </a>
      </div>
    </div>
  `;

  const kpis = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
      ${renderCard({
        title: 'Available Facilities',
        content: `
          <div style="font-size: 1.65rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${publishedOpps.length}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Verified agricultural programs open</div>
        `
      })}
      ${renderCard({
        title: 'Verified Capital Providers',
        content: `
          <div style="font-size: 1.65rem; font-weight: 800; color: var(--mx-brand-primary); margin-top: 0.25rem;">${providers.filter(p => p.verificationStatus === 'VERIFIED').length}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Commercial banks, donors &amp; agencies</div>
        `
      })}
      ${renderCard({
        title: 'Active Applications',
        content: `
          <div style="font-size: 1.65rem; font-weight: 800; color: var(--mx-brand-accent); margin-top: 0.25rem;">${applications.length}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">In-review or approved facilities</div>
        `
      })}
      ${renderCard({
        title: 'Financing Readiness Index (FRI)',
        content: `
          <div style="display: flex; align-items: baseline; gap: 0.5rem; margin-top: 0.25rem;">
            <span style="font-size: 1.65rem; font-weight: 800; color: var(--mx-text-heading);">${readinessSummary ? readinessSummary.score : 72}/100</span>
            ${renderBadge({ label: readinessSummary?.riskRating || 'GROWTH_B', tone: 'success' })}
          </div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Data Sufficiency: <strong>${readinessSummary?.sufficiency || 'SUFFICIENT'}</strong></div>
        `
      })}
    </div>
  `;

  // Disclaimer banner
  const disclaimerBanner = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-left: 4px solid var(--mx-brand-accent); padding: 0.85rem 1.15rem; margin-bottom: 1.5rem; border-radius: var(--mx-radius-sm); font-size: 0.8125rem; color: var(--mx-text-secondary);">
      <strong style="color: var(--mx-text-heading);">Notice:</strong> Madox provides financing discovery, agricultural evidence aggregation, and readiness profiling. Madox is not a bank or direct lender; all credit decisions, approvals, and terms are determined solely by authorized funding partners.
    </div>
  `;

  // Featured Opportunities Grid
  let oppCards = '';
  publishedOpps.slice(0, 3).forEach(o => {
    oppCards += `
      <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.35rem; display: flex; flex-direction: column; justify-content: space-between; box-shadow: var(--mx-shadow-xs);">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.65rem; margin-bottom: 0.75rem;">
            ${renderBadge({ label: o.opportunityType.replace('_', ' '), tone: getOppTypeTone(o.opportunityType) })}
            <span style="font-size: 0.78rem; color: var(--mx-text-muted); font-weight: 500;">${o.providerName}</span>
          </div>
          <h3 style="margin: 0 0 0.5rem; font-size: 1.05rem; font-weight: 700; color: var(--mx-text-heading);">${o.title}</h3>
          <p style="margin: 0 0 1rem; font-size: 0.85rem; color: var(--mx-text-secondary); line-height: 1.45;">${o.description.slice(0, 120)}...</p>
          <div style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); padding: 0.75rem 0.9rem; border-radius: var(--mx-radius-sm); font-size: 0.8rem; margin-bottom: 1.15rem; color: var(--mx-text-body);">
            <div><strong>Funding Range:</strong> ${formatMoney(o.minAmount, o.currency)} - ${formatMoney(o.maxAmount, o.currency)}</div>
            ${o.interestRatePct !== undefined ? `<div style="margin-top: 0.25rem;"><strong>Interest Rate:</strong> ${o.interestRatePct > 0 ? `${o.interestRatePct}% p.a.` : '0% (Non-repayable)'}</div>` : ''}
            <div style="margin-top: 0.25rem;"><strong>Locations:</strong> ${o.supportedLocations.join(', ')}</div>
          </div>
        </div>
        <div style="display: flex; gap: 0.5rem; margin-top: auto;">
          <a href="/financing/opportunities/${o.opportunityId}" class="mx-btn mx-btn-primary" style="flex: 1; justify-content: center;">
            View Facility &amp; Apply
          </a>
        </div>
      </div>
    `;
  });

  const featuredSection = `
    <div style="margin-bottom: 2rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">Featured Capital Facilities &amp; Grants</h3>
        <a href="/financing/opportunities" class="mx-btn mx-btn-secondary mx-btn-sm">View All Catalog &rarr;</a>
      </div>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.15rem;">
        ${oppCards}
      </div>
    </div>
  `;

  // Recent Applications Table
  const appRows = applications.slice(0, 5).map(a => ({
    reference: `<strong>${a.applicationReference}</strong>`,
    opportunity: `<a href="/financing/opportunities/${a.opportunityId}" style="color: var(--mx-brand-accent); font-weight: 600; text-decoration: none;">${a.opportunityTitle}</a>`,
    provider: a.providerName,
    requested: formatMoney(a.requestedAmount, a.currency),
    status: renderBadge({ label: a.status.replace(/_/g, ' '), tone: getAppStatusTone(a.status) }),
    date: new Date(a.createdAt).toLocaleDateString(),
    action: `<a href="/financing/applications/${a.applicationId}" class="mx-btn mx-btn-secondary mx-btn-sm">Review &rarr;</a>`
  }));

  const applicationsSection = `
    <div style="margin-bottom: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
        <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">Recent Application Submissions</h3>
        <a href="/financing/applications" class="mx-btn mx-btn-secondary mx-btn-sm">All Applications &rarr;</a>
      </div>
      ${renderTable({
        columns: [
          { key: 'reference', label: 'Reference' },
          { key: 'opportunity', label: 'Facility' },
          { key: 'provider', label: 'Funding Provider' },
          { key: 'requested', label: 'Amount' },
          { key: 'status', label: 'Status' },
          { key: 'date', label: 'Date' },
          { key: 'action', label: 'Details' }
        ],
        data: appRows,
        emptyMessage: 'No financing applications created yet.'
      })}
    </div>
  `;

  return renderAppShell({
    title: 'Financing, Grants & Capital Access',
    description: 'Centralized capital readiness, funding discovery, and application management',
    activeNavId: 'financing',
    user: user as any,
    content: `
      ${actionRibbon}
      ${disclaimerBanner}
      ${kpis}
      ${featuredSection}
      ${applicationsSection}
    `
  });
}

// ============================================================
// 2. SEARCHABLE OPPORTUNITIES CATALOG VIEW
// ============================================================

export function renderOpportunitiesCatalogView(
  opportunities: FinancingOpportunity[],
  filters: { type?: string; location?: string; commodity?: string },
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const filterBar = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1rem 1.25rem; margin-bottom: 1.5rem; display: flex; gap: 1rem; align-items: center; flex-wrap: wrap; box-shadow: var(--mx-shadow-xs);">
      <div style="font-weight: 600; font-size: 0.875rem; color: var(--mx-text-heading);">Filters:</div>
      <select onchange="window.location.href='/financing/opportunities?type=' + this.value" class="mx-input" style="width: auto; min-width: 240px;">
        <option value="">All Opportunity Types</option>
        <option value="WORKING_CAPITAL" ${filters.type === 'WORKING_CAPITAL' ? 'selected' : ''}>Working Capital</option>
        <option value="LOAN" ${filters.type === 'LOAN' ? 'selected' : ''}>Agricultural Loan</option>
        <option value="GRANT" ${filters.type === 'GRANT' ? 'selected' : ''}>Grant / Subsidy</option>
        <option value="EQUIPMENT_FINANCING" ${filters.type === 'EQUIPMENT_FINANCING' ? 'selected' : ''}>Equipment / Asset Finance</option>
      </select>
      <div style="margin-left: auto; display: flex; align-items: center; gap: 0.75rem;">
        <span style="font-size: 0.85rem; color: var(--mx-text-muted);">Showing <strong>${opportunities.length}</strong> available opportunities</span>
        <a href="/financing" class="mx-btn mx-btn-secondary mx-btn-sm">&larr; Back to Hub</a>
      </div>
    </div>
  `;

  let cards = '';
  opportunities.forEach(o => {
    cards += `
      <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.35rem; display: flex; flex-direction: column; justify-content: space-between; box-shadow: var(--mx-shadow-xs);">
        <div>
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 0.65rem; margin-bottom: 0.75rem;">
            ${renderBadge({ label: o.opportunityType.replace('_', ' '), tone: getOppTypeTone(o.opportunityType) })}
            ${renderBadge({ label: o.verificationStatus, tone: o.verificationStatus === 'VERIFIED' ? 'success' : 'neutral' })}
          </div>
          <h3 style="margin: 0 0 0.5rem; font-size: 1.075rem; font-weight: 700; color: var(--mx-text-heading);">${o.title}</h3>
          <div style="font-size: 0.8rem; color: var(--mx-text-secondary); margin-bottom: 0.75rem;"><strong>Provider:</strong> ${o.providerName}</div>
          <p style="margin: 0 0 1rem; font-size: 0.85rem; color: var(--mx-text-secondary); line-height: 1.45;">${o.description}</p>
          <div style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); padding: 0.8rem 0.95rem; border-radius: var(--mx-radius-sm); font-size: 0.8rem; margin-bottom: 1.15rem;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.3rem;">
              <span style="color: var(--mx-text-muted);">Funding Amount:</span>
              <strong>${formatMoney(o.minAmount, o.currency)} - ${formatMoney(o.maxAmount, o.currency)}</strong>
            </div>
            ${o.interestRatePct !== undefined ? `
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.3rem;">
              <span style="color: var(--mx-text-muted);">Interest Rate:</span>
              <strong>${o.interestRatePct > 0 ? `${o.interestRatePct}% p.a.` : '0% (Non-Repayable)'}</strong>
            </div>` : ''}
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.3rem;">
              <span style="color: var(--mx-text-muted);">Locations:</span>
              <span>${o.supportedLocations.join(', ')}</span>
            </div>
            <div style="display: flex; justify-content: space-between;">
              <span style="color: var(--mx-text-muted);">Commodities:</span>
              <span>${o.supportedCommodities.join(', ')}</span>
            </div>
          </div>
        </div>
        <div style="display: flex; gap: 0.65rem;">
          <a href="/financing/opportunities/${o.opportunityId}" class="mx-btn mx-btn-primary" style="flex: 1; justify-content: center;">
            Check Eligibility &amp; Apply &rarr;
          </a>
        </div>
      </div>
    `;
  });

  const grid = `
    <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 1.25rem;">
      ${cards || '<div style="grid-column: 1/-1; padding: 2.5rem; text-align: center; color: var(--mx-text-muted);">No matching funding opportunities found.</div>'}
    </div>
  `;

  return renderAppShell({
    title: 'Financing & Grants Opportunities Catalog',
    description: 'Explore verified capital facilities from authorized financial institutions and agricultural funds',
    activeNavId: 'financing',
    breadcrumbs: [
      { label: 'Capital Hub', url: '/financing' },
      { label: 'Opportunities' }
    ],
    user: user as any,
    content: `
      ${filterBar}
      ${grid}
    `
  });
}

// ============================================================
// 3. OPPORTUNITY DETAIL & ELIGIBILITY CHECK VIEW
// ============================================================

export function renderOpportunityDetailView(
  opportunity: FinancingOpportunity,
  assessment?: EligibilityAssessmentResult,
  user?: { fullName: string; email?: string; activeRole?: string; partyId?: string }
): string {
  const headerCard = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: var(--mx-shadow-xs);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 0.85rem; flex-wrap: wrap;">
        <div>
          <div style="display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.5rem;">
            ${renderBadge({ label: opportunity.opportunityType.replace('_', ' '), tone: getOppTypeTone(opportunity.opportunityType) })}
            ${renderBadge({ label: opportunity.status, tone: opportunity.status === 'PUBLISHED' ? 'success' : 'neutral' })}
          </div>
          <h2 style="margin: 0 0 0.35rem; font-size: 1.35rem; font-weight: 700; color: var(--mx-text-heading);">${opportunity.title}</h2>
          <div style="font-size: 0.85rem; color: var(--mx-text-secondary);">
            Provided by <strong>${opportunity.providerName}</strong> &bull; Source: ${opportunity.source} &bull; Rule Version: <code>${opportunity.ruleVersion}</code>
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); font-weight: 600; text-transform: uppercase;">Funding Allocation</div>
          <div style="font-size: 1.4rem; font-weight: 800; color: var(--mx-brand-accent);">
            ${formatMoney(opportunity.minAmount, opportunity.currency)} - ${formatMoney(opportunity.maxAmount, opportunity.currency)}
          </div>
          ${opportunity.interestRatePct !== undefined ? `<div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.15rem;">Interest: ${opportunity.interestRatePct}% p.a.</div>` : ''}
        </div>
      </div>
      <p style="margin: 0; font-size: 0.9rem; color: var(--mx-text-body); line-height: 1.55;">${opportunity.description}</p>
    </div>
  `;

  // Specification Specs
  const specs = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
      ${renderCard({
        title: 'Geographic & Crop Eligibility',
        content: `
          <div style="font-size: 0.85rem; margin-bottom: 0.5rem;"><strong>Supported Regions:</strong> ${opportunity.supportedLocations.join(', ')}</div>
          <div style="font-size: 0.85rem; margin-bottom: 0.5rem;"><strong>Supported Commodities:</strong> ${opportunity.supportedCommodities.join(', ')}</div>
          <div style="font-size: 0.85rem;"><strong>Target Groups:</strong> ${opportunity.targetParticipants.join(', ')}</div>
        `
      })}
      ${renderCard({
        title: 'Mandatory Application Documents',
        content: `
          <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.85rem; color: var(--mx-text-body);">
            ${opportunity.requiredDocuments.map(d => `<li style="margin-bottom: 0.25rem;"><code>${d}</code></li>`).join('')}
          </ul>
        `
      })}
      ${renderCard({
        title: 'Terms & Conditions',
        content: `
          <div style="font-size: 0.825rem; color: var(--mx-text-secondary); line-height: 1.45;">${opportunity.termsAndConditions}</div>
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 0.5rem;">Closing Date: ${new Date(opportunity.applicationClosingDate).toLocaleDateString()}</div>
        `
      })}
    </div>
  `;

  // Eligibility Result Card (if assessed)
  let assessmentSection = '';
  if (assessment) {
    const rulesList = assessment.ruleEvaluations.map(r => `
      <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.75rem 1rem; border-bottom: 1px solid var(--mx-border); font-size: 0.85rem;">
        <div>
          <div style="font-weight: 600; color: var(--mx-text-heading);">${r.ruleTitle}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted);">${r.explanation}</div>
        </div>
        <div>
          ${renderBadge({
            label: r.status,
            tone: r.status === 'PASSED' ? 'success' : r.status === 'ACTION_REQUIRED' ? 'warning' : 'danger'
          })}
        </div>
      </div>
    `).join('');

    assessmentSection = `
      <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.35rem; margin-bottom: 1.5rem; box-shadow: var(--mx-shadow-xs);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.075rem; font-weight: 700; color: var(--mx-text-heading);">Algorithmic Eligibility Evaluation</h3>
            <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Evaluated against Rule Engine ${assessment.ruleVersion}</div>
          </div>
          <div>
            ${renderBadge({
              label: assessment.status.replace(/_/g, ' '),
              tone: assessment.status === 'ELIGIBLE' ? 'success' : assessment.status === 'ADDITIONAL_INFO_REQUIRED' ? 'warning' : 'danger'
            })}
          </div>
        </div>
        <div style="background: var(--mx-surface-muted); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-sm); margin-bottom: 0.85rem;">
          ${rulesList}
        </div>
        <div style="font-size: 0.75rem; color: var(--mx-text-muted); font-style: italic;">
          ${assessment.disclaimer}
        </div>
      </div>
    `;
  }

  // Application Submission Drawer / Form
  const applicationForm = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: var(--mx-shadow-xs);">
      <h3 style="margin: 0 0 1rem; font-size: 1.1rem; font-weight: 700; color: var(--mx-text-heading);">Apply for this Facility</h3>
      <form action="/api/v1/financing/applications" method="POST" style="display: grid; gap: 1rem;">
        <input type="hidden" name="opportunityId" value="${opportunity.opportunityId}">
        <input type="hidden" name="participantId" value="part_001">
        
        <div>
          <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
            Requested Funding Amount (${opportunity.currency})
          </label>
          <input type="number" name="requestedAmount" min="${opportunity.minAmount}" max="${opportunity.maxAmount}" value="${opportunity.minAmount}" required class="mx-input" style="width: 100%;">
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Min: ${formatMoney(opportunity.minAmount, opportunity.currency)} &bull; Max: ${formatMoney(opportunity.maxAmount, opportunity.currency)}</div>
        </div>

        <div>
          <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
            Funding Purpose &amp; Utilization Plan
          </label>
          <textarea name="purpose" rows="3" required placeholder="Describe how funding will be utilized (e.g., procurement of certified seed varieties, land clearing, solar water pump installation)..." class="mx-input" style="width: 100%; font-family: inherit;"></textarea>
        </div>

        <div>
          <label style="display: block; font-size: 0.85rem; font-weight: 600; color: var(--mx-text-heading); margin-bottom: 0.35rem;">
            Tenor / Repayment Term (Months)
          </label>
          <input type="number" name="tenorMonths" value="${opportunity.tenorMonthsMax || 12}" class="mx-input" style="width: 100%;">
        </div>

        <div style="display: flex; gap: 0.75rem; margin-top: 0.35rem;">
          <button type="submit" name="submitDirectly" value="true" class="mx-btn mx-btn-primary">
            Submit Application Directly
          </button>
          <button type="submit" name="submitDirectly" value="false" class="mx-btn mx-btn-secondary">
            Save as Draft
          </button>
        </div>
      </form>
    </div>
  `;

  return renderAppShell({
    title: opportunity.title,
    description: `Facility details and application instructions provided by ${opportunity.providerName}`,
    activeNavId: 'financing',
    breadcrumbs: [
      { label: 'Capital Hub', url: '/financing' },
      { label: 'Opportunities', url: '/financing/opportunities' },
      { label: opportunity.title }
    ],
    user: user as any,
    content: `
      ${headerCard}
      ${specs}
      ${assessmentSection}
      ${applicationForm}
    `
  });
}

// ============================================================
// 4. FINANCING-READINESS PROFILE & INTELLIGENCE DOSSIER (FRI)
// ============================================================

export function renderReadinessProfileView(
  profile: FinancingReadinessProfileDetails,
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const headerCard = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.5rem; margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; box-shadow: var(--mx-shadow-xs);">
      <div>
        <div style="display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.45rem;">
          ${renderBadge({ label: profile.participantType, tone: 'info' })}
          ${renderBadge({ label: `KYC: ${profile.kycTier}`, tone: profile.kycTier === 'TIER_1_BASIC' ? 'warning' : 'success' })}
        </div>
        <h2 style="margin: 0 0 0.35rem; font-size: 1.35rem; font-weight: 700; color: var(--mx-text-heading);">${profile.fullName}</h2>
        <div style="font-size: 0.85rem; color: var(--mx-text-muted);">
          Participant ID: <code>${profile.participantId}</code> &bull; Evaluated At: ${new Date(profile.evaluatedAt).toLocaleString()}
        </div>
      </div>
      <div style="display: flex; gap: 1.25rem; align-items: center;">
        <div style="text-align: right;">
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); font-weight: 600; text-transform: uppercase;">Financing Readiness Index</div>
          <div style="font-size: 2rem; font-weight: 800; color: var(--mx-text-heading); line-height: 1.1;">${profile.overallReadinessScore}<span style="font-size: 1rem; color: var(--mx-text-muted); font-weight: 500;">/100</span></div>
          <div style="margin-top: 0.25rem;">${renderBadge({ label: profile.riskRating, tone: profile.riskRating === 'PRIME_A' || profile.riskRating === 'GROWTH_B' ? 'success' : 'warning' })}</div>
        </div>
      </div>
    </div>
  `;

  // Summary KPIs
  const summaryKpis = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
      ${renderCard({
        title: 'Cultivated Hectares',
        content: `<div style="font-size: 1.4rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${profile.totalHectares} ha</div><div style="font-size: 0.8rem; color: var(--mx-text-muted);">Across ${profile.totalFarmsCount} mapped farm plots</div>`
      })}
      ${renderCard({
        title: 'Harvest Intake Track Record',
        content: `<div style="font-size: 1.4rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${profile.totalHarvestTons} MT</div><div style="font-size: 0.8rem; color: var(--mx-text-muted);">From ${profile.historicalHarvestsCount} verified intake events</div>`
      })}
      ${renderCard({
        title: 'Settled Trade Revenue',
        content: `<div style="font-size: 1.4rem; font-weight: 800; color: var(--mx-brand-accent); margin-top: 0.25rem;">${formatMoney(profile.marketplaceSalesVolume)}</div><div style="font-size: 0.8rem; color: var(--mx-text-muted);">Marketplace transaction volume</div>`
      })}
      ${renderCard({
        title: 'Credit Capacity Ceiling (Est.)',
        content: `<div style="font-size: 1.4rem; font-weight: 800; color: var(--mx-brand-primary); margin-top: 0.25rem;">${formatMoney(profile.creditCapacityCeilingEstimate)}</div><div style="font-size: 0.8rem; color: var(--mx-text-muted);">Based on annual turnover factor</div>`
      })}
    </div>
  `;

  // Factors List
  let factorCards = '';
  profile.factors.forEach(f => {
    factorCards += `
      <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.15rem; display: flex; justify-content: space-between; align-items: center; gap: 1rem;">
        <div style="flex: 1;">
          <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.25rem;">
            <strong style="font-size: 0.95rem; color: var(--mx-text-heading);">${f.title}</strong>
            ${renderBadge({ label: f.status, tone: f.status === 'EXCELLENT' ? 'success' : f.status === 'GOOD' ? 'info' : 'warning' })}
          </div>
          <div style="font-size: 0.85rem; color: var(--mx-text-secondary);">${f.details}</div>
          ${f.limitationNote ? `<div style="font-size: 0.8rem; color: var(--mx-danger-text); margin-top: 0.25rem;">⚠️ ${f.limitationNote}</div>` : ''}
        </div>
        <div style="text-align: right;">
          <div style="font-size: 1.25rem; font-weight: 800; color: var(--mx-text-heading);">${f.score}<span style="font-size: 0.8rem; color: var(--mx-text-muted);">/100</span></div>
          <div style="font-size: 0.75rem; color: var(--mx-text-muted);">Weight: ${(f.weight * 100).toFixed(0)}%</div>
        </div>
      </div>
    `;
  });

  const factorsSection = `
    <div style="margin-bottom: 1.5rem;">
      <h3 style="margin: 0 0 0.85rem; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">Readiness Factor Diagnostic Breakdown</h3>
      <div style="display: grid; gap: 0.75rem;">
        ${factorCards}
      </div>
    </div>
  `;

  // Actionable Recommendations
  const recommendationsSection = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; margin-bottom: 1.5rem;">
      <h3 style="margin: 0 0 0.65rem; font-size: 1rem; font-weight: 700; color: var(--mx-text-heading);">Recommended Steps to Unlock Higher Capital Facilities</h3>
      <ul style="margin: 0; padding-left: 1.25rem; font-size: 0.85rem; color: var(--mx-text-body); line-height: 1.6;">
        ${profile.recommendations.map(r => `<li>${r}</li>`).join('') || '<li>Your profile and agronomic evidence are up to date! Explore open capital opportunities above.</li>'}
      </ul>
      <div style="margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid var(--mx-border); font-size: 0.75rem; color: var(--mx-text-muted); font-style: italic;">
        ${profile.disclaimer}
      </div>
    </div>
  `;

  return renderAppShell({
    title: 'Financing Readiness Dossier (FRI)',
    description: 'Explainable agricultural evidence breakdown and credit readiness index',
    activeNavId: 'financing',
    breadcrumbs: [
      { label: 'Capital Hub', url: '/financing' },
      { label: 'Readiness Dossier' }
    ],
    user: user as any,
    content: `
      ${headerCard}
      ${summaryKpis}
      ${factorsSection}
      ${recommendationsSection}
    `
  });
}

// ============================================================
// 5. APPLICATION REGISTER & TRACKING WORKSPACE
// ============================================================

export function renderApplicationsRegisterView(
  applications: FinancingApplication[],
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const rows = applications.map(a => ({
    reference: `<strong>${a.applicationReference}</strong>`,
    applicant: `${a.applicantName} <div style="font-size: 0.75rem; color: var(--mx-text-muted);">${a.participantId}</div>`,
    opportunity: a.opportunityTitle,
    provider: a.providerName,
    requested: formatMoney(a.requestedAmount, a.currency),
    status: renderBadge({ label: a.status.replace(/_/g, ' '), tone: getAppStatusTone(a.status) }),
    date: new Date(a.createdAt).toLocaleDateString(),
    action: `<a href="/financing/applications/${a.applicationId}" class="mx-btn mx-btn-primary mx-btn-sm">Review Dossier &rarr;</a>`
  }));

  return renderAppShell({
    title: 'Financing & Grants Applications Register',
    description: 'Track application lifecycles, reviewer feedback, decisions, and confirmed disbursements',
    activeNavId: 'financing',
    breadcrumbs: [
      { label: 'Capital Hub', url: '/financing' },
      { label: 'Applications' }
    ],
    user: user as any,
    content: `
      <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.35rem; margin-bottom: 1.5rem; box-shadow: var(--mx-shadow-xs);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; gap: 0.75rem;">
          <div>
            <h3 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: var(--mx-text-heading);">Application Submissions Pipeline</h3>
            <div style="font-size: 0.85rem; color: var(--mx-text-muted);">Showing ${applications.length} submitted or in-review applications</div>
          </div>
          <div style="display: flex; gap: 0.65rem;">
            <a href="/financing" class="mx-btn mx-btn-secondary">&larr; Back to Hub</a>
            <a href="/financing/opportunities" class="mx-btn mx-btn-primary">
              + New Application
            </a>
          </div>
        </div>
        ${renderTable({
          columns: [
            { key: 'reference', label: 'Reference' },
            { key: 'applicant', label: 'Applicant' },
            { key: 'opportunity', label: 'Target Facility' },
            { key: 'provider', label: 'Funding Provider' },
            { key: 'requested', label: 'Requested' },
            { key: 'status', label: 'Status' },
            { key: 'date', label: 'Submitted' },
            { key: 'action', label: 'Action' }
          ],
          data: rows,
          emptyMessage: 'No applications found in the register.'
        })}
      </div>
    `
  });
}

// ============================================================
// 6. APPLICATION DETAIL & DOSSIER VIEW
// ============================================================

export function renderApplicationDetailView(
  application: FinancingApplication,
  isReviewer: boolean,
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const headerCard = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: var(--mx-shadow-xs);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap;">
        <div>
          <div style="display: flex; gap: 0.5rem; align-items: center; margin-bottom: 0.45rem;">
            ${renderBadge({ label: application.status.replace(/_/g, ' '), tone: getAppStatusTone(application.status) })}
            ${renderBadge({ label: application.opportunityType.replace('_', ' '), tone: 'neutral' })}
          </div>
          <h2 style="margin: 0 0 0.35rem; font-size: 1.35rem; font-weight: 700; color: var(--mx-text-heading);">${application.applicationReference}</h2>
          <div style="font-size: 0.85rem; color: var(--mx-text-secondary);">
            Applicant: <strong>${application.applicantName}</strong> (<code>${application.participantId}</code>) &bull; Facility: <strong>${application.opportunityTitle}</strong> (${application.providerName})
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 0.78rem; color: var(--mx-text-muted); font-weight: 600; text-transform: uppercase;">Requested Funding</div>
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-text-heading);">
            ${formatMoney(application.requestedAmount, application.currency)}
          </div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Submitted: ${new Date(application.createdAt).toLocaleDateString()}</div>
        </div>
      </div>
    </div>
  `;

  // Funding Decision Card (if approved or declined)
  let decisionSection = '';
  if (application.fundingDecision) {
    const d = application.fundingDecision;
    decisionSection = `
      <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; margin-bottom: 1.5rem;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
          <h3 style="margin: 0; font-size: 1.075rem; font-weight: 700; color: var(--mx-text-heading);">Authorized Funding Decision</h3>
          ${renderBadge({ label: d.decision, tone: d.decision === 'APPROVED' ? 'success' : 'danger' })}
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 0.75rem; background: var(--mx-surface-muted); padding: 0.9rem; border-radius: var(--mx-radius-sm); font-size: 0.85rem;">
          ${d.approvedAmount ? `<div><strong>Approved Amount:</strong> ${formatMoney(d.approvedAmount, d.currency || 'NGN')}</div>` : ''}
          ${d.interestRatePct !== undefined ? `<div><strong>Interest Rate:</strong> ${d.interestRatePct}% p.a.</div>` : ''}
          ${d.tenorMonths ? `<div><strong>Tenor:</strong> ${d.tenorMonths} months</div>` : ''}
          <div><strong>Decided By:</strong> ${d.decidedByUserEmail}</div>
          <div><strong>Date:</strong> ${new Date(d.decidedAt).toLocaleString()}</div>
        </div>
        ${d.rejectionReason ? `<div style="margin-top: 0.75rem; color: var(--mx-danger-text); font-size: 0.85rem;"><strong>Decline Reason:</strong> ${d.rejectionReason}</div>` : ''}
        ${d.termsAndConditions ? `<div style="margin-top: 0.65rem; font-size: 0.8rem; color: var(--mx-text-secondary);"><strong>Terms:</strong> ${d.termsAndConditions}</div>` : ''}
      </div>
    `;
  }

  // Disbursements Ledger
  let disbursementRows = (application.disbursements || []).map(d => ({
    reference: `<code>${d.disbursementReference}</code>`,
    amount: formatMoney(d.amount, d.currency),
    method: d.disbursementMethod,
    status: renderBadge({ label: d.status, tone: d.status === 'CONFIRMED' ? 'success' : 'warning' }),
    date: d.confirmedAt ? new Date(d.confirmedAt).toLocaleDateString() : 'Scheduled',
    externalRef: d.externalTransactionRef || '-'
  }));

  const disbursementsSection = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; margin-bottom: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.85rem;">
        <div>
          <h3 style="margin: 0; font-size: 1.075rem; font-weight: 700; color: var(--mx-text-heading);">Confirmed Disbursements &amp; Payment Rails</h3>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted);">Distinguishes approved funding from confirmed bank or wallet disbursement</div>
        </div>
      </div>
      ${renderTable({
        columns: [
          { key: 'reference', label: 'Disbursement Ref' },
          { key: 'amount', label: 'Amount' },
          { key: 'method', label: 'Channel' },
          { key: 'status', label: 'Status' },
          { key: 'date', label: 'Date' },
          { key: 'externalRef', label: 'External Ref' }
        ],
        data: disbursementRows,
        emptyMessage: 'No disbursements recorded for this application yet.'
      })}
    </div>
  `;

  // Attached Documents Table
  const docRows = application.attachedDocuments.map(d => ({
    type: `<strong>${d.docType}</strong>`,
    filename: d.fileName,
    status: renderBadge({ label: d.status, tone: d.status === 'VERIFIED' ? 'success' : 'warning' }),
    date: new Date(d.uploadedAt).toLocaleDateString(),
    link: `<a href="${d.fileUrl}" target="_blank" class="mx-btn mx-btn-secondary mx-btn-sm">Download / View &rarr;</a>`
  }));

  const docsSection = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; margin-bottom: 1.5rem;">
      <h3 style="margin: 0 0 0.85rem; font-size: 1.075rem; font-weight: 700; color: var(--mx-text-heading);">Compliance &amp; Supporting Documents</h3>
      ${renderTable({
        columns: [
          { key: 'type', label: 'Document Type' },
          { key: 'filename', label: 'File Name' },
          { key: 'status', label: 'Status' },
          { key: 'date', label: 'Uploaded' },
          { key: 'link', label: 'Document File' }
        ],
        data: docRows,
        emptyMessage: 'No documents attached.'
      })}
    </div>
  `;

  // Reviewer Decision & Info Request Actions (Reviewer Only)
  let reviewerControls = '';
  if (isReviewer && application.status !== 'APPROVED' && application.status !== 'DECLINED') {
    reviewerControls = `
      <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; margin-bottom: 1.5rem;">
        <h3 style="margin: 0 0 0.85rem; font-size: 1.075rem; font-weight: 700; color: var(--mx-text-heading);">Reviewer Actions &amp; Decision Desk</h3>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 1.25rem;">
          <!-- Request Info Form -->
          <form action="/api/v1/financing/applications/${application.applicationId}/request-info" method="POST" style="border: 1px solid var(--mx-border); padding: 1rem; border-radius: var(--mx-radius-sm);">
            <strong style="font-size: 0.9rem; color: var(--mx-text-heading);">Request Additional Information</strong>
            <p style="font-size: 0.8rem; color: var(--mx-text-muted); margin: 0.25rem 0 0.65rem;">Ask the applicant for missing documents or clarification.</p>
            <textarea name="message" rows="2" required placeholder="Specify what information or document is required..." class="mx-input" style="width: 100%; font-family: inherit; margin-bottom: 0.65rem;"></textarea>
            <button type="submit" class="mx-btn mx-btn-secondary">
              Send Request to Applicant
            </button>
          </form>

          <!-- Make Decision Form -->
          <form action="/api/v1/financing/applications/${application.applicationId}/decision" method="POST" style="border: 1px solid var(--mx-border); padding: 1rem; border-radius: var(--mx-radius-sm);">
            <strong style="font-size: 0.9rem; color: var(--mx-text-heading);">Record Authorized Decision</strong>
            <p style="font-size: 0.8rem; color: var(--mx-text-muted); margin: 0.25rem 0 0.65rem;">Officially approve or decline this application.</p>
            <div style="display: flex; gap: 0.65rem; margin-bottom: 0.65rem;">
              <select name="decision" class="mx-input">
                <option value="APPROVED">Approve Application</option>
                <option value="DECLINED">Decline Application</option>
              </select>
              <input type="number" name="approvedAmount" value="${application.requestedAmount}" placeholder="Approved Amount" class="mx-input" style="flex: 1;">
            </div>
            <textarea name="notes" rows="2" placeholder="Decision rationale / internal notes..." class="mx-input" style="width: 100%; font-family: inherit; margin-bottom: 0.65rem;"></textarea>
            <button type="submit" class="mx-btn mx-btn-primary">
              Submit Final Decision
            </button>
          </form>
        </div>
      </div>
    `;
  }

  // Timeline Events
  const timelineEvents = application.timeline.map(e => `
    <div style="display: flex; gap: 0.75rem; margin-bottom: 0.9rem;">
      <div style="width: 10px; height: 10px; border-radius: 50%; background: var(--mx-brand-accent); margin-top: 5px;"></div>
      <div>
        <div style="font-size: 0.85rem; font-weight: 600; color: var(--mx-text-heading);">${e.event.replace(/_/g, ' ')}</div>
        <div style="font-size: 0.78rem; color: var(--mx-text-muted);">${new Date(e.timestamp).toLocaleString()} &bull; Actor: ${e.actorRole}</div>
        ${e.notes ? `<div style="font-size: 0.8rem; color: var(--mx-text-secondary); margin-top: 0.15rem;">${e.notes}</div>` : ''}
      </div>
    </div>
  `).join('');

  const timelineSection = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem;">
      <h3 style="margin: 0 0 0.85rem; font-size: 1.075rem; font-weight: 700; color: var(--mx-text-heading);">Application History &amp; Audit Trail</h3>
      <div style="border-left: 2px solid var(--mx-border); margin-left: 5px; padding-left: 12px;">
        ${timelineEvents}
      </div>
    </div>
  `;

  return renderAppShell({
    title: `Application ${application.applicationReference}`,
    description: `Review dossier for ${application.applicantName}`,
    activeNavId: 'financing',
    breadcrumbs: [
      { label: 'Capital Hub', url: '/financing' },
      { label: 'Applications', url: '/financing/applications' },
      { label: application.applicationReference }
    ],
    user: user as any,
    content: `
      ${headerCard}
      ${decisionSection}
      ${disbursementsSection}
      ${docsSection}
      ${reviewerControls}
      ${timelineSection}
    `
  });
}

// ============================================================
// 7. PORTFOLIO & PROGRAMME ANALYTICS VIEW
// ============================================================

export function renderFinancingAnalyticsView(
  analytics: FinancingPortfolioAnalytics,
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const kpis = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
      ${renderCard({
        title: 'Total Capital Requested',
        content: `
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${formatMoney(analytics.totalRequestedFunding, analytics.currency)}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Across ${analytics.totalApplications} total applications</div>
        `
      })}
      ${renderCard({
        title: 'Approved Funding',
        content: `
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-accent); margin-top: 0.25rem;">${formatMoney(analytics.totalApprovedFunding, analytics.currency)}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Conversion: ${analytics.approvalRatePct}% approval rate</div>
        `
      })}
      ${renderCard({
        title: 'Confirmed Disbursements',
        content: `
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-brand-primary); margin-top: 0.25rem;">${formatMoney(analytics.totalConfirmedDisbursed, analytics.currency)}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Cleared bank &amp; wallet payouts</div>
        `
      })}
      ${renderCard({
        title: 'Average Turnaround',
        content: `
          <div style="font-size: 1.5rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${analytics.averageProcessingDays} Days</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Desk review to final decision</div>
        `
      })}
    </div>
  `;

  return renderAppShell({
    title: 'Financing & Grants Portfolio Analytics',
    description: 'Executive intelligence on capital allocation, approval conversions, and disbursement health',
    activeNavId: 'financing',
    breadcrumbs: [
      { label: 'Capital Hub', url: '/financing' },
      { label: 'Analytics' }
    ],
    user: user as any,
    content: `
      ${kpis}
      <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; font-size: 0.85rem; color: var(--mx-text-secondary);">
        <strong style="color: var(--mx-text-heading);">Portfolio Insights:</strong> ${analytics.publishedOpportunities} active financing programs are currently available across ${analytics.activeProvidersCount} verified funding partners. Confirmed disbursements are strictly verified against actual bank/wallet transaction receipts.
      </div>
    `
  });
}

