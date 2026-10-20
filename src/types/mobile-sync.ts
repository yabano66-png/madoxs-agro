/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP)
 * Phase 4 — Shared Mobile Field Companion & Offline Sync Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type {
  RoleCode,
  Farm,
  Field,
  CropCycle,
  AgronomicActivity,
  HarvestEvent,
  FieldTask,
  FieldVisit,
  FieldObservation,
  FieldMeasurement,
  FieldSubmission,
  Participant,
  CommodityLot
} from './entities.ts';
import type { PermissionString } from './authorization.ts';

export type MobileSyncStatus = 'UNSYNCHRONIZED' | 'SYNCING' | 'SYNCED' | 'CONFLICT' | 'REJECTED';

export type MobileMutationType =
  | 'FIELD_VISIT_START'
  | 'FIELD_VISIT_COMPLETE'
  | 'FIELD_OBSERVATION_CREATE'
  | 'FIELD_MEASUREMENT_CREATE'
  | 'AGRONOMIC_ACTIVITY_RECORD'
  | 'HARVEST_EVENT_RECORD'
  | 'FIELD_TASK_UPDATE'
  | 'FIELD_SUBMISSION_CREATE'
  | 'COMMODITY_DROP_OFF_RECORD';

export interface MobileSyncQueueItem {
  clientMutationId: string;
  idempotencyKey: string;
  mutationType: MobileMutationType;
  entityType: string;
  entityId?: string;
  baseVersion?: number;
  clientTimestamp: string;
  payload: Record<string, any>;
  status: MobileSyncStatus;
  retryCount?: number;
  lastErrorMessage?: string;
  conflictDetails?: MobileConflictDetails;
}

export interface MobileConflictDetails {
  serverVersion: number;
  clientVersion: number;
  serverUpdatedAt: string;
  conflictReason: string;
  serverState?: Record<string, any>;
}

export interface MobileSyncPushItemResult {
  clientMutationId: string;
  idempotencyKey: string;
  status: 'SYNCED' | 'CONFLICT' | 'REJECTED';
  entityType: string;
  entityId: string;
  serverVersion?: number;
  serverTimestamp: string;
  conflictDetails?: MobileConflictDetails;
  error?: string;
}

export interface MobileSyncPushRequest {
  deviceId?: string;
  appVersion?: string;
  mutations: Array<{
    clientMutationId: string;
    idempotencyKey: string;
    mutationType: MobileMutationType;
    entityType: string;
    entityId?: string;
    baseVersion?: number;
    clientTimestamp: string;
    payload: Record<string, any>;
  }>;
}

export interface MobileSyncPushResponse {
  success: boolean;
  serverTimestamp: string;
  processedCount: number;
  syncedCount: number;
  conflictCount: number;
  rejectedCount: number;
  results: MobileSyncPushItemResult[];
}

export interface MobileSyncPullRequest {
  sinceTimestamp?: string;
  entityTypes?: string[];
  limit?: number;
}

export interface MobileSyncPullResponse {
  success: boolean;
  serverTimestamp: string;
  records: {
    farms?: Farm[];
    fields?: Field[];
    cropCycles?: CropCycle[];
    agronomicActivities?: AgronomicActivity[];
    harvestEvents?: HarvestEvent[];
    fieldTasks?: FieldTask[];
    fieldVisits?: FieldVisit[];
    fieldObservations?: FieldObservation[];
    fieldMeasurements?: FieldMeasurement[];
    participants?: Participant[];
    commodityLots?: CommodityLot[];
  };
  pagination: {
    hasMore: boolean;
    nextSinceTimestamp?: string;
  };
}

export interface MobileConflictResolutionRequest {
  clientMutationId: string;
  resolutionStrategy: 'ACCEPT_SERVER' | 'FORCE_CLIENT' | 'MERGE';
  mergedPayload?: Record<string, any>;
}

export interface MobileBootstrapData {
  user: {
    userId: string;
    email: string;
    fullName: string;
    phoneNumber?: string;
    partyId: string;
    organizationId?: string;
    organizationName?: string;
  };
  activeRole: RoleCode;
  roles: RoleCode[];
  permissions: PermissionString[];
  assignedFarms: Farm[];
  assignedFields: Field[];
  activeCropCycles: CropCycle[];
  assignedTasks: FieldTask[];
  recentVisits: FieldVisit[];
  recentObservations: FieldObservation[];
  recentMeasurements: FieldMeasurement[];
  recentActivities: AgronomicActivity[];
  recentHarvests: HarvestEvent[];
  participants: Participant[];
  commodityLots: CommodityLot[];
  referenceData: {
    commodities: Array<{ code: string; name: string; standardUnit: string }>;
    activityTypes: string[];
    observationTypes: string[];
    measurementTypes: string[];
    supportedUnits: string[];
    supportedCurrencies: string[];
  };
  syncMetadata: {
    serverTimestamp: string;
    watermark: string;
    maxBatchSize: number;
    offlinePolicy: {
      allowOfflineActivities: boolean;
      allowOfflineVisits: boolean;
      allowOfflineHarvests: boolean;
      allowOfflineFinancials: false;
    };
  };
}
