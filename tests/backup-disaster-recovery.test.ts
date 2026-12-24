/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 41 — Data Backup, Disaster Recovery & Business Continuity Test Suite
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { BackupDisasterRecoveryService } from '../src/services/backup-disaster-recovery-service.ts';
import { BackgroundJobsWorkflowService } from '../src/services/background-jobs-workflow-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { ComplianceApprovalService } from '../src/services/compliance-approval-service.ts';
import { NotificationCommunicationService } from '../src/services/notification-communication-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthorizationContext } from '../src/types/authorization.ts';

const adminContext: AuthorizationContext = {
  userId: 'usr_superadmin_001',
  partyId: 'pty_superadmin_001',
  roles: ['MADOX_ADMIN'],
  organizationId: 'org_madox_hq'
};

const financierContext: AuthorizationContext = {
  userId: 'u_financier',
  partyId: 'p_financier',
  roles: ['FINANCIER'],
  organizationId: 'org_dfcu_bank'
};

const farmerContext: AuthorizationContext = {
  userId: 'u1',
  partyId: 'p1',
  roles: ['FARMER'],
  organizationId: 'org_gulu_coop'
};

test('Module 41.1: Backup Strategy, AES-256-GCM Encryption, Key Separation, Secret Redaction & Derived Data Exclusion', () => {
  const repo = new MatipRepository();
  const backupService = new BackupDisasterRecoveryService(repo);

  // Baseline seeded backup should exist and be VERIFIED_HEALTHY
  const initialSummary = backupService.getDashboardSummary(adminContext);
  assert.ok(initialSummary.totalBackups >= 1, 'Baseline backup should be seeded');
  assert.ok(initialSummary.latestVerifiedBackup, 'Latest verified backup should be present');
  assert.equal(initialSummary.latestVerifiedBackup?.status, 'VERIFIED_HEALTHY');

  // Create an unverified backup first (verifyImmediately: false) to verify status distinction
  const unverifiedBackup = backupService.createBackup(
    {
      scope: 'FULL_PLATFORM',
      triggerType: 'MANUAL_ADMIN',
      description: 'Pre-deployment manual full platform snapshot',
      verifyImmediately: false,
      runIsolatedRestoreDrill: false
    },
    adminContext
  );

  assert.equal(
    unverifiedBackup.status,
    'COMPLETED_UNVERIFIED',
    'Backup created with verifyImmediately=false must be marked COMPLETED_UNVERIFIED, not VERIFIED_HEALTHY'
  );
  assert.equal(unverifiedBackup.encryptionAlgorithm, 'AES-256-GCM');
  assert.equal(unverifiedBackup.keyReferenceId, 'ENV:MATIP_BACKUP_KEK_V1');
  assert.ok(unverifiedBackup.ivHex.length === 24, '96-bit IV hex should be 24 chars');
  assert.ok(unverifiedBackup.authTagHex.length === 32, '128-bit GCM authTag hex should be 32 chars');
  assert.ok(unverifiedBackup.encryptedByteSize > 0);
  assert.ok(unverifiedBackup.manifestSha256.length === 64);
  assert.ok(unverifiedBackup.ciphertextSha256.length === 64);
  assert.equal(unverifiedBackup.secretsRedacted, true);

  // Verify derived/ephemeral stores are explicitly excluded
  assert.ok(unverifiedBackup.excludedDerivedStores.includes('sessions'));
  assert.ok(unverifiedBackup.excludedDerivedStores.includes('otps'));
  assert.ok(unverifiedBackup.excludedDerivedStores.includes('resetTokens'));
  assert.ok(unverifiedBackup.excludedDerivedStores.includes('recentSearches'));
  assert.ok(unverifiedBackup.excludedDerivedStores.includes('outboundIdempotencyCache'));

  // Verify raw snapshot exported by repository never contains provider secretKey or webhookSecret
  const rawSnapshot = repo.exportAuthoritativeSnapshot('FULL_PLATFORM');
  const serializedProviderConfigs = JSON.stringify(
    rawSnapshot.sections.FINANCIAL_PAYMENTS_SETTLEMENTS.providerConfigs
  );
  assert.ok(
    !serializedProviderConfigs.includes('"secretKey"') &&
      !serializedProviderConfigs.includes('"webhookSecret"'),
    'Authoritative backup snapshot must never contain raw provider secret keys or webhook secrets'
  );

  // Now run 7-point integrity verification to promote COMPLETED_UNVERIFIED -> VERIFIED_HEALTHY
  const verificationReport = backupService.verifyBackupIntegrity(
    unverifiedBackup.backupId,
    adminContext
  );
  assert.equal(verificationReport.overallValid, true);
  assert.equal(verificationReport.artifactExists, true);
  assert.equal(verificationReport.decryptionSucceeded, true);
  assert.equal(verificationReport.manifestChecksumValid, true);
  assert.equal(verificationReport.sectionChecksumsValid, true);
  assert.equal(verificationReport.auditChainIntegrityValid, true);
  assert.equal(verificationReport.financialLedgerBalanced, true);
  assert.equal(verificationReport.documentBlobConsistencyValid, true);

  const promotedRecord = repo.getBackupRecord(unverifiedBackup.backupId)!;
  assert.equal(promotedRecord.status, 'VERIFIED_HEALTHY');
});

test('Module 41.2: Tampering/Corruption Detection & Failure Alerting', () => {
  const repo = new MatipRepository();
  const notificationService = new NotificationCommunicationService(repo);
  const backupService = new BackupDisasterRecoveryService(repo, { notificationService });

  // 1. Test simulated backup creation failure + admin alerting
  const failedBackup = backupService.createBackup(
    {
      scope: 'DATABASE_AUTHORITATIVE',
      triggerType: 'SCHEDULED_AUTOMATED',
      simulateFailureMessage: 'Simulated storage vault I/O timeout during snapshot write'
    },
    adminContext
  );
  assert.equal(failedBackup.status, 'FAILED');
  assert.ok(failedBackup.failureReason?.includes('Simulated storage vault I/O timeout'));

  // 2. Test ciphertext tampering detection during verification
  const healthyBackup = backupService.createBackup(
    {
      scope: 'DOCUMENTS_AND_COMPLIANCE',
      triggerType: 'MANUAL_ADMIN',
      verifyImmediately: true
    },
    adminContext
  );
  assert.equal(healthyBackup.status, 'VERIFIED_HEALTHY');

  // Corrupt the encrypted archive in the vault
  const originalCiphertext = repo.getBackupArchive(healthyBackup.backupId)!;
  const corruptedCiphertext = Buffer.from(originalCiphertext);
  corruptedCiphertext[0] = corruptedCiphertext[0] ^ 0xff;
  repo.saveBackupArchive(healthyBackup.backupId, corruptedCiphertext);

  const tamperedReport = backupService.verifyBackupIntegrity(
    healthyBackup.backupId,
    adminContext
  );
  assert.equal(tamperedReport.overallValid, false);
  assert.equal(tamperedReport.decryptionSucceeded, false);

  const corruptedRecord = repo.getBackupRecord(healthyBackup.backupId)!;
  assert.equal(corruptedRecord.status, 'VERIFICATION_FAILED');
});

test('Module 41.3: 11-Point Non-Destructive Isolated Sandbox Restore Testing', () => {
  const repo = new MatipRepository();
  const backupService = new BackupDisasterRecoveryService(repo);

  const fullBackup = backupService.createBackup(
    {
      scope: 'FULL_PLATFORM',
      triggerType: 'MANUAL_ADMIN',
      description: 'Full platform snapshot for isolated restore drill',
      verifyImmediately: true
    },
    adminContext
  );

  // Record current production counts before drill
  const prodOrdersBefore = repo.orders.size;
  const prodDocsBefore = repo.documentRecords.size;

  // Run isolated restore test into a clean sandbox repository
  const drillResult = backupService.runIsolatedRestoreTest(fullBackup.backupId, adminContext);

  assert.equal(drillResult.status, 'PASSED', `Restore drill should pass: ${drillResult.summaryMessage}`);
  assert.equal(drillResult.environment, 'ISOLATED_SANDBOX_REPOSITORY');
  assert.equal(drillResult.checks.backupReadableAndDecrypted, true);
  assert.equal(drillResult.checks.schemaCompatibilityVerified, true);
  assert.equal(drillResult.checks.recordCountsMatched, true);
  assert.equal(drillResult.checks.relationalConstraintsValid, true);
  assert.equal(drillResult.checks.documentBlobsConsistent, true);
  assert.equal(drillResult.checks.auditHashChainVerified, true);
  assert.equal(drillResult.checks.financialDoubleEntryBalanced, true);
  assert.equal(drillResult.checks.paymentAndSettlementReferencesIntact, true);
  assert.equal(drillResult.checks.orderAndInventoryLineageIntact, true);
  assert.equal(drillResult.checks.rbacAndAuthReadinessVerified, true);
  assert.equal(drillResult.checks.postRestoreReconciliationZeroNewDiscrepancies, true);
  assert.ok(drillResult.restoredRecordCount > 0);
  assert.ok(drillResult.restoredBlobCount >= 4);

  // Confirm live production repository was untouched
  assert.equal(repo.orders.size, prodOrdersBefore);
  assert.equal(repo.documentRecords.size, prodDocsBefore);
});

test('Module 41.4: Controlled Production Disaster Recovery with Safety Snapshot, Confirmation Phrase & Financial/Document Integrity', () => {
  const repo = new MatipRepository();
  const backupService = new BackupDisasterRecoveryService(repo);

  // Create a verified full backup before simulated disaster
  const goldenBackup = backupService.createBackup(
    {
      scope: 'FULL_PLATFORM',
      triggerType: 'PRE_DEPLOYMENT',
      description: 'Golden pre-incident full snapshot',
      verifyImmediately: true
    },
    adminContext
  );

  const originalOrdersCount = repo.orders.size;
  const originalPaymentsCount = repo.paymentTransactions.size;
  const originalSettlementsCount = repo.settlementObligations.size;
  const originalInventoryLedgerCount = repo.inventoryLedger.length;
  const originalDocD1 = repo.getDocumentRecord('d1')!;
  const originalDocD1StorageKey = originalDocD1.storageKey!;
  const originalDocD1Checksum = originalDocD1.sha256Checksum;
  const originalDocD1Blob = repo.getDocumentBlob(originalDocD1StorageKey);
  assert.ok(originalDocD1Blob && originalDocD1Blob.length > 0);

  // Dual-control: an independently approved ApprovalRequest bound to this backup is mandatory.
  const complianceService = new ComplianceApprovalService(repo, new AuthorizationService(repo));
  const recoveryApproval = complianceService.createApprovalRequest(
    {
      requestType: 'OTHER',
      title: `Production disaster recovery from ${goldenBackup.backupCode}`,
      description: 'Independent approval required before executing production restore',
      linkedEntityTable: 'BackupRecord',
      linkedEntityId: goldenBackup.backupId,
      organizationId: 'org_madox_hq'
    },
    adminContext
  );
  const independentApproverContext: AuthorizationContext = {
    userId: 'usr_superadmin_002',
    partyId: 'pty_superadmin_002',
    roles: ['MADOX_ADMIN'],
    organizationId: 'org_madox_hq'
  };
  repo.saveUser({
    userId: 'usr_superadmin_002',
    partyId: 'pty_superadmin_002',
    email: 'independent.approver@madox.org',
    phoneNumber: '+2348000000099',
    roles: ['MADOX_ADMIN'],
    status: 'ACTIVE',
    isEmailVerified: true,
    isPhoneVerified: true,
    accountStatus: 'ACTIVE',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  } as any);

  // Self-approval by the requester must be rejected by the approval workflow.
  assert.throws(
    () =>
      complianceService.processApprovalDecision(
        recoveryApproval.requestId,
        { decision: 'APPROVE', notes: 'Self-approval attempt' },
        adminContext
      ),
    /Self-approval violation/
  );

  const approvedRecovery = complianceService.processApprovalDecision(
    recoveryApproval.requestId,
    { decision: 'APPROVE', notes: 'Independent dual-control approval granted' },
    independentApproverContext
  );
  assert.equal(approvedRecovery.status, 'APPROVED');
  assert.equal(approvedRecovery.decidedByPartyId, independentApproverContext.partyId);

  // 1. Verify RBAC blocks non-admin roles from executing production recovery
  assert.throws(
    () =>
      backupService.executeControlledProductionRecovery(
        {
          backupId: goldenBackup.backupId,
          incidentCategory: 'ACCIDENTAL_DELETION_OR_CORRUPTION',
          incidentSummary: 'Unauthorized restore attempt',
          confirmationPhrase: `RESTORE-CONFIRMED:${goldenBackup.backupCode}`
        },
        financierContext
      ),
    /AUTHORIZATION_DENIED/
  );

  // 1b. Recovery without an approved dual-control request is rejected even for an admin
  assert.throws(
    () =>
      backupService.executeControlledProductionRecovery(
        {
          backupId: goldenBackup.backupId,
          incidentCategory: 'ACCIDENTAL_DELETION_OR_CORRUPTION',
          incidentSummary: 'Missing approval dual-control attempt',
          confirmationPhrase: `RESTORE-CONFIRMED:${goldenBackup.backupCode}`
        },
        adminContext
      ),
    /SAFETY_LOCK_REJECTED: Production recovery requires an independently approved approvalRequestId/
  );

  // 2. Verify wrong confirmation phrase is rejected
  assert.throws(
    () =>
      backupService.executeControlledProductionRecovery(
        {
          backupId: goldenBackup.backupId,
          approvalRequestId: recoveryApproval.requestId,
          incidentCategory: 'ACCIDENTAL_DELETION_OR_CORRUPTION',
          incidentSummary: 'Accidental deletion of order and document records',
          confirmationPhrase: 'WRONG-CONFIRMATION-PHRASE'
        },
        adminContext
      ),
    /SAFETY_LOCK_REJECTED: Production recovery requires exact confirmation phrase/
  );

  // 3. Simulate catastrophic accidental deletion of orders, payments, and document binary blobs in production
  repo.orders.clear();
  repo.documentRecords.delete('d1');
  repo.documentBlobs.delete(originalDocD1StorageKey);
  assert.equal(repo.orders.size, 0);
  assert.equal(repo.getDocumentBlob(originalDocD1StorageKey), undefined);

  // 4. Execute controlled production recovery using the verified golden backup and independent approval
  const recoveryRecord = backupService.executeControlledProductionRecovery(
    {
      backupId: goldenBackup.backupId,
      approvalRequestId: recoveryApproval.requestId,
      incidentCategory: 'ACCIDENTAL_DELETION_OR_CORRUPTION',
      incidentSummary: 'Restoring accidentally deleted orders and compliance document blobs',
      confirmationPhrase: `RESTORE-CONFIRMED:${goldenBackup.backupCode}`
    },
    adminContext
  );

  assert.equal(recoveryRecord.status, 'COMPLETED');
  assert.equal(recoveryRecord.approvalRequestId, recoveryApproval.requestId);
  assert.equal(recoveryRecord.approvedByUserId, independentApproverContext.userId);
  assert.ok(
    recoveryRecord.preRestoreSafetyBackupId.startsWith('bkp_'),
    'A pre-restore safety snapshot must be automatically created before overwriting state'
  );
  assert.equal(recoveryRecord.postRestoreReconciliationPassed, true);
  assert.equal(recoveryRecord.postRestoreAuditChainValid, true);

  // Verify authoritative records and binary document blobs are completely restored
  assert.equal(repo.orders.size, originalOrdersCount, 'All orders must be restored');
  assert.equal(
    repo.paymentTransactions.size,
    originalPaymentsCount,
    'Payment count must match with zero duplicate payments'
  );
  assert.equal(
    repo.settlementObligations.size,
    originalSettlementsCount,
    'Settlement count must match with zero duplicate settlements'
  );
  assert.equal(
    repo.inventoryLedger.length,
    originalInventoryLedgerCount,
    'Inventory ledger count must match with zero duplicate inventory movements'
  );
  assert.equal(repo.getDocumentRecord('d1')?.sha256Checksum, originalDocD1Checksum);
  assert.deepEqual(repo.getDocumentBlob(originalDocD1StorageKey), originalDocD1Blob);
});

test('Module 41.5: Retention Policy Governance & Safe Expiration Sweep Safeguards', () => {
  const repo = new MatipRepository();
  const backupService = new BackupDisasterRecoveryService(repo, {
    skipBaselineBackupSeed: true
  });

  // Verify minValidBackupsToKeep cannot be set below 1
  assert.throws(
    () =>
      backupService.updateRetentionPolicy(
        'FULL_PLATFORM',
        { minValidBackupsToKeep: 0 },
        adminContext
      ),
    /minValidBackupsToKeep must be at least 1/
  );

  // Approve FULL_PLATFORM retention policy with minValidBackupsToKeep = 1, retentionDays = 7
  const updatedPolicy = backupService.updateRetentionPolicy(
    'FULL_PLATFORM',
    {
      retentionDays: 7,
      minValidBackupsToKeep: 1,
      approvalStatus: 'BUSINESS_APPROVED'
    },
    adminContext
  );
  assert.equal(updatedPolicy.approvalStatus, 'BUSINESS_APPROVED');
  assert.equal(updatedPolicy.retentionDays, 7);

  // Create only 1 verified backup dated 30 days ago (expired by timestamp, but it is the ONLY valid backup)
  const oldestVerified = backupService.createBackup(
    {
      scope: 'FULL_PLATFORM',
      triggerType: 'SCHEDULED_AUTOMATED',
      retentionDays: 7,
      isProtectedFromDeletion: false,
      verifyImmediately: true,
      nowIso: '2026-09-01T01:00:00.000Z'
    },
    adminContext
  );

  // Sweep at 2026-10-11: oldestVerified is expired, but MUST NOT be deleted because it is the last valid backup
  const sweep1 = backupService.enforceRetentionPolicy(adminContext, {
    scope: 'FULL_PLATFORM',
    nowIso: '2026-10-11T01:00:00.000Z'
  });
  assert.equal(sweep1.expiredDeletedIds.length, 0);
  assert.ok(
    sweep1.retainedLastValidIds.includes(oldestVerified.backupId),
    'Last valid verified backup must never be deleted even if past expiresAt'
  );

  // Now create a protected expired backup and a newer verified backup
  const expiredProtected = backupService.createBackup(
    {
      scope: 'FULL_PLATFORM',
      triggerType: 'PRE_DEPLOYMENT',
      retentionDays: 7,
      isProtectedFromDeletion: true,
      verifyImmediately: true,
      nowIso: '2026-09-10T01:00:00.000Z'
    },
    adminContext
  );

  const newestVerified = backupService.createBackup(
    {
      scope: 'FULL_PLATFORM',
      triggerType: 'SCHEDULED_AUTOMATED',
      retentionDays: 7,
      isProtectedFromDeletion: false,
      verifyImmediately: true,
      nowIso: '2026-10-10T01:00:00.000Z'
    },
    adminContext
  );

  // Sweep again at 2026-10-11:
  // - newestVerified is still within retention window (expires 2026-10-17) -> kept
  // - expiredProtected has isProtectedFromDeletion=true -> kept in retainedProtectedIds
  // - oldestVerified is expired AND no longer the last valid backup -> safely purged
  const sweep2 = backupService.enforceRetentionPolicy(adminContext, {
    scope: 'FULL_PLATFORM',
    nowIso: '2026-10-11T01:00:00.000Z'
  });

  assert.ok(sweep2.expiredDeletedIds.includes(oldestVerified.backupId));
  assert.ok(sweep2.retainedProtectedIds.includes(expiredProtected.backupId));
  assert.equal(repo.getBackupRecord(oldestVerified.backupId), undefined);
  assert.ok(repo.getBackupRecord(expiredProtected.backupId));
  assert.ok(repo.getBackupRecord(newestVerified.backupId));
});

test('Module 41.6: Module 40 Scheduled Automated Backup Task Integration', async () => {
  const repo = new MatipRepository();
  const authService = new AuthorizationService(repo);
  const notificationService = new NotificationCommunicationService(repo);
  const jobsService = new BackgroundJobsWorkflowService(repo, {
    authService,
    notificationService
  });
  const backupService = new BackupDisasterRecoveryService(repo, {
    authService,
    notificationService,
    jobsService
  });

  const beforeBackupsCount = repo.listBackupRecords().length;
  const beforeRestoreDrillsCount = repo.listRestoreTestExecutions(50).length;

  // Trigger the scheduled task SCHED_AUTOMATED_PLATFORM_BACKUP via BackgroundJobsWorkflowService
  const triggerRes = await jobsService.triggerScheduledTaskNow(
    'SCHED_AUTOMATED_PLATFORM_BACKUP',
    adminContext
  );

  assert.equal(triggerRes.job.status, 'COMPLETED');
  assert.equal(triggerRes.job.jobType, 'DATABASE_BACKUP_EXECUTION');
  assert.ok(triggerRes.job.resultSummary?.includes('Automated FULL_PLATFORM backup'));

  const afterBackupsCount = repo.listBackupRecords().length;
  const afterRestoreDrillsCount = repo.listRestoreTestExecutions(50).length;
  assert.equal(afterBackupsCount, beforeBackupsCount + 1);
  assert.equal(afterRestoreDrillsCount, beforeRestoreDrillsCount + 1);

  const summary = backupService.getDashboardSummary(adminContext);
  assert.equal(summary.latestVerifiedBackup?.status, 'VERIFIED_HEALTHY');
  assert.equal(summary.latestRestoreTest?.status, 'PASSED');
});

test('Module 41.7: HTTP Admin Workspace (/admin/backups) & REST API (/api/v1/backups*) with Role-Based Access Control', async () => {
  const repo = new MatipRepository();
  const server = createServer(repo);

  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  // Create test sessions for MADOX_ADMIN, FINANCIER, and FARMER
  const adminToken = 'tok_mod41_admin';
  repo.createSession({
    token: adminToken,
    userId: 'usr_superadmin_001',
    partyId: 'pty_superadmin_001',
    roles: ['MADOX_ADMIN'],
    expiresAt: new Date(Date.now() + 3600_000).toISOString()
  });

  const financierToken = 'tok_mod41_financier';
  repo.createSession({
    token: financierToken,
    userId: 'u_financier',
    partyId: 'p_financier',
    roles: ['FINANCIER'],
    expiresAt: new Date(Date.now() + 3600_000).toISOString()
  });

  const farmerToken = 'tok_mod41_farmer';
  repo.createSession({
    token: farmerToken,
    userId: 'u1',
    partyId: 'p1',
    roles: ['FARMER'],
    expiresAt: new Date(Date.now() + 3600_000).toISOString()
  });

  const request = (
    method: string,
    path: string,
    token?: string,
    body?: Record<string, unknown>
  ): Promise<{ status: number; headers: http.IncomingHttpHeaders; text: string; json?: any }> => {
    return new Promise((resolve, reject) => {
      const payload = body ? JSON.stringify(body) : undefined;
      const req = http.request(
        `${baseUrl}${path}`,
        {
          method,
          headers: {
            ...(token ? { Cookie: `matip_session=${token}` } : {}),
            ...(payload
              ? {
                  'Content-Type': 'application/json',
                  'Content-Length': String(Buffer.byteLength(payload))
                }
              : {})
          }
        },
        res => {
          const chunks: Buffer[] = [];
          res.on('data', chunk => chunks.push(chunk));
          res.on('end', () => {
            const text = Buffer.concat(chunks).toString('utf8');
            let json: any;
            try {
              json = JSON.parse(text);
            } catch {
              // HTML response
            }
            resolve({ status: res.statusCode || 500, headers: res.headers, text, json });
          });
        }
      );
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  };

  try {
    // 1. Admin HTML Workspace (/admin/backups) across tabs
    const htmlBackupsTab = await request('GET', '/admin/backups?tab=backups', adminToken);
    assert.equal(htmlBackupsTab.status, 200);
    assert.ok(htmlBackupsTab.text.includes('Data Backup, Disaster Recovery &amp; Business Continuity'));
    assert.ok(htmlBackupsTab.text.includes('Encrypted Backup Archives'));

    const htmlRunbooksTab = await request('GET', '/admin/backups?tab=runbooks', adminToken);
    assert.equal(htmlRunbooksTab.status, 200);
    assert.ok(htmlRunbooksTab.text.includes('Disaster Recovery Runbooks'));

    const htmlContinuityTab = await request('GET', '/admin/backups?tab=continuity_rpo_rto', adminToken);
    assert.equal(htmlContinuityTab.status, 200);
    assert.ok(htmlContinuityTab.text.includes('Business Continuity Objectives'));

    // 2. RBAC on GET /api/v1/backups:
    // - FARMER is denied (403)
    const farmerGet = await request('GET', '/api/v1/backups', farmerToken);
    assert.equal(farmerGet.status, 403);

    // - FINANCIER is allowed read-only (200), but denied POST /api/v1/backups (403)
    const financierGet = await request('GET', '/api/v1/backups', financierToken);
    assert.equal(financierGet.status, 200);
    assert.equal(financierGet.json.success, true);

    const financierPost = await request('POST', '/api/v1/backups', financierToken, {
      scope: 'FINANCIAL_LEDGER_SNAPSHOT'
    });
    assert.equal(financierPost.status, 403);

    // 3. MADOX_ADMIN creates a FINANCIAL_LEDGER_SNAPSHOT backup via REST API
    const createRes = await request('POST', '/api/v1/backups', adminToken, {
      scope: 'FINANCIAL_LEDGER_SNAPSHOT',
      triggerType: 'MANUAL_ADMIN',
      description: 'End-of-day financial double-entry ledger snapshot',
      verifyImmediately: false
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.json.backup.status, 'COMPLETED_UNVERIFIED');
    const createdBackupId = createRes.json.backup.backupId;

    // 4. MADOX_ADMIN verifies backup integrity via POST /api/v1/backups/:id/verify
    const verifyRes = await request(
      'POST',
      `/api/v1/backups/${createdBackupId}/verify`,
      adminToken
    );
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.json.report.overallValid, true);

    // 5. MADOX_ADMIN runs isolated sandbox restore test via POST /api/v1/backups/:id/restore-test
    const restoreTestRes = await request(
      'POST',
      `/api/v1/backups/${createdBackupId}/restore-test`,
      adminToken
    );
    assert.equal(restoreTestRes.status, 200);
    assert.equal(restoreTestRes.json.restoreTest.status, 'PASSED');

    // 6. MADOX_ADMIN updates retention policy via PATCH /api/v1/backups/retention/FINANCIAL_LEDGER_SNAPSHOT
    const patchRetentionRes = await request(
      'PATCH',
      '/api/v1/backups/retention/FINANCIAL_LEDGER_SNAPSHOT',
      adminToken,
      {
        retentionDays: 365,
        minValidBackupsToKeep: 7,
        approvalStatus: 'BUSINESS_APPROVED'
      }
    );
    assert.equal(patchRetentionRes.status, 200);
    assert.equal(patchRetentionRes.json.policy.approvalStatus, 'BUSINESS_APPROVED');
    assert.equal(patchRetentionRes.json.policy.minValidBackupsToKeep, 7);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
