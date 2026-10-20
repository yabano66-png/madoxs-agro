/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 31 — Financing, Grants & Capital Access Domain Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements strict domain boundaries:
 * 1. Operational & Agricultural Evidence vs. Verified Data vs. Calculated Indicators
 * 2. Financing-Readiness Indicator (FRI) vs. External Funding Decisions
 * 3. Approved Funding vs. Confirmed Disbursements
 * 4. Provider Registry, Opportunity Catalog, Rules-Based Eligibility & Application Lifecycle
 */

import type { KycTier } from './entities.ts';

// ============================================================
// 1. FUNDING PROVIDERS
// ============================================================

export type FundingProviderType =
  | 'COMMERCIAL_BANK'
  | 'DEVELOPMENT_FINANCE'
  | 'GRANT_DONOR'
  | 'IMPACT_FUND'
  | 'MICROFINANCE'
  | 'COOPERATIVE_FUND'
  | 'GOVERNMENT_AGENCY';

export type FundingProviderVerificationStatus =
  | 'PENDING_VERIFICATION'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED';

export interface FundingProvider {
  providerId: string;
  name: string;
  organizationId?: string;
  providerType: FundingProviderType;
  contactEmail: string;
  contactPhone: string;
  website?: string;
  supportedRegions: string[];
  supportedCommodities: string[];
  verificationStatus: FundingProviderVerificationStatus;
  verifiedByUserId?: string;
  verifiedAt?: string;
  relationshipOwnerUserId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterFundingProviderInput {
  name: string;
  organizationId?: string;
  providerType: FundingProviderType;
  contactEmail: string;
  contactPhone: string;
  website?: string;
  supportedRegions: string[];
  supportedCommodities: string[];
  relationshipOwnerUserId?: string;
  notes?: string;
}

// ============================================================
// 2. FINANCING PRODUCTS & OPPORTUNITIES
// ============================================================

export type OpportunityType =
  | 'LOAN'
  | 'WORKING_CAPITAL'
  | 'EQUIPMENT_FINANCING'
  | 'INPUT_FINANCING'
  | 'GRANT'
  | 'SUBSIDY'
  | 'DEVELOPMENT_PROGRAM'
  | 'COOPERATIVE_FINANCING';

export type OpportunityStatus =
  | 'DRAFT'
  | 'PUBLISHED'
  | 'SUSPENDED'
  | 'EXPIRED'
  | 'CLOSED';

export type OpportunityVerificationStatus =
  | 'UNVERIFIED'
  | 'VERIFIED'
  | 'REJECTED';

export interface EligibilityRuleCriteria {
  minFarmHectares?: number;
  maxFarmHectares?: number;
  minProductionTons?: number;
  minSeasonsCompleted?: number;
  minFriScore?: number;
  minAnnualTurnover?: number;
  requiredKycTier?: KycTier;
  allowedCommodities?: string[];
  allowedLocations?: string[];
  allowedParticipantTypes?: string[];
  requiredDocuments?: string[];
}

export interface FinancingOpportunity {
  opportunityId: string;
  title: string;
  description: string;
  providerId: string;
  providerName: string;
  opportunityType: OpportunityType;
  targetParticipants: string[];
  supportedLocations: string[];
  supportedCommodities: string[];
  minAmount: number;
  maxAmount: number;
  currency: string;
  interestRatePct?: number; // Optional for loans/working capital
  tenorMonthsMin?: number;
  tenorMonthsMax?: number;
  criteria: EligibilityRuleCriteria;
  requiredDocuments: string[];
  applicationOpeningDate: string;
  applicationClosingDate: string;
  termsAndConditions: string;
  applicationInstructions: string;
  status: OpportunityStatus;
  verificationStatus: OpportunityVerificationStatus;
  source: string;
  ruleVersion: string;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOpportunityInput {
  title: string;
  description: string;
  providerId: string;
  opportunityType: OpportunityType;
  targetParticipants: string[];
  supportedLocations: string[];
  supportedCommodities: string[];
  minAmount: number;
  maxAmount: number;
  currency?: string;
  interestRatePct?: number;
  tenorMonthsMin?: number;
  tenorMonthsMax?: number;
  criteria?: EligibilityRuleCriteria;
  requiredDocuments?: string[];
  applicationOpeningDate: string;
  applicationClosingDate: string;
  termsAndConditions: string;
  applicationInstructions?: string;
  source?: string;
}

// ============================================================
// 3. FINANCING-READINESS PROFILE & INTELLIGENCE
// ============================================================

export type DataSufficiencyStatus =
  | 'SUFFICIENT'
  | 'PARTIAL'
  | 'INSUFFICIENT_DATA';

export interface ReadinessFactor {
  factorKey: string;
  title: string;
  score: number; // 0 to 100
  weight: number;
  status: 'EXCELLENT' | 'GOOD' | 'NEEDS_IMPROVEMENT' | 'INCOMPLETE' | 'INSUFFICIENT_DATA';
  details: string;
  limitationNote?: string;
}

export interface FinancingReadinessProfileDetails {
  participantId: string;
  partyId: string;
  fullName: string;
  participantType: string;
  kycTier: string;
  totalFarmsCount: number;
  totalHectares: number;
  activeCropCyclesCount: number;
  historicalHarvestsCount: number;
  totalHarvestTons: number;
  marketplaceSalesVolume: number;
  documentCompliancePct: number;
  overallReadinessScore: number; // 0 to 100
  dataSufficiency: DataSufficiencyStatus;
  riskRating: 'PRIME_A' | 'GROWTH_B' | 'CAUTION_C' | 'HIGH_RISK_D' | 'UNRATED';
  creditCapacityCeilingEstimate: number;
  factors: ReadinessFactor[];
  recommendations: string[];
  disclaimer: string;
  ruleVersion: string;
  evaluatedAt: string;
}

// ============================================================
// 4. ELIGIBILITY ASSESSMENT
// ============================================================

export type EligibilityStatus =
  | 'ELIGIBLE'
  | 'INELIGIBLE'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'PENDING_VERIFICATION'
  | 'REQUIRES_MANUAL_REVIEW';

export interface RuleEvaluationItem {
  ruleCode: string;
  ruleTitle: string;
  status: 'PASSED' | 'FAILED' | 'MISSING_DATA' | 'ACTION_REQUIRED';
  expected: string | number | string[];
  actual: string | number | string[];
  explanation: string;
}

export interface EligibilityAssessmentResult {
  assessmentId: string;
  opportunityId: string;
  opportunityTitle: string;
  participantId: string;
  status: EligibilityStatus;
  score: number; // 0 to 100
  ruleEvaluations: RuleEvaluationItem[];
  missingRequirements: string[];
  ruleVersion: string;
  evaluatedAt: string;
  disclaimer: string;
}

// ============================================================
// 5. APPLICATION MANAGEMENT
// ============================================================

export type ApplicationStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_INITIAL_REVIEW'
  | 'ADDITIONAL_INFO_REQUESTED'
  | 'DOCUMENTS_PENDING'
  | 'ELIGIBLE_FOR_CONSIDERATION'
  | 'INELIGIBLE'
  | 'UNDER_PROVIDER_REVIEW'
  | 'APPROVED'
  | 'DECLINED'
  | 'WITHDRAWN'
  | 'EXPIRED'
  | 'CLOSED';

export interface AttachedDocument {
  docId: string;
  docType: string;
  fileName: string;
  fileUrl: string;
  status: 'UPLOADED' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
  uploadedAt: string;
  verifiedAt?: string;
  verifiedBy?: string;
  notes?: string;
}

export interface InfoRequest {
  requestId: string;
  requestedAt: string;
  requestedByUserId: string;
  requestedByUserEmail: string;
  message: string;
  response?: string;
  respondedAt?: string;
}

export interface ApplicationTimelineEvent {
  event: string;
  timestamp: string;
  actorId: string;
  actorRole: string;
  notes?: string;
}

export interface FundingDecision {
  decisionId: string;
  applicationId: string;
  decision: 'APPROVED' | 'DECLINED' | 'CONDITIONALLY_APPROVED' | 'REFERRED';
  approvedAmount?: number;
  currency?: string;
  interestRatePct?: number;
  tenorMonths?: number;
  termsAndConditions?: string;
  rejectionReason?: string;
  providerReference?: string;
  decidedByUserId: string;
  decidedByUserEmail: string;
  decidedAt: string;
}

export type DisbursementStatus =
  | 'PROPOSED'
  | 'APPROVED'
  | 'SCHEDULED'
  | 'INITIATED'
  | 'CONFIRMED'
  | 'FAILED'
  | 'CANCELLED';

export interface FinancingDisbursement {
  disbursementId: string;
  applicationId: string;
  disbursementReference: string;
  amount: number;
  currency: string;
  recipientPartyId: string;
  recipientName: string;
  status: DisbursementStatus;
  disbursementMethod: 'BANK_TRANSFER' | 'WALLET' | 'DIRECT_INPUT_VOUCHER';
  scheduledDate?: string;
  confirmedAt?: string;
  externalTransactionRef?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinancingApplication {
  applicationId: string;
  applicationReference: string;
  opportunityId: string;
  opportunityTitle: string;
  opportunityType: OpportunityType;
  providerId: string;
  providerName: string;
  participantId: string;
  partyId: string;
  applicantName: string;
  organizationId?: string;
  projectId?: string;
  requestedAmount: number;
  currency: string;
  purpose: string;
  tenorMonths?: number;
  status: ApplicationStatus;
  attachedDocuments: AttachedDocument[];
  infoRequests: InfoRequest[];
  internalReviewNotes: string; // Hidden from applicants!
  readinessSnapshot: {
    score: number;
    riskCategory: string;
    hectares: number;
    crops: string[];
    assessmentDate: string;
  };
  fundingDecision?: FundingDecision;
  disbursements: FinancingDisbursement[];
  timeline: ApplicationTimelineEvent[];
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApplicationInput {
  opportunityId: string;
  participantId: string;
  requestedAmount: number;
  currency?: string;
  purpose: string;
  tenorMonths?: number;
  attachedDocuments?: {
    docType: string;
    fileName: string;
    fileUrl: string;
  }[];
  submitDirectly?: boolean;
}

export interface RecordFundingDecisionInput {
  decision: 'APPROVED' | 'DECLINED' | 'CONDITIONALLY_APPROVED' | 'REFERRED';
  approvedAmount?: number;
  currency?: string;
  interestRatePct?: number;
  tenorMonths?: number;
  termsAndConditions?: string;
  rejectionReason?: string;
  providerReference?: string;
  notes?: string;
}

export interface RecordDisbursementInput {
  amount: number;
  currency?: string;
  disbursementMethod: 'BANK_TRANSFER' | 'WALLET' | 'DIRECT_INPUT_VOUCHER';
  scheduledDate?: string;
  externalTransactionRef?: string;
  confirmDirectly?: boolean;
  notes?: string;
}

// ============================================================
// 6. PORTFOLIO & PROGRAMME ANALYTICS
// ============================================================

export interface FinancingPortfolioAnalytics {
  totalOpportunities: number;
  publishedOpportunities: number;
  totalApplications: number;
  applicationsByStatus: Record<string, number>;
  applicationsByType: Record<string, number>;
  applicationsByRegion: Record<string, number>;
  totalRequestedFunding: number;
  totalApprovedFunding: number;
  totalConfirmedDisbursed: number;
  currency: string;
  approvalRatePct: number;
  averageProcessingDays: number;
  activeProvidersCount: number;
}
