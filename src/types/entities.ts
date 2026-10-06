/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Unified Entity & Domain Data Model
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type PartyType = 'INDIVIDUAL' | 'ORGANIZATION' | 'GOVERNMENT_BODY' | 'COOPERATIVE';

export type KycTier = 'TIER_0_UNVERIFIED' | 'TIER_1_BASIC_PHONE' | 'TIER_2_GOVT_ID' | 'TIER_3_BIOMETRIC_LEGAL';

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
  | 'MADOX_ADMIN';

export interface SettlementAccount {
  channel: 'BANK_TRANSFER' | 'MOBILE_MONEY';
  accountNumber: string;
  bankOrNetworkCode: string;
  accountName: string;
}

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
  createdAt: string;
  updatedAt: string;
}

export interface GeoCoordinate {
  lat: number;
  lon: number;
}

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

export type CropCycleStatus = 'PLANNED' | 'PLANTED' | 'VEGETATIVE' | 'MATURING' | 'HARVESTING' | 'COMPLETED' | 'CROP_FAILURE';

export interface CropCycle {
  cropCycleId: string;
  farmId: string;
  season: string; // e.g. "2026-MAIN-WET"
  cropCode: string; // e.g. "MAIZE", "SOYBEANS"
  varietyName: string;
  sowingDate: string;
  expectedHarvestDate: string;
  targetYieldMt: number;
  status: CropCycleStatus;
  createdAt: string;
}

export interface AgronomicActivity {
  activityId: string;
  cropCycleId: string;
  activityType: 'LAND_PREPARATION' | 'PLANTING' | 'FERTILIZER_APPLICATION' | 'PEST_CONTROL' | 'WEEDING' | 'IRRIGATION';
  inputName?: string;
  inputQuantity?: number;
  inputUnit?: string;
  inputCost?: number;
  activityDate: string;
  recordedByPartyId: string;
  geoPoint?: GeoCoordinate;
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
}

export type QualityGrade = 'GRADE_1' | 'GRADE_2' | 'GRADE_3' | 'REJECTED';

export interface CommodityLot {
  lotId: string;
  lotCode: string; // e.g. "LOT-2026-KD-MAZ-008492"
  cropCycleId: string;
  originFarmId: string;
  commodityCode: string;
  variety: string;
  harvestDate: string;
  initialWeightKg: number;
  currentAvailableWeightKg: number;
  qualityGrade: QualityGrade;
  createdAt: string;
}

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
  rawBaseUnitPrice: number; // e.g. NGN per KG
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

export type MovementType = 'INTAKE' | 'DISPATCH' | 'INTERNAL_TRANSFER' | 'SHRINKAGE_ADJUSTMENT';

export interface InventoryLedgerEntry {
  entryId: string;
  warehouseId: string;
  lotId: string;
  binLocationId: string;
  movementType: MovementType;
  quantityDeltaKg: number;
  runningBalanceKg: number;
  associatedTicketId?: string;
  associatedWaybillId?: string;
  timestamp: string;
}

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

export type ClearingStatus = 'PENDING_FUNDS' | 'ESCROW_LOCKED' | 'EXECUTED_CLEARED' | 'FAILED_REVERTED';

export interface FinancialTransaction {
  transactionId: string;
  referenceNumber: string;
  procurementTicketId?: string;
  orderId?: string;
  totalClearingAmount: number;
  currency: string;
  splits: SettlementSplit[];
  status: ClearingStatus;
  createdAt: string;
  settledAt?: string;
}
