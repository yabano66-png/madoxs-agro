import { strict as assert } from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { renderLoginPage, renderRegisterPage } from '../src/ui/views/auth-views.ts';

async function runTests() {
  console.log('--- Starting Madoxs Agro Google OAuth Tests ---');

  // Test 1: Health endpoint check
  console.log('1. Checking Server Health...');
  const healthRes = await fetch('http://localhost:3000/api/v1/health');
  assert.equal(healthRes.status, 200, 'Health endpoint should return 200');
  const healthData = await healthRes.json();
  assert.equal(healthData.status, 'UP', 'Health status should be UP');
  console.log('   ✓ Health check passed:', healthData.status);

  // Test 2: Unconfigured Google OAuth initiation
  console.log('2. Checking Unconfigured Google OAuth redirect...');
  const initRes = await fetch('http://localhost:3000/api/v1/auth/google/initiate?mode=signin', { redirect: 'manual' });
  assert.equal(initRes.status, 302, 'Initiate should return 302 redirect');
  const location = initRes.headers.get('location') || '';
  assert.ok(location.includes('error=google_oauth_unconfigured'), 'Redirect should specify unconfigured error: ' + location);
  console.log('   ✓ Properly redirects to login with error parameter:', location);

  // Test 3: UI Views check (Zero fake Gmail selectors, preserved buttons)
  console.log('3. Validating Auth UI Pages (Zero fake account selector, preserved buttons)...');
  const loginHtml = renderLoginPage();
  assert.ok(loginHtml.includes('Continue with Google'), 'Login page must have Continue with Google button');
  assert.ok(!loginHtml.includes('farmer.danladi@gmail.com'), 'Must not have fake farmer.danladi@gmail.com');
  assert.ok(!loginHtml.includes('tunde.bakare@gmail.com'), 'Must not have fake tunde.bakare@gmail.com');
  assert.ok(loginHtml.includes('startGoogleOAuth'), 'Login page must hook button to startGoogleOAuth');

  const regHtml = renderRegisterPage();
  assert.ok(regHtml.includes('Sign up with Google'), 'Register page must have Sign up with Google button');
  assert.ok(!regHtml.includes('farmer.danladi@gmail.com'), 'Must not have fake farmer.danladi@gmail.com');
  assert.ok(regHtml.includes('startGoogleOAuth'), 'Register page must hook button to startGoogleOAuth');
  console.log('   ✓ Auth pages contain genuine buttons and zero fake account mockups');

  // Test 4: AuthService authenticateWithGoogleOAuth Unit & Integration Tests
  console.log('4. Testing AuthService Google OAuth Account Management...');
  const repo = new MatipRepository();
  const authService = new AuthService(repo);

  // 4a. Create a brand new Google user
  const googleSub1 = 'google-sub-unique-10001';
  const newResult = await authService.authenticateWithGoogleOAuth({
    sub: googleSub1,
    email: 'real.farmer.test@example.com',
    emailVerified: true,
    firstName: 'Hassan',
    lastName: 'Mohammed',
    picture: 'https://lh3.googleusercontent.com/a/avatar123',
    accountType: 'VENDOR',
    role: 'FARMER'
  });

  assert.equal(newResult.success, true, 'Registration with Google identity should succeed');
  assert.ok(newResult.session?.token, 'Session token should be generated');
  assert.equal(newResult.user?.googleId, googleSub1, 'Google stable ID should match');
  assert.equal(newResult.user?.authProvider, 'GOOGLE', 'Auth provider should be GOOGLE');
  assert.equal(newResult.user?.email, 'real.farmer.test@example.com');
  assert.equal(newResult.redirectUrl, '/vendor-workspace', 'Vendor should be redirected to vendor workspace');

  // Verify wallet creation
  const userWallet = repo.getWalletByPartyId(newResult.user!.partyId);
  assert.ok(userWallet, 'New Google user should automatically have a primary wallet provisioned');
  assert.ok(userWallet.accountNumber, 'Wallet must have a 10-digit account number assigned');
  console.log('   ✓ Successfully registered new Google user with wallet account:', userWallet.accountNumber);

  // 4b. Lookup and Sign In existing Google user
  const signinResult = await authService.authenticateWithGoogleOAuth({
    sub: googleSub1,
    email: 'real.farmer.test@example.com'
  });
  assert.equal(signinResult.success, true);
  assert.equal(signinResult.user?.userId, newResult.user?.userId, 'Existing Google user should resolve to the same account ID');
  console.log('   ✓ Successfully signed in existing Google account by sub identifier');

  // 4c. Safe account linking for existing email account
  // First, register a local user with email 'existing.buyer@example.com'
  const localReg = await authService.register({
    email: 'existing.buyer@example.com',
    password: 'SecurePassword123!',
    firstName: 'Amina',
    lastName: 'Aliyu',
    phoneNumber: '+2348011223344',
    address: '12 Kano Way',
    country: 'Nigeria',
    state: 'Kano',
    termsAccepted: true,
    accountType: 'PERSONAL',
    roles: ['BUYER']
  });
  assert.ok(localReg.user?.userId, 'Local registration should succeed');
  const localUserId = localReg.user?.userId;

  // Now, authenticate via Google with matching email
  const googleSub2 = 'google-sub-unique-20002';
  const linkResult = await authService.authenticateWithGoogleOAuth({
    sub: googleSub2,
    email: 'existing.buyer@example.com',
    emailVerified: true,
    firstName: 'Amina',
    lastName: 'Aliyu',
    picture: 'https://lh3.googleusercontent.com/a/buyer_pic'
  });

  assert.equal(linkResult.success, true);
  assert.equal(linkResult.user?.userId, localUserId, 'Google login with matching verified email should safely link to existing account');
  assert.equal(linkResult.user?.googleId, googleSub2, 'googleId should now be populated');
  assert.equal(linkResult.redirectUrl, '/marketplace', 'Personal account should redirect to commodity marketplace');
  console.log('   ✓ Safely linked Google identity to existing email account');

  // 4d. Uniqueness test: attempting to link a used googleSub to another email should fail
  const duplicateSubAttempt = await authService.authenticateWithGoogleOAuth({
    sub: googleSub1,
    email: 'another.email@example.com',
    emailVerified: true
  });
  assert.equal(duplicateSubAttempt.user?.userId, newResult.user?.userId, 'Sub should never attach to multiple distinct accounts');
  console.log('   ✓ Verified Google identity sub uniqueness across user accounts');

  console.log('\n--- All Google OAuth Integration Tests Passed Successfully! ---');
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
