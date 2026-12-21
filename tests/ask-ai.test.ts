import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { AskAiService } from '../src/services/ask-ai-service.ts';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { renderAskAiChatPage } from '../src/ui/views/ask-ai-views.ts';
import { renderAppShell } from '../src/ui/components/shell.ts';

describe('Madox Agriculture - Ask AI Dedicated Chat & Platform Intelligence', () => {
  const repo = new MatipRepository();
  const askAiService = new AskAiService(repo);

  const farmerContext = {
    user: {
      userId: 'usr_farmer_001',
      partyId: 'party_farmer_001',
      email: 'farmer@madox.com',
      firstName: 'Garba',
      lastName: 'Shehu',
      accountType: 'FARMER',
      roles: ['FARMER', 'BUYER'],
      identityVerification: { status: 'VERIFIED' }
    } as any,
    roles: ['FARMER', 'BUYER'],
    permissions: []
  };

  test('should render dedicated Customer Support chat page with live Customer Care stream and quick topics', () => {
    const html = renderAskAiChatPage({
      user: farmerContext.user,
      userRole: 'FARMER'
    });

    assert.ok(html.includes('Customer Support'), 'Must include Customer Support title');
    assert.ok(html.includes('Madox Customer Support Desk'), 'Must include Customer Support Desk branding');
    assert.ok(html.includes('csChatStream'), 'Must include chat stream container');
    assert.ok(html.includes('csMessageInput'), 'Must include interactive message input');
    assert.ok(html.includes('/api/v1/support/tickets'), 'Must use real Customer Care ticket API');
    assert.ok(html.includes('Payment / Wallet Funding'), 'Must include payment/wallet topic chip');
    assert.ok(html.includes('Order &amp; Delivery Issue'), 'Must include orders/delivery topic chip');
    assert.ok(html.includes('Account / KYC Help'), 'Must include account/KYC topic chip');
    assert.ok(html.includes('Farm Verification'), 'Must include farm verification topic chip');
    assert.ok(html.includes('Vendor / Input Issue'), 'Must include vendor/input topic chip');
    assert.ok(html.includes('Talk to Customer Care Agent'), 'Must include talk to agent topic chip');
    assert.ok(html.includes('New Conversation'), 'Must include new conversation action');
    assert.ok(html.includes('Refresh'), 'Must include refresh action');
    assert.ok(html.includes('href="/support"'), 'Must include link to support ticket history');
    assert.ok(!html.includes('Ask AI'), 'Rendered Customer Support page must not contain legacy Ask AI branding');
  });

  test('should answer farm verification and GPS capture questions with actionable links', async () => {
    const res = await askAiService.answerQuestion(farmerContext, 'How do I verify my farm and capture GPS?');

    assert.ok(res.answer.includes('Farm Details'), 'Must explain farm details');
    assert.ok(res.answer.includes('Farmer Photograph'), 'Must explain farmer photograph requirement');
    assert.ok(res.answer.includes('Farm Photograph'), 'Must explain farm photograph requirement');
    assert.ok(res.answer.includes('Capture Current Farm Location') || res.answer.includes('GPS Location Capture'), 'Must explain GPS capture');
    assert.ok(res.suggestedLinks.some(l => l.url === '/farm-verification'), 'Must link to /farm-verification');
  });

  test('should answer wallet funding and transaction PIN questions', async () => {
    const res = await askAiService.answerQuestion(farmerContext, 'How do I fund my wallet and set PIN?');

    assert.ok(res.answer.includes('500'), 'Must mention minimum funding ₦500');
    assert.ok(res.answer.includes('Bank Transfer'), 'Must mention bank transfer');
    assert.ok(res.answer.includes('Sudo Africa'), 'Must mention Sudo Africa virtual account or card gateway');
    assert.ok(res.answer.includes('Transaction PIN'), 'Must explain 4-digit transaction PIN');
    assert.ok(res.suggestedLinks.some(l => l.url === '/wallet'), 'Must link to /wallet');
  });

  test('should answer all platform account types questions', async () => {
    const res = await askAiService.answerQuestion(farmerContext, 'What account types exist on MAIP?');

    assert.ok(res.answer.includes('Personal Account'), 'Must describe Personal Account');
    assert.ok(res.answer.includes('Farmer Account'), 'Must describe Farmer Account');
    assert.ok(res.answer.includes('Vendor Account'), 'Must describe Vendor Account');
    assert.ok(res.answer.includes('Organization Account'), 'Must describe Organization Account');
  });

  test('should answer escrow protection and dispute inquiries', async () => {
    const res = await askAiService.answerQuestion(farmerContext, 'How does escrow protection guarantee my money?');

    assert.ok(res.answer.includes('Escrow'), 'Must explain Escrow holding');
    assert.ok(res.answer.includes('Proof of Delivery') || res.answer.includes('weighbridge'), 'Must mention delivery proof');
    assert.ok(res.answer.includes('released'), 'Must explain release mechanism');
  });

  test('should answer support inquiries with official Madox contact details', async () => {
    const res = await askAiService.answerQuestion(farmerContext, 'How do I contact customer support?');

    assert.ok(res.answer.includes('Madoxconsult@gmail.com'), 'Must include official support email');
    assert.ok(res.answer.includes('09167041994') || res.answer.includes('916 704 1994'), 'Must include official hotline');
    assert.equal(res.needsHumanSupport, true, 'Must flag needsHumanSupport');
  });

  test('should explain Farmer vs Buyer accounts and Apply to Become a Vendor', async () => {
    const res = await askAiService.answerQuestion(farmerContext, 'What is the Farmer account type?');

    assert.ok(res.answer.includes('Personal Accounts'), 'Must clarify that both are Personal Accounts');
    assert.ok(res.answer.includes('Farm Verification'), 'Must mention Farm Verification feature');
    assert.ok(res.answer.includes('Apply to Become a Vendor'), 'Must mention Apply to Become a Vendor');
    assert.ok(res.answer.includes('TR3'), 'Must mention TR3 verification');
  });

  test('should explain who can post commodities and stocks', async () => {
    const res = await askAiService.answerQuestion(farmerContext, 'Can a farmer post stocks?');

    assert.ok(res.answer.includes('Personal accounts cannot post commodities') || res.answer.includes('cannot post commodities, add or remove stock'), 'Must clarify personal accounts cannot post');
    assert.ok(res.answer.includes('verified Vendors and Organizations'), 'Must explain only verified vendors/orgs can post');
    assert.ok(res.answer.includes('Apply to Become a Vendor'), 'Must guide farmer to apply to become a vendor');
  });

  test('should include Customer Support in shell navigation and redirect floating button to /chat', () => {
    const shellHtml = renderAppShell({
      title: 'Dashboard',
      activeNavId: 'dashboard',
      content: '<p>Content</p>',
      user: farmerContext.user
    });

    assert.ok(shellHtml.includes('href="/chat"'), 'Must have link to /chat in navigation');
    assert.ok(shellHtml.includes('>Customer Support<'), 'Must have Customer Support navigation label');
    assert.ok(!shellHtml.includes('Ask AI'), 'Shell must not contain legacy Ask AI branding');
    assert.ok(shellHtml.includes('id="globalAskAiFab" onclick="window.location.href=\'/chat\'"'), 'Floating button must redirect to /chat');
    assert.ok(shellHtml.includes('title="Customer Support — Chat with Customer Care"'), 'Floating button must be branded Customer Support');
    assert.ok(shellHtml.includes('Chat with Customer Care'), 'Floating button must reference Customer Care');

    const chatShellHtml = renderAppShell({
      title: 'Customer Support',
      activeNavId: 'chat',
      content: '<p>Chat Content</p>',
      user: farmerContext.user
    });
    assert.ok(chatShellHtml.includes('display: none !important;'), 'Floating button must be hidden on chat page');

    const supportShellHtml = renderAppShell({
      title: 'Support',
      activeNavId: 'support_portal',
      content: '<p>Support Content</p>',
      user: farmerContext.user
    });
    assert.ok(supportShellHtml.includes('display: none !important;'), 'Floating button must be hidden on support pages');
  });
});
