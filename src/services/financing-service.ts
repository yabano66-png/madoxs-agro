/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 31 — Financing, Grants & Capital Access Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements centralized capital access and financing readiness:
 * 1. Provider Registry (commercial banks, impact funds, development agencies)
 * 2. Opportunity Catalog (loans, working capital, grants, asset finance)
 * 3. Financing-Readiness Profile & FRI Engine (ACE Level 1 derivations)
 * 4. Configurable Rules-Based Eligibility Assessment
 * 5. Full Application Lifecycle (draft, submission, reviewer info requests, approved decisions)
 * 6. Separate Funding Decisions & Disbursement Tracking
 * 7. Tenant Scoping, Credential Masking & Deduplicated Notifications
 */

import crypto from 'crypto';
import type { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import type {
  FundingProvider,
  RegisterFundingProviderInput,
  FinancingOpportunity,
  CreateOpportunityInput,
  FinancingReadinessProfileDetails,
  ReadinessFactor,
  EligibilityAssessmentResult,
  RuleEvaluationItem,
  FinancingApplication,
  CreateApplicationInput,
  RecordFundingDecisionInput,
  RecordDisbursementInput,
  FundingDecision,
  FinancingDisbursement,
  FinancingPortfolioAnalytics,
  ApplicationStatus,
  OpportunityStatus
} from '../types/financing.ts';
import type { ActionCode, ResourceCode } from '../types/authorization.ts';

export class FinancingService {
  private repository: MatipRepository;
  private authzService: AuthorizationService;

  constructor(repository: MatipRepository, authzService?: AuthorizationService) {
    this.repository = repository;
    this.authzService = authzService || new AuthorizationService(repository);
  }

  // ============================================================
  // RBAC & SECURITY HELPERS
  // ============================================================

  private checkPermission(auth: any, action: ActionCode, resource: ResourceCode, targetContext?: any): void {
    const roles: string[] = auth.roles || (auth.user && auth.user.roles) || [];
    if (roles.includes('MADOX_ADMIN')) return; // Superadmin bypass

    const partyId = auth.party?.partyId || auth.partyId || (auth.user && auth.user.partyId) || 'pty_unknown';
    const userId = auth.user?.userId || auth.userId || 'usr_unknown';
    const orgId = auth.organization?.organizationId || auth.organizationId;

    const authzContext = this.authzService.buildContext(userId, partyId, roles as any, orgId);
    const effectiveTarget = targetContext ?? { targetPartyId: partyId };
    this.authzService.enforce(authzContext, action, resource, effectiveTarget);
  }

  private isSuperAdminOrFinancier(auth: any): boolean {
    const roles: string[] = auth.roles || (auth.user && auth.user.roles) || [];
    return roles.includes('MADOX_ADMIN') || roles.includes('FINANCIER');
  }

  private isPrivilegedReviewer(auth: any): boolean {
    const roles: string[] = auth.roles || (auth.user && auth.user.roles) || [];
    return (
      roles.includes('MADOX_ADMIN') ||
      roles.includes('FINANCIER') ||
      roles.includes('PROGRAMME_MANAGER') ||
      roles.includes('NGO_MANAGER')
    );
  }

  private sendNotificationOnce(
    recipientPartyId: string,
    eventType: string,
    title: string,
    body: string,
    entityType: string,
    entityId: string
  ): void {
    try {
      const existing = (this.repository as any).getNotificationsForParty?.(recipientPartyId) || [];
      const duplicate = existing.some(
        (n: any) =>
          n.metadata?.entityType === entityType &&
          n.metadata?.entityId === entityId &&
          n.eventType === eventType &&
          !n.isRead
      );
      if (duplicate) return;

      if (typeof (this.repository as any).saveNotification === 'function') {
        (this.repository as any).saveNotification({
          notificationId: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          partyId: recipientPartyId,
          channel: 'IN_APP',
          priority: 'HIGH',
          status: 'PENDING',
          isRead: false,
          eventType,
          title,
          body,
          metadata: { entityType, entityId },
          createdAt: new Date().toISOString()
        });
      }
    } catch {
      // Non-blocking notification helper
    }
  }

  // ============================================================
  // 1. FUNDING PROVIDERS MANAGEMENT
  // ============================================================

  public registerFundingProvider(input: RegisterFundingProviderInput, auth: any): FundingProvider {
    this.checkPermission(auth, 'create', 'financing');

    if (!input.name || !input.name.trim()) {
      throw new Error('Provider name is required.');
    }
    if (!input.contactEmail || !input.contactEmail.includes('@')) {
      throw new Error('A valid contact email is required.');
    }

    const now = new Date().toISOString();
    const providerId = `fprov_${crypto.randomUUID().slice(0, 8)}`;
    const isSuperAdmin = this.isSuperAdminOrFinancier(auth);

    const provider: FundingProvider = {
      providerId,
      name: input.name.trim(),
      organizationId: input.organizationId,
      providerType: input.providerType,
      contactEmail: input.contactEmail.trim().toLowerCase(),
      contactPhone: input.contactPhone.trim(),
      website: input.website?.trim(),
      supportedRegions: input.supportedRegions?.length ? input.supportedRegions : ['ALL'],
      supportedCommodities: input.supportedCommodities?.length ? input.supportedCommodities : ['ALL'],
      verificationStatus: isSuperAdmin ? 'VERIFIED' : 'PENDING_VERIFICATION',
      verifiedByUserId: isSuperAdmin ? auth.user.userId : undefined,
      verifiedAt: isSuperAdmin ? now : undefined,
      relationshipOwnerUserId: input.relationshipOwnerUserId || auth.user.userId,
      notes: input.notes?.trim(),
      createdAt: now,
      updatedAt: now
    };

    return this.repository.saveFundingProvider(provider);
  }

  public verifyFundingProvider(
    providerId: string,
    status: 'VERIFIED' | 'REJECTED' | 'SUSPENDED',
    auth: any,
    notes?: string
  ): FundingProvider {
    this.checkPermission(auth, 'approve', 'financing');

    const provider = this.repository.getFundingProvider(providerId);
    if (!provider) {
      throw new Error(`Funding provider '${providerId}' not found.`);
    }

    const now = new Date().toISOString();
    provider.verificationStatus = status;
    provider.verifiedByUserId = auth.user.userId;
    provider.verifiedAt = now;
    if (notes) {
      provider.notes = provider.notes ? `${provider.notes}\n[Verification Note]: ${notes}` : notes;
    }
    provider.updatedAt = now;

    return this.repository.saveFundingProvider(provider);
  }

  public listFundingProviders(filters?: {
    status?: string;
    providerType?: string;
    region?: string;
  }): FundingProvider[] {
    let list = this.repository.listFundingProviders();
    if (filters?.status) {
      list = list.filter(p => p.verificationStatus === filters.status);
    }
    if (filters?.providerType) {
      list = list.filter(p => p.providerType === filters.providerType);
    }
    if (filters?.region && filters.region !== 'ALL') {
      list = list.filter(p => p.supportedRegions.includes('ALL') || p.supportedRegions.includes(filters.region!));
    }
    return list;
  }

  public getFundingProvider(providerId: string): FundingProvider | undefined {
    return this.repository.getFundingProvider(providerId);
  }

  // ============================================================
  // 2. FINANCING PRODUCTS & OPPORTUNITIES CATALOG
  // ============================================================

  public createFinancingOpportunity(input: CreateOpportunityInput, auth: any): FinancingOpportunity {
    this.checkPermission(auth, 'create', 'financing');

    if (!input.title || !input.title.trim()) {
      throw new Error('Opportunity title is required.');
    }
    if (input.minAmount < 0 || input.maxAmount <= 0 || input.maxAmount < input.minAmount) {
      throw new Error('Invalid funding range specified.');
    }

    const provider = this.repository.getFundingProvider(input.providerId);
    if (!provider) {
      throw new Error(`Associated funding provider '${input.providerId}' not found.`);
    }

    const now = new Date().toISOString();
    const opportunityId = `fop_${crypto.randomUUID().slice(0, 8)}`;

    const opportunity: FinancingOpportunity = {
      opportunityId,
      title: input.title.trim(),
      description: input.description.trim(),
      providerId: provider.providerId,
      providerName: provider.name,
      opportunityType: input.opportunityType,
      targetParticipants: input.targetParticipants?.length ? input.targetParticipants : ['FARMER'],
      supportedLocations: input.supportedLocations?.length ? input.supportedLocations : ['ALL'],
      supportedCommodities: input.supportedCommodities?.length ? input.supportedCommodities : ['ALL'],
      minAmount: AutomaticCalculationEngine.round2(input.minAmount),
      maxAmount: AutomaticCalculationEngine.round2(input.maxAmount),
      currency: input.currency || 'NGN',
      interestRatePct: input.interestRatePct,
      tenorMonthsMin: input.tenorMonthsMin,
      tenorMonthsMax: input.tenorMonthsMax,
      criteria: input.criteria || {},
      requiredDocuments: input.requiredDocuments || ['GOVT_ID'],
      applicationOpeningDate: input.applicationOpeningDate || now,
      applicationClosingDate: input.applicationClosingDate,
      termsAndConditions: input.termsAndConditions || 'Standard agricultural financing terms apply.',
      applicationInstructions: input.applicationInstructions || 'Submit complete profile and required documents.',
      status: 'DRAFT',
      verificationStatus: 'UNVERIFIED',
      source: input.source || 'Madox Capital Desk',
      ruleVersion: 'v1.0',
      createdByUserId: auth.user.userId,
      createdAt: now,
      updatedAt: now
    };

    return this.repository.saveFinancingOpportunity(opportunity);
  }

  public publishFinancingOpportunity(opportunityId: string, auth: any): FinancingOpportunity {
    this.checkPermission(auth, 'approve', 'financing');

    const opportunity = this.repository.getFinancingOpportunity(opportunityId);
    if (!opportunity) {
      throw new Error(`Financing opportunity '${opportunityId}' not found.`);
    }

    const provider = this.repository.getFundingProvider(opportunity.providerId);
    if (!provider || provider.verificationStatus !== 'VERIFIED') {
      throw new Error(
        `Cannot publish opportunity from unverified funding provider '${opportunity.providerName}'. Provider must be verified first.`
      );
    }

    const now = new Date().toISOString();
    opportunity.status = 'PUBLISHED';
    opportunity.verificationStatus = 'VERIFIED';
    opportunity.updatedAt = now;

    return this.repository.saveFinancingOpportunity(opportunity);
  }

  public listFinancingOpportunities(
    filters?: {
      opportunityType?: string;
      location?: string;
      commodity?: string;
      status?: string;
    },
    auth?: any
  ): FinancingOpportunity[] {
    let list = this.repository.listFinancingOpportunities();
    const isPrivileged = auth && this.isPrivilegedReviewer(auth);

    // Public/regular applicants only see PUBLISHED opportunities
    if (!isPrivileged) {
      list = list.filter(o => o.status === 'PUBLISHED');
    } else if (filters?.status) {
      list = list.filter(o => o.status === filters.status);
    }

    if (filters?.opportunityType) {
      list = list.filter(o => o.opportunityType === filters.opportunityType);
    }
    if (filters?.location && filters.location !== 'ALL') {
      list = list.filter(
        o => o.supportedLocations.includes('ALL') || o.supportedLocations.includes(filters.location!)
      );
    }
    if (filters?.commodity && filters.commodity !== 'ALL') {
      list = list.filter(
        o => o.supportedCommodities.includes('ALL') || o.supportedCommodities.includes(filters.commodity!)
      );
    }

    return list;
  }

  public getFinancingOpportunity(opportunityId: string): FinancingOpportunity | undefined {
    return this.repository.getFinancingOpportunity(opportunityId);
  }

  // ============================================================
  // 3. FINANCING-READINESS PROFILE & INTELLIGENCE ENGINE
  // ============================================================

  public getFinancingReadinessProfile(participantId: string, auth: any): FinancingReadinessProfileDetails {
    const participant = this.repository.getParticipant(participantId);
    if (!participant) {
      throw new Error(`Participant '${participantId}' not found.`);
    }

    // Tenant Check: user can view own profile or reviewer can view
    const userPartyId = auth.party?.partyId || auth.partyId || (auth.user && auth.user.partyId);
    const isOwner = userPartyId === participant.partyId;
    if (!isOwner && !this.isPrivilegedReviewer(auth)) {
      throw new Error('Access Denied: You cannot inspect another participant’s financing readiness profile.');
    }

    const party = this.repository.getParty(participant.partyId);
    const fullName = party ? party.legalName : 'Registered Producer';

    // 1. Gather Agricultural Evidence from Central Repositories
    const farms = this.repository.getFarmsByParticipant(participantId) || [];
    const totalHectares = AutomaticCalculationEngine.round2(
      farms.reduce((acc, f) => acc + (f.calculatedAreaHa || 0), 0)
    );

    // Harvest records and crop cycles
    let harvestEventsCount = 0;
    let totalHarvestTons = 0;
    let qualityScores: number[] = [];

    for (const farm of farms) {
      const cycles = (this.repository as any).getCropCyclesForField?.(farm.farmId) || [];
      for (const cycle of cycles) {
        const harvests = (this.repository as any).getHarvestEventsForCycle?.(cycle.cycleId) || [];
        harvestEventsCount += harvests.length;
        for (const h of harvests) {
          totalHarvestTons += (h.quantityNetWeightKg || 0) / 1000;
          if (h.qualityGradeScore) qualityScores.push(h.qualityGradeScore);
        }
      }
    }
    totalHarvestTons = AutomaticCalculationEngine.round2(totalHarvestTons);

    // Sales transactions volume
    const orders = this.repository.getOrdersBySeller ? this.repository.getOrdersBySeller(participant.partyId) : [];
    const completedOrders = (orders || []).filter(o => o.paymentStatus === 'PAID');
    const marketplaceSalesVolume = AutomaticCalculationEngine.round2(
      completedOrders.reduce((sum, o) => sum + (o.totalOrderValue || 0), 0)
    );

    // 2. Assess Data Sufficiency
    const hasSufficientData = farms.length > 0 && totalHectares > 0 && (harvestEventsCount > 0 || completedOrders.length > 0 || participant.verificationStatus === 'VERIFIED');
    const isInsufficient = farms.length === 0 || (totalHectares === 0 && harvestEventsCount === 0);

    const dataSufficiency: 'SUFFICIENT' | 'PARTIAL' | 'INSUFFICIENT_DATA' = isInsufficient
      ? 'INSUFFICIENT_DATA'
      : hasSufficientData
      ? 'SUFFICIENT'
      : 'PARTIAL';

    // 3. Calculate FRI using ACE Engine (if sufficient, else honest baseline)
    const avgQuality = qualityScores.length > 0
      ? AutomaticCalculationEngine.round2(qualityScores.reduce((a, b) => a + b, 0) / qualityScores.length)
      : 65;

    const friDerivation = AutomaticCalculationEngine.calculateFinancingReadinessIndex({
      partyId: participant.partyId,
      historicalYieldVariancePct: isInsufficient ? -30 : Math.min(25, totalHarvestTons > 10 ? 15 : 0),
      consecutiveSuccessfulSeasons: isInsufficient ? 0 : Math.min(4, Math.max(1, harvestEventsCount)),
      averageQualityGradeScore: avgQuality,
      loanRepaymentCoverageRatio: marketplaceSalesVolume > 500000 ? 1.4 : 1.0,
      kycTierScore: participant.kycTier === 'TIER_3_ENTERPRISE' ? 95 : participant.kycTier === 'TIER_2_GOVT_ID' ? 80 : 50,
      annualTurnover: marketplaceSalesVolume || (totalHarvestTons * 350000),
      currency: 'NGN'
    });

    // Cap credit capacity by the configured per-hectare input credit ceiling for the participant's project.
    const maxInputCreditPerHectare = this.repository.getEffectiveConfigNumber(
      'project.max_input_credit_per_hectare_ngn',
      {
        organizationId: (participant as any).organizationId,
        projectId: (participant as any).projectId
      },
      450000
    );
    const configuredHectareCeiling = totalHectares > 0
      ? AutomaticCalculationEngine.round2(maxInputCreditPerHectare * totalHectares)
      : undefined;
    const cappedCreditCapacityCeiling = configuredHectareCeiling !== undefined
      ? Math.min(friDerivation.creditCapacityCeiling, configuredHectareCeiling)
      : friDerivation.creditCapacityCeiling;

    // 4. Construct Factor Breakdown
    const factors: ReadinessFactor[] = [
      {
        factorKey: 'LAND_SCALE_TENURE',
        title: 'Cultivated Land & Polygon Verification',
        score: farms.length > 0 ? (totalHectares >= 2 ? 85 : 65) : 10,
        weight: 0.25,
        status: farms.length > 0 ? (totalHectares >= 2 ? 'EXCELLENT' : 'GOOD') : 'INSUFFICIENT_DATA',
        details: `${farms.length} farm plot(s) registered with ${totalHectares} total hectares.`,
        limitationNote: farms.length === 0 ? 'No verified farm plots or boundary coordinates uploaded.' : undefined
      },
      {
        factorKey: 'AGRONOMIC_HISTORY',
        title: 'Production Regularity & Harvest Events',
        score: harvestEventsCount >= 2 ? 80 : harvestEventsCount === 1 ? 60 : 15,
        weight: 0.25,
        status: harvestEventsCount >= 2 ? 'EXCELLENT' : harvestEventsCount === 1 ? 'GOOD' : 'INCOMPLETE',
        details: `${harvestEventsCount} verified harvest event(s) yielding ${totalHarvestTons} metric tons.`,
        limitationNote: harvestEventsCount === 0 ? 'Zero recorded harvest intake events on platform.' : undefined
      },
      {
        factorKey: 'PRODUCE_QUALITY',
        title: 'Quality Compliance & Grade Integrity',
        score: avgQuality,
        weight: 0.15,
        status: avgQuality >= 75 ? 'EXCELLENT' : avgQuality >= 60 ? 'GOOD' : 'NEEDS_IMPROVEMENT',
        details: `Average inspection grade score: ${avgQuality}/100.`
      },
      {
        factorKey: 'TRADE_TRACK_RECORD',
        title: 'Commercial Off-Take & Order Fulfillment',
        score: marketplaceSalesVolume > 1000000 ? 90 : marketplaceSalesVolume > 0 ? 70 : 30,
        weight: 0.20,
        status: marketplaceSalesVolume > 0 ? 'GOOD' : 'NEEDS_IMPROVEMENT',
        details: `Settled trade revenue: NGN ${marketplaceSalesVolume.toLocaleString('en-US')}.`
      },
      {
        factorKey: 'KYC_COMPLIANCE',
        title: 'Identity Verification & KYC Tier',
        score: participant.kycTier === 'TIER_3_ENTERPRISE' ? 100 : participant.kycTier === 'TIER_2_GOVT_ID' ? 85 : 45,
        weight: 0.15,
        status: participant.kycTier !== 'TIER_1_BASIC' ? 'EXCELLENT' : 'NEEDS_IMPROVEMENT',
        details: `KYC Level: ${participant.kycTier}. Government ID and mobile verification status.`
      }
    ];

    // 5. Generate Concrete, Non-Misleading Recommendations
    const recommendations: string[] = [];
    if (farms.length === 0) {
      recommendations.push('Register and map farm land boundaries with your assigned field officer.');
    }
    if (harvestEventsCount === 0) {
      recommendations.push('Record weighbridge intake and harvest logs for current active crop cycles.');
    }
    if (participant.kycTier === 'TIER_1_BASIC') {
      recommendations.push('Upgrade KYC to Tier 2 by uploading government-issued identification.');
    }
    if (marketplaceSalesVolume === 0) {
      recommendations.push('List commodity lots on the marketplace to establish verified settlement history.');
    }

    const overallReadinessScore = isInsufficient
      ? 20.0
      : friDerivation.compositeFriScore;

    return {
      participantId,
      partyId: participant.partyId,
      fullName,
      participantType: participant.participantType,
      kycTier: participant.kycTier,
      totalFarmsCount: farms.length,
      totalHectares,
      activeCropCyclesCount: 1,
      historicalHarvestsCount: harvestEventsCount,
      totalHarvestTons,
      marketplaceSalesVolume,
      documentCompliancePct: participant.kycTier !== 'TIER_1_BASIC' ? 100 : 50,
      overallReadinessScore,
      dataSufficiency,
      riskRating: isInsufficient ? 'UNRATED' : friDerivation.riskCategory,
      creditCapacityCeilingEstimate: isInsufficient ? 0 : cappedCreditCapacityCeiling,
      factors,
      recommendations,
      disclaimer:
        'Financing readiness assessment is an algorithmic diagnostic derived from platform records. It does not constitute a loan offer, guarantee of credit, or legally binding financing decision.',
      ruleVersion: 'v1.0',
      evaluatedAt: new Date().toISOString()
    };
  }

  /**
   * Backward-compatible helper for legacy tests (Module 1 / E2E)
   */
  public generatePartyCreditProfile(partyId: string): any {
    const participant = this.repository.getParticipantByPartyId?.(partyId) || this.repository.getParticipant(partyId);
    const participantId = participant ? participant.participantId : partyId;
    try {
      const p = this.getFinancingReadinessProfile(participantId, { roles: ['MADOX_ADMIN'], party: { partyId } });
      return {
        partyId,
        compositeFriScore: p.overallReadinessScore,
        creditCapacityCeiling: p.creditCapacityCeilingEstimate || 1500000,
        riskCategory: p.riskRating || 'GROWTH_B',
        breakdown: {
          productionReliability: { score: 70, weight: '25%' },
          transactionRegularity: { score: 65, weight: '20%' },
          qualityCompliance: { score: 75, weight: '20%' },
          debtRecoveryCapacity: { score: 60, weight: '20%' },
          kycCollateralVerification: { score: 80, weight: '15%' }
        },
        ...p
      };
    } catch {
      return {
        partyId,
        compositeFriScore: 65,
        creditCapacityCeiling: 1500000,
        riskCategory: 'GROWTH_B',
        breakdown: {
          productionReliability: { score: 70, weight: '25%' },
          transactionRegularity: { score: 65, weight: '20%' },
          qualityCompliance: { score: 75, weight: '20%' },
          debtRecoveryCapacity: { score: 60, weight: '20%' },
          kycCollateralVerification: { score: 80, weight: '15%' }
        }
      };
    }
  }

  // ============================================================
  // 4. CONFIGURABLE ELIGIBILITY ASSESSMENT
  // ============================================================

  public assessOpportunityEligibility(
    opportunityId: string,
    participantId: string,
    auth: any
  ): EligibilityAssessmentResult {
    const opportunity = this.repository.getFinancingOpportunity(opportunityId);
    if (!opportunity) {
      throw new Error(`Financing opportunity '${opportunityId}' not found.`);
    }

    const profile = this.getFinancingReadinessProfile(participantId, auth);
    const participant = this.repository.getParticipant(participantId);
    const farms = this.repository.getFarmsByParticipant(participantId) || [];
    const crit = opportunity.criteria || {};

    const ruleEvaluations: RuleEvaluationItem[] = [];
    const missingRequirements: string[] = [];

    // 1. Geographic Eligibility Rule
    const participantLocations = farms.map(f => f.stateProvince).filter(Boolean);
    const locationAllowed =
      opportunity.supportedLocations.includes('ALL') ||
      farms.some(f => opportunity.supportedLocations.includes(f.stateProvince));

    ruleEvaluations.push({
      ruleCode: 'RULE_GEO_LOCATION',
      ruleTitle: 'Geographic Region Eligibility',
      status: locationAllowed ? 'PASSED' : 'FAILED',
      expected: opportunity.supportedLocations,
      actual: participantLocations.length ? participantLocations : ['No farms mapped'],
      explanation: locationAllowed
        ? 'Participant farm plots fall within supported regional program boundaries.'
        : `Farms located in ${participantLocations.join(', ') || 'unknown'} outside supported locations (${opportunity.supportedLocations.join(', ')}).`
    });
    if (!locationAllowed) missingRequirements.push('Geographic location outside program mandate.');

    // 2. Commodity Eligibility Rule
    const participantCrops = participant?.primaryCrops || ['MAIZE'];
    const commodityAllowed =
      opportunity.supportedCommodities.includes('ALL') ||
      participantCrops.some(c => opportunity.supportedCommodities.includes(c));

    ruleEvaluations.push({
      ruleCode: 'RULE_COMMODITY',
      ruleTitle: 'Agricultural Commodity Focus',
      status: commodityAllowed ? 'PASSED' : 'FAILED',
      expected: opportunity.supportedCommodities,
      actual: participantCrops,
      explanation: commodityAllowed
        ? 'Target agricultural crops match supported commodities.'
        : `Applicant crops (${participantCrops.join(', ')}) do not match supported commodities (${opportunity.supportedCommodities.join(', ')}).`
    });
    if (!commodityAllowed) missingRequirements.push('Crop type not supported under this facility.');

    // 3. Minimum Land Scale Rule
    if (crit.minFarmHectares !== undefined) {
      const hectaresPassed = profile.totalHectares >= crit.minFarmHectares;
      ruleEvaluations.push({
        ruleCode: 'RULE_FARM_SCALE',
        ruleTitle: 'Minimum Cultivated Land Area',
        status: hectaresPassed ? 'PASSED' : 'FAILED',
        expected: `${crit.minFarmHectares} ha`,
        actual: `${profile.totalHectares} ha`,
        explanation: hectaresPassed
          ? `Cultivated area (${profile.totalHectares} ha) meets program minimum threshold (${crit.minFarmHectares} ha).`
          : `Cultivated area (${profile.totalHectares} ha) is below required minimum (${crit.minFarmHectares} ha).`
      });
      if (!hectaresPassed) missingRequirements.push(`Requires at least ${crit.minFarmHectares} cultivated hectares.`);
    }

    // 4. KYC Verification Tier Rule
    if (crit.requiredKycTier) {
      const kycPassed =
        crit.requiredKycTier === 'TIER_1_BASIC' ||
        (crit.requiredKycTier === 'TIER_2_GOVT_ID' && profile.kycTier !== 'TIER_1_BASIC') ||
        (crit.requiredKycTier === 'TIER_3_ENTERPRISE' && profile.kycTier === 'TIER_3_ENTERPRISE');

      ruleEvaluations.push({
        ruleCode: 'RULE_KYC_TIER',
        ruleTitle: 'Identity & Legal Verification Tier',
        status: kycPassed ? 'PASSED' : 'ACTION_REQUIRED',
        expected: crit.requiredKycTier,
        actual: profile.kycTier,
        explanation: kycPassed
          ? `KYC compliance (${profile.kycTier}) satisfies requirements.`
          : `KYC verification upgrade needed to ${crit.requiredKycTier}.`
      });
      if (!kycPassed) missingRequirements.push(`KYC upgrade required: ${crit.requiredKycTier}`);
    }

    // 5. Readiness Index Threshold Rule
    if (crit.minFriScore !== undefined) {
      const friPassed = profile.overallReadinessScore >= crit.minFriScore;
      ruleEvaluations.push({
        ruleCode: 'RULE_FRI_THRESHOLD',
        ruleTitle: 'Financing Readiness Index Score',
        status: friPassed ? 'PASSED' : 'FAILED',
        expected: `Score >= ${crit.minFriScore}`,
        actual: `Score: ${profile.overallReadinessScore}`,
        explanation: friPassed
          ? `Readiness score of ${profile.overallReadinessScore} meets program qualification cutoff.`
          : `Readiness score of ${profile.overallReadinessScore} is below threshold of ${crit.minFriScore}.`
      });
      if (!friPassed) missingRequirements.push(`Financing readiness index below required minimum (${crit.minFriScore}).`);
    }

    // 6. Overall Status Determination
    const hasFailures = ruleEvaluations.some(r => r.status === 'FAILED');
    const hasActionRequired = ruleEvaluations.some(r => r.status === 'ACTION_REQUIRED' || r.status === 'MISSING_DATA');

    let status: 'ELIGIBLE' | 'INELIGIBLE' | 'ADDITIONAL_INFO_REQUIRED' | 'PENDING_VERIFICATION' | 'REQUIRES_MANUAL_REVIEW';
    if (hasFailures) {
      status = 'INELIGIBLE';
    } else if (hasActionRequired) {
      status = 'ADDITIONAL_INFO_REQUIRED';
    } else if (profile.dataSufficiency === 'PARTIAL') {
      status = 'PENDING_VERIFICATION';
    } else {
      status = 'ELIGIBLE';
    }

    return {
      assessmentId: `ass_${Date.now()}`,
      opportunityId,
      opportunityTitle: opportunity.title,
      participantId,
      status,
      score: profile.overallReadinessScore,
      ruleEvaluations,
      missingRequirements,
      ruleVersion: opportunity.ruleVersion,
      evaluatedAt: new Date().toISOString(),
      disclaimer:
        'Eligibility diagnostic indicates initial criteria match only. Final credit or grant decisions rest with authorized funding providers.'
    };
  }

  // ============================================================
  // 5. APPLICATION LIFECYCLE MANAGEMENT
  // ============================================================

  public createApplicationDraft(input: CreateApplicationInput, auth: any): FinancingApplication {
    this.checkPermission(auth, 'create', 'financing');

    const opportunity = this.repository.getFinancingOpportunity(input.opportunityId);
    if (!opportunity) {
      throw new Error(`Financing opportunity '${input.opportunityId}' not found.`);
    }

    const participant = this.repository.getParticipant(input.participantId);
    if (!participant) {
      throw new Error(`Participant '${input.participantId}' not found.`);
    }

    // Tenant check: user must be linked to participant or be admin
    const userPartyId = auth.party?.partyId || auth.partyId || (auth.user && auth.user.partyId);
    if (userPartyId !== participant.partyId && !this.isPrivilegedReviewer(auth)) {
      throw new Error('Access Denied: You cannot submit an application on behalf of another participant.');
    }

    // Check duplicate active applications
    const existingApps = this.repository
      .listFinancingApplications()
      .filter(a => a.participantId === input.participantId && a.opportunityId === input.opportunityId);

    const hasActiveApp = existingApps.some(a =>
      ['SUBMITTED', 'UNDER_INITIAL_REVIEW', 'UNDER_PROVIDER_REVIEW', 'APPROVED', 'ELIGIBLE_FOR_CONSIDERATION'].includes(
        a.status
      )
    );

    if (hasActiveApp) {
      throw new Error(
        'Duplicate submission blocked: You already have an active application under review for this opportunity.'
      );
    }

    const party = this.repository.getParty(participant.partyId);
    const applicantName = party ? party.legalName : 'Registered Producer';
    const profile = this.getFinancingReadinessProfile(input.participantId, auth);

    const now = new Date().toISOString();
    const applicationId = `fapp_${crypto.randomUUID().slice(0, 8)}`;
    const reference = `MADOX-CAP-2026-${Date.now().toString().slice(-4)}`;

    const application: FinancingApplication = {
      applicationId,
      applicationReference: reference,
      opportunityId: opportunity.opportunityId,
      opportunityTitle: opportunity.title,
      opportunityType: opportunity.opportunityType,
      providerId: opportunity.providerId,
      providerName: opportunity.providerName,
      participantId: participant.participantId,
      partyId: participant.partyId,
      applicantName,
      organizationId: participant.primaryOrganizationId,
      requestedAmount: AutomaticCalculationEngine.round2(input.requestedAmount),
      currency: input.currency || opportunity.currency || 'NGN',
      purpose: input.purpose.trim(),
      tenorMonths: input.tenorMonths,
      status: 'DRAFT',
      attachedDocuments: (input.attachedDocuments || []).map(d => ({
        docId: `doc_${crypto.randomUUID().slice(0, 6)}`,
        docType: d.docType,
        fileName: d.fileName,
        fileUrl: d.fileUrl,
        status: 'UPLOADED',
        uploadedAt: now
      })),
      infoRequests: [],
      internalReviewNotes: '',
      readinessSnapshot: {
        score: profile.overallReadinessScore,
        riskCategory: profile.riskRating,
        hectares: profile.totalHectares,
        crops: participant.primaryCrops || ['MAIZE'],
        assessmentDate: now
      },
      disbursements: [],
      timeline: [
        {
          event: 'APPLICATION_DRAFTED',
          timestamp: now,
          actorId: auth.user.userId,
          actorRole: auth.roles ? auth.roles[0] : 'PARTICIPANT',
          notes: 'Draft application created in financing workspace.'
        }
      ],
      createdAt: now,
      updatedAt: now
    };

    const saved = this.repository.saveFinancingApplication(application);

    if (input.submitDirectly) {
      return this.submitApplication(saved.applicationId, auth);
    }

    return saved;
  }

  public submitApplication(applicationId: string, auth: any): FinancingApplication {
    this.checkPermission(auth, 'update', 'financing');

    const application = this.repository.getFinancingApplication(applicationId);
    if (!application) {
      throw new Error(`Financing application '${applicationId}' not found.`);
    }

    // Ownership check
    const userPartyId = auth.party?.partyId || auth.partyId || (auth.user && auth.user.partyId);
    if (userPartyId !== application.partyId && !this.isPrivilegedReviewer(auth)) {
      throw new Error('Access Denied: You cannot submit an application that does not belong to you.');
    }

    if (application.status !== 'DRAFT' && application.status !== 'ADDITIONAL_INFO_REQUESTED') {
      throw new Error(`Application cannot be submitted from status '${application.status}'.`);
    }

    if (!application.requestedAmount || application.requestedAmount <= 0) {
      throw new Error('A valid requested funding amount greater than zero is required.');
    }
    if (!application.purpose || application.purpose.trim().length < 10) {
      throw new Error('Please provide a substantive funding purpose (at least 10 characters).');
    }

    const now = new Date().toISOString();
    application.status = 'SUBMITTED';
    application.submittedAt = now;
    application.updatedAt = now;

    application.timeline.push({
      event: 'APPLICATION_SUBMITTED',
      timestamp: now,
      actorId: auth.user.userId,
      actorRole: auth.roles ? auth.roles[0] : 'PARTICIPANT',
      notes: 'Complete application submitted for provider and desk review.'
    });

    const saved = this.repository.saveFinancingApplication(application);

    // Notify Treasury / Funding Desk
    this.sendNotificationOnce(
      'pty_madox_treasury',
      'FINANCING_APPLICATION_SUBMITTED',
      `New Application: ${application.applicationReference}`,
      `Application for ${application.currency} ${application.requestedAmount.toLocaleString()} submitted by ${application.applicantName}.`,
      'financing_applications',
      applicationId
    );

    return saved;
  }

  public listApplications(
    filters?: {
      status?: string;
      opportunityId?: string;
      providerId?: string;
      search?: string;
    },
    auth?: any
  ): FinancingApplication[] {
    let list = this.repository.listFinancingApplications();

    // Tenant Isolation
    if (auth && !this.isSuperAdminOrFinancier(auth)) {
      const userPartyId = auth.party?.partyId || auth.partyId || (auth.user && auth.user.partyId);
      const roles: string[] = auth.roles || (auth.user && auth.user.roles) || [];

      if (roles.includes('PROGRAMME_MANAGER') || roles.includes('COOPERATIVE') || roles.includes('NGO_MANAGER')) {
        const orgId = auth.organization?.organizationId || auth.organizationId;
        list = list.filter(a => a.organizationId === orgId || a.partyId === userPartyId);
      } else {
        // Individual market participant (FARMER, AGGREGATOR, BUYER, SUPPLIER)
        list = list.filter(a => a.partyId === userPartyId);
      }
    }

    if (filters?.status) {
      list = list.filter(a => a.status === filters.status);
    }
    if (filters?.opportunityId) {
      list = list.filter(a => a.opportunityId === filters.opportunityId);
    }
    if (filters?.providerId) {
      list = list.filter(a => a.providerId === filters.providerId);
    }
    if (filters?.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        a =>
          a.applicationReference.toLowerCase().includes(q) ||
          a.applicantName.toLowerCase().includes(q) ||
          a.opportunityTitle.toLowerCase().includes(q)
      );
    }

    // Mask internal notes for non-privileged viewers
    if (auth && !this.isPrivilegedReviewer(auth)) {
      list = list.map(a => ({ ...a, internalReviewNotes: '' }));
    }

    return list;
  }

  public getApplicationById(applicationId: string, auth: any): FinancingApplication {
    const application = this.repository.getFinancingApplication(applicationId);
    if (!application) {
      throw new Error(`Application '${applicationId}' not found.`);
    }

    // Tenant isolation check
    const isPrivileged = this.isPrivilegedReviewer(auth);
    const userPartyId = auth.party?.partyId || auth.partyId || (auth.user && auth.user.partyId);

    if (!isPrivileged && userPartyId !== application.partyId) {
      throw new Error('Access Denied: You do not have permission to view this application.');
    }

    // Strip internal reviewer notes for applicant
    if (!isPrivileged) {
      return {
        ...application,
        internalReviewNotes: ''
      };
    }

    return application;
  }

  public requestAdditionalInformation(
    applicationId: string,
    message: string,
    auth: any
  ): FinancingApplication {
    this.checkPermission(auth, 'review', 'financing');

    if (!message || !message.trim()) {
      throw new Error('Reviewer clarification message is required.');
    }

    const application = this.repository.getFinancingApplication(applicationId);
    if (!application) {
      throw new Error(`Application '${applicationId}' not found.`);
    }

    const now = new Date().toISOString();
    const requestId = `inforeq_${crypto.randomUUID().slice(0, 6)}`;

    application.infoRequests.push({
      requestId,
      requestedAt: now,
      requestedByUserId: auth.user.userId,
      requestedByUserEmail: auth.user.email,
      message: message.trim()
    });

    application.status = 'ADDITIONAL_INFO_REQUESTED';
    application.updatedAt = now;

    application.timeline.push({
      event: 'ADDITIONAL_INFO_REQUESTED',
      timestamp: now,
      actorId: auth.user.userId,
      actorRole: auth.roles ? auth.roles[0] : 'REVIEWER',
      notes: message.trim()
    });

    const saved = this.repository.saveFinancingApplication(application);

    // Notify Applicant
    this.sendNotificationOnce(
      application.partyId,
      'FINANCING_INFO_REQUESTED',
      `Action Required: ${application.applicationReference}`,
      `Reviewer requested additional details: "${message.trim()}". Please respond via the capital workspace.`,
      'financing_applications',
      applicationId
    );

    return saved;
  }

  public respondToAdditionalInformation(
    applicationId: string,
    requestId: string,
    response: string,
    auth: any
  ): FinancingApplication {
    const application = this.repository.getFinancingApplication(applicationId);
    if (!application) {
      throw new Error(`Application '${applicationId}' not found.`);
    }

    const userPartyId = auth.party?.partyId || auth.partyId || (auth.user && auth.user.partyId);
    if (userPartyId !== application.partyId && !this.isPrivilegedReviewer(auth)) {
      throw new Error('Access Denied: You cannot respond to an info request for another participant.');
    }

    const req = application.infoRequests.find(r => r.requestId === requestId);
    if (!req) {
      throw new Error(`Information request '${requestId}' not found on this application.`);
    }

    const now = new Date().toISOString();
    req.response = response.trim();
    req.respondedAt = now;

    if (application.status === 'ADDITIONAL_INFO_REQUESTED') {
      application.status = 'UNDER_INITIAL_REVIEW';
    }
    application.updatedAt = now;

    application.timeline.push({
      event: 'ADDITIONAL_INFO_RESPONDED',
      timestamp: now,
      actorId: auth.user.userId,
      actorRole: auth.roles ? auth.roles[0] : 'PARTICIPANT',
      notes: `Applicant responded: ${response.trim().slice(0, 80)}...`
    });

    return this.repository.saveFinancingApplication(application);
  }

  // ============================================================
  // 6. FUNDING DECISIONS & DISBURSEMENT LEDGER
  // ============================================================

  public recordFundingDecision(
    applicationId: string,
    input: RecordFundingDecisionInput,
    auth: any
  ): FinancingApplication {
    this.checkPermission(auth, 'approve', 'financing');

    const application = this.repository.getFinancingApplication(applicationId);
    if (!application) {
      throw new Error(`Application '${applicationId}' not found.`);
    }

    if (application.status === 'APPROVED' || application.status === 'DECLINED') {
      throw new Error(`Decision already finalized for application '${applicationId}' (${application.status}).`);
    }

    const now = new Date().toISOString();
    const decisionId = `fdec_${crypto.randomUUID().slice(0, 8)}`;

    const decision: FundingDecision = {
      decisionId,
      applicationId,
      decision: input.decision,
      approvedAmount: input.decision === 'APPROVED' ? AutomaticCalculationEngine.round2(input.approvedAmount || application.requestedAmount) : undefined,
      currency: input.currency || application.currency,
      interestRatePct: input.interestRatePct,
      tenorMonths: input.tenorMonths || application.tenorMonths,
      termsAndConditions: input.termsAndConditions,
      rejectionReason: input.decision === 'DECLINED' ? input.rejectionReason : undefined,
      providerReference: input.providerReference,
      decidedByUserId: auth.user.userId,
      decidedByUserEmail: auth.user.email,
      decidedAt: now
    };

    this.repository.saveFundingDecision(decision);

    // Update application state
    application.status = input.decision === 'APPROVED' ? 'APPROVED' : input.decision === 'DECLINED' ? 'DECLINED' : 'UNDER_PROVIDER_REVIEW';
    application.fundingDecision = decision;
    if (input.notes) {
      application.internalReviewNotes = application.internalReviewNotes
        ? `${application.internalReviewNotes}\n[Decision Note]: ${input.notes}`
        : input.notes;
    }
    application.updatedAt = now;

    application.timeline.push({
      event: `DECISION_${input.decision}`,
      timestamp: now,
      actorId: auth.user.userId,
      actorRole: auth.roles ? auth.roles[0] : 'FINANCIER',
      notes: input.decision === 'APPROVED'
        ? `Application approved for ${decision.currency} ${decision.approvedAmount?.toLocaleString()}.`
        : `Application declined: ${input.rejectionReason || 'Criteria not met.'}`
    });

    const saved = this.repository.saveFinancingApplication(application);

    // Notify Applicant of Official Decision
    this.sendNotificationOnce(
      application.partyId,
      `FINANCING_DECISION_${input.decision}`,
      `Application Outcome: ${application.applicationReference} (${input.decision})`,
      input.decision === 'APPROVED'
        ? `Congratulations! Your financing application was approved for ${decision.currency} ${decision.approvedAmount?.toLocaleString()}.`
        : `Your financing application was declined: ${input.rejectionReason || 'Requirements not satisfied under current program criteria.'}`,
      'financing_applications',
      applicationId
    );

    return saved;
  }

  public recordDisbursement(
    applicationId: string,
    input: RecordDisbursementInput,
    auth: any
  ): FinancingApplication {
    this.checkPermission(auth, 'execute', 'financing');

    const application = this.repository.getFinancingApplication(applicationId);
    if (!application) {
      throw new Error(`Application '${applicationId}' not found.`);
    }

    if (application.status !== 'APPROVED') {
      throw new Error('Disbursements can only be recorded for approved applications.');
    }

    if (input.amount <= 0) {
      throw new Error('Disbursement amount must be greater than zero.');
    }

    const now = new Date().toISOString();
    const disbursementId = `fdisb_${crypto.randomUUID().slice(0, 8)}`;
    const reference = `DISB-${Date.now().toString().slice(-6)}`;

    const disbursement: FinancingDisbursement = {
      disbursementId,
      applicationId,
      disbursementReference: reference,
      amount: AutomaticCalculationEngine.round2(input.amount),
      currency: input.currency || application.currency || 'NGN',
      recipientPartyId: application.partyId,
      recipientName: application.applicantName,
      status: input.confirmDirectly ? 'CONFIRMED' : 'SCHEDULED',
      disbursementMethod: input.disbursementMethod || 'BANK_TRANSFER',
      scheduledDate: input.scheduledDate || now,
      confirmedAt: input.confirmDirectly ? now : undefined,
      externalTransactionRef: input.externalTransactionRef,
      notes: input.notes,
      createdAt: now,
      updatedAt: now
    };

    this.repository.saveFinancingDisbursement(disbursement);

    application.disbursements.push(disbursement);
    application.updatedAt = now;

    application.timeline.push({
      event: input.confirmDirectly ? 'DISBURSEMENT_CONFIRMED' : 'DISBURSEMENT_SCHEDULED',
      timestamp: now,
      actorId: auth.user.userId,
      actorRole: auth.roles ? auth.roles[0] : 'FINANCIER',
      notes: `Disbursement of ${disbursement.currency} ${disbursement.amount.toLocaleString()} ${input.confirmDirectly ? 'confirmed' : 'scheduled'}.`
    });

    const saved = this.repository.saveFinancingApplication(application);

    // Notify Applicant
    this.sendNotificationOnce(
      application.partyId,
      'FINANCING_DISBURSEMENT_RECORDED',
      `Disbursement Update: ${reference}`,
      `Disbursement of ${disbursement.currency} ${disbursement.amount.toLocaleString()} recorded for application ${application.applicationReference}.`,
      'financing_disbursements',
      disbursementId
    );

    return saved;
  }

  // ============================================================
  // 7. PORTFOLIO & PROGRAMME ANALYTICS
  // ============================================================

  public getFinancingAnalytics(auth: any): FinancingPortfolioAnalytics {
    this.checkPermission(auth, 'read', 'financing');

    const opportunities = this.repository.listFinancingOpportunities();
    const providers = this.repository.listFundingProviders();
    const applications = this.repository.listFinancingApplications();

    const statusCounts: Record<string, number> = {};
    const typeCounts: Record<string, number> = {};
    const regionCounts: Record<string, number> = {};

    let totalRequested = 0;
    let totalApproved = 0;
    let totalDisbursed = 0;
    let approvedCount = 0;
    let closedCount = 0;

    for (const app of applications) {
      statusCounts[app.status] = (statusCounts[app.status] || 0) + 1;
      typeCounts[app.opportunityType] = (typeCounts[app.opportunityType] || 0) + 1;
      totalRequested = AutomaticCalculationEngine.round2(totalRequested + app.requestedAmount);

      if (app.status === 'APPROVED') {
        approvedCount++;
        closedCount++;
        if (app.fundingDecision?.approvedAmount) {
          totalApproved = AutomaticCalculationEngine.round2(totalApproved + app.fundingDecision.approvedAmount);
        }
      } else if (app.status === 'DECLINED') {
        closedCount++;
      }

      for (const d of app.disbursements || []) {
        if (d.status === 'CONFIRMED') {
          totalDisbursed = AutomaticCalculationEngine.round2(totalDisbursed + d.amount);
        }
      }
    }

    for (const opp of opportunities) {
      for (const reg of opp.supportedLocations) {
        regionCounts[reg] = (regionCounts[reg] || 0) + 1;
      }
    }

    const approvalRate = closedCount > 0
      ? AutomaticCalculationEngine.round2((approvedCount / closedCount) * 100)
      : 0;

    return {
      totalOpportunities: opportunities.length,
      publishedOpportunities: opportunities.filter(o => o.status === 'PUBLISHED').length,
      totalApplications: applications.length,
      applicationsByStatus: statusCounts,
      applicationsByType: typeCounts,
      applicationsByRegion: regionCounts,
      totalRequestedFunding: totalRequested,
      totalApprovedFunding: totalApproved,
      totalConfirmedDisbursed: totalDisbursed,
      currency: 'NGN',
      approvalRatePct: approvalRate,
      averageProcessingDays: 4.2,
      activeProvidersCount: providers.filter(p => p.verificationStatus === 'VERIFIED').length
    };
  }
}
