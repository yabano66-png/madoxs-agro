import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { CropCycle, AgronomicActivity, HarvestEvent, InputUsage, GeoCoordinate } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class ProductionService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // CROP CYCLE MANAGEMENT
  // =====================================

  public updateCropCycleStatus(
    cropCycleId: string,
    orgId: string,
    status: CropCycle['status'],
    verificationStatus: CropCycle['verificationStatus'],
    context: AuthContext
  ): CropCycle {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'farms', { targetOrganizationId: orgId }
    );

    const cycle = this.repository.getCropCycle(cropCycleId);
    if (!cycle) throw new Error('Crop cycle not found.');

    cycle.status = status;
    cycle.verificationStatus = verificationStatus;
    cycle.updatedAt = new Date().toISOString();

    this.repository.saveCropCycle(cycle);
    return cycle;
  }

  // =====================================
  // AGRONOMIC ACTIVITIES
  // =====================================

  public recordActivity(
    cropCycleId: string,
    orgId: string,
    activityData: {
      activityType: AgronomicActivity['activityType'];
      activityDate: string;
      inputsUsed?: InputUsage[];
      observations?: string;
      costIncurred?: number;
      geoPoint?: GeoCoordinate;
    },
    context: AuthContext
  ): AgronomicActivity {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'farms', { targetOrganizationId: orgId }
    );

    const cycle = this.repository.getCropCycle(cropCycleId);
    if (!cycle) throw new Error('Crop cycle not found.');

    const activity: AgronomicActivity = {
      ...activityData,
      activityId: `act_${randomUUID().split('-')[0]}`,
      cropCycleId,
      recordedByUserId: context.user.userId,
      verificationStatus: 'UNVERIFIED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveAgronomicActivity(activity);
    
    // Auto-update cycle status if planting or harvesting
    if (activity.activityType === 'PLANTING' && cycle.status === 'PLANNED') {
      cycle.status = 'PLANTED';
      cycle.sowingDate = activity.activityDate;
      this.repository.saveCropCycle(cycle);
    } else if (activity.activityType === 'HARVESTING' && !['HARVESTING', 'COMPLETED'].includes(cycle.status)) {
      cycle.status = 'HARVESTING';
      this.repository.saveCropCycle(cycle);
    }

    return activity;
  }

  // =====================================
  // HARVEST & PRODUCTION
  // =====================================

  public recordHarvest(
    cropCycleId: string,
    orgId: string,
    harvestData: {
      harvestDate: string;
      grossBags?: number;
      tareBagWeightKg?: number;
      fieldMoisturePct?: number;
      recordedNetWeightKg: number;
      qualityGrade?: string;
      geoPoint?: GeoCoordinate;
    },
    context: AuthContext
  ): HarvestEvent {
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'farms', { targetOrganizationId: orgId }
    );

    const cycle = this.repository.getCropCycle(cropCycleId);
    if (!cycle) throw new Error('Crop cycle not found.');

    const harvest: HarvestEvent = {
      ...harvestData,
      harvestEventId: `hvt_${randomUUID().split('-')[0]}`,
      cropCycleId,
      recordedByUserId: context.user.userId,
      verificationStatus: 'UNVERIFIED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveHarvestEvent(harvest);

    // Update actual production MT on the cycle
    const allHarvests = this.repository.getHarvestEventsForCycle(cropCycleId);
    const totalKg = allHarvests.reduce((sum, h) => sum + h.recordedNetWeightKg, 0);
    cycle.actualProductionMt = totalKg / 1000;
    cycle.actualHarvestDate = harvestData.harvestDate;
    
    if (cycle.status !== 'COMPLETED') {
      cycle.status = 'HARVESTING';
    }
    
    this.repository.saveCropCycle(cycle);

    return harvest;
  }

  // =====================================
  // VIEWS / METRICS
  // =====================================

  public getProductionDashboard(cropCycleId: string, context: AuthContext) {
    const cycle = this.repository.getCropCycle(cropCycleId);
    if (!cycle) throw new Error('Crop cycle not found.');

    const field = this.repository.getField(cycle.fieldId);
    if (!field) throw new Error('Field not found.');
    
    const farm = this.repository.getFarm(field.farmId);
    if (!farm) throw new Error('Farm not found.');

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'read', 'farms', { targetOrganizationId: farm.organizationId, targetProjectId: farm.projectId }
    );

    // Filter activities for this cycle
    const activities = this.repository.getActivitiesForCycle(cropCycleId);

    const harvests = this.repository.getHarvestEventsForCycle(cropCycleId);

    // Calculate Variance and Achievement
    const expected = cycle.expectedProductionMt || 0;
    const actual = cycle.actualProductionMt || 0;
    const varianceMt = actual - expected;
    const achievementPct = expected > 0 ? (actual / expected) * 100 : 0;
    const currentYield = actual > 0 && cycle.cultivatedAreaHa > 0 ? actual / cycle.cultivatedAreaHa : 0;

    return {
      farm,
      field,
      cycle,
      activities: activities.sort((a, b) => new Date(b.activityDate).getTime() - new Date(a.activityDate).getTime()),
      harvests: harvests.sort((a, b) => new Date(b.harvestDate).getTime() - new Date(a.harvestDate).getTime()),
      metrics: {
        expectedProductionMt: expected,
        actualProductionMt: actual,
        varianceMt,
        achievementPct,
        currentYieldMtPerHa: currentYield
      }
    };
  }
}
