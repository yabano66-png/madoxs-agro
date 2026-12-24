/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 38 — System Configuration, Business Rules & Platform Settings Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type ConfigurationScope =
  | 'PLATFORM_DEFAULT'
  | 'ORGANIZATION'
  | 'PROJECT'
  | 'OPERATIONAL_CONTEXT';

export type ConfigurationCategory =
  | 'GENERAL'
  | 'AGRICULTURE'
  | 'ORGANIZATION_PROJECT'
  | 'WORKFLOW'
  | 'NOTIFICATIONS'
  | 'REPORTING'
  | 'BUSINESS_RULES'
  | 'SECURITY';

export type ConfigurationValueType =
  | 'NUMBER'
  | 'STRING'
  | 'BOOLEAN'
  | 'ENUM'
  | 'STRING_ARRAY';

export interface ConfigurationValidationRule {
  min?: number;
  max?: number;
  allowedValues?: string[];
  regexPattern?: string;
  unit?: string;
  maxLength?: number;
}

export interface ConfigurationSettingDefinition {
  key: string;
  category: ConfigurationCategory;
  label: string;
  description: string;
  valueType: ConfigurationValueType;
  defaultValue: unknown;
  allowedScopes: ConfigurationScope[];
  isProtectedPlatformRule: boolean;
  isConsequential: boolean;
  requiresApprovalOnChange?: boolean;
  validation: ConfigurationValidationRule;
  consumerServices: string[];
  impactExplanation: string;
}

export interface ConfigurationScopedValue {
  configId: string;
  key: string;
  category: ConfigurationCategory;
  scope: ConfigurationScope;
  organizationId?: string;
  projectId?: string;
  operationalContextId?: string;
  value: unknown;
  version: number;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive: boolean;
  approvalStatus: 'APPLIED' | 'PENDING_APPROVAL' | 'REJECTED' | 'ROLLED_BACK';
  approvalRequestId?: string;
  changeReason: string;
  updatedByUserId: string;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConfigurationVersionRecord {
  versionId: string;
  configId: string;
  key: string;
  category: ConfigurationCategory;
  scope: ConfigurationScope;
  organizationId?: string;
  projectId?: string;
  operationalContextId?: string;
  versionNumber: number;
  previousValue: unknown;
  newValue: unknown;
  effectiveFrom: string;
  effectiveTo?: string;
  changeReason: string;
  changedByUserId: string;
  changedByName?: string;
  changedAt: string;
  approvalStatus: 'APPLIED' | 'PENDING_APPROVAL' | 'REJECTED' | 'ROLLED_BACK';
  approvalRequestId?: string;
  relatedAuditEventId?: string;
  isRollback?: boolean;
  rolledBackFromVersion?: number;
}

export interface EffectiveConfigurationResolution<T = unknown> {
  key: string;
  category: ConfigurationCategory;
  label: string;
  description: string;
  valueType: ConfigurationValueType;
  effectiveValue: T;
  effectiveSourceScope: ConfigurationScope;
  effectiveConfigId?: string;
  effectiveVersion: number;
  effectiveFrom: string;
  platformDefaultValue: T;
  isOverridden: boolean;
  isProtectedPlatformRule: boolean;
  isConsequential: boolean;
  allowedScopes: ConfigurationScope[];
  validation: ConfigurationValidationRule;
  consumerServices: string[];
  impactExplanation: string;
  inheritanceChain: Array<{
    scope: ConfigurationScope;
    scopeTargetId?: string;
    value: unknown;
    version: number;
    effectiveFrom: string;
    updatedByUserId: string;
    isWinningValue: boolean;
  }>;
}

export interface ConfigurationPreviewResult {
  key: string;
  targetScope: ConfigurationScope;
  organizationId?: string;
  projectId?: string;
  operationalContextId?: string;
  currentEffectiveValue: unknown;
  currentSourceScope: ConfigurationScope;
  proposedEffectiveValue: unknown;
  proposedSourceScope: ConfigurationScope;
  willChangeEffectiveOutcome: boolean;
  isConsequential: boolean;
  requiresApproval: boolean;
  impactSummary: string;
  affectedConsumerServices: string[];
  validationPassed: boolean;
  validationErrors: string[];
}

export type FeatureFlagCode =
  | 'FF_SUDO_AFRICA_INSTANT_PAYOUT'
  | 'FF_AUTOMATED_SATELLITE_POLYGON_CHECK'
  | 'FF_MULTI_WAREHOUSE_SPLIT_FULFILLMENT'
  | 'FF_SCHEDULED_REPORT_AUTO_DISPATCH'
  | 'FF_COOPERATIVE_BULK_PROCUREMENT_BIDDING';

export interface FeatureFlagRecord {
  flagCode: FeatureFlagCode;
  name: string;
  description: string;
  defaultEnabled: boolean;
  globalEnabled: boolean;
  enabledOrganizationIds: string[];
  enabledProjectIds: string[];
  disabledOrganizationIds: string[];
  rolloutPercentage: number;
  isSecurityCriticalGuardrail: false; // Never used to bypass auth/RBAC/payment verification
  version: number;
  updatedByUserId: string;
  updatedAt: string;
  changeReason?: string;
}

export interface UpsertConfigurationInput {
  key: string;
  scope: ConfigurationScope;
  organizationId?: string;
  projectId?: string;
  operationalContextId?: string;
  value: unknown;
  changeReason: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  expectedVersion?: number;
  /** Required when the setting definition has requiresApprovalOnChange=true (independent dual control). */
  approvalRequestId?: string;
}
