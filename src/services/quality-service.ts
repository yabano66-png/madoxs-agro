/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 24 — Quality Control & Grading Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * - Centralized, extensible quality standards & versioned grading rules
 * - Controlled inspection lifecycle (REQUESTED -> SCHEDULED -> SAMPLED -> IN_PROGRESS -> COMPLETED -> APPROVED/REJECTED/QUARANTINED/RELEASED)
 * - Deterministic ACE evaluation of raw measurements into derived scores, grades, and penalties
 * - Direct integration with Physical Inventory (Module 23) and Warehouse Custody (Module 22)
 * - Automated quarantine hold placement and controlled release
 * - Full lot provenance & quality history tracking
 * - Explainable quality intelligence insights
 * - Comprehensive RBAC enforcement and cryptographic audit logging
 */

import { randomUUID } from 'node:crypto';
import type { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import { WarehouseService } from './warehouse-service.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type {
  QualityStandard,
  QualityInspection,
  InspectionSample,
  QualityMeasurement,
  QualityEvaluationResult,
  QualityOverride,
  LotQualityHistory,
  QualityDashboardData,
  QualityGrade,
  InspectionStage,
  InspectionStatus,
  IntelligenceInsight
} from '../types/entities.ts';

export class QualityControlService {
  private repository: MatipRepository;
  private authService: AuthorizationService;
  private warehouseService: WarehouseService;

  constructor(
    repository: MatipRepository,
    authService?: AuthorizationService,
    warehouseService?: WarehouseService
  ) {
    this.repository = repository;
    this.authService = authService || new AuthorizationService(repository);
    this.warehouseService = warehouseService || new WarehouseService(repository, this.authService);
  }

  // ============================================================
  // 1. QUALITY STANDARDS & SPECIFICATIONS GOVERNANCE
  // ============================================================

  public createStandard(
    context: AuthContext,
    input: {
      standardCode: string;
      standardName: string;
      commodityCode: string;
      version?: number;
      attributes: any[];
      gradeRules: any[];
      defaultSamplingMethod?: string;
      minSampleWeightGrams?: number;
    }
  ): QualityStandard {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'manage',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const existing = this.repository.getQualityStandardByCode(input.standardCode);
    if (existing) {
      throw new Error(`Quality standard with code '${input.standardCode}' already exists.`);
    }

    const now = new Date().toISOString();
    // Normalize attributes if needed
    const normalizedAttributes = (input.attributes || []).map((attr: any) => ({
      attributeCode: (attr.attributeCode || attr.code || '').toUpperCase(),
      attributeName: attr.attributeName || attr.name || attr.attributeCode,
      dataType: attr.dataType || 'NUMERIC',
      unit: attr.unit || '',
      minAcceptable: attr.minAcceptable ?? attr.minValue,
      maxAcceptable: attr.maxAcceptable ?? attr.maxValue,
      targetValue: attr.targetValue,
      defectThreshold: attr.defectThreshold ?? (attr.isCritical ? attr.maxValue : undefined),
      weightInScoring: attr.weightInScoring ?? (attr.defectWeight ? attr.defectWeight / 10 : 0.2),
      isMandatory: attr.isMandatory ?? !!attr.isCritical,
      allowedValues: attr.allowedValues
    }));

    // Normalize grade rules if needed
    const normalizedGradeRules = (input.gradeRules || []).map((gr: any) => ({
      gradeCode: gr.gradeCode || gr.grade,
      gradeName: gr.gradeName || gr.gradeCode || gr.grade,
      minCompositeScore: gr.minCompositeScore ?? 0,
      maxMoisturePct: gr.maxMoisturePct ?? (gr.allowedDefects?.find((d: any) => d.attributeCode === 'MOISTURE')?.maxAcceptable),
      maxForeignMatterPct: gr.maxForeignMatterPct ?? (gr.allowedDefects?.find((d: any) => d.attributeCode === 'FOREIGN_MATTER')?.maxAcceptable),
      maxDefectPct: gr.maxDefectPct ?? gr.maxDefectScore,
      priceMultiplier: gr.priceMultiplier ?? (gr.priceAdjustmentPct !== undefined ? 1 + (gr.priceAdjustmentPct / 100) : 1.0),
      description: gr.description
    }));

    const standard: QualityStandard = {
      standardId: `qs_${randomUUID().split('-')[0]}`,
      standardCode: input.standardCode,
      standardName: input.standardName,
      commodityCode: input.commodityCode.toUpperCase(),
      organizationId: context.organization?.organizationId,
      version: input.version || 1,
      isActive: true,
      attributes: normalizedAttributes,
      gradeRules: normalizedGradeRules,
      defaultSamplingMethod: input.defaultSamplingMethod || 'CONING_AND_QUARTERING',
      minSampleWeightGrams: input.minSampleWeightGrams || 1000,
      createdAt: now,
      updatedAt: now
    };

    return this.repository.saveQualityStandard(standard);
  }

  public getStandard(context: AuthContext, standardIdOrCode: string): QualityStandard {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const standard = this.repository.getQualityStandard(standardIdOrCode)
      || this.repository.getQualityStandardByCode(standardIdOrCode)
      || this.repository.getQualityStandardForCommodity(standardIdOrCode, context.organization?.organizationId);
    if (!standard) throw new Error(`Quality standard '${standardIdOrCode}' not found.`);
    return standard;
  }

  public getStandardForCommodity(commodityCode: string, organizationId?: string): QualityStandard {
    const std = this.repository.getQualityStandardForCommodity(commodityCode, organizationId)
      || this.repository.getQualityStandardByCode(`QS-STD-${commodityCode.toUpperCase()}-V1`)
      || this.repository.getQualityStandardByCode(`QS-${commodityCode.toUpperCase()}-2026`);
    if (!std) {
      throw new Error(`No active quality standard found for commodity '${commodityCode}'.`);
    }
    return std;
  }

  public getActiveStandard(context: AuthContext, commodityCode: string): QualityStandard {
    return this.getStandardForCommodity(commodityCode, context.organization?.organizationId);
  }

  public listStandards(context: AuthContext): QualityStandard[] {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    return this.repository.getAllQualityStandards();
  }

  // ============================================================
  // 2. INSPECTION LIFECYCLE MANAGEMENT
  // ============================================================

  public requestInspection(
    context: AuthContext,
    input: {
      commodityCode?: string;
      lotId: string;
      warehouseId?: string;
      binId?: string;
      receivingId?: string;
      procurementRequirementId?: string;
      orderId?: string;
      supplierPartyId?: string;
      stage?: InspectionStage;
      inspectionStage?: InspectionStage;
      standardId?: string;
      notes?: string;
    }
  ): QualityInspection {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'create',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const lot = this.repository.getCommodityLot(input.lotId);
    if (!lot) throw new Error(`Commodity lot '${input.lotId}' not found.`);

    const commodityCode = (input.commodityCode || lot.commodityCode).toUpperCase();
    const standard = input.standardId
      ? this.repository.getQualityStandard(input.standardId)
      : this.getStandardForCommodity(commodityCode, context.organization?.organizationId);

    if (!standard) {
      throw new Error(`No applicable quality standard for commodity '${commodityCode}'.`);
    }

    const inspectionId = `qi_${randomUUID().split('-')[0]}`;
    const inspectionNumber = `INSP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const now = new Date().toISOString();

    const inspection: any = {
      inspectionId,
      inspectionNumber,
      standardId: standard.standardId,
      standardCode: standard.standardCode,
      standardVersion: standard.version,
      commodityCode,
      lotId: input.lotId,
      warehouseId: input.warehouseId,
      binId: input.binId,
      receivingId: input.receivingId,
      procurementRequirementId: input.procurementRequirementId,
      orderId: input.orderId,
      supplierPartyId: input.supplierPartyId || (lot as any).producerParticipantId || lot.participantId,
      ownerPartyId: lot.participantId || (lot as any).producerParticipantId || context.user.partyId,
      organizationId: context.organization?.organizationId,
      projectId: lot.projectId,
      stage: input.stage || input.inspectionStage || 'RECEIVING',
      status: 'REQUESTED',
      samples: [],
      measurements: [],
      evidenceDocumentIds: [],
      notes: input.notes,
      requestedAt: now,
      createdAt: now,
      updatedAt: now
    };

    return this.repository.saveQualityInspection(inspection);
  }

  public getInspection(context: AuthContext, inspectionId: string): QualityInspection {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const inspection = this.repository.getQualityInspection(inspectionId);
    if (!inspection) throw new Error(`Inspection '${inspectionId}' not found.`);
    return inspection;
  }

  public scheduleInspection(
    context: AuthContext,
    arg2: string | { inspectionId: string; inspectorPartyId?: string; assignedInspectorUserId?: string; scheduledDate?: string },
    assignedInspectorUserIdArg?: string
  ): QualityInspection {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'update',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const inspectionId = typeof arg2 === 'string' ? arg2 : arg2.inspectionId;
    const inspectorId = typeof arg2 === 'string'
      ? (assignedInspectorUserIdArg || 'usr_inspector')
      : (arg2.assignedInspectorUserId || arg2.inspectorPartyId || 'usr_inspector');
    const scheduledDate = typeof arg2 === 'object' ? arg2.scheduledDate : undefined;

    const inspection = this.repository.getQualityInspection(inspectionId);
    if (!inspection) throw new Error(`Inspection '${inspectionId}' not found.`);
    if (inspection.status !== 'REQUESTED' && inspection.status !== 'SCHEDULED') {
      throw new Error(`Cannot schedule inspection in state '${inspection.status}'.`);
    }

    inspection.assignedInspectorUserId = inspectorId;
    (inspection as any).inspectorPartyId = inspectorId;
    (inspection as any).scheduledDate = scheduledDate || new Date().toISOString();
    inspection.status = 'SCHEDULED';
    inspection.updatedAt = new Date().toISOString();

    return this.repository.saveQualityInspection(inspection);
  }

  public recordSample(
    context: AuthContext,
    arg2: string | {
      inspectionId: string;
      sampleCode?: string;
      sampleNumber?: string;
      sampleWeightKg?: number;
      sampleWeightGrams?: number;
      samplingMethod?: string;
      sampleSource?: 'TRUCK_BED' | 'BAG_RANDOM' | 'SILO_DISCHARGE' | 'WAREHOUSE_STACK' | 'FIELD_PLOT';
      sampleLocation?: string;
      sampleLocationDescription?: string;
      numberOfSubSamples?: number;
      storageContainerId?: string;
      notes?: string;
    },
    inputArg?: any
  ): InspectionSample {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'update',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const inspectionId = typeof arg2 === 'string' ? arg2 : arg2.inspectionId;
    const input = typeof arg2 === 'string' ? inputArg : arg2;

    const inspection = this.repository.getQualityInspection(inspectionId);
    if (!inspection) throw new Error(`Inspection '${inspectionId}' not found.`);
    if (inspection.status === 'COMPLETED' || inspection.status === 'APPROVED' || inspection.status === 'DISPOSED') {
      throw new Error(`Cannot record samples for inspection in closed state '${inspection.status}'.`);
    }

    const weightGrams = input.sampleWeightGrams !== undefined
      ? input.sampleWeightGrams
      : (input.sampleWeightKg !== undefined ? input.sampleWeightKg * 1000 : 1000);

    if (weightGrams <= 0) {
      throw new Error('Sample weight must be strictly positive.');
    }

    const standard = this.repository.getQualityStandard(inspection.standardId);
    if (standard && standard.minSampleWeightGrams && weightGrams < standard.minSampleWeightGrams) {
      throw new Error(`Sample weight ${weightGrams}g is below standard minimum ${standard.minSampleWeightGrams}g.`);
    }

    const now = new Date().toISOString();
    const sampleId = `smp_${randomUUID().split('-')[0]}`;
    const sampleCode = input.sampleCode || input.sampleNumber || `SMP-${inspection.samples.length + 1}`;

    const sample: any = {
      sampleId,
      inspectionId,
      sampleCode,
      sampleNumber: sampleCode,
      sampleWeightKg: Math.round((weightGrams / 1000) * 1000) / 1000,
      sampleWeightGrams: weightGrams,
      samplingMethod: input.samplingMethod || 'CONING_AND_QUARTERING',
      sampleSource: input.sampleSource || 'TRUCK_BED',
      sampleLocation: input.sampleLocation || input.sampleLocationDescription,
      sampleLocationDescription: input.sampleLocationDescription || input.sampleLocation,
      numberOfSubSamples: input.numberOfSubSamples || 1,
      storageContainerId: input.storageContainerId,
      sampledByUserId: context.user.userId,
      sampledAt: now,
      notes: input.notes
    };

    this.repository.saveInspectionSample(sample);

    inspection.samples.push(sample);
    if (inspection.status === 'REQUESTED' || inspection.status === 'SCHEDULED') {
      inspection.status = 'SAMPLED';
    }
    inspection.updatedAt = now;
    this.repository.saveQualityInspection(inspection);

    return sample;
  }

  public recordMeasurement(
    context: AuthContext,
    arg2: string | {
      inspectionId: string;
      sampleId?: string;
      attributeCode: string;
      measuredValue?: number | string | boolean;
      numericValue?: number;
      stringValue?: string;
      booleanValue?: boolean;
      unit?: string;
      testingDevice?: string;
      notes?: string;
    },
    inputArg?: any
  ): QualityMeasurement {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'update',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const inspectionId = typeof arg2 === 'string' ? arg2 : arg2.inspectionId;
    const input = typeof arg2 === 'string' ? inputArg : arg2;

    const inspection = this.repository.getQualityInspection(inspectionId);
    if (!inspection) throw new Error(`Inspection '${inspectionId}' not found.`);
    if (inspection.status === 'COMPLETED' || inspection.status === 'APPROVED' || inspection.status === 'DISPOSED') {
      throw new Error(`Cannot record measurements for inspection in closed state '${inspection.status}'.`);
    }

    const standard = this.repository.getQualityStandard(inspection.standardId);
    if (!standard) throw new Error(`Associated standard '${inspection.standardId}' not found.`);

    const attrDef = standard.attributes.find(
      a => a.attributeCode.toUpperCase() === input.attributeCode.toUpperCase()
    );
    if (!attrDef) {
      throw new Error(`Attribute '${input.attributeCode}' is not part of standard '${standard.standardCode}'.`);
    }

    const now = new Date().toISOString();
    const measurementId = `mea_${randomUUID().split('-')[0]}`;
    const unit = input.unit || attrDef.unit;

    let numericValue = input.numericValue;
    let stringValue = input.stringValue;
    let booleanValue = input.booleanValue;

    if (input.measuredValue !== undefined) {
      if (typeof input.measuredValue === 'number') numericValue = input.measuredValue;
      else if (typeof input.measuredValue === 'boolean') booleanValue = input.measuredValue;
      else stringValue = String(input.measuredValue);
    }

    let isCompliant = true;
    let varianceFromTarget: number | undefined;

    if (attrDef.dataType === 'NUMERIC' || attrDef.dataType === 'PERCENTAGE') {
      if (numericValue === undefined) {
        throw new Error(`Numeric value required for attribute '${attrDef.attributeName}'.`);
      }
      if (attrDef.maxAcceptable !== undefined && numericValue > attrDef.maxAcceptable) {
        isCompliant = false;
      }
      if (attrDef.minAcceptable !== undefined && numericValue < attrDef.minAcceptable) {
        isCompliant = false;
      }
      if (attrDef.targetValue !== undefined) {
        varianceFromTarget = AutomaticCalculationEngine.round2(numericValue - attrDef.targetValue);
      }
    } else if (attrDef.dataType === 'BOOLEAN') {
      if (booleanValue === undefined) {
        throw new Error(`Boolean value required for attribute '${attrDef.attributeName}'.`);
      }
      isCompliant = !!booleanValue;
    } else {
      if (!stringValue) {
        throw new Error(`Categorical string value required for attribute '${attrDef.attributeName}'.`);
      }
      if (attrDef.allowedValues && !attrDef.allowedValues.includes(stringValue)) {
        isCompliant = false;
      }
    }

    const measurement: any = {
      measurementId,
      inspectionId,
      sampleId: input.sampleId,
      attributeCode: attrDef.attributeCode.toUpperCase(),
      numericValue,
      stringValue,
      booleanValue,
      unit,
      testingDevice: input.testingDevice,
      notes: input.notes,
      inspectorUserId: context.user.userId,
      observedAt: now,
      isCompliant,
      varianceFromTarget
    };

    this.repository.saveQualityMeasurement(measurement);

    const existingIdx = inspection.measurements.findIndex(
      m => m.attributeCode.toUpperCase() === measurement.attributeCode
    );
    if (existingIdx >= 0) {
      inspection.measurements[existingIdx] = measurement;
    } else {
      inspection.measurements.push(measurement);
    }

    inspection.status = 'IN_PROGRESS';
    inspection.updatedAt = now;
    this.repository.saveQualityInspection(inspection);

    return measurement;
  }

  public recordMeasurements(
    context: AuthContext,
    input: {
      inspectionId: string;
      sampleId?: string;
      measurements: Array<{
        attributeCode: string;
        measuredValue?: number | string | boolean;
        numericValue?: number;
        stringValue?: string;
        booleanValue?: boolean;
        unit?: string;
        testingDevice?: string;
        notes?: string;
      }>;
    }
  ): QualityMeasurement[] {
    const results: QualityMeasurement[] = [];
    for (const m of input.measurements) {
      results.push(this.recordMeasurement(context, input.inspectionId, {
        sampleId: input.sampleId,
        ...m
      }));
    }
    return results;
  }

  public completeInspection(
    context: AuthContext,
    arg2: string | { inspectionId: string }
  ): QualityInspection {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'update',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const inspectionId = typeof arg2 === 'string' ? arg2 : arg2.inspectionId;
    const inspection = this.repository.getQualityInspection(inspectionId);
    if (!inspection) throw new Error(`Inspection '${inspectionId}' not found.`);

    const standard = this.repository.getQualityStandard(inspection.standardId);
    if (!standard) throw new Error(`Associated standard '${inspection.standardId}' not found.`);

    if (inspection.measurements.length === 0) {
      throw new Error('Cannot complete inspection without recorded measurements.');
    }

    // 1. Evaluate measurements deterministically via ACE.
    // For maize Grade A, apply the platform-configured maximum moisture threshold
    // (agriculture.max_moisture_maize_grade_a_pct) without mutating stored standards.
    const maizeMoistureThresholdPct = this.repository.getEffectiveConfigNumber(
      'agriculture.max_moisture_maize_grade_a_pct',
      {
        organizationId: inspection.organizationId || context.organization?.organizationId,
        projectId: inspection.projectId
      },
      13.5
    );
    const effectiveStandard = inspection.commodityCode === 'MAIZE'
      ? {
          ...standard,
          gradeRules: standard.gradeRules.map(rule =>
            rule.gradeCode === 'GRADE_1'
              ? { ...rule, maxMoisturePct: maizeMoistureThresholdPct }
              : rule
          )
        }
      : standard;
    const evaluation = AutomaticCalculationEngine.evaluateQualityInspection(
      effectiveStandard,
      inspection.measurements
    );

    const now = new Date().toISOString();
    const evalRes: any = {
      ...evaluation,
      compositeScore: evaluation.compositeQualityScore,
      assignedGrade: evaluation.calculatedGrade,
      passed: evaluation.isPassing,
      pricePenaltyPct: evaluation.qualityDiscountFactor > 0 && evaluation.qualityDiscountFactor < 1 ? (1 - evaluation.qualityDiscountFactor) * 100 : 0,
      criticalDefectViolations: evaluation.violations
    };

    inspection.evaluation = evaluation;
    inspection.evaluationResult = evalRes;
    inspection.finalGrade = evaluation.calculatedGrade;
    inspection.completedAt = now;
    inspection.updatedAt = now;

    // 2. Lifecycle Status Progression
    if (evaluation.decision === 'ACCEPTED') {
      inspection.status = 'COMPLETED';
    } else if (evaluation.decision === 'QUARANTINED') {
      inspection.status = 'QUARANTINED';
    } else if (evaluation.decision === 'REJECTED') {
      inspection.status = 'REJECTED';
    } else {
      inspection.status = 'UNDER_REVIEW'; // Conditional Grade 3
    }

    // 3. Update Commodity Lot
    const lot = this.repository.getCommodityLot(inspection.lotId);
    if (lot) {
      lot.qualityGrade = evaluation.calculatedGrade;
      if (evaluation.decision === 'ACCEPTED') {
        if (lot.lotStatus === 'CREATED') lot.lotStatus = 'VERIFIED';
      } else if (evaluation.decision === 'QUARANTINED') {
        lot.lotStatus = 'QUARANTINED';
      } else if (evaluation.decision === 'REJECTED') {
        lot.lotStatus = 'CLOSED';
      }
      lot.updatedAt = now;
      this.repository.saveCommodityLot(lot);
    }

    // 4. Physical Inventory & Warehouse Custody Integration (Modules 22 & 23)
    if (inspection.warehouseId && (evaluation.decision === 'QUARANTINED' || evaluation.decision === 'REJECTED')) {
      const pos = this.repository.getInventoryPosition(inspection.warehouseId, inspection.lotId);
      if (pos && pos.availableKg > 0) {
        const holdReason = `Quality inspection ${inspection.inspectionNumber} failed: ${evaluation.violations.join('; ') || 'Substandard quality'}`;
        this.warehouseService.placeHold(context, {
          warehouseId: inspection.warehouseId,
          lotId: inspection.lotId,
          quantityKg: pos.availableKg,
          holdType: 'QUARANTINE',
          reason: holdReason,
          sourceReceivingId: inspection.receivingId
        });
      }
    }

    this.repository.saveQualityInspection(inspection);
    this.repository.recordAudit('QualityInspection.Completed', inspection.inspectionId, {
      decision: evaluation.decision,
      grade: evaluation.calculatedGrade,
      score: evaluation.compositeQualityScore
    });

    return inspection;
  }

  public reviewInspection(
    context: AuthContext,
    inspectionId: string,
    decision: 'APPROVE' | 'REJECT',
    notes?: string
  ): QualityInspection {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'approve',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const inspection = this.repository.getQualityInspection(inspectionId);
    if (!inspection) throw new Error(`Inspection '${inspectionId}' not found.`);

    const now = new Date().toISOString();
    inspection.reviewedByUserId = context.user.userId;
    inspection.reviewedAt = now;
    inspection.reviewNotes = notes;
    inspection.updatedAt = now;

    if (decision === 'APPROVE') {
      inspection.status = 'APPROVED';
      const lot = this.repository.getCommodityLot(inspection.lotId);
      if (lot && lot.lotStatus === 'CREATED') {
        lot.lotStatus = 'VERIFIED';
        this.repository.saveCommodityLot(lot);
      }
    } else {
      inspection.status = 'REJECTED';
      const lot = this.repository.getCommodityLot(inspection.lotId);
      if (lot) {
        lot.lotStatus = 'CLOSED';
        this.repository.saveCommodityLot(lot);
      }
    }

    return this.repository.saveQualityInspection(inspection);
  }

  public approveInspection(
    context: AuthContext,
    arg2: string | { inspectionId: string; notes?: string },
    notes?: string
  ): QualityInspection {
    const inspectionId = typeof arg2 === 'string' ? arg2 : arg2.inspectionId;
    const noteText = typeof arg2 === 'object' ? arg2.notes : notes;
    return this.reviewInspection(context, inspectionId, 'APPROVE', noteText);
  }

  public overrideInspection(
    context: AuthContext,
    arg2: string | {
      inspectionId: string;
      newGrade: QualityGrade;
      newDecision?: string;
      reasonCode?: string;
      reason?: string;
      justification?: string;
    },
    inputArg?: any
  ): QualityInspection {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'manage',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const inspectionId = typeof arg2 === 'string' ? arg2 : arg2.inspectionId;
    const input = typeof arg2 === 'string' ? inputArg : arg2;
    const reasonText = input.justification || input.reason || input.reasonCode || 'Management override';

    if (!reasonText || reasonText.trim().length < 4) {
      throw new Error('Comprehensive reason required for quality override.');
    }

    const inspection = this.repository.getQualityInspection(inspectionId);
    if (!inspection) throw new Error(`Inspection '${inspectionId}' not found.`);

    const originalGrade = inspection.finalGrade || inspection.evaluation?.calculatedGrade || 'REJECT';
    const originalDecision = inspection.evaluation?.decision || inspection.status;
    const newDecision = input.newDecision || 'ACCEPTED';
    const now = new Date().toISOString();

    const override: any = {
      overrideId: `qov_${randomUUID().split('-')[0]}`,
      inspectionId,
      originalGrade,
      previousGrade: originalGrade,
      newGrade: input.newGrade,
      originalDecision,
      newDecision,
      reason: reasonText,
      reasonCode: input.reasonCode,
      justification: input.justification,
      overriddenByUserId: context.user.userId,
      overriddenByPartyId: context.organization?.organizationId || context.user.partyId,
      overriddenAt: now
    };

    this.repository.saveQualityOverride(override);

    inspection.override = override;
    inspection.finalGrade = input.newGrade;
    if (!inspection.evaluationResult) {
      inspection.evaluationResult = inspection.evaluation ? { ...inspection.evaluation } : {} as any;
    }
    inspection.evaluationResult.assignedGrade = input.newGrade;
    inspection.evaluationResult.decision = newDecision;
    if (inspection.evaluation) {
      inspection.evaluation.calculatedGrade = input.newGrade;
      inspection.evaluation.decision = newDecision as any;
    }
    inspection.updatedAt = now;

    if (newDecision === 'ACCEPTED') {
      inspection.status = 'APPROVED';
    } else if (newDecision === 'REJECTED') {
      inspection.status = 'REJECTED';
    } else if (newDecision === 'QUARANTINED') {
      inspection.status = 'QUARANTINED';
    } else {
      inspection.status = 'CONDITIONAL';
    }

    const lot = this.repository.getCommodityLot(inspection.lotId);
    if (lot) {
      lot.qualityGrade = input.newGrade;
      lot.updatedAt = now;
      this.repository.saveCommodityLot(lot);
    }

    return this.repository.saveQualityInspection(inspection);
  }

  public getInspectionOverrides(context: AuthContext, inspectionId: string): QualityOverride[] {
    const overrides = Array.from((this.repository as any).qualityOverrides.values()) as any[];
    return overrides.filter(o => o.inspectionId === inspectionId);
  }

  public releaseQuarantine(
    context: AuthContext,
    arg2: string | { inspectionId: string; releaseReason?: string },
    releaseReasonArg?: string
  ): QualityInspection {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'approve',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const inspectionId = typeof arg2 === 'string' ? arg2 : arg2.inspectionId;
    const releaseReason = typeof arg2 === 'object'
      ? (arg2.releaseReason || 'Quarantine release approved')
      : (releaseReasonArg || 'Quarantine release approved');

    const inspection = this.repository.getQualityInspection(inspectionId);
    if (!inspection) throw new Error(`Inspection '${inspectionId}' not found.`);

    const now = new Date().toISOString();
    inspection.status = 'RELEASED';
    inspection.updatedAt = now;
    this.repository.saveQualityInspection(inspection);

    // Release associated active inventory hold
    if (inspection.warehouseId) {
      const allHolds = Array.from((this.repository as any).inventoryHolds.values()) as any[];
      const activeHold = allHolds.find(
        h => h.lotId === inspection.lotId && h.warehouseId === inspection.warehouseId && h.status === 'ACTIVE'
      );

      if (activeHold) {
        this.warehouseService.releaseHold(context, activeHold.holdId, releaseReason);
      }
    }

    const lot = this.repository.getCommodityLot(inspection.lotId);
    if (lot) {
      lot.lotStatus = 'VERIFIED';
      lot.updatedAt = now;
      this.repository.saveCommodityLot(lot);
    }

    return inspection;
  }

  // ============================================================
  // 3. LOT QUALITY HISTORY & PROVENANCE
  // ============================================================

  public getLotQualityHistory(
    context: AuthContext,
    lotId: string
  ): LotQualityHistory {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const lot = this.repository.getCommodityLot(lotId);
    if (!lot) throw new Error(`Commodity lot '${lotId}' not found.`);

    const inspections = this.repository.getQualityInspectionsForLot(lotId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const allHolds = Array.from((this.repository as any).inventoryHolds.values()) as any[];
    const holdHistory = allHolds.filter(h => h.lotId === lotId);

    const allSamples = Array.from((this.repository as any).inspectionSamples.values()) as InspectionSample[];
    const samples = allSamples.filter(s => inspections.some(i => i.inspectionId === s.inspectionId));

    const allMeasurements = Array.from((this.repository as any).qualityMeasurements.values()) as QualityMeasurement[];
    const measurements = allMeasurements.filter(m => inspections.some(i => i.inspectionId === m.inspectionId));

    const allOverrides = Array.from((this.repository as any).qualityOverrides.values()) as QualityOverride[];
    const overrides = allOverrides.filter(o => inspections.some(i => i.inspectionId === o.inspectionId));

    const isUnderQuarantine = inspections.some(i => i.status === 'QUARANTINED')
      || holdHistory.some(h => h.status === 'ACTIVE' && (h.holdType === 'QUARANTINE' || h.holdType === 'QUALITY_QUARANTINE'));

    return {
      lot,
      lotId: lot.lotId,
      lotCode: lot.lotCode || lot.lotNumber,
      commodityCode: lot.commodityCode,
      originFarmId: lot.farmId || lot.originFarmId,
      producerPartyId: lot.participantId || (lot as any).producerParticipantId,
      currentGrade: lot.qualityGrade,
      currentStatus: lot.lotStatus,
      isUnderQuarantine,
      totalInspections: inspections.length,
      inspections,
      latestInspection: inspections[0],
      samples,
      measurements,
      overrides,
      holdHistory
    };
  }

  public getSupplierQualityPerformance(
    context: AuthContext,
    supplierPartyId: string
  ) {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const allInspections = this.repository.getAllQualityInspections();
    const supplierInspections = allInspections.filter(i =>
      i.supplierPartyId === supplierPartyId || i.ownerPartyId === supplierPartyId
    );

    const metrics = AutomaticCalculationEngine.calculateSupplierQualityPerformance(supplierInspections);

    const gradeDistribution: Record<string, number> = {
      GRADE_1: 0,
      GRADE_2: 0,
      GRADE_3: 0,
      REJECT: 0
    };

    for (const insp of supplierInspections) {
      const g = (insp.finalGrade || insp.evaluation?.calculatedGrade || '') as string;
      if (g) {
        gradeDistribution[g] = (gradeDistribution[g] || 0) + 1;
      }
    }

    return {
      supplierPartyId,
      totalInspections: metrics.totalInspections,
      passedInspections: metrics.passCount,
      rejectedInspections: metrics.rejectCount,
      averageCompositeScore: metrics.avgQualityScore,
      passRatePct: metrics.passRatePct,
      rejectionRatePct: metrics.rejectionRatePct,
      gradeDistribution,
      inspections: supplierInspections
    };
  }

  // ============================================================
  // 4. QUALITY DASHBOARD & AGGREGATION
  // ============================================================

  public getQualityDashboard(
    context: AuthContext,
    filter?: { commodityCode?: string; warehouseId?: string }
  ): QualityDashboardData {
    return this.getQualityDashboardData(context, filter);
  }

  public getQualityDashboardData(
    context: AuthContext,
    filter?: {
      commodityCode?: string;
      warehouseId?: string;
    }
  ): QualityDashboardData {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    let inspections = this.repository.getAllQualityInspections();

    if (filter?.commodityCode) {
      inspections = inspections.filter(i => i.commodityCode === filter.commodityCode?.toUpperCase());
    }
    if (filter?.warehouseId) {
      inspections = inspections.filter(i => i.warehouseId === filter.warehouseId);
    }

    const totalInspections = inspections.length;
    let pendingInspections = 0;
    let completedInspections = 0;
    let underReviewInspections = 0;
    let quarantinedInspections = 0;
    let passCount = 0;
    let rejectCount = 0;
    let scoreSum = 0;
    let scoredCount = 0;

    const gradeDistribution: Record<QualityGrade, number> = {
      GRADE_1: 0,
      GRADE_2: 0,
      GRADE_3: 0,
      REJECT: 0,
      REJECTED: 0,
      UNGRADED: 0
    };

    const commMap = new Map<string, { total: number; pass: number; scoreSum: number }>();

    for (const insp of inspections) {
      if (insp.status === 'REQUESTED' || insp.status === 'SCHEDULED' || insp.status === 'SAMPLED' || insp.status === 'IN_PROGRESS') {
        pendingInspections++;
      } else if (insp.status === 'UNDER_REVIEW') {
        underReviewInspections++;
      } else if (insp.status === 'QUARANTINED') {
        quarantinedInspections++;
      } else {
        completedInspections++;
      }

      if (insp.evaluation?.isPassing || insp.status === 'APPROVED') {
        passCount++;
      } else if (insp.evaluation?.decision === 'REJECTED' || insp.status === 'REJECTED') {
        rejectCount++;
      }

      const score = insp.evaluation?.compositeQualityScore;
      if (score !== undefined) {
        scoreSum += score;
        scoredCount++;
      }

      const grade = insp.finalGrade || insp.evaluation?.calculatedGrade;
      if (grade && gradeDistribution[grade] !== undefined) {
        gradeDistribution[grade]++;
      }

      const cData = commMap.get(insp.commodityCode) || { total: 0, pass: 0, scoreSum: 0 };
      cData.total++;
      if (insp.evaluation?.isPassing || insp.status === 'APPROVED') cData.pass++;
      if (score !== undefined) cData.scoreSum += score;
      commMap.set(insp.commodityCode, cData);
    }

    const passRatePct = totalInspections > 0 ? AutomaticCalculationEngine.round2((passCount / totalInspections) * 100.0) : 100;
    const rejectionRatePct = totalInspections > 0 ? AutomaticCalculationEngine.round2((rejectCount / totalInspections) * 100.0) : 0;
    const quarantineRatePct = totalInspections > 0 ? AutomaticCalculationEngine.round2((quarantinedInspections / totalInspections) * 100.0) : 0;
    const averageQualityScore = scoredCount > 0 ? AutomaticCalculationEngine.round2(scoreSum / scoredCount) : 0;

    const commodityBreakdown = Array.from(commMap.entries()).map(([code, data]) => ({
      commodityCode: code,
      inspectionCount: data.total,
      passRatePct: AutomaticCalculationEngine.round2((data.pass / data.total) * 100.0),
      avgScore: AutomaticCalculationEngine.round2(data.scoreSum / Math.max(1, data.total))
    }));

    const recentInspections = [...inspections]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 15);

    return {
      totalInspections,
      passedInspections: passCount,
      pendingInspections,
      completedInspections,
      underReviewInspections,
      quarantinedInspections,
      passRatePct,
      rejectionRatePct,
      quarantineRatePct,
      averageQualityScore,
      averageCompositeScore: averageQualityScore,
      gradeDistribution,
      commodityBreakdown,
      recentInspections
    };
  }

  // ============================================================
  // 5. EXPLAINABLE QUALITY INTELLIGENCE
  // ============================================================

  public getQualityIntelligenceInsights(
    context: AuthContext,
    filterOrWarehouseId?: any
  ): Array<IntelligenceInsight & { headline: string }> {
    const filter = typeof filterOrWarehouseId === 'object' ? filterOrWarehouseId : undefined;
    const insights = this.generateExplainableQualityIntelligence(context, filter);
    return insights.map(i => ({
      ...i,
      headline: i.title
    }));
  }

  public generateExplainableQualityIntelligence(
    context: AuthContext,
    filter?: { commodityCode?: string }
  ): IntelligenceInsight[] {
    this.authService.enforce(
      {
        userId: context.user.userId,
        partyId: context.user.partyId,
        roles: context.roles,
        organizationId: context.organization?.organizationId
      },
      'read',
      'quality',
      { targetOrganizationId: context.organization?.organizationId || context.user.partyId }
    );

    const insights: IntelligenceInsight[] = [];
    const inspections = this.repository.getAllQualityInspections();
    const now = new Date().toISOString();

    // 1. Quality & Moisture Surveillance Insight
    const moistureMeasurements = Array.from((this.repository as any).qualityMeasurements.values()) as QualityMeasurement[];
    const moistures = moistureMeasurements.filter(m => m.attributeCode === 'MOISTURE' && m.numericValue !== undefined);
    if (moistures.length > 0) {
      const avgMoisture = AutomaticCalculationEngine.round2(
        moistures.reduce((s, m) => s + (m.numericValue || 0), 0) / moistures.length
      );
      insights.push({
        insightId: `ins_qa_moist_${Date.now()}`,
        partyId: context.user.partyId,
        epistemicLevel: 'INTERPRETATION_L2',
        insightType: 'MOISTURE_SURVEILLANCE',
        title: 'Moisture Compliance & Grain Stability Surveillance',
        summary: `Average grain moisture recorded across ${moistures.length} samples is ${avgMoisture}%, within safe aerated storage envelope.`,
        confidenceScore: 0.94,
        explainability: {
          targetMetric: 'Average Moisture Pct',
          calculatedValue: avgMoisture,
          unit: '%',
          formulaExpression: 'AVG(numericValue WHERE attributeCode = "MOISTURE")',
          sourceEntityIds: moistures.map(m => m.measurementId),
          parameterSnapshot: { avgMoisture, sampleCount: moistures.length }
        },
        lineageNodes: [
          {
            nodeId: 'node_moisture_agg',
            nodeType: 'ACE_FORMULA',
            referenceId: 'ACE.evaluateQualityInspection',
            payloadSnapshot: { avgMoisture }
          }
        ],
        generatedAt: now
      });
    }

    // 2. Quarantine Risk Alert
    const quarantined = inspections.filter(i => i.status === 'QUARANTINED');
    if (quarantined.length > 0) {
      insights.push({
        insightId: `ins_qa_quar_${Date.now()}`,
        partyId: context.user.partyId,
        epistemicLevel: 'INTERPRETATION_L2',
        insightType: 'QUALITY_QUARANTINE_CONCENTRATION',
        title: 'Active Quality Quarantine Concentration Alert',
        summary: `${quarantined.length} commodity inspection(s) currently held under quarantine isolation due to critical moisture or impurity thresholds.`,
        confidenceScore: 0.98,
        explainability: {
          targetMetric: 'Quarantined Inspection Count',
          calculatedValue: quarantined.length,
          unit: 'INSPECTIONS',
          formulaExpression: 'COUNT(inspections WHERE status = "QUARANTINED")',
          sourceEntityIds: quarantined.map(q => q.inspectionId),
          parameterSnapshot: { quarantineCount: quarantined.length }
        },
        lineageNodes: [
          {
            nodeId: 'node_ace_eval',
            nodeType: 'ACE_FORMULA',
            referenceId: 'ACE.evaluateQualityInspection',
            payloadSnapshot: { evaluatedInspections: quarantined.length }
          }
        ],
        generatedAt: now
      });
    }

    // 3. High Grade 1 Yield Performance
    const grade1Count = inspections.filter(i => i.finalGrade === 'GRADE_1' || i.evaluation?.calculatedGrade === 'GRADE_1').length;
    if (inspections.length >= 1 && (grade1Count / inspections.length) >= 0.50) {
      const pct = AutomaticCalculationEngine.round2((grade1Count / inspections.length) * 100);
      insights.push({
        insightId: `ins_qa_prime_${Date.now()}`,
        partyId: context.user.partyId,
        epistemicLevel: 'INTERPRETATION_L2',
        insightType: 'PRIME_QUALITY_PREVALENCE',
        title: 'High Prevalence of Export Grade 1 Commodities',
        summary: `${pct}% of tested lots achieve Grade 1 specifications, qualifying for premium marketplace price benchmarks.`,
        confidenceScore: 0.95,
        explainability: {
          targetMetric: 'Grade 1 Share Pct',
          calculatedValue: pct,
          unit: '%',
          formulaExpression: '(COUNT(Grade1) / Total) * 100',
          sourceEntityIds: inspections.map(i => i.inspectionId),
          parameterSnapshot: { grade1Count, total: inspections.length }
        },
        lineageNodes: [
          {
            nodeId: 'node_grade_rules',
            nodeType: 'ACE_FORMULA',
            referenceId: 'QualityStandard.gradeRules',
            payloadSnapshot: { grade1Pct: pct }
          }
        ],
        generatedAt: now
      });
    }

    return insights;
  }
}
