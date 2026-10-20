import { describe, it } from 'node:test';
import assert from 'node:assert';
import { renderChooseLanguagePage, renderRegisterPage, renderVerifyIdentityPage, renderVerifyOrganizationPage, renderIdentityVerifiedPage, formatVerifiedDob } from '../src/ui/views/auth-views.ts';
import { renderProfilePage } from '../src/ui/views/profile-views.ts';
import { renderVendorDashboard } from '../src/ui/views/vendor-views.ts';
import { renderBuyerDashboard } from '../src/ui/views/buyer-views.ts';
import { renderOrganizationDashboard } from '../src/ui/views/org-project-views.ts';
import { TRANSLATION_DICTIONARY, SUPPORTED_LANGUAGES, t, getMadoxI18nScript } from '../src/ui/i18n.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { ProfileService } from '../src/services/profile-service.ts';
import { VendorSupplierService } from '../src/services/vendor-supplier-service.ts';
import { ParticipantService } from '../src/services/participant-service.ts';
import { FarmService } from '../src/services/farm-service.ts';
import { MarketplaceService } from '../src/services/marketplace-service.ts';
import { renderMarketplaceView } from '../src/ui/views/marketplace-views.ts';
import { MatipRepository } from '../src/database/in-memory-store.ts';

describe('Madox Multi-Language Engine, Account Types & Vendor Verification Flow', () => {
  it('should render the Choose Language page matching Madox design specifications', () => {
    const html = renderChooseLanguagePage({ userId: 'usr_test_123', accountType: 'VENDOR' });

    // Verify title and subtitle
    assert.ok(html.includes('Choose your language'), 'Must contain header "Choose your language"');
    assert.ok(
      html.includes("Pick the language you'd like to use across Madox. You can change it later."),
      'Must contain exact Madox subtitle'
    );

    // Verify all 4 required language cards
    assert.ok(html.includes('English'), 'Must include English');
    assert.ok(html.includes('Hausa'), 'Must include Hausa');
    assert.ok(html.includes('Yorùbá'), 'Must include Yorùbá');
    assert.ok(html.includes('Igbo'), 'Must include Igbo');

    // Verify native sub-labels
    assert.ok(html.includes('Yoruba'), 'Must include Yoruba native sub-label');

    // Verify Next button
    assert.ok(html.includes('Next'), 'Must include Next button');

    // Verify userId and accountType parameters
    assert.ok(html.includes('usr_test_123'), 'Must preserve and bind userId context');
    assert.ok(html.includes('VENDOR'), 'Must preserve and bind accountType context');

    // Verify Vendor routes to /verify-identity
    assert.ok(html.includes('/verify-identity'), 'Must route vendor to /verify-identity');
  });

  it('should have Account Type field with Personal Account, I am a Vendor, and Organization options on register page', () => {
    const regHtml = renderRegisterPage();
    assert.ok(regHtml.includes('Account Type'), 'Registration page must contain "Account Type" label');
    assert.ok(regHtml.includes('Personal Account'), 'Must contain "Personal Account" option');
    assert.ok(regHtml.includes('I am a Vendor'), 'Must contain "I am a Vendor" option');
    assert.ok(regHtml.includes('Organization'), 'Must contain "Organization" option');
    assert.ok(regHtml.includes('Continue'), 'Registration submit button should say Continue');
    assert.ok(regHtml.includes('/choose-language'), 'Registration success script must route to /choose-language');
  });

  it('should render the Verify Your Identity page matching reference screens', () => {
    const html = renderVerifyIdentityPage({ userId: 'usr_vendor_999' });

    // Header & Subtitle
    assert.ok(html.includes('Verify Your Identity'), 'Must contain "Verify Your Identity" heading');
    assert.ok(html.includes("Choose how you'd like to verify your identity. This helps keep everyone on the platform safe."), 'Must contain subtitle');

    // Method selection options
    assert.ok(html.includes('NIN Number'), 'Must contain NIN Number option');
    assert.ok(html.includes('BVN Number'), 'Must contain BVN Number option');
    assert.ok(html.includes('National Identification Number'), 'Must contain NIN subtext');
    assert.ok(html.includes('Bank Verification Number'), 'Must contain BVN subtext');

    // Progress bar and actions
    assert.ok(html.includes('Skip for now'), 'Must contain Skip for now action');
    assert.ok(html.includes('Back'), 'Must contain Back button');
    assert.ok(html.includes('Verify'), 'Must contain Verify button');

    // 11 digits requirement
    assert.ok(html.includes('11 digits'), 'Must indicate 11 digits requirement');
    assert.ok(html.includes('usr_vendor_999'), 'Must bind userId context');
  });

  it('should support all 4 languages with complete translations', () => {
    assert.strictEqual(SUPPORTED_LANGUAGES.length, 4);
    const codes = SUPPORTED_LANGUAGES.map(l => l.code);
    assert.deepStrictEqual(codes, ['en', 'ha', 'yo', 'ig']);

    // Check core translation keys across Hausa, Yoruba, and Igbo
    const testKeys = [
      'Choose your language',
      'Continue',
      'Account Type',
      'Personal Account',
      'I am a Vendor',
      'Organization',
      'Verify Your Identity',
      'NIN Number',
      'BVN Number',
      'Skip for now',
      'Dashboard'
    ];

    for (const lang of ['ha', 'yo', 'ig'] as const) {
      for (const key of testKeys) {
        const translated = t(key, lang);
        assert.ok(translated && translated !== key, `Key "${key}" must have translation for language "${lang}"`);
      }
    }
  });

  it('should record NIN/BVN identity verification and upgrade party KYC tier in AuthService', () => {
    const store = new MatipRepository();
    const authService = new AuthService(store as any);

    // Seed test vendor
    const now = new Date().toISOString();
    store.saveParty({
      partyId: 'pty_vendor_1',
      partyType: 'INDIVIDUAL',
      legalName: 'Musa Vendor',
      phoneNumber: '+2348031112233',
      email: 'musa.vendor@example.com',
      kycTier: 'TIER_1_BASIC_PHONE',
      roles: ['SUPPLIER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    });

    store.saveUser({
      userId: 'usr_vendor_test',
      email: 'musa.vendor@example.com',
      phoneNumber: '+2348031112233',
      passwordHash: 'hash',
      salt: 'salt',
      firstName: 'Musa',
      lastName: 'Vendor',
      country: 'Nigeria',
      state: 'Kaduna',
      city: 'Kaduna',
      partyId: 'pty_vendor_1',
      accountType: 'VENDOR',
      accountStatus: 'UNVERIFIED',
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdAt: now,
      updatedAt: now
    });

    // Verify with 11-digit NIN
    const res = authService.recordIdentityVerification('usr_vendor_test', {
      method: 'NIN',
      idNumber: '11757815689'
    });

    assert.strictEqual(res.success, true);
    assert.strictEqual(res.user.identityVerification?.status, 'VERIFIED');
    assert.strictEqual(res.user.identityVerification?.method, 'NIN');
    assert.strictEqual(res.user.identityVerification?.idNumber, '11757815689');

    // Party KYC tier upgraded
    const party = store.getParty('pty_vendor_1');
    assert.strictEqual(party?.kycTier, 'TIER_2_VERIFIED_ID');

    // Invalid digits rejected
    assert.throws(() => {
      authService.recordIdentityVerification('usr_vendor_test', {
        method: 'NIN',
        idNumber: '123' // Only 3 digits
      });
    }, /Invalid NIN number/);
  });

  it('should display Identity Verification Required alert on profile for unverified vendor and verified badge once verified', () => {
    const store = new MatipRepository();
    const profileService = new ProfileService(store as any);
    const authService = new AuthService(store as any);

    const now = new Date().toISOString();
    store.saveParty({
      partyId: 'pty_vendor_prof',
      partyType: 'INDIVIDUAL',
      legalName: 'Fatima Vendor',
      phoneNumber: '+2348039998877',
      email: 'fatima@vendor.com',
      kycTier: 'TIER_1_BASIC_PHONE',
      roles: ['SUPPLIER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    });

    store.saveUser({
      userId: 'usr_vendor_prof',
      email: 'fatima@vendor.com',
      phoneNumber: '+2348039998877',
      passwordHash: 'hash',
      salt: 'salt',
      firstName: 'Fatima',
      lastName: 'Vendor',
      country: 'Nigeria',
      state: 'Kano',
      city: 'Kano',
      partyId: 'pty_vendor_prof',
      accountType: 'VENDOR',
      accountStatus: 'ACTIVE',
      failedLoginAttempts: 0,
      lockedUntil: null,
      identityVerification: {
        method: 'NIN',
        idNumber: '',
        verified: false,
        verifiedAt: now,
        status: 'SKIPPED'
      },
      createdAt: now,
      updatedAt: now
    });

    // 1. Check unverified profile render
    const unverifiedProfile = profileService.getUserProfile('usr_vendor_prof');
    const unverifiedHtml = renderProfilePage(unverifiedProfile);

    assert.ok(unverifiedHtml.includes('Identity Verification Required (Vendor Account)'), 'Must contain vendor verification banner');
    assert.ok(unverifiedHtml.includes('As a vendor, you must verify your identity (NIN or BVN) before you are permitted to add farmers under you or add commodities to sell.'), 'Must explain vendor restrictions');
    assert.ok(unverifiedHtml.includes('Verify Identity (NIN / BVN)'), 'Must have verify button');
    assert.ok(unverifiedHtml.includes('profile-verify-modal'), 'Must contain verification modal');
    assert.ok(unverifiedHtml.includes('Unverified (NIN/BVN Required)'), 'KYC card must show unverified status');

    // 2. Perform verification
    authService.recordIdentityVerification('usr_vendor_prof', {
      method: 'NIN',
      idNumber: '11223344556'
    });

    // 3. Check verified profile render
    const verifiedProfile = profileService.getUserProfile('usr_vendor_prof');
    const verifiedHtml = renderProfilePage(verifiedProfile);

    assert.ok(verifiedHtml.includes('Identity Verified — Authorized Vendor'), 'Must contain verified badge title');
    assert.ok(verifiedHtml.includes('•••••••4556'), 'Must display masked ID number');
    assert.ok(verifiedHtml.includes('Authorized to manage farmers and sell commodities'), 'Must state authorized permissions');
    assert.ok(verifiedHtml.includes('NIN Verified'), 'Must indicate NIN Verified badge');
  });

  it('should display Identity Verification Pending banner on vendor dashboard and gate listing actions for unverified vendor', () => {
    // Unverified vendor context
    const unverifiedContext = {
      fullName: 'Fatima Vendor',
      roles: ['SUPPLIER'],
      partyId: 'pty_vendor_prof',
      userId: 'usr_vendor_prof',
      accountType: 'VENDOR',
      identityVerification: {
        method: 'NIN',
        idNumber: '',
        verified: false,
        verifiedAt: new Date().toISOString(),
        status: 'SKIPPED'
      }
    };

    const dashboardHtml = renderVendorDashboard({}, unverifiedContext);
    assert.ok(dashboardHtml.includes('Action Required: Identity Verification Pending'), 'Must display pending verification alert');
    assert.ok(dashboardHtml.includes('you must verify your NIN or BVN in your profile before adding commodities to sell or registering farmers under you'), 'Must display restriction text');
    assert.ok(dashboardHtml.includes('promptVendorVerification()'), 'Listing button must trigger verification prompt');
    assert.ok(dashboardHtml.includes('href="/profile"'), 'Must link to profile for verification');

    // Verified vendor context
    const verifiedContext = {
      fullName: 'Fatima Vendor',
      roles: ['SUPPLIER'],
      partyId: 'pty_vendor_prof',
      userId: 'usr_vendor_prof',
      accountType: 'VENDOR',
      identityVerification: {
        method: 'NIN',
        idNumber: '11223344556',
        verified: true,
        verifiedAt: new Date().toISOString(),
        status: 'VERIFIED'
      }
    };

    const verifiedDashboardHtml = renderVendorDashboard({}, verifiedContext);
    assert.ok(!verifiedDashboardHtml.includes('Action Required: Identity Verification Pending'), 'Must not display warning when verified');
    assert.ok(verifiedDashboardHtml.includes('openNewListingModal()'), 'Must allow opening listing modal directly when verified');
  });

  it('should block unverified vendor from creating commodity listings and registering farmers at service layer, but allow once verified', () => {
    const store = new MatipRepository();
    const authService = new AuthService(store as any);
    const vendorService = new VendorSupplierService(store as any);
    const participantService = new ParticipantService(store as any);
    const farmService = new FarmService(store as any);

    const now = new Date().toISOString();
    const vendorParty = {
      partyId: 'pty_vendor_gate',
      partyType: 'INDIVIDUAL' as const,
      legalName: 'Aliyu Vendor',
      phoneNumber: '+2348011223344',
      email: 'aliyu@vendor.com',
      kycTier: 'TIER_1_BASIC_PHONE' as const,
      roles: ['SUPPLIER' as const],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    store.saveParty(vendorParty);

    const vendorUser = {
      userId: 'usr_vendor_gate',
      email: 'aliyu@vendor.com',
      phoneNumber: '+2348011223344',
      passwordHash: 'hash',
      salt: 'salt',
      firstName: 'Aliyu',
      lastName: 'Vendor',
      country: 'Nigeria',
      state: 'Kaduna',
      city: 'Kaduna',
      partyId: 'pty_vendor_gate',
      accountType: 'VENDOR',
      accountStatus: 'ACTIVE' as const,
      failedLoginAttempts: 0,
      lockedUntil: null,
      identityVerification: {
        method: 'NIN' as const,
        idNumber: '',
        verified: false,
        verifiedAt: now,
        status: 'SKIPPED' as const
      },
      createdAt: now,
      updatedAt: now
    };
    store.saveUser(vendorUser);
    store.seedCommodityMaster();

    const session = {
      token: 'tok_test',
      userId: vendorUser.userId,
      partyId: vendorUser.partyId,
      roles: ['SUPPLIER' as const],
      createdAt: now,
      lastActivityAt: now,
      expiresAt: new Date(Date.now() + 3600000).toISOString()
    };

    const unverifiedContext = {
      user: vendorUser,
      party: vendorParty,
      session,
      roles: ['SUPPLIER' as const]
    };

    // 1. Block adding commodities to sell
    assert.throws(() => {
      vendorService.createListing({
        commodityCode: 'MAIZE',
        availableQuantityMt: 10,
        unitPrice: 500000,
        currency: 'NGN',
        stateProvince: 'Kaduna',
        listingType: 'COMMODITY' as any
      }, unverifiedContext as any);
    }, /Vendor identity verification required.*adding commodities/);

    // 2. Block adding farmers
    assert.throws(() => {
      participantService.registerParticipant(
        'org_01',
        {
          firstName: 'Ibrahim',
          lastName: 'Farmer',
          dateOfBirth: '1985-01-01',
          gender: 'MALE',
          primaryPhone: '+2348012345678',
          residentialAddress: 'Farm Village',
          lgaOrDistrict: 'Chikun',
          stateProvince: 'Kaduna',
          country: 'Nigeria'
        },
        {
          participantType: 'SMALLHOLDER_FARMER' as any,
          primaryOrganizationId: 'org_01',
          assignedFieldOfficerId: 'usr_fo_1'
        },
        unverifiedContext as any
      );
    }, /Vendor identity verification required.*adding farmers/);

    // 3. Block registering farms
    assert.throws(() => {
      farmService.registerFarm(
        'part_001',
        'org_01',
        {
          farmName: 'Aliyu Farm 1',
          stateProvince: 'Kaduna',
          country: 'Nigeria',
          calculatedAreaHa: 5,
          ownershipType: 'OWNED' as any,
          soilType: 'LOAM' as any,
          irrigationType: 'RAINFED' as any,
          boundaryPolygon: []
        },
        unverifiedContext as any
      );
    }, /Vendor identity verification required.*registering farms/);

    // 4. Now verify vendor identity
    authService.recordIdentityVerification(vendorUser.userId, {
      method: 'BVN',
      idNumber: '22334455667'
    });

    const updatedUser = store.getUser(vendorUser.userId)!;
    assert.strictEqual(updatedUser.identityVerification?.status, 'VERIFIED');
    assert.strictEqual(updatedUser.identityVerification?.verified, true);

    const verifiedContext = {
      user: updatedUser,
      party: store.getParty(updatedUser.partyId)!,
      session,
      roles: ['SUPPLIER' as const]
    };

    // 5. Creating commodity listing now succeeds!
    const listing = vendorService.createListing({
      commodityCode: 'MAIZE',
      availableQuantityMt: 10,
      unitPrice: 500000,
      currency: 'NGN',
      stateProvince: 'Kaduna',
      listingType: 'COMMODITY' as any
    }, verifiedContext as any);

    assert.ok(listing.listingId, 'Listing ID must be generated');
    assert.strictEqual(listing.commodityCode, 'MAIZE');
    assert.strictEqual(listing.status, 'ACTIVE');
  });

  it('should format date of birth to standard uppercase official identity format', () => {
    assert.strictEqual(formatVerifiedDob('14 MAY 1990'), '14 MAY 1990');
    assert.strictEqual(formatVerifiedDob('1994-11-20'), '20 NOV 1994');
    assert.strictEqual(formatVerifiedDob('1985-05-04'), '4 MAY 1985');
    assert.strictEqual(formatVerifiedDob(undefined), '14 MAY 1990');
    assert.strictEqual(formatVerifiedDob(''), '14 MAY 1990');
  });

  it('should render the Identity Verified screen with user dynamic real name and date of birth, matching mockup specifications', () => {
    const verifiedHtml = renderIdentityVerifiedPage({
      userId: 'usr_john_okafor',
      method: 'NIN',
      verifiedName: 'JOHN CHUKWU OKAFOR',
      dateOfBirth: '1992-06-15'
    });

    // 1. Progress pills: 4 active green, 2 inactive beige
    assert.ok(verifiedHtml.includes('mx-verified-pills'), 'Must contain top progress bar');
    assert.ok(verifiedHtml.includes('mx-verified-pill active'), 'Must have active green pills');
    assert.ok(verifiedHtml.includes('mx-verified-pill inactive'), 'Must have inactive beige pills');

    // 2. Mint checkmark badge
    assert.ok(verifiedHtml.includes('mx-verified-badge'), 'Must contain checkmark badge');

    // 3. Title & Subtitle
    assert.ok(verifiedHtml.includes('Identity Verified'), 'Must contain "Identity Verified" title');
    assert.ok(verifiedHtml.includes('Your NIN has been successfully verified.'), 'Must contain NIN verified subtitle');

    // 4. Card with Dynamic Real Name (NOT hardcoded Aminu Aliyu Abubakar)
    assert.ok(verifiedHtml.includes('Verified Name'), 'Must contain "Verified Name" label');
    assert.ok(verifiedHtml.includes('JOHN CHUKWU OKAFOR'), 'Must contain registered user real legal name in uppercase');
    assert.ok(!verifiedHtml.includes('AMINU ALIYU ABUBAKAR'), 'Must NOT contain hardcoded mockup name');

    // 5. Card with Date of Birth
    assert.ok(verifiedHtml.includes('Date of Birth'), 'Must contain "Date of Birth" label');
    assert.ok(verifiedHtml.includes('15 JUN 1992'), 'Must contain formatted date of birth');

    // 6. Done button redirecting to vendor account home page
    assert.ok(verifiedHtml.includes('Done'), 'Must contain "Done" button');
    assert.ok(verifiedHtml.includes('/vendor-workspace?userId=usr_john_okafor'), 'Must route user to vendor account home page');
  });

  it('should render Identity Verified with BVN method when BVN is chosen', () => {
    const bvnHtml = renderIdentityVerifiedPage({
      userId: 'usr_fatima_bello',
      method: 'BVN',
      verifiedName: 'FATIMA BELLO',
      dateOfBirth: '14 MAY 1990'
    });

    assert.ok(bvnHtml.includes('Your BVN has been successfully verified.'), 'Must show BVN in subtitle');
    assert.ok(bvnHtml.includes('FATIMA BELLO'), 'Must display user verified legal name');
    assert.ok(bvnHtml.includes('14 MAY 1990'), 'Must display verified date of birth');
    assert.ok(!bvnHtml.includes('AMINU ALIYU ABUBAKAR'), 'Must NOT contain mockup name');
  });

  it('should execute the complete Personal Account registration and verification flow and redirect Done to Personal Account home page (/buyer-workspace)', async () => {
    const store = new MatipRepository();
    const authService = new AuthService(store as any);
    const profileService = new ProfileService(store as any);

    // 1. Register as Personal Account
    const reg = await authService.register({
      firstName: 'Zainab',
      middleName: 'Hauwa',
      lastName: 'Abdullahi',
      dateOfBirth: '1995-09-21',
      email: 'zainab.abdullahi@example.com',
      phoneNumber: '+2348061239876',
      password: 'Password2026!',
      confirmPassword: 'Password2026!',
      country: 'Nigeria',
      state: 'Abuja',
      address: '12 Wuse II Crescent',
      accountType: 'PERSONAL'
    });

    assert.strictEqual(reg.user.accountType, 'PERSONAL');
    assert.deepStrictEqual(reg.party.roles, ['BUYER']);

    // 2. Choose Language page routes PERSONAL account to /verify-identity
    const langHtml = renderChooseLanguagePage({ userId: reg.user.userId, accountType: 'PERSONAL' });
    assert.ok(langHtml.includes("accType === 'VENDOR' || accType === 'PERSONAL'"), 'Language page must route PERSONAL account to /verify-identity');
    assert.ok(langHtml.includes('/verify-identity'), 'Must include /verify-identity target');

    // 3. Verify Identity page binds userId and PERSONAL accountType
    const verifyHtml = renderVerifyIdentityPage({ userId: reg.user.userId, accountType: 'PERSONAL' });
    assert.ok(verifyHtml.includes(reg.user.userId), 'Must bind userId');
    assert.ok(verifyHtml.includes('PERSONAL'), 'Must bind PERSONAL accountType');

    // 4. Record NIN identity verification for Personal Account
    const verifyRes = authService.recordIdentityVerification(reg.user.userId, {
      method: 'NIN',
      idNumber: '55667788990'
    });
    assert.strictEqual(verifyRes.success, true);
    assert.strictEqual(verifyRes.verifiedName, 'ZAINAB HAUWA ABDULLAHI');
    assert.strictEqual(verifyRes.dateOfBirth, '1995-09-21');
    assert.strictEqual(store.getParty(reg.party.partyId)?.kycTier, 'TIER_2_VERIFIED_ID');

    // 5. Identity Verified page renders user real name, DOB, and Done button linking to /buyer-workspace
    const confirmedHtml = renderIdentityVerifiedPage({
      userId: reg.user.userId,
      method: 'NIN',
      verifiedName: verifyRes.verifiedName,
      dateOfBirth: verifyRes.dateOfBirth,
      accountType: 'PERSONAL'
    });
    assert.ok(confirmedHtml.includes('ZAINAB HAUWA ABDULLAHI'), 'Must display Personal Account user real legal name');
    assert.ok(confirmedHtml.includes('21 SEP 1995'), 'Must display formatted date of birth');
    assert.ok(confirmedHtml.includes('Done'), 'Must display Done button');
    assert.ok(confirmedHtml.includes(`/buyer-workspace?userId=${reg.user.userId}`), 'Must route Personal Account to /buyer-workspace on Done');

    // 6. Profile page shows Personal Account verified status and Go to Buyer Workspace link
    const profileView = profileService.getUserProfile(reg.user.userId);
    const profileHtml = renderProfilePage(profileView);
    assert.ok(profileHtml.includes('Identity Verified — Personal Account'), 'Profile must display Personal Account verified banner');
    assert.ok(profileHtml.includes('/buyer-workspace'), 'Profile must link to Buyer Workspace');

    // 7. Buyer Workspace renders cleanly for verified Personal Account
    const buyerHtml = renderBuyerDashboard(
      { pendingOrdersCount: 0, completedOrdersCount: 0, totalSpent: 0, recentOrders: [], availableListings: [] },
      {
        fullName: 'Zainab Abdullahi',
        roles: ['BUYER'],
        partyId: reg.party.partyId,
        userId: reg.user.userId,
        accountType: 'PERSONAL',
        identityVerification: verifyRes.user.identityVerification
      }
    );
    assert.ok(buyerHtml.includes('Buyer / Customer Panel'), 'Must render Buyer / Customer Panel home page');
    assert.ok(!buyerHtml.includes('personal-unverified-alert'), 'Verified personal account must not see unverified warning');
  });

  it('should execute the complete Organization registration & verification flow (NIN/BVN -> CAC & TIN -> Identity Verified -> Organization Home Page)', async () => {
    const store = new MatipRepository();
    const authService = new AuthService(store as any);
    const profileService = new ProfileService(store as any);

    // 1. Register as Organization Account
    const reg = await authService.register({
      firstName: 'Ibrahim',
      middleName: 'Sani',
      lastName: 'Dantata',
      dateOfBirth: '1985-03-10',
      email: 'ibrahim@dantata-agro.org',
      phoneNumber: '+2348091112233',
      password: 'Password2026!',
      confirmPassword: 'Password2026!',
      country: 'Nigeria',
      state: 'Kano',
      address: '45 Bompai Industrial Area',
      accountType: 'ORGANIZATION'
    });

    assert.strictEqual(reg.user.accountType, 'ORGANIZATION');
    assert.ok(reg.party.roles.includes('COOPERATIVE'), 'Must assign COOPERATIVE role');
    assert.ok(reg.party.roles.includes('ORGANIZATION_ADMIN'), 'Must assign ORGANIZATION_ADMIN role');
    assert.ok(reg.user.organizationId, 'Must provision an Organization record for the user');

    // 2. Choose Language page routes ORGANIZATION account to /verify-identity
    const langHtml = renderChooseLanguagePage({ userId: reg.user.userId, accountType: 'ORGANIZATION' });
    assert.ok(langHtml.includes("accType === 'ORGANIZATION'"), 'Language page must route ORGANIZATION account to /verify-identity');

    // 3. Verify Identity page shows Step 1 of 2 for ORGANIZATION and redirects to /verify-organization after NIN/BVN
    const verifyIdentityHtml = renderVerifyIdentityPage({ userId: reg.user.userId, accountType: 'ORGANIZATION' });
    assert.ok(verifyIdentityHtml.includes('Step 1 of 2: Verify Representative Identity'), 'Must show Step 1 of 2 banner for Organization');
    assert.ok(verifyIdentityHtml.includes('/verify-organization'), 'Must redirect to /verify-organization after NIN/BVN verification');

    // 4. Record NIN identity verification for Organization representative
    const idVerifyRes = authService.recordIdentityVerification(reg.user.userId, {
      method: 'NIN',
      idNumber: '99887766554'
    });
    assert.strictEqual(idVerifyRes.success, true);
    assert.strictEqual(idVerifyRes.verifiedName, 'IBRAHIM SANI DANTATA');

    // 5. Render Verify Organization page (Step 2 of 2: CAC Registration Number & TIN Number)
    const verifyOrgHtml = renderVerifyOrganizationPage({
      userId: reg.user.userId,
      method: 'NIN',
      organizationName: 'Dantata Agro Cooperative Ltd'
    });
    assert.ok(verifyOrgHtml.includes('Verify Your Organization'), 'Must display Verify Your Organization header');
    assert.ok(verifyOrgHtml.includes('CAC Registration Number'), 'Must display CAC Registration Number input');
    assert.ok(verifyOrgHtml.includes('TIN (Tax Identification Number)'), 'Must display TIN Number input');
    assert.ok(verifyOrgHtml.includes('Step 1 Complete: Personal NIN Verified'), 'Must display Step 1 Complete pill');

    // 6. Submit CAC & TIN verification via AuthService
    const orgVerifyRes = authService.recordOrganizationVerification(reg.user.userId, {
      cacNumber: 'RC-1928374',
      tinNumber: '23456789-0001',
      organizationName: 'Dantata Agro Cooperative Ltd'
    });
    assert.strictEqual(orgVerifyRes.success, true);
    assert.strictEqual(orgVerifyRes.cacNumber, 'RC-1928374');
    assert.strictEqual(orgVerifyRes.tinNumber, '23456789-0001');
    assert.strictEqual(orgVerifyRes.organizationName, 'Dantata Agro Cooperative Ltd');
    assert.strictEqual(store.getParty(reg.party.partyId)?.kycTier, 'TIER_3_BIOMETRIC_LEGAL');

    // 7. Identity Verified page shows Representative Name, DOB, Organization Name, CAC Reg No., TIN Number, and Done -> /organizations
    const confirmedHtml = renderIdentityVerifiedPage({
      userId: reg.user.userId,
      method: 'NIN',
      verifiedName: idVerifyRes.verifiedName,
      dateOfBirth: idVerifyRes.dateOfBirth,
      accountType: 'ORGANIZATION',
      cacNumber: orgVerifyRes.cacNumber,
      tinNumber: orgVerifyRes.tinNumber,
      organizationName: orgVerifyRes.organizationName
    });
    assert.ok(confirmedHtml.includes('Identity Verified'), 'Must display Identity Verified title');
    assert.ok(confirmedHtml.includes('Your NIN and Organization (CAC &amp; TIN) have been successfully verified.'), 'Must display Organization & NIN verified subtitle');
    assert.ok(confirmedHtml.includes('IBRAHIM SANI DANTATA'), 'Must display verified representative name');
    assert.ok(confirmedHtml.includes('10 MAR 1985'), 'Must display formatted DOB');
    assert.ok(confirmedHtml.includes('DANTATA AGRO COOPERATIVE LTD'), 'Must display verified organization name');
    assert.ok(confirmedHtml.includes('RC-1928374'), 'Must display CAC Registration Number');
    assert.ok(confirmedHtml.includes('23456789-0001'), 'Must display TIN Number');
    assert.ok(confirmedHtml.includes(`/organizations?userId=${reg.user.userId}`), 'Done button must route to Organization home page (/organizations)');

    // 8. Profile & Organization Dashboard show CAC & TIN Verified status
    const profileView = profileService.getUserProfile(reg.user.userId);
    const profileHtml = renderProfilePage(profileView);
    assert.ok(profileHtml.includes('CAC (RC-1928374) & TIN Verified') || profileHtml.includes('RC-1928374'), 'Profile must display CAC & TIN Verified badge');

    const orgRecord = store.getOrganization(reg.user.organizationId!);
    const orgDashHtml = renderOrganizationDashboard(
      {
        ...orgRecord,
        displayName: orgRecord?.legalName,
        organizationVerification: orgVerifyRes.user.organizationVerification,
        identityVerification: orgVerifyRes.user.identityVerification
      },
      {
        fullName: 'Ibrahim Dantata',
        roles: ['COOPERATIVE', 'ORGANIZATION_ADMIN'],
        partyId: reg.party.partyId,
        userId: reg.user.userId,
        accountType: 'ORGANIZATION',
        organizationVerification: orgVerifyRes.user.organizationVerification,
        identityVerification: orgVerifyRes.user.identityVerification
      }
    );
    assert.ok(orgDashHtml.includes('Organization Verified — CAC &amp; TIN Active'), 'Organization dashboard must display verified CAC & TIN banner');
    assert.ok(orgDashHtml.includes('RC-1928374'), 'Organization dashboard must display CAC number');
    assert.ok(orgDashHtml.includes('23456789-0001'), 'Organization dashboard must display TIN number');
  });

  it('should keep user sessions persistently logged in across refreshes until explicit logout', async () => {
    const store = new MatipRepository();
    const authService = new AuthService(store as any);

    const reg = await authService.register({
      firstName: 'Musa',
      lastName: 'Yaradua',
      email: 'musa@persistent.com',
      phoneNumber: '+2348022223333',
      password: 'Password2026!',
      confirmPassword: 'Password2026!',
      country: 'Nigeria',
      state: 'Katsina',
      address: '10 GRA Road',
      accountType: 'PERSONAL'
    });

    const session = authService.createSessionForUser(reg.user.userId);
    assert.strictEqual(session.rememberMe, true, 'Session must default to rememberMe=true');

    // Simulate hours of inactivity (well past 30 minutes)
    const savedSession = store.getSession(session.token)!;
    savedSession.lastActiveAt = new Date(Date.now() - 5 * 3600 * 1000).toISOString();
    store.updateSession(savedSession);

    const validated = authService.validateSession(session.token);
    assert.ok(validated, 'Session must remain active across refreshes regardless of idle time');
    assert.strictEqual(validated?.userId, reg.user.userId);

    // Explicit logout must terminate the session
    authService.logout(session.token);
    const afterLogout = authService.validateSession(session.token);
    assert.ok(!afterLogout, 'Session must be terminated after explicit logout');
  });

  it('should render the streamlined Vendor sidebar and dashboard with Farmzy feature arrangement plus Global Search, Marketplace, and Capital & Grants, while keeping other role dashboards intact', () => {
    const vendorHtml = renderVendorDashboard(
      { recentListings: [], recentOrders: [] },
      {
        fullName: 'Aminu Aliyu Abubakar',
        roles: ['SUPPLIER'],
        activeRole: 'SUPPLIER',
        accountType: 'VENDOR',
        partyId: 'pty_aminu',
        userId: 'usr_aminu',
        identityVerification: {
          method: 'NIN',
          idNumber: '70123456789',
          verified: true,
          verifiedAt: new Date().toISOString(),
          status: 'VERIFIED'
        }
      }
    );

    // 1. Promotional listing fee waiver banner in sidebar
    assert.ok(vendorHtml.includes('Your listing fee is waived by a promotion until 1/13/2027. Your products are visible to buyers for free.'));

    // 2. Rearranged Vendor sidebar & dashboard features
    assert.ok(vendorHtml.includes('My Inputs'));
    assert.ok(vendorHtml.includes('Customer Order'));
    assert.ok(vendorHtml.includes('Help Orders'));
    assert.ok(vendorHtml.includes('Subscription'));
    assert.ok(vendorHtml.includes('Reports'));
    assert.ok(vendorHtml.includes('Wallet'));
    assert.ok(vendorHtml.includes('No inputs listed'));
    assert.ok(vendorHtml.includes('Add agricultural inputs for sale to farmers and buyers'));
    assert.ok(vendorHtml.includes('Add Input'));
    assert.ok(vendorHtml.includes('Stay on top of your orders'));

    // 3. Added Madox features in dashboard & sidebar
    assert.ok(vendorHtml.includes('Commodity Marketplace'));
    assert.ok(vendorHtml.includes('Capital &amp; Grants') || vendorHtml.includes('Capital & Grants'));
    assert.ok(vendorHtml.includes('href="/marketplace"'));
    assert.ok(vendorHtml.includes('href="/financing"'));

    // 4. Unrelated items, Main/Vendor Dashboard, Bills & Top-Up, and Global Search & Discovery must be removed/hidden from Vendor's sidebar
    const sidebarMatch = vendorHtml.match(/<nav class="mx-sidebar-nav">([\s\S]*?)<\/nav>/);
    assert.ok(sidebarMatch, 'Must render sidebar navigation container');
    const sidebarHtml = sidebarMatch![1];
    assert.ok(sidebarHtml.includes('Commodity Marketplace'), 'Vendor sidebar must start with Commodity Marketplace');
    assert.ok(sidebarHtml.includes('My Inputs'), 'Vendor sidebar must include My Inputs');
    assert.ok(sidebarHtml.includes('Customer Order'), 'Vendor sidebar must show Customer Order instead of Farmer Orders');
    assert.ok(!sidebarHtml.includes('Main Dashboard'), 'Vendor sidebar must hide Main Dashboard');
    assert.ok(!sidebarHtml.includes('Vendor Dashboard'), 'Vendor sidebar must hide Vendor Dashboard');
    assert.ok(!sidebarHtml.includes('Farmer Orders'), 'Vendor sidebar must not show Farmer Orders');
    assert.ok(!sidebarHtml.includes('Bills &amp; Top-Up') && !sidebarHtml.includes('Bills & Top-Up'), 'Vendor sidebar must not show Bills & Top-Up');
    assert.ok(!sidebarHtml.includes('Global Search &amp; Discovery') && !sidebarHtml.includes('Global Search & Discovery'), 'Vendor sidebar must hide Global Search & Discovery since it is in the top bar');
    assert.ok(sidebarHtml.indexOf('Commodity Marketplace') < sidebarHtml.indexOf('My Inputs'), 'Commodity Marketplace must be at the top before My Inputs');
    assert.ok(sidebarHtml.indexOf('My Inputs') < sidebarHtml.indexOf('Customer Order'), 'My Inputs must come before Customer Order');
    assert.ok(sidebarHtml.indexOf('Customer Order') < sidebarHtml.indexOf('Help Orders'), 'Customer Order must come before Help Orders');
    assert.ok(sidebarHtml.indexOf('Help Orders') < sidebarHtml.indexOf('Subscription'), 'Help Orders must come before Subscription');
    assert.ok(sidebarHtml.indexOf('Subscription') < sidebarHtml.indexOf('Reports'), 'Subscription must come before Reports');
    assert.ok(sidebarHtml.indexOf('Reports') < sidebarHtml.indexOf('Wallet'), 'Reports must come before Wallet');
    assert.ok(!sidebarHtml.includes('Farms & Polygons'), 'Vendor sidebar must not show Farms & Polygons');
    assert.ok(!sidebarHtml.includes('Crop Cycles & Yields'), 'Vendor sidebar must not show Crop Cycles & Yields');
    assert.ok(!sidebarHtml.includes('Warehouses & Silos'), 'Vendor sidebar must not show Warehouses & Silos');
    assert.ok(!sidebarHtml.includes('Physical Inventory'), 'Vendor sidebar must not show Physical Inventory');
    assert.ok(!sidebarHtml.includes('Quality & Grading'), 'Vendor sidebar must not show Quality & Grading');
    assert.ok(!sidebarHtml.includes('Logistics & Haulage'), 'Vendor sidebar must not show Logistics & Haulage');
    assert.ok(!sidebarHtml.includes('User & Role Governance'), 'Vendor sidebar must not show Admin links');

    // 5. Top header shows "Vendor Dashboard" (replacing Vendor Workplace) without duplicate headers or horizontal tab bar, and topbar search says "Global Search & Discovery"
    assert.ok(vendorHtml.includes('<h1 class="mx-page-title">Vendor Dashboard</h1>'), 'Must display Vendor Dashboard as the page title');
    assert.ok(!vendorHtml.includes('Vendor Workplace'), 'Must replace Vendor Workplace with Vendor Dashboard');
    assert.ok(!vendorHtml.includes('Supplier and Vendor Panel'), 'Must not show Supplier and Vendor Panel subtitle');
    assert.ok(!vendorHtml.includes('Supplier / Vendor Workspace'), 'Must not show duplicate Supplier / Vendor Workspace header');
    assert.ok(!vendorHtml.includes('vtab_btn_inputs'), 'Must not show horizontal in-dashboard tab buttons');
    assert.ok(!vendorHtml.includes('Search farmers, lots, waybills, weigh tickets...'), 'Must not show old search placeholder');
    assert.ok(vendorHtml.includes('placeholder="Global Search &amp; Discovery"') || vendorHtml.includes('placeholder="Global Search & Discovery"'), 'Topbar search must display Global Search & Discovery');
  });

  it('should render the Vendor Subscription page matching the reference specification and allow Super Admin to reduce or increase system markup, free promotion package, and subscription fee', () => {
    const store = new MatipRepository();
    const defaultPolicy = store.getVendorSubscriptionPolicy();

    // 1. Default values match reference screenshot
    assert.strictEqual(defaultPolicy.monthlyFeeNgn, 1000);
    assert.strictEqual(defaultPolicy.annualFeeNgn, 8400);
    assert.strictEqual(defaultPolicy.annualDiscountPercent, 30);
    assert.strictEqual(defaultPolicy.platformMarkupPercent, 5);
    assert.strictEqual(defaultPolicy.freePromotionEnabled, true);
    assert.strictEqual(defaultPolicy.freePromotionEndDate, '1/13/2027');
    assert.strictEqual(defaultPolicy.freePromotionDaysLeft, 88);
    assert.strictEqual(defaultPolicy.maxProductsPerVendor, 100);

    // 2. Render Vendor Subscription view for a standard Vendor
    const vendorSubHtml = renderVendorDashboard(
      { activeTab: 'subscription', subscriptionPolicy: defaultPolicy },
      {
        fullName: 'Aminu Aliyu Abubakar',
        roles: ['SUPPLIER'],
        activeRole: 'SUPPLIER',
        accountType: 'VENDOR',
        partyId: 'pty_aminu',
        userId: 'usr_aminu',
        identityVerification: { status: 'VERIFIED', verified: true }
      }
    );

    assert.ok(vendorSubHtml.includes('Vendor Subscription'), 'Must show Vendor Subscription header');
    assert.ok(vendorSubHtml.includes('Free listing (promotion)'), 'Must show Free listing (promotion) title');
    assert.ok(vendorSubHtml.includes('1/13/2027'), 'Must show promotion expiry date 1/13/2027');
    assert.ok(vendorSubHtml.includes('88'), 'Must show 88 days left');
    assert.ok(vendorSubHtml.includes('Monthly fee'), 'Must show Monthly fee box');
    assert.ok(vendorSubHtml.includes('₦1,000'), 'Must show ₦1,000 monthly fee');
    assert.ok(vendorSubHtml.includes('or ₦8,400 a year'), 'Must show or ₦8,400 a year');
    assert.ok(vendorSubHtml.includes('Platform markup'), 'Must show Platform markup box');
    assert.ok(vendorSubHtml.includes('5%'), 'Must show 5% platform markup');
    assert.ok(vendorSubHtml.includes('Expires'), 'Must show Expires box');
    assert.ok(vendorSubHtml.includes('The subscription fee is per vendor (not per product). You can list up to'), 'Must include per-vendor subscription fee rule');
    assert.ok(vendorSubHtml.includes('Paying for a year costs'), 'Must include annual discount rule');
    assert.ok(vendorSubHtml.includes('platform markup is added to your listed prices when shown to buyers'), 'Must include platform markup explanation');
    assert.ok(!vendorSubHtml.includes('super-admin-vendor-policy-panel'), 'Standard vendor must NOT see Super Admin governance form');

    // 3. Super Admin reduces/increases system markup, free promotion package, and subscription fee
    const updatedPolicy = store.updateVendorSubscriptionPolicy(
      {
        monthlyFeeNgn: 1500,
        annualDiscountPercent: 25,
        platformMarkupPercent: 7.5,
        freePromotionEnabled: true,
        freePromotionEndDate: '6/30/2027',
        freePromotionDaysLeft: 180,
        maxProductsPerVendor: 150
      },
      'usr_super_admin'
    );

    assert.strictEqual(updatedPolicy.monthlyFeeNgn, 1500);
    assert.strictEqual(updatedPolicy.annualDiscountPercent, 25);
    assert.strictEqual(updatedPolicy.annualFeeNgn, 13500); // 1500 * 12 * 0.75
    assert.strictEqual(updatedPolicy.platformMarkupPercent, 7.5);
    assert.strictEqual(updatedPolicy.freePromotionEndDate, '6/30/2027');
    assert.strictEqual(updatedPolicy.freePromotionDaysLeft, 180);
    assert.strictEqual(updatedPolicy.maxProductsPerVendor, 150);

    // 4. Vendor Subscription view immediately reflects the Super Admin's updated values
    const updatedVendorHtml = renderVendorDashboard(
      { activeTab: 'subscription', subscriptionPolicy: updatedPolicy },
      {
        fullName: 'Aminu Aliyu Abubakar',
        roles: ['SUPPLIER'],
        activeRole: 'SUPPLIER',
        accountType: 'VENDOR',
        partyId: 'pty_aminu',
        userId: 'usr_aminu',
        identityVerification: { status: 'VERIFIED', verified: true }
      }
    );
    assert.ok(updatedVendorHtml.includes('₦1,500'), 'Must display updated ₦1,500 monthly fee');
    assert.ok(updatedVendorHtml.includes('or ₦13,500 a year'), 'Must display updated ₦13,500 annual fee');
    assert.ok(updatedVendorHtml.includes('7.5%'), 'Must display updated 7.5% platform markup');
    assert.ok(updatedVendorHtml.includes('6/30/2027'), 'Must display updated promotion expiry date');
    assert.ok(updatedVendorHtml.includes('180'), 'Must display updated 180 days left');

    // 5. Super Admin sees the interactive governance controls
    const superAdminViewHtml = renderVendorDashboard(
      { activeTab: 'subscription', subscriptionPolicy: updatedPolicy },
      {
        fullName: 'System Administrator',
        roles: ['MADOX_ADMIN'],
        activeRole: 'MADOX_ADMIN',
        partyId: 'pty_admin',
        userId: 'usr_super_admin'
      }
    );
    assert.ok(superAdminViewHtml.includes('super-admin-vendor-policy-panel'), 'Super Admin must see the Vendor Subscription, Promotion & System Markup governance panel');
  });

  it('should render Vendor Wallet tab with Wallet Balance card, Fund Wallet, Withdraw, and Transaction History empty state', () => {
    const walletHtml = renderVendorDashboard(
      {
        activeTab: 'wallet',
        earningsSummary: {
          availableWalletBalance: 0,
          reservedWithdrawalAmount: 0,
          pendingSettlementAmount: 0
        },
        walletLedger: []
      },
      {
        fullName: 'Aminu Aliyu Abubakar',
        roles: ['SUPPLIER'],
        activeRole: 'SUPPLIER',
        accountType: 'VENDOR',
        partyId: 'pty_aminu',
        userId: 'usr_aminu',
        identityVerification: { status: 'VERIFIED', verified: true }
      }
    );

    assert.ok(walletHtml.includes('Wallet Balance'), 'Must display Wallet Balance label');
    assert.ok(walletHtml.includes('₦0'), 'Must display ₦0 wallet balance');
    assert.ok(walletHtml.includes('Deposits are free. A 1% fee is added on top of purchases and withdrawals'), 'Must display deposit and 1% fee notice');
    assert.ok(walletHtml.includes('Fund Wallet'), 'Must display Fund Wallet button');
    assert.ok(walletHtml.includes('Withdraw'), 'Must display Withdraw button');
    assert.ok(walletHtml.includes('TRANSACTION HISTORY'), 'Must display TRANSACTION HISTORY header');
    assert.ok(walletHtml.includes('No transactions yet'), 'Must display No transactions yet empty state title');
    assert.ok(walletHtml.includes('Your transaction history will appear here'), 'Must display Your transaction history will appear here subtitle');
    assert.ok(walletHtml.includes('Need help?'), 'Must display floating Need help? button');
  });

  it('should allow Vendors to access Commodity Marketplace without Access Denied and enroll Farmers with hectares, GPS, and farm picture', () => {
    const store = new MatipRepository();
    const vendorService = new VendorSupplierService(store as any);
    const marketplaceService = new MarketplaceService(store as any);
    const now = new Date().toISOString();

    store.saveParty({
      partyId: 'pty_vendor_mp',
      partyType: 'ORGANIZATION',
      legalName: 'Arewa Agro Suppliers',
      phoneNumber: '+2348091112233',
      email: 'arewa@vendor.ng',
      kycTier: 'TIER_2_BVN_NIN',
      roles: ['SUPPLIER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    });

    const verifiedVendorUser: any = {
      userId: 'usr_vendor_mp',
      email: 'arewa@vendor.ng',
      phoneNumber: '+2348091112233',
      passwordHash: 'hash',
      salt: 'salt',
      firstName: 'Musa',
      lastName: 'Bello',
      partyId: 'pty_vendor_mp',
      accountType: 'VENDOR',
      accountStatus: 'ACTIVE',
      identityVerification: {
        method: 'NIN',
        idNumber: '12345678901',
        verified: true,
        verifiedAt: now,
        status: 'VERIFIED'
      },
      createdAt: now,
      updatedAt: now
    };
    store.saveUser(verifiedVendorUser);

    const vendorAuthContext: any = {
      user: verifiedVendorUser,
      party: store.getParty('pty_vendor_mp'),
      roles: ['SUPPLIER'],
      session: { sessionId: 'sess_mp', token: 'tok_mp', userId: 'usr_vendor_mp', expiresAt: now, createdAt: now }
    };

    // 1. Vendor can list a commodity/agro-input and search Commodity Marketplace without Access Denied
    const createdListing = vendorService.createListing({
      commodityCode: 'NPK_15',
      listingType: 'INPUT',
      title: 'NPK 15-15-15 Fertilizer',
      availableQuantityMt: 40,
      minOrderQuantityMt: 2,
      unitPrice: 38000,
      currency: 'NGN',
      qualityGrade: 'GRADE_1',
      stateProvince: 'Kaduna'
    }, vendorAuthContext);
    assert.ok(createdListing.listingId, 'Vendor must be able to create listing');

    const listings = marketplaceService.searchListings(vendorAuthContext, {});
    assert.strictEqual(listings.length, 1, 'Vendor must be able to read marketplace listings without Access Denied');

    const mpHtml = renderMarketplaceView(
      { listings, cart: { items: [] }, filters: {}, commodities: store.getAllCommodities() },
      {
        fullName: 'Musa Bello',
        roles: ['SUPPLIER'],
        activeRole: 'SUPPLIER',
        accountType: 'VENDOR',
        partyId: 'pty_vendor_mp',
        userId: 'usr_vendor_mp',
        identityVerification: { status: 'VERIFIED', verified: true }
      }
    );
    assert.ok(mpHtml.includes('Commodity Marketplace'), 'Must render Commodity Marketplace header');
    assert.ok(!mpHtml.includes('undefined ('), 'Commodity dropdown must not render undefined commodity names');
    assert.ok(mpHtml.includes('+ List Input / Commodity'), 'Vendor must see + List Input / Commodity shortcut');
    assert.ok(mpHtml.includes('/vendor-workspace?tab=farmers'), 'Vendor sidebar must include Farmers link');

    // 2. Vendor can enroll a farmer with assigned hectares, GPS coordinates, and farm picture
    const enrolled = vendorService.enrollFarmer({
      firstName: 'Ibrahim',
      lastName: 'Danjuma',
      phoneNumber: '+2348023334455',
      gender: 'MALE',
      age: 36,
      ninNumber: '98765432109',
      stateProvince: 'Kaduna',
      lga: 'Zaria',
      villageWard: 'Samaru',
      farmName: 'Danjuma Block A',
      assignedHectares: 4.5,
      primaryCrop: 'Yellow Maize',
      latitude: 11.151234,
      longitude: 7.654321,
      farmPhotoName: 'danjuma_plot.jpg',
      farmPhotoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
    }, vendorAuthContext);

    assert.strictEqual(enrolled.fullName, 'Ibrahim Danjuma');
    assert.strictEqual(enrolled.assignedHectares, 4.5);
    assert.strictEqual(enrolled.latitude, 11.151234);
    assert.strictEqual(enrolled.longitude, 7.654321);

    const farmersTabHtml = renderVendorDashboard(
      {
        activeTab: 'farmers',
        enrolledFarmers: vendorService.getVendorFarmers(vendorAuthContext)
      },
      {
        fullName: 'Musa Bello',
        roles: ['SUPPLIER'],
        activeRole: 'SUPPLIER',
        accountType: 'VENDOR',
        partyId: 'pty_vendor_mp',
        userId: 'usr_vendor_mp',
        identityVerification: { status: 'VERIFIED', verified: true }
      }
    );

    assert.ok(farmersTabHtml.includes('Enrolled Farmers &amp; Farm Plots'), 'Must render Farmers tab heading');
    assert.ok(farmersTabHtml.includes('Ibrahim Danjuma'), 'Must display enrolled farmer name');
    assert.ok(farmersTabHtml.includes('4.50 Ha'), 'Must display assigned farm hectares');
    assert.ok(farmersTabHtml.includes('11.151234, 7.654321'), 'Must display captured GPS coordinates');
  });
});
