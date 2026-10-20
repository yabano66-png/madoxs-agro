/**
 * Madox Agricultural Transaction & Intelligence Platform (MAIP)
 * Phase 4 — Shared Mobile Field Companion & Offline Sync Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Verifies:
 * 1. Mobile architecture & PWA assets (/manifest.json, /sw.js, /mobile)
 * 2. Role-specific mobile bootstrap scoping (Farmer vs Field Officer vs Supplier)
 * 3. Offline mutation push queue with atomic execution & idempotency deduplication
 * 4. Optimistic concurrency conflict detection and resolution strategies
 * 5. Strict rejection of offline financial transfers/withdrawals
 * 6. Incremental pull synchronization with timestamp filtering
 * 7. Mobile tasks and records endpoints
 * 8. Audit trail logging for all synchronized field operations
 */

import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { createServer } from '../src/api/routes.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { MobileSyncService } from '../src/services/mobile-sync-service.ts';
import type { MobileSyncPushRequest, MobileSyncPullRequest } from '../src/types/mobile-sync.ts';

describe('MAIP Phase 4 — Shared Mobile Field Companion & Offline Sync', () => {
  let repo: MatipRepository;
  let authService: AuthService;
  let mobileSyncService: MobileSyncService;
  let server: http.Server;
  let baseUrl: string;

  // Test accounts & tokens
  let farmerToken: string;
  let farmerUserId: string;
  let farmerPartyId: string;
  let farmerFarmId: string;
  let farmerFieldId: string;
  let farmerCycleId: string;

  let officerToken: string;
  let officerUserId: string;
  let officerPartyId: string;

  let supplierToken: string;
  let supplierUserId: string;
  let supplierPartyId: string;

  let adminToken: string;
  let adminUserId: string;

  const requestHelper = async (
    path: string,
    options: {
      method?: string;
      headers?: Record<string, string>;
      body?: any;
    } = {}
  ): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: any; rawBody: string }> => {
    return new Promise((resolve, reject) => {
      const url = new URL(path, baseUrl);
      const req = http.request(
        url,
        {
          method: options.method || 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...options.headers
          }
        },
        (res) => {
          let rawData = '';
          res.on('data', (chunk) => {
            rawData += chunk;
          });
          res.on('end', () => {
            let parsedBody = null;
            try {
              parsedBody = JSON.parse(rawData);
            } catch {
              parsedBody = rawData;
            }
            resolve({
              status: res.statusCode || 500,
              headers: res.headers,
              body: parsedBody,
              rawBody: rawData
            });
          });
        }
      );

      req.on('error', reject);
      if (options.body) {
        req.write(typeof options.body === 'string' ? options.body : JSON.stringify(options.body));
      }
      req.end();
    });
  };

  before(async () => {
    repo = new MatipRepository();
    authService = new AuthService(repo);
    mobileSyncService = new MobileSyncService(repo);

    // Platform Treasury
    const treasuryPartyId = 'party_treasury_p4';
    repo.saveParty({
      partyId: treasuryPartyId,
      legalName: 'MAIP Platform Treasury',
      partyType: 'INTERNAL_TREASURY',
      roles: ['PLATFORM_OPERATOR'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    server = createServer(repo, treasuryPartyId);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    // 1. Setup Admin Account
    adminUserId = 'usr_admin_p4';
    repo.saveUser({
      userId: adminUserId,
      email: 'admin@madox.com',
      passwordHash: 'hashed_pw',
      firstName: 'Admin',
      lastName: 'Madox',
      phone: '+2348000000001',
      accountStatus: 'ACTIVE',
      roles: ['MADOX_ADMIN'],
      partyId: 'party_admin_p4',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    repo.saveParty({
      partyId: 'party_admin_p4',
      legalName: 'Madox Administration',
      partyType: 'INTERNAL_ADMIN',
      roles: ['MADOX_ADMIN'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    const adminSession = authService.createSession(adminUserId, '127.0.0.1', 'P4 Test Agent');
    adminToken = adminSession.token;

    // 2. Setup Farmer Account & Farm Entities
    farmerUserId = 'usr_farmer_p4';
    farmerPartyId = 'party_farmer_p4';
    farmerFarmId = 'farm_p4_001';
    farmerFieldId = 'fld_p4_001';
    farmerCycleId = 'cyc_p4_001';

    repo.saveUser({
      userId: farmerUserId,
      email: 'farmer@greenfields.ng',
      passwordHash: 'hashed_pw',
      firstName: 'Amaka',
      lastName: 'Okonkwo',
      phone: '+2348011111111',
      accountStatus: 'ACTIVE',
      roles: ['FARMER'],
      partyId: farmerPartyId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    repo.saveParty({
      partyId: farmerPartyId,
      legalName: 'Amaka Green Farms Ltd',
      partyType: 'FARMER',
      roles: ['FARMER'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    const farmerSession = authService.createSession(farmerUserId, '127.0.0.1', 'P4 Test Agent');
    farmerToken = farmerSession.token;

    // Register Farm, Field, and Crop Cycle
    repo.saveFarm({
      farmId: farmerFarmId,
      name: 'Amaka Savannah Farm',
      participantId: farmerPartyId,
      organizationId: 'org_p4_001',
      state: 'Kaduna',
      lga: 'Zaria',
      totalHectares: 25.5,
      cultivatedHectares: 20.0,
      createdByUserId: farmerUserId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    repo.saveField({
      fieldId: farmerFieldId,
      farmId: farmerFarmId,
      name: 'North Maize Sector A',
      hectares: 10.0,
      soilType: 'Loam',
      cropHistory: ['SOYBEAN', 'MAIZE'],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    repo.saveCropCycle({
      cropCycleId: farmerCycleId,
      farmId: farmerFarmId,
      fieldId: farmerFieldId,
      seasonCode: '2026-MAIN',
      cropCode: 'YELLOW_MAIZE',
      varietyName: 'SAMMAZ-15',
      sowingDate: '2026-05-01',
      expectedHarvestDate: '2026-09-15',
      status: 'ACTIVE',
      targetYieldKg: 40000,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    } as any);

    // 3. Setup Field Officer Account
    officerUserId = 'usr_officer_p4';
    officerPartyId = 'party_officer_p4';

    repo.saveUser({
      userId: officerUserId,
      email: 'officer@madox.com',
      passwordHash: 'hashed_pw',
      firstName: 'Tunde',
      lastName: 'Adeyemi',
      phone: '+2348022222222',
      accountStatus: 'ACTIVE',
      roles: ['FIELD_OFFICER'],
      partyId: officerPartyId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    repo.saveParty({
      partyId: officerPartyId,
      legalName: 'Tunde Adeyemi (Field Ops)',
      partyType: 'FIELD_OFFICER',
      roles: ['FIELD_OFFICER'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    const officerSession = authService.createSession(officerUserId, '127.0.0.1', 'P4 Test Agent');
    officerToken = officerSession.token;

    // Assign Field Officer to the Farmer's Farm
    if (repo.saveFieldAssignment) {
      repo.saveFieldAssignment({
        assignmentId: 'asgn_p4_001',
        officerId: `fo_${officerUserId}`,
        scopeType: 'FARM',
        scopeId: farmerFarmId,
        assignedDate: new Date().toISOString(),
        status: 'ACTIVE',
        assignedByUserId: adminUserId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    // Create an assigned Field Task for the Field Officer
    if (repo.saveFieldTask) {
      repo.saveFieldTask({
        taskId: 'tsk_p4_001',
        officerId: `fo_${officerUserId}`,
        taskType: 'FIELD_INSPECTION',
        farmId: farmerFarmId,
        targetParticipantId: farmerPartyId,
        priority: 'HIGH',
        status: 'PENDING',
        scheduledDate: '2026-10-15',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }

    // 4. Setup Supplier Account
    supplierUserId = 'usr_supplier_p4';
    supplierPartyId = 'party_supplier_p4';

    repo.saveUser({
      userId: supplierUserId,
      email: 'supplier@agrohub.ng',
      passwordHash: 'hashed_pw',
      firstName: 'Musa',
      lastName: 'Bello',
      phone: '+2348033333333',
      accountStatus: 'ACTIVE',
      roles: ['SUPPLIER'],
      partyId: supplierPartyId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    repo.saveParty({
      partyId: supplierPartyId,
      legalName: 'Bello Agro Supplies Ltd',
      partyType: 'SUPPLIER',
      roles: ['SUPPLIER'],
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
    const supplierSession = authService.createSession(supplierUserId, '127.0.0.1', 'P4 Test Agent');
    supplierToken = supplierSession.token;
  });

  after(() => {
    if (server) server.close();
  });

  // =========================================================================
  // TEST SUITE 1: ARCHITECTURE & PWA ASSETS
  // =========================================================================
  describe('1. Mobile Architecture & Progressive Web Application (PWA) Shell', () => {
    it('1.1 should serve a valid W3C Web App Manifest at /manifest.json', async () => {
      const res = await requestHelper('/manifest.json');
      assert.equal(res.status, 200);
      assert.ok(res.headers['content-type']?.includes('application/manifest+json'));

      const manifest = res.body;
      assert.equal(manifest.name, 'MAIP Mobile Field Companion');
      assert.equal(manifest.short_name, 'MAIP Field');
      assert.equal(manifest.start_url, '/mobile');
      assert.equal(manifest.display, 'standalone');
      assert.equal(manifest.theme_color, '#15803d');
      assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2);
    });

    it('1.2 should serve a Service Worker script at /sw.js with offline bypass & caching rules', async () => {
      const res = await requestHelper('/sw.js');
      assert.equal(res.status, 200);
      assert.ok(res.headers['content-type']?.includes('application/javascript'));
      assert.ok(res.rawBody.includes('maip-mobile-cache-v1'));
      assert.ok(res.rawBody.includes("caches.open(CACHE_NAME)"));
      assert.ok(res.rawBody.includes("reqUrl.pathname.startsWith('/api/')"));
    });

    it('1.3 should redirect unauthenticated browser requests from /mobile to /login', async () => {
      const res = await requestHelper('/mobile');
      assert.equal(res.status, 302);
      assert.ok(res.headers.location?.includes('/login'));
      assert.ok(res.headers.location?.includes('returnUrl=%2Fmobile'));
    });

    it('1.4 should render responsive mobile companion HTML on /mobile for authenticated farmer', async () => {
      const res = await requestHelper('/mobile', {
        headers: {
          Authorization: `Bearer ${farmerToken}`
        }
      });
      assert.equal(res.status, 200);
      assert.ok(res.headers['content-type']?.includes('text/html'));
      // Verify responsive meta and PWA links
      assert.ok(res.rawBody.includes('<meta name="viewport"'));
      assert.ok(res.rawBody.includes('<link rel="manifest" href="/manifest.json"'));
      // Verify active user role and farm cards
      assert.ok(res.rawBody.includes('Amaka Okonkwo'));
      assert.ok(res.rawBody.includes('FARMER'));
      assert.ok(res.rawBody.includes('Amaka Savannah Farm'));
      // Verify offline sync components
      assert.ok(res.rawBody.includes('localStorage.getItem'));
      assert.ok(res.rawBody.includes('Sync Outbox'));
      assert.ok(res.rawBody.includes('Test Offline Mode'));
    });
  });

  // =========================================================================
  // TEST SUITE 2: ROLE-SPECIFIC MOBILE BOOTSTRAP API
  // =========================================================================
  describe('2. Role-Specific Mobile Bootstrap API (/api/v1/mobile/bootstrap)', () => {
    it('2.1 should reject unauthenticated bootstrap requests with 401', async () => {
      const res = await requestHelper('/api/v1/mobile/bootstrap');
      assert.equal(res.status, 401);
      assert.ok(res.body.error);
    });

    it('2.2 should return scoped farm and crop records for authenticated Farmer', async () => {
      const res = await requestHelper('/api/v1/mobile/bootstrap', {
        headers: { Authorization: `Bearer ${farmerToken}` }
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.activeRole, 'FARMER');
      assert.equal(res.body.user.userId, farmerUserId);

      // Verify farmer only gets their own farm
      assert.ok(Array.isArray(res.body.assignedFarms));
      assert.equal(res.body.assignedFarms.length, 1);
      assert.equal(res.body.assignedFarms[0].farmId, farmerFarmId);

      // Verify associated field and crop cycle
      assert.equal(res.body.assignedFields.length, 1);
      assert.equal(res.body.assignedFields[0].fieldId, farmerFieldId);
      assert.equal(res.body.activeCropCycles.length, 1);
      assert.equal(res.body.activeCropCycles[0].cycleId, farmerCycleId);
    });

    it('2.3 should return assigned inspection tasks and assigned farms for Field Officer', async () => {
      const res = await requestHelper('/api/v1/mobile/bootstrap', {
        headers: { Authorization: `Bearer ${officerToken}` }
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.activeRole, 'FIELD_OFFICER');

      // Verify officer receives assigned farm
      const farmIds = res.body.assignedFarms.map((f: any) => f.farmId);
      assert.ok(farmIds.includes(farmerFarmId));

      // Verify assigned tasks includes the pending inspection task
      assert.ok(Array.isArray(res.body.assignedTasks));
      const task = res.body.assignedTasks.find((t: any) => t.taskId === 'tsk_p4_001');
      assert.ok(task, 'Officer should receive assigned inspection task');
      assert.equal(task.farmId, farmerFarmId);
      assert.equal(task.taskType, 'FIELD_INSPECTION');
    });

    it('2.4 should scope bootstrap data for Supplier role appropriately', async () => {
      const res = await requestHelper('/api/v1/mobile/bootstrap', {
        headers: { Authorization: `Bearer ${supplierToken}` }
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.activeRole, 'SUPPLIER');
      // Supplier has no farms assigned
      assert.equal(res.body.assignedFarms.length, 0);
    });
  });

  // =========================================================================
  // TEST SUITE 3: OFFLINE MUTATION PUSH & IDEMPOTENT DEDUPLICATION
  // =========================================================================
  describe('3. Offline Mutation Push Queue & Idempotent Deduplication (/api/v1/mobile/sync/push)', () => {
    it('3.1 should reject push requests without authentication with 401', async () => {
      const pushPayload: MobileSyncPushRequest = {
        deviceId: 'dev_test_01',
        clientTimestamp: new Date().toISOString(),
        mutations: []
      };
      const res = await requestHelper('/api/v1/mobile/sync/push', {
        method: 'POST',
        body: pushPayload
      });
      assert.equal(res.status, 401);
    });

    it('3.2 should process a batch of offline field operations atomically', async () => {
      const pushPayload: MobileSyncPushRequest = {
        deviceId: 'dev_farmer_phone_01',
        clientTimestamp: new Date().toISOString(),
        mutations: [
          {
            clientMutationId: 'cm_visit_001',
            idempotencyKey: 'idem_visit_001',
            timestamp: new Date().toISOString(),
            mutationType: 'RECORD_FIELD_VISIT',
            payload: {
              farmId: farmerFarmId,
              purpose: 'ROUTINE_MONITORING',
              findings: 'Maize crop vegetative stage healthy, no pest distress.',
              latitude: 11.085,
              longitude: 7.719
            }
          },
          {
            clientMutationId: 'cm_obs_001',
            idempotencyKey: 'idem_obs_001',
            timestamp: new Date().toISOString(),
            mutationType: 'LOG_OBSERVATION',
            payload: {
              farmId: farmerFarmId,
              fieldId: farmerFieldId,
              cycleId: farmerCycleId,
              category: 'PEST_DISEASE',
              severity: 'LOW',
              description: 'Minor presence of aphids on border rows, within acceptable threshold.',
              recommendedAction: 'Monitor during next scouting pass'
            }
          },
          {
            clientMutationId: 'cm_act_001',
            idempotencyKey: 'idem_act_001',
            timestamp: new Date().toISOString(),
            mutationType: 'LOG_AGRONOMIC_ACTIVITY',
            payload: {
              farmId: farmerFarmId,
              cycleId: farmerCycleId,
              activityType: 'FERTILIZER_APPLICATION',
              description: 'Applied NPK 15-15-15 top dressing',
              quantityKg: 200,
              costNgn: 45000,
              inputsUsed: ['NPK 15-15-15']
            }
          },
          {
            clientMutationId: 'cm_harv_001',
            idempotencyKey: 'idem_harv_001',
            timestamp: new Date().toISOString(),
            mutationType: 'RECORD_HARVEST',
            payload: {
              farmId: farmerFarmId,
              cycleId: farmerCycleId,
              commodity: 'YELLOW_MAIZE',
              quantityKg: 1250,
              grade: 'GRADE_A',
              moistureContent: 13.2,
              storageLocation: 'Zaria Depot Silo 2'
            }
          }
        ]
      };

      const res = await requestHelper('/api/v1/mobile/sync/push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: pushPayload
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.processedCount, 4);
      assert.equal(res.body.failedCount, 0);

      // Verify each mutation returned SYNCED with generated server ID
      const results = res.body.results;
      assert.equal(results.length, 4);
      results.forEach((r: any) => {
        assert.equal(r.status, 'SYNCED');
        assert.ok(r.serverId, `Server ID should be generated for mutation ${r.clientMutationId}`);
      });
    });

    it('3.3 should enforce idempotency: retrying identical batch returns cached SYNCED without duplicate records', async () => {
      // Record initial visit count in repo
      const initialVisits = repo.listFieldVisits ? repo.listFieldVisits().length : 0;

      // Resubmit the exact same payload with same idempotency keys
      const replayPayload: MobileSyncPushRequest = {
        deviceId: 'dev_farmer_phone_01',
        clientTimestamp: new Date().toISOString(),
        mutations: [
          {
            clientMutationId: 'cm_visit_001',
            idempotencyKey: 'idem_visit_001',
            timestamp: new Date().toISOString(),
            mutationType: 'RECORD_FIELD_VISIT',
            payload: {
              farmId: farmerFarmId,
              purpose: 'ROUTINE_MONITORING',
              findings: 'Maize crop vegetative stage healthy.'
            }
          }
        ]
      };

      const res = await requestHelper('/api/v1/mobile/sync/push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: replayPayload
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.results[0].status, 'SYNCED');
      assert.equal(res.body.results[0].clientMutationId, 'cm_visit_001');

      // Verify no duplicate record was created in repository
      const finalVisits = repo.listFieldVisits ? repo.listFieldVisits().length : 0;
      assert.equal(finalVisits, initialVisits, 'Idempotent resubmission must not create duplicate visits');
    });
  });

  // =========================================================================
  // TEST SUITE 4: OPTIMISTIC CONCURRENCY CONFLICT DETECTION & RESOLUTION
  // =========================================================================
  describe('4. Optimistic Concurrency Conflict Detection & Resolution Workflow', () => {
    it('4.1 should detect concurrency conflict when client mutation is based on outdated server version', async () => {
      // First, create a field measurement with server version 2
      const firstPush: MobileSyncPushRequest = {
        deviceId: 'dev_officer_tablet',
        clientTimestamp: new Date().toISOString(),
        mutations: [
          {
            clientMutationId: 'cm_meas_v1',
            idempotencyKey: 'idem_meas_v1',
            timestamp: new Date().toISOString(),
            mutationType: 'RECORD_MEASUREMENT',
            payload: {
              farmId: farmerFarmId,
              metricType: 'SOIL_MOISTURE',
              metricValue: 24.5,
              unit: 'PERCENT'
            }
          }
        ]
      };
      const firstRes = await requestHelper('/api/v1/mobile/sync/push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${officerToken}` },
        body: firstPush
      });
      assert.equal(firstRes.status, 200);
      assert.equal(firstRes.body.results[0].status, 'SYNCED');
      const recordServerId = firstRes.body.results[0].serverId;

      // Now, simulate a second client submitting an update with clientBaseVersion = 0 (outdated)
      const conflictingPush: MobileSyncPushRequest = {
        deviceId: 'dev_farmer_phone_01',
        clientTimestamp: new Date().toISOString(),
        mutations: [
          {
            clientMutationId: 'cm_conflict_001',
            idempotencyKey: 'idem_conflict_001',
            timestamp: new Date().toISOString(),
            mutationType: 'RECORD_MEASUREMENT',
            clientBaseVersion: 0, // Stale base version
            payload: {
              measurementId: recordServerId,
              farmId: farmerFarmId,
              metricType: 'SOIL_MOISTURE',
              metricValue: 31.0,
              unit: 'PERCENT'
            }
          }
        ]
      };

      const conflictRes = await requestHelper('/api/v1/mobile/sync/push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: conflictingPush
      });

      assert.equal(conflictRes.status, 200);
      const conflictItem = conflictRes.body.results[0];
      assert.equal(conflictItem.status, 'CONFLICT');
      assert.ok(conflictItem.conflictDetails, 'Should include conflict details');
      assert.equal(conflictItem.conflictDetails.clientMutationId, 'cm_conflict_001');
      assert.ok(conflictItem.conflictDetails.serverVersion >= 1);
    });

    it('4.2 should support explicit conflict resolution using ACCEPT_SERVER strategy', async () => {
      const resolutionPayload = {
        clientMutationId: 'cm_conflict_001',
        resolutionStrategy: 'ACCEPT_SERVER'
      };

      const res = await requestHelper('/api/v1/mobile/sync/resolve-conflict', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: resolutionPayload
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.resolutionStatus, 'SERVER_ACCEPTED');
    });

    it('4.3 should support explicit conflict resolution using FORCE_CLIENT strategy', async () => {
      // Trigger a new conflict
      const triggerConflict: MobileSyncPushRequest = {
        deviceId: 'dev_farmer_phone_01',
        clientTimestamp: new Date().toISOString(),
        mutations: [
          {
            clientMutationId: 'cm_conflict_002',
            idempotencyKey: 'idem_conflict_002',
            timestamp: new Date().toISOString(),
            mutationType: 'RECORD_MEASUREMENT',
            clientBaseVersion: 0,
            payload: {
              farmId: farmerFarmId,
              metricType: 'SOIL_PH',
              metricValue: 6.8,
              unit: 'PH'
            }
          }
        ]
      };
      await requestHelper('/api/v1/mobile/sync/push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: triggerConflict
      });

      // Force client override
      const resolvePayload = {
        clientMutationId: 'cm_conflict_002',
        resolutionStrategy: 'FORCE_CLIENT'
      };
      const res = await requestHelper('/api/v1/mobile/sync/resolve-conflict', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: resolvePayload
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.resolutionStatus, 'CLIENT_OVERRIDE_APPLIED');
    });
  });

  // =========================================================================
  // TEST SUITE 5: STRICT REJECTION OF OFFLINE FINANCIAL OPERATIONS
  // =========================================================================
  describe('5. Strict Financial Safeguards & Offline Financial Prohibition', () => {
    it('5.1 should strictly REJECT any offline withdrawal or money transfer mutation', async () => {
      const prohibitedPush: MobileSyncPushRequest = {
        deviceId: 'dev_rogue_client',
        clientTimestamp: new Date().toISOString(),
        mutations: [
          {
            clientMutationId: 'cm_illegal_withdraw_01',
            idempotencyKey: 'idem_illegal_withdraw_01',
            timestamp: new Date().toISOString(),
            mutationType: 'REQUEST_WITHDRAWAL' as any, // Illegal offline financial mutation
            payload: {
              amountNgn: 500000,
              destinationAccountNumber: '0123456789'
            }
          }
        ]
      };

      const res = await requestHelper('/api/v1/mobile/sync/push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: prohibitedPush
      });

      assert.equal(res.status, 200);
      const rejectedResult = res.body.results[0];
      assert.equal(rejectedResult.status, 'REJECTED');
      assert.ok(
        rejectedResult.error?.includes('Financial operations are strictly forbidden via offline sync') ||
        rejectedResult.error?.includes('OFFLINE_FINANCIAL_OPERATION_FORBIDDEN'),
        'Must contain clear financial guard error message'
      );
    });

    it('5.2 should strictly REJECT offline wallet funding or payout approvals', async () => {
      const prohibitedFundPush: MobileSyncPushRequest = {
        deviceId: 'dev_rogue_client',
        clientTimestamp: new Date().toISOString(),
        mutations: [
          {
            clientMutationId: 'cm_illegal_fund_01',
            idempotencyKey: 'idem_illegal_fund_01',
            timestamp: new Date().toISOString(),
            mutationType: 'FUND_WALLET' as any,
            payload: {
              amountNgn: 1000000
            }
          }
        ]
      };

      const res = await requestHelper('/api/v1/mobile/sync/push', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: prohibitedFundPush
      });

      assert.equal(res.status, 200);
      const rejectedResult = res.body.results[0];
      assert.equal(rejectedResult.status, 'REJECTED');
      assert.ok(rejectedResult.error?.includes('forbidden via offline sync'));
    });
  });

  // =========================================================================
  // TEST SUITE 6: INCREMENTAL PULL SYNCHRONIZATION
  // =========================================================================
  describe('6. Incremental Pull Synchronization (/api/v1/mobile/sync/pull)', () => {
    it('6.1 should return delta records created/updated since specified timestamp', async () => {
      const pastTimestamp = new Date(Date.now() - 3600000).toISOString(); // 1 hour ago
      const pullRequest: MobileSyncPullRequest = {
        sinceTimestamp: pastTimestamp,
        deviceId: 'dev_farmer_phone_01'
      };

      const res = await requestHelper('/api/v1/mobile/sync/pull', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: pullRequest
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(res.body.serverTimestamp);
      assert.ok(res.body.records);

      // Verify that previously pushed records (visits, observations, activities, harvests) are present
      assert.ok(Array.isArray(res.body.records.farms));
      assert.ok(res.body.records.fieldVisits.length >= 1, 'Should include recent field visit');
      assert.ok(res.body.records.fieldObservations.length >= 1, 'Should include recent observation');
      assert.ok(res.body.records.agronomicActivities.length >= 1, 'Should include recent activity');
      assert.ok(res.body.records.harvestEvents.length >= 1, 'Should include recent harvest');
    });

    it('6.2 should return empty lists when sinceTimestamp is in the future', async () => {
      const futureTimestamp = new Date(Date.now() + 86400000).toISOString(); // Tomorrow
      const pullRequest: MobileSyncPullRequest = {
        sinceTimestamp: futureTimestamp,
        deviceId: 'dev_farmer_phone_01'
      };

      const res = await requestHelper('/api/v1/mobile/sync/pull', {
        method: 'POST',
        headers: { Authorization: `Bearer ${farmerToken}` },
        body: pullRequest
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.records.fieldVisits.length, 0);
      assert.equal(res.body.records.harvestEvents.length, 0);
    });
  });

  // =========================================================================
  // TEST SUITE 7: CONVENIENCE ENDPOINTS & AUDIT TRAIL
  // =========================================================================
  describe('7. Mobile Convenience Endpoints & Cryptographic Audit Trail', () => {
    it('7.1 should return user assigned tasks via GET /api/v1/mobile/tasks', async () => {
      const res = await requestHelper('/api/v1/mobile/tasks', {
        headers: { Authorization: `Bearer ${officerToken}` }
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.tasks));
      assert.ok(res.body.tasks.some((t: any) => t.taskId === 'tsk_p4_001'));
    });

    it('7.2 should return user records summary via GET /api/v1/mobile/records', async () => {
      const res = await requestHelper('/api/v1/mobile/records', {
        headers: { Authorization: `Bearer ${farmerToken}` }
      });
      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.ok(Array.isArray(res.body.farms));
      assert.ok(Array.isArray(res.body.fields));
      assert.ok(Array.isArray(res.body.recentVisits));
      assert.ok(Array.isArray(res.body.recentHarvests));
    });

    it('7.3 should verify that mobile mutations logged audit events in repository', async () => {
      const auditEvents = typeof repo.getAuditJournal === 'function'
        ? repo.getAuditJournal()
        : (repo.listAuditLogs ? repo.listAuditLogs() : []);
      const mobileAuditLogs = auditEvents.filter((log: any) =>
        log.action?.startsWith('MOBILE_') ||
        log.targetEntityType?.startsWith('Field') ||
        log.payload?.action?.startsWith('MOBILE_')
      );
      assert.ok(mobileAuditLogs.length >= 1, 'Mobile mutations must create traceable audit log records');
      const sample = mobileAuditLogs[0];
      assert.ok(sample.timestamp || sample.recordedAt);
    });
  });
});
