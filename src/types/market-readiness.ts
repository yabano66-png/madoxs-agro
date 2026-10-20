/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP)
 * Phase 5 — Global Agricultural Market Readiness & Explainable Intelligence Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements:
 * 1. Multi-currency and exchange rate definitions (ISO 4217, precision, formatting)
 * 2. Agricultural measurement units, dimensions, and commodity packaging
 * 3. Regional and localization configuration hierarchy (country, timezone, locale)
 * 4. Explainable intelligence taxonomy (VERIFIED_FACT, CALCULATED_METRIC, ESTIMATED_FORECAST)
 * 5. Global agricultural market indicators and comparison models
 */

// ============================================================
// 1. MULTI-CURRENCY & EXCHANGE RATE TYPES
// ============================================================

export type CurrencyCode =
  | 'NGN' // Nigerian Naira
  | 'USD' // United States Dollar
  | 'EUR' // Euro
  | 'GBP' // British Pound
  | 'KES' // Kenyan Shilling
  | 'GHS' // Ghanaian Cedi
  | 'ZAR' // South African Rand
  | 'XOF' // West African CFA Franc
  | string;

export interface CurrencyConfig {
  code: CurrencyCode;
  name: string;
  symbol: string;
  decimalPlaces: number;
  isBaseCurrency: boolean;
  isActive: boolean;
  symbolPlacement: 'BEFORE' | 'AFTER';
  thousandsSeparator: string;
  decimalSeparator: string;
  settlementSupported: boolean;
  unsupportedSettlementReason?: string;
  minimumTransactionAmount: number;
  maximumTransactionAmount?: number;
}

export interface ExchangeRateRecord {
  rateId: string;
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  rate: number; // e.g. 1 USD = 1500 NGN -> rate: 1500
  effectiveDate: string; // ISO timestamp
  expiryDate?: string;
  source: 'CENTRAL_BANK' | 'INTERBANK' | 'PLATFORM_OFFICIAL' | 'MARKET_BENCHMARK' | 'MANUAL_OVERRIDE';
  sourceReference?: string;
  isAuthoritative: boolean;
  createdByUserId: string;
  createdAt: string;
}

export interface MoneyAmount {
  amount: number;
  currency: CurrencyCode;
  formatted?: string;
}

export interface CurrencyConversionResult {
  originalAmount: number;
  originalCurrency: CurrencyCode;
  convertedAmount: number;
  targetCurrency: CurrencyCode;
  appliedExchangeRate: number;
  rateSource: string;
  rateEffectiveDate: string;
  conversionTimestamp: string;
  isStaleRateWarning?: boolean;
}

// ============================================================
// 2. AGRICULTURAL MEASUREMENT UNITS & DIMENSIONS
// ============================================================

export type MeasurementDimension =
  | 'MASS'
  | 'VOLUME'
  | 'AREA'
  | 'COUNT'
  | 'PACKAGING';

export type MeasurementUnitCode =
  | 'KG'
  | 'MT' // Metric Ton (1000 kg)
  | 'G' // Gram (0.001 kg)
  | 'LB' // Pound (0.453592 kg)
  | 'L' // Liter
  | 'ML' // Milliliter (0.001 L)
  | 'M3' // Cubic Meter (1000 L)
  | 'HA' // Hectare (10,000 sqm)
  | 'ACRE' // Acre (4,046.86 sqm)
  | 'SQM' // Square Meter
  | 'UNIT' // Count / Piece
  | 'DOZEN' // 12 Units
  | 'BAG_50KG' // Standard 50kg bag
  | 'BAG_100KG' // Standard 100kg bag
  | 'BAG_25KG' // Standard 25kg bag
  | 'CRATE' // Generic crate
  | 'CARTON' // Generic carton
  | string;

export interface UnitDefinition {
  unitCode: MeasurementUnitCode;
  name: string;
  symbol: string;
  dimension: MeasurementDimension;
  baseUnit: MeasurementUnitCode; // e.g., KG for MASS, L for VOLUME, HA for AREA
  conversionFactorToBase: number; // multiply unit by this factor to obtain baseUnit
  isStandard: boolean;
  description?: string;
}

export interface CommodityPackagingDefinition {
  definitionId: string;
  commodityCode: string;
  packagingUnit: MeasurementUnitCode; // e.g. CRATE, BAG_CUSTOM
  equivalentStandardUnit: MeasurementUnitCode; // e.g. KG or L
  equivalentQuantity: number; // e.g. 1 CRATE of TOMATOES = 25 KG
  tareWeightKg?: number;
  organizationId?: string; // Optional Org override
  projectId?: string; // Optional Project override
  effectiveDate: string;
  sourceReference: string;
  createdAt: string;
}

export interface UnitConversionResult {
  originalQuantity: number;
  fromUnit: MeasurementUnitCode;
  convertedQuantity: number;
  toUnit: MeasurementUnitCode;
  dimension: MeasurementDimension;
  conversionFactor: number;
  appliedFormula: string;
  isCommoditySpecific: boolean;
  commodityCode?: string;
}

// ============================================================
// 3. REGIONAL & LOCALIZATION CONFIGURATION
// ============================================================

export type CountryCode = 'NG' | 'GH' | 'KE' | 'ZA' | 'CI' | 'SN' | 'GLOBAL' | string;

export interface RegionalConfig {
  configId: string;
  countryCode: CountryCode;
  countryName: string;
  regionCode: string;
  regionName: string;
  defaultTimezone: string; // e.g. "Africa/Lagos", "Africa/Nairobi"
  supportedTimezones: string[];
  defaultCurrency: CurrencyCode;
  supportedCurrencies: CurrencyCode[];
  defaultMassUnit: MeasurementUnitCode;
  defaultAreaUnit: MeasurementUnitCode;
  defaultVolumeUnit: MeasurementUnitCode;
  supportedUnits: MeasurementUnitCode[];
  locale: string; // e.g. "en-NG", "fr-CI", "sw-KE"
  dateFormat: string; // e.g. "YYYY-MM-DD", "DD/MM/YYYY"
  numberFormat: {
    decimalSeparator: string;
    thousandsSeparator: string;
  };
  operationalRules: {
    maxDailyCashWithdrawal?: number;
    vatTaxPercentage?: number;
    withholdingTaxPercentage?: number;
    quarantineRequiredOnIntake: boolean;
    mandatoryMoistureTesting: boolean;
  };
  organizationId?: string; // Multi-tenant override
  projectId?: string;
  version: number;
  updatedAt: string;
}

// ============================================================
// 4. EXPLAINABLE AGRICULTURAL INTELLIGENCE TAXONOMY
// ============================================================

export type EpistemicClassification =
  | 'VERIFIED_FACT'      // Fact backed by an authoritative physical record or verified transaction
  | 'CALCULATED_METRIC'   // Deterministically derived value using a documented mathematical formula
  | 'ESTIMATED_FORECAST'; // Statistical/trend projection with explicit uncertainty bounds & assumptions

export interface EpistemicProvenance {
  classification: EpistemicClassification;
  dataSource: string; // e.g. "Electronic Weighbridge WB-04", "ACE Yield Derivation V2"
  sourceRecordType?: string; // e.g. "HarvestEvent", "PaymentTransaction"
  sourceRecordId?: string;
  referencePeriod: {
    from: string;
    to: string;
  } | string;
  calculationFormulaOrMethod?: string;
  units?: string;
  currency?: string;
  dataFreshness: string; // Timestamp when underlying data was recorded
  assumptionsAndLimitations?: string[];
  confidenceScore?: number; // 0.0 - 1.0 (Only for ESTIMATED_FORECAST or Level 2)
  uncertaintyBounds?: {
    lowerBound: number;
    upperBound: number;
    confidenceLevelPct: number; // e.g. 95%
  };
  verifiedBy?: string;
  isSufficientData: boolean;
  insufficientDataReason?: string;
}

export interface ExplainableMetric<T = number | string | Record<string, any>> {
  metricKey: string;
  metricLabel: string;
  value: T;
  provenance: EpistemicProvenance;
}

export interface ExplainableForecastPoint {
  date: string;
  projectedValue: number;
  lowerConfidenceBound: number;
  upperConfidenceBound: number;
  confidenceScore: number;
}

export interface ExplainableForecastResult {
  forecastKey: string;
  commodityCode?: string;
  targetMetric: string;
  historicalSampleCount: number;
  provenance: EpistemicProvenance;
  historicalTrendSlope?: number;
  projectedPoints: ExplainableForecastPoint[];
  methodSummary: string;
  isSufficientData: boolean;
}

// ============================================================
// 5. GLOBAL AGRICULTURAL MARKET ANALYTICS
// ============================================================

export interface CommodityPricePoint {
  date: string;
  pricePerKg: number;
  pricePerUnit: number;
  unit: MeasurementUnitCode;
  currency: CurrencyCode;
  marketLocation: string;
  volumeTradedKg?: number;
  provenance: EpistemicProvenance;
}

export interface CommodityMarketTrend {
  commodityCode: string;
  commodityName: string;
  currency: CurrencyCode;
  unit: MeasurementUnitCode;
  period: string;
  currentBenchmarkPrice: ExplainableMetric<number>;
  historicalPriceSeries: CommodityPricePoint[];
  priceChangePct30d: ExplainableMetric<number>;
  volatilityIndexPct: ExplainableMetric<number>;
  supplyDemandIndicator: ExplainableMetric<'SURPLUS' | 'BALANCED' | 'DEFICIT' | 'UNKNOWN'>;
  storageRiskRating: ExplainableMetric<'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'>;
  forecast: ExplainableForecastResult;
}

export interface RegionalCommodityComparison {
  commodityCode: string;
  referenceCurrency: CurrencyCode;
  referenceUnit: MeasurementUnitCode;
  regions: Array<{
    regionCode: string;
    regionName: string;
    localCurrency: CurrencyCode;
    localAveragePrice: number;
    normalizedPricePerKgRefCurrency: number;
    productionVolumeMt: number;
    averageGradePct: Record<string, number>;
    logisticsCostToPortPerMt: number;
    dataConfidenceScore: number;
  }>;
  generatedAt: string;
  provenance: EpistemicProvenance;
}
