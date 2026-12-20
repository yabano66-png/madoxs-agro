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

  test('should render dedicated AI Chat page with full interactive stream and prompt chips', () => {
    const html = renderAskAiChatPage({
      user: farmerContext.user,
      userRole: 'FARMER'
    });

    assert.ok(html.includes('Madox AI Platform Assistant'), 'Must include assistant title');
    assert.ok(html.includes('aiChatStream'), 'Must include chat stream container');
    assert.ok(html.includes('aiQuestionInput'), 'Must include interactive question input');
    assert.ok(html.includes('How do I verify my farm and capture GPS?'), 'Must include farm verification quick prompt');
    assert.ok(html.includes('How do I fund my wallet and set transaction PIN?'), 'Must include wallet quick prompt');
    assert.ok(html.includes('Clear Chat'), 'Must include clear conversation action');
    assert.ok(html.includes('/support'), 'Must include link to human support');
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

  test('should include Ask AI Chat in shell navigation and redirect floating button to /chat', () => {
    const shellHtml = renderAppShell({
      title: 'Dashboard',
      activeNavId: 'dashboard',
      content: '<p>Content</p>',
      user: farmerContext.user
    });

    assert.ok(shellHtml.includes('href="/chat"'), 'Must have link to /chat in navigation');
    assert.ok(shellHtml.includes('Ask AI Chat'), 'Must have label Ask AI Chat');
    assert.ok(shellHtml.includes('id="globalAskAiFab" onclick="window.location.href=\'/chat\'"'), 'Floating button must redirect to /chat');

    const chatShellHtml = renderAppShell({
      title: 'Ask AI Chat',
      activeNavId: 'chat',
      content: '<p>Chat Content</p>',
      user: farmerContext.user
    });
    assert.ok(chatShellHtml.includes('display: none !important;'), 'Floating button must be hidden on chat page');
  });
});
