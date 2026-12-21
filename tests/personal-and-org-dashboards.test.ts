import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  renderAppShell,
  PERSONAL_NAVIGATION_ITEMS,
  ORGANIZATION_NAVIGATION_ITEMS,
  VENDOR_NAVIGATION_ITEMS
} from '../src/ui/components/shell.ts';
import { renderBuyerDashboard, renderPersonalDashboard } from '../src/ui/views/buyer-views.ts';
import { renderOrganizationDashboard } from '../src/ui/views/org-project-views.ts';

describe('Personal Account and Organization Dashboard UI & Navigation Verification', () => {
  it('Personal Account Navigation Items: contains 7 items including Commodity Marketplace and Customer Support and excludes My Inputs', () => {
    assert.strictEqual(PERSONAL_NAVIGATION_ITEMS.length, 7, 'Personal sidebar must have 7 items');
    
    const labels = PERSONAL_NAVIGATION_ITEMS.map(i => i.label);
    assert.deepStrictEqual(labels, [
      'Commodity Marketplace',
      'Personal Account Dashboard',
      'Orders',
      'Transaction History',
      'Wallet',
      'Capital and Grant',
      'Customer Support'
    ]);

    // Verify "My Input" is NOT in personal navigation
    const hasMyInputs = PERSONAL_NAVIGATION_ITEMS.some(i => i.label.toLowerCase().includes('input'));
    assert.strictEqual(hasMyInputs, false, 'Personal Account sidebar must never include My Inputs');
  });

  it('Organization Navigation Items: matches Vendor Dashboard features including My Inputs, Farmers, and Customer Support', () => {
    assert.strictEqual(ORGANIZATION_NAVIGATION_ITEMS.length, 10, 'Organization sidebar must have 10 items');

    const ids = ORGANIZATION_NAVIGATION_ITEMS.map(i => i.id);
    assert.ok(ids.includes('marketplace'), 'Must have Commodity Marketplace');
    assert.ok(ids.includes('org_inputs'), 'Must have My Inputs');
    assert.ok(ids.includes('org_customer_orders'), 'Must have Customer Order');
    assert.ok(ids.includes('org_help_orders'), 'Must have Help Orders');
    assert.ok(ids.includes('org_subscription'), 'Must have Subscription');
    assert.ok(ids.includes('org_reports'), 'Must have Reports');
    assert.ok(ids.includes('wallet'), 'Must have Wallet');
    assert.ok(ids.includes('org_farmers'), 'Must have Farmers');
    assert.ok(ids.includes('financing'), 'Must have Capital & Grants');
    assert.ok(ids.includes('chat'), 'Must have Customer Support');
  });

  it('renderAppShell for Personal Account renders the allowed items on the sidebar including Commodity Marketplace', () => {
    const html = renderAppShell({
      title: 'Personal Workspace',
      activeNavId: 'personal_dashboard',
      user: {
        fullName: 'Aisha Bello',
        accountType: 'PERSONAL',
        roles: ['BUYER'] as any
      },
      content: '<div>Personal Content</div>'
    });

    // Check that all allowed items are in the sidebar
    assert.ok(html.includes('Personal Account Dashboard'), 'Sidebar must include Personal Account Dashboard');
    assert.ok(html.includes('Commodity Marketplace'), 'Sidebar must include Commodity Marketplace');
    assert.ok(html.includes('Orders'), 'Sidebar must include Orders');
    assert.ok(html.includes('Transaction History'), 'Sidebar must include Transaction History');
    assert.ok(html.includes('Wallet'), 'Sidebar must include Wallet');
    assert.ok(html.includes('Capital and Grant'), 'Sidebar must include Capital and Grant');

    // Check that vendor-specific "My Inputs" is absent from sidebar links
    assert.ok(!html.includes('data-vendor-nav="vendor_inputs"'), 'Personal sidebar must not have vendor_inputs');
    assert.ok(!html.includes('data-org-nav="org_inputs"'), 'Personal sidebar must not have org_inputs');
    assert.ok(html.includes('data-personal-nav="personal_dashboard"'), 'Personal sidebar links must have data-personal-nav');
    assert.ok(html.includes('Personal Account'), 'Footer role must show Personal Account');
  });

  it('renderAppShell for Organization Account renders organization navigation with My Inputs and Wallet', () => {
    const html = renderAppShell({
      title: 'Organization Workspace',
      activeNavId: 'org_inputs',
      user: {
        fullName: 'Green Agro Cooperative',
        accountType: 'ORGANIZATION',
        roles: ['ORGANIZATION_ADMIN'] as any
      },
      content: '<div>Org Content</div>'
    });

    assert.ok(html.includes('Commodity Marketplace'), 'Org sidebar must have Commodity Marketplace');
    assert.ok(html.includes('My Inputs'), 'Org sidebar must have My Inputs');
    assert.ok(html.includes('Customer Order'), 'Org sidebar must have Customer Order');
    assert.ok(html.includes('Help Orders'), 'Org sidebar must have Help Orders');
    assert.ok(html.includes('Subscription'), 'Org sidebar must have Subscription');
    assert.ok(html.includes('Reports'), 'Org sidebar must have Reports');
    assert.ok(html.includes('Wallet'), 'Org sidebar must have Wallet');
    assert.ok(html.includes('Farmers'), 'Org sidebar must have Farmers');
    assert.ok(html.includes('Capital &amp; Grants') || html.includes('Capital & Grants'), 'Org sidebar must have Capital & Grants');
    assert.ok(html.includes('Organization'), 'Footer role must show Organization');
  });

  it('renderPersonalDashboard renders modern tabbed layout with wallet transfer and PIN without My Inputs', () => {
    const mockData = {
      pendingOrdersCount: 2,
      completedOrdersCount: 5,
      totalSpent: 750000,
      recentOrders: [
        { orderId: 'ord_01', orderNumber: 'MDX-ORD-001', totalOrderValue: 250000, status: 'CONFIRMED' }
      ],
      availableListings: [
        { listingId: 'lst_01', commodityCode: 'MAIZE_WHITE', availableQuantityMt: 50, unitPrice: 420000 }
      ],
      wallet: {
        walletId: 'w_buyer_01',
        accountNumber: '3087654321',
        availableBalance: 1200000,
        currency: 'NGN'
      },
      walletLedger: [
        { entryId: 'ent_01', reference: 'REF-001', description: 'Wallet Deposit', type: 'CREDIT', amount: 1200000 }
      ],
      activeTab: 'dashboard'
    };

    const userContext = {
      fullName: 'Aisha Bello',
      accountType: 'PERSONAL',
      partyId: 'pty_buyer_01'
    };

    const html = renderPersonalDashboard(mockData, userContext);

    // Verify key tabs/panels
    assert.ok(html.includes('id="ptab_panel_dashboard"'), 'Must contain dashboard panel');
    assert.ok(html.includes('id="ptab_panel_orders"'), 'Must contain orders panel');
    assert.ok(html.includes('id="ptab_panel_transactions"'), 'Must contain transactions panel');
    assert.ok(html.includes('id="ptab_panel_wallet"'), 'Must contain wallet panel');

    // Verify wallet card features
    assert.ok(html.includes('3087654321'), 'Must display 10-digit account number');
    assert.ok(html.includes('copyWalletAccountNumber'), 'Must have Copy button function');
    assert.ok(html.includes('btn-buyer-fund-wallet'), 'Must have Fund Wallet button');
    assert.ok(html.includes('btn-buyer-withdraw'), 'Must have Withdraw button');
    assert.ok(html.includes('btn-buyer-transfer'), 'Must have Transfer button');
    assert.ok(html.includes('btn-buyer-pin'), 'Must have Security PIN button');

    // Verify Modals
    assert.ok(html.includes('id="buyer-transfer-modal"'), 'Must include Transfer Modal');
    assert.ok(html.includes('id="buyer-set-pin-modal"'), 'Must include Set PIN Modal');
    assert.ok(html.includes('lookupRecipientAccount()'), 'Must include recipient lookup script');
    assert.ok(html.includes('submitBuyerWalletTransfer'), 'Must include wallet transfer submission script');

    // Verify "My Inputs" upload feature is absent
    assert.ok(!html.includes('vtab_panel_inputs'), 'Personal account must not have vtab_panel_inputs');
    assert.ok(!html.includes('openNewListingModal'), 'Personal account must not have openNewListingModal');
  });

  it('renderOrganizationDashboard renders full vendor-level capabilities including My Inputs, Stock Upload, Orders, and Wallet', () => {
    const mockData = {
      displayName: 'Green Agri Hub Cooperative',
      legalName: 'Green Agri Hub Ltd',
      orgType: 'COOPERATIVE',
      stateProvince: 'Kaduna',
      city: 'Zaria',
      totalProjectBudget: 25000000,
      activeListingsCount: 3,
      recentListings: [
        { listingId: 'lst_org_01', listingType: 'COMMODITY', commodityCode: 'SOYBEANS', availableQuantityMt: 120, unitPrice: 580000, status: 'ACTIVE' }
      ],
      pendingOrdersCount: 1,
      inProgressOrdersCount: 2,
      completedOrdersCount: 8,
      totalSalesValue: 9400000,
      recentOrders: [
        { orderId: 'ord_org_01', orderNumber: 'MDX-ORG-ORD-01', totalOrderValue: 1200000, status: 'IN_FULFILMENT' }
      ],
      wallet: {
        walletId: 'w_org_01',
        accountNumber: '3099887766',
        availableBalance: 4500000,
        currency: 'NGN'
      },
      walletLedger: [
        { entryId: 'ent_org_01', reference: 'REF-ORG-01', description: 'Grain Sale Escrow Settlement', type: 'CREDIT', amount: 4500000 }
      ],
      enrolledFarmers: [
        { fullName: 'Musa Garba', phoneNumber: '+2348031112233', farmName: 'Musa Farm', primaryCrop: 'Soybeans', assignedHectares: 4.5, status: 'ACTIVE' }
      ],
      activeTab: 'inputs'
    };

    const userContext = {
      fullName: 'Green Agri Hub Admin',
      accountType: 'ORGANIZATION',
      partyId: 'pty_org_01'
    };

    const html = renderOrganizationDashboard(mockData, userContext);

    // Verify tabs
    assert.ok(html.includes('id="otab_panel_inputs"'), 'Must contain inputs panel');
    assert.ok(html.includes('id="otab_panel_customer-orders"'), 'Must contain customer-orders panel');
    assert.ok(html.includes('id="otab_panel_help-orders"'), 'Must contain help-orders panel');
    assert.ok(html.includes('id="otab_panel_subscription"'), 'Must contain subscription panel');
    assert.ok(html.includes('id="otab_panel_reports"'), 'Must contain reports panel');
    assert.ok(html.includes('id="otab_panel_wallet"'), 'Must contain wallet panel');
    assert.ok(html.includes('id="otab_panel_farmers"'), 'Must contain farmers panel');

    // Verify Organization stock uploading capability
    assert.ok(html.includes('openNewOrgListingModal()'), 'Organization must have right to upload commodity/stock');
    assert.ok(html.includes('id="org-new-listing-modal"'), 'Must have organization new listing modal');

    // Verify Wallet with 10-digit account number, transfer, and PIN
    assert.ok(html.includes('3099887766'), 'Must display 10-digit account number');
    assert.ok(html.includes('id="org-transfer-modal"'), 'Must include Transfer Modal');
    assert.ok(html.includes('id="org-set-pin-modal"'), 'Must include Set PIN Modal');
    assert.ok(html.includes('lookupOrgRecipientAccount()'), 'Must include recipient lookup script');
    assert.ok(html.includes('submitOrgWalletTransfer'), 'Must include transfer submission script');

    // Verify Farmer Outgrower enrollment
    assert.ok(html.includes('openOrgEnrollFarmerModal()'), 'Organization must be able to enroll farmers');
    assert.ok(html.includes('id="org-enroll-farmer-modal"'), 'Must have enroll farmer modal');
    assert.ok(html.includes('captureOrgFarmerGpsLocation()'), 'Must have GPS coordinates capture');
  });
});
