import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import { renderIcon } from '../icons.ts';
import type {
  QualityDashboardData,
  QualityInspection,
  QualityStandard,
  LotQualityHistory,
  QualityGrade,
  InspectionStatus
} from '../../types/entities.ts';

function getStatusTone(status: InspectionStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'APPROVED':
    case 'COMPLETED':
    case 'RELEASED':
      return 'success';
    case 'REQUESTED':
    case 'SCHEDULED':
    case 'SAMPLED':
    case 'IN_PROGRESS':
      return 'info';
    case 'UNDER_REVIEW':
    case 'CONDITIONAL':
      return 'warning';
    case 'QUARANTINED':
    case 'REJECTED':
    case 'DISPOSED':
      return 'danger';
    default:
      return 'neutral';
  }
}

function getGradeTone(grade?: QualityGrade): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (grade) {
    case 'GRADE_1':
      return 'success';
    case 'GRADE_2':
      return 'info';
    case 'GRADE_3':
      return 'warning';
    case 'REJECTED':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function renderQualityDashboard(data: QualityDashboardData, userContext: any): string {
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem;">
            <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading); font-weight: 700;">
              Quality Control &amp; Grading
            </h2>
            ${renderBadge({ label: 'CENTRALIZED QA ENGINE', tone: 'success' })}
          </div>
          <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
            Authoritative inspection lifecycle, automated grading, moisture compliance, and quarantine management.
          </p>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <button class="mx-btn mx-btn-secondary" onclick="window.location.href='/quality/standards'" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('shield-check', { size: 16 })}
            <span>View Standards</span>
          </button>
          <button class="mx-btn mx-btn-secondary" onclick="window.location.href='/inventory'" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('package', { size: 16 })}
            <span>Physical Inventory</span>
          </button>
          <button class="mx-btn mx-btn-primary" onclick="if(window.showToast)window.showToast('Use POST /api/v1/quality/inspections to request automated inspection');else console.log('Request inspection');" style="display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('plus', { size: 16 })}
            <span>Request Inspection</span>
          </button>
        </div>
      </header>

      <!-- KPI METRIC CARDS -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Total Inspections',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-brand-primary); font-weight: 700;">${data.totalInspections}</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">${data.pendingInspections} pending / in-progress</span>
          </div>`
        })}
        ${renderCard({
          title: 'Overall Pass Rate',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-semantic-success); font-weight: 700;">${data.passRatePct}%</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Grade 1 &amp; Grade 2 acceptance</span>
          </div>`
        })}
        ${renderCard({
          title: 'Quarantine & Rejection',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: ${(data.quarantinedInspections > 0 || data.rejectionRatePct > 0) ? 'var(--mx-semantic-danger)' : 'var(--mx-text-muted)'}; font-weight: 700;">${data.quarantinedInspections}</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">${data.rejectionRatePct}% rejection rate</span>
          </div>`
        })}
        ${renderCard({
          title: 'Average Quality Score',
          content: `<div style="display: flex; flex-direction: column;">
            <h3 style="font-size: 2rem; margin: 0; color: var(--mx-brand-primary); font-weight: 700;">${data.averageQualityScore} / 100</h3>
            <span style="font-size: 0.75rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Deterministic ACE evaluation</span>
          </div>`
        })}
      </div>

      <!-- COMMODITY BREAKDOWN & GRADE PROFILE -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.5rem;">
        ${renderCard({
          title: 'Grade Distribution Across All Lots',
          content: `
            <div style="display: flex; flex-direction: column; gap: 0.75rem;">
              <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--mx-border-subtle); padding-bottom: 0.5rem;">
                <span style="font-weight: 600;">Grade 1 (Export Premium)</span>
                <div>
                  <span style="font-weight: 700; margin-right: 0.5rem;">${data.gradeDistribution.GRADE_1}</span>
                  ${renderBadge({ label: 'PREMIUM', tone: 'success' })}
                </div>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--mx-border-subtle); padding-bottom: 0.5rem;">
                <span style="font-weight: 600;">Grade 2 (Standard Milling)</span>
                <div>
                  <span style="font-weight: 700; margin-right: 0.5rem;">${data.gradeDistribution.GRADE_2}</span>
                  ${renderBadge({ label: 'STANDARD', tone: 'info' })}
                </div>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--mx-border-subtle); padding-bottom: 0.5rem;">
                <span style="font-weight: 600;">Grade 3 (Feed / Industrial)</span>
                <div>
                  <span style="font-weight: 700; margin-right: 0.5rem;">${data.gradeDistribution.GRADE_3}</span>
                  ${renderBadge({ label: 'DISCOUNT', tone: 'warning' })}
                </div>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <span style="font-weight: 600;">Rejected / Quarantine</span>
                <div>
                  <span style="font-weight: 700; margin-right: 0.5rem;">${data.gradeDistribution.REJECTED}</span>
                  ${renderBadge({ label: 'REJECTED', tone: 'danger' })}
                </div>
              </div>
            </div>
          `
        })}

        ${renderCard({
          title: 'Commodity Quality Performance',
          content: renderTable({
            columns: [
              { key: 'commodity', header: 'Commodity' },
              { key: 'inspections', header: 'Inspections' },
              { key: 'passRate', header: 'Pass Rate' },
              { key: 'avgScore', header: 'Avg Score' }
            ],
            data: data.commodityBreakdown.map(c => ({
              commodity: `<strong>${c.commodityCode}</strong>`,
              inspections: c.inspectionCount,
              passRate: renderBadge({ label: `${c.passRatePct}%`, tone: c.passRatePct >= 80 ? 'success' : 'warning' }),
              avgScore: `${c.avgScore} / 100`
            }))
          })
        })}
      </div>

      <!-- RECENT INSPECTIONS TABLE -->
      ${renderCard({
        title: 'Recent Quality Inspections',
        content: renderTable({
          columns: [
            { key: 'inspNum', header: 'Inspection #' },
            { key: 'commodity', header: 'Commodity' },
            { key: 'lot', header: 'Lot Identifier' },
            { key: 'stage', header: 'Stage' },
            { key: 'grade', header: 'Calculated Grade' },
            { key: 'score', header: 'Score' },
            { key: 'status', header: 'Status' },
            { key: 'actions', header: 'Actions' }
          ],
          data: data.recentInspections.map(i => ({
            inspNum: `<a href="/quality/inspections/${i.inspectionId}" style="color: var(--mx-brand-primary); font-weight: 600;">${i.inspectionNumber}</a>`,
            commodity: `<strong>${i.commodityCode}</strong>`,
            lot: `<a href="/inventory/traceability/${i.lotId}" style="color: var(--mx-brand-primary);">${i.lotId}</a>`,
            stage: `<span style="font-size: 0.8125rem;">${i.stage}</span>`,
            grade: renderBadge({ label: i.finalGrade || i.evaluation?.calculatedGrade || 'PENDING', tone: getGradeTone(i.finalGrade || i.evaluation?.calculatedGrade) }),
            score: i.evaluation ? `${i.evaluation.compositeQualityScore} / 100` : '<span style="color: var(--mx-text-muted);">-</span>',
            status: renderBadge({ label: i.status, tone: getStatusTone(i.status) }),
            actions: `<a href="/quality/inspections/${i.inspectionId}" class="mx-btn mx-btn--small mx-btn--secondary" style="text-decoration: none;">View Detail</a>`
          }))
        })
      })}
    </div>
  `;

  return renderAppShell({
    title: 'Quality Control & Grading | MATIP',
    activeNavId: 'quality',
    userRole: userContext?.roles?.[0] || 'QUALITY_INSPECTOR',
    user: userContext ? {
      fullName: userContext.fullName || (userContext.user ? `${userContext.user.firstName} ${userContext.user.lastName}` : undefined),
      roles: userContext.roles,
      activeRole: userContext.activeRole || userContext.roles?.[0],
      partyId: userContext.partyId || userContext.party?.partyId || userContext.user?.partyId
    } : undefined,
    content
  });
}

export function renderInspectionDetailView(
  inspection: QualityInspection,
  standard?: QualityStandard,
  userContext?: any
): string {
  const evalResult = inspection.evaluation;

  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div>
          <a href="/quality" style="color: var(--mx-text-muted); font-size: 0.875rem; text-decoration: none;">&larr; Back to Quality Dashboard</a>
          <div style="display: flex; align-items: center; gap: 0.75rem; margin-top: 0.25rem;">
            <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading); font-weight: 700;">
              Inspection Detail: ${inspection.inspectionNumber}
            </h2>
            ${renderBadge({ label: inspection.status, tone: getStatusTone(inspection.status) })}
            ${inspection.finalGrade ? renderBadge({ label: inspection.finalGrade, tone: getGradeTone(inspection.finalGrade) }) : ''}
          </div>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
          <a href="/inventory/traceability/${inspection.lotId}" class="mx-btn mx-btn--secondary" style="text-decoration: none;">View Lot Traceability</a>
          ${inspection.status === 'UNDER_REVIEW' ? `<button class="mx-btn mx-btn--primary" onclick="if(window.showToast)window.showToast('Approve inspection via POST /api/v1/quality/inspections/${inspection.inspectionId}/review');else console.log('Approve inspection');">Approve Inspection</button>` : ''}
          ${inspection.status === 'QUARANTINED' ? `<button class="mx-btn mx-btn--danger" onclick="if(window.showToast)window.showToast('Release quarantine via POST /api/v1/quality/inspections/${inspection.inspectionId}/release-quarantine');else console.log('Release quarantine');">Release Quarantine</button>` : ''}
        </div>
      </div>

      <!-- INSPECTION OVERVIEW CARDS -->
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem;">
        ${renderCard({
          title: 'Commodity & Lot',
          content: `<div>
            <div style="font-size: 1.25rem; font-weight: 700; color: var(--mx-brand-primary);">${inspection.commodityCode}</div>
            <div style="font-size: 0.875rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Lot ID: ${inspection.lotId}</div>
            <div style="font-size: 0.8125rem; color: var(--mx-text-muted);">Stage: <strong>${inspection.stage}</strong></div>
          </div>`
        })}
        ${renderCard({
          title: 'Automated ACE Quality Evaluation',
          content: `<div>
            <div style="font-size: 1.75rem; font-weight: 700; color: ${evalResult?.isPassing ? 'var(--mx-semantic-success)' : 'var(--mx-semantic-danger)'};">
              ${evalResult ? `${evalResult.compositeQualityScore} / 100` : 'Pending'}
            </div>
            <div style="font-size: 0.8125rem; color: var(--mx-text-muted); margin-top: 0.25rem;">
              Decision: <strong>${evalResult?.decision || 'IN PROGRESS'}</strong>
            </div>
          </div>`
        })}
        ${renderCard({
          title: 'Commercial Price Multiplier',
          content: `<div>
            <div style="font-size: 1.75rem; font-weight: 700; color: var(--mx-brand-primary);">
              ${evalResult ? `${(evalResult.qualityDiscountFactor * 100).toFixed(0)}%` : '100%'}
            </div>
            <div style="font-size: 0.8125rem; color: var(--mx-text-muted); margin-top: 0.25rem;">
              Factor: ${evalResult?.qualityDiscountFactor ?? 1.0}
            </div>
          </div>`
        })}
      </div>

      <!-- MEASUREMENTS BREAKDOWN -->
      ${renderCard({
        title: 'Raw Lab &amp; Field Measurements vs. Standard Specifications',
        content: renderTable({
          columns: [
            { key: 'attribute', header: 'Quality Attribute' },
            { key: 'measuredValue', header: 'Measured Value' },
            { key: 'unit', header: 'Unit' },
            { key: 'limits', header: 'Standard Specification' },
            { key: 'compliance', header: 'Status' }
          ],
          data: (inspection.measurements || []).map(m => {
            const attrDef = standard?.attributes.find(a => a.attributeCode === m.attributeCode);
            const limits = attrDef
              ? `Min: ${attrDef.minAcceptable ?? '-'}, Max: ${attrDef.maxAcceptable ?? '-'}, Target: ${attrDef.targetValue ?? '-'}`
              : 'Standard parameters';

            return {
              attribute: `<strong>${m.attributeCode}</strong>`,
              measuredValue: m.numericValue !== undefined ? m.numericValue : (m.stringValue || (m.booleanValue ? 'YES' : 'NO')),
              unit: m.unit,
              limits,
              compliance: renderBadge({ label: m.isCompliant ? 'COMPLIANT' : 'DEFECT / EXCEEDED', tone: m.isCompliant ? 'success' : 'danger' })
            };
          })
        })
      })}

      <!-- VIOLATIONS / NOTES -->
      ${evalResult && evalResult.violations.length > 0 ? renderCard({
        title: 'Quality Tolerances &amp; Violations Noted',
        content: `
          <ul style="margin: 0; padding-left: 1.25rem; color: var(--mx-semantic-danger);">
            ${evalResult.violations.map(v => `<li style="margin-bottom: 0.25rem;">${v}</li>`).join('')}
          </ul>
        `
      }) : ''}
    </div>
  `;

  return renderAppShell({
    title: `Inspection ${inspection.inspectionNumber} | MATIP`,
    activeNavId: 'quality',
    userRole: userContext?.roles?.[0] || 'QUALITY_INSPECTOR',
    user: userContext ? {
      fullName: userContext.fullName || (userContext.user ? `${userContext.user.firstName} ${userContext.user.lastName}` : undefined),
      roles: userContext.roles,
      activeRole: userContext.activeRole || userContext.roles?.[0],
      partyId: userContext.partyId || userContext.party?.partyId || userContext.user?.partyId
    } : undefined,
    content
  });
}

export function renderLotQualityHistoryView(
  history: LotQualityHistory,
  userContext?: any
): string {
  const content = `
    <div style="display: flex; flex-direction: column; gap: 1.5rem;">
      <header>
        <a href="/quality" style="color: var(--mx-text-muted); font-size: 0.875rem; text-decoration: none;">&larr; Back to Quality Dashboard</a>
        <div style="display: flex; align-items: center; gap: 0.75rem; margin-top: 0.25rem;">
          <h2 style="margin: 0; font-size: 1.75rem; color: var(--mx-text-heading); font-weight: 700;">
            Lot Quality Provenance &amp; History: ${history.lotId}
          </h2>
          ${history.currentGrade ? renderBadge({ label: history.currentGrade, tone: getGradeTone(history.currentGrade) }) : ''}
        </div>
        <p style="margin: 0.25rem 0 0 0; color: var(--mx-text-muted); font-size: 0.875rem;">
          Complete agricultural lifecycle quality history and testing timeline for lot <strong>${history.lotId}</strong>.
        </p>
      </header>

      ${renderCard({
        title: 'Inspection Lifecycle Records',
        content: renderTable({
          columns: [
            { key: 'inspectionNumber', header: 'Inspection #' },
            { key: 'date', header: 'Date & Time' },
            { key: 'stage', header: 'Stage' },
            { key: 'score', header: 'Score' },
            { key: 'grade', header: 'Assigned Grade' },
            { key: 'status', header: 'Outcome' },
            { key: 'actions', header: 'Action' }
          ],
          data: history.inspections.map(i => ({
            inspectionNumber: `<strong>${i.inspectionNumber}</strong>`,
            date: new Date(i.createdAt).toLocaleString(),
            stage: i.stage,
            score: i.evaluation ? `${i.evaluation.compositeQualityScore} / 100` : '-',
            grade: renderBadge({ label: i.finalGrade || i.evaluation?.calculatedGrade || 'PENDING', tone: getGradeTone(i.finalGrade || i.evaluation?.calculatedGrade) }),
            status: renderBadge({ label: i.status, tone: getStatusTone(i.status) }),
            actions: `<a href="/quality/inspections/${i.inspectionId}" class="mx-btn mx-btn--small mx-btn--secondary" style="text-decoration: none;">View</a>`
          }))
        })
      })}
    </div>
  `;

  return renderAppShell({
    title: `Lot Quality History ${history.lotCode} | MATIP`,
    activeNavId: 'quality',
    userRole: userContext?.roles?.[0] || 'QUALITY_INSPECTOR',
    user: userContext ? {
      fullName: userContext.fullName || (userContext.user ? `${userContext.user.firstName} ${userContext.user.lastName}` : undefined),
      roles: userContext.roles,
      activeRole: userContext.activeRole || userContext.roles?.[0],
      partyId: userContext.partyId || userContext.party?.partyId || userContext.user?.partyId
    } : undefined,
    content
  });
}
