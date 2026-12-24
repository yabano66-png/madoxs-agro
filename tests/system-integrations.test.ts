/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 39 — System Integrations, External Services & API Management Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { SystemIntegrationsService } from '../src/services/system-integrations-service.ts';
import { SystemConfigurationService } from '../src/services/system-configuration-service.ts';
import { NotificationCommunicationService } from '../src/services/notification-communication-service.ts';
import { PaymentService } from '../src/services/payment-service.ts';
import { PaymentProviderRegistry } from '../src/services/payment-provider-adapter.ts';
import { SudoAfricaPaymentAdapter } from '../src/services/sudo-africa-adapter.ts';
import { createServer } from '../src/api/routes.ts';
import type { AuthorizationContext } from '../src/types/authorization.ts';

function requestHttp(
  port: number,
  method: string,
  path: string,
  body?: unknown,
  cookie?: string,
  extraHeaders?: Record<string, string>,
  accept = 'application/json'
): Promise<{ status: number; data: any; raw: string }> {
  return new Promise((resolve, reject) => {
    const payload =
      body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: {
          Accept: accept,
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
              }
            : {}),
          ...(cookie ? { Cookie: cookie } : {}),
          ...(extraHeaders || {})
        }
      },
      res => {
        let raw = '';
        res.on('data', chunk => (raw += chunk));
        res.on('end', () => {
          let data: any = null;
          try {
            data = JSON.parse(raw);
          } catch {
            data = raw;
          }
          resolve({ status: res.statusCode || 500, data, raw });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Module 39: System Integrations, External Services & API Management', () => {
  const adminCtx: AuthorizationContext = {
    userId: 'usr_madox_admin',
    partyId: 'pty_madox_admin',
    roles: ['MADOX_ADMIN'],
    organizationId: 'ORG-MADOX-HQ'
  };

  const financierCtx: AuthorizationContext = {
    userId: 'usr_financier_01',
    partyId: 'pty_financier_01',
    roles: ['FINANCIER'],
    organizationId: 'ORG-MADOX-HQ'
  };

  const farmerCtx: AuthorizationContext = {
    userId: 'usr_farmer_01',
    partyId: 'pty_farmer_01',
    roles: ['FARMER']
  };

  it('1. maintains a complete integration registry distinguishing implemented, hermetic sandbox, and prepared adapters', () => {
    const repo = new MatipRepository();
    const service = new SystemIntegrationsService(repo);

    const all = service.listIntegrations(adminCtx);
    assert.equal(all.length, 8);

    const codes = all.map(i => i.integrationCode);
    assert.ok(codes.includes('SUDO_AFRICA'));
    assert.ok(codes.includes('MADOX_SANDBOX'));
    assert.ok(codes.includes('MADOX_SMTP_GATEWAY'));
    assert.ok(codes.includes('MADOX_SMS_GATEWAY'));
    assert.ok(codes.includes('NIMC_CAC_IDENTITY'));
    assert.ok(codes.includes('MADOX_DOCUMENT_VAULT'));
    assert.ok(codes.includes('MADOX_GEOSPATIAL_ENGINE'));
    assert.ok(codes.includes('AFEX_COMMODITY_FEED'));

    const sudo = service.getIntegrationByCode(adminCtx, 'SUDO_AFRICA');
    assert.equal(sudo.implementationState, 'IMPLEMENTED_TESTED');
    assert.equal(sudo.adapterClassName, 'SudoAfricaPaymentAdapter');
    assert.equal(sudo.fallbackIntegrationCode, 'MADOX_SANDBOX');

    const sandbox = service.getIntegrationByCode(adminCtx, 'MADOX_SANDBOX');
    assert.equal(sandbox.implementationState, 'HERMETIC_SANDBOX');
    assert.equal(sandbox.operationalStatus, 'SANDBOX_ONLY');

    const kyc = service.getIntegrationByCode(adminCtx, 'NIMC_CAC_IDENTITY');
    assert.equal(kyc.implementationState, 'PREPARED_AWAITING_CREDENTIALS');
    assert.equal(kyc.operationalStatus, 'AWAITING_CREDENTIALS');
  });

  it('2. enforces RBAC permissions, SSRF endpoint validation, and blocks raw secrets in configuration updates', () => {
    const repo = new MatipRepository();
    const service = new SystemIntegrationsService(repo);

    // Farmer cannot read or manage integrations
    assert.throws(() => service.listIntegrations(farmerCtx), /FORBIDDEN/);
    assert.throws(
      () =>
        service.setIntegrationActivation(farmerCtx, {
          integrationCode: 'SUDO_AFRICA',
          isEnabled: false,
          changeReason: 'Unauthorized attempt'
        }),
      /FORBIDDEN/
    );

    // Financier has read-only visibility but cannot mutate configuration
    const financierList = service.listIntegrations(financierCtx);
    assert.equal(financierList.length, 8);
    assert.throws(
      () =>
        service.updateIntegrationConfig(financierCtx, {
          integrationCode: 'SUDO_AFRICA',
          timeoutMs: 12000,
          changeReason: 'Financier attempting config mutation'
        }),
      /FORBIDDEN/
    );

    // SSRF Protection: reject loopback, metadata IP, RFC1918 private IPs, non-HTTPS, and untrusted hosts
    const loopbackCheck = service.validateOutboundEndpointUrl('https://127.0.0.1/admin', ['127.0.0.1']);
    assert.equal(loopbackCheck.valid, false);
    assert.match(loopbackCheck.reason || '', /SSRF Protection/);

    const metadataCheck = service.validateOutboundEndpointUrl(
      'https://169.254.169.254/latest/meta-data/',
      ['169.254.169.254']
    );
    assert.equal(metadataCheck.valid, false);
    assert.match(metadataCheck.reason || '', /SSRF Protection/);

    const privateIpCheck = service.validateOutboundEndpointUrl('https://10.0.0.42/internal', ['10.0.0.42']);
    assert.equal(privateIpCheck.valid, false);

    const httpProtocolCheck = service.validateOutboundEndpointUrl('http://api.sudo.africa/v1', ['api.sudo.africa']);
    assert.equal(httpProtocolCheck.valid, false);
    assert.match(httpProtocolCheck.reason || '', /Disallowed URL protocol/);

    const untrustedHostCheck = service.validateOutboundEndpointUrl('https://evil.attacker.com/steal', [
      'api.sudo.africa',
      'api.sandbox.sudo.cards'
    ]);
    assert.equal(untrustedHostCheck.valid, false);
    assert.match(untrustedHostCheck.reason || '', /Untrusted destination host/);

    // Block storing raw secret keys in nonSecretConfig
    assert.throws(
      () =>
        service.updateIntegrationConfig(adminCtx, {
          integrationCode: 'SUDO_AFRICA',
          nonSecretConfig: {
            apiKey: 'sudo_live_sec_raw_secret_leak'
          },
          changeReason: 'Attempting to store raw apiKey in config'
        }),
      /SECURITY_VIOLATION/
    );

    // Block enabling allowNonIdempotentRetries on a PAYMENT_GATEWAY
    assert.throws(
      () =>
        service.updateIntegrationConfig(adminCtx, {
          integrationCode: 'SUDO_AFRICA',
          retryPolicy: { allowNonIdempotentRetries: true },
          changeReason: 'Attempting unsafe payment retries'
        }),
      /SECURITY_VIOLATION/
    );
  });

  it('3. handles missing production credentials safely, redacts secrets in logs/errors, and records secret rotation', async () => {
    const repo = new MatipRepository();
    const service = new SystemIntegrationsService(repo);

    // Switch NIMC_CAC_IDENTITY to PRODUCTION while KYC_PROVIDER_API_KEY is not set
    service.updateIntegrationConfig(adminCtx, {
      integrationCode: 'NIMC_CAC_IDENTITY',
      environment: 'PRODUCTION',
      changeReason: 'Switch KYC bridge to production mode to test missing credential guard'
    });

    const credCheck = service.inspectCredentials(adminCtx, 'NIMC_CAC_IDENTITY');
    assert.equal(credCheck.allRequiredConfigured, false);
    assert.equal(credCheck.secretReferences[0].statusLabel, 'MISSING');

    // Outbound call in PRODUCTION with missing required credential fails safely with AUTHENTICATION_ISSUE
    const failedProdCall = await service.executeOutboundRequest(adminCtx, {
      integrationCode: 'NIMC_CAC_IDENTITY',
      operationName: 'VERIFY_FARMER_NIN',
      method: 'POST',
      endpointPath: '/v1/nin/verify',
      headers: {
        Authorization: 'Bearer sudo_live_sec_super_secret_token_999'
      },
      body: {
        nin: '12345678901',
        apiKey: 'sk_live_secret_body_key'
      }
    });
    assert.equal(failedProdCall.succeeded, false);
    assert.equal(failedProdCall.errorCategory, 'AUTHENTICATION_ISSUE');

    // Verify call log redacted sensitive fields and never stored raw secret strings
    const logs = service.listCallLogs(adminCtx, { integrationCode: 'NIMC_CAC_IDENTITY' });
    assert.equal(logs.length, 1);
    const serializedLog = JSON.stringify(logs[0]);
    assert.ok(!serializedLog.includes('sudo_live_sec_super_secret_token_999'));
    assert.ok(!serializedLog.includes('sk_live_secret_body_key'));
    assert.ok(logs[0].redactedFields.includes('Authorization'));

    // Record secret rotation and mark credential configured
    const rotated = service.recordSecretRotation(adminCtx, {
      integrationCode: 'NIMC_CAC_IDENTITY',
      envVarName: 'KYC_PROVIDER_API_KEY',
      rotationReason: 'Provisioned production NIMC KYC API key in vault',
      markConfigured: true
    });
    assert.equal(rotated.secretReferences[0].rotationVersion, 2);
    assert.equal(rotated.secretReferences[0].statusLabel, 'CONFIGURED');
    assert.equal(rotated.operationalStatus, 'ACTIVE');
  });

  it('4. executes outbound requests with timeout, bounded retry/backoff, and prevents duplicate financial retries without idempotencyKey', async () => {
    const repo = new MatipRepository();
    const service = new SystemIntegrationsService(repo);

    // Case A: Transient 503 followed by 200 OK on an idempotent request -> succeeds on attempt 2
    let transientCalls = 0;
    const retryRes = await service.executeOutboundRequest<{ status: string }>(
      adminCtx,
      {
        integrationCode: 'SUDO_AFRICA',
        operationName: 'QUERY_TRANSFER_STATUS',
        method: 'GET',
        endpointPath: '/accounts/transfers/status',
        isIdempotent: true
      },
      async () => {
        transientCalls += 1;
        if (transientCalls < 2) {
          return { statusCode: 503, body: { error: 'Service temporarily unavailable' } };
        }
        return { statusCode: 200, body: { status: 'COMPLETED' } };
      }
    );
    assert.equal(retryRes.succeeded, true);
    assert.equal(retryRes.attemptCount, 2);
    assert.equal(retryRes.data?.status, 'COMPLETED');

    // Case B: Non-idempotent financial operation (isFinancialOperation: true, no idempotencyKey)
    // MUST NOT retry on 503/timeout to prevent duplicate payout/charge!
    let unsafeFinancialAttempts = 0;
    const nonIdempotentFinRes = await service.executeOutboundRequest(
      adminCtx,
      {
        integrationCode: 'SUDO_AFRICA',
        operationName: 'INITIATE_UNSAFE_PAYOUT',
        method: 'POST',
        endpointPath: '/accounts/transfer',
        isFinancialOperation: true
        // No idempotencyKey provided!
      },
      async () => {
        unsafeFinancialAttempts += 1;
        return { statusCode: 503, body: { error: 'Upstream gateway timeout' } };
      }
    );
    assert.equal(nonIdempotentFinRes.succeeded, false);
    assert.equal(unsafeFinancialAttempts, 1, 'Financial operation without idempotencyKey must NEVER retry');

    // Case C: Idempotent financial operation WITH idempotencyKey retries safely and caches response
    let safeFinancialAttempts = 0;
    const idempotentFinRes1 = await service.executeOutboundRequest<{ transferId: string }>(
      adminCtx,
      {
        integrationCode: 'SUDO_AFRICA',
        operationName: 'INITIATE_SAFE_PAYOUT',
        method: 'POST',
        endpointPath: '/accounts/transfer',
        isFinancialOperation: true,
        idempotencyKey: 'idem_payout_kano_001'
      },
      async () => {
        safeFinancialAttempts += 1;
        if (safeFinancialAttempts === 1) {
          return { statusCode: 503, body: { error: 'Temporary network blip' } };
        }
        return { statusCode: 200, body: { transferId: 'sudo_trf_889900' } };
      }
    );
    assert.equal(idempotentFinRes1.succeeded, true);
    assert.equal(safeFinancialAttempts, 2);
    assert.equal(idempotentFinRes1.data?.transferId, 'sudo_trf_889900');

    // Repeating with the same idempotencyKey returns cached response without invoking transport again
    const idempotentFinRes2 = await service.executeOutboundRequest<{ transferId: string }>(
      adminCtx,
      {
        integrationCode: 'SUDO_AFRICA',
        operationName: 'INITIATE_SAFE_PAYOUT',
        method: 'POST',
        endpointPath: '/accounts/transfer',
        isFinancialOperation: true,
        idempotencyKey: 'idem_payout_kano_001'
      },
      async () => {
        safeFinancialAttempts += 1;
        return { statusCode: 200, body: { transferId: 'should_not_be_called' } };
      }
    );
    assert.equal(idempotentFinRes2.succeeded, true);
    assert.equal(idempotentFinRes2.data?.transferId, 'sudo_trf_889900');
    assert.equal(safeFinancialAttempts, 2, 'Second call with same idempotencyKey must use idempotent cache');

    // Case D: Explicit timeout enforcement
    const timeoutRes = await service.executeOutboundRequest(
      adminCtx,
      {
        integrationCode: 'MADOX_GEOSPATIAL_ENGINE',
        operationName: 'SLOW_SATELLITE_TILE_QUERY',
        method: 'POST',
        endpointPath: '/v1/tiles/analyze',
        timeoutMs: 30,
        isIdempotent: false
      },
      async () => {
        await new Promise(resolve => setTimeout(resolve, 120));
        return { statusCode: 200, body: { ok: true } };
      }
    );
    assert.equal(timeoutRes.succeeded, false);
    assert.equal(timeoutRes.errorCategory, 'TIMEOUT');
    assert.equal(timeoutRes.statusCode, 504);

    // Case E: Malformed JSON response handling
    const malformedRes = await service.executeOutboundRequest(
      adminCtx,
      {
        integrationCode: 'AFEX_COMMODITY_FEED',
        operationName: 'FETCH_CORRUPTED_TICKER',
        method: 'GET',
        endpointPath: '/v1/prices'
      },
      async () => ({
        statusCode: 200,
        body: '{not_valid_json:::'
      })
    );
    assert.equal(malformedRes.succeeded, false);
    assert.equal(malformedRes.errorCategory, 'MALFORMED_RESPONSE');
  });

  it('5. transitions degraded integrations after consecutive failures, emits deduplicated admin alerts, and recovers on success', async () => {
    const repo = new MatipRepository();
    const notificationService = new NotificationCommunicationService(repo);
    const service = new SystemIntegrationsService(repo, { notificationService });

    // Trigger 3 consecutive failures on MADOX_SMTP_GATEWAY
    for (let i = 0; i < 3; i++) {
      await service.executeOutboundRequest(
        adminCtx,
        {
          integrationCode: 'MADOX_SMTP_GATEWAY',
          operationName: 'SEND_EMAIL_FAIL_TEST',
          method: 'POST',
          endpointPath: '/v1/send',
          isIdempotent: false
        },
        async () => ({ statusCode: 503, body: { error: 'Upstream SMTP relay down' } })
      );
    }

    const degradedEntry = service.getIntegrationByCode(adminCtx, 'MADOX_SMTP_GATEWAY');
    assert.equal(degradedEntry.operationalStatus, 'DEGRADED');
    assert.equal(degradedEntry.healthMetrics.consecutiveFailures, 3);

    // Subsequent successful call recovers the adapter back from DEGRADED
    const recoveryRes = await service.executeOutboundRequest(
      adminCtx,
      {
        integrationCode: 'MADOX_SMTP_GATEWAY',
        operationName: 'SEND_EMAIL_RECOVERY',
        method: 'POST',
        endpointPath: '/v1/send',
        isIdempotent: false
      },
      async () => ({ statusCode: 200, body: { messageId: 'msg_recovered_01' } })
    );
    assert.equal(recoveryRes.succeeded, true);

    const recoveredEntry = service.getIntegrationByCode(adminCtx, 'MADOX_SMTP_GATEWAY');
    assert.equal(recoveredEntry.operationalStatus, 'SANDBOX_ONLY');
    assert.equal(recoveredEntry.healthMetrics.consecutiveFailures, 0);
  });

  it('6. verifies inbound webhook HMAC signatures, blocks timestamp replay attacks, and ignores duplicate eventIds idempotently', async () => {
    const repo = new MatipRepository();
    const configService = new SystemConfigurationService(repo);
    const testSecret = 'system_integrations_test_webhook_secret_2026';
    const registry = new PaymentProviderRegistry();
    registry.registerAdapter(new SudoAfricaPaymentAdapter({ webhookSecret: testSecret }));
    const paymentService = new PaymentService(repo, registry);
    const service = new SystemIntegrationsService(repo, { configService, paymentService });

    const previousSudoWebhookSecret = process.env.SUDO_WEBHOOK_SECRET;

    const nowSec = Math.floor(Date.now() / 1000);
    const payloadObj = {
      eventId: 'evt_sudo_webhook_test_001',
      eventType: 'payment.succeeded',
      paymentReference: 'PAY-20261001-ORD1-001',
      amount: 9375000,
      currency: 'NGN'
    };
    const rawBody = JSON.stringify(payloadObj);

    try {
      // 0. Missing signing secret must fail closed (no predictable default secret)
      delete process.env.SUDO_WEBHOOK_SECRET;
      assert.throws(
        () => service.computeWebhookHmacSignature('SUDO_AFRICA', rawBody, nowSec),
        /not configured/
      );
      const unconfiguredRes = await service.verifyAndProcessWebhook({
        integrationCode: 'SUDO_AFRICA',
        rawBody,
        signatureHeader: 'invalid_hmac_signature_deadbeef',
        timestampHeader: nowSec
      });
      assert.equal(unconfiguredRes.processed, false);
      assert.equal(unconfiguredRes.statusCode, 503);
      assert.equal(unconfiguredRes.errorCategory, 'CONFIGURATION_ERROR');

      // Configure explicit test secret (both SystemIntegrations and PaymentService adapter use it)
      process.env.SUDO_WEBHOOK_SECRET = testSecret;

      // 1. Invalid signature -> rejected with 401 WEBHOOK_SIGNATURE_INVALID
      const badSigRes = await service.verifyAndProcessWebhook({
        integrationCode: 'SUDO_AFRICA',
        rawBody,
        signatureHeader: 'invalid_hmac_signature_deadbeef',
        timestampHeader: nowSec
      });
      assert.equal(badSigRes.processed, false);
      assert.equal(badSigRes.statusCode, 401);
      assert.equal(badSigRes.errorCategory, 'WEBHOOK_SIGNATURE_INVALID');

      // 2. Stale timestamp outside 300s replay window -> rejected with 401 WEBHOOK_REPLAY_DETECTED
      const staleTimestamp = nowSec - 900; // 15 minutes old
      const staleSig = service.computeWebhookHmacSignature('SUDO_AFRICA', rawBody, staleTimestamp);
      const replayRes = await service.verifyAndProcessWebhook({
        integrationCode: 'SUDO_AFRICA',
        rawBody,
        signatureHeader: staleSig,
        timestampHeader: staleTimestamp
      });
      assert.equal(replayRes.processed, false);
      assert.equal(replayRes.statusCode, 401);
      assert.equal(replayRes.errorCategory, 'WEBHOOK_REPLAY_DETECTED');

      // 3. Valid signature + fresh timestamp -> processed once
      const validSig = service.computeWebhookHmacSignature('SUDO_AFRICA', rawBody, nowSec);
      const validRes = await service.verifyAndProcessWebhook({
        integrationCode: 'SUDO_AFRICA',
        rawBody,
        signatureHeader: validSig,
        timestampHeader: nowSec
      });
      assert.equal(validRes.processed, true);
      assert.equal(validRes.isDuplicate, false);
      assert.equal(validRes.statusCode, 200);

      // 4. Re-sending the exact same eventId -> safely ignored as duplicate (idempotent)
      const duplicateRes = await service.verifyAndProcessWebhook({
        integrationCode: 'SUDO_AFRICA',
        rawBody,
        signatureHeader: validSig,
        timestampHeader: nowSec
      });
      assert.equal(duplicateRes.processed, true);
      assert.equal(duplicateRes.isDuplicate, true);
      assert.equal(duplicateRes.statusCode, 200);

      const sudoAfter = service.getIntegrationByCode(adminCtx, 'SUDO_AFRICA');
      assert.equal(sudoAfter.healthMetrics.webhooksDuplicateIgnored, 1);
    } finally {
      if (previousSudoWebhookSecret === undefined) {
        delete process.env.SUDO_WEBHOOK_SECRET;
      } else {
        process.env.SUDO_WEBHOOK_SECRET = previousSudoWebhookSecret;
      }
    }
  });

  it('7. protects shared payment gateway availability and serves Module 39 UI (/admin/integrations) and REST APIs over HTTP', async () => {
    const repo = new MatipRepository();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 3600_000).toISOString();

    repo.saveParty({
      partyId: 'pty_admin_39',
      partyType: 'PERSON',
      displayName: 'Chinedu Eze (Platform Admin)',
      roles: ['MADOX_ADMIN'],
      status: 'ACTIVE',
      createdAt: now.toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_admin_39',
      partyId: 'pty_admin_39',
      email: 'admin.integrations@madox.ng',
      phone: '+2348099887711',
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
    const adminToken = 'tok_admin_39_http';
    repo.saveSession({
      sessionId: 'ses_admin_39',
      userId: 'usr_admin_39',
      partyId: 'pty_admin_39',
      roles: ['MADOX_ADMIN'],
      token: adminToken,
      createdAt: now.toISOString(),
      expiresAt,
      isRevoked: false
    } as any);
    const adminCookie = `matip_session=${adminToken}`;

    repo.saveParty({
      partyId: 'pty_farmer_39',
      partyType: 'PERSON',
      displayName: 'Bello Danjuma (Farmer)',
      roles: ['FARMER'],
      status: 'ACTIVE',
      createdAt: now.toISOString()
    } as any);
    repo.saveUser({
      userId: 'usr_farmer_39',
      partyId: 'pty_farmer_39',
      email: 'farmer.integrations@madox.ng',
      phone: '+2348099887712',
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
    const farmerToken = 'tok_farmer_39_http';
    repo.saveSession({
      sessionId: 'ses_farmer_39',
      userId: 'usr_farmer_39',
      partyId: 'pty_farmer_39',
      roles: ['FARMER'],
      token: farmerToken,
      createdAt: now.toISOString(),
      expiresAt,
      isRevoked: false
    } as any);
    const farmerCookie = `matip_session=${farmerToken}`;

    const server = createServer(repo, 'pty_treasury');
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as any).port;

    try {
      // 1. Admin loads GET /admin/integrations HTML workspace
      const uiRes = await requestHttp(
        port,
        'GET',
        '/admin/integrations',
        undefined,
        adminCookie,
        undefined,
        'text/html'
      );
      assert.equal(uiRes.status, 200);
      assert.ok(uiRes.raw.includes('System Integrations, External Services &amp; API Management'));
      assert.ok(uiRes.raw.includes('SudoAfricaPaymentAdapter'));
      assert.ok(uiRes.raw.includes('[REDACTED_ENV_SECRET]') || uiRes.raw.includes('SUDO_AFRICA'));

      // 2. Farmer is denied access to GET /admin/integrations (403)
      const farmerUiRes = await requestHttp(
        port,
        'GET',
        '/admin/integrations',
        undefined,
        farmerCookie,
        undefined,
        'text/html'
      );
      assert.equal(farmerUiRes.status, 403);

      // 3. GET /api/v1/integrations returns registry and summary
      const listRes = await requestHttp(port, 'GET', '/api/v1/integrations', undefined, adminCookie);
      assert.equal(listRes.status, 200);
      assert.equal(listRes.data.count, 8);
      assert.equal(listRes.data.summary.totalIntegrations, 8);

      // 4. POST /api/v1/integrations/SUDO_AFRICA/test-connectivity runs safe diagnostic probe
      const pingRes = await requestHttp(
        port,
        'POST',
        '/api/v1/integrations/SUDO_AFRICA/test-connectivity',
        {},
        adminCookie
      );
      assert.equal(pingRes.status, 200);
      assert.equal(pingRes.data.result.passed, true);
      assert.equal(pingRes.data.result.checks.endpointAllowedBySsrfPolicy, true);

      // 5. Disable SUDO_AFRICA while MADOX_SANDBOX remains active -> succeeds and syncs ProviderConfig
      const disableSudoRes = await requestHttp(
        port,
        'POST',
        '/api/v1/integrations/SUDO_AFRICA/activation',
        {
          isEnabled: false,
          changeReason: 'Temporarily pause Sudo Africa during scheduled maintenance window'
        },
        adminCookie
      );
      assert.equal(disableSudoRes.status, 200);
      assert.equal(disableSudoRes.data.integration.operationalStatus, 'DISABLED');
      assert.equal(repo.getProviderConfig('SUDO_AFRICA')?.isActive, false);

      // 6. Attempting to also disable MADOX_SANDBOX (the last active PAYMENT_GATEWAY) is rejected with 409 CONFLICT
      const disableLastPaymentRes = await requestHttp(
        port,
        'POST',
        '/api/v1/integrations/MADOX_SANDBOX/activation',
        {
          isEnabled: false,
          changeReason: 'Attempting to disable the last active payment gateway'
        },
        adminCookie
      );
      assert.equal(disableLastPaymentRes.status, 409);
      assert.match(disableLastPaymentRes.data.error, /CONFLICT/);

      // 7. Re-enable SUDO_AFRICA
      const enableSudoRes = await requestHttp(
        port,
        'POST',
        '/api/v1/integrations/SUDO_AFRICA/activation',
        {
          isEnabled: true,
          changeReason: 'Restore Sudo Africa after maintenance window'
        },
        adminCookie
      );
      assert.equal(enableSudoRes.status, 200);
      assert.equal(enableSudoRes.data.integration.isEnabled, true);
      assert.equal(repo.getProviderConfig('SUDO_AFRICA')?.isActive, true);

      // 8. Verify governance history and cryptographic audit chain integrity
      const historyRes = await requestHttp(
        port,
        'GET',
        '/api/v1/integrations/history?integrationCode=SUDO_AFRICA',
        undefined,
        adminCookie
      );
      assert.equal(historyRes.status, 200);
      assert.ok(historyRes.data.count >= 2);

      const integrity = repo.verifyAuditJournalDetailed();
      assert.equal(integrity.valid, true);
    } finally {
      await new Promise<void>(resolve => server.close(() => resolve()));
    }
  });
});
