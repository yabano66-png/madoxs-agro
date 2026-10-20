/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 27 — Payment Architecture Types & Provider Abstractions
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

export type PaymentStatus =
  | 'PENDING'
  | 'REQUIRES_ACTION'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export type PaymentIntentStatus =
  | 'CREATED'
  | 'REQUIRES_ACTION'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED';

export type PaymentMethodType =
  | 'CARD'
  | 'BANK_TRANSFER'
  | 'ACCOUNT_TRANSFER'
  | 'MOBILE_MONEY'
  | 'USSD'
  | 'WALLET';

export type PaymentPurpose =
  | 'MARKETPLACE_ORDER'
  | 'PROCUREMENT_ORDER'
  | 'PROCUREMENT_TICKET'
  | 'WALLET_FUNDING'
  | 'LOGISTICS_FEE'
  | 'INPUT_PURCHASE'
  | 'LOAN_REPAYMENT';

export interface PaymentIntent {
  intentId: string;
  intentReference: string;
  orderId?: string;
  payerPartyId: string;
  payerEmail?: string;
  payerName?: string;
  beneficiaryPartyId?: string;
  amount: number;
  currency: string;
  purpose: PaymentPurpose;
  status: PaymentIntentStatus;
  idempotencyKey: string;
  selectedProvider?: string;
  providerReference?: string;
  providerClientSecret?: string;
  checkoutUrl?: string;
  paymentMethodType?: PaymentMethodType;
  feeAmount?: number;
  paidAmount?: number;
  refundedAmount?: number;
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, any>;
}

export interface PaymentTransaction {
  transactionId: string;
  transactionReference: string;
  intentId: string;
  orderId?: string;
  payerPartyId: string;
  beneficiaryPartyId?: string;
  amount: number;
  currency: string;
  provider: string;
  providerTransactionId: string;
  providerReference?: string;
  paymentMethod: PaymentMethodType;
  paymentMethodDetails?: {
    maskedPan?: string;
    bankName?: string;
    accountNumber?: string;
    channel?: string;
    authCode?: string;
  };
  status: PaymentStatus;
  providerFee: number;
  platformFee: number;
  netAmount: number;
  paidAt?: string;
  failureCode?: string;
  failureMessage?: string;
  isReconciled: boolean;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, any>;
}

export type RefundStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'PROCESSING'
  | 'SUCCEEDED'
  | 'FAILED'
  | 'CANCELLED';

export interface PaymentRefund {
  refundId: string;
  refundReference: string;
  transactionId: string;
  intentId: string;
  orderId?: string;
  amount: number;
  currency: string;
  reason: string;
  requestedByUserId: string;
  approvedByUserId?: string;
  status: RefundStatus;
  providerRefundId?: string;
  createdAt: string;
  processedAt?: string;
  metadata?: Record<string, any>;
}

export type WebhookProcessedStatus =
  | 'RECEIVED'
  | 'PROCESSED'
  | 'FAILED'
  | 'DUPLICATE'
  | 'IGNORED';

export interface InboundWebhook {
  webhookId: string;
  provider: string;
  eventId: string;
  eventType: string;
  payload: Record<string, any>;
  rawBodyHash?: string;
  signatureVerified: boolean;
  processedStatus: WebhookProcessedStatus;
  processingError?: string;
  receivedAt: string;
  processedAt?: string;
}

export type PaymentDiscrepancyType =
  | 'AMOUNT_MISMATCH'
  | 'CURRENCY_MISMATCH'
  | 'STATUS_MISMATCH'
  | 'MISSING_PROVIDER_TRANSACTION'
  | 'DUPLICATE_TRANSACTION'
  | 'MISSING_CALLBACK'
  | 'UNEXPECTED_FEE';

export interface PaymentReconciliationRecord {
  reconciliationId: string;
  intentId?: string;
  transactionId?: string;
  orderId?: string;
  provider: string;
  discrepancyType: PaymentDiscrepancyType;
  expectedAmount?: number;
  actualAmount?: number;
  expectedCurrency?: string;
  actualCurrency?: string;
  expectedStatus?: string;
  actualStatus?: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  resolutionStatus: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'WAIVED';
  resolvedByUserId?: string;
  resolutionNotes?: string;
  detectedAt: string;
  resolvedAt?: string;
}

export interface ProviderCapabilities {
  supportsCollection: boolean;
  supportsCard: boolean;
  supportsBankTransfer: boolean;
  supportsMobileMoney: boolean;
  supportsVirtualAccounts: boolean;
  supportsRefund: boolean;
  supportsPartialRefund: boolean;
  supportsTransfer: boolean;
  supportsPayout: boolean;
  supportsRecurring: boolean;
  supportsWalletFunding: boolean;
  supportsWebhookSignatureVerification: boolean;
}

export interface ProviderHealth {
  providerName: string;
  status: 'CONFIGURED' | 'ACTIVE' | 'DEGRADED' | 'UNAVAILABLE' | 'AUTHENTICATION_ISSUE' | 'WEBHOOK_ISSUE';
  lastCheckedAt: string;
  latencyMs?: number;
  successRatePct?: number;
  activeIncidentsCount: number;
  notes?: string;
}

export interface ProviderConfig {
  providerName: string;
  displayName: string;
  isEnabled: boolean;
  isDefault: boolean;
  environment: 'SANDBOX' | 'PRODUCTION';
  supportedCurrencies: string[] | string;
  supportedMethods: PaymentMethodType[] | string;
  minTransactionAmount: number;
  maxTransactionAmount: number;
  dailyTransactionLimit: number;
  feeStructure: {
    fixedFee: number;
    percentageFee: number;
    cap?: number;
  };
  webhookSecretConfigured: boolean;
  capabilities: ProviderCapabilities;
}

export interface PaymentDashboardData {
  totalGrossVolumeNgn: number;
  successfulVolumeNgn: number;
  totalTransactionsCount: number;
  successfulTransactionsCount: number;
  failedTransactionsCount: number;
  pendingTransactionsCount: number;
  refundedTransactionsCount: number;
  totalRefundVolumeNgn: number;
  totalProviderFeesNgn: number;
  successRatePct: number;
  refundRatePct: number;
  averageTransactionValueNgn: number;
  activeReconciliationsCount: number;
  providerHealthList: ProviderHealth[];
  recentTransactions: PaymentTransaction[];
  recentReconciliations: PaymentReconciliationRecord[];
}

// Provider Adapter Parameters & Results
export interface ProviderCreateIntentParams {
  amount: number;
  currency: string;
  reference: string;
  payerPartyId: string;
  payerEmail?: string;
  payerName?: string;
  description: string;
  metadata?: Record<string, any>;
}

export interface ProviderIntentResult {
  providerReference: string;
  providerClientSecret?: string;
  checkoutUrl?: string;
  expiresAt: string;
  feeEstimate: number;
  rawResponse?: Record<string, any>;
}

export interface ProviderInitParams {
  intent: PaymentIntent;
  paymentMethod: PaymentMethodType;
  returnUrl?: string;
  metadata?: Record<string, any>;
}

export interface ProviderInitResult {
  status: PaymentStatus;
  providerReference: string;
  actionRequired?: {
    actionType: 'REDIRECT' | 'DISPLAY_OTP' | 'DISPLAY_TRANSFER_INSTRUCTIONS' | 'DISPLAY_USSD';
    redirectUrl?: string;
    transferDetails?: {
      bankName: string;
      accountNumber: string;
      accountName: string;
      expiresAt?: string;
    };
    ussdCode?: string;
    instructions?: string;
  };
}

export interface ProviderVerifyParams {
  providerReference: string;
  intentReference?: string;
  expectedAmount?: number;
  expectedCurrency?: string;
}

export interface ProviderVerificationResult {
  status: PaymentStatus;
  providerTransactionId: string;
  amount: number;
  currency: string;
  paymentMethod: PaymentMethodType;
  paymentMethodDetails?: {
    maskedPan?: string;
    bankName?: string;
    accountNumber?: string;
    channel?: string;
    authCode?: string;
  };
  feeAmount: number;
  paidAt?: string;
  rawResponse?: Record<string, any>;
}

export interface ProviderRefundParams {
  providerTransactionId: string;
  amount: number;
  currency: string;
  reason: string;
  metadata?: Record<string, any>;
}

export interface ProviderRefundResult {
  status: RefundStatus;
  providerRefundId: string;
  amount: number;
  currency: string;
  rawResponse?: Record<string, any>;
}

export interface ProviderWebhookEvent {
  eventId: string;
  eventType: string;
  providerReference: string;
  status: PaymentStatus;
  amount: number;
  currency: string;
  providerFee: number;
  paidAt?: string;
  paymentMethod?: PaymentMethodType;
  paymentMethodDetails?: Record<string, any>;
  failureReason?: string;
  metadata?: Record<string, any>;
}

/**
 * Universal Provider Adapter Interface.
 * Any payment provider (Madox Sandbox, Sudo Africa in Module 28, Interswitch, NIBSS, etc.)
 * must implement this contract. Core MATIP modules interact ONLY with this interface.
 */
export interface PaymentProviderAdapter {
  readonly providerName: string;
  readonly capabilities: ProviderCapabilities;

  createIntent(params: ProviderCreateIntentParams): Promise<ProviderIntentResult>;
  initializePayment(params: ProviderInitParams): Promise<ProviderInitResult>;
  verifyTransaction(params: ProviderVerifyParams): Promise<ProviderVerificationResult>;
  processRefund(params: ProviderRefundParams): Promise<ProviderRefundResult>;
  parseWebhook(rawBody: string, headers: Record<string, string>): ProviderWebhookEvent;
  verifyWebhookSignature(rawBody: string, signatureHeader: string, secret: string): boolean;
  checkHealth(): Promise<ProviderHealth>;
}
