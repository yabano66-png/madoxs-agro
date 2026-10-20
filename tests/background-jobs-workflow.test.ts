/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 40 — Background Jobs, Scheduled Tasks & Workflow Automation Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { BackgroundJobsWorkflowService } from '../src/services/background-jobs-workflow-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthorizationContext } from '../src/types/authorization.ts';

const SUPER_ADMIN_CTX: AuthorizationContext = {
  userId: 'usr_superadmin_001',
  partyId: 'pty_superadmin_001',
  roles: ['MADOX_ADMIN']
};

const FINANCIER_CTX: AuthorizationContext = {
  userId: 'usr_financier_001',
  partyId: 'pty_financier_01',
  roles: ['FINANCIER']
};

const FARMER_CTX: AuthorizationContext = {
  userId: 'usr_farmer_001',
  partyId: 'pty_m3_001',
  roles: ['FARMER']
};

describe('Module 40 — Background Jobs, Scheduled Tasks & Workflow Automation', () => {
  it('1. Enqueues, deduplicates, sanitizes payloads, and executes background jobs through full lifecycle', () => {
    const repo = new MatipRepository();
    const service = new BackgroundJobsWorkflowService(repo);

    // Enqueue a notification dispatch job with a sensitive field that must be redacted
    const enq1 = service.enqueueJob(
      {
        jobType: 'NOTIFICATION_DISPATCH',
        jobName: 'Order Confirmation Dispatch Test',
        priority: 'HIGH',
        idempotencyKey: 'idem_test_notif_001',
        correlationId: 'corr_test_001',
        payload: {
          recipientPartyId: 'pty_buyer_01',
          templateCode: 'TPL_ORDER_CONFIRMATION',
          variables: {
            orderNumber: 'ORD-2026-9001',
            commodityName: 'White Maize',
            quantityMt: '25',
            totalAmount: '15,500,000'
          },
          apiKey: 'sk_live_should_never_be_stored_in_job_payload'
        }
      },
      SUPER_ADMIN_CTX
    );

    assert.equal(enq1.deduplicated, false);
    assert.equal(enq1.job.status, 'QUEUED');
    assert.equal(enq1.job.payload.apiKey, '[REDACTED]');

    // Duplicate enqueue with same idempotencyKey must return existing job without duplicating
    const enq2 = service.enqueueJob(
      {
        jobType: 'NOTIFICATION_DISPATCH',
        jobName: 'Order Confirmation Dispatch Test Duplicate',
        idempotencyKey: 'idem_test_notif_001',
        payload: {
          recipientPartyId: 'pty_buyer_01'
        }
      },
      SUPER_ADMIN_CTX
    );
    assert.equal(enq2.deduplicated, true);
    assert.equal(enq2.job.jobId, enq1.job.jobId);

    // Process queue batch
    const batchRes = service.processNextJobs({ maxBatchSize: 5, workerId: 'worker-test-01' });
    assert.ok(batchRes.processedCount >= 1);

    const completedJob = service.getJobById(enq1.job.jobId, SUPER_ADMIN_CTX);
    assert.equal(completedJob.status, 'COMPLETED');
    assert.equal(completedJob.attemptCount, 1);
    assert.equal(completedJob.isDeadLettered, false);
    assert.ok(completedJob.completedAt);
    assert.equal(completedJob.attemptHistory.length, 1);
    assert.equal(completedJob.attemptHistory[0].outcome, 'SUCCEEDED');

    // Re-executing an already COMPLETED job is a safe no-op
    const repeatExec = service.executeJobById(completedJob.jobId);
    assert.equal(repeatExec.skippedReason, 'ALREADY_TERMINAL');
  });

  it('2. Distinguishes transient vs permanent failures, applies exponential backoff, and dead-letters exhausted or non-idempotent financial jobs', () => {
    const repo = new MatipRepository();
    const service = new BackgroundJobsWorkflowService(repo);

    // Part A: Transient failure retries with exponential backoff until maxAttempts, then dead-letters
    const { job: transientJob } = service.enqueueJob(
      {
        jobType: 'REPORT_EXPORT_GENERATION',
        jobName: 'Transient Failure Backoff Test',
        idempotencyKey: 'idem_transient_backoff_01',
        maxAttempts: 2,
        backoffBaseMs: 400,
        payload: {
          reportType: 'EXECUTIVE_OVERVIEW',
          format: 'CSV'
        }
      },
      SUPER_ADMIN_CTX
    );

    const t0 = '2026-10-11T08:00:00.000Z';
    const attempt1 = service.executeJobById(transientJob.jobId, {
      nowIso: t0,
      simulatedError: {
        classification: 'TRANSIENT',
        errorCode: 'TIMEOUT',
        message: 'Upstream report aggregation timed out (Bearer secret_token_123)'
      }
    });

    assert.equal(attempt1.job.status, 'RETRYING');
    assert.equal(attempt1.job.attemptCount, 1);
    assert.equal(attempt1.job.isDeadLettered, false);
    assert.ok(attempt1.job.nextRetryAt);
    assert.ok(!attempt1.job.sanitizedErrorSummary?.includes('secret_token_123'));

    // Attempt 2 exhausts maxAttempts (2) -> moves to Dead-Lettered FAILED
    const t1 = '2026-10-11T08:01:00.000Z';
    const attempt2 = service.executeJobById(transientJob.jobId, {
      nowIso: t1,
      simulatedError: {
        classification: 'TRANSIENT',
        errorCode: 'PROVIDER_UNAVAILABLE',
        message: 'Service 503 unavailable'
      }
    });

    assert.equal(attempt2.job.status, 'FAILED');
    assert.equal(attempt2.job.isDeadLettered, true);
    assert.equal(attempt2.job.attemptCount, 2);

    // Part B: Non-idempotent financial job NEVER blindly retries on failure
    const { job: finJob } = service.enqueueJob(
      {
        jobType: 'SETTLEMENT_PAYOUT_EXECUTION',
        jobName: 'Vendor Payout Execution Without Idempotency Token',
        idempotencyKey: 'idem_fin_payout_lock_01',
        isNonIdempotentFinancial: true,
        maxAttempts: 3,
        payload: {
          orderId: 'ord_baseline_01',
          settlementId: 'stl_baseline_01'
        }
      },
      SUPER_ADMIN_CTX
    );

    const finExec = service.executeJobById(finJob.jobId, {
      simulatedError: {
        classification: 'TRANSIENT',
        errorCode: 'TIMEOUT',
        message: 'Gateway socket timeout during payout submission'
      }
    });

    // Must immediately dead-letter with NON_IDEMPOTENT_FINANCIAL_LOCK on attempt 1!
    assert.equal(finExec.job.status, 'FAILED');
    assert.equal(finExec.job.isDeadLettered, true);
    assert.equal(finExec.job.attemptCount, 1);
    assert.equal(finExec.job.lastErrorCode, 'NON_IDEMPOTENT_FINANCIAL_LOCK');

    // Blind manual retry without confirmFinancialIdempotency must be rejected
    assert.throws(
      () => service.retryJob(finJob.jobId, SUPER_ADMIN_CTX),
      /NON_IDEMPOTENT_FINANCIAL_LOCK/
    );
  });

  it('3. Prevents concurrent worker execution via active lease locks and recovers abandoned/stale PROCESSING leases', () => {
    const repo = new MatipRepository();
    const service = new BackgroundJobsWorkflowService(repo);

    const { job } = service.enqueueJob(
      {
        jobType: 'ANALYTICS_INTELLIGENCE_REFRESH',
        jobName: 'Stale Worker Lease Recovery Test',
        idempotencyKey: 'idem_lease_recovery_01',
        payload: { refreshScope: 'GLOBAL' }
      },
      SUPER_ADMIN_CTX
    );

    // Simulate a worker acquiring a lease that expires at 10:05:00Z
    repo.saveBackgroundJob({
      ...job,
      status: 'PROCESSING',
      attemptCount: 1,
      workerId: 'worker-crashed-node-09',
      startedAt: '2026-10-11T10:00:00.000Z',
      leaseExpiresAt: '2026-10-11T10:05:00.000Z'
    });

    // Another worker attempting to execute at 10:02:00Z (before lease expiry) must be blocked
    const concurrentAttempt = service.executeJobById(job.jobId, {
      workerId: 'worker-healthy-node-02',
      nowIso: '2026-10-11T10:02:00.000Z'
    });
    assert.equal(concurrentAttempt.skippedReason, 'LEASE_ACTIVE');

    // At 10:06:00Z (after lease expiry), recoverStaleProcessingJobs safely recovers the abandoned job
    const recovered = service.recoverStaleProcessingJobs('2026-10-11T10:06:00.000Z');
    assert.equal(recovered.length, 1);
    assert.equal(recovered[0].jobId, job.jobId);
    assert.equal(recovered[0].status, 'RETRYING');

    // Now the healthy worker can process and complete the recovered job
    const finalExec = service.executeJobById(job.jobId, {
      workerId: 'worker-healthy-node-02',
      nowIso: '2026-10-11T10:06:05.000Z'
    });
    assert.equal(finalExec.job.status, 'COMPLETED');
  });

  it('4. Executes scheduled tasks, enforces overlap prevention locks, and honors Module 38 configuration & feature flags', () => {
    const repo = new MatipRepository();
    const service = new BackgroundJobsWorkflowService(repo);

    // 1. Run Compliance Expiry Reminder schedule
    const expiryRun = service.runScheduledTask(
      'SCHED_COMPLIANCE_EXPIRY_REMINDERS',
      SUPER_ADMIN_CTX
    );
    assert.equal(expiryRun.status, 'SUCCEEDED');
    assert.ok(expiryRun.itemsProcessed >= 1);
    assert.ok(expiryRun.jobsEnqueued.length >= 1);
    assert.equal(expiryRun.effectiveConfigSnapshot['notifications.expiry_reminder_lead_days'], 30);

    // 2. Overlap prevention: if a previous run is still holding the lock, SKIP_IF_RUNNING skips safely
    const overlapRun = service.runScheduledTask(
      'SCHED_COMPLIANCE_EXPIRY_REMINDERS',
      SUPER_ADMIN_CTX,
      { simulateOverlapLock: true }
    );
    assert.equal(overlapRun.status, 'SKIPPED_OVERLAP');
    assert.equal(overlapRun.jobsEnqueued.length, 0);

    // 3. Run Scheduled Report Dispatch and Operational Cleanup Maintenance
    const reportRun = service.runScheduledTask('SCHED_SCHEDULED_REPORT_DISPATCH', SUPER_ADMIN_CTX);
    assert.equal(reportRun.status, 'SUCCEEDED');
    assert.ok(reportRun.jobsEnqueued.length >= 3);

    const maintRun = service.runScheduledTask(
      'SCHED_OPERATIONAL_CLEANUP_MAINTENANCE',
      SUPER_ADMIN_CTX
    );
    assert.equal(maintRun.status, 'SUCCEEDED');

    // 4. Validate timezone & schedule update governance
    assert.throws(
      () =>
        service.updateScheduledTaskConfig(
          'SCHED_COMPLIANCE_EXPIRY_REMINDERS',
          { timezone: 'Invalid/Timezone_Zone' },
          SUPER_ADMIN_CTX
        ),
      /VALIDATION_ERROR/
    );

    const disabledTask = service.updateScheduledTaskConfig(
      'SCHED_NOTIFICATION_RETRY_SWEEP',
      { isEnabled: false },
      SUPER_ADMIN_CTX
    );
    assert.equal(disabledTask.isEnabled, false);

    const skippedDisabled = service.runScheduledTask(
      'SCHED_NOTIFICATION_RETRY_SWEEP',
      SUPER_ADMIN_CTX
    );
    assert.equal(skippedDisabled.status, 'SKIPPED_DISABLED');
  });

  it('5. Enforces business workflow automation rules, preconditions, and blocks prohibited auto-approvals', () => {
    const repo = new MatipRepository();
    const service = new BackgroundJobsWorkflowService(repo);

    // 1. Attempt to transition an order workflow to PAYMENT_VERIFIED_FULFILLMENT_READY without verified payment must fail
    assert.throws(
      () =>
        service.transitionWorkflow(
          {
            workflowCode: 'WF_ORDER_FULFILLMENT_SETTLEMENT',
            entityTable: 'Order',
            entityId: 'ord_unpaid_test_99',
            targetState: 'PAYMENT_VERIFIED_FULFILLMENT_READY',
            metadata: { authoritativePaymentVerified: false }
          },
          SUPER_ADMIN_CTX
        ),
      /PRECONDITION_FAILED/
    );

    // 2. With verified payment confirmation, ORDER_PAYMENT_VERIFIED event advances workflow and queues notification job
    const wfPaidEvent = service.evaluateAutomatedWorkflowEvent(
      {
        triggerEvent: 'ORDER_PAYMENT_VERIFIED',
        entityTable: 'Order',
        entityId: 'ord_verified_test_100',
        payload: {
          authoritativePaymentVerified: true,
          recipientPartyId: 'pty_buyer_01'
        }
      },
      SUPER_ADMIN_CTX
    );

    assert.ok(wfPaidEvent.matchedRules.includes('AUTO_RULE_ORDER_PAYMENT_VERIFIED'));
    assert.equal(wfPaidEvent.workflowInstance?.currentState, 'PAYMENT_VERIFIED_FULFILLMENT_READY');
    assert.ok(wfPaidEvent.enqueuedJobIds.length >= 1);

    // 3. Prohibited auto-approval of financial or compliance decisions must be blocked and audited
    const blockedAutoApprove = service.evaluateAutomatedWorkflowEvent(
      {
        triggerEvent: 'APPROVAL_REQUEST_OVERDUE',
        entityTable: 'ApprovalRequest',
        entityId: 'appr_seed_001',
        payload: {
          attemptAutoApproveFinancialOrCompliance: true
        }
      },
      SUPER_ADMIN_CTX
    );

    assert.ok(blockedAutoApprove.blockedGuardReasons.length >= 1);

    // 4. Legitimate overdue approval escalation transitions state to ESCALATED_OVERDUE (never APPROVED)
    const legitimateEscalation = service.evaluateAutomatedWorkflowEvent(
      {
        triggerEvent: 'APPROVAL_REQUEST_OVERDUE',
        entityTable: 'ApprovalRequest',
        entityId: 'appr_seed_001',
        payload: {
          recipientPartyId: 'pty_superadmin_001'
        }
      },
      SUPER_ADMIN_CTX
    );
    assert.equal(legitimateEscalation.workflowInstance?.currentState, 'ESCALATED_OVERDUE');
  });

  it('6. Supports controlled administrative retry and cancellation with tamper-evident audit trail integrity', () => {
    const repo = new MatipRepository();
    const service = new BackgroundJobsWorkflowService(repo);

    const { job } = service.enqueueJob(
      {
        jobType: 'DOCUMENT_COMPLIANCE_CHECK',
        jobName: 'Compliance Audit Sweep Job',
        idempotencyKey: 'idem_admin_retry_cancel_01',
        maxAttempts: 1,
        payload: { leadDays: 30 }
      },
      SUPER_ADMIN_CTX
    );

    // Simulate permanent failure -> Dead-lettered
    const failedExec = service.executeJobById(job.jobId, {
      simulatedError: {
        classification: 'PERMANENT',
        errorCode: 'PROVIDER_UNAVAILABLE',
        message: 'Temporary storage index unavailable'
      }
    });
    assert.equal(failedExec.job.status, 'FAILED');
    assert.equal(failedExec.job.isDeadLettered, true);

    // Non-admin cannot retry or cancel
    assert.throws(() => service.retryJob(job.jobId, FINANCIER_CTX), /FORBIDDEN/);
    assert.throws(() => service.cancelJob(job.jobId, FARMER_CTX, 'Unauthorized cancel'), /FORBIDDEN/);

    // Admin retries the failed job -> succeeds
    const retried = service.retryJob(job.jobId, SUPER_ADMIN_CTX, {
      reason: 'Storage index restored; retrying compliance sweep'
    });
    assert.equal(retried.status, 'COMPLETED');
    assert.equal(retried.isDeadLettered, false);

    // Enqueue another job and cancel it administratively
    const { job: cancelTarget } = service.enqueueJob(
      {
        jobType: 'REPORT_EXPORT_GENERATION',
        jobName: 'Redundant Export Job to Cancel',
        idempotencyKey: 'idem_cancel_target_01',
        payload: { reportType: 'EXECUTIVE_OVERVIEW' }
      },
      SUPER_ADMIN_CTX
    );

    const cancelled = service.cancelJob(
      cancelTarget.jobId,
      SUPER_ADMIN_CTX,
      'Cancelled superseded export request'
    );
    assert.equal(cancelled.status, 'CANCELLED');
    assert.equal(cancelled.cancelledByUserId, SUPER_ADMIN_CTX.userId);

    // Verify cryptographic audit chain integrity
    const integrity = repo.verifyAuditJournalDetailed();
    assert.equal(integrity.valid, true);
  });

  it('7. Serves /admin/jobs UI and /api/v1/jobs, /api/v1/schedules, /api/v1/workflows HTTP endpoints with RBAC', async () => {
    const repo = new MatipRepository();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 3600_000).toISOString();

    repo.saveParty({
      partyId: 'pty_admin_40',
      partyType: 'PERSON',
      displayName: 'Chinedu Eze (Platform Admin)',
      roles: ['MADOX_ADMIN'],
      status: 'ACTIVE',
      createdAt: now.toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_admin_40',
      partyId: 'pty_admin_40',
      email: 'admin.jobs@madox.ng',
      phone: '+2348099887740',
      firstName: 'Chinedu',
      lastName: 'Eze',
      passwordHash: 'hash',
      salt: 'salt',
      isEmailVerified: true,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      onboardingStep: 'COMPLETED',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    } as any);
    const adminToken = 'tok_admin_40_http';
    repo.saveSession({
      sessionId: 'ses_admin_40',
      userId: 'usr_admin_40',
      partyId: 'pty_admin_40',
      roles: ['MADOX_ADMIN'],
      token: adminToken,
      createdAt: now.toISOString(),
      expiresAt,
      isRevoked: false
    } as any);

    repo.saveParty({
      partyId: 'pty_farmer_40',
      partyType: 'PERSON',
      displayName: 'Bello Danjuma (Farmer)',
      roles: ['FARMER'],
      status: 'ACTIVE',
      createdAt: now.toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_farmer_40',
      partyId: 'pty_farmer_40',
      email: 'farmer.jobs@madox.ng',
      phone: '+2348099887741',
      firstName: 'Bello',
      lastName: 'Danjuma',
      passwordHash: 'hash',
      salt: 'salt',
      isEmailVerified: true,
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      onboardingStep: 'COMPLETED',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    } as any);
    const farmerToken = 'tok_farmer_40_http';
    repo.saveSession({
      sessionId: 'ses_farmer_40',
      userId: 'usr_farmer_40',
      partyId: 'pty_farmer_40',
      roles: ['FARMER'],
      token: farmerToken,
      createdAt: now.toISOString(),
      expiresAt,
      isRevoked: false
    } as any);

    const server = createServer(repo, 'pty_madox_treasury');
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    const request = (
      method: string,
      path: string,
      token?: string,
      body?: Record<string, unknown>
    ): Promise<{ status: number; text: string; json?: any }> =>
      new Promise((resolve, reject) => {
        const payload = body ? JSON.stringify(body) : undefined;
        const req = http.request(
          `${baseUrl}${path}`,
          {
            method,
            headers: {
              ...(token ? { Cookie: `matip_session=${token}`, Authorization: `Bearer ${token}` } : {}),
              ...(payload
                ? {
                    'Content-Type': 'application/json',
                    'Content-Length': Buffer.byteLength(payload)
                  }
                : {})
            }
          },
          res => {
            let data = '';
            res.on('data', chunk => (data += chunk));
            res.on('end', () => {
              let json: any;
              try {
                json = JSON.parse(data);
              } catch {
                // HTML response
              }
              resolve({ status: res.statusCode || 500, text: data, json });
            });
          }
        );
        req.on('error', reject);
        if (payload) req.write(payload);
        req.end();
      });

    try {
      // 1. Admin can view /admin/jobs HTML workspace
      const uiRes = await request('GET', '/admin/jobs', adminToken);
      assert.equal(uiRes.status, 200);
      assert.ok(uiRes.text.includes('Background Processing, Cron Scheduler &amp; Workflow Automation'));

      // 2. Farmer is denied access to /admin/jobs (403) and /api/v1/jobs (403)
      const farmerUiRes = await request('GET', '/admin/jobs', farmerToken);
      assert.equal(farmerUiRes.status, 403);

      const farmerApiRes = await request('GET', '/api/v1/jobs', farmerToken);
      assert.equal(farmerApiRes.status, 403);

      // 3. Admin can list jobs, enqueue a job, and trigger a schedule via REST API
      const listJobsRes = await request('GET', '/api/v1/jobs', adminToken);
      assert.equal(listJobsRes.status, 200);
      assert.equal(listJobsRes.json.success, true);
      assert.ok(listJobsRes.json.jobs.length >= 2);

      const enqueueRes = await request('POST', '/api/v1/jobs', adminToken, {
        jobType: 'ANALYTICS_INTELLIGENCE_REFRESH',
        jobName: 'API Enqueued Intelligence Refresh',
        idempotencyKey: 'idem_api_job_01',
        payload: { refreshScope: 'GLOBAL' },
        processImmediately: true
      });
      assert.equal(enqueueRes.status, 201);
      assert.equal(enqueueRes.json.job.status, 'COMPLETED');

      const runScheduleRes = await request(
        'POST',
        '/api/v1/schedules/SCHED_WAREHOUSE_CAPACITY_INTELLIGENCE/run',
        adminToken
      );
      assert.equal(runScheduleRes.status, 200);
      assert.equal(runScheduleRes.json.execution.status, 'SUCCEEDED');

      const workflowsRes = await request('GET', '/api/v1/workflows', adminToken);
      assert.equal(workflowsRes.status, 200);
      assert.equal(workflowsRes.json.definitions.length, 3);
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });
});
