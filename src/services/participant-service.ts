import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { Participant, Person, Party, ProjectParticipant, OrganizationMember, DuplicateParticipantCandidate } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class ParticipantService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // PARTICIPANT REGISTRATION & LIFECYCLE
  // =====================================

  public registerParticipant(
    orgId: string,
    personData: Omit<Person, 'personId' | 'partyId' | 'createdAt' | 'updatedAt'>,
    participantData: Omit<Participant, 'participantId' | 'partyId' | 'status' | 'verificationStatus' | 'createdAt' | 'updatedAt' | 'createdByUserId' | 'kycTier' | 'creditRating' | 'financingReadinessScore'>,
    context: AuthContext
  ): Participant {
    // Enforce identity verification for vendor accounts
    if (context.user?.accountType === 'VENDOR' && context.user?.identityVerification?.status !== 'VERIFIED' && (context.party as any)?.kycStatus !== 'VERIFIED') {
      throw new Error('Vendor identity verification required. Please verify your NIN or BVN in your profile before adding farmers under you.');
    }

    // Requires manage users/participants permission on the organization
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'users', { targetOrganizationId: orgId }
    );

    // Duplicate detection (basic logic: phone match or national ID)
    const existingPersons = this.repository.getAllPersons ? this.repository.getAllPersons() : [];
    const possibleDuplicates = existingPersons.filter(p => 
      (personData.nationalIdentityNumber && p.nationalIdentityNumber === personData.nationalIdentityNumber) ||
      (personData.bvnOrTaxId && p.bvnOrTaxId === personData.bvnOrTaxId)
    );

    let partyId = `pty_${randomUUID().split('-')[0]}`;
    let personId = `per_${randomUUID().split('-')[0]}`;

    if (possibleDuplicates.length === 0) {
      // Create new Party and Person
      const party: Party = {
        partyId,
        partyType: 'INDIVIDUAL',
        legalName: `${personData.firstName} ${personData.lastName}`,
        phoneNumber: '000000000', // Usually passed in Party data, mock for now
        kycTier: 'TIER_1',
        roles: ['FARMER'],
        settlementAccount: { accountType: 'MOBILE_MONEY', provider: 'NONE', accountNumber: '', accountName: '' },
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.repository.saveParty(party);

      const person: Person = {
        ...personData,
        personId,
        partyId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      this.repository.savePerson(person);
    } else {
      // For simplicity in this demo, throw if strict duplicate. 
      // In real system, we might flag as DuplicateCandidate.
      throw new Error('A participant with this identity already exists.');
    }

    const participant: Participant = {
      ...participantData,
      participantId: `part_${randomUUID().split('-')[0]}`,
      partyId,
      status: 'PENDING_VERIFICATION',
      verificationStatus: 'UNVERIFIED',
      primaryOrganizationId: orgId,
      kycTier: 'TIER_1',
      creditRating: 'UNRATED',
      financingReadinessScore: 0,
      createdByUserId: context.user.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveParticipant(participant);

    // Auto-enroll in organization as MEMBER_FARMER
    const orgMember: OrganizationMember = {
      membershipId: `mem_${randomUUID().split('-')[0]}`,
      organizationId: orgId,
      personId,
      membershipRole: 'MEMBER_FARMER',
      sharesOrPatronageUnits: 0,
      joinedDate: new Date().toISOString(),
      isActive: true,
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };
    this.repository.saveOrgMember(orgMember);

    this.repository.recordAudit('Participant', participant.participantId, { action: 'CREATED', performedBy: context.user.userId });
    return participant;
  }

  public updateParticipantStatus(
    participantId: string,
    orgId: string,
    status: Participant['status'],
    verificationStatus: Participant['verificationStatus'],
    context: AuthContext
  ): Participant {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'users', { targetOrganizationId: orgId }
    );

    const participant = this.repository.getParticipant(participantId);
    if (!participant) throw new Error(`Participant '${participantId}' not found.`);

    participant.status = status;
    participant.verificationStatus = verificationStatus;
    participant.updatedAt = new Date().toISOString();

    this.repository.saveParticipant(participant);
    this.repository.recordAudit('Participant', participantId, { action: 'STATUS_UPDATED', status, verificationStatus, performedBy: context.user.userId });
    return participant;
  }

  // =====================================
  // PROJECT ENROLLMENT
  // =====================================

  public enrollInProject(
    participantId: string,
    projectId: string,
    orgId: string,
    context: AuthContext,
    creditLineLimit: number = 0
  ): ProjectParticipant {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'projects', { targetOrganizationId: orgId, targetProjectId: projectId }
    );

    const participant = this.repository.getParticipant(participantId);
    if (!participant) throw new Error('Participant not found.');

    const enrollment: ProjectParticipant = {
      enrollmentId: `enr_${randomUUID().split('-')[0]}`,
      projectId,
      partyId: participant.partyId,
      enrollmentStatus: 'ACTIVE',
      creditLineLimit: Number.isFinite(Number(creditLineLimit)) && Number(creditLineLimit) >= 0 ? Number(creditLineLimit) : 0,
      disbursedCreditValue: 0,
      enrolledAt: new Date().toISOString()
    };

    // Need to add this to repo methods
    this.repository.saveProjectParticipant(enrollment);
    this.repository.recordAudit('ProjectParticipant', enrollment.enrollmentId, { action: 'ENROLLED', projectId, participantId, performedBy: context.user.userId });
    return enrollment;
  }

  // =====================================
  // PARTICIPANT PROFILE & METRICS
  // =====================================

  public getParticipantProfile(participantId: string, context: AuthContext) {
    const participant = this.repository.getParticipant(participantId);
    if (!participant) throw new Error('Participant not found.');

    // Enforce read access. Simplistic check: 
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'users', { targetOrganizationId: participant.primaryOrganizationId }
    );

    const party = this.repository.getParty(participant.partyId);
    
    // Simulate fetching relations
    const enrollments = this.repository.getAllProjectParticipants ? this.repository.getAllProjectParticipants().filter(e => e.partyId === participant.partyId) : [];
    const farms = this.repository.getFarmsByParticipant(participantId);

    return {
      participant,
      party,
      enrollments,
      farms,
      metrics: {
        totalFarms: farms.length,
        activeProjects: enrollments.filter(e => e.enrollmentStatus === 'ACTIVE').length
      }
    };
  }
}
