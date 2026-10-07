/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Auth, Profile, and Role Dashboard Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements Sections 5, 6, 7, and 8 of the MATIP Specification.
 */

import type { RoleCode, KycTier, ParticipantType, OrgType, Party, Organization, OrganizationMember, Participant } from './entities.ts';

// ==========================================
// 6.6 ACCOUNT STATUS & AUTHENTICATION
// ==========================================
export type AccountStatus = 
  | 'UNVERIFIED'
  | 'PENDING_REVIEW'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'DISABLED'
  | 'LOCKED';

export type OnboardingStep =
  | 'VERIFICATION'
  | 'PROFILE'
  | 'ORGANIZATION'
  | 'COMPLETED';

export interface UserAccount {
  userId: string;
  email: string;
  phoneNumber: string;
  passwordHash: string;
  salt: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  country: string;
  state: string;
  city: string;
  partyId: string; // Links user directly to unified Party in core data layer
  personId?: string;
  participantId?: string;
  accountStatus: AccountStatus;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  termsAccepted?: boolean;
  termsAcceptedAt?: string;
  termsVersion?: string;
  onboardingStep?: OnboardingStep;
  onboardingCompleted?: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface RegisterInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  password: string;
  confirmPassword?: string;
  country: string;
  state: string;
  city: string;
  initialRole?: RoleCode;
  termsAccepted?: boolean;
  termsVersion?: string;
  invitationToken?: string;
}

export interface OrganizationInvitation {
  invitationId: string;
  organizationId: string;
  email: string;
  invitedRole: 'EXECUTIVE' | 'MANAGER' | 'FIELD_OFFICER' | 'MEMBER_FARMER';
  invitationToken: string;
  expiresAt: string;
  accepted: boolean;
  acceptedAt?: string;
  acceptedByUserId?: string;
  createdAt: string;
}

export interface OnboardingProfileInput {
  userId: string;
  participantType?: ParticipantType;
  primaryCommodities?: string[];
  operatingLgaOrDistrict?: string;
  preferredLanguage?: string;
}

export interface OnboardingOrganizationInput {
  userId: string;
  legalName: string;
  orgType: OrgType;
  registrationNumber?: string;
  taxIdentificationNumber?: string;
  country: string;
  stateProvince: string;
}

export interface AcceptInvitationInput {
  userId: string;
  invitationToken: string;
}

export interface OtpRecord {
  otpId: string;
  userId: string;
  channel: 'EMAIL' | 'PHONE';
  destination: string;
  code: string;
  expiresAt: string;
  attemptsRemaining: number;
  resendAvailableAt: string;
  verified: boolean;
  createdAt: string;
}

export interface PasswordResetRecord {
  resetToken: string;
  userId: string;
  expiresAt: string;
  used: boolean;
  usedAt?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface ForgotPasswordRequest {
  identifier: string;
  ipAddress?: string;
}

export interface ForgotPasswordResult {
  success: boolean;
  message: string;
  resetToken?: string;
  expiresAt?: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
  ipAddress?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword?: string;
  revokeOtherSessions?: boolean;
}

export interface SessionToken {
  token: string;
  userId: string;
  partyId: string;
  roles: RoleCode[];
  createdAt: string;
  lastActivityAt: string;
  expiresAt: string;
  rememberMe?: boolean;
  ipAddress?: string;
  userAgent?: string;
  isRevoked?: boolean;
}

export interface LoginInput {
  email: string;
  password: string;
  rememberMe?: boolean;
  ipAddress?: string;
  userAgent?: string;
}

export interface LoginResult {
  user: UserAccount;
  session: SessionToken;
  token: string;
  redirectUrl: string;
}

export interface AuthContext {
  user: UserAccount;
  party: Party;
  session: SessionToken;
  roles: RoleCode[];
  organization?: Organization;
  membership?: OrganizationMember;
  participant?: Participant;
}

// ==========================================
// 7. USER PROFILE TYPES
// ==========================================
export interface NotificationPreferences {
  smsAlerts: boolean;
  emailAlerts: boolean;
  inAppAlerts: boolean;
  marketPriceUpdates: boolean;
  transactionAlerts: boolean;
}

export interface OrganizationMembership {
  organizationId: string;
  organizationName: string;
  membershipRole: string;
  joinedDate: string;
}

export interface UserProfileView {
  userId: string;
  partyId: string;
  personalInfo: {
    firstName: string;
    middleName?: string;
    lastName: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    country: string;
    state: string;
    city: string;
    profilePhotoUrl?: string;
  };
  agriculturalIdentity: {
    kycTier: KycTier;
    registeredFarmsCount: number;
    totalHectares: number;
    activeCommodities: string[];
    financingReadinessScore?: number;
    riskCategory?: string;
  };
  organizationMemberships: OrganizationMembership[];
  roles: RoleCode[];
  accountStatus: AccountStatus;
  verificationStatus: {
    isEmailVerified: boolean;
    isPhoneVerified: boolean;
    kycVerified: boolean;
  };
  activitySummary: {
    lifetimeTicketsCount: number;
    lifetimeTransactionVolumeKg: number;
    lifetimeTurnoverValue: number;
    outstandingInputLoanBalance: number;
    currency: string;
  };
  notificationPreferences: NotificationPreferences;
  createdAt: string;
  lastLoginAt?: string;
}

export interface ProfileUpdateInput {
  city?: string;
  state?: string;
  profilePhotoUrl?: string;
  notificationPreferences?: Partial<NotificationPreferences>;
}

// ==========================================
// 8. USER DASHBOARD TYPES (15 PERSONAS)
// ==========================================
export type DashboardPersona = 
  | 'FARMER'
  | 'FIELD_OFFICER'
  | 'BUYER'
  | 'SUPPLIER'
  | 'WAREHOUSE'
  | 'PROCUREMENT'
  | 'LOGISTICS'
  | 'FINANCE'
  | 'CUSTOMER_CARE'
  | 'ORGANIZATION'
  | 'PROGRAMME'
  | 'MANAGEMENT_INTELLIGENCE'
  | 'INVESTOR'
  | 'ADMIN'
  | 'GENERAL';

export interface DashboardMetricCard {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: string;
  status?: 'success' | 'warning' | 'danger' | 'info';
}

export interface DashboardActionItem {
  actionId: string;
  label: string;
  description: string;
  targetUrl: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface RoleDashboardData {
  persona: DashboardPersona;
  greeting: string;
  userFullName: string;
  partyId: string;
  primaryRole: RoleCode | 'GENERAL';
  availableRoles: RoleCode[];
  metrics: DashboardMetricCard[];
  actionItems: DashboardActionItem[];
  recentActivity: Array<{
    id: string;
    description: string;
    timestamp: string;
    status: string;
  }>;
  alerts: Array<{
    id: string;
    type: string;
    message: string;
    severity: 'info' | 'warning' | 'danger';
  }>;
}
