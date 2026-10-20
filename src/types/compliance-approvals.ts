/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 33 — Documents, Compliance & Approvals Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { RoleCode } from './entities.ts';

// ============================================================
// 1. DOCUMENT MANAGEMENT TYPES
// ============================================================

export type DocumentCategory =
  | 'IDENTITY_VERIFICATION'
  | 'ORGANIZATION_REGISTRATION'
  | 'PROJECT_AGREEMENT'
  | 'LAND_RECORD'
  | 'FARM_INSPECTION'
  | 'SUPPLIER_AGREEMENT'
  | 'COMMODITY_QUALITY_CERT'
  | 'PROCUREMENT_RECORD'
  | 'TRANSPORT_POD'
  | 'INVOICE_RECEIPT'
  | 'FINANCING_EVIDENCE'
  | 'COMPLIANCE_CERTIFICATE'
  | 'OTHER';

export type DocumentStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'ARCHIVED';

export type DocumentVerificationStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'NOT_REQUIRED';

export interface DocumentRecord {
  documentId: string;
  title: string;
  documentType: string;
  mimeType: string;
  fileSizeBytes: number;
  storageUri: string;
  sha256Checksum: string;
  uploadedByPartyId: string;
  createdAt: string;

  // Module 33 Extensions
  category?: DocumentCategory;
  description?: string;
  linkedEntityTable?: string;
  linkedEntityId?: string;
  originalFilename?: string;
  storageKey?: string;
  documentStatus?: DocumentStatus;
  verificationStatus?: DocumentVerificationStatus;
  expirationDate?: string;
  versionNumber?: number;
  previousVersionDocumentId?: string;
  rootDocumentId?: string;
  reviewerPartyId?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  reviewNotes?: string;
  organizationId?: string;
  projectId?: string;
  updatedAt?: string;
}

export interface DocumentAttachment {
  attachmentId: string;
  documentId: string;
  entityTable: string;
  entityId: string;
  attachedAt: string;
}

export interface UploadDocumentInput {
  title: string;
  category: DocumentCategory;
  description?: string;
  linkedEntityTable?: string;
  linkedEntityId?: string;
  originalFilename: string;
  mimeType: string;
  fileContentBase64?: string;
  fileSizeBytes: number;
  expirationDate?: string;
  organizationId?: string;
  projectId?: string;
}

export interface ReviewDocumentInput {
  decision: 'VERIFY' | 'REJECT';
  reviewNotes?: string;
  rejectionReason?: string;
}

export interface DocumentFilterOptions {
  category?: DocumentCategory;
  status?: DocumentStatus;
  verificationStatus?: DocumentVerificationStatus;
  linkedEntityTable?: string;
  linkedEntityId?: string;
  organizationId?: string;
  projectId?: string;
  uploadedByPartyId?: string;
  searchQuery?: string;
  isExpired?: boolean;
}

// ============================================================
// 2. COMPLIANCE MANAGEMENT TYPES
// ============================================================

export type ComplianceApplicableEntity =
  | 'FARMER'
  | 'VENDOR'
  | 'BUYER'
  | 'ORGANIZATION'
  | 'FARM'
  | 'PROJECT'
  | 'COMMODITY_LOT'
  | 'LOGISTICS'
  | 'FINANCING'
  | 'PAYMENT'
  | 'PARTICIPANT';

export type ComplianceStatus =
  | 'NOT_REQUIRED'
  | 'MISSING'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'COMPLIANT'
  | 'NON_COMPLIANT'
  | 'EXPIRED';

export interface ComplianceRequirement {
  requirementId: string;
  name: string;
  description: string;
  applicableEntityType: ComplianceApplicableEntity;
  requiredCategory: DocumentCategory;
  isMandatory: boolean;
  organizationId?: string;
  projectId?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  responsibleTeam?: string;
  expirationGraceDays?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceAssessment {
  assessmentId: string;
  requirementId: string;
  requirementName: string;
  entityType: string;
  entityId: string;
  organizationId?: string;
  projectId?: string;
  status: ComplianceStatus;
  isMandatory: boolean;
  evidenceDocumentIds: string[];
  reviewedByPartyId?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  outstandingIssues?: string[];
  lastAssessedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplianceFilterOptions {
  entityType?: string;
  entityId?: string;
  organizationId?: string;
  projectId?: string;
  status?: ComplianceStatus;
  isMandatory?: boolean;
}

// ============================================================
// 3. APPROVAL WORKFLOW TYPES
// ============================================================

export type ApprovalRequestType =
  | 'PARTICIPANT_VERIFICATION'
  | 'ORGANIZATION_VERIFICATION'
  | 'FARM_VERIFICATION'
  | 'SUPPLIER_ONBOARDING'
  | 'QUALITY_EXCEPTION'
  | 'PROCUREMENT_REQUEST'
  | 'STOCK_ADJUSTMENT'
  | 'DELIVERY_EXCEPTION'
  | 'REFUND_REQUEST'
  | 'SETTLEMENT_ADJUSTMENT'
  | 'FINANCING_APPLICATION'
  | 'COMPLIANCE_EXCEPTION'
  | 'OTHER';

export type ApprovalRequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'RETURNED_FOR_CORRECTION'
  | 'CANCELLED';

export type ApprovalAction =
  | 'SUBMIT'
  | 'ASSIGN'
  | 'APPROVE'
  | 'REJECT'
  | 'RETURN_FOR_CORRECTION'
  | 'CANCEL';

export interface ApprovalHistoryEntry {
  stepIndex: number;
  actorPartyId: string;
  actorRole: string;
  action: ApprovalAction;
  notes?: string;
  timestamp: string;
}

export interface ApprovalStepDefinition {
  stepIndex: number;
  stepName: string;
  requiredRole: RoleCode;
  disallowSelfApproval?: boolean;
}

export interface ApprovalWorkflowRule {
  ruleId: string;
  requestType: ApprovalRequestType;
  organizationId?: string;
  projectId?: string;
  steps: ApprovalStepDefinition[];
  autoTriggerAction?: boolean;
  createdAt: string;
}

export interface ApprovalRequest {
  requestId: string;
  requestType: ApprovalRequestType;
  title: string;
  description?: string;
  linkedEntityTable: string;
  linkedEntityId: string;
  requestingPartyId: string;
  organizationId?: string;
  projectId?: string;
  status: ApprovalRequestStatus;
  currentStepIndex: number;
  totalSteps: number;
  assignedApproverPartyId?: string;
  assignedApproverRole?: RoleCode;
  reviewNotes?: string;
  rejectionReason?: string;
  supportingDocumentIds: string[];
  reviewHistory: ApprovalHistoryEntry[];
  submissionDate: string;
  decidedAt?: string;
  decidedByPartyId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApprovalRequestInput {
  requestType: ApprovalRequestType;
  title: string;
  description?: string;
  linkedEntityTable: string;
  linkedEntityId: string;
  supportingDocumentIds?: string[];
  organizationId?: string;
  projectId?: string;
}

export interface ProcessApprovalDecisionInput {
  decision: 'APPROVE' | 'REJECT' | 'RETURN_FOR_CORRECTION';
  notes?: string;
  rejectionReason?: string;
}

export interface ApprovalFilterOptions {
  requestType?: ApprovalRequestType;
  status?: ApprovalRequestStatus;
  requestingPartyId?: string;
  assignedApproverPartyId?: string;
  assignedApproverRole?: RoleCode;
  organizationId?: string;
  projectId?: string;
  linkedEntityTable?: string;
  linkedEntityId?: string;
  tab?: 'my-requests' | 'pending' | 'documents' | 'compliance' | 'expiring' | 'rejected' | 'history' | 'all';
}

// ============================================================
// 4. QUEUE & METRICS SUMMARY
// ============================================================

export interface ApprovalQueueMetrics {
  myPendingRequests: number;
  myPendingApprovals: number;
  documentsAwaitingReview: number;
  complianceIssues: number;
  expiringDocuments: number;
  rejectedOrReturned: number;
  totalCompleted: number;
}
