/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 3 — Core Domain Entity Types: Identity, Organization, RBAC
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
  | 'BUYER'
  | 'SUPPLIER'
  | 'WAREHOUSEMAN'
  | 'PROCESSOR'
  | 'TRANSPORTER'
  | 'COOPERATIVE'
  | 'NGO_MANAGER'
  | 'FINANCIER'
  | 'MADOX_ADMIN'
  | 'FIELD_OFFICER'
  | 'CUSTOMER_CARE'
  | 'PROGRAMME_MANAGER';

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
// IDENTITY — PARTIES, PERSONS, ORGANIZATIONS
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
  createdAt: string;
  updatedAt: string;
}

export interface Organization {
  organizationId: string;
  partyId: string;
  orgType: OrgType;
  registrationNumber?: string;
  taxIdentificationNumber?: string;
  stateProvince: string;
  country: string;
  websiteUrl?: string;
  parentOrganizationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationMember {
  membershipId: string;
  organizationId: string;
  personId: string;
  membershipRole: 'EXECUTIVE' | 'MANAGER' | 'FIELD_OFFICER' | 'MEMBER_FARMER';
  memberIdentifier?: string;
  sharesOrPatronageUnits: number;
  joinedDate: string;
  isActive: boolean;
  createdAt: string;
}

export interface Project {
  projectId: string;
  organizationId: string;
  projectCode: string;
  projectName: string;
  description?: string;
  startDate: string;
  endDate?: string;
  targetBudget: number;
  currency: string;
  status: 'ACTIVE' | 'SUSPENDED' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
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

export interface Participant {
  participantId: string;
  partyId: string;
  participantType: ParticipantType;
  primaryOrganizationId?: string;
  kycTier: KycTier;
  creditRating: 'UNRATED' | 'PRIME_A' | 'GROWTH_B' | 'CAUTION_C' | 'HIGH_RISK_D';
  financingReadinessScore: number;
  isActive: boolean;
  specializedProfile: Record<string, unknown>;
  createdAt: string;
}

// ============================================================
// AGRICULTURE & FIELD OPERATIONS
// ============================================================

export interface Farm {
  farmId: string;
  ownerPartyId: string;
  farmName: string;
  stateProvince: string;
  lgaDistrict: string;
  village?: string;
  boundaryCoordinates: GeoCoordinate[];
  calculatedAreaHa: number;
  soilProfile?: {
    texture: string;
    ph: number;
    organicCarbonPct: number;
  };
  createdAt: string;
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
  farmId: string;
  seasonCode: string;
  cropCode: string;
  varietyName?: string;
  sowingDate: string;
  expectedHarvestDate?: string;
  targetYieldMt: number;
  status: CropCycleStatus;
  createdAt: string;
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
    | 'IRRIGATION';
  activityDate: string;
  costIncurred: number;
  recordedByPartyId: string;
  geoPoint?: GeoCoordinate;
  createdAt: string;
}

export interface HarvestEvent {
  harvestEventId: string;
  cropCycleId: string;
  harvestDate: string;
  grossBags: number;
  tareBagWeightKg: number;
  fieldMoisturePct: number;
  recordedNetWeightKg: number;
  recordedByPartyId: string;
  geoPoint?: GeoCoordinate;
  createdAt: string;
}

export interface FieldOfficer {
  officerId: string;
  partyId: string;
  assignedOrganizationId: string;
  supervisorPartyId?: string;
  deviceImeiOrId?: string;
  isActive: boolean;
  createdAt: string;
}

export interface FarmerVisit {
  visitId: string;
  officerId: string;
  farmerPartyId: string;
  farmId: string;
  visitPurpose: string;
  summaryFindings?: string;
  checkInGeo: GeoCoordinate;
  visitedAt: string;
}

export interface FieldAssessment {
  assessmentId: string;
  cropCycleId: string;
  officerId: string;
  assessedPotentialYieldMt: number;
  floodDroughtDamagePct: number;
  assessmentDate: string;
  createdAt: string;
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

export type LotStatus = 'ACTIVE' | 'COMMITTED' | 'SPLIT' | 'BLENDED' | 'CONSUMED';

export interface CommodityLot {
  lotId: string;
  lotCode: string;
  cropCycleId?: string;
  originFarmId?: string;
  commodityCode: string;
  variety?: string;
  harvestDate: string;
  initialWeightKg: number;
  currentAvailableWeightKg: number;
  qualityGrade: QualityGrade;
  lotStatus: LotStatus;
  createdAt: string;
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
// ============================================================

export type WarehouseStorageType = 'SILO_COMPLEX' | 'FLAT_WAREHOUSE' | 'COLD_CHAIN';

export interface Warehouse {
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  operatorPartyId: string;
  storageType: WarehouseStorageType;
  totalCapacityMt: number;
  stateProvince: string;
  lgaDistrict: string;
  geoPoint: GeoCoordinate;
  isLicensedBonded: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface StorageBin {
  binId: string;
  zoneId: string;
  binCode: string;
  binCapacityMt: number;
  currentCommodityCode?: string;
  isActive: boolean;
}

export type InventoryMovementType =
  | 'INTAKE'
  | 'DISPATCH'
  | 'INTERNAL_TRANSFER'
  | 'SHRINKAGE_ADJUSTMENT';

export interface InventoryLedgerEntry {
  entryId: string;
  warehouseId: string;
  binId?: string;
  lotId: string;
  movementType: InventoryMovementType;
  quantityDeltaKg: number;
  runningBalanceKg: number;
  referenceTicketId?: string;
  referenceWaybillId?: string;
  recordedAt: string;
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
// MARKETPLACE & TRADE
// ============================================================

export type ListingType = 'SPOT_SELL' | 'FORWARD_SELL' | 'INPUT_OFFER';
export type ListingStatus = 'ACTIVE' | 'PAUSED' | 'FULFILLED' | 'EXPIRED';

export interface MarketplaceListing {
  listingId: string;
  sellerPartyId: string;
  listingType: ListingType;
  commodityCode: string;
  lotId?: string;
  availableQuantityMt: number;
  unitPrice: number;
  currency: string;
  deliveryTerms: 'EX_WAREHOUSE' | 'FOB_FARM_GATE' | 'DELIVERED_BUYER';
  stateProvince: string;
  status: ListingStatus;
  createdAt: string;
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

// ============================================================
// ORDERS & COMMERCE
// ============================================================

export type OrderStatus =
  | 'DRAFT'
  | 'CONFIRMED'
  | 'IN_FULFILMENT'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'DISPUTED';

export interface Order {
  orderId: string;
  orderNumber: string;
  contractId?: string;
  buyerPartyId: string;
  sellerPartyId: string;
  totalOrderValue: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
  completedAt?: string;
}

export interface OrderItem {
  itemId: string;
  orderId: string;
  commodityCode: string;
  lotId?: string;
  quantityMt: number;
  unitPrice: number;
  qualityGrade: QualityGrade;
  subtotalValue: number;
}

// ============================================================
// PAYMENTS & WALLET
// ============================================================

export type PaymentIntentStatus =
  | 'CREATED'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED';

export interface PaymentIntent {
  intentId: string;
  intentReference: string;
  payerPartyId: string;
  amount: number;
  currency: string;
  purpose: 'PROCUREMENT_TICKET' | 'MARKETPLACE_ORDER' | 'INPUT_PURCHASE' | 'LOAN_REPAYMENT';
  status: PaymentIntentStatus;
  idempotencyKey: string;
  createdAt: string;
}

export interface Wallet {
  walletId: string;
  partyId: string;
  currency: string;
  availableBalance: number;
  escrowLockedBalance: number;
  isFrozen: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WalletLedgerEntry {
  entryId: string;
  walletId: string;
  entryType: 'CREDIT' | 'DEBIT';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  referenceTransactionId?: string;
  narration: string;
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

export interface DocumentRecord {
  documentId: string;
  title: string;
  documentType: string;
  mimeType: string;
  fileSizeBytes: number;
  storageUri: string;
  sha256Checksum: string;
  uploadedByPartyId: string;
  createdAt: string;
}

export interface DocumentAttachment {
  attachmentId: string;
  documentId: string;
  entityTable: string;
  entityId: string;
  attachedAt: string;
}

export interface SupportTicket {
  ticketId: string;
  ticketNumber: string;
  raisedByPartyId: string;
  category: string;
  subject: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  ticketStatus: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  assignedToPartyId?: string;
  createdAt: string;
}

export interface TicketMessage {
  messageId: string;
  ticketId: string;
  senderPartyId: string;
  messageBody: string;
  sentAt: string;
}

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
