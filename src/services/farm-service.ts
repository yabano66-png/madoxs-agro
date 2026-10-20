import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { Farm, Field, GeoCoordinate, CropCycle } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class FarmService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // FARM MANAGEMENT
  // =====================================

  public registerFarm(
    participantId: string,
    orgId: string,
    farmData: Omit<Farm, 'farmId' | 'participantId' | 'status' | 'verificationStatus' | 'createdByUserId' | 'createdAt' | 'updatedAt'>,
    context: AuthContext
  ): Farm {
    // Enforce identity verification for vendor accounts
    if (context.user?.accountType === 'VENDOR' && context.user?.identityVerification?.status !== 'VERIFIED' && (context.party as any)?.kycStatus !== 'VERIFIED') {
      throw new Error('Vendor identity verification required. Please verify your NIN or BVN in your profile before registering farms.');
    }

    // Requires manage access on target organization/project
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'farms', { targetOrganizationId: orgId, targetProjectId: farmData.projectId }
    );

    const participant = this.repository.getParticipant(participantId);
    if (!participant) throw new Error('Participant not found.');

    const farm: Farm = {
      ...farmData,
      farmId: `frm_${randomUUID().split('-')[0]}`,
      participantId,
      organizationId: orgId,
      status: 'PENDING_VERIFICATION',
      verificationStatus: 'UNVERIFIED',
      createdByUserId: context.user.userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveFarm(farm);
    return farm;
  }

  public updateFarmStatus(
    farmId: string,
    orgId: string,
    status: Farm['status'],
    verificationStatus: Farm['verificationStatus'],
    context: AuthContext
  ): Farm {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'farms', { targetOrganizationId: orgId }
    );

    const farm = this.repository.getFarm(farmId);
    if (!farm) throw new Error('Farm not found.');

    farm.status = status;
    farm.verificationStatus = verificationStatus;
    farm.updatedAt = new Date().toISOString();

    this.repository.saveFarm(farm);
    return farm;
  }

  // =====================================
  // FIELD MANAGEMENT
  // =====================================

  public registerField(
    farmId: string,
    orgId: string,
    fieldData: Omit<Field, 'fieldId' | 'farmId' | 'status' | 'verificationStatus' | 'createdAt' | 'updatedAt'>,
    context: AuthContext
  ): Field {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'farms', { targetOrganizationId: orgId }
    );

    const farm = this.repository.getFarm(farmId);
    if (!farm) throw new Error('Farm not found.');

    const field: Field = {
      ...fieldData,
      fieldId: `fld_${randomUUID().split('-')[0]}`,
      farmId,
      status: 'ACTIVE',
      verificationStatus: 'UNVERIFIED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveField(field);
    return field;
  }

  // =====================================
  // CROP CYCLE MANAGEMENT
  // =====================================

  public addCropCycle(
    fieldId: string,
    orgId: string,
    cycleData: Omit<CropCycle, 'cropCycleId' | 'fieldId' | 'status' | 'verificationStatus' | 'expectedProductionMt' | 'createdAt' | 'updatedAt'>,
    context: AuthContext
  ): CropCycle {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'farms', { targetOrganizationId: orgId }
    );

    const field = this.repository.getField(fieldId);
    if (!field) throw new Error('Field not found.');

    const cycle: CropCycle = {
      ...cycleData,
      cropCycleId: `cyc_${randomUUID().split('-')[0]}`,
      fieldId,
      status: 'PLANNED',
      verificationStatus: 'UNVERIFIED',
      expectedProductionMt: cycleData.cultivatedAreaHa * cycleData.expectedYieldMtPerHa,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveCropCycle(cycle);
    return cycle;
  }

  // =====================================
  // VIEWS
  // =====================================

  public getFarmDashboard(farmId: string, context: AuthContext) {
    const farm = this.repository.getFarm(farmId);
    if (!farm) throw new Error('Farm not found.');

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'farms', { targetOrganizationId: farm.organizationId, targetProjectId: farm.projectId }
    );

    const fields = this.repository.getFieldsForFarm(farmId);
    const participant = this.repository.getParticipant(farm.participantId);
    const party = participant ? this.repository.getParty(participant.partyId) : null;
    
    let allCropCycles: CropCycle[] = [];
    for (const f of fields) {
      allCropCycles.push(...this.repository.getCropCyclesForField(f.fieldId));
    }

    return {
      farm,
      fields,
      participant,
      ownerName: party?.legalName || 'Unknown Owner',
      cropCycles: allCropCycles,
      metrics: {
        totalFields: fields.length,
        totalAreaHa: fields.reduce((sum, f) => sum + f.calculatedAreaHa, 0),
        activeCrops: allCropCycles.filter(c => !['COMPLETED', 'CROP_FAILURE'].includes(c.status)).length
      }
    };
  }
}
