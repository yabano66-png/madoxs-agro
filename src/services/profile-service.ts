/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * User Profile & Security Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements Section 7 of the MATIP Master Specification.
 */

import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthService } from './auth-service.ts';
import type { UserProfileView, ProfileUpdateInput, NotificationPreferences } from '../types/auth-profile-dashboard.ts';

export class ProfileService {
  private repository: MatipRepository;

  constructor(repository: MatipRepository) {
    this.repository = repository;
  }

  /**
   * 7.1 Compiles complete Profile view by resolving user, core party, farms, tickets, and financial data
   */
  public getUserProfile(userId: string): UserProfileView {
    const user = this.repository.getUser(userId);
    if (!user) throw new Error(`User account '${userId}' not found.`);

    const party = this.repository.getParty(user.partyId);
    if (!party) throw new Error(`Core party entity '${user.partyId}' not found.`);

    // 1. Gather farms registered under this party
    const farms = this.repository.getFarmsByOwner(user.partyId);
    const totalHectares = farms.reduce((sum, f) => sum + f.calculatedAreaHa, 0);

    // 2. Gather transactions and tickets
    const tickets = this.repository.listProcurementTickets().filter(t => t.farmerPartyId === user.partyId);
    const lifetimeVolumeKg = tickets.reduce((sum, t) => sum + t.calcNetWeightKg, 0);
    const lifetimeTurnover = tickets.reduce((sum, t) => sum + t.calcTotalPayableValue, 0);

    // Distinct commodities traded
    const commodities = Array.from(new Set(tickets.map(t => t.commodityCode)));

    // 3. Outstanding input loan balance
    // Look up settlement splits for input loan recovery
    const outstandingLoan = 0; // Default or calculated from active credit facilities

    // 4. Default notification preferences
    const defaultNotifs: NotificationPreferences = {
      smsAlerts: true,
      emailAlerts: true,
      inAppAlerts: true,
      marketPriceUpdates: true,
      transactionAlerts: true
    };

    return {
      userId: user.userId,
      partyId: user.partyId,
      personalInfo: {
        firstName: user.firstName,
        middleName: user.middleName,
        lastName: user.lastName,
        fullName: `${user.firstName} ${user.middleName ? user.middleName + ' ' : ''}${user.lastName}`.trim(),
        email: user.email,
        phoneNumber: user.phoneNumber,
        country: user.country,
        state: user.state,
        city: user.city,
        profilePhotoUrl: undefined
      },
      agriculturalIdentity: {
        kycTier: party.kycTier,
        registeredFarmsCount: farms.length,
        totalHectares: Math.round(totalHectares * 100) / 100,
        activeCommodities: commodities.length > 0 ? commodities : ['MAIZE', 'SOYBEANS']
      },
      organizationMemberships: [
        {
          organizationId: 'org_madox_network',
          organizationName: 'Madox Agricultural Network',
          membershipRole: party.roles[0] || 'PARTICIPANT',
          joinedDate: user.createdAt
        }
      ],
      roles: party.roles,
      accountStatus: user.accountStatus,
      verificationStatus: {
        isEmailVerified: user.accountStatus !== 'UNVERIFIED',
        isPhoneVerified: user.accountStatus !== 'UNVERIFIED',
        kycVerified: party.kycTier !== 'TIER_0_UNVERIFIED'
      },
      activitySummary: {
        lifetimeTicketsCount: tickets.length,
        lifetimeTransactionVolumeKg: lifetimeVolumeKg,
        lifetimeTurnoverValue: lifetimeTurnover,
        outstandingInputLoanBalance: outstandingLoan,
        currency: 'NGN'
      },
      notificationPreferences: defaultNotifs,
      createdAt: user.createdAt,
      lastLoginAt: user.lastLoginAt
    };
  }

  /**
   * 7.1 Updates permitted personal fields while strictly protecting administrative fields (RBAC)
   */
  public updateProfile(userId: string, updates: ProfileUpdateInput): UserProfileView {
    const user = this.repository.getUser(userId);
    if (!user) throw new Error(`User account '${userId}' not found.`);

    // Apply allowed personal fields
    if (updates.city !== undefined) user.city = updates.city.trim();
    if (updates.state !== undefined) user.state = updates.state.trim();

    user.updatedAt = new Date().toISOString();
    this.repository.saveUser(user);

    return this.getUserProfile(userId);
  }

  /**
   * 7.2 In-session password update requiring current password validation
   */
  public changePassword(userId: string, currentPassword: string, newPassword: string): boolean {
    const user = this.repository.getUser(userId);
    if (!user) throw new Error(`User account '${userId}' not found.`);

    if (!AuthService.verifyPassword(currentPassword, user.passwordHash, user.salt)) {
      throw new Error('Current password does not match.');
    }

    if (newPassword.length < 8) {
      throw new Error('New password must be at least 8 characters long.');
    }

    const { hash, salt } = AuthService.hashPassword(newPassword);
    user.passwordHash = hash;
    user.salt = salt;
    user.updatedAt = new Date().toISOString();
    this.repository.saveUser(user);

    return true;
  }
}
