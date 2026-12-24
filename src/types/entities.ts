/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 3 â€” Core Domain Entity Types: Identity, Organization, RBAC
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type PartyType = 'INDIVIDUAL' | 'ORGANIZATION' | 'GOVERNMENT_BODY' | 'COOPERATIVE';

export type KycTier =
  | 'TIER_0_UNVERIFIED'
  | 'TIER_1_BASIC_PHONE'
  | 'TIER_2_GOVT_ID'
  | 'TIER_3_BIOMETRIC_LEGAL';

export type RoleCode =
  | 'FARMER'
  | 'AGGREGATOR'
  | 'PROCUREMENT_OFFICER'
  | 'BUYER'
  | 'SUPPLIER'
  | 'WAREHOUSEMAN'
  | 'WAREHOUSE_OPERATOR'
  | 'QUALITY_INSPECTOR'
  | 'PROCESSOR'
  | 'TRANSPORTER'
  | 'COOPERATIVE'
  | 'ORGANIZATION_ADMIN'
  | 'NGO_MANAGER'
  | 'FINANCIER'
  | 'MADOX_ADMIN'
  | 'FIELD_OFFICER'
  | 'CUSTOMER_CARE'
  | 'PROGRAMME_MANAGER'
  | 'COMPLIANCE_OFFICER'
  | 'ANALYST';

export type OrgType =
  | 'COOPERATIVE'
  | 'AGRIBUSINESS'
  | 'OFF_TAKER'
  | 'FINANCIER'
  | 'GOVERNMENT_AGENCY'
  | 'NGO';

export type ParticipantType =
  | 'FARMER'
  | 'ASPIRING_FARMER'
  | 'TRADER'
  | 'AGGREGATOR'
  | 'BUYER'
  | 'SELLER'
  | 'PROCESSOR'
  | 'WAREHOUSE_OPERATOR'
  | 'LOGISTICS_PROVIDER'
  | 'COOPERATIVE_MEMBER'
  | 'FIELD_OFFICER'
  | 'PROGRAMME_PARTICIPANT';

export type AccountStatus =
  | 'UNVERIFIED'
  | 'PENDING_REVIEW'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'LOCKED'
  | 'DISABLED';

export interface GeoCoordinate {
  lat: number;
  lon: number;
}

export interface SettlementAccount {
  channel: 'BANK_TRANSFER' | 'MOBILE_MONEY';
  accountNumber: string;
  bankOrNetworkCode: string;
  accountName: string;
}

// ============================================================
// IDENTITY â€” PARTIES, PERSONS, ORGANIZATIONS
// ============================================================

export interface Party {
  partyId: string;
  partyType: PartyType;
  legalName: string;
  tradeName?: string;
  nationalIdOrRegNumber?: string;
  phoneNumber: string;
  email?: string;
  kycTier: KycTier;
  roles: RoleCode[];
  settlementAccount: SettlementAccount;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Person {
  personId: string;
  partyId: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  nationalIdentityNumber?: string;
  bvnOrTaxId?: string;
  city: string;
  stateProvince: string;
  country: string;
  address?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  organizationId: string;
  partyId: string; // Links to core Party for legalName, phoneNumber
  displayName?: string;
  orgType: OrgType;
  registrationNumber?: string;
  taxIdentificationNumber?: string;
  country: string;
  stateProvince: string;
  city?: string;
  address?: string;
  websiteUrl?: string;
  logoUrl?: string;
  parentOrganizationId?: string;
  ownerPersonId?: string; // Ownership
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface OrganizationMember {
  membershipId: string;
  organizationId: string;
  personId: string;
  membershipRole: 'EXECUTIVE' | 'MANAGER' | 'FIELD_OFFICER' | 'MEMBER_FARMER';
  memberIdentifier?: string;
  sharesOrPatronageUnits: number;
  joinedDate: string;
  isActive: boolean; // Deprecated
  status?: 'INVITED' | 'PENDING' | 'ACTIVE' | 'SUSPENDED' | 'REMOVED' | 'EXPIRED';
  createdAt: string;
}

export interface Project {
  projectId: string;
  organizationId: string;
  projectCode: string;
  projectName: string;
  projectType?: string;
  description?: string;
  startDate: string;
  endDate?: string;
  targetBudget: number;
  currency: string;
  status: 'DRAFT' | 'PLANNED' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';
  geography?: {
    country?: string;
    state?: string;
    lga?: string;
    community?: string;
  };
  managerId?: string;
  configuration?: any;
  createdAt: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface GeographicScope {
  scopeId: string;
  scopeName: string;
  country: string;
  stateProvince: string;
  lgaDistrict?: string;
  ward?: string;
  createdAt: string;
}

export interface ProjectParticipant {
  enrollmentId: string;
  projectId: string;
  partyId: string;
  enrollmentStatus: 'ACTIVE' | 'SUSPENDED' | 'WITHDRAWN';
  creditLineLimit: number;
  disbursedCreditValue: number;
  enrolledAt: string;
}

export interface ProjectMember {
  projectMembershipId: string;
  projectId: string;
  personId: string;
  assignedRole: RoleCode;
  assignedScopes?: string[];
  status: 'ACTIVE' | 'SUSPENDED' | 'REMOVED';
  assignedDate: string;
}

export interface Participant {
  participantId: string;
  partyId: string; // Links to Person or Party
  participantType: 'FARMER' | 'PRODUCER' | 'COOPERATIVE_MEMBER' | 'AGGREGATOR' | 'AGRICULTURAL_ORGANIZATION' | 'PROGRAMME_PARTICIPANT' | 'OTHER';
  status: 'DRAFT' | 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'ARCHIVED';
  verificationStatus: 'UNVERIFIED' | 'PARTIAL' | 'VERIFIED' | 'REJECTED';
  primaryOrganizationId?: string;
  kycTier: KycTier;
  creditRating: 'UNRATED' | 'PRIME_A' | 'GROWTH_B' | 'CAUTION_C' | 'HIGH_RISK_D';
  financingReadinessScore: number;
  farmingStatus?: 'FULL_TIME' | 'PART_TIME' | 'SEASONAL' | 'INACTIVE';
  primaryCrops?: string[];
  farmingExperienceYears?: number;
  specializedProfile: Record<string, unknown>; // Flexible schema for crops, experience, etc.
  createdByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DuplicateParticipantCandidate {
  candidateId: string;
  sourceParticipantId: string;
  targetParticipantId: string;
  matchScore: number;
  matchReasons: string[];
  status: 'PENDING' | 'MERGED' | 'REJECTED';
  reviewedByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// AGRICULTURE & FIELD OPERATIONS
// ============================================================

export interface Farm {
  farmId: string;
  participantId: string; // Linking directly to unified Participant
  organizationId?: string; // Optional org context
  projectId?: string; // Optional project context
  operationalRelationship: 'OWNER' | 'FARMER_OPERATOR' | 'TENANT' | 'MANAGER' | 'BENEFICIARY' | 'PROJECT_PARTICIPANT' | 'LEASE_HOLDER';
  farmName: string;
  country: string;
  stateProvince: string;
  lgaDistrict?: string;
  village?: string;
  boundaryCoordinates?: GeoCoordinate[];
  calculatedAreaHa: number;
  status: 'DRAFT' | 'PENDING_VERIFICATION' | 'ACTIVE' | 'TEMPORARILY_INACTIVE' | 'SUSPENDED' | 'ARCHIVED';
  verificationStatus: 'UNVERIFIED' | 'PENDING_FIELD_VISIT' | 'VERIFIED' | 'REJECTED';
  soilProfile?: {
    texture: string;
    ph: number;
    organicCarbonPct: number;
  };
  createdByUserId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FarmVerificationRecord {
  verificationId: string;
  userId: string;
  partyId: string;
  farmId?: string;
  farmName: string;
  farmAddress: string;
  state: string;
  lga: string;
  farmType: string;
  farmSize: number;
  sizeUnit: 'HECTARES' | 'ACRES' | 'PLOTS';
  cropsOrLivestock: string;
  farmerPhotoUrl?: string;
  farmPhotoUrl?: string;
  gpsLocation?: {
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    capturedAt: string;
    formattedAddress?: string;
  };
  status: 'NOT_STARTED' | 'SUBMITTED' | 'UNDER_REVIEW' | 'VERIFIED' | 'REJECTED';
  reviewerFeedback?: string;
  reviewedByUserId?: string;
  reviewedAt?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Field {
  fieldId: string;
  farmId: string;
  fieldName: string;
  calculatedAreaHa: number;
  boundaryCoordinates?: GeoCoordinate[];
  status: 'ACTIVE' | 'FALLOW' | 'RETIRED';
  verificationStatus: 'UNVERIFIED' | 'VERIFIED';
  createdAt: string;
  updatedAt: string;
}

export type CropCycleStatus =
  | 'PLANNED'
  | 'PLANTED'
  | 'VEGETATIVE'
  | 'MATURING'
  | 'HARVESTING'
  | 'COMPLETED'
  | 'CROP_FAILURE';

export interface CropCycle {
  cropCycleId: string;
  fieldId: string;
  projectId?: string;
  organizationId?: string;
  seasonCode: string;
  cropCode: string;
  varietyName?: string;
  sowingDate?: string;
  expectedHarvestDate?: string;
  actualHarvestDate?: string;
  cultivatedAreaHa: number;
  expectedYieldMtPerHa: number;
  expectedProductionMt?: number; // Calculated: cultivatedAreaHa * expectedYieldMtPerHa
  actualProductionMt?: number; // Calculated/Aggregated from HarvestEvents
  status: CropCycleStatus;
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
}

export interface InputUsage {
  inputType: 'SEED' | 'FERTILIZER' | 'PESTICIDE' | 'HERBICIDE' | 'LABOR' | 'MACHINERY' | 'OTHER';
  productName?: string;
  quantity: number;
  unit: string;
}

export interface AgronomicActivity {
  activityId: string;
  cropCycleId: string;
  activityType:
    | 'LAND_PREPARATION'
    | 'PLANTING'
    | 'FERTILIZER_APPLICATION'
    | 'PEST_CONTROL'
    | 'WEEDING'
    | 'IRRIGATION'
    | 'MONITORING'
    | 'MAINTENANCE'
    | 'HARVESTING'
    | 'POST_HARVEST';
  activityDate: string;
  inputsUsed?: InputUsage[];
  observations?: string;
  costIncurred?: number;
  recordedByUserId: string;
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'REJECTED';
  geoPoint?: GeoCoordinate;
  createdAt: string;
  updatedAt: string;
}

export interface HarvestEvent {
  harvestEventId: string;
  cropCycleId: string;
  harvestDate: string;
  grossBags?: number;
  tareBagWeightKg?: number;
  fieldMoisturePct?: number;
  recordedNetWeightKg: number;
  qualityGrade?: string;
  recordedByUserId: string;
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'REJECTED';
  geoPoint?: GeoCoordinate;
  createdAt: string;
  updatedAt: string;
}

export interface FieldOfficer {
  officerId: string;
  userId: string; // Links to core User
  partyId: string;
  assignedOrganizationId: string;
  supervisorPartyId?: string;
  deviceImeiOrId?: string;
  status: 'INVITED' | 'ONBOARDING' | 'ACTIVE' | 'SUSPENDED' | 'INACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
}

export interface FieldAssignment {
  assignmentId: string;
  officerId: string;
  organizationId: string;
  projectId?: string;
  scopeType: 'REGION' | 'PARTICIPANT_GROUP' | 'FARM' | 'ACTIVITY' | 'PARTICIPANT';
  scopeId: string; // ID of the specific scope type (e.g. state code, participant group ID)
  status: 'DRAFT' | 'ASSIGNED' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';
  assignedByUserId: string;
  startDate: string;
  endDate?: string;
  assignmentReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FieldTask {
  taskId: string;
  taskType: 'FARM_REGISTRATION' | 'CROP_MONITORING' | 'HARVEST_RECORDING' | 'INSPECTION' | 'FOLLOW_UP' | 'DOCUMENT_COLLECTION' | 'ACTIVITY_VERIFICATION' | 'OTHER';
  officerId: string;
  projectId?: string;
  participantId?: string;
  farmId?: string;
  fieldId?: string;
  cropCycleId?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  dueDate?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE';
  instructions?: string;
  evidenceRequired: boolean;
  assignedByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface FieldVisit {
  visitId: string;
  officerId: string;
  taskId?: string; // Optional link to a task
  projectId?: string;
  participantId?: string;
  farmId?: string;
  fieldId?: string;
  cropCycleId?: string;
  visitPurpose: string;
  summaryFindings?: string;
  geoPoint?: GeoCoordinate;
  status: 'SCHEDULED' | 'STARTED' | 'COMPLETED' | 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  scheduledDate?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FieldObservation {
  observationId: string;
  visitId: string;
  cropCycleId?: string;
  observationType: 'PEST_DISEASE' | 'CROP_HEALTH' | 'SOIL_CONDITION' | 'WEATHER_IMPACT' | 'COMPLIANCE' | 'GENERAL';
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  evidenceDocumentIds?: string[];
  createdAt: string;
}

export interface FieldMeasurement {
  measurementId: string;
  visitId: string;
  cropCycleId?: string;
  metricType: 'PLANT_COUNT' | 'CROP_HEIGHT' | 'AFFECTED_AREA' | 'MOISTURE_LEVEL' | 'ESTIMATED_YIELD' | 'OTHER';
  value: number;
  unit: string;
  createdAt: string;
}

export interface FieldSubmission {
  submissionId: string;
  visitId: string;
  officerId: string;
  projectId?: string;
  submissionType: 'FARM_REGISTRATION' | 'CROP_MONITORING' | 'ASSESSMENT' | 'GENERAL_OBSERVATION';
  payload?: any; // Configurable/dynamic JSON form data
  status: 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'CORRECTION_REQUIRED';
  geoPoint?: GeoCoordinate;
  reviewerUserId?: string;
  reviewNotes?: string;
  evidenceDocumentIds?: string[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// COMMODITY ENGINE
// ============================================================

export interface CommodityMaster {
  commodityCode: string;
  commonName: string;
  botanicalName?: string;
  standardMoisturePct: number;
  maxAcceptableMoisturePct: number;
  maxAcceptableForeignMatterPct: number;
  foreignMatterPenaltyRate: number;
  pricingUnit: string;
}

export interface CommodityVariety {
  varietyId: string;
  commodityCode: string;
  varietyCode: string;
  varietyName: string;
  maturationDays?: number;
  potentialYieldMtPerHa?: number;
}

export type QualityGrade = 'GRADE_1' | 'GRADE_2' | 'GRADE_3' | 'REJECTED';

export interface InspectionRecord {
  inspectionId: string;
  lotId: string;
  inspectorPartyId: string;
  testedMoisturePct: number;
  testedForeignMatterPct: number;
  testedAflatoxinPpb?: number;
  assignedGrade: QualityGrade;
  decision: 'ACCEPTED' | 'REJECTED' | 'CONDITIONAL';
  inspectedAt: string;
}

export type LotStatus = 'CREATED' | 'VERIFIED' | 'AVAILABLE' | 'RESERVED' | 'IN_TRANSIT' | 'RECEIVED' | 'STORED' | 'PARTIALLY_SOLD' | 'SOLD' | 'DELIVERED' | 'CLOSED';

export interface CommodityLot {
  lotId: string;
  lotCode: string; // e.g. LOT-2026-ORG01-000123
  commodityCode: string;
  varietyId?: string;
  harvestEventId?: string; // Direct link to harvest event
  cropCycleId?: string;
  fieldId?: string;
  originFarmId?: string;
  participantId?: string;
  projectId?: string;
  organizationId?: string;
  harvestDate: string;
  initialWeightKg: number;
  currentAvailableWeightKg: number;
  qualityGrade?: QualityGrade; // Might be set later via InspectionRecord
  lotStatus: LotStatus;
  createdAt: string;
  updatedAt: string;
}

export interface LotLineageEntry {
  lineageId: string;
  parentLotId: string;
  childLotId: string;
  contributedWeightKg: number;
  transformationReason: 'SPLIT' | 'BLEND' | 'RE_GRADING';
  createdAt: string;
}

// ============================================================
// WAREHOUSE & INVENTORY (AUTHORITATIVE INVENTORY TRUTH)
// Module 22 â€” Warehouse Management
//
// Physical inventory truth = the append-only InventoryLedger held by
// MatipRepository. Every balance (on-hand, reserved, allocated, held,
// quarantined, available) is DERIVED from ledger entries by the ACE
// (AutomaticCalculationEngine.deriveInventoryPosition). No module may keep
// a second stock balance.
// ============================================================

export type WarehouseStorageType = 'SILO_COMPLEX' | 'FLAT_WAREHOUSE' | 'COLD_CHAIN';

export type WarehouseOperatingStatus = 'ACTIVE' | 'SUSPENDED' | 'CLOSED';

export interface Warehouse {
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  /** Party that operates the facility (custodian of goods stored inside). */
  operatorPartyId: string;
  /** Party that owns the facility. May differ from the operator. Defaults to operator. */
  ownerPartyId?: string;
  /** Organization whose members are authorized to operate this warehouse. Defaults to operatorPartyId. */
  organizationId?: string;
  projectId?: string;
  managerUserId?: string;
  storageType: WarehouseStorageType;
  /** Configured capacity. Never invented â€” utilization is only computed when > 0. */
  totalCapacityMt: number;
  supportedCommodityCodes?: string[];
  stateProvince: string;
  lgaDistrict: string;
  address?: string;
  geoPoint: GeoCoordinate;
  isLicensedBonded: boolean;
  isActive: boolean;
  operatingStatus?: WarehouseOperatingStatus;
  createdAt: string;
}

/**
 * Storage location. Hierarchy supported: Warehouse â†’ Zone (label) â†’ Bin.
 * Zones are a label only; no separate zone entity is required by the business model.
 */
export interface StorageBin {
  binId: string;
  warehouseId?: string;
  zoneId: string;
  binCode: string;
  binCapacityMt: number;
  currentCommodityCode?: string;
  isActive: boolean;
}

export type InventoryMovementType =
  // Physical (change on-hand)
  | 'INTAKE'
  | 'DISPATCH'
  | 'TRANSFER_OUT'
  | 'TRANSFER_IN'
  | 'RETURN'
  | 'QUALITY_REJECTION'
  | 'LOSS_DAMAGE'
  | 'ADJUSTMENT'
  | 'SHRINKAGE_ADJUSTMENT'
  // Location only (on-hand unchanged)
  | 'INTERNAL_TRANSFER'
  // Availability only (on-hand unchanged)
  | 'RESERVATION'
  | 'RESERVATION_RELEASE'
  | 'ALLOCATION'
  | 'HOLD'
  | 'HOLD_RELEASE'
  | 'QUARANTINE'
  | 'QUARANTINE_RELEASE';

export type InventoryReferenceType =
  | 'PROCUREMENT_TICKET'
  | 'PROCUREMENT_AWARD'
  | 'WAREHOUSE_RECEIVING'
  | 'ORDER'
  | 'RESERVATION'
  | 'HOLD'
  | 'STOCK_TRANSFER'
  | 'DISPATCH'
  | 'STOCK_ADJUSTMENT'
  | 'CYCLE_COUNT';

/**
 * Append-only physical inventory ledger entry (authoritative).
 * quantityDeltaKg changes physical on-hand; the other *DeltaKg fields change
 * availability buckets without moving goods.
 */
export interface InventoryLedgerEntry {
  entryId: string;
  warehouseId: string;
  binId?: string;
  fromBinId?: string;
  lotId: string;
  commodityCode?: string;
  movementType: InventoryMovementType;
  quantityDeltaKg: number;
  reservedDeltaKg?: number;
  allocatedDeltaKg?: number;
  heldDeltaKg?: number;
  quarantinedDeltaKg?: number;
  damagedDeltaKg?: number;
  /** For INTERNAL_TRANSFER: quantity relocated between bins. */
  movedQuantityKg?: number;
  runningBalanceKg: number;
  /** Inventory owner (may differ from warehouse owner/operator). */
  ownerPartyId?: string;
  referenceType?: InventoryReferenceType;
  referenceId?: string;
  referenceTicketId?: string;
  referenceWaybillId?: string;
  referenceOrderId?: string;
  reason?: string;
  userId?: string;
  recordedAt: string;
}

/** Derived (never stored) inventory position for a warehouse + lot. */
export interface InventoryPosition {
  warehouseId: string;
  lotId: string;
  commodityCode?: string;
  ownerPartyId?: string;
  custodianPartyId?: string;
  storageBinId?: string;
  onHandKg: number;
  reservedKg: number;
  allocatedKg: number;
  heldKg: number;
  quarantinedKg: number;
  damagedKg?: number;
  availableKg: number;
  firstIntakeAt?: string;
  lastMovementAt?: string;
}

export type CommodityUnit = 'KG' | 'METRIC_TON' | 'BAG_50KG' | 'BAG_100KG';

export interface InventoryAgingBucket {
  bucket: '0_30_DAYS' | '31_60_DAYS' | '61_90_DAYS' | 'OVER_90_DAYS';
  minDays: number;
  maxDays: number;
  quantityKg: number;
  quantityMt: number;
  lotCount: number;
  percentage: number;
}

export interface InventoryAgingAnalysis {
  asOfDate: string;
  warehouseId?: string;
  totalQuantityKg: number;
  totalQuantityMt: number;
  buckets: InventoryAgingBucket[];
  averageAgeDays: number;
}

export interface InventoryValuationItem {
  warehouseId: string;
  lotId: string;
  commodityCode: string;
  quantityKg: number;
  quantityMt: number;
  unitPriceNgnPerMt: number;
  totalValueNgn: number;
}

export interface InventoryValuationReport {
  asOfDate: string;
  warehouseId?: string;
  totalQuantityKg: number;
  totalQuantityMt: number;
  totalValueNgn: number;
  currency: 'NGN';
  items: InventoryValuationItem[];
}

export interface LotTraceabilityRecord {
  lotId: string;
  lotCode: string;
  commodityCode: string;
  variety?: string;
  harvestDate?: string;
  originFarm?: { farmId: string; farmName?: string; state?: string; lga?: string };
  producerParty?: { partyId: string; legalName: string };
  intakeTickets: { ticketId: string; ticketSerial: string; netWeightKg: number; date: string }[];
  currentPositions: { warehouseId: string; warehouseName: string; onHandKg: number; availableKg: number; binId?: string }[];
  ledgerHistory: InventoryLedgerEntry[];
  reservations: InventoryReservation[];
  dispatches: { dispatchId: string; orderId: string; quantityKg: number; status: string; destinationPartyId: string }[];
}

export type ReceivingSourceType =
  | 'PROCUREMENT'
  | 'FARMER_INTAKE'
  | 'SUPPLIER'
  | 'AGGREGATOR'
  | 'INTER_WAREHOUSE_TRANSFER'
  | 'RETURN';

export type ReceivingQualityStatus =
  | 'PENDING_INSPECTION'
  | 'ACCEPTED'
  | 'CONDITIONALLY_ACCEPTED'
  | 'REJECTED'
  | 'QUARANTINED';

/** Physical receiving EVENT. Inventory is the resulting ledger state. */
export interface WarehouseReceivingRecord {
  receivingId: string;
  warehouseId: string;
  binId?: string;
  lotId: string;
  commodityCode: string;
  sourceType: ReceivingSourceType;
  sourceReferenceId: string;
  ownerPartyId: string;
  expectedQuantityKg: number;
  receivedQuantityKg: number;
  acceptedQuantityKg: number;
  rejectedQuantityKg: number;
  qualityStatus: ReceivingQualityStatus;
  inspectionRecordId?: string;
  overReceipt?: { authorizedByUserId: string; reason: string; excessKg: number };
  documentIds: string[];
  idempotencyKey: string;
  receiverUserId: string;
  receivedAt: string;
}

export type ReservationKind = 'RESERVATION' | 'ALLOCATION';
export type ReservationStatus = 'ACTIVE' | 'RELEASED' | 'CONSUMED' | 'EXPIRED';

export interface InventoryDashboardData {
  totalOnHandKg: number;
  totalOnHandMt: number;
  totalAvailableKg: number;
  totalAvailableMt: number;
  totalReservedKg: number;
  totalAllocatedKg: number;
  totalHeldKg: number;
  totalQuarantinedKg: number;
  totalDamagedKg: number;
  totalValuationNgn: number;
  activeLotCount: number;
  activeWarehouseCount: number;
  preferredWeightUnit: string;
  agingSummary: InventoryAgingAnalysis;
  positions: InventoryPosition[];
  recentMovements: InventoryLedgerEntry[];
  commodityBreakdown: {
    commodityCode: string;
    onHandKg: number;
    availableKg: number;
    reservedKg: number;
    valuationNgn: number;
    lotCount: number;
  }[];
}

export interface InventoryReservation {
  reservationId: string;
  warehouseId: string;
  lotId: string;
  commodityCode?: string;
  quantityKg: number;
  kind: ReservationKind;
  referenceType: 'ORDER' | 'PROCUREMENT' | 'PROJECT';
  referenceId: string;
  destinationPartyId?: string;
  status: ReservationStatus;
  createdByUserId: string;
  expiresAt?: string; // Module 23: TTL for automated reservation expiration
  createdAt: string;
  updatedAt: string;
}

export type InventoryHoldType = 'HOLD' | 'QUARANTINE';
export type InventoryHoldStatus = 'ACTIVE' | 'RELEASED' | 'REJECTED';

export interface InventoryHold {
  holdId: string;
  warehouseId: string;
  lotId: string;
  quantityKg: number;
  holdType: InventoryHoldType;
  reason: string;
  sourceReceivingId?: string;
  status: InventoryHoldStatus;
  placedByUserId: string;
  decidedByUserId?: string;
  decisionReason?: string;
  createdAt: string;
  decidedAt?: string;
}

export type StockTransferType = 'INTERNAL' | 'INTER_WAREHOUSE';
export type StockTransferStatus = 'IN_TRANSIT' | 'RECEIVED' | 'COMPLETED';

export interface StockTransfer {
  transferId: string;
  transferType: StockTransferType;
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  fromBinId?: string;
  toBinId?: string;
  lotId: string;
  commodityCode?: string;
  ownerPartyId?: string;
  quantityKg: number;
  receivedQuantityKg?: number;
  transitVarianceKg?: number;
  status: StockTransferStatus;
  reason?: string;
  initiatedByUserId: string;
  receivedByUserId?: string;
  initiatedAt: string;
  completedAt?: string;
}

export type DispatchStatus = 'PENDING' | 'PICKING' | 'PACKED' | 'DISPATCHED' | 'CANCELLED';

export interface WarehouseDispatchItem {
  reservationId: string;
  lotId: string;
  quantityKg: number;
  pickedFromBinId?: string;
  packageCount?: number;
  packagingType?: string;
}

export interface WarehouseDispatch {
  dispatchId: string;
  warehouseId: string;
  orderId: string;
  destinationPartyId: string;
  items: WarehouseDispatchItem[];
  status: DispatchStatus;
  waybillId?: string;
  createdByUserId: string;
  dispatchedByUserId?: string;
  createdAt: string;
  updatedAt: string;
  dispatchedAt?: string;
}

export type StockAdjustmentCategory =
  | 'DAMAGE'
  | 'SPOILAGE'
  | 'THEFT'
  | 'MEASUREMENT_VARIANCE'
  | 'NATURAL_LOSS'
  | 'OPERATIONAL_LOSS'
  | 'CYCLE_COUNT_VARIANCE'
  | 'CORRECTION';

export type StockAdjustmentStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

export interface StockAdjustment {
  adjustmentId: string;
  warehouseId: string;
  lotId: string;
  commodityCode?: string;
  quantityDeltaKg: number;
  category: StockAdjustmentCategory;
  reason: string;
  evidenceDocumentIds: string[];
  status: StockAdjustmentStatus;
  cycleCountId?: string;
  workflowInstanceId?: string;
  requiresDualControl?: boolean;
  requestedByUserId: string;
  decidedByUserId?: string;
  decisionReason?: string;
  createdAt: string;
  decidedAt?: string;
}

export interface CycleCount {
  cycleCountId: string;
  warehouseId: string;
  lotId: string;
  expectedQuantityKg: number;
  countedQuantityKg: number;
  varianceKg: number;
  variancePct: number;
  status: 'MATCHED' | 'VARIANCE_PENDING_ADJUSTMENT';
  adjustmentId?: string;
  countedByUserId: string;
  countedAt: string;
}

/** Central notification outbox (Module 22 seeds it; consumed by the Notification Center & Module 35). */
export interface NotificationRecord {
  notificationId: string;
  recipientPartyId: string;
  recipientUserId?: string;
  organizationId?: string;
  projectId?: string;
  category: string;
  eventType?: string;
  priority?: 'LOW' | 'NORMAL' | 'HIGH' | 'CRITICAL';
  title: string;
  message: string;
  entityTable?: string;
  entityId?: string;
  destinationRoute?: string;
  isRead: boolean;
  readAt?: string;
  isMandatory?: boolean;
  isAnnouncement?: boolean;
  idempotencyKey?: string;
  channels?: Array<'IN_APP' | 'EMAIL' | 'SMS' | 'PUSH'>;
  deliveryStatus?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface WarehouseReceipt {
  receiptId: string;
  receiptNumber: string;
  warehouseId: string;
  depositorPartyId: string;
  lotId: string;
  storedWeightKg: number;
  isNegotiable: boolean;
  isEncumberedLien: boolean;
  status: 'ACTIVE' | 'PLEDGED' | 'REDEEMED' | 'CANCELLED';
  issuedAt: string;
}

// ============================================================
// PROCUREMENT (MODULE 21)
// ============================================================

export type ProcurementStatus = 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'APPROVED' | 'SOURCING' | 'AWARDED' | 'FULFILLING' | 'RECEIVING' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';

export interface ProcurementRequirement {
  requirementId: string;
  organizationId: string;
  projectId?: string;
  commodityCode: string;
  requiredQuantityMt: number;
  targetDeliveryDate: string;
  deliveryLocation: string;
  status: ProcurementStatus;
  requesterUserId: string;
  budgetAmount?: number;
  currency?: string;
  createdAt: string;
  updatedAt: string;
}

export type QuotationStatus = 'SUBMITTED' | 'EVALUATING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';

export interface SupplierQuotation {
  quotationId: string;
  requirementId: string;
  supplierPartyId: string;
  quantityMt: number;
  unitPrice: number;
  currency: string;
  deliveryDate: string;
  status: QuotationStatus;
  createdAt: string;
}

export interface ProcurementAward {
  awardId: string;
  requirementId: string;
  quotationId: string;
  supplierPartyId: string;
  awardedQuantityMt: number;
  awardedTotalValue: number;
  currency: string;
  orderId?: string; // Link to the actual generated Order
  awardedAt: string;
  awardedByUserId: string;
}

export interface ReceivingRecord {
  receivingId: string;
  procurementAwardId?: string; // Optional if receiving without procurement (e.g. ad-hoc)
  orderId?: string;
  supplierPartyId: string;
  commodityCode: string;
  receivedQuantityMt: number;
  acceptedQuantityMt: number;
  rejectedQuantityMt: number;
  lotId?: string; // Generated Lot
  warehouseId?: string;
  /** Link to the authoritative physical receiving event (Module 22). */
  warehouseReceivingId?: string;
  warehouseReceiptId?: string;
  receivedAt: string;
  receiverUserId: string;
}

// ============================================================
// MARKETPLACE & TRADE
// ============================================================

export type ListingType = 'SPOT_SELL' | 'FORWARD_SELL' | 'INPUT_OFFER';
export type ListingStatus = 'ACTIVE' | 'PAUSED' | 'UNAVAILABLE' | 'PROCESSING' | 'DRAFT' | 'FULFILLED' | 'EXPIRED' | 'REJECTED';

export interface MarketplaceListing {
  listingId: string;
  id?: string;
  sellerPartyId: string;
  listingType: ListingType;
  commodityCode: string;
  commodityName?: string;
  category?: string;
  description?: string;
  specifications?: string;
  measurementUnit?: string;
  initialStockQuantity?: number;
  lotId?: string;
  warehouseId?: string;
  availableQuantityMt: number;
  reservedQuantityMt?: number;
  soldQuantityMt?: number;
  dispatchedQuantityMt?: number;
  deliveredQuantityMt?: number;
  unitPrice: number;
  currency: string;
  deliveryTerms?: 'EX_WAREHOUSE' | 'FOB_FARM_GATE' | 'DELIVERED_BUYER';
  stateProvince: string;
  origin?: string;
  harvestPeriod?: string;
  packaging?: string;
  storageRequirements?: string;
  supplyPeriod?: string;
  traceability?: string;
  certification?: string;
  qualityGrade?: QualityGrade | string;
  quality?: string;
  commodityPhotoUrl?: string;
  photoUrl?: string;
  minOrderQuantityMt?: number;
  status: ListingStatus;
  createdAt: string;
  updatedAt?: string;
  expiresAt?: string;
}

export type ContractType = 'SPOT' | 'FORWARD' | 'OUTGROWER_OFFTAKE';
export type ContractStatus =
  | 'SIGNED'
  | 'IN_FULFILMENT'
  | 'FULFILLED'
  | 'DISPUTED'
  | 'CANCELLED';

export interface TradeContract {
  contractId: string;
  contractNumber: string;
  buyerPartyId: string;
  sellerPartyId: string;
  commodityCode: string;
  contractType: ContractType;
  totalQuantityMt: number;
  agreedUnitPrice: number;
  totalContractValue: number;
  currency: string;
  contractStatus: ContractStatus;
  signedAt: string;
  fulfillmentDeadline: string;
}

export interface PriceFeedSnapshot {
  feedId: string;
  commodityCode: string;
  stateProvince: string;
  lgaDistrict: string;
  spotPricePerMt: number;
  currency: string;
  sourceMarketName?: string;
  capturedAt: string;
}

// ============================================================
// PROCUREMENT
// ============================================================

export type ProcurementTicketStatus =
  | 'DRAFT'
  | 'WEIGHED'
  | 'GRADED'
  | 'PRICED'
  | 'COMMITTED'
  | 'ESCROW_RESERVED'
  | 'DISBURSED'
  | 'INTAKE_STORED'
  | 'REJECTED'
  | 'DISPUTED';

export interface ProcurementTicket {
  ticketId: string;
  ticketSerial: string;
  farmerPartyId: string;
  aggregatorPartyId: string;
  commodityCode: string;

  // Level 0: Raw Inviolable Captured Data
  rawScaleGrossKg: number;
  rawScaleTareKg: number;
  rawMoisturePct: number;
  rawForeignMatterPct: number;
  rawBaseUnitPrice: number;
  currency: string;
  captureGpsPoint?: GeoCoordinate;
  capturedByPartyId: string;
  captureDeviceId: string;
  capturedAt: string;

  // Level 1: Derived Calculations (Auto-computed by ACE)
  calcNetWeightKg: number;
  calcAdjustedStdWeightKg: number;
  calcQualityDiscountFactor: number;
  calcEffectiveUnitPrice: number;
  calcTotalPayableValue: number;

  ticketStatus: ProcurementTicketStatus;
  digitalSignatureHash: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// LOGISTICS & TRANSPORT
// ============================================================

export interface Transporter {
  transporterId: string;
  partyId: string;
  companyName: string;
  fleetSize: number;
  gitInsurancePolicyNumber?: string;
  contactPhone?: string;
  contactEmail?: string;
  stateProvince?: string;
  lgaDistrict?: string;
  address?: string;
  ratingTier?: 'PLATINUM' | 'GOLD' | 'SILVER' | 'BRONZE' | 'PROBATION';
  isActive: boolean;
  createdAt: string;
}

export interface Vehicle {
  vehicleId: string;
  transporterId: string;
  licensePlateNumber: string;
  vehicleType: 'FLATBED_30T' | 'TIPPER_15T' | 'BOX_TRUCK';
  tareWeightKg: number;
  maxPayloadKg: number;
  isTrackedGps: boolean;
}

export interface Driver {
  driverId: string;
  personId: string;
  transporterId: string;
  driverName?: string;
  phone?: string;
  commercialLicenseNumber: string;
  licenseExpiry: string;
  isActive: boolean;
}

export interface Waybill {
  waybillId: string;
  waybillNumber: string;
  consignmentId: string;
  vehicleId: string;
  driverId: string;
  originWarehouseId: string;
  destinationPartyId: string;
  dispatchGrossWeightKg: number;
  dispatchTareWeightKg: number;
  dispatchNetWeightKg: number;
  securitySealNumbers: string[];
  dispatchedAt: string;
  status: 'IN_TRANSIT' | 'DELIVERED' | 'DISCREPANCY_FLAGGED';
}

export interface ProofOfDelivery {
  podId: string;
  waybillId: string;
  receivedGrossWeightKg: number;
  receivedTareWeightKg: number;
  receivedNetWeightKg: number;
  inTransitShrinkageLossKg: number;
  receiverPartyId: string;
  receiverDigitalSignatureHash: string;
  deliveryTimestamp: string;
}

export type ShipmentStatus =
  | 'DRAFT'
  | 'PLANNED'
  | 'SCHEDULED'
  | 'LOADING'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'ARRIVED'
  | 'UNLOADING'
  | 'DELIVERED'
  | 'PARTIALLY_DELIVERED'
  | 'EXCEPTION'
  | 'RETURNED'
  | 'CANCELLED';

export type LogisticsRequestType =
  | 'PROCUREMENT_INBOUND'
  | 'INTER_WAREHOUSE_TRANSFER'
  | 'OUTBOUND_SALES_DELIVERY'
  | 'RETURN_TO_BASE';

export type LogisticsRequestStatus = 'PENDING' | 'ASSIGNED' | 'FULFILLED' | 'CANCELLED';
export type LogisticsUrgency = 'STANDARD' | 'EXPEDITED' | 'CRITICAL';

export interface LogisticsRequest {
  requestId: string;
  requestNumber: string;
  requestType: LogisticsRequestType;
  sourceWarehouseId?: string;
  sourceLocationName: string;
  destinationWarehouseId?: string;
  destinationPartyId?: string;
  destinationLocationName: string;
  originPartyId?: string;
  commodityCode: string;
  lotId?: string;
  targetQuantityKg: number;
  urgency: LogisticsUrgency;
  status: LogisticsRequestStatus;
  shipmentId?: string;
  orderId?: string;
  contractId?: string;
  transferId?: string;
  requestedDate: string;
  fulfilledDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShipmentItem {
  itemId: string;
  shipmentId: string;
  lotId: string;
  commodityCode: string;
  commodityName?: string;
  grade?: QualityGrade;
  bagCount?: number;
  grossWeightKg: number;
  tareWeightKg: number;
  netWeightKg: number;
  allocatedStorageBinId?: string;
}

export interface Shipment {
  shipmentId: string;
  shipmentNumber: string;
  logisticsRequestId?: string;
  shipmentType: LogisticsRequestType;
  status: ShipmentStatus;
  originWarehouseId?: string;
  originLocationName: string;
  destinationWarehouseId?: string;
  destinationPartyId?: string;
  destinationLocationName: string;
  transporterId: string;
  vehicleId: string;
  driverId: string;
  waybillId: string;
  waybillNumber: string;
  items: ShipmentItem[];
  totalGrossWeightKg: number;
  totalTareWeightKg: number;
  totalNetWeightKg: number;
  securitySealNumbers: string[];
  estimatedDepartureTime: string;
  actualDepartureTime?: string;
  estimatedArrivalTime: string;
  actualArrivalTime?: string;
  freightCostNgn: number;
  freightPaymentStatus: 'PENDING' | 'SETTLED' | 'WITHHELD';
  podId?: string;
  shrinkageTolerancePct: number;
  currentGpsLocation?: GeoCoordinate;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type TrackingEventType =
  | 'DEPARTED'
  | 'CHECKPOINT'
  | 'DELAY'
  | 'BREAKDOWN'
  | 'ROUTE_DEVIATION'
  | 'ARRIVED'
  | 'POD_SIGNED'
  | 'EXCEPTION_RECORDED';

export interface TrackingEvent {
  eventId: string;
  shipmentId: string;
  eventType: TrackingEventType;
  timestamp: string;
  locationName: string;
  geoPoint?: GeoCoordinate;
  description: string;
  recordedByUserId: string;
  delayMinutes?: number;
  metadata?: Record<string, any>;
}

export type DeliveryExceptionType =
  | 'TRANSIT_SHRINKAGE_EXCEEDED'
  | 'DAMAGED_CARGO'
  | 'SEAL_TAMPERED'
  | 'ACCIDENT'
  | 'BREAKDOWN'
  | 'REJECTED_BY_RECEIVER'
  | 'WEIGHT_DISCREPANCY'
  | 'LATE_DELIVERY'
  | 'OTHER';

export type DeliveryExceptionSeverity = 'MINOR' | 'MODERATE' | 'CRITICAL';
export type DeliveryExceptionStatus = 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'INSURANCE_CLAIM_FILED';

export interface DeliveryException {
  exceptionId: string;
  shipmentId: string;
  exceptionType: DeliveryExceptionType;
  severity: DeliveryExceptionSeverity;
  description: string;
  dispatchedWeightKg?: number;
  receivedWeightKg?: number;
  discrepancyKg?: number;
  status: DeliveryExceptionStatus;
  resolutionNotes?: string;
  reportedAt: string;
  resolvedAt?: string;
  reportedByUserId: string;
}

export interface RouteStop {
  stopId: string;
  stopSequence: number;
  locationName: string;
  warehouseId?: string;
  geoPoint?: GeoCoordinate;
  estimatedArrival: string;
  actualArrival?: string;
  action: 'PICKUP' | 'DROP' | 'CHECKPOINT';
  status: 'PENDING' | 'COMPLETED' | 'SKIPPED';
}

export interface LogisticsRoute {
  routeId: string;
  routeCode: string;
  routeName: string;
  originName: string;
  destinationName: string;
  distanceKm: number;
  estimatedHours: number;
  corridorName: string;
  isActive: boolean;
  stops?: RouteStop[];
}

export interface CarrierPerformanceMetrics {
  transporterId: string;
  companyName: string;
  totalShipments: number;
  completedShipments: number;
  onTimeDeliveryRatePct: number;
  averageShrinkagePct: number;
  exceptionRatePct: number;
  safetyScore: number;
  ratingTier: 'PLATINUM' | 'GOLD' | 'SILVER' | 'BRONZE' | 'PROBATION';
}

export interface LogisticsDashboardData {
  activeShipmentsCount: number;
  inTransitCount: number;
  deliveredCount: number;
  exceptionCount: number;
  totalCargoMovedKg: number;
  totalTransitLossKg: number;
  avgTransitShrinkagePct: number;
  onTimeDeliveryRatePct: number;
  topCarriers: CarrierPerformanceMetrics[];
  recentShipments: Shipment[];
  recentExceptions: DeliveryException[];
}

// ============================================================
// ORDERS & COMMERCE
// ============================================================

export interface CartItem {
  itemId: string;
  listingId: string;
  quantityMt: number;
}

export interface Cart {
  cartId: string;
  buyerPartyId: string;
  items: CartItem[];
  updatedAt: string;
}

export type OrderType =
  | 'MARKETPLACE'
  | 'DIRECT_COMMERCIAL'
  | 'PROCUREMENT'
  | 'INTERNAL_TRANSFER'
  | 'PROJECT';

export type OrderSource =
  | 'MARKETPLACE'
  | 'DIRECT'
  | 'PROCUREMENT_AWARD'
  | 'CONTRACT'
  | 'SYSTEM';

export type OrderStatus =
  | 'DRAFT'
  | 'PENDING_CONFIRMATION'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'IN_FULFILMENT'
  | 'PARTIALLY_FULFILLED'
  | 'FULFILLED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'RETURNED'
  | 'DISPUTED';

export type OrderPaymentStatus =
  | 'PENDING'
  | 'AUTHORIZED'
  | 'PAID'
  | 'PARTIALLY_PAID'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type OrderFulfillmentStatus =
  | 'UNFULFILLED'
  | 'PARTIALLY_ALLOCATED'
  | 'ALLOCATED'
  | 'READY_FOR_DISPATCH'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'PARTIALLY_DELIVERED'
  | 'DELIVERED'
  | 'RETURNED'
  | 'CANCELLED';

export interface DeliveryAddress {
  recipientName: string;
  recipientPhone: string;
  recipientEmail?: string;
  deliveryAddress: string;
  city: string;
  stateProvince: string;
  country: string;
  deliveryInstructions?: string;
  coordinates?: GeoCoordinate;
}

export interface Order {
  orderId: string;
  orderNumber: string;
  parentOrderId?: string;
  orderType?: OrderType;
  source?: OrderSource;
  contractId?: string;
  procurementRequirementId?: string;
  buyerPartyId: string;
  sellerPartyId: string;
  organizationId?: string;
  projectId?: string;
  currency: string;
  subtotal?: number;
  deliveryFee?: number;
  platformFee?: number;
  taxAmount?: number;
  discountAmount?: number;
  totalOrderValue: number;
  paymentStatus?: OrderPaymentStatus;
  fulfillmentStatus?: OrderFulfillmentStatus;
  status: OrderStatus;
  deliveryAddress?: DeliveryAddress;
  expectedDeliveryDate?: string;
  notes?: string;
  metadata?: Record<string, any>;
  cancelledAt?: string;
  cancellationReason?: string;
  disputeReason?: string;
  disputeStatus?: 'NONE' | 'OPEN' | 'RESOLVED';
  settlementEligible?: boolean;
  settlementStatus?: 'NOT_READY' | 'ELIGIBLE' | 'SETTLED';
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
}

export interface OrderItem {
  itemId: string;
  orderId: string;
  listingId?: string;
  sellerPartyId?: string;
  sellerName?: string;
  commodityCode: string;
  commodityName?: string;
  lotId?: string;
  warehouseId?: string;
  reservationId?: string;
  quantityMt: number;
  quantityKg?: number;
  dispatchedQuantityKg?: number;
  deliveredQuantityKg?: number;
  unitPrice: number;
  qualityGrade: QualityGrade;
  subtotalValue: number;
  status?: 'PENDING' | 'RESERVED' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED' | 'RETURNED';
  notes?: string;
}

export interface OrderFulfillment {
  fulfillmentId: string;
  orderId: string;
  sellerPartyId: string;
  shipmentId?: string;
  waybillNumber?: string;
  carrierName?: string;
  allocatedWarehouseId?: string;
  itemIds: string[];
  status: OrderFulfillmentStatus;
  dispatchedAt?: string;
  deliveredAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type OrderTimelineEventType =
  | 'ORDER_CREATED'
  | 'PAYMENT_CONFIRMED'
  | 'ORDER_CONFIRMED'
  | 'INVENTORY_RESERVED'
  | 'PICKING_STARTED'
  | 'PACKED'
  | 'SHIPMENT_CREATED'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'DELIVERED'
  | 'POD_CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'RETURNED'
  | 'DISPUTE_OPENED'
  | 'DISPUTE_RESOLVED';

export interface OrderTimelineEvent {
  eventId: string;
  orderId: string;
  eventType: OrderTimelineEventType;
  timestamp: string;
  title: string;
  description: string;
  actorUserId?: string;
  actorName?: string;
  referenceId?: string;
  metadata?: Record<string, any>;
}

export interface OrderDashboardData {
  totalOrdersCount: number;
  pendingOrdersCount: number;
  inFulfilmentOrdersCount: number;
  deliveredOrdersCount: number;
  completedOrdersCount: number;
  disputedOrdersCount: number;
  totalGrossMerchandiseValueNgn: number;
  averageOrderCycleTimeHours: number;
  onTimeDeliveryRatePct: number;
  preferredWeightUnit: string;
  recentOrders: Order[];
}

// ============================================================
// PAYMENTS & WALLET
// ============================================================

export * from './payment.ts';

export interface Wallet {
  walletId: string;
  partyId: string;
  accountNumber?: string;
  walletAccountNumber?: string;
  currency: string;
  availableBalance: number;
  escrowLockedBalance: number;
  reservedWithdrawalBalance?: number;
  isFrozen: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WalletLedgerEntry {
  entryId: string;
  walletId: string;
  entryType: 'CREDIT' | 'DEBIT';
  direction?: 'CREDIT' | 'DEBIT';
  type?: 'CREDIT' | 'DEBIT';
  amount: number;
  feeAmount?: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceTransactionId?: string;
  reference?: string;
  transferId?: string;
  counterpartyName?: string;
  counterpartyAccountNumber?: string;
  status?: string;
  narration: string;
  description?: string;
  createdAt: string;
}

export type ClearingStatus =
  | 'PENDING_FUNDS'
  | 'ESCROW_LOCKED'
  | 'EXECUTED_CLEARED'
  | 'FAILED_REVERTED';

export type SettlementSplitCategory =
  | 'FARMER_PAYOUT'
  | 'AGGREGATOR_COMMISSION'
  | 'INPUT_LOAN_RECOVERY'
  | 'LOGISTICS_FEE'
  | 'WAREHOUSE_FEE'
  | 'PLATFORM_FEE';

export interface SettlementSplit {
  splitId: string;
  recipientPartyId: string;
  splitCategory: SettlementSplitCategory;
  amount: number;
  payoutChannel: 'BANK_TRANSFER' | 'MOBILE_MONEY';
  settlementReference?: string;
  status: 'PENDING' | 'EXECUTED' | 'FAILED';
}

export interface FinancialTransaction {
  transactionId: string;
  referenceNumber: string;
  procurementTicketId?: string;
  contractId?: string;
  totalClearingAmount: number;
  currency: string;
  splits: SettlementSplit[];
  status: ClearingStatus;
  createdAt: string;
  settledAt?: string;
}

// ============================================================
// DOCUMENTS & SUPPORT
// ============================================================
// DOCUMENTS, COMPLIANCE & APPROVALS (MODULE 33)
// ============================================================

export * from './compliance-approvals.ts';
export * from './customer-care.ts';

// ============================================================
// WORKFLOW & AUDIT
// ============================================================

export interface WorkflowDefinition {
  workflowId: string;
  workflowCode: string;
  workflowName: string;
  description?: string;
  initialState: string;
  states: string[];
  transitions: Array<{ from: string; to: string; requiredRole?: RoleCode }>;
  createdAt: string;
}

export interface WorkflowInstance {
  instanceId: string;
  workflowId: string;
  entityTable: string;
  entityId: string;
  currentState: string;
  history: Array<{ from: string; to: string; actorPartyId: string; timestamp: string }>;
  updatedAt: string;
}

// ============================================================
// INTELLIGENCE
// ============================================================

export type EpistemicLevel =
  | 'FACT_L0'
  | 'DERIVED_L1'
  | 'INTERPRETATION_L2'
  | 'FORECAST_L3';

export interface IntelligenceLineageNode {
  nodeId: string;
  nodeType: 'SOURCE_RECORD' | 'ACE_FORMULA' | 'BENCHMARK' | 'COMPOSITE';
  referenceId: string;
  payloadSnapshot: Record<string, unknown>;
}

export interface IntelligenceInsight {
  insightId: string;
  partyId?: string;
  epistemicLevel: EpistemicLevel;
  insightType: string;
  title: string;
  summary: string;
  confidenceScore: number;
  explainability: {
    targetMetric: string;
    calculatedValue: number;
    unit: string;
    formulaExpression: string;
    sourceEntityIds: string[];
    parameterSnapshot: Record<string, unknown>;
    dateRangeStart?: string;
    dateRangeEnd?: string;
  };
  lineageNodes: IntelligenceLineageNode[];
  generatedAt: string;
}

export interface FriScoreBreakdown {
  productionReliability: { score: number; weight: number };
  transactionRegularity: { score: number; weight: number };
  qualityCompliance: { score: number; weight: number };
  debtRecoveryCapacity: { score: number; weight: number };
  kycCollateralVerification: { score: number; weight: number };
}

export interface FinancingReadinessProfile {
  profileId: string;
  partyId: string;
  compositeFriScore: number;
  riskCategory: 'PRIME_A' | 'GROWTH_B' | 'CAUTION_C' | 'HIGH_RISK_D';
  creditCapacityCeiling: number;
  breakdown: FriScoreBreakdown;
  evaluatedAt: string;
}

// ============================================================
// MODULE 24 — QUALITY CONTROL & GRADING SYSTEM
// ============================================================

export type QualityDataType = 'NUMERIC' | 'PERCENTAGE' | 'CATEGORICAL' | 'BOOLEAN';

export interface QualityAttributeDefinition {
  attributeCode: string;
  attributeName: string;
  dataType: QualityDataType;
  unit: string;
  minAcceptable?: number;
  maxAcceptable?: number;
  targetValue?: number;
  allowedValues?: string[];
  isMandatory: boolean;
  weightInScoring: number; // e.g. 0.30
  defectThreshold?: number; // e.g. > 15% causes immediate failure
}

export interface QualityGradeRule {
  gradeCode: QualityGrade;
  gradeName: string;
  minCompositeScore: number;
  maxMoisturePct?: number;
  maxForeignMatterPct?: number;
  maxDefectPct?: number;
  priceMultiplier: number;
  description?: string;
}

export interface QualityStandard {
  standardId: string;
  standardCode: string;
  standardName: string;
  commodityCode: string;
  organizationId?: string;
  projectId?: string;
  version: number;
  isActive: boolean;
  attributes: QualityAttributeDefinition[];
  gradeRules: QualityGradeRule[];
  defaultSamplingMethod?: string;
  minSampleWeightGrams?: number;
  createdAt: string;
  updatedAt: string;
}

export type InspectionStage =
  | 'HARVEST'
  | 'RECEIVING'
  | 'STORAGE'
  | 'DISPATCH'
  | 'PRE_TRADE'
  | 'DISPUTE';

export type InspectionStatus =
  | 'REQUESTED'
  | 'SCHEDULED'
  | 'SAMPLED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CONDITIONAL'
  | 'QUARANTINED'
  | 'RELEASED'
  | 'DISPOSED';

export interface InspectionSample {
  sampleId: string;
  inspectionId: string;
  sampleNumber: string;
  sampleWeightKg: number;
  samplingMethod: string;
  sampleSource: 'TRUCK_BED' | 'BAG_RANDOM' | 'SILO_DISCHARGE' | 'WAREHOUSE_STACK' | 'FIELD_PLOT';
  sampleLocation?: string;
  sampledByUserId: string;
  sampledAt: string;
  notes?: string;
}

export interface QualityMeasurement {
  measurementId: string;
  inspectionId: string;
  sampleId?: string;
  attributeCode: string;
  numericValue?: number;
  stringValue?: string;
  booleanValue?: boolean;
  unit: string;
  inspectorUserId: string;
  observedAt: string;
  isCompliant: boolean;
  varianceFromTarget?: number;
}

export interface QualityEvaluationResult {
  compositeQualityScore: number; // 0 to 100
  calculatedGrade: QualityGrade;
  decision: 'ACCEPTED' | 'REJECTED' | 'CONDITIONAL' | 'QUARANTINED';
  qualityDiscountFactor: number;
  isPassing: boolean;
  attributeScores: Record<string, { value: number; score: number; status: 'PASS' | 'WARN' | 'FAIL'; note?: string }>;
  violations: string[];
  evaluatedAt: string;
}

export interface QualityOverride {
  overrideId: string;
  inspectionId: string;
  originalGrade: QualityGrade;
  newGrade: QualityGrade;
  originalDecision: string;
  newDecision: string;
  reason: string;
  overriddenByUserId: string;
  overriddenAt: string;
}

export interface QualityInspection {
  inspectionId: string;
  inspectionNumber: string;
  standardId: string;
  standardVersion: number;
  commodityCode: string;
  lotId: string;
  warehouseId?: string;
  binId?: string;
  receivingId?: string;
  procurementRequirementId?: string;
  orderId?: string;
  supplierPartyId?: string;
  ownerPartyId: string;
  organizationId?: string;
  projectId?: string;
  stage: InspectionStage;
  status: InspectionStatus;
  assignedInspectorUserId?: string;
  samples: InspectionSample[];
  measurements: QualityMeasurement[];
  evaluation?: QualityEvaluationResult;
  evaluationResult?: any;
  finalGrade?: QualityGrade;
  reviewedByUserId?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  override?: QualityOverride;
  evidenceDocumentIds: string[];
  notes?: string;
  requestedAt: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LotQualityHistory {
  lot?: CommodityLot;
  lotId: string;
  lotCode?: string;
  commodityCode: string;
  originFarmId?: string;
  producerPartyId?: string;
  currentGrade?: QualityGrade;
  currentStatus?: string;
  isUnderQuarantine?: boolean;
  totalInspections: number;
  inspections: QualityInspection[];
  samples?: InspectionSample[];
  measurements?: QualityMeasurement[];
  overrides?: QualityOverride[];
  latestInspection?: QualityInspection;
  holdHistory: InventoryHold[];
}

export interface QualityDashboardData {
  totalInspections: number;
  passedInspections?: number;
  pendingInspections: number;
  completedInspections: number;
  underReviewInspections: number;
  quarantinedInspections: number;
  passRatePct: number;
  rejectionRatePct: number;
  quarantineRatePct: number;
  averageQualityScore: number;
  averageCompositeScore?: number;
  gradeDistribution: Record<QualityGrade, number>;
  commodityBreakdown: {
    commodityCode: string;
    inspectionCount: number;
    passRatePct: number;
    avgScore: number;
  }[];
  recentInspections: QualityInspection[];
}

export * from './reporting-analytics.ts';
export * from './notification-communication.ts';
export * from './search-discovery.ts';
export * from './audit-security.ts';
export * from './system-configuration.ts';
export * from './system-integrations.ts';
export * from './background-jobs-workflow.ts';
export * from './backup-disaster-recovery.ts';


