/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 27 — Madox Payment Architecture Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Authoritative, provider-independent payment orchestration layer:
 * Intent Creation -> Server-Side Order Amount Validation -> Provider Adapter Execution
 * -> Cryptographic HMAC Webhook Ingestion & Idempotency -> Server-Side Verification
 * -> Atomic Order Payment Synchronization -> Wallet Funding -> Refund Lifecycle
 * -> Automated Reconciliation Exceptions & Audit Trail.
 */

import { randomUUID } from 'node:crypto';
import type { MatipRepository } from '../database/in-memory-store.ts';
import { AuthorizationService } from './authorization-service.ts';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import { PaymentProviderRegistry } from './payment-provider-adapter.ts';
import type { AuthContext } from '../types/auth-profile-dashboard.ts';
import type { ActionCode, ResourceCode } from '../types/authorization.ts';
import type {
  PaymentIntent,
  PaymentTransaction,
  PaymentRefund,
  InboundWebhook,
  PaymentReconciliationRecord,
  ProviderConfig,
  ProviderHealth,
  PaymentDashboardData,
  PaymentMethodType,
  PaymentPurpose,
  PaymentStatus,
  PaymentIntentStatus,
  RefundStatus,
  PaymentDiscrepancyType
} from '../types/payment.ts';
import type { Order, Wallet, WalletLedgerEntry } from '../types/entities.ts';

export interface CreatePaymentIntentInput {
  orderId?: string;
  payerPartyId?: string;
  buyerPartyId?: string;
  amount: number;
  currency?: string;
  purpose?: PaymentPurpose;
  paymentPurpose?: PaymentPurpose;
  paymentMethodType?: PaymentMethodType;
  provider?: string;
  idempotencyKey?: string;
  customerEmail?: string;
  customerPhone?: string;
  customerName?: string;
  metadata?: Record<string, unknown>;
}

export interface InitializePaymentInput {
  intentId: string;
  callbackUrl?: string;
  returnUrl?: string;
  paymentMethodType?: PaymentMethodType;
  paymentMethod?: PaymentMethodType;
}

export interface ProcessRefundInput {
  transactionId: string;
  amount: number;
  reason?: string;
  idempotencyKey?: string;
  metadata?: Record<string, unknown>;
}

export interface ResolveReconciliationInput {
  reconciliationId: string;
  status: 'RESOLVED' | 'WAIVED' | 'INVESTIGATING';
  resolutionNotes: string;
}

export class PaymentService {
  private repository: MatipRepository;
  private providerRegistry: PaymentProviderRegistry;
  private authService: AuthorizationService;

  constructor(repository: MatipRepository, providerRegistry?: PaymentProviderRegistry) {
    this.repository = repository;
    this.providerRegistry = providerRegistry || PaymentProviderRegistry.getInstance();
    this.authService = new AuthorizationService(repository);
  }

  private checkPermission(
    auth: AuthContext | undefined,
    action: ActionCode,
    resource: ResourceCode = 'payments',
    targetPartyId?: string
  ): void {
    if (!auth || !auth.user) {
      throw new Error('Access Denied: Authentication required for payment operations.');
    }
    const effectiveTargetPartyId = targetPartyId || auth.user.partyId;
    const effectiveOrgId = auth.organization?.organizationId || (auth as any).activeOrganizationId || (auth.user as any).organizationId;
    this.authService.enforce(
      {
        userId: auth.user.userId,
        partyId: auth.user.partyId,
        roles: auth.roles,
        organizationId: effectiveOrgId
      },
      action,
      resource,
      {
        targetPartyId: effectiveTargetPartyId,
        targetOrganizationId: effectiveOrgId
      }
    );
  }

  // ============================================================
  // 1. PAYMENT INTENT CREATION & VALIDATION
  // ============================================================

  public async createPaymentIntent(
    input: CreatePaymentIntentInput,
    auth?: AuthContext
  ): Promise<PaymentIntent> {
    const payerId = input.payerPartyId || input.buyerPartyId || (auth ? auth.user.partyId : '');
    const purpose: PaymentPurpose =
      input.purpose ||
      input.paymentPurpose ||
      (input.orderId ? 'MARKETPLACE_ORDER' : 'WALLET_FUNDING');

    const isSelfWalletFunding =
      (purpose === 'WALLET_FUNDING' || (purpose as string) === 'WALLET_TOPUP') &&
      auth &&
      (
        payerId === auth.user.partyId ||
        payerId === (auth as any).activeOrganizationId ||
        payerId === auth.organization?.organizationId ||
        payerId === auth.organization?.partyId ||
        payerId === (auth.user as any).organizationId
      );

    this.checkPermission(auth, isSelfWalletFunding ? 'read' : 'create', 'payments', payerId);

    // 1. Idempotency Check
    if (input.idempotencyKey) {
      const existing = this.repository.getPaymentIntentByIdempotencyKey(input.idempotencyKey);
      if (existing) {
        return existing;
      }
    }

    let authoritativeAmount = input.amount;
    let authoritativeCurrency = input.currency || 'NGN';
    let targetOrder: Order | undefined;

    // 2. Authoritative Order Validation & Anti-Tampering Check
    if (input.orderId) {
      targetOrder = this.repository.getOrder(input.orderId);
      if (!targetOrder) {
        throw new Error(`Order '${input.orderId}' not found.`);
      }
      if (targetOrder.paymentStatus === 'PAID') {
        throw new Error(`Order '${input.orderId}' is already fully paid.`);
      }
      if (targetOrder.status === 'CANCELLED') {
        throw new Error(`Cannot initiate payment for cancelled order '${input.orderId}'.`);
      }

      // Check amount tampering: Never trust client amount against order total
      if (Math.abs(input.amount - targetOrder.totalOrderValue) > 0.01) {
        throw new Error(
          `Payment amount mismatch! Client provided ${input.amount} ${input.currency || 'NGN'}, but authoritative order total is ${targetOrder.totalOrderValue} ${targetOrder.currency}.`
        );
      }
      authoritativeAmount = targetOrder.totalOrderValue;
      authoritativeCurrency = targetOrder.currency;
    } else if (purpose === 'WALLET_FUNDING' || (purpose as string) === 'WALLET_TOPUP') {
      if (!payerId) {
        throw new Error('payerPartyId is required for wallet funding.');
      }
      if (input.amount <= 0) {
        throw new Error('Payment amount must be greater than zero.');
      }
    }

    // 3. Provider Resolution — prefer explicit provider, else platform-configured preferred provider.
    const configuredPreferredProvider = this.repository.getEffectiveConfigValue<string>(
      'integrations.preferred_payment_provider',
      {
        organizationId: targetOrder?.organizationId,
        projectId: targetOrder?.projectId
      },
      this.providerRegistry.getDefaultProviderName()
    );
    const providerCode = input.provider || configuredPreferredProvider || this.providerRegistry.getDefaultProviderName();
    const adapter = this.providerRegistry.getAdapter(providerCode);

    // 4. Reference Generation
    const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
    const shortRef = Math.random().toString(36).substring(2, 7).toUpperCase();
    const paymentReference = `PAY-${timestamp}-${shortRef}`;

    // 5. Provider Intent Creation Call
    const providerResult = await adapter.createIntent({
      amount: authoritativeAmount,
      currency: authoritativeCurrency,
      reference: paymentReference,
      payerPartyId: payerId,
      payerEmail: input.customerEmail || (auth ? auth.user.email : undefined),
      payerName: input.customerName || (auth ? auth.user.fullName : undefined),
      description: targetOrder ? `Payment for order ${targetOrder.orderNumber}` : 'Wallet funding',
      metadata: input.metadata
    });

    const now = new Date();
    const expiresAt = providerResult.expiresAt || new Date(now.getTime() + 60 * 60 * 1000).toISOString();

    const intent: PaymentIntent = {
      intentId: `pi_${randomUUID()}`,
      intentReference: paymentReference,
      orderId: input.orderId,
      payerPartyId: payerId,
      payerEmail: input.customerEmail || (auth ? auth.user.email : undefined),
      payerName: input.customerName || (auth ? auth.user.fullName : undefined),
      amount: authoritativeAmount,
      currency: authoritativeCurrency,
      purpose,
      status: 'CREATED',
      idempotencyKey: input.idempotencyKey || `idem_${randomUUID()}`,
      selectedProvider: providerCode,
      providerReference: providerResult.providerReference,
      providerClientSecret: providerResult.providerClientSecret,
      checkoutUrl: providerResult.checkoutUrl,
      paymentMethodType: input.paymentMethodType || 'BANK_TRANSFER',
      feeAmount: providerResult.feeEstimate,
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      metadata: {
        ...input.metadata,
        customerPhone: input.customerPhone,
        orderNumber: targetOrder?.orderNumber,
        paymentReference // alias for backwards compatibility
      }
    };

    // Attach paymentReference as property alias
    (intent as any).paymentReference = paymentReference;
    (intent as any).buyerPartyId = payerId;
    (intent as any).paymentPurpose = purpose;

    return this.repository.savePaymentIntent(intent);
  }

  // ============================================================
  // 2. PAYMENT INITIALIZATION (CHECKOUT HANDSHAKE)
  // ============================================================

  public async initializePayment(
    input: InitializePaymentInput,
    auth?: AuthContext
  ): Promise<{
    intent: PaymentIntent;
    authorizationUrl?: string;
    checkoutUrl?: string;
    accessCode?: string;
    actionRequired?: any;
    virtualAccountDetails?: {
      bankName: string;
      accountNumber: string;
      accountName: string;
      expiresAt?: string;
    };
    ussdCode?: string;
    transferInstructions?: {
      bankName: string;
      accountNumber: string;
      routingCode?: string;
      narration: string;
    };
  }> {
    const intent = this.repository.getPaymentIntent(input.intentId);
    if (!intent) {
      throw new Error(`PaymentIntent '${input.intentId}' not found.`);
    }

    const isSelfWalletFunding =
      (intent.purpose === 'WALLET_FUNDING' || (intent.purpose as string) === 'WALLET_TOPUP') &&
      auth &&
      (intent.payerPartyId === auth.user.partyId || intent.payerPartyId === auth.activeOrganizationId);

    this.checkPermission(auth, isSelfWalletFunding ? 'read' : 'create', 'payments', intent.payerPartyId);

    if (intent.status === 'SUCCEEDED') {
      throw new Error(`PaymentIntent '${input.intentId}' is already completed.`);
    }
    if (intent.status === 'CANCELLED' || intent.status === 'EXPIRED') {
      throw new Error(`PaymentIntent '${input.intentId}' is ${intent.status} and cannot be processed.`);
    }

    const method: PaymentMethodType = input.paymentMethod || input.paymentMethodType || intent.paymentMethodType || 'BANK_TRANSFER';
    const adapter = this.providerRegistry.getAdapter(intent.selectedProvider);

    const initResult = await adapter.initializePayment({
      intent,
      paymentMethod: method,
      returnUrl: input.callbackUrl || input.returnUrl
    });

    // Advance intent status to REQUIRES_ACTION
    intent.status = 'REQUIRES_ACTION';
    intent.paymentMethodType = method;
    if (initResult.providerReference) {
      intent.providerReference = initResult.providerReference;
    }
    intent.updatedAt = new Date().toISOString();
    this.repository.savePaymentIntent(intent);

    let virtualAccountDetails: any = undefined;
    let transferInstructions: any = undefined;
    let ussdCode: string | undefined = undefined;
    let authorizationUrl: string | undefined = undefined;

    if (initResult.actionRequired) {
      const ar = initResult.actionRequired;
      if (ar.transferDetails) {
        virtualAccountDetails = ar.transferDetails;
        transferInstructions = {
          bankName: ar.transferDetails.bankName,
          accountNumber: ar.transferDetails.accountNumber,
          narration: `REF:${intent.intentReference}`
        };
      }
      if (ar.ussdCode) {
        ussdCode = ar.ussdCode;
      }
      if (ar.redirectUrl) {
        authorizationUrl = ar.redirectUrl;
      }
    }

    return {
      intent,
      actionRequired: initResult.actionRequired,
      authorizationUrl: authorizationUrl || intent.checkoutUrl,
      checkoutUrl: intent.checkoutUrl,
      virtualAccountDetails,
      transferInstructions,
      ussdCode
    };
  }

  // ============================================================
  // 3. PAYMENT VERIFICATION & ORDER SYNCHRONIZATION
  // ============================================================

  public async verifyPayment(
    reference: string,
    auth?: AuthContext
  ): Promise<{
    transaction: PaymentTransaction;
    intent: PaymentIntent;
    order?: Order;
    reconciliation?: PaymentReconciliationRecord;
  }> {
    return this.verifyPaymentInternal(reference, auth, false);
  }

  /**
   * Internal verification engine. User-facing calls always enforce authentication and
   * party ownership; only the HMAC-verified provider webhook path may set
   * `systemVerifiedWebhook = true`.
   */
  private async verifyPaymentInternal(
    reference: string,
    auth: AuthContext | undefined,
    systemVerifiedWebhook: boolean
  ): Promise<{
    transaction: PaymentTransaction;
    intent: PaymentIntent;
    order?: Order;
    reconciliation?: PaymentReconciliationRecord;
  }> {
    let intent = this.repository.getPaymentIntentByReference(reference);
    if (!intent) {
      // Try by providerReference
      const allIntents = this.repository.listPaymentIntents();
      intent = allIntents.find(i => i.providerReference === reference || (i as any).paymentReference === reference);
    }
    if (!intent) {
      throw new Error(`Payment intent with reference '${reference}' not found.`);
    }

    if (!systemVerifiedWebhook) {
      const isSelfWalletFunding =
        (intent.purpose === 'WALLET_FUNDING' || (intent as any).paymentPurpose === 'WALLET_FUNDING') &&
        auth &&
        (
          intent.payerPartyId === auth.user.partyId ||
          intent.payerPartyId === (auth as any).activeOrganizationId ||
          intent.payerPartyId === auth.organization?.organizationId ||
          intent.payerPartyId === auth.organization?.partyId ||
          intent.payerPartyId === (auth.user as any).organizationId
        );

      if (!isSelfWalletFunding) {
        this.checkPermission(auth, 'read', 'payments', intent.payerPartyId);
      }

      // Party isolation: Non-admin users can only verify payments for themselves or their own organization
      if (auth && !auth.roles.includes('MADOX_ADMIN')) {
        const isSelf = intent.payerPartyId === auth.user.partyId;
        const isOwnOrg = (
          intent.payerPartyId === auth.organization?.partyId ||
          intent.payerPartyId === auth.organization?.organizationId ||
          intent.payerPartyId === (auth.user as any).organizationId ||
          intent.payerPartyId === (auth as any).activeOrganizationId
        );
        if (intent.payerPartyId && !isSelf && !isOwnOrg) {
          throw new Error(`Access Denied: You cannot inspect or verify payments belonging to another party.`);
        }
      }
    }

    const adapter = this.providerRegistry.getAdapter(intent.selectedProvider);
    const verification = await adapter.verifyTransaction({
      providerReference: intent.providerReference || reference,
      intentReference: intent.intentReference,
      expectedAmount: intent.amount,
      expectedCurrency: intent.currency
    });

    const now = new Date().toISOString();
    const providerConfig = this.repository.getProviderConfig(intent.selectedProvider || 'MADOX_SANDBOX');

    // Deterministic fee calculation via ACE
    const feeStructure = providerConfig?.feeStructure || { fixedFee: 100, percentageFee: 1.5, cap: 2000 };
    const feeAmount = typeof feeStructure === 'object' && 'fixedFee' in feeStructure
      ? AutomaticCalculationEngine.calculatePaymentFee(verification.amount, feeStructure as any)
      : AutomaticCalculationEngine.calculatePaymentFee(verification.amount, {
          fixedFee: (feeStructure as any).fixed || 100,
          percentageFee: (feeStructure as any).percentage || 1.5,
          cap: (feeStructure as any).cap || 2000
        });

    const netAmount = Math.max(0, verification.amount - feeAmount);

    // Check for Reconciliation Discrepancy
    let reconciliation: PaymentReconciliationRecord | undefined;
    if (
      verification.status === 'SUCCEEDED' &&
      Math.abs(verification.amount - intent.amount) > 0.01
    ) {
      reconciliation = {
        reconciliationId: `rec_${randomUUID()}`,
        intentId: intent.intentId,
        transactionId: `tx_pending_${reference}`,
        orderId: intent.orderId,
        provider: intent.selectedProvider || 'MADOX_SANDBOX',
        discrepancyType: 'AMOUNT_MISMATCH',
        expectedAmount: intent.amount,
        actualAmount: verification.amount,
        expectedCurrency: intent.currency,
        actualCurrency: verification.currency,
        severity: 'HIGH',
        resolutionStatus: 'OPEN',
        resolutionNotes: `Discrepancy detected: Provider verified ${verification.amount} ${verification.currency}, but intent expected ${intent.amount} ${intent.currency}.`,
        detectedAt: now
      };
      // Aliases
      (reconciliation as any).paymentReference = reference;
      (reconciliation as any).status = 'DISCREPANCY_FLAGGED';
      (reconciliation as any).notes = reconciliation.resolutionNotes;

      this.repository.savePaymentReconciliation(reconciliation);

      // Do NOT mark order as paid on amount mismatch!
      intent.status = 'FAILED';
      intent.updatedAt = now;
      this.repository.savePaymentIntent(intent);

      const mismatchTx: PaymentTransaction = {
        transactionId: `tx_${randomUUID()}`,
        transactionReference: reference,
        intentId: intent.intentId,
        orderId: intent.orderId,
        payerPartyId: intent.payerPartyId,
        amount: verification.amount,
        currency: verification.currency,
        provider: intent.selectedProvider || 'MADOX_SANDBOX',
        providerTransactionId: verification.providerTransactionId,
        providerReference: intent.providerReference,
        paymentMethod: verification.paymentMethod || intent.paymentMethodType || 'BANK_TRANSFER',
        paymentMethodDetails: verification.paymentMethodDetails,
        status: 'FAILED',
        providerFee: feeAmount,
        platformFee: 0,
        netAmount,
        failureMessage: 'Amount discrepancy detected between provider settlement and platform intent.',
        isReconciled: false,
        createdAt: now,
        updatedAt: now
      };
      (mismatchTx as any).paymentReference = reference;
      (mismatchTx as any).buyerPartyId = intent.payerPartyId;
      (mismatchTx as any).feeAmount = feeAmount;

      this.repository.savePaymentTransaction(mismatchTx);

      return { transaction: mismatchTx, intent, reconciliation };
    }

    // Normal Success Flow
    if (verification.status === 'SUCCEEDED') {
      intent.status = 'SUCCEEDED';
      intent.paidAmount = verification.amount;
      intent.updatedAt = now;
      this.repository.savePaymentIntent(intent);

      // Check if transaction already recorded
      let tx = this.repository.getPaymentTransactionByReference(reference);
      if (!tx) {
        tx = {
          transactionId: `tx_${randomUUID()}`,
          transactionReference: reference,
          intentId: intent.intentId,
          orderId: intent.orderId,
          payerPartyId: intent.payerPartyId,
          amount: verification.amount,
          currency: verification.currency,
          provider: intent.selectedProvider || 'MADOX_SANDBOX',
          providerTransactionId: verification.providerTransactionId,
          providerReference: intent.providerReference,
          paymentMethod: verification.paymentMethod || intent.paymentMethodType || 'BANK_TRANSFER',
          paymentMethodDetails: verification.paymentMethodDetails,
          status: 'SUCCEEDED',
          providerFee: feeAmount,
          platformFee: 0,
          netAmount,
          paidAt: verification.paidAt || now,
          isReconciled: true,
          createdAt: now,
          updatedAt: now
        };
        (tx as any).paymentReference = reference;
        (tx as any).buyerPartyId = intent.payerPartyId;
        (tx as any).feeAmount = feeAmount;
        (tx as any).paymentPurpose = intent.purpose;
        (tx as any).paymentMethodType = tx.paymentMethod;
        (tx as any).verifiedAt = now;
        this.repository.savePaymentTransaction(tx);
      } else {
        tx.status = 'SUCCEEDED';
        tx.paidAt = verification.paidAt || now;
        tx.updatedAt = now;
        (tx as any).verifiedAt = now;
        this.repository.savePaymentTransaction(tx);
      }

      // Synchronize Order
      let order: Order | undefined;
      if (intent.orderId) {
        order = this.repository.getOrder(intent.orderId);
        if (order) {
          order.paymentStatus = 'PAID';
          if (order.status === 'PENDING_PAYMENT') {
            order.status = 'CONFIRMED';
          }
          order.updatedAt = now;
          this.repository.saveOrder(order);

          // Add timeline event to order
          this.repository.saveOrderTimelineEvent({
            eventId: `evt_${randomUUID()}`,
            orderId: order.orderId,
            eventType: 'PAYMENT_CONFIRMED',
            timestamp: now,
            title: 'Payment Confirmed',
            description: `Payment of ${verification.amount.toLocaleString()} ${intent.currency} confirmed via ${tx.paymentMethod} (${intent.selectedProvider}). Ref: ${reference}`
          });
        }
      }

      // Handle Wallet Funding
      if (intent.purpose === 'WALLET_FUNDING' || (intent.purpose as string) === 'WALLET_TOPUP') {
        this.creditWalletFromPayment(intent.payerPartyId, verification.amount, intent.currency, reference);
      }

      return { transaction: tx, intent, order };
    } else {
      // Payment Failed
      intent.status = 'FAILED';
      intent.updatedAt = now;
      this.repository.savePaymentIntent(intent);

      let tx = this.repository.getPaymentTransactionByReference(reference);
      if (!tx) {
        tx = {
          transactionId: `tx_${randomUUID()}`,
          transactionReference: reference,
          intentId: intent.intentId,
          orderId: intent.orderId,
          payerPartyId: intent.payerPartyId,
          amount: verification.amount || intent.amount,
          currency: intent.currency,
          provider: intent.selectedProvider || 'MADOX_SANDBOX',
          providerTransactionId: verification.providerTransactionId,
          providerReference: intent.providerReference,
          paymentMethod: intent.paymentMethodType || 'BANK_TRANSFER',
          status: 'FAILED',
          providerFee: 0,
          platformFee: 0,
          netAmount: 0,
          failureMessage: 'Payment verification failed at provider gateway.',
          isReconciled: false,
          createdAt: now,
          updatedAt: now
        };
        (tx as any).paymentReference = reference;
        (tx as any).buyerPartyId = intent.payerPartyId;
        (tx as any).feeAmount = 0;
        (tx as any).paymentPurpose = intent.purpose;
        (tx as any).paymentMethodType = tx.paymentMethod;
        this.repository.savePaymentTransaction(tx);
      }

      let order: Order | undefined;
      if (intent.orderId) {
        order = this.repository.getOrder(intent.orderId);
        if (order && order.paymentStatus !== 'PAID') {
          order.paymentStatus = 'FAILED';
          order.updatedAt = now;
          this.repository.saveOrder(order);

          this.repository.saveOrderTimelineEvent({
            eventId: `evt_${randomUUID()}`,
            orderId: order.orderId,
            eventType: 'PAYMENT_FAILED',
            timestamp: now,
            title: 'Payment Failed',
            description: `Payment attempt of ${intent.amount.toLocaleString()} ${intent.currency} failed at provider.`
          });
        }
      }

      return { transaction: tx, intent, order };
    }
  }

  // ============================================================
  // 4. CRYPTOGRAPHIC HMAC WEBHOOK INGESTION & IDEMPOTENCY
  // ============================================================

  public async handleInboundWebhook(
    rawPayload: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
    providerName?: string
  ): Promise<{ success: boolean; eventId?: string; duplicate: boolean; message: string }> {
    let targetProvider = providerName;
    if (!targetProvider) {
      if (headers['x-sudo-signature']) {
        targetProvider = 'SUDO_AFRICA';
      } else {
        targetProvider = this.providerRegistry.getDefaultProviderName();
      }
    }
    const adapter = this.providerRegistry.getAdapter(targetProvider);

    // Extract signature header (HMAC signature or Authorization Bearer token)
    const sigHeader =
      headers['x-madox-signature'] ||
      headers['x-sudo-signature'] ||
      headers['x-signature'] ||
      headers['signature'] ||
      headers['authorization'];

    const signature = Array.isArray(sigHeader) ? sigHeader[0] : sigHeader;
    if (!signature) {
      throw new Error('Missing webhook signature header.');
    }

    const payloadStr = typeof rawPayload === 'string' ? rawPayload : rawPayload.toString('utf8');
    const isValid = adapter.verifyWebhookSignature(payloadStr, signature);
    if (!isValid) {
      throw new Error('Invalid cryptographic webhook signature.');
    }

    // Convert headers for parser
    const flatHeaders: Record<string, string> = {};
    for (const [k, v] of Object.entries(headers)) {
      if (typeof v === 'string') flatHeaders[k.toLowerCase()] = v;
      else if (Array.isArray(v) && v[0]) flatHeaders[k.toLowerCase()] = v[0];
    }

    const event = adapter.parseWebhook(payloadStr, flatHeaders);

    // Check Idempotency: Duplicate Event Check
    const existingWebhook = this.repository.getInboundWebhookByEventId(targetProvider, event.eventId);
    if (existingWebhook) {
      return {
        success: true,
        eventId: event.eventId,
        duplicate: true,
        message: `Webhook event '${event.eventId}' already processed.`
      };
    }

    const now = new Date().toISOString();
    const inboundRecord: InboundWebhook = {
      webhookId: `whk_${randomUUID()}`,
      provider: targetProvider,
      eventId: event.eventId,
      eventType: event.eventType,
      payload: (event.metadata || {}) as Record<string, any>,
      signatureVerified: true,
      processedStatus: 'RECEIVED',
      receivedAt: now
    };
    (inboundRecord as any).processed = false;
    this.repository.saveInboundWebhook(inboundRecord);

    // Event Processing Logic
    try {
      if (
        event.eventType === 'payment.success' ||
        event.eventType === 'PAYMENT_SUCCESS' ||
        event.eventType === 'charge.success' ||
        event.eventType === 'transaction.created' ||
        event.eventType === 'transfer.success'
      ) {
        if (event.status === 'SUCCEEDED') {
          // Try finding intent
          const targetRef = event.providerReference || event.eventId;
          const matchingIntent =
            this.repository.getPaymentIntentByReference(targetRef) ||
            this.repository.listPaymentIntents().find(i =>
              i.providerReference === targetRef ||
              (i as any).paymentReference === targetRef ||
              (targetRef && (i.intentReference && targetRef.includes(i.intentReference))) ||
              (targetRef && (i.providerReference && targetRef.includes(i.providerReference)))
            );

          if (matchingIntent) {
            await this.verifyPaymentInternal(
              matchingIntent.intentReference || (matchingIntent as any).paymentReference,
              undefined,
              true
            );
          }
        }
      }

      inboundRecord.processedStatus = 'PROCESSED';
      inboundRecord.processedAt = new Date().toISOString();
      (inboundRecord as any).processed = true;
      this.repository.saveInboundWebhook(inboundRecord);

      return {
        success: true,
        eventId: event.eventId,
        duplicate: false,
        message: 'Webhook received and processed successfully.'
      };
    } catch (err: any) {
      inboundRecord.processedStatus = 'FAILED';
      inboundRecord.processingError = err?.message || 'Error processing webhook event';
      (inboundRecord as any).processed = false;
      this.repository.saveInboundWebhook(inboundRecord);
      throw err;
    }
  }

  // ============================================================
  // 5. REFUND LIFECYCLE (FULL & PARTIAL)
  // ============================================================

  public async processRefund(
    input: ProcessRefundInput,
    auth?: AuthContext
  ): Promise<PaymentRefund> {
    this.checkPermission(auth, 'refund', 'payments');

    const tx = this.repository.getPaymentTransaction(input.transactionId);
    if (!tx) {
      throw new Error(`PaymentTransaction '${input.transactionId}' not found.`);
    }

    if (tx.status !== 'SUCCEEDED' && (tx.status as string) !== 'SUCCESSFUL' && tx.status !== 'PARTIALLY_REFUNDED') {
      throw new Error(`Cannot refund transaction with status '${tx.status}'. Must be SUCCEEDED or PARTIALLY_REFUNDED.`);
    }

    if (input.amount <= 0) {
      throw new Error('Refund amount must be greater than zero.');
    }

    // Check existing refunds against transaction amount
    const existingRefunds = this.repository.listPaymentRefunds({ transactionId: tx.transactionId });
    const totalPreviouslyRefunded = existingRefunds
      .filter(r => r.status === 'SUCCEEDED' || (r.status as string) === 'COMPLETED' || r.status === 'PROCESSING')
      .reduce((acc, r) => acc + r.amount, 0);

    if (totalPreviouslyRefunded + input.amount > tx.amount + 0.001) {
      throw new Error(
        `Refund amount exceeds transaction limit! Total amount: ${tx.amount}, previously refunded: ${totalPreviouslyRefunded}, requested: ${input.amount}.`
      );
    }

    const adapter = this.providerRegistry.getAdapter(tx.provider);
    const shortRef = Math.random().toString(36).substring(2, 6).toUpperCase();
    const refundReference = `RFD-${Date.now()}-${shortRef}`;

    const providerResult = await adapter.processRefund({
      providerTransactionId: tx.providerTransactionId || tx.providerReference || tx.transactionId,
      amount: input.amount,
      currency: tx.currency,
      reason: input.reason || 'Customer refund request'
    });

    const now = new Date().toISOString();
    const refund: PaymentRefund = {
      refundId: `ref_${randomUUID()}`,
      refundReference,
      transactionId: tx.transactionId,
      intentId: tx.intentId,
      orderId: tx.orderId,
      amount: input.amount,
      currency: tx.currency,
      reason: input.reason || 'Customer requested refund',
      requestedByUserId: auth?.user.userId || 'SYSTEM',
      status: providerResult.status === 'SUCCEEDED' ? 'SUCCEEDED' : 'PROCESSING',
      providerRefundId: providerResult.providerRefundId,
      createdAt: now,
      processedAt: providerResult.status === 'SUCCEEDED' ? now : undefined
    };
    this.repository.savePaymentRefund(refund);

    // Update Transaction Status
    const newTotalRefunded = totalPreviouslyRefunded + input.amount;
    const isFullyRefunded = Math.abs(newTotalRefunded - tx.amount) < 0.01;
    tx.status = isFullyRefunded ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
    tx.updatedAt = now;
    this.repository.savePaymentTransaction(tx);

    // Update Order Status if linked to an order
    if (tx.orderId) {
      const order = this.repository.getOrder(tx.orderId);
      if (order) {
        if (isFullyRefunded) {
          order.paymentStatus = 'REFUNDED';
          order.updatedAt = now;
          this.repository.saveOrder(order);
        }
        this.repository.saveOrderTimelineEvent({
          eventId: `evt_${randomUUID()}`,
          orderId: order.orderId,
          eventType: 'REFUND_PROCESSED',
          timestamp: now,
          title: isFullyRefunded ? 'Full Refund Processed' : 'Partial Refund Processed',
          description: `Refunded ${input.amount.toLocaleString()} ${tx.currency} via ${tx.provider}. Ref: ${refundReference}. Reason: ${input.reason || 'None'}`
        });
      }
    }

    return refund;
  }

  // ============================================================
  // 6. DIGITAL WALLET FUNDING INTEGRATION
  // ============================================================

  private creditWalletFromPayment(
    partyId: string,
    amount: number,
    currency: string,
    reference: string
  ): void {
    let wallet = this.repository.getWalletByPartyId(partyId);
    const now = new Date().toISOString();

    if (!wallet) {
      wallet = {
        walletId: `wal_${randomUUID()}`,
        partyId,
        currency,
        availableBalance: 0,
        escrowLockedBalance: 0,
        reservedWithdrawalBalance: 0,
        isFrozen: false,
        createdAt: now,
        updatedAt: now
      };
      this.repository.saveWallet(wallet);
    }

    // Idempotency check: prevent duplicate wallet credit for the same payment reference
    const existingEntries = this.repository.getWalletLedger(wallet.walletId);
    if (existingEntries.some((e: any) => e.referenceTransactionId === reference || e.referenceId === reference)) {
      return;
    }

    const balanceBefore = wallet.availableBalance;
    wallet.availableBalance = Math.round((wallet.availableBalance + amount) * 100) / 100;
    wallet.updatedAt = now;
    this.repository.updateWallet(wallet);

    const ledgerEntry: WalletLedgerEntry & Record<string, any> = {
      entryId: `wle_${randomUUID()}`,
      walletId: wallet.walletId,
      entryType: 'CREDIT',
      amount,
      balanceBefore,
      balanceAfter: wallet.availableBalance,
      referenceTransactionId: reference,
      referenceType: 'PAYMENT_TOPUP',
      referenceId: reference,
      narration: `Wallet funded via verified payment transaction (${reference})`,
      description: `Wallet funded via payment transaction ref: ${reference}`,
      createdAt: now,
      timestamp: now
    };
    this.repository.recordWalletLedgerEntry(ledgerEntry);
  }

  // ============================================================
  // 7. RECONCILIATION & RESOLUTION
  // ============================================================

  private isGlobalFinanceViewer(auth: AuthContext | undefined): boolean {
    return !!auth && Array.isArray(auth.roles) && auth.roles.some(r =>
      ['MADOX_ADMIN', 'FINANCIER', 'CUSTOMER_CARE', 'COMPLIANCE_OFFICER'].includes(r)
    );
  }

  private callerPartyIds(auth: AuthContext | undefined): Set<string> {
    const ids = new Set<string>();
    if (!auth) return ids;
    if (auth.user?.partyId) ids.add(auth.user.partyId);
    if ((auth.party as any)?.partyId) ids.add((auth.party as any).partyId);
    if (auth.organization?.organizationId) ids.add(auth.organization.organizationId);
    if ((auth.organization as any)?.partyId) ids.add((auth.organization as any).partyId);
    if ((auth as any).activeOrganizationId) ids.add((auth as any).activeOrganizationId);
    if ((auth.user as any)?.organizationId) ids.add((auth.user as any).organizationId);
    return ids;
  }

  public listReconciliations(
    filter?: { status?: string; transactionId?: string },
    auth?: AuthContext
  ): PaymentReconciliationRecord[] {
    this.checkPermission(auth, 'read', 'payments');
    if (!this.isGlobalFinanceViewer(auth)) {
      throw new Error('Access Denied: Finance reconciliation records are restricted to finance and compliance roles.');
    }
    return this.repository.listPaymentReconciliations(filter);
  }

  public resolveReconciliation(
    input: ResolveReconciliationInput,
    auth?: AuthContext
  ): PaymentReconciliationRecord {
    this.checkPermission(auth, 'manage', 'payments');

    const rec = this.repository.getPaymentReconciliation(input.reconciliationId);
    if (!rec) {
      throw new Error(`Reconciliation record '${input.reconciliationId}' not found.`);
    }

    rec.resolutionStatus = input.status === 'RESOLVED' ? 'RESOLVED' : input.status === 'WAIVED' ? 'WAIVED' : 'INVESTIGATING';
    rec.resolvedByUserId = auth?.user.userId || 'ADMIN';
    rec.resolutionNotes = input.resolutionNotes;
    rec.resolvedAt = new Date().toISOString();
    (rec as any).status = rec.resolutionStatus;

    return this.repository.savePaymentReconciliation(rec);
  }

  // ============================================================
  // 8. QUERY & DASHBOARD ANALYTICS
  // ============================================================

  public getPaymentIntent(intentId: string): PaymentIntent | undefined {
    return this.repository.getPaymentIntent(intentId);
  }

  public getPaymentIntentByReference(reference: string): PaymentIntent | undefined {
    return this.repository.getPaymentIntentByReference(reference);
  }

  public listPaymentIntents(
    filter?: { buyerPartyId?: string; orderId?: string; status?: string },
    auth?: AuthContext
  ): PaymentIntent[] {
    this.checkPermission(auth, 'read', 'payments');
    const intents = this.repository.listPaymentIntents(filter);
    if (this.isGlobalFinanceViewer(auth)) return intents;
    const mine = this.callerPartyIds(auth);
    return intents.filter(i =>
      mine.has(i.payerPartyId) || mine.has(i.payeePartyId) || mine.has((i as any).buyerPartyId)
    );
  }

  public getPaymentTransaction(txId: string, auth?: AuthContext): PaymentTransaction | undefined {
    this.checkPermission(auth, 'read', 'payments');
    const tx = this.repository.getPaymentTransaction(txId);
    if (!tx || this.isGlobalFinanceViewer(auth)) return tx;
    const mine = this.callerPartyIds(auth);
    const ownedDirectly = mine.has(tx.payerPartyId) || mine.has(tx.payeePartyId);
    if (ownedDirectly) return tx;
    // Allow if the underlying intent belongs to the caller (e.g. organization-level buyer).
    const intent = tx.intentId ? this.repository.getPaymentIntent(tx.intentId) : undefined;
    if (intent && (mine.has(intent.payerPartyId) || mine.has(intent.payeePartyId) || mine.has((intent as any).buyerPartyId))) {
      return tx;
    }
    throw new Error('Access Denied: You cannot view a payment transaction belonging to another party.');
  }

  public getPaymentTransactionByReference(reference: string): PaymentTransaction | undefined {
    return this.repository.getPaymentTransactionByReference(reference);
  }

  public listPaymentTransactions(
    filter?: { intentId?: string; orderId?: string; status?: string; provider?: string },
    auth?: AuthContext
  ): PaymentTransaction[] {
    this.checkPermission(auth, 'read', 'payments');
    const transactions = this.repository.listPaymentTransactions(filter);
    if (this.isGlobalFinanceViewer(auth)) return transactions;
    const mine = this.callerPartyIds(auth);
    const ownIntents = new Set(
      this.repository.listPaymentIntents().filter(i =>
        mine.has(i.payerPartyId) || mine.has(i.payeePartyId) || mine.has((i as any).buyerPartyId)
      ).map(i => i.intentId)
    );
    return transactions.filter(t =>
      mine.has(t.payerPartyId) || mine.has(t.payeePartyId) || (t.intentId && ownIntents.has(t.intentId))
    );
  }

  public listPaymentRefunds(
    filter?: { transactionId?: string; intentId?: string; status?: string },
    auth?: AuthContext
  ): PaymentRefund[] {
    this.checkPermission(auth, 'read', 'payments');
    const refunds = this.repository.listPaymentRefunds(filter);
    if (this.isGlobalFinanceViewer(auth)) return refunds;
    const mine = this.callerPartyIds(auth);
    const ownTxIds = new Set(
      this.listPaymentTransactions(undefined, auth).map(t => t.transactionId)
    );
    return refunds.filter(r => ownTxIds.has(r.transactionId));
  }

  public async checkProviderHealth(providerCode?: string): Promise<ProviderHealth> {
    const adapter = this.providerRegistry.getAdapter(providerCode);
    return adapter.checkHealth();
  }

  public async getPaymentDashboardData(auth?: AuthContext): Promise<PaymentDashboardData> {
    this.checkPermission(auth, 'read', 'payments');

    const isGlobalFinanceViewer = this.isGlobalFinanceViewer(auth);
    const callerPartyId = auth?.party?.partyId || (auth as any)?.partyId || auth?.user?.partyId;

    const rawIntents = this.repository.listPaymentIntents();
    const rawTransactions = this.repository.listPaymentTransactions();
    const rawRefunds = this.repository.listPaymentRefunds();

    const allIntents = isGlobalFinanceViewer || !callerPartyId
      ? rawIntents
      : rawIntents.filter(i => i.payerPartyId === callerPartyId || i.payeePartyId === callerPartyId || (i as any).buyerPartyId === callerPartyId);

    const allowedIntentIds = new Set(allIntents.map(i => i.intentId));
    const allTransactions = isGlobalFinanceViewer || !callerPartyId
      ? rawTransactions
      : rawTransactions.filter(t => t.payerPartyId === callerPartyId || t.payeePartyId === callerPartyId || allowedIntentIds.has(t.intentId));

    const allowedTxIds = new Set(allTransactions.map(t => t.transactionId));
    const allRefunds = isGlobalFinanceViewer || !callerPartyId
      ? rawRefunds
      : rawRefunds.filter(r => allowedTxIds.has(r.transactionId) || (r.intentId && allowedIntentIds.has(r.intentId)));

    const allReconciliations = isGlobalFinanceViewer
      ? this.repository.listPaymentReconciliations()
      : [];
    const activeProviders = this.repository.listProviderConfigs();

    // Use ACE for deterministic metric aggregation
    const metrics = AutomaticCalculationEngine.calculatePaymentMetrics(
      allIntents,
      allTransactions,
      allRefunds
    );

    const providerHealthList: ProviderHealth[] = [];
    for (const p of activeProviders) {
      try {
        const adapter = this.providerRegistry.getAdapter(p.providerName || (p as any).providerCode);
        const health = await adapter.checkHealth();
        providerHealthList.push(health);
      } catch {
        providerHealthList.push({
          providerName: p.providerName || (p as any).providerCode,
          status: 'UNAVAILABLE',
          latencyMs: 9999,
          activeIncidentsCount: 1,
          lastCheckedAt: new Date().toISOString()
        });
      }
    }

    const unresolvedReconciliations = allReconciliations.filter(
      r => r.resolutionStatus === 'OPEN' || r.resolutionStatus === 'INVESTIGATING' || (r as any).status === 'DISCREPANCY_FLAGGED'
    );

    return {
      totalGrossVolumeNgn: metrics.totalGrossVolumeNgn,
      successfulVolumeNgn: metrics.successfulVolumeNgn,
      totalTransactionsCount: metrics.totalTransactionsCount,
      successfulTransactionsCount: metrics.successfulTransactionsCount,
      failedTransactionsCount: metrics.failedTransactionsCount,
      pendingTransactionsCount: metrics.pendingTransactionsCount,
      refundedTransactionsCount: metrics.refundedTransactionsCount,
      totalRefundVolumeNgn: metrics.totalRefundVolumeNgn,
      totalProviderFeesNgn: metrics.totalProviderFeesNgn,
      successRatePct: metrics.successRatePct,
      refundRatePct: metrics.refundRatePct,
      averageTransactionValueNgn: metrics.averageTransactionValueNgn,
      activeReconciliationsCount: unresolvedReconciliations.length,
      providerHealthList,
      recentTransactions: allTransactions.slice(-20).reverse(),
      recentReconciliations: unresolvedReconciliations,
      // Compatibility aliases for UI views
      ...({
        metrics: {
          currency: 'NGN',
          totalSuccessfulVolume: metrics.successfulVolumeNgn,
          totalTransactions: metrics.totalTransactionsCount,
          successfulTransactions: metrics.successfulTransactionsCount,
          failedTransactions: metrics.failedTransactionsCount,
          totalFeesCollected: metrics.totalProviderFeesNgn,
          netSettlementVolume: Math.max(0, metrics.successfulVolumeNgn - metrics.totalProviderFeesNgn),
          totalRefundedVolume: metrics.totalRefundVolumeNgn,
          refundedTransactions: metrics.refundedTransactionsCount,
          successRatePercentage: metrics.successRatePct,
          refundRatePercentage: metrics.refundRatePct,
          averageOrderValue: metrics.averageTransactionValueNgn
        },
        providerHealth: providerHealthList.map(ph => ({
          providerName: ph.providerName,
          status: ph.status === 'ACTIVE' ? 'OPERATIONAL' : ph.status,
          latencyMs: ph.latencyMs || 10,
          lastChecked: ph.lastCheckedAt
        })),
        unresolvedReconciliations: unresolvedReconciliations.map(r => ({
          reconciliationId: r.reconciliationId,
          paymentReference: (r as any).paymentReference || r.intentId,
          discrepancyType: r.discrepancyType,
          currency: r.actualCurrency || 'NGN',
          expectedAmount: r.expectedAmount || 0,
          actualAmount: r.actualAmount || 0,
          notes: r.resolutionNotes || (r as any).notes || ''
        }))
      } as any)
    };
  }
}
