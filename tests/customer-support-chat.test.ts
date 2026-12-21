import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { renderAppShell } from '../src/ui/components/shell.ts';
import { TRANSLATION_DICTIONARY, t } from '../src/ui/i18n.ts';

async function waitFor(predicate: () => boolean, label: string, timeoutMs = 8000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error(`Timed out waiting for ${label}`);
}

function extractScripts(html: string): string[] {
  return [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
}

async function startTempServer() {
  const repo = new MatipRepository();
  const auth = new AuthService(repo);

  async function seedUser(opts: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    role: any;
    accountType: any;
    staffRole?: string;
  }) {
    const reg = await auth.register(
      {
        firstName: opts.firstName,
        lastName: opts.lastName,
        email: opts.email,
        phoneNumber: opts.phone,
        password: 'TestPassword2026!',
        confirmPassword: 'TestPassword2026!',
        initialRole: opts.role,
        accountType: opts.accountType,
        organizationName: opts.accountType === 'ORGANIZATION' ? `${opts.firstName} Agribusiness Ltd` : undefined,
        termsAccepted: true
      },
      { allowPrivileged: true }
    );
    const otp = repo.getLatestOtpForUser(reg.user.userId);
    if (otp) auth.verifyOtp(reg.user.userId, otp.code);
    const u = repo.getUser(reg.user.userId)!;
    u.accountStatus = 'ACTIVE';
    u.onboardingCompleted = true;
    u.onboardingStep = 'COMPLETED';
    u.accountType = opts.accountType;
    repo.saveUser(u);
    if (opts.staffRole) {
      repo.assignStaffRole(u.userId, opts.staffRole as any, 'SYSTEM');
    }
    const party = repo.getParty(u.partyId);
    const sess = auth.createSessionForUser(u.userId, (party?.roles || [opts.role]) as any);
    return { user: u, token: sess.token };
  }

  const buyer = await seedUser({
    firstName: 'Ada',
    lastName: 'Buyer',
    email: 'buyer.supportchat@madox.test',
    phone: '+2348010000201',
    role: 'BUYER',
    accountType: 'PERSONAL'
  });

  const vendor = await seedUser({
    firstName: 'Chidi',
    lastName: 'Vendor',
    email: 'vendor.supportchat@madox.test',
    phone: '+2348010000202',
    role: 'SUPPLIER',
    accountType: 'VENDOR'
  });

  const orgUser = await seedUser({
    firstName: 'Northern',
    lastName: 'Coop',
    email: 'org.supportchat@madox.test',
    phone: '+2348010000203',
    role: 'ORGANIZATION_ADMIN',
    accountType: 'ORGANIZATION'
  });

  const agent = await seedUser({
    firstName: 'Zara',
    lastName: 'Care',
    email: 'agent.supportchat@madox.test',
    phone: '+2348010000204',
    role: 'BUYER',
    accountType: 'PERSONAL',
    staffRole: 'CUSTOMER_CARE'
  });

  const server = createServer(repo, 'pty_madox_treasury');
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address() as any;
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  const fetchHtml = async (p: string, token: string) => {
    const res = await fetch(`${baseUrl}${p}`, {
      headers: { Cookie: `matip_session=${token}` },
      redirect: 'manual'
    });
    return { status: res.status, body: await res.text() };
  };

  return { server, baseUrl, repo, buyer, vendor, orgUser, agent, fetchHtml };
}

class FakeClassList {
  private set = new Set<string>();
  add(...names: string[]) {
    names.forEach(n => this.set.add(n));
  }
  remove(...names: string[]) {
    names.forEach(n => this.set.delete(n));
  }
  contains(name: string) {
    return this.set.has(name);
  }
  toggle(name: string, force?: boolean) {
    if (force === true) {
      this.set.add(name);
      return true;
    }
    if (force === false) {
      this.set.delete(name);
      return false;
    }
    if (this.set.has(name)) {
      this.set.delete(name);
      return false;
    }
    this.set.add(name);
    return true;
  }
}

class FakeElement {
  id: string;
  classList = new FakeClassList();
  style: Record<string, any> = {};
  attrs: Record<string, string> = {};
  listeners: Record<string, Array<(e: any) => any>> = {};
  matches = new Set<string>();
  value = '';
  textContent = '';
  innerHTML = '';
  placeholder = '';
  disabled = false;
  scrollTop = 0;
  scrollHeight = 0;

  constructor(id = '', classes: string[] = []) {
    this.id = id;
    classes.forEach(c => this.classList.add(c));
  }
  setAttribute(name: string, value: string) {
    this.attrs[name] = String(value);
  }
  getAttribute(name: string) {
    return this.attrs[name] ?? null;
  }
  addEventListener(type: string, fn: (e: any) => any) {
    (this.listeners[type] ||= []).push(fn);
  }
  focus() {}
  closest(sel: string) {
    return this.matches.has(sel) ? this : null;
  }
  dispatch(type: string, event: any = {}) {
    (this.listeners[type] || []).forEach(fn => fn(event));
  }
}

function createSidebarHarness(shellHtml: string) {
  const scripts = extractScripts(shellHtml);
  const sidebarBody = scripts.find(body => body.includes('window.toggleSidebar = toggleSidebar;'));
  assert.ok(sidebarBody, 'Standalone sidebar controller script must exist');
  assert.ok(sidebarBody!.includes('window.closeSidebar = closeSidebar;'), 'Sidebar script exports closeSidebar');
  assert.ok(sidebarBody!.includes('.mx-mobile-toggle'), 'Sidebar script binds mobile toggle');
  assert.ok(sidebarBody!.includes('.mx-sidebar-close-btn'), 'Sidebar script binds close button');
  assert.ok(sidebarBody!.includes('#mxSidebarBackdrop'), 'Sidebar script binds backdrop');
  assert.ok(sidebarBody!.includes('#mxSidebar .mx-nav-item'), 'Sidebar script binds nav items');

  const sidebar = new FakeElement('mxSidebar', ['mx-sidebar']);
  const backdrop = new FakeElement('mxSidebarBackdrop', ['mx-sidebar-backdrop']);
  backdrop.matches.add('#mxSidebarBackdrop');
  const toggleBtn = new FakeElement('', ['mx-mobile-toggle']);
  toggleBtn.matches.add('.mx-mobile-toggle');
  const closeBtn = new FakeElement('', ['mx-sidebar-close-btn']);
  closeBtn.matches.add('.mx-sidebar-close-btn');
  const navItem = new FakeElement('', ['mx-nav-item']);
  navItem.matches.add('#mxSidebar .mx-nav-item');

  const elements = new Map<string, FakeElement>([
    ['mxSidebar', sidebar],
    ['mxSidebarBackdrop', backdrop]
  ]);
  const clickHandlers: Array<(e: any) => void> = [];
  const keyHandlers: Array<(e: any) => void> = [];
  const body = new FakeElement('body', ['mx-body']);

  const document = {
    body,
    getElementById: (id: string) => elements.get(id) || null,
    querySelector: (sel: string) => (sel === '.mx-mobile-toggle' ? toggleBtn : null),
    querySelectorAll: () => [],
    addEventListener: (type: string, fn: (e: any) => void) => {
      if (type === 'click') clickHandlers.push(fn);
      if (type === 'keydown') keyHandlers.push(fn);
    }
  };

  const sandbox: any = {
    document,
    console,
    encodeURIComponent,
    decodeURIComponent,
    setTimeout,
    clearTimeout
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(sidebarBody!, sandbox, { filename: 'sidebar-controller.js' });

  return {
    sandbox,
    sidebar,
    backdrop,
    toggleBtn,
    closeBtn,
    navItem,
    body,
    fireClick(target: FakeElement) {
      clickHandlers.forEach(fn => fn({ target }));
    },
    fireKey(key: string) {
      keyHandlers.forEach(fn => fn({ key }));
    }
  };
}

function createChatHarness(html: string, opts: { baseUrl: string; token: string }) {
  const scriptBody = extractScripts(html).find(body => body.includes('initCustomerSupportChat'));
  assert.ok(scriptBody, 'Customer Support chat script must be present');

  const elementIds = [
    'csPageNotice',
    'csChatStream',
    'csActiveTicketBar',
    'csTopicChips',
    'csMessageInput',
    'csMessageForm',
    'csSendBtn',
    'csTicketHistory',
    'csRefreshBtn',
    'csNewConversationBtn',
    'csSelectedTopicLabel'
  ];
  const elements: Record<string, FakeElement> = {};
  elementIds.forEach(id => {
    elements[id] = new FakeElement(id);
  });
  const topicKeys = [
    'PAYMENT_ISSUES',
    'ORDERS_DELIVERY',
    'ACCOUNT_LOGIN',
    'FARMER_FARM_RECORDS',
    'VENDOR_SUPPLIER_ISSUES',
    'GENERAL_QUESTIONS'
  ];
  const topicChips = topicKeys.map(key => {
    const chip = new FakeElement('', ['cs-topic-chip']);
    chip.setAttribute('data-topic', key);
    return chip;
  });

  const intervals: Array<{ fn: () => void; ms: number }> = [];
  const fetchLog: Array<{ url: string; method: string; body?: string }> = [];
  const docListeners: Record<string, Array<(e: any) => void>> = {};

  const document = {
    readyState: 'complete',
    hidden: false,
    getElementById: (id: string) => elements[id] || null,
    querySelectorAll: (sel: string) => (sel === '#csTopicChips [data-topic]' ? topicChips : []),
    addEventListener: (type: string, fn: (e: any) => void) => {
      (docListeners[type] ||= []).push(fn);
    },
    createElement: (tag: string) => new FakeElement(tag)
  };

  const storage = new Map<string, string>([['matip_token', opts.token]]);
  const localStorage = {
    getItem: (k: string) => (storage.has(k) ? storage.get(k)! : null),
    setItem: (k: string, v: string) => {
      storage.set(k, String(v));
    },
    removeItem: (k: string) => {
      storage.delete(k);
    }
  };

  async function clientFetch(url: string, init: any = {}) {
    const method = String(init.method || 'GET').toUpperCase();
    fetchLog.push({ url: String(url), method, body: init.body });
    const headers = Object.assign({}, init.headers || {}, {
      Cookie: `matip_session=${opts.token}`
    });
    return fetch(opts.baseUrl + String(url), {
      method,
      headers,
      body: init.body,
      redirect: 'manual'
    });
  }

  const sandbox: any = {
    console,
    document,
    localStorage,
    sessionStorage: {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {}
    },
    location: { search: '', pathname: '/chat', href: `${opts.baseUrl}/chat` },
    fetch: clientFetch,
    URLSearchParams,
    setInterval: (fn: () => void, ms: number) => {
      intervals.push({ fn, ms });
      return intervals.length;
    },
    clearInterval: () => {},
    setTimeout,
    clearTimeout
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(scriptBody!, sandbox, { filename: 'customer-support-chat.js' });

  return {
    sandbox,
    elements,
    topicChips,
    intervals,
    fetchLog,
    submitMessage(text: string) {
      elements.csMessageInput.value = text;
      elements.csMessageForm.dispatch('submit', { preventDefault() {} });
    },
    clickRefresh() {
      elements.csRefreshBtn.dispatch('click', { preventDefault() {} });
    }
  };
}

describe('Customer Support Chat, Sidebar Script Isolation, and Rendered View Syntax Audit', () => {
  test('every rendered <script> parses cleanly on all core views and no legacy Ask AI branding remains', async () => {
    const ctx = await startTempServer();
    try {
      const cases: Array<{ path: string; token: string; expectedText?: string }> = [
        { path: '/profile', token: ctx.buyer.token, expectedText: 'Customer Support Chat' },
        { path: '/marketplace', token: ctx.buyer.token },
        { path: '/buyer-workspace', token: ctx.buyer.token },
        { path: '/vendor-workspace', token: ctx.vendor.token },
        { path: '/organization', token: ctx.orgUser.token },
        { path: '/wallet?standalone=1', token: ctx.buyer.token },
        { path: '/chat', token: ctx.buyer.token, expectedText: 'csMessageForm' },
        { path: '/support', token: ctx.buyer.token }
      ];

      for (const c of cases) {
        const page = await ctx.fetchHtml(c.path, c.token);
        assert.equal(page.status, 200, `${c.path} must render with HTTP 200`);
        const scripts = extractScripts(page.body);
        assert.ok(scripts.length >= 4, `${c.path} must render inline scripts (found ${scripts.length})`);
        const errors: string[] = [];
        scripts.forEach((body, index) => {
          try {
            new vm.Script(body, { filename: `${c.path}#script-${index}.js` });
          } catch (err: any) {
            errors.push(`script ${index} (${body.length} chars): ${err.name}: ${err.message}`);
          }
        });
        assert.deepEqual(errors, [], `${c.path} must have zero script syntax errors:\n${errors.join('\n')}`);
        assert.ok(!page.body.includes('Ask AI'), `${c.path} must not contain legacy Ask AI branding`);
        assert.ok(
          page.body.includes('window.toggleSidebar = toggleSidebar;'),
          `${c.path} must include isolated sidebar controller script`
        );
        assert.ok(
          !page.body.includes('onclick="toggleSidebar()"'),
          `${c.path} must not keep inline toggleSidebar onclick handlers`
        );
        assert.ok(page.body.includes('>Customer Support<'), `${c.path} shell must show Customer Support navigation link`);
        if (c.expectedText) {
          assert.ok(page.body.includes(c.expectedText), `${c.path} must include ${c.expectedText}`);
        }
      }

      const alias = await ctx.fetchHtml('/ask-ai', ctx.buyer.token);
      assert.equal(alias.status, 200, '/ask-ai alias must keep working');
      assert.ok(alias.body.includes('csMessageForm'), '/ask-ai alias renders Customer Support chat');
      assert.ok(!alias.body.includes('Ask AI'), '/ask-ai alias has no legacy branding');
    } finally {
      ctx.server.close();
    }
  });

  test('standalone sidebar controller toggles, closes, and handles delegated clicks in a DOM harness', () => {
    const shellHtml = renderAppShell({
      title: 'Dashboard',
      activeNavId: 'dashboard',
      content: '<p>Content</p>',
      user: { firstName: 'Ada', lastName: 'Buyer', accountType: 'PERSONAL', roles: ['BUYER'] } as any
    });
    const h = createSidebarHarness(shellHtml);

    assert.equal(h.sidebar.classList.contains('open'), false);
    assert.equal(h.backdrop.classList.contains('open'), false);

    h.sandbox.window.toggleSidebar();
    assert.equal(h.sidebar.classList.contains('open'), true, 'toggleSidebar opens sidebar');
    assert.equal(h.backdrop.classList.contains('open'), true, 'toggleSidebar opens backdrop');
    assert.equal(h.toggleBtn.getAttribute('aria-expanded'), 'true');
    assert.equal(h.body.classList.contains('mx-sidebar-open'), true);

    h.sandbox.window.toggleSidebar();
    assert.equal(h.sidebar.classList.contains('open'), false, 'second toggleSidebar closes sidebar');
    assert.equal(h.backdrop.classList.contains('open'), false, 'second toggleSidebar closes backdrop');
    assert.equal(h.toggleBtn.getAttribute('aria-expanded'), 'false');

    h.sandbox.window.toggleSidebar();
    assert.equal(h.sidebar.classList.contains('open'), true);
    h.sandbox.window.closeSidebar();
    assert.equal(h.sidebar.classList.contains('open'), false, 'closeSidebar removes open class');
    assert.equal(h.backdrop.classList.contains('open'), false, 'closeSidebar removes backdrop open class');

    // Delegated click bindings (no inline handlers)
    h.fireClick(h.toggleBtn);
    assert.equal(h.sidebar.classList.contains('open'), true, 'mobile toggle click opens drawer');
    assert.equal(h.backdrop.classList.contains('open'), true, 'mobile toggle click opens backdrop');
    h.fireClick(h.closeBtn);
    assert.equal(h.sidebar.classList.contains('open'), false, 'close button click closes drawer');
    assert.equal(h.backdrop.classList.contains('open'), false, 'close button click closes backdrop');

    h.fireClick(h.toggleBtn);
    assert.equal(h.sidebar.classList.contains('open'), true);
    h.fireClick(h.backdrop);
    assert.equal(h.sidebar.classList.contains('open'), false, 'backdrop click closes drawer');
    assert.equal(h.backdrop.classList.contains('open'), false, 'backdrop click closes backdrop');

    h.fireClick(h.toggleBtn);
    assert.equal(h.sidebar.classList.contains('open'), true);
    h.fireClick(h.navItem);
    assert.equal(h.sidebar.classList.contains('open'), false, 'nav item click closes drawer');
    assert.equal(h.backdrop.classList.contains('open'), false, 'nav item click closes backdrop');

    h.fireClick(h.toggleBtn);
    assert.equal(h.sidebar.classList.contains('open'), true);
    h.fireKey('Escape');
    assert.equal(h.sidebar.classList.contains('open'), false, 'Escape key closes drawer');
  });

  test('Customer Support branding, FAB hiding, and multilingual translations are consistent', () => {
    const baseUser = { firstName: 'Ada', lastName: 'Buyer', accountType: 'PERSONAL', roles: ['BUYER'] };
    const dashboardShell = renderAppShell({
      title: 'Dashboard',
      activeNavId: 'dashboard',
      content: '<p>Content</p>',
      user: baseUser as any
    });

    assert.ok(!dashboardShell.includes('Ask AI'));
    assert.ok(dashboardShell.includes('id="globalAskAiFab"'));
    assert.ok(dashboardShell.includes('title="Customer Support — Chat with Customer Care"'));
    assert.ok(dashboardShell.includes('<span>Customer Support</span>'));
    assert.ok(dashboardShell.includes('Back to Customer Support'));
    assert.ok(dashboardShell.includes('Switch between Customer Support Chat &amp; Support Ticket'));
    assert.ok(!dashboardShell.includes('Ask AI Platform Assistant'));

    const roleShells = [
      renderAppShell({ title: 'Personal', activeNavId: 'dashboard', content: '', user: { ...baseUser, accountType: 'PERSONAL', roles: ['BUYER'] } as any }),
      renderAppShell({ title: 'Farmer', activeNavId: 'dashboard', content: '', user: { ...baseUser, accountType: 'FARMER', roles: ['FARMER', 'BUYER'] } as any }),
      renderAppShell({ title: 'Vendor', activeNavId: 'vendor_workspace', content: '', user: { ...baseUser, accountType: 'VENDOR', roles: ['SUPPLIER'] } as any }),
      renderAppShell({ title: 'Org', activeNavId: 'organization', content: '', user: { ...baseUser, accountType: 'ORGANIZATION', roles: ['ORGANIZATION_ADMIN'] } as any }),
      renderAppShell({ title: 'Admin', activeNavId: 'dashboard', content: '', user: { ...baseUser, accountType: 'PERSONAL', roles: ['MADOX_ADMIN'] } as any })
    ];
    roleShells.forEach((html, i) => {
      assert.ok(!html.includes('Ask AI'), `role shell ${i} must not contain legacy branding`);
      const chatLinks = [...html.matchAll(/href="\/chat"/g)].length;
      assert.equal(chatLinks, 1, `role shell ${i} must include exactly one Customer Support /chat nav link`);
    });

    for (const lang of ['en', 'ha', 'yo', 'ig'] as const) {
      const dict = TRANSLATION_DICTIONARY[lang];
      for (const key of ['Customer Support', 'Customer Support Chat', 'Chat with Customer Care']) {
        assert.ok(dict[key] && dict[key].trim().length > 0, `${lang} must translate "${key}"`);
      }
    }
    assert.equal(t('Customer Support', 'en'), 'Customer Support');
    assert.notEqual(t('Customer Support', 'ha'), 'Customer Support');
    assert.notEqual(t('Customer Support', 'yo'), 'Customer Support');
    assert.notEqual(t('Customer Support', 'ig'), 'Customer Support');
  });

  test('end-to-end: customer sends /chat message, Customer Care replies in workspace, internal note stays hidden', async () => {
    const ctx = await startTempServer();
    try {
      const chatPage = await ctx.fetchHtml('/chat', ctx.buyer.token);
      assert.equal(chatPage.status, 200);
      assert.ok(chatPage.body.includes('Customer Support'));
      assert.ok(chatPage.body.includes('csMessageForm'));
      assert.ok(!chatPage.body.includes('Ask AI'));

      const chat = createChatHarness(chatPage.body, { baseUrl: ctx.baseUrl, token: ctx.buyer.token });
      await waitFor(
        () => chat.elements.csChatStream.innerHTML.includes('Welcome to Madox Customer Support'),
        'chat welcome message and initial ticket load'
      );
      assert.equal(chat.intervals.length, 1, 'Live chat registers a polling interval');
      assert.ok(chat.intervals[0].ms > 0);

      const firstMessage = 'My wallet funding of 50000 has not reflected. Ref TX-991.';
      chat.submitMessage(firstMessage);
      await waitFor(
        () =>
          chat.elements.csChatStream.innerHTML.includes('My wallet funding of 50000 has not reflected') &&
          chat.elements.csPageNotice.textContent.includes('Message delivered to Customer Care'),
        'first customer message delivered and ticket created'
      );

      assert.ok(chat.elements.csChatStream.innerHTML.includes('>You<'), 'Customer message is attributed to the current user');
      assert.ok(
        chat.fetchLog.some(l => l.method === 'POST' && l.url === '/api/v1/support/tickets'),
        'first message creates ticket via POST /api/v1/support/tickets'
      );
      assert.equal(
        ctx.repo.getAllSupportTickets().filter(t => t.raisedByPartyId === ctx.buyer.user.partyId).length,
        1,
        'Exactly one support ticket was created for the customer'
      );
      const customerTickets = ctx.repo.getAllSupportTickets().filter(t => t.raisedByUserId === ctx.buyer.user.userId);
      const ticket = customerTickets[0];
      assert.equal(ticket.raisedByUserId, ctx.buyer.user.userId);
      assert.equal(ticket.category, 'GENERAL_QUESTIONS');
      assert.ok(ticket.subject.includes('Customer Support Request'));
      assert.ok(chat.elements.csActiveTicketBar.innerHTML.includes(ticket.ticketNumber), 'Active ticket bar displays real ticket number');
      assert.ok(
        chat.elements.csTicketHistory.innerHTML.includes(`data-ticket-id="${ticket.ticketId}"`),
        'Conversation history is wired to real ticketId'
      );

      // Customer Care agent sees the ticket in the /support/workspace HTML
      const workspace = await ctx.fetchHtml('/support/workspace', ctx.agent.token);
      assert.equal(workspace.status, 200, 'CUSTOMER_CARE agent can open /support/workspace');
      assert.ok(workspace.body.includes(ticket.ticketNumber), 'Agent workspace lists the newly created ticket number');
      assert.ok(workspace.body.includes('Customer Support Request'), 'Agent workspace lists the ticket subject');

      // Agent sends a public reply and a confidential internal note
      const agentReply = 'Hello from Customer Care. Your wallet funding has been traced and will reflect shortly.';
      const internalNote = 'INTERNAL_ONLY_NOTE_7F3A: customer risk review pending.';
      const replyRes = await fetch(`${ctx.baseUrl}/api/v1/support/tickets/${ticket.ticketId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `matip_session=${ctx.agent.token}`
        },
        body: JSON.stringify({ messageBody: agentReply, isInternalNote: false })
      });
      assert.equal(replyRes.status, 201, 'Customer Care public reply succeeds');
      const noteRes = await fetch(`${ctx.baseUrl}/api/v1/support/tickets/${ticket.ticketId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `matip_session=${ctx.agent.token}`
        },
        body: JSON.stringify({ messageBody: internalNote, isInternalNote: true })
      });
      assert.equal(noteRes.status, 201, 'Customer Care internal note succeeds for staff');

      // Customer refreshes chat and receives the public reply, never the internal note
      chat.clickRefresh();
      await waitFor(
        () =>
          chat.elements.csChatStream.innerHTML.includes('Your wallet funding has been traced and will reflect shortly') &&
          chat.elements.csPageNotice.textContent.includes('Conversation refreshed'),
        'agent reply visible in customer chat after refresh'
      );
      assert.ok(
        !chat.elements.csChatStream.innerHTML.includes('INTERNAL_ONLY_NOTE_7F3A'),
        'Confidential internal note must never be rendered in customer chat'
      );
      assert.ok(
        chat.elements.csChatStream.innerHTML.includes('Customer Care'),
        'Agent reply is labeled as Customer Care'
      );

      // Customer ticket API / support pages also hide internal notes
      const detailRes = await fetch(`${ctx.baseUrl}/api/v1/support/tickets/${ticket.ticketId}`, {
        headers: { Cookie: `matip_session=${ctx.buyer.token}` }
      });
      assert.equal(detailRes.status, 200);
      const detail = await detailRes.json() as any;
      assert.ok(detail.messages.some((m: any) => m.messageBody === agentReply), 'Customer API returns agent reply');
      assert.ok(!detail.messages.some((m: any) => m.messageBody.includes('INTERNAL_ONLY_NOTE_7F3A')), 'Customer API filters internal note');
      assert.ok(detail.messages.every((m: any) => !m.isInternalNote), 'No internal-note message is ever returned to customer');

      const supportPortal = await ctx.fetchHtml('/support', ctx.buyer.token);
      assert.equal(supportPortal.status, 200, 'Existing /support portal still works');
      assert.ok(supportPortal.body.includes(ticket.ticketNumber), 'Support portal lists customer ticket');
      assert.ok(!supportPortal.body.includes('INTERNAL_ONLY_NOTE_7F3A'), 'Support portal hides internal note');

      const ticketDetailPage = await ctx.fetchHtml(`/support/tickets/${ticket.ticketId}`, ctx.buyer.token);
      assert.equal(ticketDetailPage.status, 200, 'Existing ticket detail page still works for customer');
      assert.ok(!ticketDetailPage.body.includes('INTERNAL_ONLY_NOTE_7F3A'), 'Ticket detail page hides internal note from customer');

      const agentDetail = await fetch(`${ctx.baseUrl}/api/v1/support/tickets/${ticket.ticketId}`, {
        headers: { Cookie: `matip_session=${ctx.agent.token}` }
      });
      const agentDetailJson = await agentDetail.json() as any;
      assert.ok(agentDetailJson.messages.some((m: any) => m.messageBody === internalNote && m.isInternalNote === true), 'Staff still see internal note');

      // Subsequent customer message is posted as a ticket message on the same ticket
      const followUp = 'Thank you, I can see the reflection now.';
      chat.submitMessage(followUp);
      await waitFor(
        () =>
          chat.elements.csChatStream.innerHTML.includes(followUp) &&
          chat.elements.csPageNotice.textContent.includes('Message sent to Customer Care') &&
          chat.fetchLog.some(l => l.method === 'POST' && l.url === `/api/v1/support/tickets/${ticket.ticketId}/messages`),
        'follow-up customer message appended to existing ticket'
      );
      assert.equal(
        ctx.repo.getAllSupportTickets().filter(t => t.raisedByUserId === ctx.buyer.user.userId).length,
        1,
        'Follow-up reuses the existing ticket'
      );
      const finalAgentDetail = await (await fetch(`${ctx.baseUrl}/api/v1/support/tickets/${ticket.ticketId}`, {
        headers: { Cookie: `matip_session=${ctx.agent.token}` }
      })).json() as any;
      assert.ok(finalAgentDetail.messages.some((m: any) => m.messageBody === followUp), 'Agent sees follow-up customer message');
      assert.ok(!chat.elements.csChatStream.innerHTML.includes('INTERNAL_ONLY_NOTE_7F3A'), 'Internal note remains hidden after follow-up');
    } finally {
      ctx.server.close();
    }
  });
});
