import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { SettlementReconciliationService } from '../src/services/settlement-reconciliation-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { renderWalletPage } from '../src/ui/views/wallet-views.ts';
import { renderVendorDashboard } from '../src/ui/views/vendor-views.ts';
import type { UserAccount, AuthContext } from '../src/types/auth-profile-dashboard.ts';
import type { Party } from '../src/types/entities.ts';

describe('MATIP Module — Wallet-to-Wallet Transfer System', () => {
  let repo: MatipRepository;
  let settlementService: SettlementReconciliationService;
  let authService: AuthService;

  // Test Parties & Users
  let userA: UserAccount;
  let userB: UserAccount;
  let userC: UserAccount;
  let partyA: Party;
  let partyB: Party;
  let partyC: Party;
  let contextA: AuthContext;
  let contextB: AuthContext;
  let contextAdmin: AuthContext;

  before(() => {
    repo = new MatipRepository();
    authService = new AuthService(repo as any);
    settlementService = new SettlementReconciliationService(repo as any);

    // Create Party & User A (Sender)
    partyA = {
      partyId: 'pty_sender_a',
      partyType: 'INDIVIDUAL',
      legalName: 'Musa Ibrahim',
      tradeName: 'Musa Agro Ventures',
      roles: ['SUPPLIER'],
      contactEmail: 'musa@example.com',
      contactPhone: '+2348011111111',
      countryCode: 'NG',
      stateProvince: 'Kano',
      kycTier: 'TIER_2',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(partyA);

    const pwdA = AuthService.hashPassword('Password123!');
    userA = {
      userId: 'usr_sender_a',
      partyId: partyA.partyId,
      username: 'musa_ibrahim',
      email: 'musa@example.com',
      phoneNumber: '+2348011111111',
      passwordHash: pwdA.hash,
      passwordSalt: pwdA.salt,
      firstName: 'Musa',
      lastName: 'Ibrahim',
      accountType: 'VENDOR',
      roles: ['SUPPLIER'],
      accountStatus: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(userA);

    // Create Party & User B (Recipient)
    partyB = {
      partyId: 'pty_recipient_b',
      partyType: 'INDIVIDUAL',
      legalName: 'Amina Bello',
      tradeName: 'Bello Farms',
      roles: ['BUYER'],
      contactEmail: 'amina@example.com',
      contactPhone: '+2348022222222',
      countryCode: 'NG',
      stateProvince: 'Kaduna',
      kycTier: 'TIER_2',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(partyB);

    const pwdB = AuthService.hashPassword('Password123!');
    userB = {
      userId: 'usr_recipient_b',
      partyId: partyB.partyId,
      username: 'amina_bello',
      email: 'amina@example.com',
      phoneNumber: '+2348022222222',
      passwordHash: pwdB.hash,
      passwordSalt: pwdB.salt,
      firstName: 'Amina',
      lastName: 'Bello',
      accountType: 'PERSONAL',
      roles: ['BUYER'],
      accountStatus: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(userB);

    // Create Party & User C (Frozen / Inactive User)
    partyC = {
      partyId: 'pty_frozen_c',
      partyType: 'INDIVIDUAL',
      legalName: 'Chidi Okonkwo',
      roles: ['SUPPLIER'],
      contactEmail: 'chidi@example.com',
      contactPhone: '+2348033333333',
      countryCode: 'NG',
      stateProvince: 'Enugu',
      kycTier: 'TIER_1',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveParty(partyC);

    const pwdC = AuthService.hashPassword('Password123!');
    userC = {
      userId: 'usr_frozen_c',
      partyId: partyC.partyId,
      username: 'chidi_okonkwo',
      email: 'chidi@example.com',
      phoneNumber: '+2348033333333',
      passwordHash: pwdC.hash,
      passwordSalt: pwdC.salt,
      firstName: 'Chidi',
      lastName: 'Okonkwo',
      accountType: 'VENDOR',
      roles: ['SUPPLIER'],
      accountStatus: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(userC);

    // Create Admin User
    const pwdAdmin = AuthService.hashPassword('Password123!');
    const adminUser: UserAccount = {
      userId: 'usr_madox_admin',
      partyId: 'pty_madox_admin',
      username: 'admin',
      email: 'admin@madox.com',
      phoneNumber: '+2348000000000',
      passwordHash: pwdAdmin.hash,
      passwordSalt: pwdAdmin.salt,
      firstName: 'Madox',
      lastName: 'Administrator',
      accountType: 'PERSONAL',
      roles: ['MADOX_ADMIN'],
      accountStatus: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    repo.saveUser(adminUser);

    contextA = {
      user: userA,
      roles: ['SUPPLIER'],
      activeRole: 'SUPPLIER',
      organization: null,
      accessibleProjects: []
    };

    contextB = {
      user: userB,
      roles: ['BUYER'],
      activeRole: 'BUYER',
      organization: null,
      accessibleProjects: []
    };

    contextAdmin = {
      user: adminUser,
      roles: ['MADOX_ADMIN'],
      activeRole: 'MADOX_ADMIN',
      organization: null,
      accessibleProjects: []
    };
  });

  // -------------------------------------------------------------
  // Scenario 1: Unique Wallet Account Number Generation & Storage
  // -------------------------------------------------------------
  it('Scenario 1: Should assign collision-free 10-digit account numbers starting with 30 linked to wallets', () => {
    const walletA = settlementService.getOrCreateAuthenticWallet(partyA.partyId, 'NGN');
    const walletB = settlementService.getOrCreateAuthenticWallet(partyB.partyId, 'NGN');
    const walletC = settlementService.getOrCreateAuthenticWallet(partyC.partyId, 'NGN');

    assert.ok(walletA.accountNumber, 'Wallet A must have an account number');
    assert.ok(walletB.accountNumber, 'Wallet B must have an account number');
    assert.ok(walletC.accountNumber, 'Wallet C must have an account number');

    assert.strictEqual(walletA.accountNumber.length, 10, 'Account number must be exactly 10 digits');
    assert.strictEqual(walletB.accountNumber.length, 10, 'Account number must be exactly 10 digits');
    assert.ok(walletA.accountNumber.startsWith('30'), 'Account number must start with 30');
    assert.ok(walletB.accountNumber.startsWith('30'), 'Account number must start with 30');

    assert.notStrictEqual(walletA.accountNumber, walletB.accountNumber, 'Account numbers must be unique');

    // Retrieve via account number lookup
    const foundWallet = repo.getWalletByAccountNumber(walletA.accountNumber);
    assert.ok(foundWallet, 'Repository must resolve wallet by account number');
    assert.strictEqual(foundWallet?.walletId, walletA.walletId);
    assert.strictEqual(foundWallet?.partyId, partyA.partyId);

    // Account number stays stable across repeated calls
    const walletARefetched = settlementService.getOrCreateAuthenticWallet(partyA.partyId, 'NGN');
    assert.strictEqual(walletARefetched.accountNumber, walletA.accountNumber, 'Account number must remain deterministic');
  });

  // -------------------------------------------------------------
  // Scenario 2: Transaction PIN Management & Verification
  // -------------------------------------------------------------
  it('Scenario 2: Should set, hash with PBKDF2, and securely verify transaction PIN', () => {
    // Check initial state: no PIN
    const hasPinInitial = settlementService.hasTransactionPin(userA.userId);
    assert.strictEqual(hasPinInitial, false, 'User A initially has no PIN');

    // Set PIN: valid 4-6 digits
    const setRes = settlementService.setTransactionPin(userA.userId, {
      pin: '4826',
      confirmPin: '4826',
      password: 'Password123!'
    });
    assert.strictEqual(setRes.hasPin, true);

    const hasPinAfter = settlementService.hasTransactionPin(userA.userId);
    assert.strictEqual(hasPinAfter, true);

    // Verify user object does NOT store plain-text PIN
    const updatedUser = repo.getUser(userA.userId);
    assert.ok(updatedUser?.transactionPinHash, 'Hash must exist');
    assert.ok(updatedUser?.transactionPinSalt, 'Salt must exist');
    assert.strictEqual((updatedUser as any).pin, undefined, 'Plain PIN must not exist on user');
    assert.notStrictEqual(updatedUser?.transactionPinHash, '4826', 'Hash must not equal plain PIN');

    // Verify PIN works
    assert.doesNotThrow(() => {
      settlementService.verifyTransactionPin(userA.userId, '4826');
    });

    // Mismatched confirmation fails
    assert.throws(() => {
      settlementService.setTransactionPin(userA.userId, {
        currentPin: '4826',
        pin: '1357',
        confirmPin: '2468'
      });
    }, /not match/i);

    // Invalid PIN format (letters or wrong length) fails
    assert.throws(() => {
      settlementService.setTransactionPin(userA.userId, {
        currentPin: '4826',
        pin: '12',
        confirmPin: '12'
      });
    }, /4 digits/i);

    // Set PIN for User B as well
    settlementService.setTransactionPin(userB.userId, {
      pin: '9012',
      confirmPin: '9012',
      password: 'Password123!'
    });
  });

  // -------------------------------------------------------------
  // Scenario 3: Recipient Lookup API (Privacy & Scoped Data)
  // -------------------------------------------------------------
  it('Scenario 3: Should look up recipient by account number and return verified name only (no balance, no email)', () => {
    const walletB = repo.getWalletByPartyId(partyB.partyId, 'NGN')!;

    const lookup = settlementService.lookupWalletRecipient(walletB.accountNumber!, contextA);
    assert.strictEqual(lookup.accountNumber, walletB.accountNumber);
    assert.strictEqual(lookup.verifiedAccountName, 'Amina Bello');
    assert.strictEqual(lookup.currency, 'NGN');

    // Verify sensitive data is omitted
    assert.strictEqual((lookup as any).balance, undefined, 'Balance must not be returned');
    assert.strictEqual((lookup as any).availableBalance, undefined, 'Available balance must not be returned');
    assert.strictEqual((lookup as any).email, undefined, 'Email must not be returned');
    assert.strictEqual((lookup as any).phoneNumber, undefined, 'Phone must not be returned');
  });

  // -------------------------------------------------------------
  // Scenario 4: Self-Transfers & Non-Existent Account Numbers Prohibited
  // -------------------------------------------------------------
  it('Scenario 4: Should prohibit lookup, preview, and transfer to sender\'s own wallet or non-existent account', () => {
    const walletA = repo.getWalletByPartyId(partyA.partyId, 'NGN')!;

    // Self-lookup
    assert.throws(() => {
      settlementService.lookupWalletRecipient(walletA.accountNumber!, contextA);
    }, /cannot transfer to your own wallet/i);

    // Non-existent lookup
    assert.throws(() => {
      settlementService.lookupWalletRecipient('3099999999', contextA);
    }, /no.*wallet.*found/i);

    // Invalid format lookup
    assert.throws(() => {
      settlementService.lookupWalletRecipient('12345', contextA);
    }, /10 digits/i);
  });

  // -------------------------------------------------------------
  // Scenario 5: Transfer Preview & Validation (Limits & Available Balance)
  // -------------------------------------------------------------
  it('Scenario 5: Should accurately calculate transfer preview and validate minimum/maximum limits', () => {
    const walletA = repo.getWalletByPartyId(partyA.partyId, 'NGN')!;
    const walletB = repo.getWalletByPartyId(partyB.partyId, 'NGN')!;

    // Fund Wallet A with 50,000 NGN
    settlementService.fundWallet(partyA.partyId, 50000, 'BANK_TRANSFER', 'fund_init_a');
    const fundedWalletA = repo.getWallet(walletA.walletId)!;
    assert.strictEqual(fundedWalletA.availableBalance, 50000);

    // Preview 5,000 NGN transfer
    const preview = settlementService.previewWalletTransfer({
      recipientAccountNumber: walletB.accountNumber!,
      amount: 5000,
      currency: 'NGN'
    }, contextA);

    assert.strictEqual(preview.amount, 5000);
    assert.strictEqual(preview.recipientAccountNumber, walletB.accountNumber);
    assert.strictEqual(preview.recipientName, 'Amina Bello');
    assert.strictEqual(preview.totalDeduction, 5000 + preview.feeAmount);
    assert.strictEqual(preview.availableBalanceAfter, 50000 - preview.totalDeduction);

    // Below minimum (NGN 100)
    assert.throws(() => {
      settlementService.previewWalletTransfer({
        recipientAccountNumber: walletB.accountNumber!,
        amount: 50,
        currency: 'NGN'
      }, contextA);
    }, /minimum transfer amount is ngn 100/i);

    // Above maximum (NGN 10,000,000)
    assert.throws(() => {
      settlementService.previewWalletTransfer({
        recipientAccountNumber: walletB.accountNumber!,
        amount: 15000000,
        currency: 'NGN'
      }, contextA);
    }, /maximum single transfer.*10,000,000/i);

    // Insufficient balance preview
    assert.throws(() => {
      settlementService.previewWalletTransfer({
        recipientAccountNumber: walletB.accountNumber!,
        amount: 60000,
        currency: 'NGN'
      }, contextA);
    }, /insufficient wallet balance/i);
  });

  // -------------------------------------------------------------
  // Scenario 6: Incorrect PIN & 5-Attempt Lockout
  // -------------------------------------------------------------
  it('Scenario 6: Should enforce PIN authentication and lock account for 15 minutes after 5 failed attempts', () => {
    const walletB = repo.getWalletByPartyId(partyB.partyId, 'NGN')!;

    // 4 failed attempts
    for (let i = 1; i <= 4; i++) {
      assert.throws(() => {
        settlementService.verifyTransactionPin(userA.userId, '0000');
      }, /incorrect transaction pin/i);
      const u = repo.getUser(userA.userId)!;
      assert.strictEqual(u.pinFailedAttempts, i);
    }

    // 5th failed attempt -> locked
    assert.throws(() => {
      settlementService.verifyTransactionPin(userA.userId, '0000');
    }, /locked for 15 minutes/i);

    // Even with the CORRECT PIN, transfer must be rejected while locked
    assert.throws(() => {
      settlementService.executeWalletTransfer({
        recipientAccountNumber: walletB.accountNumber!,
        amount: 1000,
        currency: 'NGN',
        transactionPin: '4826', // correct PIN!
        idempotencyKey: 'trf_lockout_test'
      }, contextA);
    }, /temporarily locked/i);

    // Administrative or internal unlock (reset counter for remaining tests)
    const u = repo.getUser(userA.userId)!;
    u.pinFailedAttempts = 0;
    u.pinLockedUntil = undefined;
    repo.saveUser(u);

    // Now correct PIN succeeds
    assert.doesNotThrow(() => {
      settlementService.verifyTransactionPin(userA.userId, '4826');
    });
  });

  // -------------------------------------------------------------
  // Scenario 7: Successful Wallet-to-Wallet Transfer Flow
  // -------------------------------------------------------------
  it('Scenario 7: Should execute atomic wallet transfer with integer kobo precision, balanced ledgers, and notifications', () => {
    const walletA = repo.getWalletByPartyId(partyA.partyId, 'NGN')!;
    const walletB = repo.getWalletByPartyId(partyB.partyId, 'NGN')!;

    const senderBalBefore = walletA.availableBalance;
    const recipientBalBefore = walletB.availableBalance;
    const transferAmount = 12500.50; // test decimal precision

    const result = settlementService.executeWalletTransfer({
      recipientAccountNumber: walletB.accountNumber!,
      amount: transferAmount,
      currency: 'NGN',
      narration: 'Payment for organic fertilizer',
      transactionPin: '4826',
      idempotencyKey: 'wtr_success_test_01'
    }, contextA);

    assert.strictEqual(result.status, 'COMPLETED');
    assert.ok(result.transferReference.startsWith('TRF-'), 'Reference must start with TRF-');
    assert.strictEqual(result.amount, transferAmount);
    assert.strictEqual(result.recipientName, 'Amina Bello');
    assert.strictEqual(result.recipientAccountNumber, walletB.accountNumber);

    // Verify Balances
    const walletAAfter = repo.getWallet(walletA.walletId)!;
    const walletBAfter = repo.getWallet(walletB.walletId)!;

    const expectedSenderBal = Number((senderBalBefore - (transferAmount + result.feeAmount)).toFixed(2));
    const expectedRecipientBal = Number((recipientBalBefore + transferAmount).toFixed(2));

    assert.strictEqual(walletAAfter.availableBalance, expectedSenderBal, 'Sender balance must match exact kobo arithmetic');
    assert.strictEqual(walletBAfter.availableBalance, expectedRecipientBal, 'Recipient balance must receive exact transferred amount');

    // Verify Ledger Entries
    const ledgerA = repo.getWalletLedger(walletA.walletId);
    const ledgerB = repo.getWalletLedger(walletB.walletId);

    const debitEntry = ledgerA.find((e: any) => e.reference === result.transferReference && e.direction === 'DEBIT');
    assert.ok(debitEntry, 'Sender ledger must contain DEBIT entry');
    assert.strictEqual(debitEntry.amount, transferAmount);
    assert.strictEqual(debitEntry.counterpartyAccountNumber, walletB.accountNumber);
    assert.strictEqual(debitEntry.counterpartyName, 'Amina Bello');

    const creditEntry = ledgerB.find((e: any) => e.reference === result.transferReference && e.direction === 'CREDIT');
    assert.ok(creditEntry, 'Recipient ledger must contain CREDIT entry');
    assert.strictEqual(creditEntry.amount, transferAmount);
    assert.strictEqual(creditEntry.counterpartyAccountNumber, walletA.accountNumber);
    assert.strictEqual(creditEntry.counterpartyName, 'Musa Ibrahim');

    // Verify System Financial Ledger (Balanced Debits === Credits)
    const platformLedger = repo.listFinancialLedgerEntries();
    const clearingDebits = platformLedger.filter((e: any) => e.transactionId === result.transferId && e.entryType === 'DEBIT');
    const clearingCredits = platformLedger.filter((e: any) => e.transactionId === result.transferId && e.entryType === 'CREDIT');

    const totalDebits = clearingDebits.reduce((sum: number, e: any) => sum + e.amount, 0);
    const totalCredits = clearingCredits.reduce((sum: number, e: any) => sum + e.amount, 0);
    assert.strictEqual(totalDebits, totalCredits, 'Clearing ledger debits must balance credits');

    // Verify Notifications
    const notifsA = repo.listNotifications(partyA.partyId);
    const notifsB = repo.listNotifications(partyB.partyId);

    const debitNotif = notifsA.find((n: any) => n.title.includes('Debit Alert') && n.message.includes(result.transferReference));
    assert.ok(debitNotif, 'Sender must receive Debit Alert notification');

    const creditNotif = notifsB.find((n: any) => n.title.includes('Credit Alert') && n.message.includes(result.transferReference));
    assert.ok(creditNotif, 'Recipient must receive Credit Alert notification');
  });

  // -------------------------------------------------------------
  // Scenario 8: Idempotency & Duplicate Prevention
  // -------------------------------------------------------------
  it('Scenario 8: Should return identical transfer record on duplicate submission without double debiting', () => {
    const walletA = repo.getWalletByPartyId(partyA.partyId, 'NGN')!;
    const walletB = repo.getWalletByPartyId(partyB.partyId, 'NGN')!;

    const balABefore = walletA.availableBalance;
    const balBBefore = walletB.availableBalance;

    // First call
    const firstCall = settlementService.executeWalletTransfer({
      recipientAccountNumber: walletB.accountNumber!,
      amount: 1000,
      currency: 'NGN',
      transactionPin: '4826',
      idempotencyKey: 'idempotent_key_dup_test'
    }, contextA);

    const balAAfterFirst = repo.getWallet(walletA.walletId)!.availableBalance;

    // Duplicate call with SAME idempotencyKey
    const dupCall = settlementService.executeWalletTransfer({
      recipientAccountNumber: walletB.accountNumber!,
      amount: 1000,
      currency: 'NGN',
      transactionPin: '4826',
      idempotencyKey: 'idempotent_key_dup_test'
    }, contextA);

    assert.strictEqual(dupCall.transferReference, firstCall.transferReference, 'Must return same transfer reference');
    assert.strictEqual(dupCall.transferId, firstCall.transferId, 'Must return same transfer ID');

    // Balance must NOT have decreased a second time
    const balAAfterDup = repo.getWallet(walletA.walletId)!.availableBalance;
    assert.strictEqual(balAAfterDup, balAAfterFirst, 'Balance must not be double debited on idempotent resubmission');
  });

  // -------------------------------------------------------------
  // Scenario 9: Frozen / Inactive Wallet Blocking
  // -------------------------------------------------------------
  it('Scenario 9: Should reject transfers to or from frozen or inactive wallets', () => {
    const walletC = settlementService.getOrCreateAuthenticWallet(partyC.partyId, 'NGN');
    walletC.isFrozen = true;
    repo.updateWallet(walletC);

    // Attempt transfer TO frozen wallet C
    assert.throws(() => {
      settlementService.executeWalletTransfer({
        recipientAccountNumber: walletC.accountNumber!,
        amount: 500,
        currency: 'NGN',
        transactionPin: '4826',
        idempotencyKey: 'trf_to_frozen_c'
      }, contextA);
    }, /recipient wallet is frozen or inactive/i);

    // Context for User C attempting to transfer FROM frozen wallet
    const contextC: AuthContext = {
      user: userC,
      roles: ['SUPPLIER'],
      activeRole: 'SUPPLIER',
      organization: null,
      accessibleProjects: []
    };
    settlementService.setTransactionPin(userC.userId, { pin: '7193', confirmPin: '7193', password: 'Password123!' });

    const walletB = repo.getWalletByPartyId(partyB.partyId, 'NGN')!;
    assert.throws(() => {
      settlementService.executeWalletTransfer({
        recipientAccountNumber: walletB.accountNumber!,
        amount: 200,
        currency: 'NGN',
        transactionPin: '7193',
        idempotencyKey: 'trf_from_frozen_c'
      }, contextC);
    }, /wallet is.*frozen/i);
  });

  // -------------------------------------------------------------
  // Scenario 10: Atomic Rollback on Failure
  // -------------------------------------------------------------
  it('Scenario 10: Should atomically rollback balances and omit ledger records if processing throws an unexpected error', () => {
    const walletA = repo.getWalletByPartyId(partyA.partyId, 'NGN')!;
    const balABefore = walletA.availableBalance;
    const ledgerCountBefore = repo.getWalletLedger(walletA.walletId).length;

    // Force error by passing invalid non-matching currency
    assert.throws(() => {
      settlementService.executeWalletTransfer({
        recipientAccountNumber: repo.getWalletByPartyId(partyB.partyId, 'NGN')!.accountNumber!,
        amount: 1000,
        currency: 'USD', // mismatched
        transactionPin: '4826',
        idempotencyKey: 'fail_currency_mismatch'
      }, contextA);
    }, /currency mismatch/i);

    // Balances and ledger must remain untouched
    const balAAfter = repo.getWallet(walletA.walletId)!.availableBalance;
    const ledgerCountAfter = repo.getWalletLedger(walletA.walletId).length;

    assert.strictEqual(balAAfter, balABefore, 'Sender balance must be unchanged on rollback');
    assert.strictEqual(ledgerCountAfter, ledgerCountBefore, 'No partial ledger entry should be written');
  });

  // -------------------------------------------------------------
  // Scenario 11: Controlled Administrative Reversal
  // -------------------------------------------------------------
  it('Scenario 11: Should allow authorized administrator to reverse transfer with compensating ledger and notifications', () => {
    const walletA = repo.getWalletByPartyId(partyA.partyId, 'NGN')!;
    const walletB = repo.getWalletByPartyId(partyB.partyId, 'NGN')!;

    // Perform a 3,000 NGN transfer to reverse
    const transfer = settlementService.executeWalletTransfer({
      recipientAccountNumber: walletB.accountNumber!,
      amount: 3000,
      currency: 'NGN',
      transactionPin: '4826',
      idempotencyKey: 'trf_to_be_reversed'
    }, contextA);

    const balABeforeRev = repo.getWallet(walletA.walletId)!.availableBalance;
    const balBBeforeRev = repo.getWallet(walletB.walletId)!.availableBalance;

    // Non-admin cannot reverse
    assert.throws(() => {
      settlementService.reverseWalletTransfer(transfer.transferId, 'Court order reversal', contextA);
    }, /administrators.*can reverse/i);

    // Admin reverses
    const revRecord = settlementService.reverseWalletTransfer(transfer.transferId, 'Erroneous transfer reversal approved by Admin', contextAdmin);
    assert.strictEqual(revRecord.status, 'REVERSED');
    assert.ok(revRecord.reversalReference);
    assert.ok(revRecord.reversedAt);

    // Balances restored
    const balAAfterRev = repo.getWallet(walletA.walletId)!.availableBalance;
    const balBAfterRev = repo.getWallet(walletB.walletId)!.availableBalance;

    assert.strictEqual(balAAfterRev, balABeforeRev + 3000, 'Sender must receive refund of principal');
    assert.strictEqual(balBAfterRev, balBBeforeRev - 3000, 'Recipient must be debited back');

    // Compensating ledgers exist
    const ledgerA = repo.getWalletLedger(walletA.walletId);
    const revA = ledgerA.find((e: any) => e.reference === revRecord.reversalReference);
    assert.ok(revA, 'Compensating credit must exist in sender ledger');

    // Double reversal prohibited
    assert.throws(() => {
      settlementService.reverseWalletTransfer(transfer.transferId, 'Repeat reversal', contextAdmin);
    }, /already been reversed/i);
  });

  // -------------------------------------------------------------
  // Scenario 12: UI Rendering Verification (Wallet & Vendor Views)
  // -------------------------------------------------------------
  it('Scenario 12: Should render 10-digit account number, transfer button, and transfer modal in both Wallet and Vendor views', () => {
    const walletA = repo.getWalletByPartyId(partyA.partyId, 'NGN')!;

    // 1. renderWalletPage
    const walletPageHtml = renderWalletPage({
      wallet: walletA,
      ledgerEntries: repo.getWalletLedger(walletA.walletId),
      earnings: null,
      withdrawals: [],
      approvedSettlements: [],
      user: {
        fullName: 'Musa Ibrahim',
        partyId: partyA.partyId,
        roles: ['SUPPLIER'],
        activeRole: 'SUPPLIER'
      }
    });

    assert.ok(walletPageHtml.includes(walletA.accountNumber!), 'Wallet page must render 10-digit account number');
    assert.ok(walletPageHtml.includes('copyWalletAccountNumber'), 'Wallet page must have Copy button');
    assert.ok(walletPageHtml.includes('Transfer Money'), 'Wallet page must have Transfer Money button');
    assert.ok(walletPageHtml.includes('transferWalletModal'), 'Wallet page must have transfer modal');
    assert.ok(walletPageHtml.includes('setPinModal'), 'Wallet page must have PIN modal');
    assert.ok(walletPageHtml.includes('submitWalletTransfer'), 'Wallet page must include submit transfer script');

    // 2. renderVendorDashboard (Wallet tab)
    const vendorDashboardHtml = renderVendorDashboard({
      activeTab: 'wallet',
      wallet: walletA,
      walletLedger: repo.getWalletLedger(walletA.walletId)
    }, {
      fullName: 'Musa Ibrahim',
      partyId: partyA.partyId,
      roles: ['SUPPLIER'],
      activeRole: 'SUPPLIER',
      accountType: 'VENDOR'
    });

    assert.ok(vendorDashboardHtml.includes(walletA.accountNumber!), 'Vendor dashboard must display wallet account number');
    assert.ok(vendorDashboardHtml.includes('btn-vendor-transfer'), 'Vendor dashboard must have Transfer button');
    assert.ok(vendorDashboardHtml.includes('btn-vendor-pin'), 'Vendor dashboard must have Security PIN button');
    assert.ok(vendorDashboardHtml.includes('vendor-transfer-modal'), 'Vendor dashboard must contain vendor transfer modal');
    assert.ok(vendorDashboardHtml.includes('vendor-set-pin-modal'), 'Vendor dashboard must contain vendor PIN modal');
    assert.ok(vendorDashboardHtml.includes('submitVendorWalletTransfer'), 'Vendor dashboard must include transfer script');
  });

  // -------------------------------------------------------------
  // Scenario 13: Concurrency & Lock Handling
  // -------------------------------------------------------------
  it('Scenario 13: Should safely serialize concurrent operations using runAtomicWalletOperation', async () => {
    const walletA = repo.getWalletByPartyId(partyA.partyId, 'NGN')!;
    const walletB = repo.getWalletByPartyId(partyB.partyId, 'NGN')!;

    settlementService.resetTransferRateLimits();
    const initialBalA = walletA.availableBalance;
    const iterations = 5;
    const transferEach = 100;

    // Run 5 simultaneous transfers
    const promises = Array.from({ length: iterations }).map((_, i) => {
      return Promise.resolve().then(() => {
        return settlementService.executeWalletTransfer({
          recipientAccountNumber: walletB.accountNumber!,
          amount: transferEach,
          currency: 'NGN',
          transactionPin: '4826',
          idempotencyKey: `concurrent_transfer_${i}_${Date.now()}`
        }, contextA);
      });
    });

    const results = await Promise.all(promises);
    assert.strictEqual(results.length, iterations);

    const finalWalletA = repo.getWallet(walletA.walletId)!;
    const totalExpectedDebit = iterations * transferEach;
    assert.strictEqual(
      finalWalletA.availableBalance,
      initialBalA - totalExpectedDebit,
      'Concurrent transfers must not suffer race conditions or dropped updates'
    );
  });
});
