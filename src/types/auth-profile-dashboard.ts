/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Auth, Profile, and Role Dashboard Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements Sections 5, 6, 7, and 8 of the MATIP Specification.
 */

import type { RoleCode, KycTier, ParticipantType, OrgType, Party, Organization, OrganizationMember, Participant, Project, ProjectMember } from './entities.ts';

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
  dateOfBirth?: string;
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
  accountType?: 'PERSONAL' | 'VENDOR' | 'ORGANIZATION' | 'FARMER' | string;
  organizationId?: string;
  googleId?: string; // Stable Google OpenID Connect 'sub' identifier
  googleProfilePicture?: string;
  authProvider?: 'LOCAL' | 'GOOGLE';
  walletAccountNumber?: string;
  transactionPinHash?: string;
  transactionPinSalt?: string;
  pinFailedAttempts?: number;
  pinLockedUntil?: string | null;
  pinUpdatedAt?: string;
  identityVerification?: {
    method: 'NIN' | 'BVN';
    idNumber: string;
    verifiedName?: string;
    dateOfBirth?: string;
    verified: boolean;
    verifiedAt: string;
    status: 'PENDING' | 'VERIFIED' | 'SKIPPED';
  };
  organizationVerification?: {
    cacNumber: string;
    tinNumber: string;
    organizationName?: string;
    verified: boolean;
    verifiedAt: string;
    status: 'PENDING' | 'VERIFIED' | 'SKIPPED';
  };
  staffAssignment?: StaffAssignment;
}

export interface StaffAssignment {
  staffId: string;
  role: RoleCode;
  roleTitle: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  department?: string;
  assignedByUserId: string;
  assignedAt: string;
  updatedAt: string;
  permissions?: string[];
  notes?: string;
}

export interface StaffRoleDetails {
  roleCode: RoleCode;
  title: string;
  route: string;
  icon: string;
  staffId?: string;
  department?: string;
}

export function getStaffRoleDetails(role: RoleCode, staffId?: string, department?: string): StaffRoleDetails | null {
  switch (role) {
    case 'FIELD_OFFICER':
      return {
        roleCode: 'FIELD_OFFICER',
        title: 'Field Officer',
        route: '/field-officer',
        icon: 'map-pin',
        staffId: staffId || 'STF-FO-01',
        department: department || 'Agronomy & Field Operations'
      };
    case 'WAREHOUSEMAN':
    case 'WAREHOUSE_OPERATOR':
      return {
        roleCode: 'WAREHOUSEMAN',
        title: 'Warehouse Manager',
        route: '/warehouse',
        icon: 'package',
        staffId: staffId || 'STF-WM-01',
        department: department || 'Storage, Silos & Physical Inventory'
      };
    case 'QUALITY_INSPECTOR':
      return {
        roleCode: 'QUALITY_INSPECTOR',
        title: 'Quality Inspector',
        route: '/quality',
        icon: 'shield-check',
        staffId: staffId || 'STF-QI-01',
        department: department || 'Centralized Quality & Grading'
      };
    case 'TRANSPORTER':
      return {
        roleCode: 'TRANSPORTER',
        title: 'Logistics / Transporter',
        route: '/logistics',
        icon: 'truck',
        staffId: staffId || 'STF-LG-01',
        department: department || 'Logistics & Haulage Fleet'
      };
    case 'FINANCIER':
      return {
        roleCode: 'FINANCIER',
        title: 'Finance Officer',
        route: '/finance',
        icon: 'dollar-sign',
        staffId: staffId || 'STF-FN-01',
        department: department || 'Treasury & Settlement Clearing'
      };
    case 'CUSTOMER_CARE':
      return {
        roleCode: 'CUSTOMER_CARE',
        title: 'Customer Support',
        route: '/support',
        icon: 'phone',
        staffId: staffId || 'STF-CS-01',
        department: department || 'Customer Experience & Dispute Resolution'
      };
    default:
      return null;
  }
}

export function getStaffRoleInfo(userOrContext: any): StaffRoleDetails | null {
  if (!userOrContext) return null;

  // 1. If explicit staffAssignment is attached, check its active status
  const assignment: StaffAssignment | undefined = userOrContext.staffAssignment;
  if (assignment) {
    if (assignment.status !== 'ACTIVE') {
      return null; // Explicitly revoked/deactivated staff assignment
    }
    return getStaffRoleDetails(assignment.role, assignment.staffId, assignment.department);
  }

  // 2. Secondary check against authenticated roles if active
  const roles: RoleCode[] = Array.isArray(userOrContext.roles)
    ? userOrContext.roles
    : (Array.isArray(userOrContext) ? userOrContext : (userOrContext.activeRole ? [userOrContext.activeRole] : []));

  for (const r of roles) {
    const details = getStaffRoleDetails(r);
    if (details) return details;
  }

  return null;
}

export interface RegisterInput {
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth?: string;
  phoneNumber: string;
  email: string;
  password: string;
  confirmPassword?: string;
  country: string;
  state: string;
  city?: string;
  address?: string;
  initialRole?: RoleCode;
  accountType?: 'PERSONAL' | 'VENDOR' | 'ORGANIZATION' | 'FARMER' | string;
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
  activeOrganizationId?: string; // Module 9: active organization context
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
  identifier?: string;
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
  // Module 9 - Project Context & Permissions
  project?: Project;
  projectMembership?: ProjectMember;
  permissions?: string[];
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
  pushAlerts?: boolean;
  marketingAndAnnouncements?: boolean;
  complianceReminders?: boolean;
  logisticsAndOrderAlerts?: boolean;
  agricultureAndWarehouseAlerts?: boolean;
  supportAndIntelligenceAlerts?: boolean;
  digestFrequency?: 'IMMEDIATE' | 'DAILY_DIGEST' | 'WEEKLY_DIGEST' | 'NONE';
  disabledCategories?: string[];
  unsubscribedFromMarketingAt?: string;
  updatedAt?: string;
}

export interface OrganizationMembership {
  organizationId: string;
  organizationName: string;
  membershipRole: string;
  joinedDate: string;
  status: string;
}

export interface UserProfileView {
  userId: string;
  partyId: string;
  accountType?: 'PERSONAL' | 'VENDOR' | 'ORGANIZATION' | 'FARMER' | string;
  identityVerification?: {
    method: 'NIN' | 'BVN';
    idNumber: string;
    verifiedName?: string;
    dateOfBirth?: string;
    verified: boolean;
    verifiedAt: string;
    status: 'PENDING' | 'VERIFIED' | 'SKIPPED';
  };
  organizationVerification?: {
    cacNumber: string;
    tinNumber: string;
    organizationName?: string;
    verified: boolean;
    verifiedAt: string;
    status: 'PENDING' | 'VERIFIED' | 'SKIPPED';
  };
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
  | 'QUALITY'
  | 'PROCUREMENT'
  | 'LOGISTICS'
  | 'FINANCE'
  | 'CUSTOMER_CARE'
  | 'COMPLIANCE'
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

export interface DashboardChartSeries {
  id: string;
  title: string;
  subtitle?: string;
  type: 'bar' | 'line' | 'doughnut';
  labels: string[];
  values: number[];
  unit?: string;
  colors?: string[];
}

export interface DashboardSecondaryPanel {
  title: string;
  badge?: string;
  items: Array<{
    label: string;
    value: string;
    subtext?: string;
    status?: 'success' | 'warning' | 'danger' | 'info';
    href?: string;
  }>;
}

export interface RoleDashboardData {
  persona: DashboardPersona;
  greeting: string;
  userFullName: string;
  partyId: string;
  primaryRole: RoleCode | 'GENERAL';
  availableRoles: RoleCode[];
  roleTitle?: string;
  roleSubtitle?: string;
  scopeLabel?: string;
  organizationId?: string;
  organizationName?: string;
  projectId?: string;
  projectName?: string;
  activityTableTitle?: string;
  metrics: DashboardMetricCard[];
  actionItems: DashboardActionItem[];
  charts?: DashboardChartSeries[];
  secondaryPanels?: DashboardSecondaryPanel[];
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

