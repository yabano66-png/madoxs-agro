/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Authentication, Security & OTP Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements Section 6 of the MATIP Master Specification.
 */

import crypto from 'node:crypto';
import { MatipRepository } from '../database/in-memory-store.ts';
import type { Party, RoleCode } from '../types/entities.ts';
import type {
  UserAccount,
  RegisterInput,
  OtpRecord,
  PasswordResetRecord,
  SessionToken,
  AccountStatus
} from '../types/auth-profile-dashboard.ts';

export interface OtpDeliveryProvider {
  sendOtp(destination: string, code: string, channel: 'EMAIL' | 'PHONE'): Promise<boolean>;
}

export class MockOtpDeliveryProvider implements OtpDeliveryProvider {
  public dispatchedOtps: Array<{ destination: string; code: string; channel: string }> = [];

  public async sendOtp(destination: string, code: string, channel: 'EMAIL' | 'PHONE'): Promise<boolean> {
    this.dispatchedOtps.push({ destination, code, channel });
    return true;
  }
}

export class AuthService {
  private repository: MatipRepository;
  private otpProvider: OtpDeliveryProvider;

  constructor(repository: MatipRepository, otpProvider?: OtpDeliveryProvider) {
    this.repository = repository;
    this.otpProvider = otpProvider || new MockOtpDeliveryProvider();
  }

  // ==========================================
  // PASSWORD HASHING (PBKDF2-SHA512)
  // ==========================================
  public static hashPassword(password: string): { hash: string; salt: string } {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return { hash, salt };
  }

  public static verifyPassword(password: string, hash: string, salt: string): boolean {
    const computed = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(computed, 'hex'));
  }

  // ==========================================
  // 6.2 REGISTRATION
  // ==========================================
  public async register(input: RegisterInput): Promise<{ user: UserAccount; party: Party; otpId: string }> {
    // 1. Validation of required fields
    if (!input.firstName?.trim() || !input.lastName?.trim()) {
      throw new Error('First name and last name are required.');
    }
    if (!input.email?.trim() || !input.email.includes('@')) {
      throw new Error('A valid email address is required.');
    }
    if (!input.phoneNumber?.trim()) {
      throw new Error('Phone number is required.');
    }
    if (!input.password || input.password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }
    if (!input.country?.trim() || !input.state?.trim() || !input.city?.trim()) {
      throw new Error('Country, State, and City are required.');
    }

    // 2. Duplicate checks
    const normalizedEmail = input.email.trim().toLowerCase();
    const normalizedPhone = input.phoneNumber.trim();

    if (this.repository.getUserByEmail(normalizedEmail)) {
      throw new Error(`An account with email '${normalizedEmail}' already exists.`);
    }
    if (this.repository.getUserByPhone(normalizedPhone)) {
      throw new Error(`An account with phone number '${normalizedPhone}' already exists.`);
    }

    // 3. Hash password
    const { hash, salt } = AuthService.hashPassword(input.password);

    // 4. Create unified Party record in core entity registry
    const partyId = `pty_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const role: RoleCode = input.initialRole || 'FARMER';
    const now = new Date().toISOString();

    const party: Party = {
      partyId,
      partyType: 'INDIVIDUAL',
      legalName: `${input.firstName} ${input.middleName ? input.middleName + ' ' : ''}${input.lastName}`.trim(),
      phoneNumber: normalizedPhone,
      email: normalizedEmail,
      kycTier: 'TIER_1_BASIC_PHONE',
      roles: [role],
      settlementAccount: {
        channel: 'MOBILE_MONEY',
        accountNumber: normalizedPhone,
        bankOrNetworkCode: 'DEFAULT_PROVIDER',
        accountName: `${input.firstName} ${input.lastName}`
      },
      createdAt: now,
      updatedAt: now
    };
    this.repository.saveParty(party);

    // 5. Create UserAccount
    const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const user: UserAccount = {
      userId,
      email: normalizedEmail,
      phoneNumber: normalizedPhone,
      passwordHash: hash,
      salt,
      firstName: input.firstName.trim(),
      middleName: input.middleName?.trim(),
      lastName: input.lastName.trim(),
      country: input.country.trim(),
      state: input.state.trim(),
      city: input.city.trim(),
      partyId,
      accountStatus: 'UNVERIFIED',
      failedLoginAttempts: 0,
      lockedUntil: null,
      createdAt: now,
      updatedAt: now
    };
    this.repository.saveUser(user);

    // 6. Generate and send initial OTP
    const otp = await this.generateAndDispatchOtp(user.userId, normalizedPhone, 'PHONE');

    return { user, party, otpId: otp.otpId };
  }

  // ==========================================
  // 6.3 OTP GENERATION & VERIFICATION
  // ==========================================
  public async generateAndDispatchOtp(
    userId: string,
    destination: string,
    channel: 'EMAIL' | 'PHONE'
  ): Promise<OtpRecord> {
    const code = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
    const now = Date.now();
    const expiresAt = new Date(now + 10 * 60 * 1000).toISOString(); // 10 minutes
    const resendAvailableAt = new Date(now + 60 * 1000).toISOString(); // 60 seconds cooldown

    const otpId = `otp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const otp: OtpRecord = {
      otpId,
      userId,
      channel,
      destination,
      code,
      expiresAt,
      attemptsRemaining: 5,
      resendAvailableAt,
      verified: false,
      createdAt: new Date().toISOString()
    };

    this.repository.saveOtp(otp);
    await this.otpProvider.sendOtp(destination, code, channel);
    return otp;
  }

  public async resendOtp(userId: string, channel?: 'EMAIL' | 'PHONE'): Promise<OtpRecord> {
    const user = this.repository.getUser(userId);
    if (!user) throw new Error(`User '${userId}' not found.`);

    const latest = this.repository.getLatestOtpForUser(userId);
    if (latest && new Date(latest.resendAvailableAt).getTime() > Date.now()) {
      const waitSeconds = Math.ceil((new Date(latest.resendAvailableAt).getTime() - Date.now()) / 1000);
      throw new Error(`Please wait ${waitSeconds} seconds before requesting a new OTP.`);
    }

    const preferredChannel = channel || (latest ? latest.channel : 'PHONE');
    const destination = preferredChannel === 'EMAIL' ? user.email : user.phoneNumber;

    return this.generateAndDispatchOtp(userId, destination, preferredChannel);
  }

  public verifyOtp(userId: string, code: string): { success: boolean; session: SessionToken } {
    const user = this.repository.getUser(userId);
    if (!user) throw new Error(`User '${userId}' not found.`);

    const otp = this.repository.getLatestOtpForUser(userId);
    if (!otp) throw new Error('No active OTP found. Please request a new code.');

    if (otp.verified) {
      throw new Error('This OTP code has already been verified.');
    }

    if (new Date(otp.expiresAt).getTime() < Date.now()) {
      throw new Error('OTP code has expired. Please request a new code.');
    }

    if (otp.attemptsRemaining <= 0) {
      throw new Error('Maximum verification attempts exceeded. Please request a new code.');
    }

    if (otp.code !== code.trim()) {
      otp.attemptsRemaining -= 1;
      this.repository.saveOtp(otp);
      throw new Error(`Invalid verification code. ${otp.attemptsRemaining} attempts remaining.`);
    }

    // Success
    otp.verified = true;
    this.repository.saveOtp(otp);

    // Update account status to ACTIVE
    if (user.accountStatus === 'UNVERIFIED') {
      user.accountStatus = 'ACTIVE';
      user.updatedAt = new Date().toISOString();
      this.repository.saveUser(user);
    }

    // Resolve party roles
    const party = this.repository.getParty(user.partyId);
    const roles: RoleCode[] = party ? party.roles : ['FARMER'];

    // Issue Session Token
    const session = this.createSession(user.userId, user.partyId, roles);
    return { success: true, session };
  }

  // ==========================================
  // 6.4 LOGIN WITH RATE LIMITING & LOCKOUT
  // ==========================================
  public login(email: string, password: string): { user: UserAccount; session: SessionToken } {
    const user = this.repository.getUserByEmail(email.trim().toLowerCase());
    if (!user) {
      throw new Error('Invalid email or password.');
    }

    // Check account status
    if (user.accountStatus === 'SUSPENDED') {
      throw new Error('Your account has been suspended. Please contact customer support.');
    }
    if (user.accountStatus === 'DISABLED') {
      throw new Error('Your account is deactivated.');
    }
    if (user.accountStatus === 'LOCKED') {
      if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
        const remainingMinutes = Math.ceil((new Date(user.lockedUntil).getTime() - Date.now()) / (60 * 1000));
        throw new Error(`Account is locked due to too many failed attempts. Try again in ${remainingMinutes} minutes.`);
      } else {
        // Lock expired
        user.accountStatus = 'ACTIVE';
        user.failedLoginAttempts = 0;
        user.lockedUntil = null;
      }
    }

    // Verify Password
    const passwordValid = AuthService.verifyPassword(password, user.passwordHash, user.salt);
    if (!passwordValid) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) {
        user.accountStatus = 'LOCKED';
        user.lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins lock
        this.repository.saveUser(user);
        throw new Error('Too many failed attempts. Account locked for 15 minutes.');
      }
      this.repository.saveUser(user);
      const remaining = 5 - user.failedLoginAttempts;
      throw new Error(`Invalid email or password. ${remaining} attempts remaining before account lockout.`);
    }

    // Success: Reset failed attempts
    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    user.lastLoginAt = new Date().toISOString();
    this.repository.saveUser(user);

    const party = this.repository.getParty(user.partyId);
    const roles: RoleCode[] = party ? party.roles : ['FARMER'];

    const session = this.createSession(user.userId, user.partyId, roles);
    return { user, session };
  }

  // ==========================================
  // 6.5 FORGOT PASSWORD & RESET
  // ==========================================
  public requestPasswordReset(emailOrPhone: string): { resetToken: string; expiresAt: string } {
    let user = this.repository.getUserByEmail(emailOrPhone.trim().toLowerCase());
    if (!user) {
      user = this.repository.getUserByPhone(emailOrPhone.trim());
    }
    if (!user) {
      throw new Error('No account found matching the provided email or phone number.');
    }

    const resetToken = `rst_${crypto.randomBytes(24).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 mins

    const record: PasswordResetRecord = {
      resetToken,
      userId: user.userId,
      expiresAt,
      used: false,
      createdAt: new Date().toISOString()
    };
    this.repository.savePasswordReset(record);

    return { resetToken, expiresAt };
  }

  public resetPassword(token: string, newPassword: string, confirmPassword: string): boolean {
    if (newPassword !== confirmPassword) {
      throw new Error('New password and confirmation do not match.');
    }
    if (newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const record = this.repository.getPasswordReset(token);
    if (!record || record.used) {
      throw new Error('Invalid or already used password reset token.');
    }

    if (new Date(record.expiresAt).getTime() < Date.now()) {
      throw new Error('Password reset token has expired. Please request a new link.');
    }

    const user = this.repository.getUser(record.userId);
    if (!user) {
      throw new Error('Associated user account not found.');
    }

    // Hash new password
    const { hash, salt } = AuthService.hashPassword(newPassword);
    user.passwordHash = hash;
    user.salt = salt;
    user.updatedAt = new Date().toISOString();
    this.repository.saveUser(user);

    // Mark token used
    record.used = true;
    this.repository.savePasswordReset(record);

    // Invalidate all existing sessions for security
    this.repository.deleteAllSessionsForUser(user.userId);

    return true;
  }

  // ==========================================
  // 6.6 ADMINISTRATIVE ACCOUNT STATUS GOVERNANCE
  // ==========================================
  public updateAccountStatus(adminPartyId: string, targetUserId: string, newStatus: AccountStatus): UserAccount {
    const adminParty = this.repository.getParty(adminPartyId);
    if (!adminParty || !adminParty.roles.includes('MADOX_ADMIN')) {
      throw new Error('Unauthorized: Only authorized administrators can update account status.');
    }

    const user = this.repository.getUser(targetUserId);
    if (!user) throw new Error(`Target user '${targetUserId}' not found.`);

    user.accountStatus = newStatus;
    if (newStatus !== 'LOCKED') {
      user.lockedUntil = null;
      user.failedLoginAttempts = 0;
    }
    user.updatedAt = new Date().toISOString();
    return this.repository.saveUser(user);
  }

  // ==========================================
  // SESSION HELPERS
  // ==========================================
  private createSession(userId: string, partyId: string, roles: RoleCode[]): SessionToken {
    const token = `sess_${crypto.randomBytes(32).toString('hex')}`;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days

    const session: SessionToken = {
      token,
      userId,
      partyId,
      roles,
      expiresAt
    };
    return this.repository.saveSession(session);
  }

  public validateSession(token: string): SessionToken | undefined {
    return this.repository.getSession(token);
  }

  public logout(token: string): boolean {
    this.repository.deleteSession(token);
    return true;
  }
}
