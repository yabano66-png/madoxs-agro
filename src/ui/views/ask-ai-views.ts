/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP/MATIP)
 * Customer Support Dedicated Chat & Direct Customer Care Interface
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Direct two-way Customer Care chat backed by the real support ticket engine:
 * - GET  /api/v1/support/tickets           (load the customer's conversation threads)
 * - GET  /api/v1/support/tickets/:id       (messages, with internal notes filtered out)
 * - POST /api/v1/support/tickets           (first message opens a tracked ticket)
 * - POST /api/v1/support/tickets/:id/messages (subsequent replies in real time)
 */

import { renderAppShell } from '../components/shell.ts';
import { renderIcon } from '../icons.ts';

export interface AskAiChatPageProps {
  user?: any;
  userRole?: string;
  initialQuery?: string;
}

export function renderAskAiChatPage(props: AskAiChatPageProps = {}): string {
  const user = props.user || {};
  const userName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Valued Participant';
  const userId = String(user.userId || '');
  const initialQuery = props.initialQuery || '';
  const phoneIconSvg = JSON.stringify(renderIcon('phone', { size: 18 }));

  const contentHtml = `
    <div class="cs-page" style="max-width: 1120px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.1rem;">

      <!-- Customer Support Header Card -->
      <div style="background: linear-gradient(135deg, #0c2b24 0%, #123C32 60%, #1c5245 100%); color: #ffffff; border-radius: 16px; padding: 1.4rem 1.6rem; box-shadow: 0 10px 25px -5px rgba(18, 60, 50, 0.35); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div style="display: flex; align-items: center; gap: 0.95rem; flex: 1; min-width: 240px;">
          <div style="width: 50px; height: 50px; border-radius: 14px; background: rgba(255,255,255,0.12); display: flex; align-items: center; justify-content: center; color: #a7f3d0; border: 1px solid rgba(255,255,255,0.22); flex-shrink: 0;">
            ${renderIcon('phone', { size: 26 })}
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
              <h1 style="margin: 0; font-size: 1.4rem; font-weight: 800; letter-spacing: -0.02em; color: #ffffff;">Customer Support</h1>
              <span style="display: inline-flex; align-items: center; gap: 0.35rem; background: rgba(16, 185, 129, 0.2); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.4); font-size: 0.7rem; font-weight: 700; padding: 0.2rem 0.6rem; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.04em;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #34d399; display: inline-block; box-shadow: 0 0 8px #34d399;"></span>
                Online &bull; Customer Care
              </span>
            </div>
            <p style="margin: 0.3rem 0 0; font-size: 0.86rem; color: #d1fae5; line-height: 1.45;">
              <strong>Madox Customer Support Desk</strong> &mdash; Chat directly with a real Customer Care agent about payments, orders, wallet funding, KYC, farm verification, vendor issues, and more.
            </p>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">
          <button type="button" id="csRefreshBtn" class="mx-btn" style="background: rgba(255,255,255,0.12); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); border-radius: 8px; padding: 0.5rem 0.85rem; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('refresh', { size: 15 })}
            <span>Refresh</span>
          </button>
          <button type="button" id="csNewConversationBtn" class="mx-btn" style="background: rgba(255,255,255,0.12); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); border-radius: 8px; padding: 0.5rem 0.85rem; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem;">
            ${renderIcon('plus', { size: 15 })}
            <span>New Conversation</span>
          </button>
          <a href="/support" class="mx-btn" style="background: #ffffff; color: #0c2b24; border: none; border-radius: 8px; padding: 0.5rem 0.95rem; font-size: 0.8rem; font-weight: 700; text-decoration: none; display: inline-flex; align-items: center; gap: 0.4rem; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
            ${renderIcon('file-text', { size: 15 })}
            <span>All Support Tickets</span>
          </a>
        </div>
      </div>

      <div id="csPageNotice" role="status" aria-live="polite" style="display: none; padding: 0.65rem 0.9rem; border-radius: 10px; font-size: 0.84rem; font-weight: 500;"></div>

      <div class="cs-layout" style="display: grid; grid-template-columns: minmax(0, 1fr) 310px; gap: 1.1rem; align-items: start;">

        <!-- Direct Customer Care Chat Card -->
        <div style="background: var(--mx-surface, #ffffff); border: 1px solid var(--mx-border, #E2E8F0); border-radius: 16px; box-shadow: var(--mx-shadow-sm); overflow: hidden; display: flex; flex-direction: column; min-width: 0;">

          <div id="csActiveTicketBar" style="padding: 0.8rem 1.1rem; border-bottom: 1px solid var(--mx-border, #E2E8F0); background: #F8FAFC;">
            <div style="font-size: 0.82rem; font-weight: 600; color: #334155;">New conversation with Customer Care</div>
          </div>

          <div id="csChatStream" style="min-height: 300px; height: clamp(320px, 46vh, 470px); overflow-y: auto; padding: 1.15rem; display: flex; flex-direction: column; gap: 0.85rem; background: var(--mx-bg-app, #F8FAFC); scroll-behavior: smooth;">
            <div style="text-align: center; font-size: 0.84rem; color: #64748B; padding: 1rem;">Loading your Customer Support conversations&hellip;</div>
          </div>

          <div style="padding: 0.85rem 1.1rem 0.65rem; border-top: 1px solid var(--mx-border, #E2E8F0); background: #FFFFFF;">
            <div style="font-size: 0.72rem; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.45rem;">Quick Issue Shortcuts &bull; Select a topic</div>
            <div id="csTopicChips" style="display: flex; flex-wrap: wrap; gap: 0.4rem;">
              <button type="button" data-topic="PAYMENT_ISSUES" class="cs-topic-chip">💳 Payment / Wallet Funding</button>
              <button type="button" data-topic="ORDERS_DELIVERY" class="cs-topic-chip">📦 Order &amp; Delivery Issue</button>
              <button type="button" data-topic="ACCOUNT_LOGIN" class="cs-topic-chip">🔐 Account / KYC Help</button>
              <button type="button" data-topic="FARMER_FARM_RECORDS" class="cs-topic-chip">🌾 Farm Verification</button>
              <button type="button" data-topic="VENDOR_SUPPLIER_ISSUES" class="cs-topic-chip">🏷️ Vendor / Input Issue</button>
              <button type="button" data-topic="GENERAL_QUESTIONS" class="cs-topic-chip">🎧 Talk to Customer Care Agent</button>
            </div>
          </div>

          <div style="padding: 0.85rem 1.1rem 1rem; background: var(--mx-surface, #ffffff); border-top: 1px solid var(--mx-border, #E2E8F0);">
            <form id="csMessageForm" style="display: flex; gap: 0.65rem; align-items: flex-end; margin: 0;">
              <textarea
                id="csMessageInput"
                rows="2"
                placeholder="Describe your issue and chat directly with Customer Care..."
                aria-label="Message Customer Care"
                style="flex: 1; min-height: 46px; max-height: 130px; resize: vertical; padding: 0.65rem 0.85rem; border-radius: 10px; border: 1.5px solid #CBD5E1; background: #FFFFFF; color: #1E293B; font-size: 0.89rem; font-family: inherit; line-height: 1.45; outline: none;"
              ></textarea>
              <button type="submit" id="csSendBtn" class="mx-btn mx-btn-primary" style="height: 46px; padding: 0 1.15rem; border-radius: 10px; background: #047857; color: #ffffff; font-weight: 700; font-size: 0.88rem; display: inline-flex; align-items: center; gap: 0.4rem; border: none; cursor: pointer; flex-shrink: 0;">
                <span>Send</span>
              </button>
            </form>
            <div style="margin-top: 0.45rem; display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; font-size: 0.72rem; color: #64748B;">
              <span>Press <kbd style="background: rgba(0,0,0,0.06); padding: 1px 5px; border-radius: 4px; font-family: monospace;">Enter</kbd> to send, <kbd style="background: rgba(0,0,0,0.06); padding: 1px 5px; border-radius: 4px; font-family: monospace;">Shift + Enter</kbd> for a new line</span>
              <span>Replies from Customer Care appear automatically while this page is open.</span>
            </div>
          </div>
        </div>

        <!-- Conversation History Sidebar -->
        <aside style="display: flex; flex-direction: column; gap: 0.85rem; min-width: 0;">
          <div style="background: var(--mx-surface, #ffffff); border: 1px solid var(--mx-border, #E2E8F0); border-radius: 14px; padding: 0.95rem; box-shadow: var(--mx-shadow-sm);">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-bottom: 0.65rem;">
              <strong style="font-size: 0.88rem; color: #0F172A; display: inline-flex; align-items: center; gap: 0.4rem;">${renderIcon('message-square', { size: 16 })} Your Conversations</strong>
              <span id="csSelectedTopicLabel" style="display: none;">Talk to Customer Care Agent</span>
            </div>
            <div id="csTicketHistory" style="display: flex; flex-direction: column;">
              <div style="padding: 0.85rem; border: 1px dashed var(--mx-border, #CBD5E1); border-radius: 10px; font-size: 0.8rem; color: var(--mx-text-muted, #64748B); text-align: center;">Loading conversations&hellip;</div>
            </div>
            <a href="/support" style="display: inline-flex; align-items: center; gap: 0.35rem; margin-top: 0.5rem; font-size: 0.78rem; font-weight: 700; color: #047857; text-decoration: none;">View all support tickets, status &amp; SLA history &rarr;</a>
          </div>

          <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 12px; padding: 0.85rem; font-size: 0.78rem; line-height: 1.5; color: #065F46;">
            <strong style="display: block; margin-bottom: 0.2rem;">Direct line to Customer Care</strong>
            Every message you send here opens or updates a real support ticket visible to our Customer Care team. Replies from agents appear in this chat automatically. Internal staff notes are never shown to customers.
          </div>
        </aside>
      </div>
    </div>

    <style>
      .cs-topic-chip {
        background: #ffffff;
        color: #334155;
        border: 1px solid #CBD5E1;
        border-radius: 9999px;
        padding: 0.35rem 0.75rem;
        font-size: 0.76rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s ease;
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
      }
      .cs-topic-chip:hover {
        border-color: #047857;
        color: #047857;
      }
      .cs-ticket-item:hover {
        border-color: #047857 !important;
      }
      @media (max-width: 900px) {
        .cs-layout {
          grid-template-columns: minmax(0, 1fr) !important;
        }
      }
      @media (max-width: 640px) {
        #csChatStream {
          padding: 0.85rem !important;
          height: clamp(260px, 44vh, 420px) !important;
        }
        #csMessageForm {
          gap: 0.45rem !important;
        }
        #csSendBtn {
          padding: 0 0.85rem !important;
        }
        .cs-topic-chip {
          font-size: 0.72rem;
          padding: 0.32rem 0.65rem;
        }
      }
    </style>

    <script>
      (function initCustomerSupportChat() {
        const CS_USER_ID = ${JSON.stringify(userId)};
        const CS_USER_NAME = ${JSON.stringify(userName)};
        const CS_TOPIC_STORAGE_KEY = 'madox_cs_selected_topic_v1';
        const CS_PHONE_ICON = ${phoneIconSvg};
        const CS_TOPICS = {
          GENERAL_QUESTIONS: { label: 'Talk to Customer Care Agent', category: 'GENERAL_QUESTIONS', subject: 'Customer Support Request', priority: 'NORMAL' },
          PAYMENT_ISSUES: { label: 'Payment / Wallet Funding', category: 'PAYMENT_ISSUES', subject: 'Payment / Wallet Funding Issue', priority: 'HIGH' },
          ORDERS_DELIVERY: { label: 'Order & Delivery Issue', category: 'ORDERS_DELIVERY', subject: 'Order & Delivery Issue', priority: 'HIGH' },
          ACCOUNT_LOGIN: { label: 'Account / KYC Help', category: 'ACCOUNT_LOGIN', subject: 'Account / KYC Help', priority: 'NORMAL' },
          FARMER_FARM_RECORDS: { label: 'Farm Verification', category: 'FARMER_FARM_RECORDS', subject: 'Farm Verification Help', priority: 'NORMAL' },
          VENDOR_SUPPLIER_ISSUES: { label: 'Vendor / Input Issue', category: 'VENDOR_SUPPLIER_ISSUES', subject: 'Vendor / Input Issue', priority: 'NORMAL' }
        };

        let selectedTopic = 'GENERAL_QUESTIONS';
        let allTickets = [];
        let activeTicketId = null;
        let activeTicket = null;
        let activeMessages = [];
        let lastThreadSignature = '';
        let sending = false;
        let pollingBusy = false;
        let pollTicks = 0;
        let initialized = false;

        function $(id) { return document.getElementById(id); }

        function escapeHtml(str) {
          if (str === null || str === undefined) return '';
          return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
        }

        function formatTime(value) {
          if (!value) return '';
          const d = new Date(value);
          if (isNaN(d.getTime())) return '';
          return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
        }

        function statusLabel(status) {
          if (!status) return 'OPEN';
          return String(status).split('_').join(' ');
        }

        function statusTone(status) {
          const s = String(status || '');
          if (s === 'RESOLVED' || s === 'CLOSED') return { bg: '#ECFDF5', color: '#065F46', border: '#A7F3D0' };
          if (s === 'ESCALATED' || s === 'WAITING_FOR_INTERNAL_TEAM') return { bg: '#FEF2F2', color: '#991B1B', border: '#FECACA' };
          if (s === 'WAITING_FOR_REQUESTER' || s === 'REOPENED') return { bg: '#FFFBEB', color: '#92400E', border: '#FDE68A' };
          return { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' };
        }

        function isClosedStatus(status) {
          return status === 'CLOSED' || status === 'RESOLVED';
        }

        function apiHeaders(includeJson) {
          const headers = {};
          if (includeJson) headers['Content-Type'] = 'application/json';
          try {
            const token = localStorage.getItem('matip_token');
            if (token && token !== 'null' && token !== 'undefined') headers['Authorization'] = 'Bearer ' + token;
          } catch (e) {}
          return headers;
        }

        function belongsToCurrentUser(ticket) {
          if (!CS_USER_ID) return true;
          if (!ticket || !ticket.raisedByUserId) return true;
          return ticket.raisedByUserId === CS_USER_ID;
        }

        function showNotice(message, kind) {
          const el = $('csPageNotice');
          if (!el) return;
          if (!message) {
            el.style.display = 'none';
            el.textContent = '';
            return;
          }
          el.textContent = message;
          el.style.display = 'block';
          if (kind === 'error') {
            el.style.background = '#FEF2F2';
            el.style.color = '#991B1B';
            el.style.border = '1px solid #FECACA';
          } else if (kind === 'success') {
            el.style.background = '#ECFDF5';
            el.style.color = '#065F46';
            el.style.border = '1px solid #A7F3D0';
          } else {
            el.style.background = '#EFF6FF';
            el.style.color = '#1E40AF';
            el.style.border = '1px solid #BFDBFE';
          }
        }

        function renderTopicChips() {
          const chips = document.querySelectorAll('#csTopicChips [data-topic]');
          chips.forEach(function(chip) {
            const topicKey = chip.getAttribute('data-topic');
            const isActive = topicKey === selectedTopic;
            chip.style.background = isActive ? '#047857' : '#FFFFFF';
            chip.style.color = isActive ? '#FFFFFF' : '#334155';
            chip.style.borderColor = isActive ? '#047857' : '#CBD5E1';
          });
          const labelEl = $('csSelectedTopicLabel');
          const topic = CS_TOPICS[selectedTopic] || CS_TOPICS.GENERAL_QUESTIONS;
          if (labelEl) labelEl.textContent = topic.label;
        }

        function setTopic(topicKey) {
          if (!CS_TOPICS[topicKey]) return;
          selectedTopic = topicKey;
          try { localStorage.setItem(CS_TOPIC_STORAGE_KEY, topicKey); } catch (e) {}
          renderTopicChips();
          updateComposerState();
          const input = $('csMessageInput');
          if (input && !input.disabled) input.focus();
        }

        function renderTicketList() {
          const container = $('csTicketHistory');
          if (!container) return;
          if (!allTickets.length) {
            container.innerHTML = '<div style="padding: 0.85rem; border: 1px dashed var(--mx-border, #CBD5E1); border-radius: 10px; font-size: 0.8rem; color: var(--mx-text-muted, #64748B); text-align: center;">No support conversations yet. Send a message to start one.</div>';
            return;
          }
          container.innerHTML = allTickets.map(function(t) {
            const active = t.ticketId === activeTicketId;
            const tone = statusTone(t.ticketStatus);
            const label = escapeHtml(t.ticketNumber || t.ticketId);
            const subject = escapeHtml(t.subject || 'Customer Support Request');
            const updated = formatTime(t.lastMessageAt || t.updatedAt || t.createdAt);
            return '<button type="button" data-ticket-id="' + escapeHtml(t.ticketId) + '" class="cs-ticket-item" style="width: 100%; text-align: left; padding: 0.7rem 0.8rem; border-radius: 10px; border: 1.5px solid ' + (active ? '#047857' : '#E2E8F0') + '; background: ' + (active ? '#F0FDF4' : '#FFFFFF') + '; cursor: pointer; display: flex; flex-direction: column; gap: 0.28rem; margin-bottom: 0.45rem;">' +
              '<span style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">' +
                '<strong style="font-size: 0.76rem; color: #0F172A; font-family: monospace;">' + label + '</strong>' +
                '<span style="font-size: 0.63rem; font-weight: 700; padding: 2px 6px; border-radius: 9999px; background: ' + tone.bg + '; color: ' + tone.color + '; border: 1px solid ' + tone.border + '; white-space: nowrap;">' + escapeHtml(statusLabel(t.ticketStatus)) + '</span>' +
              '</span>' +
              '<span style="font-size: 0.8rem; font-weight: 600; color: #1E293B; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">' + subject + '</span>' +
              '<span style="font-size: 0.69rem; color: #64748B;">' + escapeHtml(updated) + '</span>' +
            '</button>';
          }).join('');
        }

        function updateActiveTicketBar() {
          const bar = $('csActiveTicketBar');
          if (!bar) return;
          const topic = CS_TOPICS[selectedTopic] || CS_TOPICS.GENERAL_QUESTIONS;
          if (!activeTicket) {
            bar.innerHTML = '<div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">' +
              '<span style="display: inline-flex; align-items: center; gap: 0.35rem; font-size: 0.78rem; font-weight: 700; color: #065F46;"><span style="width: 8px; height: 8px; border-radius: 50%; background: #10B981; display: inline-block;"></span>New Conversation</span>' +
              '<span style="font-size: 0.78rem; color: #64748B;">Topic: <strong>' + escapeHtml(topic.label) + '</strong></span>' +
            '</div>';
            return;
          }
          const tone = statusTone(activeTicket.ticketStatus);
          const readOnly = isClosedStatus(activeTicket.ticketStatus);
          bar.innerHTML = '<div style="display: flex; align-items: center; gap: 0.55rem; flex-wrap: wrap;">' +
            '<span style="font-family: monospace; font-size: 0.78rem; font-weight: 700; color: #0F172A;">' + escapeHtml(activeTicket.ticketNumber || activeTicket.ticketId) + '</span>' +
            '<span style="font-size: 0.64rem; font-weight: 700; padding: 2px 7px; border-radius: 9999px; background: ' + tone.bg + '; color: ' + tone.color + '; border: 1px solid ' + tone.border + ';">' + escapeHtml(statusLabel(activeTicket.ticketStatus)) + '</span>' +
            '<span style="font-size: 0.79rem; font-weight: 600; color: #334155; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%;">' + escapeHtml(activeTicket.subject || '') + '</span>' +
            (activeTicket.assignedAgentName ? '<span style="font-size: 0.72rem; color: #64748B; margin-left: auto;">Agent: ' + escapeHtml(activeTicket.assignedAgentName) + '</span>' : '') +
          '</div>' +
          (readOnly ? '<div style="margin-top: 0.45rem; font-size: 0.76rem; color: #92400E; background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 0.45rem 0.65rem;">This conversation is marked ' + escapeHtml(statusLabel(activeTicket.ticketStatus)) + '. Click New Conversation to start a fresh chat.</div>' : '');
        }

        function renderMessageBubble(m) {
          const mine = Boolean(CS_USER_ID && m.senderUserId && m.senderUserId === CS_USER_ID);
          const bodyHtml = escapeHtml(m.messageBody || '').split(String.fromCharCode(10)).join('<br/>');
          const senderLabel = mine ? 'You' : (m.senderName || 'Customer Care');
          const roleLabel = mine ? '' : ' · Customer Care';
          const bubbleStyle = mine
            ? 'background: linear-gradient(135deg, #047857 0%, #065F46 100%); color: #FFFFFF; border-radius: 14px 14px 4px 14px; padding: 0.7rem 0.95rem; font-size: 0.875rem; line-height: 1.5; max-width: 86%; word-break: break-word;'
            : 'background: #FFFFFF; color: #1E293B; border: 1px solid #E2E8F0; border-radius: 4px 14px 14px 14px; padding: 0.7rem 0.95rem; font-size: 0.875rem; line-height: 1.5; max-width: 86%; word-break: break-word; box-shadow: 0 1px 3px rgba(15,23,42,0.05);';
          return '<div style="display: flex; flex-direction: column; align-items: ' + (mine ? 'flex-end' : 'flex-start') + ';">' +
            '<div style="font-size: 0.69rem; color: #64748B; margin-bottom: 0.18rem;">' + escapeHtml(senderLabel + roleLabel) + '</div>' +
            '<div style="' + bubbleStyle + '">' + bodyHtml + '</div>' +
            '<div style="font-size: 0.65rem; color: #94A3B8; margin-top: 0.18rem;">' + escapeHtml(formatTime(m.sentAt)) + '</div>' +
          '</div>';
        }

        function renderThread(forceScroll) {
          const stream = $('csChatStream');
          if (!stream) return;
          const parts = [];
          if (activeTicket && activeMessages.length > 0) {
            parts.push('<div style="text-align: center; font-size: 0.72rem; color: #64748B; margin-bottom: 0.25rem;">Conversation started ' + escapeHtml(formatTime(activeTicket.createdAt)) + '</div>');
            activeMessages.forEach(function(m) { parts.push(renderMessageBubble(m)); });
          } else if (activeTicket && activeMessages.length === 0) {
            parts.push('<div style="text-align: center; font-size: 0.82rem; color: #64748B; padding: 1.25rem;">No messages in this conversation yet. Send a message to Customer Care below.</div>');
          } else {
            parts.push('<div style="display: flex; flex-direction: column; gap: 0.75rem;">' +
              '<div style="display: flex; gap: 0.65rem; align-items: flex-start;">' +
                '<div style="width: 34px; height: 34px; border-radius: 10px; background: linear-gradient(135deg, #047857 0%, #065F46 100%); color: #FFFFFF; display: flex; align-items: center; justify-content: center; flex-shrink: 0;">' + CS_PHONE_ICON + '</div>' +
                '<div style="background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 4px 14px 14px 14px; padding: 0.85rem 1rem; font-size: 0.88rem; line-height: 1.6; color: #334155; max-width: 90%;">' +
                  '<strong style="color: #0F172A;">Welcome to Madox Customer Support, ' + escapeHtml(CS_USER_NAME) + '!</strong><br/>' +
                  'Send a message below to chat directly with a real Customer Care agent. Your conversation is automatically tracked as a support ticket so you can view status and history anytime.' +
                '</div>' +
              '</div>' +
            '</div>');
          }
          if (activeTicket && isClosedStatus(activeTicket.ticketStatus)) {
            parts.push('<div style="text-align: center; font-size: 0.78rem; color: #92400E; background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 0.55rem 0.75rem;">This ticket is ' + escapeHtml(statusLabel(activeTicket.ticketStatus)) + '. Click New Conversation to start a fresh chat with Customer Care.</div>');
          }
          stream.innerHTML = parts.join('');
          if (forceScroll) stream.scrollTop = stream.scrollHeight;
        }

        function threadSignature(ticket, messages) {
          const msgSig = (messages || []).map(function(m) { return (m.messageId || '') + ':' + (m.sentAt || ''); }).join('|');
          const ticketPart = ticket ? (ticket.ticketId + ':' + ticket.ticketStatus + ':' + (ticket.updatedAt || '') + ':' + (ticket.assignedAgentName || '')) : 'draft';
          return ticketPart + '::' + msgSig;
        }

        function updateComposerState() {
          const input = $('csMessageInput');
          const btn = $('csSendBtn');
          const readOnly = Boolean(activeTicket && isClosedStatus(activeTicket.ticketStatus));
          if (input) {
            input.disabled = sending;
            if (readOnly) {
              input.placeholder = 'Start a new conversation to message Customer Care...';
            } else {
              const topic = CS_TOPICS[selectedTopic] || CS_TOPICS.GENERAL_QUESTIONS;
              input.placeholder = 'Describe your ' + topic.label.toLowerCase() + ' issue...';
            }
          }
          if (btn) {
            btn.disabled = sending || readOnly;
            btn.style.opacity = (sending || readOnly) ? '0.6' : '1';
            btn.innerHTML = sending ? '<span>Sending...</span>' : '<span>Send</span>';
          }
        }

        async function fetchJson(url, options) {
          const opts = Object.assign({ credentials: 'same-origin' }, options || {});
          opts.headers = Object.assign(apiHeaders(Boolean(opts.body)), opts.headers || {});
          const res = await fetch(url, opts);
          let data = {};
          try { data = await res.json(); } catch (e) { data = {}; }
          if (!res.ok) {
            const err = new Error(data.error || data.message || ('Request failed (HTTP ' + res.status + ')'));
            err.status = res.status;
            throw err;
          }
          return data;
        }

        async function fetchTicketsFromServer() {
          const data = await fetchJson('/api/v1/support/tickets');
          const raw = Array.isArray(data.tickets) ? data.tickets : [];
          return raw.filter(belongsToCurrentUser).sort(function(a, b) {
            const ta = new Date(a.lastMessageAt || a.updatedAt || a.createdAt || 0).getTime();
            const tb = new Date(b.lastMessageAt || b.updatedAt || b.createdAt || 0).getTime();
            return tb - ta;
          });
        }

        async function selectTicket(ticketId, options) {
          const opts = options || {};
          if (!ticketId) return false;
          try {
            const data = await fetchJson('/api/v1/support/tickets/' + encodeURIComponent(ticketId));
            if (!data || !data.ticket) throw new Error('Conversation not found');
            activeTicketId = data.ticket.ticketId;
            activeTicket = data.ticket;
            activeMessages = (Array.isArray(data.messages) ? data.messages : []).filter(function(m) { return !m.isInternalNote; });
            const sig = threadSignature(activeTicket, activeMessages);
            const changed = sig !== lastThreadSignature;
            if (changed || opts.forceRender) {
              lastThreadSignature = sig;
              renderThread(Boolean(opts.scroll !== false));
            }
            updateActiveTicketBar();
            updateComposerState();
            renderTicketList();
            return true;
          } catch (err) {
            if (!opts.silent) showNotice(err.message || 'Unable to load conversation.', 'error');
            return false;
          }
        }

        async function loadTickets(preferredTicketId, options) {
          const opts = options || {};
          try {
            const tickets = await fetchTicketsFromServer();
            allTickets = tickets;
            const wanted = preferredTicketId || activeTicketId;
            if (wanted && tickets.some(function(t) { return t.ticketId === wanted; })) {
              await selectTicket(wanted, { scroll: false, forceRender: opts.forceRender });
              return;
            }
            if (!opts.keepDraft) {
              const openTicket = tickets.find(function(t) { return !isClosedStatus(t.ticketStatus); });
              if (openTicket) {
                await selectTicket(openTicket.ticketId, { scroll: false, forceRender: opts.forceRender });
                return;
              }
            }
            if (!activeTicketId) {
              activeTicket = null;
              activeMessages = [];
              lastThreadSignature = '';
              renderTicketList();
              updateActiveTicketBar();
              renderThread(false);
              updateComposerState();
            } else {
              renderTicketList();
            }
          } catch (err) {
            if (!opts.silent) showNotice(err.message || 'Unable to load support conversations.', 'error');
          }
        }

        function startNewConversation(shouldFocus) {
          activeTicketId = null;
          activeTicket = null;
          activeMessages = [];
          lastThreadSignature = '';
          showNotice('', 'info');
          renderTicketList();
          updateActiveTicketBar();
          renderThread(false);
          updateComposerState();
          if (shouldFocus) {
            const input = $('csMessageInput');
            if (input && !input.disabled) input.focus();
          }
        }

        function restoreSelectedTopic() {
          try {
            const saved = localStorage.getItem(CS_TOPIC_STORAGE_KEY);
            if (saved && CS_TOPICS[saved]) selectedTopic = saved;
          } catch (e) {}
        }

        async function refreshTicketListOnly() {
          try {
            const tickets = await fetchTicketsFromServer();
            allTickets = tickets;
            if (activeTicketId) {
              const match = tickets.find(function(t) { return t.ticketId === activeTicketId; });
              if (match) activeTicket = Object.assign({}, activeTicket || {}, match);
            }
            renderTicketList();
            updateActiveTicketBar();
          } catch (e) {}
        }

        async function sendMessage() {
          if (sending) return;
          const input = $('csMessageInput');
          if (!input) return;
          const text = String(input.value || '').trim();
          if (!text) {
            showNotice('Please type a message for Customer Care before sending.', 'error');
            input.focus();
            return;
          }
          if (activeTicket && isClosedStatus(activeTicket.ticketStatus)) {
            showNotice('This conversation is ' + statusLabel(activeTicket.ticketStatus) + '. Click New Conversation to start a new chat.', 'info');
            return;
          }

          sending = true;
          updateComposerState();
          showNotice('Sending your message to Customer Care...', 'info');
          try {
            if (!activeTicketId) {
              const topic = CS_TOPICS[selectedTopic] || CS_TOPICS.GENERAL_QUESTIONS;
              const firstLine = text.split(String.fromCharCode(10))[0].trim();
              const snippet = firstLine.slice(0, 60);
              const subject = snippet ? (topic.subject + ' - ' + snippet) : topic.subject;
              const data = await fetchJson('/api/v1/support/tickets', {
                method: 'POST',
                body: JSON.stringify({
                  category: topic.category,
                  subject: subject,
                  description: text,
                  message: text,
                  priority: topic.priority || 'NORMAL'
                })
              });
              const ticket = data.ticket || (data.ticketId ? { ticketId: data.ticketId, ticketStatus: 'OPEN', subject: subject, createdAt: new Date().toISOString() } : null);
              if (!ticket || !ticket.ticketId) throw new Error('Support ticket was not created.');
              input.value = '';
              activeTicketId = ticket.ticketId;
              activeTicket = ticket;
              activeMessages = [];
              lastThreadSignature = '';
              await loadTickets(ticket.ticketId, { forceRender: true, keepDraft: true });
              showNotice('Message delivered to Customer Care. Conversation ' + (ticket.ticketNumber || ticket.ticketId) + ' is now open.', 'success');
            } else {
              const ticketIdForMessage = activeTicketId;
              await fetchJson('/api/v1/support/tickets/' + encodeURIComponent(ticketIdForMessage) + '/messages', {
                method: 'POST',
                body: JSON.stringify({ messageBody: text, isInternalNote: false })
              });
              input.value = '';
              await selectTicket(ticketIdForMessage, { forceRender: false, scroll: true });
              await refreshTicketListOnly();
              showNotice('Message sent to Customer Care.', 'success');
            }
          } catch (err) {
            showNotice(err.message || 'Unable to send your message. Please try again.', 'error');
          } finally {
            sending = false;
            updateComposerState();
            const refreshedInput = $('csMessageInput');
            if (refreshedInput && !refreshedInput.disabled) refreshedInput.focus();
          }
        }

        async function refreshActiveThread(showNoticeOnError) {
          if (!activeTicketId || pollingBusy) return;
          pollingBusy = true;
          try {
            await selectTicket(activeTicketId, { silent: !showNoticeOnError, scroll: true, forceRender: false });
          } finally {
            pollingBusy = false;
          }
        }

        async function manualRefresh() {
          showNotice('Refreshing conversation...', 'info');
          await loadTickets(activeTicketId, { keepDraft: !activeTicketId, silent: false });
          if (activeTicketId) await refreshActiveThread(true);
          await refreshTicketListOnly();
          showNotice(activeTicketId ? 'Conversation refreshed.' : 'Support inbox refreshed.', 'success');
        }

        function wireEvents() {
          const form = $('csMessageForm');
          if (form) {
            form.addEventListener('submit', function(e) {
              e.preventDefault();
              sendMessage();
            });
          }
          const input = $('csMessageInput');
          if (input) {
            input.addEventListener('keydown', function(e) {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            });
          }
          const topicWrap = $('csTopicChips');
          if (topicWrap) {
            topicWrap.addEventListener('click', function(e) {
              const chip = e.target && e.target.closest ? e.target.closest('[data-topic]') : null;
              if (chip) setTopic(chip.getAttribute('data-topic'));
            });
          }
          const history = $('csTicketHistory');
          if (history) {
            history.addEventListener('click', function(e) {
              const item = e.target && e.target.closest ? e.target.closest('[data-ticket-id]') : null;
              if (!item) return;
              const ticketId = item.getAttribute('data-ticket-id');
              if (ticketId) selectTicket(ticketId, { forceRender: true, scroll: true });
            });
          }
          const refreshBtn = $('csRefreshBtn');
          if (refreshBtn) refreshBtn.addEventListener('click', manualRefresh);
          const newBtn = $('csNewConversationBtn');
          if (newBtn) newBtn.addEventListener('click', function() { startNewConversation(true); });
        }

        async function initCustomerSupport() {
          if (initialized) return;
          initialized = true;
          restoreSelectedTopic();
          renderTopicChips();
          wireEvents();
          updateComposerState();
          const params = new URLSearchParams(window.location.search || '');
          const preferred = params.get('ticket') || '';
          const initialQuery = params.get('q') || '';
          const input = $('csMessageInput');
          if (initialQuery && input) input.value = initialQuery;
          await loadTickets(preferred || null, { silent: false });
          if (!activeTicketId) startNewConversation(false);
          setInterval(function() {
            if (document.hidden) return;
            pollTicks += 1;
            if (activeTicketId) refreshActiveThread(false);
            if (pollTicks % 3 === 0) refreshTicketListOnly();
          }, 5000);
        }

        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', initCustomerSupport);
        } else {
          initCustomerSupport();
        }
      })();
    </script>
  `;

  return renderAppShell({
    title: 'Customer Support — Madox Customer Support Desk',
    activeNavId: 'chat',
    pageTitle: 'Customer Support',
    content: contentHtml,
    user: props.user
  });
}
