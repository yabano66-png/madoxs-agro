import { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { HarvestEvent, CommodityLot, InspectionRecord } from '../types/entities.ts';
import { randomUUID } from 'node:crypto';

export class HarvestCommodityService {
  private repository: MatipRepository;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository) {
    this.repository = repository;
    this.authService = new AuthorizationService(repository);
  }

  // =====================================
  // HARVEST MANAGEMENT
  // =====================================

  public verifyHarvest(
    harvestEventId: string,
    status: 'VERIFIED' | 'REJECTED',
    context: AuthContext
  ): HarvestEvent {
    let harvest: HarvestEvent | undefined;
    for (const [, cycle] of (this.repository as any).cropCycles.entries()) {
      const h = this.repository.getHarvestEventsForCycle(cycle.cropCycleId).find(he => he.harvestEventId === harvestEventId);
      if (h) {
        harvest = h;
        break;
      }
    }

    if (!harvest) {
      throw new Error('Harvest not found');
    }

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'farms' // Supervisor/Admin
    );

    harvest.verificationStatus = status;
    harvest.updatedAt = new Date().toISOString();
    
    // We can't save it without knowing its cropCycleId to replace it in the repository,
    // actually repository doesn't have a direct saveHarvestEvent, it might be in production service.
    return harvest;
  }

  // =====================================
  // COMMODITY LOT CREATION
  // =====================================

  public createCommodityLotFromHarvest(
    harvestEventId: string,
    commodityCode: string,
    context: AuthContext
  ): CommodityLot {
    // Enforce identity verification for vendor accounts
    if (context.user?.accountType === 'VENDOR' && context.user?.identityVerification?.status !== 'VERIFIED') {
      throw new Error('Vendor identity verification required. Please verify your NIN or BVN in your profile before creating commodity lots.');
    }

    // 1. Fetch the HarvestEvent.
    // In our simplified mock, let's fetch all harvests and find it.
    let harvest: HarvestEvent | undefined;
    for (const [, cycle] of (this.repository as any).cropCycles.entries()) {
      const h = this.repository.getHarvestEventsForCycle(cycle.cropCycleId).find(he => he.harvestEventId === harvestEventId);
      if (h) {
        harvest = h;
        break;
      }
    }

    if (!harvest) throw new Error('Harvest event not found.');
    if (harvest.verificationStatus !== 'VERIFIED') throw new Error('Harvest must be verified before lot creation.');

    // 2. Auth Check
    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'inventory'
    );

    // 3. Find parent relationships for traceability
    const cycle = (this.repository as any).cropCycles.get(harvest.cropCycleId);
    const field = cycle ? (this.repository as any).fields.get(cycle.fieldId) : undefined;
    const farm = field ? (this.repository as any).farms.get(field.farmId) : undefined;
    const participantId = farm ? farm.participantId : undefined;

    // 4. Create the Lot
    const lotCode = `LOT-${new Date().getFullYear()}-${context.organization?.organizationId || 'MADOX'}-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
    
    const lot: CommodityLot = {
      lotId: `lot_${randomUUID().split('-')[0]}`,
      lotCode,
      commodityCode,
      harvestEventId: harvest.harvestEventId,
      cropCycleId: harvest.cropCycleId,
      fieldId: field?.fieldId,
      originFarmId: farm?.farmId,
      participantId,
      organizationId: context.organization?.organizationId,
      harvestDate: harvest.harvestDate,
      initialWeightKg: harvest.recordedNetWeightKg,
      currentAvailableWeightKg: harvest.recordedNetWeightKg,
      lotStatus: 'CREATED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.repository.saveCommodityLot(lot);
    this.repository.recordAudit('CommodityLot', lot.lotId, { action: 'CREATED_FROM_HARVEST', performedBy: context.user.userId });
    
    return lot;
  }

  // =====================================
  // QUALITY & GRADING
  // =====================================

  public recordInspection(
    lotId: string,
    data: Omit<InspectionRecord, 'inspectionId' | 'lotId' | 'inspectorPartyId' | 'inspectedAt'>,
    context: AuthContext
  ): InspectionRecord {
    const lot = this.repository.getCommodityLot(lotId);
    if (!lot) throw new Error('Lot not found.');

    this.authService.enforce(
      { userId: context.user.userId, partyId: context.user.partyId, roles: context.roles, organizationId: context.organization?.organizationId },
      'manage', 'inventory'
    );

    const record: InspectionRecord = {
      ...data,
      inspectionId: `ins_${randomUUID().split('-')[0]}`,
      lotId,
      inspectorPartyId: context.user.partyId,
      inspectedAt: new Date().toISOString()
    };

    this.repository.saveInspectionRecord(record);

    // If accepted, update the lot's grade and status
    if (record.decision === 'ACCEPTED') {
      lot.qualityGrade = record.assignedGrade;
      if (lot.lotStatus === 'CREATED') {
        lot.lotStatus = 'VERIFIED';
      }
      lot.updatedAt = new Date().toISOString();
      this.repository.saveCommodityLot(lot);
    }

    return record;
  }

  // =====================================
  // DASHBOARD & INTELLIGENCE
  // =====================================

  public getHarvestCommodityDashboard(context: AuthContext) {
    const allLots = this.repository.getAllCommodityLots();
    
    // Derived Metrics
    const totalLots = allLots.length;
    const totalWeightKg = allLots.reduce((sum, lot) => sum + lot.currentAvailableWeightKg, 0);
    const verifiedLots = allLots.filter(l => l.lotStatus === 'VERIFIED' || l.lotStatus === 'AVAILABLE').length;

    // By Commodity
    const byCommodity = allLots.reduce((acc, lot) => {
      acc[lot.commodityCode] = (acc[lot.commodityCode] || 0) + lot.currentAvailableWeightKg;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalLots,
      totalWeightMt: totalWeightKg / 1000,
      verifiedLots,
      byCommodity,
      recentLots: allLots.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10)
    };
  }
}
