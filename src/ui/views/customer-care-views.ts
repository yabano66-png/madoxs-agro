/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 32 — Customer Care & Ticketing UI Views
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements accessible, high-contrast, responsive enterprise interfaces:
 * 1. Customer Support Portal View (Ticket register, filter tabs, quick status overview)
 * 2. New Support Ticket View (Submission form with categories, priorities, operational linking, evidence)
 * 3. Ticket Detail & Resolution View (Conversation timeline, staff internal notes with 🔒 leak protection, triage actions)
 * 4. Care Agent Work Queue Workspace (Queue management, unassigned, escalated, high priority, SLA timers)
 * 5. Customer Care Analytics & Metrics Dashboard (KPIs, response times, resolution velocity, category/team breakdown)
 * 6. Admin Support Configuration View (Team routing, category registry, SLA thresholds)
 */

import { renderAppShell } from '../components/shell.ts';
import { renderCard } from '../components/cards.ts';
import { renderBadge } from '../components/badges.ts';
import { renderTable } from '../components/tables.ts';
import type {
  SupportTicket,
  TicketMessage,
  TicketStatus,
  TicketPriority,
  TicketCategory,
  SupportTeam,
  CustomerCareDashboardMetrics
} from '../../types/customer-care.ts';

// ============================================================
// FORMATTING & BADGE HELPERS
// ============================================================

export function getTicketStatusTone(status: TicketStatus): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (status) {
    case 'RESOLVED':
      return 'success';
    case 'OPEN':
    case 'ASSIGNED':
      return 'info';
    case 'IN_PROGRESS':
    case 'WAITING_FOR_REQUESTER':
    case 'WAITING_FOR_INTERNAL_TEAM':
      return 'warning';
    case 'ESCALATED':
    case 'REOPENED':
      return 'danger';
    case 'CLOSED':
    default:
      return 'neutral';
  }
}

export function getTicketPriorityTone(priority: TicketPriority): 'success' | 'warning' | 'danger' | 'info' | 'neutral' {
  switch (priority) {
    case 'URGENT':
      return 'danger';
    case 'HIGH':
      return 'warning';
    case 'NORMAL':
      return 'info';
    case 'LOW':
    default:
      return 'neutral';
  }
}

function formatDate(isoString?: string): string {
  if (!isoString) return '—';
  try {
    const d = new Date(isoString);
    return d.toLocaleString('en-GB', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return isoString;
  }
}

// ============================================================
// 1. CUSTOMER SUPPORT PORTAL VIEW
// ============================================================

export function renderCustomerPortalView(
  tickets: SupportTicket[],
  activeTab: string = 'all',
  user?: { fullName: string; email?: string; activeRole?: string; roles?: string[] }
): string {
  const isStaff = user?.roles?.includes('CUSTOMER_CARE') || user?.roles?.includes('MADOX_ADMIN');

  let filtered = tickets;
  if (activeTab === 'active') {
    filtered = tickets.filter(t => !['RESOLVED', 'CLOSED'].includes(t.ticketStatus));
  } else if (activeTab === 'waiting') {
    filtered = tickets.filter(t => t.ticketStatus === 'WAITING_FOR_REQUESTER');
  } else if (activeTab === 'resolved') {
    filtered = tickets.filter(t => ['RESOLVED', 'CLOSED'].includes(t.ticketStatus));
  }

  const openCount = tickets.filter(t => !['RESOLVED', 'CLOSED'].includes(t.ticketStatus)).length;
  const waitingCount = tickets.filter(t => t.ticketStatus === 'WAITING_FOR_REQUESTER').length;
  const resolvedCount = tickets.filter(t => ['RESOLVED', 'CLOSED'].includes(t.ticketStatus)).length;

  const headerRibbon = `
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem 1.5rem; margin-bottom: 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; box-shadow: var(--mx-shadow-xs);">
      <div>
        <h2 style="margin: 0; font-size: 1.25rem; font-weight: 700; color: var(--mx-text-heading);">Customer Care & Support Helpdesk</h2>
        <p style="margin: 0.25rem 0 0; font-size: 0.875rem; color: var(--mx-text-muted);">
          ${isStaff ? 'Unified ticket triage and multi-party issue resolution center.' : 'Direct assistance for payments, delivery, QC disputes, and platform inquiries.'}
        </p>
      </div>
      <div style="display: flex; gap: 0.65rem; flex-wrap: wrap;">
        ${
          isStaff
            ? `<a href="/support/workspace" class="mx-btn mx-btn-primary">
                Care Triage Queue &rarr;
              </a>
              <a href="/support/dashboard" class="mx-btn mx-btn-secondary">
                Care Analytics
              </a>`
            : ''
        }
        <a href="/support/new" class="mx-btn mx-btn-primary">
          <span>+</span> Submit New Ticket
        </a>
      </div>
    </div>
  `;

  const kpis = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 1rem; margin-bottom: 1.5rem;">
      ${renderCard({
        title: 'Total Tickets',
        content: `
          <div style="font-size: 1.65rem; font-weight: 800; color: var(--mx-text-heading); margin-top: 0.25rem;">${tickets.length}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Historical support requests</div>
        `
      })}
      ${renderCard({
        title: 'Open & Active',
        content: `
          <div style="font-size: 1.65rem; font-weight: 800; color: var(--mx-brand-primary); margin-top: 0.25rem;">${openCount}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Currently assigned or in investigation</div>
        `
      })}
      ${renderCard({
        title: 'Waiting for Your Reply',
        content: `
          <div style="font-size: 1.65rem; font-weight: 800; color: ${waitingCount > 0 ? '#d97706' : 'var(--mx-text-muted)'}; margin-top: 0.25rem;">${waitingCount}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Action or clarification needed</div>
        `
      })}
      ${renderCard({
        title: 'Resolved / Closed',
        content: `
          <div style="font-size: 1.65rem; font-weight: 800; color: var(--mx-brand-accent); margin-top: 0.25rem;">${resolvedCount}</div>
          <div style="font-size: 0.8rem; color: var(--mx-text-muted); margin-top: 0.25rem;">Successfully concluded issues</div>
        `
      })}
    </div>
  `;

  const tabs = `
    <div style="display: flex; gap: 0.5rem; border-bottom: 1px solid var(--mx-border); margin-bottom: 1.25rem;">
      <a href="/support?tab=all" style="padding: 0.65rem 1rem; font-size: 0.85rem; font-weight: 600; text-decoration: none; color: ${activeTab === 'all' ? 'var(--mx-brand-accent)' : 'var(--mx-text-muted)'}; border-bottom: 2px solid ${activeTab === 'all' ? 'var(--mx-brand-accent)' : 'transparent'};">
        All Tickets (${tickets.length})
      </a>
      <a href="/support?tab=active" style="padding: 0.65rem 1rem; font-size: 0.85rem; font-weight: 600; text-decoration: none; color: ${activeTab === 'active' ? 'var(--mx-brand-accent)' : 'var(--mx-text-muted)'}; border-bottom: 2px solid ${activeTab === 'active' ? 'var(--mx-brand-accent)' : 'transparent'};">
        Open / Active (${openCount})
      </a>
      <a href="/support?tab=waiting" style="padding: 0.65rem 1rem; font-size: 0.85rem; font-weight: 600; text-decoration: none; color: ${activeTab === 'waiting' ? 'var(--mx-brand-accent)' : 'var(--mx-text-muted)'}; border-bottom: 2px solid ${activeTab === 'waiting' ? 'var(--mx-brand-accent)' : 'transparent'};">
        Awaiting Your Reply (${waitingCount})
      </a>
      <a href="/support?tab=resolved" style="padding: 0.65rem 1rem; font-size: 0.85rem; font-weight: 600; text-decoration: none; color: ${activeTab === 'resolved' ? 'var(--mx-brand-accent)' : 'var(--mx-text-muted)'}; border-bottom: 2px solid ${activeTab === 'resolved' ? 'var(--mx-brand-accent)' : 'transparent'};">
        Resolved &amp; Closed (${resolvedCount})
      </a>
    </div>
  `;

  let ticketListMarkup = '';
  if (filtered.length === 0) {
    ticketListMarkup = `
      <div style="background: var(--mx-surface); border: 1px dashed var(--mx-border-strong); border-radius: var(--mx-radius-md); padding: 3rem 1.5rem; text-align: center;">
        <div style="font-size: 2rem; margin-bottom: 0.75rem;">📂</div>
        <h4 style="margin: 0; font-size: 1.05rem; font-weight: 700; color: var(--mx-text-heading);">No Tickets Found</h4>
        <p style="margin: 0.35rem 0 1rem; font-size: 0.875rem; color: var(--mx-text-muted);">There are no support tickets in this tab.</p>
        <a href="/support/new" class="mx-btn mx-btn-primary">
          Create a Support Ticket
        </a>
      </div>
    `;
  } else {
    ticketListMarkup = renderTable({
      columns: [
        { key: 'ticketNumber', header: 'Ticket #' },
        { key: 'subject', header: 'Subject' },
        { key: 'category', header: 'Category' },
        { key: 'priority', header: 'Priority' },
        { key: 'status', header: 'Status' },
        { key: 'assignedTeam', header: 'Assigned Team' },
        { key: 'lastUpdate', header: 'Last Update' },
        { key: 'action', header: 'Action' }
      ],
      data: filtered.map(t => ({
        ticketNumber: `<span style="font-family: var(--mx-font-mono); font-weight: 600; color: var(--mx-text-heading);">${t.ticketNumber}</span>`,
        subject: `<div>
          <div style="font-weight: 600; color: var(--mx-text-heading); font-size: 0.85rem;">${t.subject}</div>
          ${t.relatedEntityReference ? `<div style="font-size: 0.75rem; color: var(--mx-text-muted);">Ref: ${t.relatedEntityReference}</div>` : ''}
        </div>`,
        category: `<span style="font-size: 0.8rem; color: var(--mx-text-secondary); font-weight: 500;">${t.category.replace(/_/g, ' ')}</span>`,
        priority: renderBadge({ label: t.priority, tone: getTicketPriorityTone(t.priority) }),
        status: renderBadge({ label: t.ticketStatus.replace(/_/g, ' '), tone: getTicketStatusTone(t.ticketStatus) }),
        assignedTeam: `<span style="font-size: 0.8rem; color: var(--mx-text-muted);">${(t.assignedTeam || 'General').replace(/_/g, ' ')}</span>`,
        lastUpdate: `<span style="font-size: 0.8rem; color: var(--mx-text-muted);">${formatDate(t.lastMessageAt || t.createdAt)}</span>`,
        action: `<a href="/support/tickets/${t.ticketId}" class="mx-btn mx-btn-primary mx-btn-sm">
          View &rarr;
        </a>`
      }))
    });
  }

  const content = `
    ${headerRibbon}
    ${kpis}
    <div style="background: var(--mx-surface); border: 1px solid var(--mx-border); border-radius: var(--mx-radius-md); padding: 1.25rem; box-shadow: var(--mx-shadow-xs);">
      ${tabs}
      ${ticketListMarkup}
    </div>
  `;

  return renderAppShell({
    pageTitle: 'Customer Care & Ticketing',
    activeNavId: 'support_portal',
    user: user as any,
    content
  });
}

// ============================================================
// 2. NEW SUPPORT TICKET VIEW
// ============================================================

export function renderNewTicketView(
  user?: { fullName: string; email?: string; activeRole?: string; partyId?: string }
): string {
  const categories: Array<{ code: TicketCategory; label: string }> = [
    { code: 'PAYMENTS', label: 'Payments & Banking Disbursements' },
    { code: 'WALLET_INQUIRY', label: 'Wallet Balance & Transfers' },
    { code: 'DELIVERY_LOGISTICS', label: 'Logistics, Transit & Delivery' },
    { code: 'PROOF_OF_DELIVERY', label: 'Proof of Delivery (POD) Dispute' },
    { code: 'QUALITY_DISPUTE', label: 'Quality Assessment & Grade Dispute' },
    { code: 'WAREHOUSE_RECEIPT', label: 'Warehouse Intake & Receipts' },
    { code: 'FINANCING_INQUIRY', label: 'Financing, Grants & Loan Applications' },
    { code: 'MARKETPLACE_ORDER', label: 'Marketplace Trade & Order Issue' },
    { code: 'CONTRACT_DISPUTE', label: 'Trade Contract & Obligations' },
    { code: 'FEE_COMMISSION_DISPUTE', label: 'Fee or Platform Commission Dispute' },
    { code: 'FARM_REGISTRATION', label: 'Farm & Land Polygon Registration' },
    { code: 'HARVEST_LOGGING', label: 'Harvest Event & Intake Logging' },
    { code: 'COMPLIANCE_KYC', label: 'KYC, Identity & Document Verification' },
    { code: 'ACCOUNT_PROFILE', label: 'Profile & Agricultural Passport' },
    { code: 'SYSTEM_ACCESS_SECURITY', label: 'Security & Access Credentials' },
    { code: 'TECHNICAL_GLITCH', label: 'Technical Bug or System Error' },
    { code: 'GENERAL_INQUIRY', label: 'General Information & Inquiries' },
    { code: 'OTHER', label: 'Other Operational Matter' }
  ];

  const content = `
    <div style="max-width: 840px; margin: 0 auto;">
      <div style="margin-bottom: 20px; display: flex; align-items: center; justify-content: space-between;">
        <div>
          <a href="/support" style="text-decoration: none; color: #64748b; font-size: 13px; font-weight: 500;">← Back to Helpdesk</a>
          <h2 style="margin: 6px 0 0; font-size: 22px; font-weight: 700; color: #0f172a;">Submit Support Ticket</h2>
        </div>
      </div>

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 28px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 14px 18px; margin-bottom: 24px; font-size: 13px; color: #1e40af; line-height: 1.5;">
          <strong>Helpful Tip:</strong> To accelerate resolution, please select the exact operational category and attach relevant references (such as Order #, Waybill #, or Lot #). Submitting a support ticket does not alter financial balances or cancel orders until formally investigated.
        </div>

        <form id="newTicketForm" action="/api/v1/support/tickets" method="POST" onsubmit="handleTicketSubmit(event)">
          <div style="margin-bottom: 20px;">
            <label style="display: block; font-size: 13px; font-weight: 600; color: #1e293b; margin-bottom: 6px;">
              Issue Category <span style="color: #dc2626;">*</span>
            </label>
            <select name="category" required style="width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; background: #ffffff;">
              <option value="">-- Select Category --</option>
              ${categories.map(c => `<option value="${c.code}">${c.label}</option>`).join('')}
            </select>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px;">
            <div>
              <label style="display: block; font-size: 13px; font-weight: 600; color: #1e293b; margin-bottom: 6px;">
                Urgency / Priority
              </label>
              <select name="priority" style="width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; background: #ffffff;">
                <option value="LOW">Low (Informational / Non-blocking — 72h SLA)</option>
                <option value="NORMAL" selected>Normal (Standard inquiry — 48h SLA)</option>
                <option value="HIGH">High (Operational disruption — 12h SLA)</option>
                <option value="URGENT">Urgent (Imminent loss, breakdown, active delay — 4h SLA)</option>
              </select>
            </div>
            <div>
              <label style="display: block; font-size: 13px; font-weight: 600; color: #1e293b; margin-bottom: 6px;">
                Related Operational Record
              </label>
              <select name="relatedEntityType" style="width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; background: #ffffff;">
                <option value="">-- No Direct Link --</option>
                <option value="ORDER">Marketplace Order</option>
                <option value="PAYMENT">Payment / Payout</option>
                <option value="DELIVERY">Waybill / Transit Delivery</option>
                <option value="COMMODITY_LOT">Commodity Lot / QC</option>
                <option value="PROCUREMENT_TICKET">Procurement Weighbridge Ticket</option>
                <option value="WAREHOUSE">Warehouse / Storage Bin</option>
                <option value="FINANCING_APPLICATION">Financing / Grant Application</option>
              </select>
            </div>
          </div>

          <div style="margin-bottom: 20px;">
            <label style="display: block; font-size: 13px; font-weight: 600; color: #1e293b; margin-bottom: 6px;">
              Operational Reference Number (Optional)
            </label>
            <input type="text" name="relatedEntityReference" placeholder="e.g. ORD-2026-001, WB-2026-902, LOT-002, or TXN-492" style="width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px;" />
          </div>

          <div style="margin-bottom: 20px;">
            <label style="display: block; font-size: 13px; font-weight: 600; color: #1e293b; margin-bottom: 6px;">
              Subject / Short Title <span style="color: #dc2626;">*</span>
            </label>
            <input type="text" name="subject" required placeholder="Concise summary of your problem or inquiry" style="width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px;" />
          </div>

          <div style="margin-bottom: 20px;">
            <label style="display: block; font-size: 13px; font-weight: 600; color: #1e293b; margin-bottom: 6px;">
              Detailed Description <span style="color: #dc2626;">*</span>
            </label>
            <textarea name="description" rows="5" required placeholder="Describe what happened, what was expected, who was involved, and any specific times or locations..." style="width: 100%; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; font-family: inherit;"></textarea>
          </div>

          <div style="margin-bottom: 24px; padding: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px;">
            <label style="display: block; font-size: 13px; font-weight: 600; color: #1e293b; margin-bottom: 8px;">
              Supporting Evidence / Document Link (Optional)
            </label>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px;">
              <input type="text" name="attachmentName" placeholder="Document Name (e.g. scale_ticket.pdf)" style="padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;" />
              <input type="url" name="attachmentUrl" placeholder="Secure Document URL (https://...)" style="padding: 8px 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 13px;" />
            </div>
          </div>

          <div style="display: flex; justify-content: flex-end; gap: 12px;">
            <a href="/support" style="padding: 10px 18px; background: #f1f5f9; color: #475569; text-decoration: none; border-radius: 6px; font-size: 14px; font-weight: 500;">
              Cancel
            </a>
            <button type="submit" style="padding: 10px 24px; background: #16a34a; color: #ffffff; border: none; border-radius: 6px; font-size: 14px; font-weight: 600; cursor: pointer;">
              Submit Support Ticket
            </button>
          </div>
        </form>
      </div>
    </div>

    <script>
      async function handleTicketSubmit(e) {
        e.preventDefault();
        const form = e.target;
        const formData = new FormData(form);
        const payload = {
          category: formData.get('category'),
          priority: formData.get('priority') || 'NORMAL',
          relatedEntityType: formData.get('relatedEntityType') || undefined,
          relatedEntityReference: formData.get('relatedEntityReference') || undefined,
          subject: formData.get('subject'),
          description: formData.get('description'),
          attachments: []
        };
        const attName = formData.get('attachmentName');
        const attUrl = formData.get('attachmentUrl');
        if (attName && attUrl) {
          payload.attachments.push({ fileName: attName, fileUrl: attUrl });
        }

        try {
          const res = await fetch('/api/v1/support/tickets', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const result = await res.json();
          if (res.ok && result.ticketId) {
            window.location.href = '/support/tickets/' + result.ticketId;
          } else {
            alert(result.error || 'Failed to submit ticket');
          }
        } catch (err) {
          alert('Network error submitting ticket: ' + err.message);
        }
      }
    </script>
  `;

  return renderAppShell({
    pageTitle: 'Submit Support Ticket',
    activeNavId: 'support_portal',
    user: user as any,
    content
  });
}

// ============================================================
// 3. TICKET DETAIL & RESOLUTION VIEW
// ============================================================

export function renderTicketDetailView(
  ticket: SupportTicket,
  messages: TicketMessage[],
  relatedSummary?: Record<string, any>,
  user?: { fullName: string; email?: string; activeRole?: string; roles?: string[]; userId?: string }
): string {
  const isStaff = user?.roles?.includes('CUSTOMER_CARE') || user?.roles?.includes('MADOX_ADMIN');
  const isClosed = ticket.ticketStatus === 'CLOSED';
  const isResolved = ticket.ticketStatus === 'RESOLVED';

  // Header banner
  const headerCard = `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 22px 24px; margin-bottom: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 14px;">
        <div>
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
            <a href="/support" style="text-decoration: none; color: #64748b; font-size: 13px; font-weight: 500;">← Back to Helpdesk</a>
            <span style="color: #cbd5e1;">/</span>
            <span style="font-family: monospace; font-weight: 700; color: #0f172a; font-size: 14px;">${ticket.ticketNumber}</span>
          </div>
          <h2 style="margin: 0; font-size: 22px; font-weight: 700; color: #0f172a;">${ticket.subject}</h2>
          <div style="display: flex; align-items: center; gap: 12px; margin-top: 8px; flex-wrap: wrap; font-size: 13px; color: #64748b;">
            <span>Category: <strong style="color: #1e293b;">${ticket.category.replace(/_/g, ' ')}</strong></span>
            <span>•</span>
            <span>Created by: <strong style="color: #1e293b;">${ticket.raisedByName || ticket.raisedByPartyId}</strong> (${ticket.requesterRole || 'Requester'})</span>
            <span>•</span>
            <span>Logged: ${formatDate(ticket.createdAt)}</span>
          </div>
        </div>

        <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 8px;">
          <div style="display: flex; gap: 8px; align-items: center;">
            ${renderBadge({ label: ticket.priority, tone: getTicketPriorityTone(ticket.priority) })}
            ${renderBadge({ label: ticket.ticketStatus.replace(/_/g, ' '), tone: getTicketStatusTone(ticket.ticketStatus) })}
          </div>
          <div style="font-size: 12px; color: #64748b;">
            Target Team: <strong style="color: #0f172a;">${(ticket.assignedTeam || 'GENERAL_SUPPORT').replace(/_/g, ' ')}</strong>
          </div>
        </div>
      </div>
    </div>
  `;

  // Authoritative operational entity snapshot card
  let relatedMarkup = '';
  if (ticket.relatedEntityType && relatedSummary) {
    relatedMarkup = `
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 16px 20px; margin-bottom: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
          <h4 style="margin: 0; font-size: 14px; font-weight: 700; color: #0f172a; display: flex; align-items: center; gap: 6px;">
            <span>🔗</span> Authoritative Linked Record: ${ticket.relatedEntityType.replace(/_/g, ' ')} (${ticket.relatedEntityReference || ticket.relatedEntityId})
          </h4>
          <span style="font-size: 11px; background: #e2e8f0; color: #475569; padding: 2px 8px; border-radius: 4px; font-weight: 600;">Verified Platform Entity</span>
        </div>
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; font-size: 12px;">
          ${Object.entries(relatedSummary).map(([k, v]) => `
            <div>
              <div style="color: #64748b; text-transform: uppercase; font-size: 10px; font-weight: 600;">${k.replace(/([A-Z])/g, ' $1')}</div>
              <div style="color: #0f172a; font-weight: 600; font-family: ${typeof v === 'number' || String(v).startsWith('ord_') || String(v).startsWith('pi_') ? 'monospace' : 'inherit'};">${v}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // Conversation history
  const messagesMarkup = messages.map(msg => {
    const isInternal = Boolean(msg.isInternalNote);
    const isAuthorStaff = Boolean(msg.senderRole === 'CUSTOMER_CARE' || msg.senderRole === 'MADOX_ADMIN');

    if (isInternal) {
      return `
        <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; border-radius: 6px; padding: 16px 20px; margin-bottom: 16px; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 14px;">🔒</span>
              <strong style="color: #92400e; font-size: 13px;">INTERNAL NOTE — CONFIDENTIAL TO SUPPORT STAFF</strong>
              <span style="background: #fef3c7; color: #b45309; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;">HIDDEN FROM CUSTOMER</span>
            </div>
            <span style="font-size: 11px; color: #b45309;">${formatDate(msg.sentAt)}</span>
          </div>
          <div style="font-size: 12px; color: #78350f; margin-bottom: 6px; font-weight: 500;">
            Logged by: ${msg.senderName} (${msg.senderRole || 'Staff'})
          </div>
          <div style="font-size: 13px; color: #1e293b; line-height: 1.5; white-space: pre-wrap;">${msg.messageBody}</div>
        </div>
      `;
    }

    // Public message
    return `
      <div style="background: ${isAuthorStaff ? '#f0fdf4' : '#ffffff'}; border: 1px solid ${isAuthorStaff ? '#bbf7d0' : '#e2e8f0'}; border-radius: 6px; padding: 16px 20px; margin-bottom: 16px; box-shadow: 0 1px 2px rgba(0,0,0,0.03);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <strong style="color: #0f172a; font-size: 13px;">${msg.senderName}</strong>
            <span style="background: ${isAuthorStaff ? '#dcfce7' : '#f1f5f9'}; color: ${isAuthorStaff ? '#166534' : '#475569'}; padding: 2px 6px; border-radius: 4px; font-size: 11px; font-weight: 600;">
              ${isAuthorStaff ? 'Support Staff' : (msg.senderRole || 'Requester')}
            </span>
          </div>
          <span style="font-size: 12px; color: #64748b;">${formatDate(msg.sentAt)}</span>
        </div>
        <div style="font-size: 14px; color: #1e293b; line-height: 1.5; white-space: pre-wrap;">${msg.messageBody}</div>
      </div>
    `;
  }).join('');

  // Triage & Staff Actions Sidebar
  let staffTriagePanel = '';
  if (isStaff) {
    staffTriagePanel = `
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <h4 style="margin: 0 0 16px; font-size: 15px; font-weight: 700; color: #0f172a;">Care Triage & Agent Controls</h4>
        
        <!-- Assignment -->
        <div style="margin-bottom: 16px;">
          <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Assign Agent / Team</label>
          <div style="display: flex; gap: 6px;">
            <input type="text" id="assignAgentInput" placeholder="Agent User ID" value="${ticket.assignedAgentUserId || ''}" style="flex: 1; padding: 6px 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 12px;" />
            <button onclick="handleAssignTicket()" style="padding: 6px 12px; background: #0f172a; color: #ffffff; border: none; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer;">
              Assign
            </button>
          </div>
        </div>

        <!-- Escalation -->
        <div style="margin-bottom: 16px;">
          <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Escalate Ticket</label>
          <div style="display: flex; gap: 6px;">
            <select id="escalateTeamSelect" style="flex: 1; padding: 6px 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 12px;">
              <option value="FINANCE_SUPPORT">Finance & Payments</option>
              <option value="LOGISTICS_SUPPORT">Logistics & Transit</option>
              <option value="QUALITY_OPERATIONS">Quality & Grading</option>
              <option value="ORDER_FULFILLMENT">Order Fulfillment</option>
              <option value="TECHNICAL_SUPPORT">Technical Engineering</option>
              <option value="COMPLIANCE_LEGAL">Compliance & Legal</option>
            </select>
            <button onclick="handleEscalateTicket()" style="padding: 6px 12px; background: #dc2626; color: #ffffff; border: none; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer;">
              Escalate
            </button>
          </div>
        </div>

        <!-- Status Change -->
        <div style="margin-bottom: 16px;">
          <label style="display: block; font-size: 12px; font-weight: 600; color: #475569; margin-bottom: 4px;">Status Transition</label>
          <div style="display: flex; gap: 6px;">
            <select id="statusSelect" style="flex: 1; padding: 6px 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-size: 12px;">
              <option value="IN_PROGRESS" ${ticket.ticketStatus === 'IN_PROGRESS' ? 'selected' : ''}>In Progress</option>
              <option value="WAITING_FOR_REQUESTER" ${ticket.ticketStatus === 'WAITING_FOR_REQUESTER' ? 'selected' : ''}>Waiting for Requester</option>
              <option value="WAITING_FOR_INTERNAL_TEAM" ${ticket.ticketStatus === 'WAITING_FOR_INTERNAL_TEAM' ? 'selected' : ''}>Waiting for Internal Team</option>
              <option value="RESOLVED" ${ticket.ticketStatus === 'RESOLVED' ? 'selected' : ''}>Mark Resolved</option>
              <option value="CLOSED" ${ticket.ticketStatus === 'CLOSED' ? 'selected' : ''}>Close Ticket</option>
            </select>
            <button onclick="handleStatusChange()" style="padding: 6px 12px; background: #0284c7; color: #ffffff; border: none; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer;">
              Update
            </button>
          </div>
        </div>
      </div>
    `;
  }

  // Requester Actions (Reopen if resolved/closed, Close if resolved)
  let requesterActions = '';
  if (!isStaff) {
    if (isResolved || isClosed) {
      requesterActions = `
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px 20px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
          <div>
            <h4 style="margin: 0; font-size: 14px; font-weight: 700; color: #0f172a;">Issue Status: ${ticket.ticketStatus}</h4>
            <p style="margin: 2px 0 0; font-size: 12px; color: #64748b;">If this issue is not completely solved, you may reopen it with a detailed explanation.</p>
          </div>
          <div style="display: flex; gap: 10px;">
            ${
              isResolved
                ? `<button onclick="handleCloseTicket()" style="padding: 7px 14px; background: #0f172a; color: #ffffff; border: none; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer;">
                    Confirm & Close Ticket
                  </button>`
                : ''
            }
            <button onclick="handleReopenTicket()" style="padding: 7px 14px; background: #ea580c; color: #ffffff; border: none; border-radius: 4px; font-size: 12px; font-weight: 600; cursor: pointer;">
              Reopen Ticket
            </button>
          </div>
        </div>
      `;
    }
  }

  // Reply Box
  let replyBox = '';
  if (!isClosed) {
    replyBox = `
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <h4 style="margin: 0 0 12px; font-size: 15px; font-weight: 700; color: #0f172a;">Post a Response</h4>
        <form onsubmit="handleMessageSubmit(event)">
          <textarea id="messageBody" rows="4" required placeholder="Type your response or update here..." style="width: 100%; padding: 12px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; font-family: inherit; margin-bottom: 12px;"></textarea>

          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
            <div>
              ${
                isStaff
                  ? `<label style="display: inline-flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; color: #92400e; background: #fef3c7; padding: 6px 12px; border-radius: 4px; cursor: pointer;">
                      <input type="checkbox" id="isInternalNoteCheck" />
                      <span>🔒 Post as Internal Note (Confidential to Staff)</span>
                    </label>`
                  : ''
              }
            </div>
            <button type="submit" style="padding: 9px 22px; background: #16a34a; color: #ffffff; border: none; border-radius: 6px; font-size: 14px; font-weight: 600; cursor: pointer;">
              Send Message
            </button>
          </div>
        </form>
      </div>
    `;
  }

  const content = `
    ${headerCard}
    ${relatedMarkup}
    <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 24px; align-items: start;">
      <div>
        <div style="margin-bottom: 16px;">
          <h3 style="margin: 0 0 12px; font-size: 16px; font-weight: 700; color: #0f172a;">Conversation & Event Timeline</h3>
          ${messagesMarkup}
        </div>
        ${requesterActions}
        ${replyBox}
      </div>

      <div>
        ${staffTriagePanel}

        <!-- Ticket Metadata Card -->
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
          <h4 style="margin: 0 0 14px; font-size: 14px; font-weight: 700; color: #0f172a;">Ticket Metadata</h4>
          <div style="display: flex; flex-direction: column; gap: 10px; font-size: 12px;">
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px;">
              <span style="color: #64748b;">Ticket ID:</span>
              <span style="font-family: monospace; font-weight: 600;">${ticket.ticketId}</span>
            </div>
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px;">
              <span style="color: #64748b;">Requester Party:</span>
              <span style="font-family: monospace; font-weight: 600;">${ticket.raisedByPartyId}</span>
            </div>
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px;">
              <span style="color: #64748b;">Assigned Agent:</span>
              <span style="font-weight: 600;">${ticket.assignedAgentName || 'Unassigned'}</span>
            </div>
            <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px;">
              <span style="color: #64748b;">Reopen Count:</span>
              <span style="font-weight: 600;">${ticket.reopenCount || 0}</span>
            </div>
            ${ticket.resolutionNotes ? `
              <div style="margin-top: 6px; padding: 8px; background: #f0fdf4; border-radius: 4px; border: 1px solid #bbf7d0;">
                <strong style="color: #166534; display: block; margin-bottom: 2px;">Resolution Notes:</strong>
                <span style="color: #166534;">${ticket.resolutionNotes}</span>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    </div>

    <script>
      const currentTicketId = "${ticket.ticketId}";

      async function handleMessageSubmit(e) {
        e.preventDefault();
        const bodyInput = document.getElementById('messageBody');
        const internalCheck = document.getElementById('isInternalNoteCheck');
        const payload = {
          ticketId: currentTicketId,
          messageBody: bodyInput.value,
          isInternalNote: internalCheck ? internalCheck.checked : false
        };

        try {
          const res = await fetch('/api/v1/support/tickets/' + currentTicketId + '/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (res.ok) {
            window.location.reload();
          } else {
            const err = await res.json();
            alert(err.error || 'Failed to send message');
          }
        } catch (err) {
          alert('Error: ' + err.message);
        }
      }

      async function handleAssignTicket() {
        const agentId = document.getElementById('assignAgentInput').value.trim();
        if (!agentId) return alert('Agent User ID required');
        try {
          const res = await fetch('/api/v1/support/tickets/' + currentTicketId + '/assign', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticketId: currentTicketId, agentUserId: agentId })
          });
          if (res.ok) window.location.reload();
          else alert('Failed to assign agent');
        } catch (err) { alert('Error: ' + err.message); }
      }

      async function handleEscalateTicket() {
        const team = document.getElementById('escalateTeamSelect').value;
        const reason = prompt('Please enter the reason for escalation:');
        if (!reason) return;
        try {
          const res = await fetch('/api/v1/support/tickets/' + currentTicketId + '/escalate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticketId: currentTicketId, team, reason })
          });
          if (res.ok) window.location.reload();
          else alert('Failed to escalate ticket');
        } catch (err) { alert('Error: ' + err.message); }
      }

      async function handleStatusChange() {
        const newStatus = document.getElementById('statusSelect').value;
        let reason = '';
        if (newStatus === 'RESOLVED') {
          reason = prompt('Enter resolution summary:');
          if (!reason) return;
          const res = await fetch('/api/v1/support/tickets/' + currentTicketId + '/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticketId: currentTicketId, resolutionNotes: reason })
          });
          if (res.ok) window.location.reload();
          else alert('Failed to resolve ticket');
          return;
        }

        try {
          const res = await fetch('/api/v1/support/tickets/' + currentTicketId + '/status', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticketId: currentTicketId, newStatus, reason })
          });
          if (res.ok) window.location.reload();
          else alert('Failed to update status');
        } catch (err) { alert('Error: ' + err.message); }
      }

      async function handleReopenTicket() {
        const reason = prompt('Please describe why this issue is not resolved:');
        if (!reason) return;
        try {
          const res = await fetch('/api/v1/support/tickets/' + currentTicketId + '/reopen', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticketId: currentTicketId, reason })
          });
          if (res.ok) window.location.reload();
          else alert('Failed to reopen ticket');
        } catch (err) { alert('Error: ' + err.message); }
      }

      async function handleCloseTicket() {
        if (!confirm('Are you sure you want to close this ticket?')) return;
        try {
          const res = await fetch('/api/v1/support/tickets/' + currentTicketId + '/close', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticketId: currentTicketId })
          });
          if (res.ok) window.location.reload();
          else alert('Failed to close ticket');
        } catch (err) { alert('Error: ' + err.message); }
      }
    </script>
  `;

  return renderAppShell({
    pageTitle: `${ticket.ticketNumber} — ${ticket.subject}`,
    activeNavId: 'support_portal',
    user: user as any,
    content
  });
}

// ============================================================
// 4. CARE AGENT WORK QUEUE WORKSPACE (STAFF)
// ============================================================

export function renderCustomerCareWorkspaceView(
  tickets: SupportTicket[],
  activeQueue: string = 'all',
  user?: { fullName: string; email?: string; activeRole?: string; userId?: string }
): string {
  let filtered = tickets;
  if (activeQueue === 'mine') {
    filtered = tickets.filter(t => t.assignedAgentUserId === user?.userId);
  } else if (activeQueue === 'unassigned') {
    filtered = tickets.filter(t => !t.assignedAgentUserId && !['RESOLVED', 'CLOSED'].includes(t.ticketStatus));
  } else if (activeQueue === 'escalated') {
    filtered = tickets.filter(t => t.ticketStatus === 'ESCALATED');
  } else if (activeQueue === 'urgent') {
    filtered = tickets.filter(t => (t.priority === 'HIGH' || t.priority === 'URGENT') && !['RESOLVED', 'CLOSED'].includes(t.ticketStatus));
  }

  const mineCount = tickets.filter(t => t.assignedAgentUserId === user?.userId).length;
  const unassignedCount = tickets.filter(t => !t.assignedAgentUserId && !['RESOLVED', 'CLOSED'].includes(t.ticketStatus)).length;
  const escalatedCount = tickets.filter(t => t.ticketStatus === 'ESCALATED').length;
  const urgentCount = tickets.filter(t => (t.priority === 'HIGH' || t.priority === 'URGENT') && !['RESOLVED', 'CLOSED'].includes(t.ticketStatus)).length;

  const ribbon = `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px 24px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <div>
        <h2 style="margin: 0; font-size: 20px; font-weight: 700; color: #0f172a;">Customer Care Triage Queue</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">Operational issue assignment, SLA monitoring, and cross-team escalation workspace.</p>
      </div>
      <div style="display: flex; gap: 10px;">
        <a href="/support" style="padding: 8px 14px; background: #f1f5f9; color: #1e293b; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600;">
          Customer Portal View
        </a>
        <a href="/support/analytics" style="padding: 8px 14px; background: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600;">
          Analytics & Performance
        </a>
      </div>
    </div>
  `;

  const tabs = `
    <div style="display: flex; gap: 8px; border-bottom: 1px solid #e2e8f0; margin-bottom: 20px;">
      <a href="/support/queue?q=mine" style="padding: 10px 16px; font-size: 13px; font-weight: 600; text-decoration: none; color: ${activeQueue === 'mine' ? '#0f172a' : '#64748b'}; border-bottom: 2px solid ${activeQueue === 'mine' ? '#0f172a' : 'transparent'};">
        My Assigned (${mineCount})
      </a>
      <a href="/support/queue?q=unassigned" style="padding: 10px 16px; font-size: 13px; font-weight: 600; text-decoration: none; color: ${activeQueue === 'unassigned' ? '#0f172a' : '#64748b'}; border-bottom: 2px solid ${activeQueue === 'unassigned' ? '#0f172a' : 'transparent'};">
        Unassigned Queue (${unassignedCount})
      </a>
      <a href="/support/queue?q=escalated" style="padding: 10px 16px; font-size: 13px; font-weight: 600; text-decoration: none; color: ${activeQueue === 'escalated' ? '#0f172a' : '#64748b'}; border-bottom: 2px solid ${activeQueue === 'escalated' ? '#0f172a' : 'transparent'};">
        Escalated (${escalatedCount})
      </a>
      <a href="/support/queue?q=urgent" style="padding: 10px 16px; font-size: 13px; font-weight: 600; text-decoration: none; color: ${activeQueue === 'urgent' ? '#0f172a' : '#64748b'}; border-bottom: 2px solid ${activeQueue === 'urgent' ? '#0f172a' : 'transparent'};">
        Urgent & High (${urgentCount})
      </a>
      <a href="/support/queue?q=all" style="padding: 10px 16px; font-size: 13px; font-weight: 600; text-decoration: none; color: ${activeQueue === 'all' ? '#0f172a' : '#64748b'}; border-bottom: 2px solid ${activeQueue === 'all' ? '#0f172a' : 'transparent'};">
        All Tickets (${tickets.length})
      </a>
    </div>
  `;

  const queueTable = renderTable({
    columns: [
      { key: 'ticketNumber', header: 'Ticket #' },
      { key: 'requester', header: 'Requester' },
      { key: 'subject', header: 'Subject' },
      { key: 'category', header: 'Category' },
      { key: 'priority', header: 'Priority' },
      { key: 'status', header: 'Status' },
      { key: 'assigned', header: 'Assigned' },
      { key: 'action', header: 'Action' }
    ],
    data: filtered.map(t => ({
      ticketNumber: `<span style="font-family: monospace; font-weight: 600; color: #0f172a;">${t.ticketNumber}</span>`,
      requester: `<div>
        <div style="font-weight: 600; font-size: 12px; color: #0f172a;">${t.raisedByName || t.raisedByPartyId}</div>
        <div style="font-size: 11px; color: #64748b;">${t.requesterRole || 'User'}</div>
      </div>`,
      subject: `<div>
        <div style="font-weight: 600; font-size: 13px; color: #0f172a;">${t.subject}</div>
        ${t.relatedEntityReference ? `<div style="font-size: 11px; color: #64748b;">Ref: ${t.relatedEntityReference}</div>` : ''}
      </div>`,
      category: `<span style="font-size: 12px; color: #334155;">${t.category.replace(/_/g, ' ')}</span>`,
      priority: renderBadge({ label: t.priority, tone: getTicketPriorityTone(t.priority) }),
      status: renderBadge({ label: t.ticketStatus.replace(/_/g, ' '), tone: getTicketStatusTone(t.ticketStatus) }),
      assigned: `<span style="font-size: 12px; color: #475569;">${t.assignedAgentName || '—'}</span>`,
      action: `<a href="/support/tickets/${t.ticketId}" style="padding: 5px 12px; background: #0f172a; color: #ffffff; text-decoration: none; border-radius: 4px; font-size: 12px; font-weight: 500;">
        Open →
      </a>`
    }))
  });

  const content = `
    ${ribbon}
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      ${tabs}
      ${queueTable}
    </div>
  `;

  return renderAppShell({
    pageTitle: 'Care Triage Queue',
    activeNavId: 'support_queue',
    user: user as any,
    content
  });
}

// ============================================================
// 5. CUSTOMER CARE ANALYTICS & METRICS DASHBOARD
// ============================================================

export function renderCustomerCareDashboardView(
  metrics: CustomerCareDashboardMetrics,
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const ribbon = `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px 24px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 14px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <div>
        <h2 style="margin: 0; font-size: 20px; font-weight: 700; color: #0f172a;">Customer Care Performance & Analytics</h2>
        <p style="margin: 4px 0 0; font-size: 13px; color: #64748b;">Enterprise SLA compliance, first-response velocity, and resolution health.</p>
      </div>
      <div style="display: flex; gap: 10px;">
        <a href="/support/queue" style="padding: 8px 14px; background: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 13px; font-weight: 600;">
          Triage Queue →
        </a>
      </div>
    </div>
  `;

  const topKpis = `
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px;">
      ${renderCard({
        title: 'Total Volume',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #0f172a; margin-top: 4px;">${metrics.totalTickets}</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Cumulative tickets logged</div>
        `
      })}
      ${renderCard({
        title: 'Open Backlog',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #0284c7; margin-top: 4px;">${metrics.openTickets}</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Active in triage or resolution</div>
        `
      })}
      ${renderCard({
        title: 'Escalation Backlog',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: ${metrics.escalatedTickets > 0 ? '#dc2626' : '#16a34a'}; margin-top: 4px;">${metrics.escalatedTickets}</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Cross-team escalated issues</div>
        `
      })}
      ${renderCard({
        title: 'Avg First Response',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #0f172a; margin-top: 4px;">${metrics.avgFirstResponseMinutes}m</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Minutes to initial staff reply</div>
        `
      })}
      ${renderCard({
        title: 'Avg Resolution Time',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: #16a34a; margin-top: 4px;">${metrics.avgResolutionTimeHours}h</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Hours to complete resolution</div>
        `
      })}
      ${renderCard({
        title: 'Reopen Rate',
        content: `
          <div style="font-size: 26px; font-weight: 700; color: ${metrics.reopenRatePct > 10 ? '#dc2626' : '#0f172a'}; margin-top: 4px;">${metrics.reopenRatePct}%</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Tickets reopened by user</div>
        `
      })}
    </div>
  `;

  // Category breakdown table
  const categoryTable = renderTable({
    columns: [
      { key: 'category', header: 'Issue Category' },
      { key: 'volume', header: 'Volume' },
      { key: 'share', header: 'Share (%)' },
      { key: 'resolved', header: 'Resolved Count' }
    ],
    data: metrics.categoryBreakdown.map(c => ({
      category: `<strong>${c.category.replace(/_/g, ' ')}</strong>`,
      volume: String(c.count),
      share: `${c.percentage}%`,
      resolved: String(c.resolvedCount)
    }))
  });

  // Agent workload table
  const agentTable = renderTable({
    columns: [
      { key: 'agent', header: 'Agent Name' },
      { key: 'active', header: 'Active Tickets' },
      { key: 'resolved', header: 'Resolved Tickets' },
      { key: 'avgResolution', header: 'Avg Resolution (h)' }
    ],
    data: metrics.agentWorkload.map(a => ({
      agent: `<strong>${a.agentName}</strong>`,
      active: String(a.activeTickets),
      resolved: String(a.resolvedTickets),
      avgResolution: `${a.avgResolutionHours}h`
    }))
  });

  const content = `
    ${ribbon}
    ${topKpis}
    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px;">
      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <h4 style="margin: 0 0 16px; font-size: 15px; font-weight: 700; color: #0f172a;">Volume by Operational Category</h4>
        ${categoryTable}
      </div>

      <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <h4 style="margin: 0 0 16px; font-size: 15px; font-weight: 700; color: #0f172a;">Care Team & Agent Performance</h4>
        ${agentTable}
      </div>
    </div>
  `;

  return renderAppShell({
    pageTitle: 'Customer Care Analytics',
    activeNavId: 'support_analytics',
    user: user as any,
    content
  });
}

// ============================================================
// 6. ADMIN SUPPORT CONFIGURATION VIEW
// ============================================================

export function renderAdminSupportConfigView(
  user?: { fullName: string; email?: string; activeRole?: string }
): string {
  const content = `
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
      <h2 style="margin: 0 0 6px; font-size: 20px; font-weight: 700; color: #0f172a;">Support Engine Configuration</h2>
      <p style="margin: 0 0 20px; font-size: 13px; color: #64748b;">System routing policies, SLA targets, and role permissions.</p>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
        <div style="padding: 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px;">
          <h4 style="margin: 0 0 10px; font-size: 14px; font-weight: 700; color: #0f172a;">Configured SLA Thresholds</h4>
          <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #334155; line-height: 1.8;">
            <li><strong>URGENT:</strong> 4 Hours (Imminent transit loss / truck breakdown)</li>
            <li><strong>HIGH:</strong> 12 Hours (Disbursement delay / grading dispute)</li>
            <li><strong>NORMAL:</strong> 48 Hours (Standard operational inquiry)</li>
            <li><strong>LOW:</strong> 72 Hours (General informational questions)</li>
          </ul>
        </div>

        <div style="padding: 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px;">
          <h4 style="margin: 0 0 10px; font-size: 14px; font-weight: 700; color: #0f172a;">Active Support Teams</h4>
          <ul style="margin: 0; padding-left: 20px; font-size: 13px; color: #334155; line-height: 1.8;">
            <li><code>FINANCE_SUPPORT</code> — Payments, Wallets, Settlements & Financing</li>
            <li><code>LOGISTICS_SUPPORT</code> — Haulage, Shipments, Waybills & Proof of Delivery</li>
            <li><code>QUALITY_OPERATIONS</code> — Grading, Laboratory Tests & Warehouse Receipts</li>
            <li><code>ORDER_FULFILLMENT</code> — Marketplace Contracts & Allocations</li>
            <li><code>TECHNICAL_SUPPORT</code> — Platform Access & Application Errors</li>
            <li><code>COMPLIANCE_LEGAL</code> — KYC, Cooperative Verification & Audits</li>
            <li><code>GENERAL_SUPPORT</code> — Primary triage desk</li>
          </ul>
        </div>
      </div>
    </div>
  `;

  return renderAppShell({
    pageTitle: 'Support Configuration',
    activeNavId: 'support_portal',
    user: user as any,
    content
  });
}
