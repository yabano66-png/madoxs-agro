import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { VendorSupplierService } from '../src/services/vendor-supplier-service.ts';
import { renderAppShell } from '../src/ui/components/shell.ts';
import { renderBuyerDashboard } from '../src/ui/views/buyer-views.ts';
import { renderApplyVendorPage } from '../src/ui/views/apply-vendor-views.ts';

test('Farmer vs Buyer Personal Accounts, Login Credentials & TR3 Vendor Application Workflow', async (t) => {
  const repo = new MatipRepository();
  const authService = new AuthService(repo);
  const vendorService = new VendorSupplierService(repo);

  // 1. Seed Accounts
  const farmerReg = await authService.register({
    firstName: 'Ibrahim',
    lastName: 'Bello',
    email: 'farmer@madox.com',
    phoneNumber: '+2348011223344',
    password: 'FarmerPassword2026!',
    confirmPassword: 'FarmerPassword2026!',
    initialRole: 'FARMER',
    accountType: 'PERSONAL',
    termsAccepted: true
  }, { allowPrivileged: true });

  const buyerReg = await authService.register({
    firstName: 'Tunde',
    lastName: 'Bakare',
    email: 'buyer@madox.com',
    phoneNumber: '+2348022000006',
    password: 'RolePassword2026!',
    confirmPassword: 'RolePassword2026!',
    initialRole: 'BUYER',
    accountType: 'PERSONAL',
    termsAccepted: true
  }, { allowPrivileged: true });

  const vendorReg = await authService.register({
    firstName: 'Grace',
    lastName: 'Adeyemi',
    email: 'vendor@madox.com',
    phoneNumber: '+2348022000005',
    password: 'RolePassword2026!',
    confirmPassword: 'RolePassword2026!',
    initialRole: 'SUPPLIER',
    accountType: 'VENDOR',
    termsAccepted: true
  }, { allowPrivileged: true });

  // Activate accounts and verify identity
  const farmerUser = repo.getUser(farmerReg.user.userId)!;
  farmerUser.accountStatus = 'ACTIVE';
  farmerUser.accountType = 'PERSONAL';
  farmerUser.onboardingCompleted = true;
  farmerUser.identityVerification = { status: 'VERIFIED', verified: true, method: 'NIN', idNumber: '11223344556' };
  repo.saveUser(farmerUser);
  const farmerParty = repo.getParty(farmerReg.party.partyId)!;
  farmerParty.roles = ['FARMER', 'BUYER'];
  repo.saveParty(farmerParty);

  const buyerUser = repo.getUser(buyerReg.user.userId)!;
  buyerUser.accountStatus = 'ACTIVE';
  buyerUser.accountType = 'PERSONAL';
  buyerUser.onboardingCompleted = true;
  buyerUser.identityVerification = { status: 'VERIFIED', verified: true, method: 'NIN', idNumber: '99887766554' };
  repo.saveUser(buyerUser);

  const vendorUser = repo.getUser(vendorReg.user.userId)!;
  vendorUser.accountStatus = 'ACTIVE';
  vendorUser.accountType = 'VENDOR';
  vendorUser.onboardingCompleted = true;
  vendorUser.identityVerification = { status: 'VERIFIED', verified: true, method: 'NIN', idNumber: '55443322110' };
  repo.saveUser(vendorUser);

  await t.test('1. Farmer logs in and redirects to Commodity Marketplace, NOT Vendor Workspace', () => {
    const loginRes = authService.login('farmer@madox.com', 'FarmerPassword2026!');
    assert.ok(loginRes.token, 'Should receive session token');
    assert.equal(loginRes.redirectUrl, '/marketplace', 'Farmer must redirect to Commodity Marketplace');
    assert.notEqual(loginRes.redirectUrl, '/vendor-workspace', 'Farmer must NOT be routed to Vendor Workspace');
  });

  await t.test('2. Farmer cannot log in with retired fallback RolePassword2026!', () => {
    assert.throws(
      () => authService.login('farmer@madox.com', 'RolePassword2026!'),
      /Invalid email or password/,
      'Removed fallback credential must not authenticate a farmer'
    );
  });

  await t.test('3. Buyer logs in with registered RolePassword2026! and retired fallback BuyerPassword2026! is rejected', () => {
    const res1 = authService.login('buyer@madox.com', 'RolePassword2026!');
    assert.ok(res1.token);
    assert.equal(res1.redirectUrl, '/marketplace');

    assert.throws(
      () => authService.login('buyer@madox.com', 'BuyerPassword2026!'),
      /Invalid email or password/,
      'Removed buyer fallback credential must not authenticate'
    );
  });

  await t.test('4. Vendor logs in and redirects to Vendor Workspace', () => {
    const loginRes = authService.login('vendor@madox.com', 'RolePassword2026!');
    assert.ok(loginRes.token);
    assert.equal(loginRes.redirectUrl, '/vendor-workspace');
  });

  await t.test('5. Farmer cannot upload commodities or stocks because they are not a vendor', () => {
    const farmerContext = authService.getAuthContext(authService.login('farmer@madox.com', 'FarmerPassword2026!').token)!;

    assert.throws(() => {
      vendorService.createListing({
        commodityName: 'Kaduna Maize',
        commodityCode: 'MAIZE',
        quantity: 50,
        unitPrice: 400000
      }, farmerContext);
    }, /Access Denied: Only verified vendors and organizations/i, 'Farmer must be blocked from uploading stock');
  });

  await t.test('6. Farmer sidebar includes "Farmer Personal Account" and "Apply to Become a Vendor"', () => {
    const farmerContext = authService.getAuthContext(authService.login('farmer@madox.com', 'FarmerPassword2026!').token)!;
    const html = renderBuyerDashboard({}, {
      fullName: 'Ibrahim Bello',
      roles: farmerContext.roles,
      activeRole: 'FARMER',
      accountType: 'PERSONAL',
      identityVerification: farmerContext.user.identityVerification
    });

    assert.ok(html.includes('Farmer Personal Account'), 'Must render Farmer Personal Account in title and nav');
    assert.ok(html.includes('Apply to Become a Vendor'), 'Sidebar must include Apply to Become a Vendor button for farmer');
    assert.ok(html.includes('/apply-vendor'), 'Link must lead to /apply-vendor');
  });

  await t.test('7. Buyer sidebar includes "Buyer Personal Account" and does NOT include "Apply to Become a Vendor"', () => {
    const buyerContext = authService.getAuthContext(authService.login('buyer@madox.com', 'RolePassword2026!').token)!;
    const html = renderBuyerDashboard({}, {
      fullName: 'Tunde Bakare',
      roles: buyerContext.roles,
      activeRole: 'BUYER',
      accountType: 'PERSONAL',
      identityVerification: buyerContext.user.identityVerification
    });

    assert.ok(html.includes('Buyer Personal Account'), 'Must render Buyer Personal Account in title and nav');
    assert.ok(!html.includes('Apply to Become a Vendor'), 'Sidebar must NOT include Apply to Become a Vendor for buyer');
  });

  await t.test('8. Apply to Become a Vendor page renders Tier 3 (TR3) verification requirements', () => {
    const farmerContext = authService.getAuthContext(authService.login('farmer@madox.com', 'FarmerPassword2026!').token)!;
    const html = renderApplyVendorPage(farmerContext);

    assert.ok(html.includes('Apply to Become a Vendor'));
    assert.ok(html.includes('Tier 3 (TR3) Commercial Vendor & Supplier Verification'));
    assert.ok(html.includes('Biometric & Legal Identity Verification (Tier 3)'));
    assert.ok(html.includes('Commercial Enterprise & Supply Details'));
    assert.ok(html.includes('Commercial Settlement Bank Account'));
    assert.ok(html.includes('11-Digit NIN or BVN Number'));
  });
});
