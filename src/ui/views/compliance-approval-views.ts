/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 33 — Documents, Compliance & Approvals UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements accessible, responsive agricultural-enterprise interfaces:
 * 1. Central Workspace (7-Tab Approval & Compliance Queue)
 * 2. Approval Request Detail View (Step progression, timeline, anti-self-approval decision box)
 * 3. Document Detail & Versioning View (Metadata, checksums, secure download, review actions)
 * 4. Compliance Dashboard View (Entity assessments, requirements matrix, evidence status)
 */

import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import { renderButton } from '../components/buttons.ts';
import { renderIcon } from '../icons.ts';
import type {
  DocumentRecord,
  ComplianceRequirement,
  ComplianceAssessment,
  ApprovalRequest,
  ApprovalQueueMetrics
} from '../../types/compliance-approvals.ts';

// ============================================================
// BADGE & FORMATTING HELPERS
// ============================================================

export function getDocumentStatusTone(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'VERIFIED':
      return 'success';
    case 'SUBMITTED':
    case 'UNDER_REVIEW':
      return 'info';
    case 'EXPIRED':
      return 'warning';
    case 'REJECTED':
      return 'danger';
    case 'ARCHIVED':
    case 'DRAFT':
    default:
      return 'neutral';
  }
}

export function getApprovalStatusTone(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'APPROVED':
      return 'success';
    case 'SUBMITTED':
    case 'UNDER_REVIEW':
      return 'info';
    case 'RETURNED_FOR_CORRECTION':
      return 'warning';
    case 'REJECTED':
      return 'danger';
    case 'CANCELLED':
    case 'DRAFT':
    default:
      return 'neutral';
  }
}

export function getComplianceStatusTone(status: string): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'COMPLIANT':
      return 'success';
    case 'UNDER_REVIEW':
    case 'SUBMITTED':
      return 'info';
    case 'EXPIRED':
      return 'warning';
    case 'NON_COMPLIANT':
    case 'MISSING':
      return 'danger';
    case 'NOT_REQUIRED':
    default:
      return 'neutral';
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ============================================================
// 1. CENTRAL APPROVAL & COMPLIANCE WORKSPACE (7 TABS)
// ============================================================

export function renderComplianceApprovalsWorkspaceView(
  data: {
    activeTab?: string;
    metrics: ApprovalQueueMetrics;
    myRequests?: ApprovalRequest[];
    pendingApprovals?: ApprovalRequest[];
    documentsAwaitingReview?: DocumentRecord[];
    complianceIssues?: ComplianceAssessment[];
    expiringDocuments?: DocumentRecord[];
    rejectedRequests?: ApprovalRequest[];
    historyRequests?: ApprovalRequest[];
    allDocuments?: DocumentRecord[];
    requests?: ApprovalRequest[];
    documents?: DocumentRecord[];
    assessments?: ComplianceAssessment[];
  },
  user?: { fullName: string; email?: string; activeRole?: string; partyId?: string; roles?: string[] }
): string {
  const isApprover = user?.roles?.some(r => ['MADOX_ADMIN', 'FINANCIER', 'PROGRAMME_MANAGER', 'FIELD_OFFICER', 'WAREHOUSEMAN'].includes(r));
  const activeTab = (!data.activeTab || data.activeTab === 'pending_my_approval') ? 'pending' : data.activeTab;

  const pendingApprovals = data.pendingApprovals ?? (data.requests?.filter(r => ['SUBMITTED', 'UNDER_REVIEW'].includes(r.status)) || []);
  const myRequests = data.myRequests ?? (data.requests?.filter(r => r.requestingPartyId === user?.partyId) || []);
  const documentsAwaitingReview = data.documentsAwaitingReview ?? (data.documents?.filter(d => ['SUBMITTED', 'UNDER_REVIEW'].includes(d.documentStatus || '')) || []);
  const complianceIssues = data.complianceIssues ?? (data.assessments?.filter(a => ['MISSING', 'NON_COMPLIANT', 'EXPIRED'].includes(a.status)) || []);
  const nowMs = Date.now();
  const expiringDocuments = data.expiringDocuments ?? (data.documents?.filter(d => {
    if (!d.expirationDate) return false;
    const t = new Date(d.expirationDate).getTime();
    return t >= nowMs && t <= nowMs + 30 * 86400000;
  }) || []);
  const rejectedRequests = data.rejectedRequests ?? (data.requests?.filter(r => ['REJECTED', 'RETURNED_FOR_CORRECTION'].includes(r.status)) || []);
  const historyRequests = data.historyRequests ?? (data.requests?.filter(r => ['APPROVED', 'REJECTED', 'CANCELLED'].includes(r.status)) || []);

  const headerRibbon = `
    <div style="background: #ffffff; border: 1px solid var(--mx-border, #E4E9E5); border-radius: var(--mx-radius-lg, 10px); padding: 20px 24px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; box-shadow: var(--mx-shadow-sm, 0 1px 3px rgba(0,0,0,0.05));">
      <div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <h2 style="margin: 0; font-size: 20px; font-weight: 800; color: var(--mx-text-heading, #123C32); letter-spacing: -0.01em;">
            Documents, Compliance & Approvals
          </h2>
          <span class="mx-badge mx-badge-info" style="font-size: 11px;">MODULE 33</span>
        </div>
        <p style="margin: 4px 0 0; font-size: 13px; color: var(--mx-text-muted, #667085);">
          Unified agricultural document archive, regulatory compliance tracking, and multi-tier approval workflows.
        </p>
      </div>
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        <button onclick="document.getElementById('uploadModal').style.display='flex'" class="mx-btn mx-btn-outline" style="font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
          ${renderIcon('file-text', { size: 16 })} Upload Document
        </button>
        <button onclick="document.getElementById('approvalModal').style.display='flex'" class="mx-btn mx-btn-primary" style="font-size: 13px; display: inline-flex; align-items: center; gap: 6px;">
          ${renderIcon('plus', { size: 16 })} New Approval Request
        </button>
      </div>
    </div>
  `;

  const kpis = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 16px; margin-bottom: 24px;">
      ${renderCard({
        title: 'Pending Approvals',
        content: `
          <div style="font-size: 28px; font-weight: 800; color: #15966A; font-family: monospace;">${data.metrics.myPendingApprovals}</div>
          <div style="font-size: 12px; color: #667085; margin-top: 4px;">Awaiting your review & signoff</div>
        `
      })}
      ${renderCard({
        title: 'Documents In Review',
        content: `
          <div style="font-size: 28px; font-weight: 800; color: #438BEB; font-family: monospace;">${data.metrics.documentsAwaitingReview}</div>
          <div style="font-size: 12px; color: #667085; margin-top: 4px;">Verification challenge pending</div>
        `
      })}
      ${renderCard({
        title: 'Compliance Issues',
        content: `
          <div style="font-size: 28px; font-weight: 800; color: ${data.metrics.complianceIssues > 0 ? '#E53E3E' : '#15966A'}; font-family: monospace;">${data.metrics.complianceIssues}</div>
          <div style="font-size: 12px; color: #667085; margin-top: 4px;">Missing, non-compliant or expired</div>
        `
      })}
      ${renderCard({
        title: 'Expiring in 30 Days',
        content: `
          <div style="font-size: 28px; font-weight: 800; color: ${data.metrics.expiringDocuments > 0 ? '#D9A441' : '#667085'}; font-family: monospace;">${data.metrics.expiringDocuments}</div>
          <div style="font-size: 12px; color: #667085; margin-top: 4px;">Requires renewal or re-issue</div>
        `
      })}
    </div>
  `;

  const tabList = [
    { id: 'pending', label: 'My Pending Approvals', count: data.metrics.myPendingApprovals },
    { id: 'my-requests', label: 'My Submitted Requests', count: data.metrics.myPendingRequests },
    { id: 'documents', label: 'Documents Awaiting Review', count: data.metrics.documentsAwaitingReview },
    { id: 'compliance', label: 'Compliance Issues', count: data.metrics.complianceIssues },
    { id: 'expiring', label: 'Expiring Documents', count: data.metrics.expiringDocuments },
    { id: 'rejected', label: 'Rejected & Returned', count: data.metrics.rejectedOrReturned },
    { id: 'history', label: 'Approval History', count: data.metrics.totalCompleted }
  ];

  const tabsHeader = `
    <div style="display: flex; gap: 6px; border-bottom: 1px solid var(--mx-border, #E4E9E5); margin-bottom: 20px; overflow-x: auto; padding-bottom: 2px;">
      ${tabList.map(t => {
        const isActive = activeTab === t.id;
        return `
          <a href="/approvals?tab=${t.id}" style="padding: 10px 14px; font-size: 13px; font-weight: ${isActive ? '700' : '600'}; text-decoration: none; color: ${isActive ? 'var(--mx-brand-primary, #15966A)' : 'var(--mx-text-muted, #667085)'}; border-bottom: 2px solid ${isActive ? 'var(--mx-brand-primary, #15966A)' : 'transparent'}; white-space: nowrap; display: flex; align-items: center; gap: 6px;">
            ${t.label}
            <span style="font-size: 11px; padding: 1px 6px; border-radius: 10px; background: ${isActive ? 'var(--mx-brand-primary, #15966A)' : '#F1F5F2'}; color: ${isActive ? '#ffffff' : '#667085'}; font-weight: 700;">
              ${t.count}
            </span>
          </a>
        `;
      }).join('')}
    </div>
  `;

  // Render Table content based on activeTab
  let tableHtml = '';

  if (activeTab === 'pending') {
    const rows = pendingApprovals.map(req => {
      const isSelf = req.requestingPartyId === user?.partyId;
      return [
        `<span style="font-family: monospace; font-weight: 700; color: #123C32;">${req.requestId}</span>`,
        `<div style="font-weight: 700; color: #172B4D;">${req.title}</div><div style="font-size: 11px; color: #667085;">Type: ${req.requestType} &bull; Linked: ${req.linkedEntityTable} (#${req.linkedEntityId})</div>`,
        `<span class="mx-badge mx-badge-neutral">Step ${req.currentStepIndex}/${req.totalSteps}</span>`,
        renderBadge(req.assignedApproverRole || 'MADOX_ADMIN', 'info'),
        renderBadge(req.status, getApprovalStatusTone(req.status)),
        `<div style="display: flex; gap: 6px;">
          <a href="/approvals/requests/${req.requestId}" class="mx-btn mx-btn-sm mx-btn-primary" style="padding: 4px 10px; font-size: 12px;">Review & Decide &rarr;</a>
          ${isSelf ? '<span class="mx-badge mx-badge-warning" style="font-size: 10px;" title="Cannot approve own request">Self</span>' : ''}
        </div>`
      ];
    });

    tableHtml = renderTable({
      headers: ['Request ID', 'Title & Scope', 'Step', 'Assigned Role', 'Status', 'Actions'],
      rows,
      emptyMessage: 'No pending approvals in your queue right now. All caught up!'
    });
  } else if (activeTab === 'my-requests') {
    const rows = myRequests.map(req => [
      `<span style="font-family: monospace; font-weight: 700;">${req.requestId}</span>`,
      `<div style="font-weight: 700;">${req.title}</div><div style="font-size: 11px; color: #667085;">${req.requestType} &bull; Submitted ${req.submissionDate.split('T')[0]}</div>`,
      `<span class="mx-badge mx-badge-neutral">Step ${req.currentStepIndex}/${req.totalSteps}</span>`,
      renderBadge(req.status, getApprovalStatusTone(req.status)),
      `<div style="font-size: 12px; color: #667085;">${req.reviewNotes || 'Under standard review.'}</div>`,
      `<a href="/approvals/requests/${req.requestId}" class="mx-btn mx-btn-sm mx-btn-outline" style="padding: 4px 10px; font-size: 12px;">View Progress</a>`
    ]);

    tableHtml = renderTable({
      headers: ['Request ID', 'Title & Submission', 'Progress', 'Status', 'Reviewer Notes', 'Actions'],
      rows,
      emptyMessage: 'You have not submitted any approval requests.'
    });
  } else if (activeTab === 'documents') {
    const rows = documentsAwaitingReview.map(doc => [
      `<span style="font-family: monospace; font-weight: 700;">${doc.documentId}</span>`,
      `<div style="font-weight: 700;">${doc.title}</div><div style="font-size: 11px; color: #667085;">${doc.originalFilename} &bull; ${formatBytes(doc.fileSizeBytes)}</div>`,
      renderBadge(doc.category || 'OTHER', 'neutral'),
      `<span style="font-family: monospace; font-size: 11px;">v${doc.versionNumber || 1}</span>`,
      renderBadge(doc.documentStatus || 'SUBMITTED', getDocumentStatusTone(doc.documentStatus || 'SUBMITTED')),
      `<div style="display: flex; gap: 6px;">
        <a href="/documents/${doc.documentId}" class="mx-btn mx-btn-sm mx-btn-primary" style="padding: 4px 10px; font-size: 12px;">Verify / Reject</a>
        <a href="/api/v1/documents/${doc.documentId}/download" class="mx-btn mx-btn-sm mx-btn-outline" style="padding: 4px 8px; font-size: 12px;" target="_blank">Download</a>
      </div>`
    ]);

    tableHtml = renderTable({
      headers: ['Document ID', 'Document Title & File', 'Category', 'Version', 'Status', 'Review Actions'],
      rows,
      emptyMessage: 'No documents awaiting verification in the queue.'
    });
  } else if (activeTab === 'compliance') {
    const rows = complianceIssues.map(issue => [
      `<span style="font-family: monospace; font-weight: 700;">${issue.assessmentId}</span>`,
      `<div style="font-weight: 700;">${issue.requirementName}</div><div style="font-size: 11px; color: #667085;">Entity: ${issue.entityType} (#${issue.entityId})</div>`,
      issue.isMandatory ? renderBadge('MANDATORY', 'danger') : renderBadge('OPTIONAL', 'neutral'),
      renderBadge(issue.status, getComplianceStatusTone(issue.status)),
      `<div style="font-size: 12px; color: #c53030;">${issue.outstandingIssues?.join(' ') || 'Evidence required.'}</div>`,
      `<button onclick="openUploadForRequirement('${issue.requirementId}', '${issue.entityType}', '${issue.entityId}')" class="mx-btn mx-btn-sm mx-btn-primary" style="padding: 4px 10px; font-size: 12px;">Submit Evidence</button>`
    ]);

    tableHtml = renderTable({
      headers: ['Assessment ID', 'Requirement & Entity', 'Severity', 'Compliance Status', 'Outstanding Issues', 'Action'],
      rows,
      emptyMessage: 'Zero compliance issues detected! All entity requirements verified.'
    });
  } else if (activeTab === 'expiring') {
    const rows = expiringDocuments.map(doc => [
      `<span style="font-family: monospace; font-weight: 700;">${doc.documentId}</span>`,
      `<div style="font-weight: 700;">${doc.title}</div><div style="font-size: 11px; color: #667085;">Category: ${doc.category}</div>`,
      `<span style="font-weight: 700; color: #d97706;">${doc.expirationDate ? doc.expirationDate.split('T')[0] : 'N/A'}</span>`,
      renderBadge(doc.documentStatus || 'VERIFIED', getDocumentStatusTone(doc.documentStatus || 'VERIFIED')),
      `<div style="display: flex; gap: 6px;">
        <a href="/documents/${doc.documentId}" class="mx-btn mx-btn-sm mx-btn-outline" style="padding: 4px 10px; font-size: 12px;">Upload Renewal</a>
      </div>`
    ]);

    tableHtml = renderTable({
      headers: ['Document ID', 'Title & Category', 'Expiration Date', 'Status', 'Renewal Action'],
      rows,
      emptyMessage: 'No documents expiring within the next 30 days.'
    });
  } else if (activeTab === 'rejected') {
    const rows = rejectedRequests.map(req => [
      `<span style="font-family: monospace; font-weight: 700;">${req.requestId}</span>`,
      `<div style="font-weight: 700;">${req.title}</div><div style="font-size: 11px; color: #667085;">${req.requestType}</div>`,
      renderBadge(req.status, getApprovalStatusTone(req.status)),
      `<div style="font-size: 12px; color: #c53030; font-weight: 600;">${req.rejectionReason || req.reviewNotes || 'Correction required'}</div>`,
      `<a href="/approvals/requests/${req.requestId}" class="mx-btn mx-btn-sm mx-btn-outline" style="padding: 4px 10px; font-size: 12px;">View Decision History</a>`
    ]);

    tableHtml = renderTable({
      headers: ['Request ID', 'Title', 'Status', 'Rejection Reason / Correction Notes', 'Details'],
      rows,
      emptyMessage: 'No rejected or returned requests found.'
    });
  } else {
    // history tab
    const rows = historyRequests.map(req => [
      `<span style="font-family: monospace; font-weight: 700;">${req.requestId}</span>`,
      `<div style="font-weight: 700;">${req.title}</div><div style="font-size: 11px; color: #667085;">${req.requestType} &bull; Decided ${req.decidedAt ? req.decidedAt.split('T')[0] : 'N/A'}</div>`,
      renderBadge(req.status, getApprovalStatusTone(req.status)),
      `<div style="font-size: 12px; color: #667085;">${req.reviewNotes || 'Concluded.'}</div>`,
      `<a href="/approvals/requests/${req.requestId}" class="mx-btn mx-btn-sm mx-btn-outline" style="padding: 4px 10px; font-size: 12px;">Audit Timeline</a>`
    ]);

    tableHtml = renderTable({
      headers: ['Request ID', 'Title & Resolution', 'Final Decision', 'Conclusion Notes', 'Audit'],
      rows,
      emptyMessage: 'No historical approvals completed yet.'
    });
  }

  // Modals for Upload and New Request
  const uploadModal = `
    <div id="uploadModal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; align-items: center; justify-content: center; padding: 20px;">
      <div style="background: #ffffff; border-radius: var(--mx-radius-lg, 10px); width: 100%; max-width: 520px; padding: 24px; box-shadow: var(--mx-shadow-lg, 0 10px 25px rgba(0,0,0,0.2));">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0; font-size: 18px; font-weight: 800; color: var(--mx-text-heading, #123C32);">Upload Authoritative Document</h3>
          <button onclick="document.getElementById('uploadModal').style.display='none'" style="background: transparent; border: none; font-size: 20px; cursor: pointer; color: #667085;">&times;</button>
        </div>
        <form id="uploadDocForm" onsubmit="handleDocumentUpload(event)">
          <div style="margin-bottom: 12px;">
            <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Document Title *</label>
            <input type="text" id="docTitle" required class="mx-input" placeholder="e.g. CAC Certificate / Land Right of Occupancy" style="width: 100%;">
          </div>
          <div style="margin-bottom: 12px;">
            <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Document Category *</label>
            <select id="docCategory" required class="mx-select" style="width: 100%;">
              <option value="IDENTITY_VERIFICATION">Identity & Biometric Verification (NIN/Voters)</option>
              <option value="ORGANIZATION_REGISTRATION">Organization / CAC Registration</option>
              <option value="LAND_RECORD">Land Ownership, Lease, or Right of Occupancy</option>
              <option value="COMMODITY_QUALITY_CERT">Commodity Quality & Grading Certificate</option>
              <option value="SUPPLIER_AGREEMENT">Supplier / Input Dealer License</option>
              <option value="TRANSPORT_POD">Transport & Proof-of-Delivery / GIT Insurance</option>
              <option value="FINANCING_EVIDENCE">Financing Evidence & Bank Statement</option>
              <option value="PROJECT_AGREEMENT">Project & Outgrower Agreement</option>
              <option value="OTHER">Other Configurable Record</option>
            </select>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
            <div>
              <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Linked Entity Table</label>
              <select id="docLinkedTable" class="mx-select" style="width: 100%;">
                <option value="">None / Standalone</option>
                <option value="Participant">Participant / Farmer</option>
                <option value="Organization">Organization</option>
                <option value="Farm">Farm</option>
                <option value="CommodityLot">Commodity Lot</option>
                <option value="Order">Order</option>
                <option value="FinancingApplication">Financing Application</option>
              </select>
            </div>
            <div>
              <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Linked Entity ID</label>
              <input type="text" id="docLinkedId" class="mx-input" placeholder="e.g. frm_bello_soya_01" style="width: 100%;">
            </div>
          </div>
          <div style="margin-bottom: 12px;">
            <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Expiration Date (Optional)</label>
            <input type="date" id="docExpiration" class="mx-input" style="width: 100%;">
          </div>
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Select File (PDF, PNG, JPG, CSV, DOCX — Max 25MB) *</label>
            <input type="file" id="docFile" required class="mx-input" accept=".pdf,.png,.jpg,.jpeg,.csv,.xlsx,.docx,.txt" style="width: 100%;">
          </div>
          <div id="uploadErr" style="display: none; color: #e53e3e; font-size: 12px; margin-bottom: 12px;"></div>
          <div style="display: flex; justify-content: flex-end; gap: 10px;">
            <button type="button" onclick="document.getElementById('uploadModal').style.display='none'" class="mx-btn mx-btn-outline">Cancel</button>
            <button type="submit" class="mx-btn mx-btn-primary">Upload & Encrypt</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const approvalModal = `
    <div id="approvalModal" style="display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1000; align-items: center; justify-content: center; padding: 20px;">
      <div style="background: #ffffff; border-radius: var(--mx-radius-lg, 10px); width: 100%; max-width: 520px; padding: 24px; box-shadow: var(--mx-shadow-lg, 0 10px 25px rgba(0,0,0,0.2));">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
          <h3 style="margin: 0; font-size: 18px; font-weight: 800; color: var(--mx-text-heading, #123C32);">Initiate Approval Request</h3>
          <button onclick="document.getElementById('approvalModal').style.display='none'" style="background: transparent; border: none; font-size: 20px; cursor: pointer; color: #667085;">&times;</button>
        </div>
        <form id="newApprovalForm" onsubmit="handleCreateApproval(event)">
          <div style="margin-bottom: 12px;">
            <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Request Type *</label>
            <select id="apprType" required class="mx-select" style="width: 100%;">
              <option value="PARTICIPANT_VERIFICATION">Participant / Farmer Biometric KYC</option>
              <option value="ORGANIZATION_VERIFICATION">Corporate Entity Due Diligence</option>
              <option value="FARM_VERIFICATION">Farm GPS Boundary Verification</option>
              <option value="STOCK_ADJUSTMENT">Warehouse Physical Stock Adjustment</option>
              <option value="QUALITY_EXCEPTION">Commodity Quality Exception / Override</option>
              <option value="REFUND_REQUEST">Payment Refund / Reversal Authorization</option>
              <option value="FINANCING_APPLICATION">Financing / Grant Application Underwriting</option>
              <option value="COMPLIANCE_EXCEPTION">Compliance Requirement Exception</option>
              <option value="OTHER">General Operational Approval</option>
            </select>
          </div>
          <div style="margin-bottom: 12px;">
            <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Request Title *</label>
            <input type="text" id="apprTitle" required class="mx-input" placeholder="e.g. Accreditation for New Maize Farm Parcel (10 Ha)" style="width: 100%;">
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px;">
            <div>
              <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Linked Entity Table *</label>
              <select id="apprLinkedTable" required class="mx-select" style="width: 100%;">
                <option value="Farm">Farm</option>
                <option value="Participant">Participant</option>
                <option value="Organization">Organization</option>
                <option value="StockAdjustment">Stock Adjustment</option>
                <option value="FinancingApplication">Financing Application</option>
                <option value="Order">Order</option>
              </select>
            </div>
            <div>
              <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Linked Entity ID *</label>
              <input type="text" id="apprLinkedId" required class="mx-input" placeholder="e.g. frm_bello_soya_01" style="width: 100%;">
            </div>
          </div>
          <div style="margin-bottom: 16px;">
            <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Description & Justification</label>
            <textarea id="apprDescription" class="mx-input" rows="3" placeholder="Provide background justification, ground audit results, or reference codes..." style="width: 100%;"></textarea>
          </div>
          <div id="apprErr" style="display: none; color: #e53e3e; font-size: 12px; margin-bottom: 12px;"></div>
          <div style="display: flex; justify-content: flex-end; gap: 10px;">
            <button type="button" onclick="document.getElementById('approvalModal').style.display='none'" class="mx-btn mx-btn-outline">Cancel</button>
            <button type="submit" class="mx-btn mx-btn-primary">Submit for Multi-Tier Approval</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const script = `
    <script>
      async function handleDocumentUpload(e) {
        e.preventDefault();
        const errBox = document.getElementById('uploadErr');
        errBox.style.display = 'none';

        const fileInput = document.getElementById('docFile');
        const file = fileInput.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async function() {
          const base64Data = reader.result.split(',')[1];
          const payload = {
            title: document.getElementById('docTitle').value,
            category: document.getElementById('docCategory').value,
            linkedEntityTable: document.getElementById('docLinkedTable').value || undefined,
            linkedEntityId: document.getElementById('docLinkedId').value || undefined,
            expirationDate: document.getElementById('docExpiration').value ? new Date(document.getElementById('docExpiration').value).toISOString() : undefined,
            originalFilename: file.name,
            mimeType: file.type || 'application/octet-stream',
            fileContentBase64: base64Data,
            fileSizeBytes: file.size
          };

          try {
            const res = await fetch('/api/v1/documents/upload', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) {
              window.location.reload();
            } else {
              errBox.innerText = data.error || 'Upload failed';
              errBox.style.display = 'block';
            }
          } catch (ex) {
            errBox.innerText = ex.message;
            errBox.style.display = 'block';
          }
        };
        reader.readAsDataURL(file);
      }

      async function handleCreateApproval(e) {
        e.preventDefault();
        const errBox = document.getElementById('apprErr');
        errBox.style.display = 'none';

        const payload = {
          requestType: document.getElementById('apprType').value,
          title: document.getElementById('apprTitle').value,
          linkedEntityTable: document.getElementById('apprLinkedTable').value,
          linkedEntityId: document.getElementById('apprLinkedId').value,
          description: document.getElementById('apprDescription').value
        };

        try {
          const res = await fetch('/api/v1/approvals/requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await res.json();
          if (data.success) {
            window.location.href = '/approvals/requests/' + data.request.requestId;
          } else {
            errBox.innerText = data.error || 'Failed to submit request';
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.innerText = ex.message;
          errBox.style.display = 'block';
        }
      }

      function openUploadForRequirement(reqId, entityType, entityId) {
        document.getElementById('uploadModal').style.display = 'flex';
        const linkedTable = document.getElementById('docLinkedTable');
        const linkedId = document.getElementById('docLinkedId');
        if (linkedTable) linkedTable.value = entityType;
        if (linkedId) linkedId.value = entityId;
      }
    </script>
  `;

  const content = `
    ${headerRibbon}
    ${kpis}
    ${tabsHeader}
    ${tableHtml}
    ${uploadModal}
    ${approvalModal}
    ${script}
  `;

  return renderAppShell({
    title: 'Documents, Compliance & Approvals',
    content,
    activeNavId: 'approvals',
    user
  });
}

// ============================================================
// 2. APPROVAL REQUEST DETAIL VIEW
// ============================================================

export function renderApprovalRequestDetailView(
  request: ApprovalRequest,
  supportingDocs: DocumentRecord[] = [],
  user?: { fullName: string; email?: string; activeRole?: string; partyId?: string; roles?: string[] }
): string {
  const isRequester = request.requestingPartyId === user?.partyId;
  const isAdmin = user?.roles?.includes('MADOX_ADMIN');
  const isAssignedRole = request.assignedApproverRole && user?.roles?.includes(request.assignedApproverRole as any);
  const canDecide = (isAdmin || isAssignedRole) && ['SUBMITTED', 'UNDER_REVIEW'].includes(request.status);

  const breadcrumbs = `
    <div style="font-size: 13px; color: #64748b; margin-bottom: 16px;">
      <a href="/approvals" style="color: #15966A; text-decoration: none; font-weight: 600;">&larr; Back to Approvals & Compliance</a>
      <span style="margin: 0 6px;">/</span>
      <span>${request.requestId}</span>
    </div>
  `;

  const header = `
    <div style="background: #ffffff; border: 1px solid var(--mx-border, #E4E9E5); border-radius: 10px; padding: 20px 24px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px;">
      <div>
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
          <h2 style="margin: 0; font-size: 22px; font-weight: 800; color: #123C32;">${request.title}</h2>
          ${renderBadge(request.status, getApprovalStatusTone(request.status))}
        </div>
        <div style="font-size: 13px; color: #667085;">
          Type: <strong>${request.requestType}</strong> &bull; Submitted by: <span style="font-family: monospace;">${request.requestingPartyId}</span> &bull; ${request.submissionDate.split('T')[0]}
        </div>
      </div>
      <div style="text-align: right;">
        <div style="font-size: 12px; color: #667085;">Approval Progression:</div>
        <div style="font-size: 18px; font-weight: 800; color: #15966A;">
          Step ${request.currentStepIndex} of ${request.totalSteps}
        </div>
        <div style="font-size: 11px; color: #667085;">Current Required Role: <strong>${request.assignedApproverRole || 'MADOX_ADMIN'}</strong></div>
      </div>
    </div>
  `;

  const linkedEntityInfo = `
    <div style="background: #ffffff; border: 1px solid var(--mx-border, #E4E9E5); border-radius: 10px; padding: 18px 20px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 12px 0; font-size: 15px; font-weight: 700; color: #123C32;">Linked Business Entity</h3>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; font-size: 13px;">
        <div>
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">Entity Table</span>
          <span style="font-weight: 700; color: #172B4D;">${request.linkedEntityTable}</span>
        </div>
        <div>
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">Entity Identifier</span>
          <span style="font-family: monospace; font-weight: 700; color: #15966A;">${request.linkedEntityId}</span>
        </div>
        <div>
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">Requesting Party</span>
          <span style="font-family: monospace; font-weight: 700;">${request.requestingPartyId}</span>
        </div>
      </div>
      ${request.description ? `
        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid #f1f5f2; font-size: 13px; color: #334155; line-height: 1.5;">
          ${request.description}
        </div>
      ` : ''}
    </div>
  `;

  const supportingDocsHtml = `
    <div style="background: #ffffff; border: 1px solid var(--mx-border, #E4E9E5); border-radius: 10px; padding: 18px 20px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 12px 0; font-size: 15px; font-weight: 700; color: #123C32;">Attached Supporting Evidence (${supportingDocs.length})</h3>
      ${supportingDocs.length === 0 ? `
        <div style="font-size: 13px; color: #667085;">No document attachments registered with this request.</div>
      ` : `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          ${supportingDocs.map(d => `
            <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">
              <div>
                <div style="font-size: 13px; font-weight: 700; color: #0f172a;">${d.title}</div>
                <div style="font-size: 11px; color: #64748b;">${d.originalFilename} &bull; ${formatBytes(d.fileSizeBytes)}</div>
              </div>
              <div style="display: flex; gap: 8px; align-items: center;">
                ${renderBadge(d.documentStatus || 'VERIFIED', getDocumentStatusTone(d.documentStatus || 'VERIFIED'))}
                <a href="/documents/${d.documentId}" class="mx-btn mx-btn-sm mx-btn-outline" style="font-size: 12px; padding: 3px 8px;">View</a>
                <a href="/api/v1/documents/${d.documentId}/download" class="mx-btn mx-btn-sm mx-btn-primary" style="font-size: 12px; padding: 3px 8px;" target="_blank">Download</a>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;

  // Review & Decision History Timeline
  const timelineHtml = `
    <div style="background: #ffffff; border: 1px solid var(--mx-border, #E4E9E5); border-radius: 10px; padding: 18px 20px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 16px 0; font-size: 15px; font-weight: 700; color: #123C32;">Cryptographic Review & Decision History</h3>
      <div style="display: flex; flex-direction: column; gap: 14px; position: relative; padding-left: 12px;">
        ${request.reviewHistory.map((h, i) => `
          <div style="border-left: 2px solid ${h.action === 'APPROVE' ? '#15966A' : h.action === 'REJECT' ? '#E53E3E' : '#438BEB'}; padding-left: 16px; position: relative;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <span style="font-size: 13px; font-weight: 700; color: #123C32;">
                ${h.action === 'APPROVE' ? '✓ APPROVED' : h.action === 'REJECT' ? '✕ REJECTED' : h.action === 'RETURN_FOR_CORRECTION' ? '↩ RETURNED FOR CORRECTION' : h.action} — Step ${h.stepIndex}
              </span>
              <span style="font-size: 11px; color: #667085;">${h.timestamp.replace('T', ' ').substring(0, 19)} UTC</span>
            </div>
            <div style="font-size: 12px; color: #475569;">
              Actor: <span style="font-family: monospace; font-weight: 600;">${h.actorPartyId}</span> (${h.actorRole})
            </div>
            ${h.notes ? `<div style="font-size: 12px; color: #334155; margin-top: 4px; font-style: italic; background: #f8fafc; padding: 6px 10px; border-radius: 4px;">"${h.notes}"</div>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;

  // Decision Box
  let decisionBox = '';
  if (canDecide) {
    if (isRequester && !isAdmin) {
      decisionBox = `
        <div style="background: #fffbeb; border: 1px solid #fef3c7; border-radius: 10px; padding: 18px 20px; margin-bottom: 24px; color: #92400e;">
          <div style="font-weight: 700; font-size: 14px; margin-bottom: 4px;">🔒 Anti-Self-Approval Enforcement Active</div>
          <div style="font-size: 13px;">You are the requesting party for this submission. Platform policy prohibits self-approval. An independent reviewer holding the <strong>${request.assignedApproverRole}</strong> role must review and authorize this action.</div>
        </div>
      `;
    } else {
      decisionBox = `
        <div style="background: #ffffff; border: 2px solid var(--mx-brand-primary, #15966A); border-radius: 10px; padding: 20px; margin-bottom: 24px; box-shadow: var(--mx-shadow-md);">
          <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 800; color: #123C32;">Authorized Decision Action Center</h3>
          <p style="margin: 0 0 16px 0; font-size: 13px; color: #667085;">
            You hold the required credentials to authorize or reject Step ${request.currentStepIndex} (${request.assignedApproverRole || 'MADOX_ADMIN'}).
          </p>
          <form id="decisionForm" onsubmit="handleApprovalDecision(event)">
            <div style="margin-bottom: 12px;">
              <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Review Notes / Audit Comments *</label>
              <textarea id="decisionNotes" required class="mx-input" rows="3" placeholder="Document verification observations, compliance checks performed, or reason for action..." style="width: 100%;"></textarea>
            </div>
            <div id="rejectionReasonDiv" style="display: none; margin-bottom: 12px;">
              <label style="display: block; font-size: 12px; font-weight: 700; color: #e53e3e; margin-bottom: 4px;">Rejection / Correction Reason (Mandatory for Reject/Return) *</label>
              <input type="text" id="decisionReason" class="mx-input" placeholder="State explicit deficiency or missing regulatory documentation..." style="width: 100%;">
            </div>
            <div id="decisionErr" style="display: none; color: #e53e3e; font-size: 12px; margin-bottom: 12px;"></div>
            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
              <button type="button" onclick="submitDecision('APPROVE')" class="mx-btn mx-btn-primary" style="background: #15966A; border-color: #15966A;">
                ✓ Approve Request (Step ${request.currentStepIndex})
              </button>
              <button type="button" onclick="promptReject('RETURN_FOR_CORRECTION')" class="mx-btn mx-btn-outline" style="color: #d97706; border-color: #d97706;">
                ↩ Return for Correction
              </button>
              <button type="button" onclick="promptReject('REJECT')" class="mx-btn mx-btn-outline" style="color: #e53e3e; border-color: #e53e3e;">
                ✕ Reject Request
              </button>
            </div>
          </form>
        </div>
      `;
    }
  }

  const script = `
    <script>
      let currentDecisionAction = 'APPROVE';

      function promptReject(action) {
        currentDecisionAction = action;
        const div = document.getElementById('rejectionReasonDiv');
        div.style.display = 'block';
        document.getElementById('decisionReason').focus();
      }

      async function submitDecision(action) {
        currentDecisionAction = action;
        const notes = document.getElementById('decisionNotes').value;
        const reason = document.getElementById('decisionReason').value;
        const errBox = document.getElementById('decisionErr');
        errBox.style.display = 'none';

        if ((action === 'REJECT' || action === 'RETURN_FOR_CORRECTION') && !reason.trim()) {
          errBox.innerText = 'Rejection / Correction reason is mandatory.';
          errBox.style.display = 'block';
          return;
        }

        try {
          const res = await fetch('/api/v1/approvals/requests/${request.requestId}/decision', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              decision: action,
              notes: notes,
              rejectionReason: reason || undefined
            })
          });
          const data = await res.json();
          if (data.success) {
            window.location.reload();
          } else {
            errBox.innerText = data.error || 'Failed to process decision';
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.innerText = ex.message;
          errBox.style.display = 'block';
        }
      }

      function handleApprovalDecision(e) {
        e.preventDefault();
        submitDecision(currentDecisionAction);
      }
    </script>
  `;

  const content = `
    ${breadcrumbs}
    ${header}
    ${decisionBox}
    ${linkedEntityInfo}
    ${supportingDocsHtml}
    ${timelineHtml}
    ${script}
  `;

  return renderAppShell({
    title: `Approval Request: ${request.requestId}`,
    content,
    activeNavId: 'approvals',
    user
  });
}

// ============================================================
// 3. DOCUMENT DETAIL & VERSIONING VIEW
// ============================================================

export function renderDocumentDetailView(
  doc: DocumentRecord,
  allVersions: DocumentRecord[] = [],
  user?: { fullName: string; email?: string; activeRole?: string; partyId?: string; roles?: string[] }
): string {
  const isReviewer = user?.roles?.some(r => ['MADOX_ADMIN', 'FIELD_OFFICER', 'PROGRAMME_MANAGER', 'FINANCIER'].includes(r));
  const isPending = doc.documentStatus === 'SUBMITTED' || doc.documentStatus === 'UNDER_REVIEW';

  const breadcrumbs = `
    <div style="font-size: 13px; color: #64748b; margin-bottom: 16px;">
      <a href="/approvals?tab=documents" style="color: #15966A; text-decoration: none; font-weight: 600;">&larr; Back to Document Queue</a>
      <span style="margin: 0 6px;">/</span>
      <span>${doc.documentId}</span>
    </div>
  `;

  const header = `
    <div style="background: #ffffff; border: 1px solid var(--mx-border, #E4E9E5); border-radius: 10px; padding: 20px 24px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px;">
      <div>
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
          <h2 style="margin: 0; font-size: 22px; font-weight: 800; color: #123C32;">${doc.title}</h2>
          ${renderBadge(doc.documentStatus || 'SUBMITTED', getDocumentStatusTone(doc.documentStatus || 'SUBMITTED'))}
          <span class="mx-badge mx-badge-neutral">Version ${doc.versionNumber || 1}</span>
        </div>
        <div style="font-size: 13px; color: #667085;">
          Category: <strong>${doc.category}</strong> &bull; Original Filename: <code>${doc.originalFilename}</code> &bull; Size: ${formatBytes(doc.fileSizeBytes)}
        </div>
      </div>
      <div style="display: flex; gap: 10px;">
        <a href="/api/v1/documents/${doc.documentId}/download" class="mx-btn mx-btn-primary" target="_blank" style="display: inline-flex; align-items: center; gap: 6px;">
          ${renderIcon('download', { size: 16 })} Download Authoritative File
        </a>
      </div>
    </div>
  `;

  const metadataCard = `
    <div style="background: #ffffff; border: 1px solid var(--mx-border, #E4E9E5); border-radius: 10px; padding: 20px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 14px 0; font-size: 15px; font-weight: 700; color: #123C32;">Document Metadata & Inviolate Ledger Hashes</h3>
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; font-size: 13px;">
        <div>
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">MIME Type</span>
          <span style="font-family: monospace; font-weight: 600;">${doc.mimeType}</span>
        </div>
        <div>
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">Uploaded By Party</span>
          <span style="font-family: monospace; font-weight: 600;">${doc.uploadedByPartyId}</span>
        </div>
        <div>
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">Upload Date</span>
          <span>${doc.createdAt.replace('T', ' ').substring(0, 19)} UTC</span>
        </div>
        <div>
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">Expiration Date</span>
          <span style="font-weight: 700; color: ${doc.expirationDate && new Date(doc.expirationDate).getTime() < Date.now() ? '#e53e3e' : '#172B4D'};">
            ${doc.expirationDate ? doc.expirationDate.split('T')[0] : 'No Expiration Configured'}
          </span>
        </div>
        <div>
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">Linked Entity</span>
          <span>${doc.linkedEntityTable ? `${doc.linkedEntityTable} (#${doc.linkedEntityId})` : 'Unlinked'}</span>
        </div>
        <div style="grid-column: 1 / -1;">
          <span style="color: #667085; display: block; font-size: 11px; text-transform: uppercase;">Cryptographic SHA-256 Checksum</span>
          <code style="display: block; background: #f8fafc; padding: 6px 10px; border-radius: 4px; font-size: 12px; word-break: break-all; border: 1px solid #e2e8f0; color: #0f172a;">
            ${doc.sha256Checksum}
          </code>
        </div>
      </div>
      ${doc.rejectionReason ? `
        <div style="margin-top: 14px; padding: 12px; background: #fff5f5; border: 1px solid #fed7d7; border-radius: 6px; color: #c53030; font-size: 13px;">
          <strong>Rejection Reason:</strong> ${doc.rejectionReason}
        </div>
      ` : ''}
      ${doc.reviewNotes ? `
        <div style="margin-top: 14px; padding: 10px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 12px; color: #475569;">
          <strong>Review Notes:</strong> ${doc.reviewNotes}
        </div>
      ` : ''}
    </div>
  `;

  // Review Box (for Compliance Officer)
  let reviewBox = '';
  if (isReviewer && isPending) {
    reviewBox = `
      <div style="background: #ffffff; border: 2px solid var(--mx-brand-primary, #15966A); border-radius: 10px; padding: 20px; margin-bottom: 24px;">
        <h3 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 800; color: #123C32;">Compliance Verification Action</h3>
        <p style="margin: 0 0 14px 0; font-size: 13px; color: #667085;">
          Verify the authenticity of this document against authoritative registers or issue a documented rejection.
        </p>
        <div style="margin-bottom: 12px;">
          <label style="display: block; font-size: 12px; font-weight: 700; color: #344054; margin-bottom: 4px;">Verification / Review Notes</label>
          <input type="text" id="reviewDocNotes" class="mx-input" placeholder="e.g. Validated against CAC e-Registry / NIMC verification portal" style="width: 100%;">
        </div>
        <div id="docRejectDiv" style="display: none; margin-bottom: 12px;">
          <label style="display: block; font-size: 12px; font-weight: 700; color: #e53e3e; margin-bottom: 4px;">Rejection Reason (Required if Rejecting) *</label>
          <input type="text" id="docRejectReason" class="mx-input" placeholder="e.g. Blurred document, seal expired, name discrepancy" style="width: 100%;">
        </div>
        <div id="docReviewErr" style="display: none; color: #e53e3e; font-size: 12px; margin-bottom: 12px;"></div>
        <div style="display: flex; gap: 10px;">
          <button onclick="submitDocReview('VERIFY')" class="mx-btn mx-btn-primary" style="background: #15966A;">
            ✓ Verify Document
          </button>
          <button onclick="showDocReject()" class="mx-btn mx-btn-outline" style="color: #e53e3e; border-color: #e53e3e;">
            ✕ Reject Document
          </button>
        </div>
      </div>
    `;
  }

  // Version History
  const versionsHtml = `
    <div style="background: #ffffff; border: 1px solid var(--mx-border, #E4E9E5); border-radius: 10px; padding: 20px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 14px 0; font-size: 15px; font-weight: 700; color: #123C32;">Version Lineage (${allVersions.length})</h3>
      <div style="display: flex; flex-direction: column; gap: 8px;">
        ${allVersions.map(v => `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: ${v.documentId === doc.documentId ? 'var(--mx-surface-muted, #F1F5F2)' : '#ffffff'}; border: 1px solid #e2e8f0; border-radius: 6px;">
            <div>
              <span style="font-weight: 800; font-size: 13px; color: #123C32;">v${v.versionNumber || 1}</span>
              <span style="font-size: 12px; color: #667085; margin-left: 8px;">${v.originalFilename}</span>
              <span style="font-size: 11px; color: #94a3b8; margin-left: 8px;">${v.createdAt.split('T')[0]}</span>
            </div>
            <div style="display: flex; gap: 8px; align-items: center;">
              ${renderBadge(v.documentStatus || 'VERIFIED', getDocumentStatusTone(v.documentStatus || 'VERIFIED'))}
              ${v.documentId !== doc.documentId ? `<a href="/documents/${v.documentId}" class="mx-btn mx-btn-sm mx-btn-outline" style="font-size: 11px; padding: 2px 8px;">View</a>` : '<span style="font-size: 11px; font-weight: 700; color: #15966A;">Current</span>'}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  const script = `
    <script>
      function showDocReject() {
        const div = document.getElementById('docRejectDiv');
        div.style.display = 'block';
        document.getElementById('docRejectReason').focus();
      }

      async function submitDocReview(decision) {
        const notes = document.getElementById('reviewDocNotes').value;
        const reason = document.getElementById('docRejectReason').value;
        const errBox = document.getElementById('docReviewErr');
        errBox.style.display = 'none';

        if (decision === 'REJECT' && !reason.trim()) {
          errBox.innerText = 'Rejection reason is required.';
          errBox.style.display = 'block';
          return;
        }

        try {
          const res = await fetch('/api/v1/documents/${doc.documentId}/review', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              decision: decision,
              reviewNotes: notes || undefined,
              rejectionReason: reason || undefined
            })
          });
          const data = await res.json();
          if (data.success) {
            window.location.reload();
          } else {
            errBox.innerText = data.error || 'Review failed';
            errBox.style.display = 'block';
          }
        } catch (ex) {
          errBox.innerText = ex.message;
          errBox.style.display = 'block';
        }
      }
    </script>
  `;

  const content = `
    ${breadcrumbs}
    ${header}
    ${reviewBox}
    ${metadataCard}
    ${versionsHtml}
    ${script}
  `;

  return renderAppShell({
    title: `Document: ${doc.title}`,
    content,
    activeNavId: 'approvals',
    user
  });
}
