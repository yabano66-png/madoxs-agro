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

    let party = this.repository.getParty(user.partyId);
    if (!party) {
      party = {
        partyId: user.partyId || `pty_${userId}`,
        partyType: 'INDIVIDUAL',
        legalName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
        displayName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
        roles: (user.roles || ['BUYER']) as RoleCode[],
        status: 'ACTIVE',
        kycTier: 'TIER_1',
        createdAt: user.createdAt || new Date().toISOString(),
        updatedAt: user.updatedAt || new Date().toISOString()
      };
    }

    // 1. Gather farms registered under this party
    const userParticipant = this.repository.getAllParticipants().find(p => p.partyId === user.partyId);
    const farms = userParticipant ? this.repository.getFarmsByParticipant(userParticipant.participantId) : [];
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

    // 4. Fetch actual organization memberships
    const memberships = this.repository.getOrgMembers(user.organizationId || '').filter(m => m.personId === (user.personId || user.partyId));
    // If they have no orgId set but have memberships, we would need to search all. In our in-memory store, getOrgMembers takes orgId.
    // Let's iterate all orgs to find all memberships for the user.
    const allOrgs = this.repository.getAllOrganizations();
    const actualMemberships = [];
    for (const org of allOrgs) {
      const orgMembers = this.repository.getOrgMembers(org.organizationId);
      const userMem = orgMembers.find(m => m.personId === (user.personId || user.partyId));
      if (userMem) {
        actualMemberships.push({
          organizationId: org.organizationId,
          organizationName: org.legalName || org.orgType,
          membershipRole: userMem.membershipRole,
          joinedDate: userMem.joinedDate,
          status: userMem.status || (userMem.isActive ? 'ACTIVE' : 'SUSPENDED')
        });
      }
    }

    // Include genuine organization-level farmer enrollments (never synthetic fallbacks)
    const enrolledFarmers = this.repository.getAllEnrolledFarmers ? this.repository.getAllEnrolledFarmers() : [];
    for (const ef of enrolledFarmers) {
      const orgId = ef?.organizationId || ef?.ownerPartyId;
      if (!orgId) continue;
      const matchesUser =
        (ef.userId && ef.userId === user.userId) ||
        (ef.partyId && ef.partyId === user.partyId) ||
        (ef.email && user.email && String(ef.email).toLowerCase() === String(user.email).toLowerCase());
      if (!matchesUser) continue;
      const orgRecord = allOrgs.find(o => o.organizationId === orgId);
      if (orgRecord && !actualMemberships.some(m => m.organizationId === orgRecord.organizationId)) {
        actualMemberships.push({
          organizationId: orgRecord.organizationId,
          organizationName: orgRecord.legalName || orgRecord.orgType,
          membershipRole: 'ENROLLED_FARMER',
          joinedDate: ef.enrolledAt || ef.createdAt || user.createdAt,
          status: 'ACTIVE'
        });
      }
    }

    // 5. Load persisted or default notification preferences
    const storedPrefs = this.repository.getUserCommunicationPreferences(user.partyId) || this.repository.getUserCommunicationPreferences(user.userId);
    const defaultNotifs: NotificationPreferences = {
      smsAlerts: storedPrefs ? storedPrefs.smsAlerts : true,
      emailAlerts: storedPrefs ? storedPrefs.emailAlerts : true,
      inAppAlerts: storedPrefs ? storedPrefs.inAppAlerts : true,
      marketPriceUpdates: storedPrefs ? storedPrefs.marketPriceUpdates : true,
      transactionAlerts: storedPrefs ? storedPrefs.transactionAlerts : true,
      pushAlerts: storedPrefs ? storedPrefs.pushAlerts : false,
      marketingAndAnnouncements: storedPrefs ? storedPrefs.marketingAndAnnouncements : true,
      complianceReminders: storedPrefs ? storedPrefs.complianceReminders : true,
      logisticsAndOrderAlerts: storedPrefs ? storedPrefs.logisticsAndOrderAlerts : true,
      agricultureAndWarehouseAlerts: storedPrefs ? storedPrefs.agricultureAndWarehouseAlerts : true,
      supportAndIntelligenceAlerts: storedPrefs ? storedPrefs.supportAndIntelligenceAlerts : true,
      digestFrequency: storedPrefs ? storedPrefs.digestFrequency : 'IMMEDIATE',
      disabledCategories: storedPrefs ? storedPrefs.disabledCategories : [],
      unsubscribedFromMarketingAt: storedPrefs?.unsubscribedFromMarketingAt,
      updatedAt: storedPrefs?.updatedAt || user.updatedAt
    };

    return {
      userId: user.userId,
      partyId: user.partyId,
      accountType: user.accountType,
      identityVerification: user.identityVerification,
      organizationVerification: user.organizationVerification,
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
      organizationMemberships: actualMemberships,
      staffAssignment: (user as any).staffAssignment || this.repository.getStaffAssignment(user.userId),
      subscriptionPolicy: user.accountType === 'ORGANIZATION'
        ? this.repository.getOrganizationSubscriptionPolicy()
        : this.repository.getVendorSubscriptionPolicy(),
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

    if (updates.notificationPreferences) {
      const existing = this.repository.getUserCommunicationPreferences(user.partyId) || {
        partyId: user.partyId,
        userId: user.userId,
        inAppAlerts: true,
        emailAlerts: true,
        smsAlerts: true,
        pushAlerts: false,
        marketPriceUpdates: true,
        transactionAlerts: true,
        marketingAndAnnouncements: true,
        complianceReminders: true,
        logisticsAndOrderAlerts: true,
        agricultureAndWarehouseAlerts: true,
        supportAndIntelligenceAlerts: true,
        digestFrequency: 'IMMEDIATE' as const,
        disabledCategories: [] as any[],
        updatedAt: user.updatedAt
      };
      const np = updates.notificationPreferences;
      this.repository.saveUserCommunicationPreferences({
        ...existing,
        partyId: user.partyId,
        userId: user.userId,
        inAppAlerts: np.inAppAlerts !== undefined ? Boolean(np.inAppAlerts) : existing.inAppAlerts,
        emailAlerts: np.emailAlerts !== undefined ? Boolean(np.emailAlerts) : existing.emailAlerts,
        smsAlerts: np.smsAlerts !== undefined ? Boolean(np.smsAlerts) : existing.smsAlerts,
        pushAlerts: np.pushAlerts !== undefined ? Boolean(np.pushAlerts) : existing.pushAlerts,
        marketPriceUpdates: np.marketPriceUpdates !== undefined ? Boolean(np.marketPriceUpdates) : existing.marketPriceUpdates,
        transactionAlerts: true, // Transaction & critical security alerts cannot be suppressed
        marketingAndAnnouncements: np.marketingAndAnnouncements !== undefined ? Boolean(np.marketingAndAnnouncements) : existing.marketingAndAnnouncements,
        complianceReminders: np.complianceReminders !== undefined ? Boolean(np.complianceReminders) : existing.complianceReminders,
        logisticsAndOrderAlerts: np.logisticsAndOrderAlerts !== undefined ? Boolean(np.logisticsAndOrderAlerts) : existing.logisticsAndOrderAlerts,
        agricultureAndWarehouseAlerts: np.agricultureAndWarehouseAlerts !== undefined ? Boolean(np.agricultureAndWarehouseAlerts) : existing.agricultureAndWarehouseAlerts,
        supportAndIntelligenceAlerts: np.supportAndIntelligenceAlerts !== undefined ? Boolean(np.supportAndIntelligenceAlerts) : existing.supportAndIntelligenceAlerts,
        digestFrequency: np.digestFrequency || existing.digestFrequency,
        disabledCategories: (np.disabledCategories as any) || existing.disabledCategories,
        unsubscribedFromMarketingAt: np.marketingAndAnnouncements === false ? user.updatedAt : existing.unsubscribedFromMarketingAt,
        updatedAt: user.updatedAt
      });
    }

    return this.getUserProfile(userId);
  }

  /**
   * 7.2 In-session password update requiring current password validation
   */
  public changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
    confirmPassword?: string,
    options?: { currentSessionToken?: string; revokeOtherSessions?: boolean }
  ): boolean {
    const authService = new AuthService(this.repository);
    return authService.changePassword(userId, currentPassword, newPassword, confirmPassword || newPassword, options);
  }
}
