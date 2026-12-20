/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP/MATIP)
 * Ask AI Dedicated Chat & Platform Intelligence Interface
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { renderAppShell, escapeHtml } from '../components/shell.ts';
import { renderIcon } from '../icons.ts';

export interface AskAiChatPageProps {
  user?: any;
  userRole?: string;
  initialQuery?: string;
}

export function renderAskAiChatPage(props: AskAiChatPageProps = {}): string {
  const user = props.user || {};
  const userName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Valued Participant';
  const accountType = user.accountType || 'PERSONAL';

  const contentHtml = `
    <div style="max-width: 1040px; margin: 0 auto; display: flex; flex-direction: column; gap: 1.25rem;">

      <!-- Top Header & Context Card -->
      <div style="background: linear-gradient(135deg, #0c2b24 0%, #123C32 60%, #1c5245 100%); color: #ffffff; border-radius: 16px; padding: 1.5rem 1.75rem; box-shadow: 0 10px 25px -5px rgba(18, 60, 50, 0.35); position: relative; overflow: hidden; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
        <div style="display: flex; align-items: center; gap: 1rem; z-index: 2;">
          <div style="width: 52px; height: 52px; border-radius: 14px; background: rgba(255, 255, 255, 0.12); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; color: #a7f3d0; border: 1px solid rgba(255,255,255,0.22); box-shadow: 0 4px 12px rgba(0,0,0,0.25);">
            ${renderIcon('sparkles', { size: 28 })}
          </div>
          <div>
            <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
              <h1 style="margin: 0; font-size: 1.45rem; font-weight: 800; letter-spacing: -0.02em; color: #ffffff;">Madox AI Platform Assistant</h1>
              <span style="display: inline-flex; align-items: center; gap: 0.35rem; background: rgba(16, 185, 129, 0.2); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.4); font-size: 0.72rem; font-weight: 700; padding: 0.2rem 0.6rem; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.04em;">
                <span style="width: 7px; height: 7px; border-radius: 50%; background: #34d399; display: inline-block; box-shadow: 0 0 8px #34d399;"></span>
                Online &bull; Platform Intelligence
              </span>
            </div>
            <p style="margin: 0.3rem 0 0; font-size: 0.875rem; color: #d1fae5; line-height: 1.4;">
              Ask anything regarding farm verification, digital wallet funding, commodity orders, payment escrow, outgrower quotas, and platform features.
            </p>
          </div>
        </div>

        <div style="display: flex; align-items: center; gap: 0.65rem; z-index: 2;">
          <button type="button" onclick="clearAiChatHistory()" class="mx-btn" style="background: rgba(255,255,255,0.12); color: #ffffff; border: 1px solid rgba(255,255,255,0.25); border-radius: 8px; padding: 0.5rem 0.85rem; font-size: 0.8rem; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 0.4rem; transition: background 0.15s ease;">
            ${renderIcon('trash', { size: 15 })}
            <span>Clear Chat</span>
          </button>
          <a href="/support" class="mx-btn" style="background: #ffffff; color: #0c2b24; border: none; border-radius: 8px; padding: 0.5rem 0.95rem; font-size: 0.8rem; font-weight: 700; text-decoration: none; display: inline-flex; align-items: center; gap: 0.4rem; box-shadow: 0 2px 8px rgba(0,0,0,0.15);">
            ${renderIcon('phone', { size: 15 })}
            <span>Human Support Desk</span>
          </a>
        </div>
      </div>

      <!-- Quick Topic Chips (Click to ask instantly) -->
      <div>
        <div style="font-size: 0.78rem; font-weight: 700; color: var(--mx-text-muted, #64748B); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.5rem; display: flex; align-items: center; gap: 0.4rem;">
          ${renderIcon('zap', { size: 14 })}
          Suggested Inquiries &bull; Click to ask instantly
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;" id="aiQuickChips">
          <button type="button" data-question="How do I verify my farm and capture GPS?" onclick="handleQuickAsk(this.getAttribute('data-question'))" class="ai-chip">🌾 How do I verify my farm and capture GPS?</button>
          <button type="button" data-question="How do I fund my wallet and set transaction PIN?" onclick="handleQuickAsk(this.getAttribute('data-question'))" class="ai-chip">💳 How do I fund my wallet and set transaction PIN?</button>
          <button type="button" data-question="How do I buy commodities on the Marketplace?" onclick="handleQuickAsk(this.getAttribute('data-question'))" class="ai-chip">🛒 How do I buy commodities on the Marketplace?</button>
          <button type="button" data-question="How does Madox Escrow protection work?" onclick="handleQuickAsk(this.getAttribute('data-question'))" class="ai-chip">🛡️ How does Madox Escrow protection work?</button>
          <button type="button" data-question="What is the Farmer account type?" onclick="handleQuickAsk(this.getAttribute('data-question'))" class="ai-chip">👨‍🌾 What is the Farmer account type?</button>
          <button type="button" data-question="How do I enroll outgrower farmers?" onclick="handleQuickAsk(this.getAttribute('data-question'))" class="ai-chip">🏢 How do I enroll outgrower farmers?</button>
          <button type="button" data-question="How do I contact customer support?" onclick="handleQuickAsk(this.getAttribute('data-question'))" class="ai-chip">📞 How do I contact customer support?</button>
          <button type="button" data-question="How do I complete NIN/BVN identity verification?" onclick="handleQuickAsk(this.getAttribute('data-question'))" class="ai-chip">🔒 How do I complete NIN/BVN identity verification?</button>
        </div>
      </div>

      <!-- Main Interactive Chat Card -->
      <div style="background: var(--mx-surface, #ffffff); border: 1px solid var(--mx-border, #E2E8F0); border-radius: 16px; box-shadow: var(--mx-shadow-sm); overflow: hidden; display: flex; flex-direction: column;">
        
        <!-- Chat Message Stream -->
        <div id="aiChatStream" style="min-height: 320px; height: clamp(340px, 48vh, 520px); overflow-y: auto; padding: 1.5rem; display: flex; flex-direction: column; gap: 1.25rem; background: var(--mx-bg-app, #F8FAFC); scroll-behavior: smooth;">
          <!-- Dynamically populated via client script -->
        </div>

        <!-- Interactive Input Dock (Pinned and Always Visible) -->
        <div style="padding: 1rem 1.25rem; background: var(--mx-surface, #ffffff); border-top: 1px solid var(--mx-border, #E2E8F0); position: sticky; bottom: 0; z-index: 5;">
          <form id="aiChatForm" onsubmit="handleAiFormSubmit(event)" style="display: flex; gap: 0.75rem; align-items: flex-end;">
            <div style="flex: 1; position: relative;">
              <textarea
                id="aiQuestionInput"
                rows="1"
                placeholder="Ask anything about the platform (e.g. 'How do I capture farm GPS coordinates?', 'What is minimum wallet funding?')..."
                style="width: 100%; box-sizing: border-box; resize: none; min-height: 48px; max-height: 140px; padding: 0.75rem 1rem; border-radius: 12px; border: 1.5px solid var(--mx-border, #CBD5E1); background: var(--mx-bg-app, #ffffff); color: var(--mx-text-body, #1E293B); font-size: 0.92rem; font-family: inherit; line-height: 1.45; outline: none; transition: border-color 0.15s ease, box-shadow 0.15s ease;"
                oninput="autoResizeTextarea(this)"
                onkeydown="handleTextareaKeydown(event)"
              ></textarea>
            </div>
            <button
              type="submit"
              id="aiSubmitBtn"
              class="mx-btn mx-btn-primary"
              style="height: 48px; padding: 0 1.35rem; border-radius: 12px; background: #047857; color: #ffffff; font-weight: 700; font-size: 0.9rem; display: inline-flex; align-items: center; gap: 0.5rem; border: none; cursor: pointer; flex-shrink: 0; box-shadow: 0 4px 12px rgba(4, 120, 87, 0.35); transition: transform 0.1s ease;"
            >
              <span>Send</span>
              ${renderIcon('send', { size: 16 })}
            </button>
          </form>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; font-size: 0.76rem; color: var(--mx-text-muted, #64748B);">
            <span>Press <kbd style="background: rgba(0,0,0,0.06); padding: 1px 5px; border-radius: 4px; font-family: monospace;">Enter</kbd> to send, <kbd style="background: rgba(0,0,0,0.06); padding: 1px 5px; border-radius: 4px; font-family: monospace;">Shift + Enter</kbd> for new line</span>
            <span>Madox Agricultural Transaction &amp; Intelligence Platform</span>
          </div>
        </div>

      </div>

    </div>

    <style>
      .ai-chip {
        background: var(--mx-surface, #ffffff);
        color: var(--mx-text-heading, #1E293B);
        border: 1px solid var(--mx-border, #CBD5E1);
        border-radius: 20px;
        padding: 0.4rem 0.85rem;
        font-size: 0.8rem;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s ease;
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
      }
      .ai-chip:hover {
        background: #047857;
        color: #ffffff;
        border-color: #047857;
        transform: translateY(-1px);
        box-shadow: 0 4px 10px rgba(4, 120, 87, 0.2);
      }
      .mx-ai-user-bubble {
        display: flex;
        justify-content: flex-end;
        align-items: flex-start;
        margin-left: 3rem;
      }
      .mx-ai-user-inner {
        background: linear-gradient(135deg, #047857 0%, #065F46 100%);
        color: #ffffff;
        border-radius: 16px 16px 4px 16px;
        padding: 0.85rem 1.15rem;
        font-size: 0.92rem;
        max-width: 82%;
        word-break: break-word;
        box-shadow: 0 4px 12px rgba(4, 120, 87, 0.25);
        line-height: 1.5;
      }
      .mx-ai-bot-bubble {
        display: flex;
        gap: 0.85rem;
        align-items: flex-start;
        margin-right: 2rem;
      }
      .mx-ai-bot-avatar {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: linear-gradient(135deg, #047857 0%, #065F46 100%);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(4, 120, 87, 0.3);
      }
      .mx-ai-bot-inner {
        background: var(--mx-surface, #ffffff);
        border: 1px solid var(--mx-border, #E2E8F0);
        border-radius: 4px 16px 16px 16px;
        padding: 1rem 1.25rem;
        font-size: 0.92rem;
        color: var(--mx-text-body, #334155);
        line-height: 1.6;
        max-width: 88%;
        word-break: break-word;
        box-shadow: 0 2px 6px rgba(0,0,0,0.04);
      }
      .mx-ai-link-btn {
        background: #047857;
        color: #ffffff !important;
        text-decoration: none;
        padding: 0.35rem 0.75rem;
        border-radius: 6px;
        font-size: 0.8rem;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        transition: transform 0.15s ease, background 0.15s ease;
      }
      .mx-ai-link-btn:hover {
        background: #065F46;
        transform: translateY(-1px);
      }
      .mx-ai-typing {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        padding: 0.5rem 0.85rem;
        background: var(--mx-surface, #ffffff);
        border: 1px solid var(--mx-border, #E2E8F0);
        border-radius: 12px;
        color: var(--mx-text-muted, #64748B);
        font-size: 0.85rem;
        font-style: italic;
      }
      .mx-ai-typing-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #047857;
        animation: aiPulse 1.2s infinite ease-in-out;
      }
      .mx-ai-typing-dot:nth-child(2) { animation-delay: 0.2s; }
      .mx-ai-typing-dot:nth-child(3) { animation-delay: 0.4s; }
      @keyframes aiPulse {
        0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
        40% { transform: scale(1.1); opacity: 1; }
      }
      @media (max-width: 640px) {
        .mx-ai-user-bubble { margin-left: 1rem; }
        .mx-ai-bot-bubble { margin-right: 0.5rem; gap: 0.5rem; }
        .mx-ai-user-inner, .mx-ai-bot-inner { max-width: 92%; padding: 0.75rem 0.9rem; }
        #aiChatStream { padding: 0.85rem !important; height: clamp(260px, 46vh, 460px) !important; }
        #aiChatForm { gap: 0.5rem !important; }
        #aiSubmitBtn { padding: 0 0.95rem !important; }
      }
    </style>

    <script>
      const AI_USER_NAME = ${JSON.stringify(userName)};
      const AI_USER_ACCOUNT_TYPE = ${JSON.stringify(accountType)};
      const AI_STORAGE_KEY = 'madox_ai_chat_history_v2';

      function escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      function autoResizeTextarea(textarea) {
        if (!textarea) return;
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 140) + 'px';
      }

      function handleTextareaKeydown(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          const form = document.getElementById('aiChatForm');
          if (form) form.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      }

      function renderMarkdown(raw) {
        if (!raw) return '';
        let s = String(raw)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');

        s = s.replace(/^### (.*$)/gim, '<h4 style="margin: 0.85rem 0 0.35rem 0; font-size: 1.05rem; font-weight: 700; color: var(--mx-text-heading, #1E293B);">$1</h4>');
        s = s.replace(/^## (.*$)/gim, '<h3 style="margin: 1rem 0 0.45rem 0; font-size: 1.15rem; font-weight: 800; color: var(--mx-text-heading, #1E293B);">$1</h3>');
        s = s.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        s = s.replace(/\*(.*?)\*/g, '<em>$1</em>');
        
        const bt = String.fromCharCode(96);
        s = s.replace(new RegExp(bt + '([^' + bt + ']+)' + bt, 'g'), '<code style="background: rgba(0,0,0,0.06); padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 0.88em; color: #047857;">$1</code>');
        
        s = s.replace(/^\\s*-\\s+(.*$)/gim, '<div style="margin: 0.25rem 0 0.25rem 0.8rem; display: flex; align-items: flex-start; gap: 0.45rem;"><span style="color: #047857; font-weight: 700;">&bull;</span><span>$1</span></div>');
        s = s.replace(/^\\s*\\d+\\.\\s+(.*$)/gim, '<div style="margin: 0.25rem 0 0.25rem 0.8rem; display: flex; align-items: flex-start; gap: 0.45rem;"><span style="color: #047857; font-weight: 700;">&rarr;</span><span>$1</span></div>');
        
        s = s.replace(/\\n\\n+/g, '<div style="height: 0.65rem;"></div>');
        s = s.replace(/\\n/g, '<br/>');
        return s;
      }

      function getChatHistory() {
        try {
          const raw = localStorage.getItem(AI_STORAGE_KEY);
          if (raw) return JSON.parse(raw);
        } catch {}
        return [];
      }

      function saveChatHistory(history) {
        try {
          localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(history));
        } catch {}
      }

      function clearAiChatHistory() {
        try {
          localStorage.removeItem(AI_STORAGE_KEY);
        } catch {}
        initChatStream();
      }

      function appendUserMessage(text) {
        const stream = document.getElementById('aiChatStream');
        if (!stream) return;
        const div = document.createElement('div');
        div.className = 'mx-ai-user-bubble';
        div.innerHTML = '<div class="mx-ai-user-inner">' + escapeHtml(text) + '</div>';
        stream.appendChild(div);
        stream.scrollTop = stream.scrollHeight;
      }

      function appendBotMessage(answer, suggestedLinks, needsSupport) {
        const stream = document.getElementById('aiChatStream');
        if (!stream) return;

        let linksHtml = '';
        if (Array.isArray(suggestedLinks) && suggestedLinks.length > 0) {
          linksHtml = '<div style="display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.85rem; padding-top: 0.75rem; border-top: 1px solid var(--mx-border, #E2E8F0);">';
          suggestedLinks.forEach(function(l) {
            linksHtml += '<a href="' + escapeHtml(l.url) + '" class="mx-ai-link-btn">' + escapeHtml(l.label) + ' &rarr;</a>';
          });
          linksHtml += '</div>';
        }

        let supportBox = '';
        if (needsSupport) {
          supportBox = '<div style="margin-top: 0.75rem; padding: 0.75rem; background: #FEF3C7; border: 1px solid #FDE68A; border-radius: 8px; font-size: 0.84rem; color: #92400E; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">' +
            '<span>Need human customer care intervention?</span>' +
            '<a href="/support" class="mx-btn mx-btn-sm mx-btn-primary" style="font-size: 0.78rem; text-decoration: none;">Open Support Ticket</a>' +
          '</div>';
        }

        const div = document.createElement('div');
        div.className = 'mx-ai-bot-bubble';
        div.innerHTML = '<div class="mx-ai-bot-avatar">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/></svg>' +
          '</div>' +
          '<div class="mx-ai-bot-inner">' +
            renderMarkdown(answer) +
            linksHtml +
            supportBox +
          '</div>';

        stream.appendChild(div);
        stream.scrollTop = stream.scrollHeight;
      }

      function showTypingIndicator() {
        const stream = document.getElementById('aiChatStream');
        if (!stream) return;
        const typing = document.createElement('div');
        typing.id = 'aiTypingIndicator';
        typing.className = 'mx-ai-bot-bubble';
        typing.innerHTML = '<div class="mx-ai-bot-avatar">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/></svg>' +
          '</div>' +
          '<div class="mx-ai-typing">' +
            '<span>Madox AI is thinking</span>' +
            '<span class="mx-ai-typing-dot"></span>' +
            '<span class="mx-ai-typing-dot"></span>' +
            '<span class="mx-ai-typing-dot"></span>' +
          '</div>';
        stream.appendChild(typing);
        stream.scrollTop = stream.scrollHeight;
      }

      function removeTypingIndicator() {
        const el = document.getElementById('aiTypingIndicator');
        if (el && el.parentNode) el.parentNode.removeChild(el);
      }

      function initChatStream() {
        const stream = document.getElementById('aiChatStream');
        if (!stream) return;
        stream.innerHTML = '';

        let history = getChatHistory();
        if (Array.isArray(history)) {
          history = history.filter(function(item) {
            return item && (item.sender === 'user' || item.sender === 'bot') && typeof item.text === 'string' && item.text.trim().length > 0;
          });
        }
        if (!Array.isArray(history) || history.length === 0) {
          // Initial platform greeting
          const welcomeMsg = 'Hello **' + AI_USER_NAME + '**! Welcome to the **Madox AI Platform Assistant**.\\n\\n' +
            'I am connected to live MAIP operations and can assist you with everything regarding the platform:\\n' +
            '- **🌾 Farmer Account & Farm Verification:** Step-by-step guidance on capturing GPS coordinates, uploading farmer/farm photographs, and getting approved.\\n' +
            '- **💳 Digital Wallet & Payments:** Funding via Bank Transfer, Sudo Africa Dynamic Virtual Accounts, Cards, and setting your transaction PIN.\\n' +
            '- **🛒 Commodity Marketplace & Escrow:** Buying commodities, tracking order deliveries, weighbridge proof of delivery, and escrow settlement.\\n' +
            '- **🏢 Outgrower & Vendor Workspaces:** Managing farmer registries, inputs catalogues, and subscriptions.\\n' +
            '- **🔒 Identity & KYC:** Updating profiles, BVN/NIN verification, and role settings.\\n\\n' +
            'How can I help you today? You can choose any of the suggestion chips above or type your question below.';

          const welcomeLinks = [
            { label: 'Farm Verification', url: '/farm-verification' },
            { label: 'Digital Wallet', url: '/wallet' },
            { label: 'Commodity Marketplace', url: '/marketplace' },
            { label: 'Support Desk', url: '/support' }
          ];

          history = [{ sender: 'bot', text: welcomeMsg, links: welcomeLinks, needsSupport: false }];
          saveChatHistory(history);
        }

        history.forEach(function(item) {
          if (item.sender === 'user') {
            appendUserMessage(item.text);
          } else {
            appendBotMessage(item.text, item.links, item.needsSupport);
          }
        });
      }

      async function askAiServer(question) {
        let token = localStorage.getItem('matip_token');
        if (token === 'null' || token === 'undefined' || !token) {
          token = null;
        }
        const headers = { 'Content-Type': 'application/json' };
        if (token) {
          headers['Authorization'] = 'Bearer ' + token;
        }
        const res = await fetch('/api/v1/ai/ask', {
          method: 'POST',
          headers: headers,
          body: JSON.stringify({
            question: question,
            currentPath: window.location.pathname
          }),
          credentials: 'same-origin'
        });

        if (!res.ok) {
          const errData = await res.json().catch(function() { return {}; });
          throw new Error(errData.error || ('HTTP ' + res.status + ' - Failed to communicate with Madox AI'));
        }

        return await res.json();
      }

      async function submitQuestion(questionText) {
        const q = (questionText || '').trim();
        if (!q) return;

        appendUserMessage(q);
        const history = getChatHistory();
        history.push({ sender: 'user', text: q });
        saveChatHistory(history);

        const input = document.getElementById('aiQuestionInput');
        if (input) {
          input.value = '';
          input.style.height = 'auto';
        }

        const submitBtn = document.getElementById('aiSubmitBtn');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.style.opacity = '0.6';
        }

        showTypingIndicator();

        try {
          const data = await askAiServer(q);
          removeTypingIndicator();

          const answer = data.answer || 'I am ready to assist you. What would you like to know about the Madox Agriculture platform?';
          const links = data.suggestedLinks || [];
          const needsSupport = Boolean(data.needsHumanSupport);

          appendBotMessage(answer, links, needsSupport);
          history.push({ sender: 'bot', text: answer, links: links, needsSupport: needsSupport });
          saveChatHistory(history);
        } catch (err) {
          removeTypingIndicator();
          console.error('[Ask AI] Communication error:', err);
          const errAnswer = '⚠️ **Communication Alert:** ' + (err.message || 'Unable to connect to Madox AI') + '.\\n\\nPlease ensure you have an active network connection or contact our 24/7 Operations Desk at **+234 916 704 1994** or **Madoxconsult@gmail.com**.';
          appendBotMessage(errAnswer, [{ label: 'Customer Care Desk', url: '/support' }], true);
        } finally {
          removeTypingIndicator();
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.style.opacity = '1';
          }
          if (input) input.focus();
        }
      }

      function handleAiFormSubmit(e) {
        if (e) e.preventDefault();
        const input = document.getElementById('aiQuestionInput');
        if (!input) return;
        submitQuestion(input.value);
      }

      function handleQuickAsk(rawText) {
        if (!rawText) return;
        let q = String(rawText).trim();
        q = q.replace(/^[^\w\s?]+/g, '').trim();
        const input = document.getElementById('aiQuestionInput');
        if (input) {
          input.value = q;
          autoResizeTextarea(input);
        }
        submitQuestion(q);
      }

      function initAskAiPage() {
        initChatStream();
        const input = document.getElementById('aiQuestionInput');
        if (input) {
          setTimeout(function() {
            input.focus();
            autoResizeTextarea(input);
          }, 100);
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAskAiPage);
      } else {
        initAskAiPage();
      }
    </script>
  `;

  return renderAppShell({
    title: 'Ask AI — Platform Intelligence & Chat',
    activeNavId: 'chat',
    pageTitle: 'Ask AI Platform Assistant',
    content: contentHtml,
    user: props.user
  });
}
