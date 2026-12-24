/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 27 — Payment Provider Abstraction Layer & Registry
 * (c) Madox Consulting Ltd. All Rights Reserved.
 *
 * Implements a provider-independent adapter pattern. External payment
 * gateways (Sandbox, Sudo Africa in Module 28, Interswitch, NIBSS, etc.)
 * plug into MATIP via this interface. Core Order, Wallet, and Settlement
 * logic NEVER directly consume provider-specific formats or APIs.
 */

import crypto from 'node:crypto';
import { AutomaticCalculationEngine } from '../core/ace.ts';
import type {
  PaymentProviderAdapter,
  ProviderCapabilities,
  ProviderCreateIntentParams,
  ProviderIntentResult,
  ProviderInitParams,
  ProviderInitResult,
  ProviderVerifyParams,
  ProviderVerificationResult,
  ProviderRefundParams,
  ProviderRefundResult,
  ProviderWebhookEvent,
  ProviderHealth,
  PaymentMethodType,
  PaymentStatus,
  RefundStatus
} from '../types/payment.ts';

import { SudoAfricaPaymentAdapter } from './sudo-africa-adapter.ts';

// ============================================================
// 1. PROVIDER ADAPTER REGISTRY
// ============================================================

export class PaymentProviderRegistry {
  private static instance: PaymentProviderRegistry;
  private adapters = new Map<string, PaymentProviderAdapter>();
  private defaultProviderName: string = 'MADOX_SANDBOX';

  public static getInstance(): PaymentProviderRegistry {
    if (!PaymentProviderRegistry.instance) {
      PaymentProviderRegistry.instance = new PaymentProviderRegistry();
      // Register reference sandbox provider & Sudo Africa provider (Module 28)
      PaymentProviderRegistry.instance.registerAdapter(new MadoxSandboxPaymentAdapter());
      PaymentProviderRegistry.instance.registerAdapter(new SudoAfricaPaymentAdapter());
    }
    return PaymentProviderRegistry.instance;
  }

  public registerAdapter(adapter: PaymentProviderAdapter): void {
    this.adapters.set(adapter.providerName.toUpperCase(), adapter);
  }

  public getAdapter(providerName?: string): PaymentProviderAdapter {
    const target = (providerName || this.defaultProviderName).toUpperCase();
    const adapter = this.adapters.get(target);
    if (!adapter) {
      throw new Error(`Payment provider adapter '${target}' is not registered or supported.`);
    }
    return adapter;
  }

  public listAdapters(): PaymentProviderAdapter[] {
    return Array.from(this.adapters.values());
  }

  public setDefaultProvider(providerName: string): void {
    const target = providerName.toUpperCase();
    if (!this.adapters.has(target)) {
      throw new Error(`Cannot set '${target}' as default provider: adapter not found.`);
    }
    this.defaultProviderName = target;
  }

  public getDefaultProviderName(): string {
    return this.defaultProviderName;
  }
}

// ============================================================
// 2. REFERENCE SANDBOX PROVIDER ADAPTER
// ============================================================

/**
 * Madox Reference Sandbox Provider.
 * Provides authentic, cryptographically secure payment simulation for
 * staging and development without third-party external network dependencies.
 * Implements complete HMAC-SHA256 webhook signatures, idempotency, and refunds.
 */
export class MadoxSandboxPaymentAdapter implements PaymentProviderAdapter {
  public readonly providerName = 'MADOX_SANDBOX';

  public readonly capabilities: ProviderCapabilities = {
    supportsCollection: true,
    supportsCard: true,
    supportsBankTransfer: true,
    supportsMobileMoney: true,
    supportsVirtualAccounts: true,
    supportsRefund: true,
    supportsPartialRefund: true,
    supportsTransfer: true,
    supportsPayout: true,
    supportsRecurring: false,
    supportsWalletFunding: true,
    supportsWebhookSignatureVerification: true
  };

  private secretKey: string;
  private simulatedTransactions = new Map<string, {
    status: PaymentStatus;
    amount: number;
    currency: string;
    method: PaymentMethodType;
    fee: number;
    paidAt?: string;
    refundedAmount: number;
  }>();

  constructor(secretKey?: string) {
    // SECURITY: Never fall back to a hardcoded webhook signing secret. Secret must come from
    // configuration or environment; verification fails closed when it is absent.
    this.secretKey = secretKey || '';
  }

  private resolveWebhookSecret(explicitSecret?: string): string {
    return explicitSecret || this.secretKey || process.env.MADOX_SANDBOX_WEBHOOK_SECRET || process.env.MADOX_PAYMENT_WEBHOOK_SECRET || '';
  }

  public async createIntent(params: ProviderCreateIntentParams): Promise<ProviderIntentResult> {
    const providerReference = `sbx_ref_${crypto.randomUUID().split('-')[0]}_${params.reference}`;
    const feeEstimate = AutomaticCalculationEngine.calculatePaymentFee(params.amount, {
      fixedFee: 100,
      percentageFee: 1.5,
      cap: 2500
    });

    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString(); // 30 mins TTL

    this.simulatedTransactions.set(providerReference, {
      status: 'PENDING',
      amount: params.amount,
      currency: params.currency,
      method: 'BANK_TRANSFER',
      fee: feeEstimate,
      refundedAmount: 0
    });

    return {
      providerReference,
      providerClientSecret: `sbx_sec_${crypto.randomBytes(16).toString('hex')}`,
      checkoutUrl: `/checkout/${params.reference}?provider=MADOX_SANDBOX&ref=${providerReference}`,
      expiresAt,
      feeEstimate,
      rawResponse: {
        provider: this.providerName,
        env: 'SANDBOX',
        gatewayRef: providerReference
      }
    };
  }

  public async initializePayment(params: ProviderInitParams): Promise<ProviderInitResult> {
    const providerRef = params.intent.providerReference || `sbx_ref_${params.intent.intentId}`;
    
    // Store requested method
    const existing = this.simulatedTransactions.get(providerRef);
    if (existing) {
      existing.method = params.paymentMethod;
    }

    if (params.paymentMethod === 'BANK_TRANSFER' || params.paymentMethod === 'ACCOUNT_TRANSFER') {
      return {
        status: 'REQUIRES_ACTION',
        providerReference: providerRef,
        actionRequired: {
          actionType: 'DISPLAY_TRANSFER_INSTRUCTIONS',
          transferDetails: {
            bankName: 'Madox Agricultural Settlement Bank (Sandbox)',
            accountNumber: `099${Math.floor(1000000 + Math.random() * 9000000)}`,
            accountName: `MAIP - ${params.intent.payerName || 'Order Payment'}`,
            expiresAt: params.intent.expiresAt
          },
          instructions: 'Transfer exact amount to the dedicated virtual account number above.'
        }
      };
    }

    if (params.paymentMethod === 'USSD') {
      return {
        status: 'REQUIRES_ACTION',
        providerReference: providerRef,
        actionRequired: {
          actionType: 'DISPLAY_USSD',
          ussdCode: `*737*000*${Math.floor(1000 + Math.random() * 9000)}#`,
          instructions: 'Dial the USSD string on your registered mobile device to authorize debit.'
        }
      };
    }

    return {
      status: 'PROCESSING',
      providerReference: providerRef,
      actionRequired: {
        actionType: 'REDIRECT',
        redirectUrl: `/checkout/sandbox-gateway?ref=${providerRef}`
      }
    };
  }

  public async verifyTransaction(params: ProviderVerifyParams): Promise<ProviderVerificationResult> {
    const tx = this.simulatedTransactions.get(params.providerReference);
    
    const now = new Date().toISOString();
    if (tx && (tx.status === 'PENDING' || tx.status === 'REQUIRES_ACTION' || tx.status === 'PROCESSING')) {
      tx.status = 'SUCCEEDED';
      tx.paidAt = now;
    }

    // If not found in internal map, evaluate deterministic simulation
    const amount = tx?.amount ?? (params.expectedAmount || 10000);
    const currency = tx?.currency ?? (params.expectedCurrency || 'NGN');
    const status: PaymentStatus = tx ? tx.status : 'SUCCEEDED';
    const method: PaymentMethodType = tx?.method || 'CARD';
    const feeAmount = tx?.fee || AutomaticCalculationEngine.calculatePaymentFee(amount, {
      fixedFee: 100,
      percentageFee: 1.5,
      cap: 2500
    });

    return {
      status,
      providerTransactionId: `sbx_tx_${crypto.randomUUID().split('-')[0]}`,
      amount,
      currency,
      paymentMethod: method,
      paymentMethodDetails: {
        maskedPan: method === 'CARD' ? '5399 **** **** 1234' : undefined,
        bankName: method === 'BANK_TRANSFER' ? 'First Bank of Nigeria' : undefined,
        channel: method
      },
      feeAmount,
      paidAt: tx?.paidAt || now,
      rawResponse: {
        gatewayResponse: 'APPROVED',
        responseCode: '00',
        authorizedAmount: amount
      }
    };
  }

  public async processRefund(params: ProviderRefundParams): Promise<ProviderRefundResult> {
    const refundId = `sbx_ref_${crypto.randomUUID().split('-')[0]}`;
    return {
      status: 'SUCCEEDED',
      providerRefundId: refundId,
      amount: params.amount,
      currency: params.currency,
      rawResponse: {
        refundReference: refundId,
        status: 'PROCESSED',
        reason: params.reason
      }
    };
  }

  public parseWebhook(rawBody: string, headers: Record<string, string>): ProviderWebhookEvent {
    let payload: any;
    try {
      payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody;
    } catch {
      throw new Error('Invalid JSON payload in payment webhook.');
    }

    const event = payload.event || payload.eventType || 'charge.success';
    const data = payload.data || payload;

    return {
      eventId: payload.id || `evt_${crypto.randomUUID().split('-')[0]}`,
      eventType: event,
      providerReference: data.reference || data.providerReference || data.id,
      status: data.status === 'success' || data.status === 'SUCCEEDED' ? 'SUCCEEDED' : 'FAILED',
      amount: AutomaticCalculationEngine.round2(Number(data.amount) || 0),
      currency: data.currency || 'NGN',
      providerFee: AutomaticCalculationEngine.round2(Number(data.fee) || 0),
      paidAt: data.paidAt || data.paid_at || new Date().toISOString(),
      paymentMethod: (data.channel || data.paymentMethod || 'CARD').toUpperCase() as PaymentMethodType,
      paymentMethodDetails: data.authorization || {},
      failureReason: data.gateway_response || data.failureReason,
      metadata: data.metadata || {}
    };
  }

  public verifyWebhookSignature(rawBody: string, signatureHeader: string, secret?: string): boolean {
    if (!signatureHeader) return false;
    const activeSecret = this.resolveWebhookSecret(secret);
    if (!activeSecret) return false;
    const normalized = String(signatureHeader).replace(/^sha256=/, '').trim();
    const computedHmac = crypto
      .createHmac('sha256', activeSecret)
      .update(rawBody)
      .digest('hex');

    try {
      const provided = Buffer.from(normalized, 'hex');
      const expected = Buffer.from(computedHmac, 'hex');
      return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
    } catch {
      return false;
    }
  }

  public generateWebhookSignature(rawBody: string, secret?: string): string {
    const activeSecret = this.resolveWebhookSecret(secret);
    if (!activeSecret) throw new Error('Sandbox webhook signing secret is not configured.');
    return crypto
      .createHmac('sha256', activeSecret)
      .update(rawBody)
      .digest('hex');
  }

  public async checkHealth(): Promise<ProviderHealth> {
    return {
      providerName: this.providerName,
      status: 'ACTIVE',
      lastCheckedAt: new Date().toISOString(),
      latencyMs: 12,
      successRatePct: 99.8,
      activeIncidentsCount: 0,
      notes: 'Operational sandbox payment gateway running normally.'
    };
  }
}

export { SudoAfricaPaymentAdapter };

