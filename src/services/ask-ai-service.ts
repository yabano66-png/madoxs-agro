/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP/MATIP)
 * Customer Support Knowledge Base & Assistant Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { MatipRepository } from '../database/in-memory-store.ts';
import type { AuthContext } from '../types/entities.ts';

export interface AskAiResponse {
  answer: string;
  suggestedLinks: Array<{ label: string; url: string; icon?: string }>;
  role: string;
  needsHumanSupport?: boolean;
}

export class AskAiService {
  private readonly repo: MatipRepository;

  constructor(repo: MatipRepository) {
    this.repo = repo;
  }

  public async answerQuestion(context: AuthContext, question: string, currentPath?: string): Promise<AskAiResponse> {
    const q = (question || '').trim().toLowerCase();
    const user = context.user;
    const roles = Array.isArray(context.roles) ? context.roles : [context.roles || 'BUYER'];
    const primaryRole = context.user.accountType === 'VENDOR' ? 'SUPPLIER' : (context.user.accountType === 'ORGANIZATION' ? 'ORGANIZATION_ADMIN' : roles[0] || 'BUYER');
    const roleName = this.formatRoleName(primaryRole, context.user.accountType);
    const userName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Valued Participant';

    if (!q) {
      return {
        answer: `Hello **${userName}**! I am your **Customer Support Assistant**. You are signed in as **${roleName}**.\n\nI can help you navigate MAIP, verify your farm, manage orders, understand wallet funding and payments, guide farmer enrollments, and troubleshoot platform issues.\n\nWhat would you like assistance with today?`,
        suggestedLinks: this.getDefaultLinksForRole(primaryRole, context.user.accountType),
        role: roleName
      };
    }

    // Check if an external LLM (Gemini or OpenAI) is configured via environment key
    const externalAnswer = await this.queryExternalLlm(question, context, roleName);
    if (externalAnswer) {
      return {
        answer: externalAnswer,
        suggestedLinks: this.getDefaultLinksForRole(primaryRole, context.user.accountType),
        role: roleName
      };
    }

    // 0. GREETINGS & CASUAL INTERACTION
    if (
      q === 'hi' ||
      q === 'hello' ||
      q === 'hey' ||
      q.startsWith('hi ') ||
      q.startsWith('hello ') ||
      q.startsWith('hey ') ||
      q === 'good morning' ||
      q === 'good afternoon' ||
      q === 'good evening' ||
      q === 'how are you' ||
      q.includes('how are you')
    ) {
      return {
        answer: `Hello **${userName}**! Good day. I am the **Madox AI Platform Assistant**, ready to assist you on MAIP.\n\nYou are signed in as **${roleName}**.\n\nI can help you with:\n- **🌾 Farm Verification:** GPS coordinates capture, farm boundaries, and photo verification (\`/farm-verification\`).\n- **💳 Digital Wallet:** Instant funding via Sudo Africa Virtual Accounts, bank transfer, and transaction PIN setup (\`/wallet\`).\n- **🛒 Marketplace & Escrow:** Buying commodities, order tracking, and escrow-guaranteed payments (\`/marketplace\`).\n- **👨‍🌾 Account Management:** Applying to become a TR3 vendor or updating your profile (\`/profile\`).\n\nWhat would you like assistance with today?`,
        suggestedLinks: this.getDefaultLinksForRole(primaryRole, context.user.accountType),
        role: roleName
      };
    }

    // 1. SPECIFIC ORDER LOOKUP & ORDER INQUIRIES
    const orderMatch = question.match(/(ORD-\d{4}-\d+|ord_[a-zA-Z0-9_-]+)/i);
    if (orderMatch) {
      const orderIdOrNum = orderMatch[1];
      const orders = this.repo.listOrders ? this.repo.listOrders() : Array.from((this.repo as any).orders?.values() || []);
      const matchedOrder = orders.find(
        (o: any) => o.orderId.toLowerCase() === orderIdOrNum.toLowerCase() || (o.orderNumber && o.orderNumber.toLowerCase() === orderIdOrNum.toLowerCase())
      );

      if (matchedOrder) {
        const isBuyer = matchedOrder.buyerPartyId === user.partyId;
        const isSeller = matchedOrder.sellerPartyId === user.partyId;
        const isAdmin = roles.includes('MADOX_ADMIN') || roles.includes('CUSTOMER_CARE');

        if (isBuyer || isSeller || isAdmin) {
          const sellerParty = this.repo.getParty(matchedOrder.sellerPartyId);
          const buyerParty = this.repo.getParty(matchedOrder.buyerPartyId);
          const sellerName = sellerParty?.legalName || matchedOrder.sellerPartyId;
          const buyerName = buyerParty?.legalName || matchedOrder.buyerPartyId;
          const totalStr = `₦${Number(matchedOrder.totalOrderValue || 0).toLocaleString()}`;
          const status = matchedOrder.status || 'DRAFT';

          let details = `### Commercial Order Details: \`${matchedOrder.orderNumber || matchedOrder.orderId}\`\n\n`;
          details += `- **Status:** \`${status}\`\n`;
          details += `- **Total Order Value:** **${totalStr}** (${matchedOrder.currency || 'NGN'})\n`;
          details += `- **Supplier / Vendor:** ${sellerName}\n`;
          details += `- **Buyer / Off-taker:** ${buyerName}\n`;
          details += `- **Date Created:** ${new Date(matchedOrder.createdAt).toLocaleDateString()}\n\n`;

          const links: Array<{ label: string; url: string; icon?: string }> = [
            { label: 'View All Orders', url: '/orders', icon: 'shopping-bag' }
          ];

          if (status === 'DRAFT' || status === 'PENDING' || status === 'UNPAID') {
            details += `Your order is currently awaiting payment settlement under Madox Escrow Protection.`;
            links.unshift({ label: 'Proceed to Payment', url: `/checkout/${matchedOrder.orderId}`, icon: 'credit-card' });
          } else if (status === 'PAID' || status === 'CONFIRMED') {
            details += `Your payment has been verified and settled into Escrow. The supplier has been notified for fulfillment and haulage dispatch.`;
          } else if (status === 'FULFILLED') {
            details += `This order has been completed and verified with weighbridge proof of delivery (POD).`;
          }

          return {
            answer: details,
            suggestedLinks: links,
            role: roleName
          };
        } else {
          return {
            answer: `Order \`${orderIdOrNum}\` was found, but for security and privacy reasons, order details cannot be displayed because this order does not belong to your account.`,
            suggestedLinks: [{ label: 'My Orders', url: '/orders', icon: 'shopping-bag' }],
            role: roleName
          };
        }
      } else {
        return {
          answer: `I could not locate an order matching reference \`${orderIdOrNum}\`. Please verify the reference or visit your Orders page to view all current commercial transactions.`,
          suggestedLinks: [{ label: 'Orders Directory', url: '/orders', icon: 'shopping-bag' }],
          role: roleName
        };
      }
    }

    if (q.includes('my order') || q.includes('view order') || q.includes('track order') || q.includes('order status') || q.includes('where is my order') || q.includes('receipt')) {
      const orders = this.repo.listOrders ? this.repo.listOrders() : Array.from((this.repo as any).orders?.values() || []);
      const userOrders = orders.filter((o: any) => o.buyerPartyId === user.partyId || o.sellerPartyId === user.partyId).slice(0, 5);

      if (userOrders.length > 0) {
        let text = `Here are your most recent orders on MAIP:\n\n`;
        for (const o of userOrders) {
          const formattedTotal = `₦${Number(o.totalOrderValue || 0).toLocaleString()}`;
          text += `- **${o.orderNumber || o.orderId}**: Status \`${o.status}\` &bull; **${formattedTotal}**\n`;
        }
        text += `\nYou can track fulfillment, inspect quality logs, and download delivery receipts on your Orders page.`;
        return {
          answer: text,
          suggestedLinks: [
            { label: 'View Orders', url: '/orders', icon: 'shopping-bag' },
            { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' }
          ],
          role: roleName
        };
      } else {
        return {
          answer: `You do not have any active orders right now. You can browse commodities on the **Commodity Marketplace**, add items to your cart, and checkout with Escrow protection.`,
          suggestedLinks: [
            { label: 'Explore Marketplace', url: '/marketplace', icon: 'shopping-cart' },
            { label: 'Orders Page', url: '/orders', icon: 'shopping-bag' }
          ],
          role: roleName
        };
      }
    }

    // 2. COMMODITY POSTING, STOCKS & VENDOR TR3 VERIFICATION
    if (
      (q.includes('post') && (q.includes('stock') || q.includes('commodity') || q.includes('product') || q.includes('item') || q.includes('inventory'))) ||
      (q.includes('farmer') && (q.includes('add stock') || q.includes('remove stock') || q.includes('sell') || q.includes('post stock'))) ||
      q.includes('who can post') ||
      q.includes('upload commodity') ||
      q.includes('apply to become a vendor') ||
      q.includes('become a vendor') ||
      q.includes('tr3')
    ) {
      return {
        answer: `### Posting Commodities & Vendor TR3 Verification\n\n- **Personal Accounts (Buyer & Farmer):** Personal accounts cannot post commodities, add or remove stock, or publish listings on the community page. Personal accounts are dedicated to purchasing, farm registration, and personal transactions.\n- **Who Can Post Stocks?** Only **verified Vendors and Organizations** can post commodities and manage inventory on the platform.\n- **How a Farmer Can Become a Vendor:**\n  1. The Farmer Personal Account features a dedicated **"Apply to Become a Vendor"** button on the sidebar.\n  2. Clicking this button opens the **TR3 Vendor Verification** page.\n  3. Complete all required TR3 compliance verifications (business identity, warehouse/storage capacity, and settlement accounts).\n  4. Once approved as a TR3 vendor, the user can upload commodities, register initial inventory, and fulfill customer orders.\n  *(Note: This direct upgrade option is exclusive to Farmer accounts and is not available on standard Buyer accounts).*`,
        suggestedLinks: [
          { label: 'Farm Verification', url: '/farm-verification', icon: 'shield-check' },
          { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
          { label: 'Profile & Settings', url: '/profile', icon: 'user' }
        ],
        role: roleName
      };
    }

    // 3. FARMER ACCOUNT VS BUYER ACCOUNT (PERSONAL ACCOUNTS)
    if (
      (q.includes('farmer') && (q.includes('account type') || q.includes('what is the farmer') || q.includes('farmer account'))) ||
      (q.includes('difference') && (q.includes('farmer') || q.includes('buyer') || q.includes('personal')))
    ) {
      return {
        answer: `### Farmer Personal Account vs Buyer Personal Account\n\nBoth the **Farmer Account** and the **Buyer Account** are **Personal Accounts** on MAIP. They share the same core features and perform identical functions:\n- Personal Dashboard & Activity Overview\n- Browsing and purchasing commodities on the Marketplace\n- Digital Settlement Wallet (funding via Bank Transfer, Sudo Africa Virtual Account, Card, and 4-digit PIN security)\n- Order tracking and transaction history\n\n**The Two Key Differences:**\n1. **Designated Title & Farm Verification:** The Farmer Account includes a dedicated **Farm Verification** sidebar feature allowing farmers to capture GPS coordinates, specify farm size/crops, and upload farm/farmer photos.\n2. **Apply to Become a Vendor:** The Farmer Account sidebar includes an exclusive **"Apply to Become a Vendor"** button. If clicked, the farmer sees the verification page to become a verified TR3 vendor. (This button and upgrade path are not available for Buyer accounts).\n\n*Note: Neither farmer nor buyer personal accounts can post stocks without upgrading to a verified vendor.*`,
        suggestedLinks: [
          { label: 'Farm Verification', url: '/farm-verification', icon: 'shield-check' },
          { label: 'Personal Dashboard', url: '/buyer-workspace?tab=dashboard', icon: 'chart-bar' },
          { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' }
        ],
        role: roleName
      };
    }

    // 4. FARM VERIFICATION & GPS CAPTURE
    if (
      (q.includes('farm') && (q.includes('verif') || q.includes('gps') || q.includes('photo') || q.includes('picture') || q.includes('locat') || q.includes('land') || q.includes('crop') || q.includes('hectare') || q.includes('acre') || q.includes('size'))) ||
      q.includes('verify my farm') ||
      q.includes('verify farm') ||
      q.includes('farm verification') ||
      q.includes('capture gps') ||
      q.includes('gps location')
    ) {
      return {
        answer: `### Farm Verification & Farmer Accounts\n\nFarmer accounts on MAIP have access to the full Personal Account experience plus dedicated **Farm Verification**:\n\n1. **Sidebar Access:** The **Farm Verification** link appears in the sidebar exclusively for users registered with the **Farmer** account type.\n2. **Verification Requirements:**\n   - **Farm Details:** Farm name, community address, State, LGA, farm type, size (hectares/acres), and crop/livestock varieties.\n   - **Farmer Photograph:** Upload or take a real photograph of yourself using your device camera.\n   - **Farm Photograph:** Upload or capture an authentic photograph of your farm perimeter and crop stands.\n   - **GPS Location Capture:** Click **"Capture Current Farm Location"** to record your actual device GPS coordinates (Latitude, Longitude, Accuracy) at the farm site.\n3. **Approval:** Once submitted, the farm record is geofenced and verified by platform field officers for off-taker procurement and input financing.`,
        suggestedLinks: [
          { label: 'Go to Farm Verification', url: '/farm-verification', icon: 'shield-check' },
          { label: 'Farms Registry', url: '/farms', icon: 'map' },
          { label: 'Personal Dashboard', url: '/buyer-workspace?tab=dashboard', icon: 'chart-bar' }
        ],
        role: roleName
      };
    }

    // 5. ACCOUNT TYPES & REGISTRATION
    if (
      q.includes('account type') ||
      q.includes('register') ||
      q.includes('sign up') ||
      q.includes('create account') ||
      q.includes('signup') ||
      (q.includes('account') && (q.includes('differ') || q.includes('kind') || q.includes('which') || q.includes('type') || q.includes('personal') || q.includes('vendor') || q.includes('org')))
    ) {
      return {
        answer: `### MAIP Account Types\n\nDuring registration at \`/register\`, you can select from four tailored account types:\n\n1. **Personal Account (Buyer):** Standard agricultural consumer and buyer account. Includes personal dashboard, commodity purchasing, orders, transaction history, digital wallet, capital/grants, and profile management.\n2. **Farmer Account:** Full Personal Account functionality plus dedicated **Farm Verification** (GPS coordinates and farm photographs) and an **Apply to Become a Vendor** sidebar upgrade path.\n3. **Vendor Account (I am a Vendor):** For agricultural input suppliers, agrochemical merchants, and equipment providers to list catalogues, post commodities, and fulfill customer orders.\n4. **Organization Account:** For Cooperatives, Agribusiness corporations, and NGO programs to aggregate outgrower farmers, manage staff seats, and conduct bulk procurement.`,
        suggestedLinks: [
          { label: 'Create Account', url: '/register', icon: 'user' },
          { label: 'Sign In', url: '/login', icon: 'lock' },
          { label: 'My Profile & Settings', url: '/profile', icon: 'user' }
        ],
        role: roleName
      };
    }

    // 4. DIGITAL WALLET & TRANSACTION PIN
    if (q.includes('wallet') || q.includes('fund') || q.includes('deposit') || q.includes('balance') || q.includes('withdraw') || /\bpin\b/i.test(q) || q.includes('transaction pin')) {
      return {
        answer: `### Madox Digital Wallet & Funding\n\nYour digital wallet provides instant, secure agricultural trade settlements:\n\n- **Minimum Funding:** You can fund your wallet with as little as **₦500**.\n- **Deposit Channels:**\n  1. **Direct Bank Transfer (Instant NIP):** Transfer to your dedicated Madox Escrow account.\n  2. **Dynamic Virtual Account (Sudo Africa):** Instant automatic matching for exact amounts.\n  3. **Debit / Credit Card:** Mastercard, Visa, and Verve supported via Sudo Africa Gateway.\n  4. **USSD Mobile Banking:** Quick shortcodes from registered mobile phones.\n- **Instant Checkout:** Pay directly from your available balance at checkout with zero external gateway delay.\n- **Transaction PIN:** You can configure a secure 4-digit transaction PIN under your Profile Settings to authorize outbound transfers and payments.`,
        suggestedLinks: [
          { label: 'Go to Wallet', url: '/wallet', icon: 'dollar-sign' },
          { label: 'Payment History', url: '/payments', icon: 'credit-card' },
          { label: 'Profile Security Settings', url: '/profile', icon: 'lock' }
        ],
        role: roleName
      };
    }

    // 5. COMMODITY MARKETPLACE, CART & CHECKOUT
    if (q.includes('market') || q.includes('buy') || q.includes('cart') || q.includes('checkout') || q.includes('commodity') || q.includes('grain') || q.includes('fertilizer') || q.includes('seed')) {
      return {
        answer: `### Commodity Marketplace & Procurement\n\nExplore vetted agricultural commodities and certified inputs at \`/marketplace\`:\n\n1. **Available Commodities:** Yellow Maize, Soybeans, White Sorghum, Cocoa Beans, Cassava Tubers, Certified Seeds, and NPK/Urea Fertilizers.\n2. **Filtering & Search:** Filter by commodity category, minimum stock in Metric Tons (MT), price range, and delivery region.\n3. **Procurement Cart:** Add multiple items, specify required tonnage, and review breakdown.\n4. **1% Platform Fee:** A transparent 1% platform service fee is itemized at checkout.\n5. **Multi-Rail Payment:** Pay using Wallet Balance, Bank Transfer, Card, or Virtual Account.`,
        suggestedLinks: [
          { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
          { label: 'My Orders', url: '/orders', icon: 'shopping-bag' },
          { label: 'Digital Wallet', url: '/wallet', icon: 'dollar-sign' }
        ],
        role: roleName
      };
    }

    // 6. ESCROW PROTECTION & SETTLEMENT
    if (q.includes('escrow') || q.includes('safe') || q.includes('protection') || q.includes('guarantee') || q.includes('settlement') || q.includes('release fund')) {
      return {
        answer: `### Madox Escrow Protection Guarantee\n\nAll commercial transactions on MAIP are protected by automated smart escrow:\n\n1. **Buyer Payment Secured:** When you pay for an order, funds are held in a secure Escrow holding account.\n2. **Fulfillment Notification:** The supplier is notified to dispatch commodities to the designated warehouse or delivery address.\n3. **Quality & Weighbridge Inspection:** Upon delivery, commodities undergo gross/tare weighing and moisture quality inspection.\n4. **Proof of Delivery (POD):** Once the buyer or inspector signs off on the delivery, escrow funds are automatically released to the supplier with zero rounding delta.\n5. **Dispute Resolution:** In case of grade mismatches or shortfalls, funds remain held until customer care resolves the dispute.`,
        suggestedLinks: [
          { label: 'Settlements & Reconciliation', url: '/settlements', icon: 'credit-card' },
          { label: 'Payments & Escrow', url: '/payments', icon: 'shield-check' },
          { label: 'Quality Inspections', url: '/quality', icon: 'shield-check' }
        ],
        role: roleName
      };
    }

    // 7. OUTGROWER ENROLLMENT & INSTITUTIONAL QUOTAS
    if (q.includes('outgrower') || q.includes('enroll farmer') || q.includes('quota') || q.includes('cooperative') || q.includes('partner') || q.includes('participant')) {
      return {
        answer: `### Outgrower Aggregation & Quotas\n\nVendors and Agribusiness Organizations can enroll outgrower farmers:\n\n- **Enrollment Fields:** Full name, phone number, village/community, NIN/BVN, farm size, crops grown, and bank settlement details.\n- **Data Privacy:** Farmer bank accounts are masked (e.g. \`••••••1234\`) to prevent unauthorized exposure.\n- **Outgrower Quotas:** Organizations can manage aggregation quotas (e.g., up to 500 or 1,000 farmers) configured under their subscription plan.\n- **Registered Participants:** View all enrolled platform participants at \`/participants\`.`,
        suggestedLinks: [
          { label: 'Registered Farmers', url: '/participants', icon: 'users' },
          { label: 'Organization Outgrowers', url: '/organization?tab=farmers', icon: 'users' },
          { label: 'Vendor Workspace', url: '/vendor-workspace?tab=farmers', icon: 'leaf' }
        ],
        role: roleName
      };
    }

    // 8. IDENTITY, KYC & BVN/NIN
    if (q.includes('kyc') || /\bnin\b/i.test(q) || /\bbvn\b/i.test(q) || q.includes('identity') || q.includes('verify identity') || q.includes('level')) {
      return {
        answer: `### Identity Verification & KYC Tiers\n\nMAIP complies with Nigerian CBN and SEC agricultural transaction standards:\n\n- **Level 1 (Basic):** Email & phone OTP verification. Allows marketplace browsing and basic wallet operations.\n- **Level 2 (Verified Participant):** NIN or BVN biometric verification. Unlocks higher wallet funding limits and commercial off-take agreements.\n- **Level 3 (Enterprise Institutional):** Corporate CAC / Registration certificate validation and tax clearance for bulk commodity clearing.\n\nYou can complete or update your verification at \`/profile\`.`,
        suggestedLinks: [
          { label: 'My Profile & KYC', url: '/profile', icon: 'user' },
          { label: 'Verify Identity', url: '/verify-identity', icon: 'shield-check' }
        ],
        role: roleName
      };
    }

    // 9. SUPER ADMIN & SLIDESHOW MANAGER
    if (q.includes('admin') || q.includes('slideshow') || q.includes('super admin') || q.includes('backup') || q.includes('audit') || q.includes('staff role')) {
      if (roles.includes('MADOX_ADMIN')) {
        return {
          answer: `### Super Administrator Command Capabilities\n\nAs a Super Admin on MAIP, you have full governance authority:\n\n- **Auth Slideshow Manager:** Manage the login/register picture slideshow of farmers, farms, seeds, fertilizer, and plants at \`/admin/slideshow\`.\n- **User Directory & Staff Roles:** Assign and toggle conditional staff roles (Field Officer, Warehouseman, Quality Inspector, Financier, Customer Care) at \`/admin/users\`.\n- **System Settings:** Configure fees, transaction limits, and feature flags at \`/admin/settings\`.\n- **Backups & Recovery:** Trigger automated snapshots and cryptographic database restores at \`/admin/backups\`.\n- **Cryptographic Audit Trail:** Inspect immutable SHA-256 event ledgers at \`/admin/audit\`.`,
          suggestedLinks: [
            { label: 'Command Center', url: '/admin', icon: 'chart-bar' },
            { label: 'Auth Slideshow Manager', url: '/admin/slideshow', icon: 'image' },
            { label: 'User Directory & Roles', url: '/admin/users', icon: 'users' },
            { label: 'Audit Trail', url: '/admin/audit', icon: 'shield-check' }
          ],
          role: roleName
        };
      } else {
        return {
          answer: `Administrative controls (such as user role assignment, slideshow picture management, and system backups) are restricted to designated Super Administrators. If you need elevated staff permissions, please submit an inquiry to your organization manager or customer care.`,
          suggestedLinks: [
            { label: 'My Profile & Settings', url: '/profile', icon: 'user' },
            { label: 'Customer Support', url: '/support', icon: 'phone' }
          ],
          role: roleName
        };
      }
    }

    // 10. WAREHOUSES, SILOS, WEIGHBRIDGES & QUALITY
    if (q.includes('warehouse') || q.includes('silo') || q.includes('weighbridge') || q.includes('quality') || q.includes('moisture') || q.includes('grade') || q.includes('logistics') || q.includes('truck')) {
      return {
        answer: `### Physical Infrastructure: Warehouses, Silos & Logistics\n\nMAIP connects physical post-harvest infrastructure with cryptographic integrity:\n\n- **Warehouses & Silos (\`/warehouse\`):** Track bulk grain inventory, silo capacity, fumigation schedules, and storage receipts.\n- **Weighbridge Intake:** Inviolable gross and tare vehicle scaling captures exact commodity metric tonnage.\n- **Quality Inspections (\`/quality\`):** Certified inspectors grade lots for moisture content (e.g. <=13% for maize), foreign matter, and aflatoxin contamination.\n- **Logistics & Haulage (\`/logistics\`):** Transporters and fleet dispatchers manage waybills, truck assignments, and GPS haulage tracking.`,
        suggestedLinks: [
          { label: 'Warehouses & Silos', url: '/warehouse', icon: 'warehouse' },
          { label: 'Quality Inspections', url: '/quality', icon: 'shield-check' },
          { label: 'Logistics & Haulage', url: '/logistics', icon: 'truck' }
        ],
        role: roleName
      };
    }

    // 11. LANGUAGES & ACCESSIBILITY
    if (q.includes('language') || q.includes('hausa') || q.includes('yoruba') || q.includes('igbo') || q.includes('french') || q.includes('swahili') || q.includes('dark mode') || q.includes('theme')) {
      return {
        answer: `### Multilingual Support & Appearance\n\nMAIP is designed for all agricultural participants across Africa:\n\n- **Supported Languages:** English, Hausa (Harshen Hausa), Yoruba (Èdè Yorùbá), Igbo (Ásụ̀sụ́ Ìgbò), French (Français), and Swahili (Kiswahili).\n- **Language Selector:** You can switch your preferred language at \`/choose-language\` or under your Profile Settings.\n- **Dark / Light Mode:** Switch between High-Contrast Dark Mode and Crisp Light Mode under your Profile Settings.`,
        suggestedLinks: [
          { label: 'Choose Language', url: '/choose-language', icon: 'languages' },
          { label: 'My Profile & Settings', url: '/profile', icon: 'settings' }
        ],
        role: roleName
      };
    }

    // 12. CUSTOMER SUPPORT & CONTACT DETAILS
    if (q.includes('help') || q.includes('issue') || q.includes('complaint') || q.includes('contact') || q.includes('support') || q.includes('phone') || q.includes('email') || q.includes('call') || q.includes('human')) {
      return {
        answer: `### Madox Customer Support & Helpdesk\n\nWe are here to assist you 24/7 with any operational, payment, or delivery inquiries:\n\n- **Support Email:** **Madoxconsult@gmail.com**\n- **Direct Hotline:** **+234 916 704 1994 (09167041994)**\n- **Online Helpdesk Ticket:** Submit an official ticket at \`/support\` with your transaction reference for rapid escalation.\n- **Company:** Madox Consulting Ltd — Enterprise Agricultural Infrastructure.`,
        suggestedLinks: [
          { label: 'Customer Care Desk', url: '/support', icon: 'phone' },
          { label: 'Support Queue', url: '/support/workspace', icon: 'file-text' }
        ],
        role: roleName,
        needsHumanSupport: true
      };
    }

    // 13. ABOUT MAIP / MADOX CONSULTING
    if (q.includes('what is maip') || q.includes('what is matip') || q.includes('about madox') || q.includes('who are you') || q.includes('platform')) {
      return {
        answer: `### About MAIP (Madox Agricultural Transaction and Intelligence Platform)\n\nMAIP is an enterprise agricultural operating infrastructure developed by **Madox Consulting Ltd**.\n\nIt connects farmers, input vendors, aggregators, warehouse operators, transporters, quality inspectors, and institutional off-takers into one unified, transparent ecosystem backed by cryptographic audit ledgers and multi-rail payment settlements.`,
        suggestedLinks: [
          { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
          { label: 'Farm Verification', url: '/farm-verification', icon: 'shield-check' },
          { label: 'Digital Wallet', url: '/wallet', icon: 'dollar-sign' }
        ],
        role: roleName
      };
    }

    // 14. DEFAULT INTELLIGENT PLATFORM GUIDANCE
    return {
      answer: `Hello **${userName}**! As a **${roleName}**, here are key platform operations available to you:\n\n- **🌾 Farm Verification:** Verify farm plots with real GPS coordinates and farm photos (\`/farm-verification\`).\n- **🛒 Commodity Marketplace:** Browse vetted grains, oilseeds, and inputs with real-time stock levels (\`/marketplace\`).\n- **📦 Commercial Orders:** Track order fulfillment, weighbridge intake, and delivery receipts (\`/orders\`).\n- **💳 Digital Wallet:** Deposit funds via Bank Transfer, Card, or Virtual Account, and execute instant trade payments (\`/wallet\`).\n- **🔒 Security & KYC:** Manage your verified profile, BVN/NIN verification, and transaction PIN (\`/profile\`).\n\nType any specific question (e.g., *"How do I verify my farm?"*, *"How do I fund my wallet?"*, or *"What is the 1% fee?"*) for direct platform intelligence.`,
      suggestedLinks: this.getDefaultLinksForRole(primaryRole, context.user.accountType),
      role: roleName
    };
  }

  private formatRoleName(roleCode: string, accountType?: string): string {
    if (accountType === 'VENDOR') return 'Vendor / Supplier';
    if (accountType === 'ORGANIZATION') return 'Institutional Agribusiness / Cooperative';
    if (accountType === 'FARMER') return 'Registered Farmer';
    if (accountType === 'PERSONAL') return 'Personal Buyer';

    const map: Record<string, string> = {
      MADOX_ADMIN: 'Super Administrator',
      BUYER: 'Personal Buyer',
      SUPPLIER: 'Vendor / Commodity Supplier',
      FARMER: 'Producer / Farmer',
      ORGANIZATION_ADMIN: 'Organization Administrator',
      COOPERATIVE: 'Cooperative Society Manager',
      PROGRAMME_MANAGER: 'Outgrower Programme Manager',
      FIELD_OFFICER: 'Field Officer',
      WAREHOUSEMAN: 'Warehouse Manager',
      LOGISTICS: 'Logistics / Transporter',
      QUALITY_INSPECTOR: 'Quality Inspector',
      FINANCIER: 'Finance & Capital Officer',
      CUSTOMER_CARE: 'Customer Care Specialist'
    };

    return map[roleCode] || roleCode.replace(/_/g, ' ');
  }

  private getDefaultLinksForRole(roleCode: string, accountType?: string): Array<{ label: string; url: string; icon?: string }> {
    if (roleCode === 'MADOX_ADMIN') {
      return [
        { label: 'Platform Command Center', url: '/admin', icon: 'chart-bar' },
        { label: 'Auth Slideshow Manager', url: '/admin/slideshow', icon: 'image' },
        { label: 'User Directory & Roles', url: '/admin/users', icon: 'users' },
        { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' }
      ];
    }

    if (accountType === 'FARMER' || roleCode === 'FARMER') {
      return [
        { label: 'Farm Verification', url: '/farm-verification', icon: 'shield-check' },
        { label: 'Personal Dashboard', url: '/buyer-workspace?tab=dashboard', icon: 'chart-bar' },
        { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
        { label: 'Digital Wallet', url: '/wallet', icon: 'dollar-sign' }
      ];
    }

    if (accountType === 'VENDOR' || roleCode === 'SUPPLIER') {
      return [
        { label: 'Vendor Workspace', url: '/vendor-workspace?tab=inputs', icon: 'leaf' },
        { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
        { label: 'Customer Orders', url: '/vendor-workspace?tab=customer-orders', icon: 'shopping-bag' },
        { label: 'Farmer Registry', url: '/vendor-workspace?tab=farmers', icon: 'users' }
      ];
    }

    if (accountType === 'ORGANIZATION' || roleCode === 'ORGANIZATION_ADMIN') {
      return [
        { label: 'Organization Workspace', url: '/organization?tab=inputs', icon: 'building' },
        { label: 'Enrolled Outgrowers', url: '/organization?tab=farmers', icon: 'users' },
        { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
        { label: 'Digital Wallet', url: '/wallet', icon: 'dollar-sign' }
      ];
    }

    // Default Personal / Buyer
    return [
      { label: 'Commodity Marketplace', url: '/marketplace', icon: 'shopping-cart' },
      { label: 'My Orders', url: '/orders', icon: 'shopping-bag' },
      { label: 'Digital Wallet', url: '/wallet', icon: 'dollar-sign' },
      { label: 'Help & Customer Care', url: '/support', icon: 'phone' }
    ];
  }

  private async queryExternalLlm(question: string, context: AuthContext, roleName: string): Promise<string | null> {
    const geminiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY;
    if (geminiKey) {
      try {
        const systemPrompt = `You are the Madox AI Platform Assistant for MAIP (Madox Agricultural Transaction and Intelligence Platform), created by Madox Consulting Ltd.
Key platform facts:
- Both Farmer and Buyer accounts are Personal accounts. Personal accounts cannot post stock on the community marketplace.
- Only verified Vendors and Organizations can post commodities and manage inventory.
- Farmers can click "Apply to Become a Vendor" in their sidebar to start TR3 verification.
- Minimum digital wallet funding is ₦500 via Bank Transfer, Sudo Africa Virtual Account, Card, or USSD. 4-digit PIN secures transfers.
- Farm verification records farm details, farmer photo, farm photo, and live GPS coordinates.
- All trade is protected by Madox Escrow, releasing funds only upon weighbridge scale intake and Proof of Delivery (ePOD).
- Official support email is Madoxconsult@gmail.com and hotline is +234 916 704 1994 (09167041994).
The user is signed in as ${roleName} (${context.user.firstName || 'User'}).
Provide a helpful, professional, concise, and accurate answer in Markdown format.`;

        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemPrompt}\n\nUser Question: ${question}` }]
              }
            ],
            generationConfig: {
              maxOutputTokens: 800,
              temperature: 0.4
            }
          })
        });

        if (res.ok) {
          const data = await res.json() as any;
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) return text.trim();
        }
      } catch (err) {
        console.warn('[Customer Support] External Gemini LLM call failed, falling back to built-in knowledge base:', err);
      }
    }

    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      try {
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openaiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages: [
              {
                role: 'system',
                content: `You are the Madox AI Platform Assistant for MAIP (Madox Agricultural Transaction and Intelligence Platform) by Madox Consulting Ltd. Both Farmer and Buyer are personal accounts; only verified Vendors/Orgs post commodities. Farmers have "Apply to Become a Vendor" with TR3 verification. Min wallet funding is ₦500. Support: Madoxconsult@gmail.com, +234 916 704 1994.`
              },
              { role: 'user', content: question }
            ],
            max_tokens: 800,
            temperature: 0.4
          })
        });

        if (res.ok) {
          const data = await res.json() as any;
          const text = data?.choices?.[0]?.message?.content;
          if (text) return text.trim();
        }
      } catch (err) {
        console.warn('[Customer Support] External OpenAI LLM call failed, falling back to built-in knowledge base:', err);
      }
    }

    return null;
  }
}
