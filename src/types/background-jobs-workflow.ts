/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 40 — Background Jobs, Scheduled Tasks & Workflow Automation Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { WorkflowDefinition, WorkflowInstance } from './entities.ts';

export type BackgroundJobStatus =
  | 'PENDING'
  | 'QUEUED'
  | 'PROCESSING'
  | 'RETRYING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED';

export type BackgroundJobPriority = 'CRITICAL' | 'HIGH' | 'NORMAL' | 'LOW';

export type BackgroundJobType =
  | 'NOTIFICATION_DISPATCH'
  | 'SCHEDULED_REMINDER_DISPATCH'
  | 'REPORT_EXPORT_GENERATION'
  | 'DOCUMENT_COMPLIANCE_CHECK'
  | 'ANALYTICS_INTELLIGENCE_REFRESH'
  | 'PERIODIC_MAINTENANCE_SWEEP'
  | 'INTEGRATION_TRANSIENT_RETRY'
  | 'WORKFLOW_AUTOMATION_STEP'
  | 'SETTLEMENT_PAYOUT_EXECUTION'
  | 'DATABASE_BACKUP_EXECUTION';

export type JobFailureClassification = 'TRANSIENT' | 'PERMANENT';

export type JobErrorCode =
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'PROVIDER_UNAVAILABLE'
  | 'TEMPORARY_LOCK_CONTENTION'
  | 'VALIDATION_ERROR'
  | 'AUTHORIZATION_DENIED'
  | 'BUSINESS_RULE_VIOLATION'
  | 'NON_IDEMPOTENT_FINANCIAL_LOCK'
  | 'UNKNOWN_ERROR';

export interface BackgroundJobAttemptLog {
  attemptNumber: number;
  startedAt: string;
  finishedAt: string;
  workerId: string;
  outcome: 'SUCCEEDED' | 'FAILED_TRANSIENT' | 'FAILED_PERMANENT';
  errorCode?: JobErrorCode;
  sanitizedErrorSummary?: string;
  durationMs: number;
}

export interface BackgroundJobRecord {
  jobId: string;
  jobType: BackgroundJobType;
  jobName: string;
  status: BackgroundJobStatus;
  priority: BackgroundJobPriority;
  idempotencyKey: string;
  correlationId: string;
  payload: Record<string, unknown>;
  resultSummary?: Record<string, unknown>;
  attemptCount: number;
  maxAttempts: number;
  backoffBaseMs: number;
  nextRetryAt?: string;
  workerId?: string;
  leaseExpiresAt?: string;
  isDeadLettered: boolean;
  isNonIdempotentFinancial: boolean;
  lastFailureClassification?: JobFailureClassification;
  lastErrorCode?: JobErrorCode;
  sanitizedErrorSummary?: string;
  attemptHistory: BackgroundJobAttemptLog[];
  triggeredByUserId?: string;
  scheduledTaskCode?: ScheduledTaskCode;
  workflowInstanceId?: string;
  organizationId?: string;
  projectId?: string;
  createdAt: string;
  queuedAt?: string;
  startedAt?: string;
  completedAt?: string;
  cancelledAt?: string;
  cancelledByUserId?: string;
  cancellationReason?: string;
  updatedAt: string;
}

export type ScheduledTaskCode =
  | 'SCHED_COMPLIANCE_EXPIRY_REMINDERS'
  | 'SCHED_OVERDUE_APPROVAL_ESCALATION'
  | 'SCHED_SCHEDULED_REPORT_DISPATCH'
  | 'SCHED_NOTIFICATION_RETRY_SWEEP'
  | 'SCHED_SUPPORT_SLA_ESCALATION'
  | 'SCHED_WAREHOUSE_CAPACITY_INTELLIGENCE'
  | 'SCHED_OPERATIONAL_CLEANUP_MAINTENANCE'
  | 'SCHED_AUTOMATED_PLATFORM_BACKUP';

export interface ScheduledTaskDefinition {
  taskCode: ScheduledTaskCode;
  taskName: string;
  description: string;
  cronExpression: string;
  intervalMinutes: number;
  timezone: string;
  isEnabled: boolean;
  overlapPolicy: 'SKIP_IF_RUNNING' | 'QUEUE_NEXT';
  catchUpPolicy: 'RUN_ONCE_ON_RECOVERY' | 'SKIP_MISSED_WINDOWS';
  isRunning: boolean;
  activeExecutionId?: string;
  activeLeaseExpiresAt?: string;
  configRuleKey?: string;
  featureFlagKey?: string;
  lastRunAt?: string;
  lastRunStatus?: 'SUCCEEDED' | 'SKIPPED_OVERLAP' | 'SKIPPED_DISABLED' | 'FAILED';
  lastRunDurationMs?: number;
  lastRunSummary?: string;
  nextRunAt: string;
  totalRuns: number;
  failedRuns: number;
  updatedAt: string;
}

export interface ScheduledTaskExecutionRecord {
  executionId: string;
  taskCode: ScheduledTaskCode;
  triggerSource: 'SCHEDULER_CRON' | 'MANUAL_ADMIN' | 'CATCH_UP_RECOVERY';
  triggeredByUserId?: string;
  timezone: string;
  status: 'RUNNING' | 'SUCCEEDED' | 'SKIPPED_OVERLAP' | 'SKIPPED_DISABLED' | 'FAILED';
  itemsProcessed: number;
  jobsEnqueued: string[];
  effectiveConfigSnapshot: Record<string, unknown>;
  summaryMessage: string;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
}

export type WorkflowAutomationTriggerEvent =
  | 'ORDER_PAYMENT_VERIFIED'
  | 'DELIVERY_STAGE_UPDATED'
  | 'APPROVAL_REQUEST_SUBMITTED'
  | 'APPROVAL_REQUEST_OVERDUE'
  | 'DOCUMENT_COMPLIANCE_EXPIRED'
  | 'POD_VERIFIED_SETTLEMENT_READY'
  | 'QUALIFYING_TRANSACTION_REPORT_READY';

export interface WorkflowAutomationRule {
  ruleId: string;
  ruleCode: string;
  ruleName: string;
  workflowCode: string;
  triggerEvent: WorkflowAutomationTriggerEvent;
  requiredCurrentState?: string;
  targetNextState?: string;
  automatedSideEffects: Array<
    | 'DISPATCH_NOTIFICATION'
    | 'ENQUEUE_REPORT_JOB'
    | 'ESCALATE_APPROVAL'
    | 'PREPARE_SETTLEMENT_STAGING'
  >;
  requiresHumanApprovalForFinancialOrCompliance: boolean;
  isActive: boolean;
  description: string;
}

export interface BackgroundJobsDashboardSummary {
  totalJobs: number;
  pendingOrQueuedCount: number;
  processingCount: number;
  retryingCount: number;
  completedCount: number;
  failedCount: number;
  deadLetterCount: number;
  cancelledCount: number;
  activeSchedulesCount: number;
  runningSchedulesCount: number;
  workflowDefinitionsCount: number;
  activeWorkflowInstancesCount: number;
  recentJobs: BackgroundJobRecord[];
  deadLetterJobs: BackgroundJobRecord[];
  scheduledTasks: ScheduledTaskDefinition[];
  recentScheduleExecutions: ScheduledTaskExecutionRecord[];
  workflowDefinitions: WorkflowDefinition[];
  workflowInstances: WorkflowInstance[];
  automationRules: WorkflowAutomationRule[];
}
