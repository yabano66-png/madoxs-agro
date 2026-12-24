/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 33 — Documents, Compliance & Approvals Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import crypto from 'node:crypto';
import path from 'node:path';
import type { MatipRepository } from '../database/in-memory-store.ts';
import type { AuthorizationService } from './authorization-service.ts';
import type {
  DocumentRecord,
  DocumentCategory,
  DocumentStatus,
  DocumentVerificationStatus,
  UploadDocumentInput,
  ReviewDocumentInput,
  DocumentFilterOptions,
  ComplianceRequirement,
  ComplianceAssessment,
  ComplianceFilterOptions,
  ApprovalRequest,
  ApprovalWorkflowRule,
  ApprovalRequestType,
  ApprovalRequestStatus,
  CreateApprovalRequestInput,
  ProcessApprovalDecisionInput,
  ApprovalFilterOptions,
  ApprovalQueueMetrics
} from '../types/compliance-approvals.ts';

// Allowed MIME types and extensions
export const ALLOWED_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain'
]);

export const ALLOWED_DOCUMENT_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.csv',
  '.xlsx',
  '.docx',
  '.txt'
]);

export const DANGEROUS_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.sh', '.php', '.js', '.vbs', '.py', '.dll', '.bin', '.msi', '.com', '.scr', '.ps1'
]);

export const MAX_DOCUMENT_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

const TOKEN_SECRET = process.env.MATIP_DOC_SECRET || 'matip_secure_document_token_salt_2026_xyz';

export class ComplianceApprovalService {
  private readonly repo: MatipRepository;
  private readonly authService: AuthorizationService;

  constructor(repo: MatipRepository, authService: AuthorizationService) {
    this.repo = repo;
    this.authService = authService;
  }

  // ============================================================
  // CONTEXT & AUTH HELPERS
  // ============================================================

  public extractContext(authContext: any): { userId: string; partyId: string; roles: string[]; organizationId?: string; projectId?: string } {
    const userId = authContext?.userId || authContext?.user?.userId || '';
    const partyId = authContext?.partyId || authContext?.party?.partyId || authContext?.user?.partyId || '';
    const roles = authContext?.roles || authContext?.user?.roles || [];
    const organizationId = authContext?.organizationId || authContext?.organization?.organizationId || undefined;
    const projectId = authContext?.projectId || undefined;
    return { userId, partyId, roles, organizationId, projectId };
  }

  public isAdmin(authContext: any): boolean {
    const ctx = this.extractContext(authContext);
    return ctx.roles.includes('MADOX_ADMIN');
  }

  public isComplianceReviewer(authContext: any): boolean {
    const ctx = this.extractContext(authContext);
    return ctx.roles.includes('MADOX_ADMIN') || ctx.roles.includes('FIELD_OFFICER') || ctx.roles.includes('PROGRAMME_MANAGER') || ctx.roles.includes('FINANCIER');
  }

  // ============================================================
  // 1. SECURE FILE VALIDATION & STORAGE
  // ============================================================

  public validateFile(filename: string, mimeType: string, fileBuffer: Buffer): void {
    if (!filename || typeof filename !== 'string') {
      throw new Error('Invalid file: Original filename is required.');
    }

    // 1. Path traversal prevention
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\') || filename.includes('\0')) {
      throw new Error('Security violation: Filename contains illegal path characters.');
    }

    // 2. Extension validation
    const ext = path.extname(filename).toLowerCase();
    if (DANGEROUS_EXTENSIONS.has(ext)) {
      throw new Error(`Security violation: Executable or dangerous file extension '${ext}' is strictly prohibited.`);
    }

    if (!ALLOWED_DOCUMENT_EXTENSIONS.has(ext)) {
      throw new Error(`Unsupported file type: Extension '${ext}' is not permitted. Allowed: ${Array.from(ALLOWED_DOCUMENT_EXTENSIONS).join(', ')}`);
    }

    // 3. MIME type allowlist
    const normalizedMime = mimeType.toLowerCase().trim();
    if (!ALLOWED_DOCUMENT_MIME_TYPES.has(normalizedMime)) {
      throw new Error(`Unsupported MIME type: '${mimeType}' is not permitted.`);
    }

    // 4. File size check
    if (fileBuffer.length > MAX_DOCUMENT_SIZE_BYTES) {
      throw new Error(`File size limit exceeded: Upload is ${(fileBuffer.length / (1024 * 1024)).toFixed(2)} MB (maximum allowed is 25 MB).`);
    }

    if (fileBuffer.length === 0) {
      throw new Error('Invalid file: File content is empty.');
    }

    // 5. Magic bytes verification & executable header rejection
    // Reject DOS/PE executable (starts with 'MZ')
    if (fileBuffer.length >= 2 && fileBuffer[0] === 0x4D && fileBuffer[1] === 0x5A) {
      throw new Error('Security violation: Executable binary detected.');
    }
    // Reject ELF executable (starts with 0x7F, 'E', 'L', 'F')
    if (fileBuffer.length >= 4 && fileBuffer[0] === 0x7F && fileBuffer[1] === 0x45 && fileBuffer[2] === 0x4C && fileBuffer[3] === 0x46) {
      throw new Error('Security violation: ELF binary detected.');
    }

    // Match magic bytes for known formats
    if (ext === '.pdf') {
      const header = fileBuffer.subarray(0, 5).toString('ascii');
      if (!header.startsWith('%PDF-')) {
        throw new Error('File signature mismatch: File claims to be PDF but lacks %PDF header.');
      }
    } else if (ext === '.png') {
      const pngHeader = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
      const match = pngHeader.every((b, i) => fileBuffer[i] === b);
      if (!match) {
        throw new Error('File signature mismatch: File claims to be PNG but lacks PNG magic bytes.');
      }
    } else if (ext === '.jpg' || ext === '.jpeg') {
      if (fileBuffer[0] !== 0xFF || fileBuffer[1] !== 0xD8 || fileBuffer[2] !== 0xFF) {
        throw new Error('File signature mismatch: File claims to be JPEG but lacks JPEG SOI marker.');
      }
    }
  }

  public sanitizeFilename(filename: string): string {
    const base = path.basename(filename);
    const ext = path.extname(base).toLowerCase();
    const nameWithoutExt = path.basename(base, ext);
    const cleanName = nameWithoutExt.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 60);
    return `${cleanName}${ext}`;
  }

  public generateSecureStorageKey(sanitizedFilename: string): string {
    const rand = crypto.randomBytes(8).toString('hex');
    const timestamp = Date.now();
    return `docs/${timestamp}_${rand}_${sanitizedFilename}`;
  }

  // ============================================================
  // 2. DOCUMENT MANAGEMENT LIFECYCLE
  // ============================================================

  public async uploadDocument(input: UploadDocumentInput, authContext: any): Promise<DocumentRecord> {
    const ctx = this.extractContext(authContext);
    if (!ctx.partyId) {
      throw new Error('Authentication required: Valid user party is required to upload documents.');
    }

    if (!input.title?.trim()) {
      throw new Error('Document title is required.');
    }

    if (!input.category) {
      throw new Error('Document category is required.');
    }

    // Decode or generate simulated buffer
    let fileBuffer: Buffer;
    if (input.fileContentBase64) {
      fileBuffer = Buffer.from(input.fileContentBase64, 'base64');
    } else {
      // Create simulated binary document buffer with safe test header
      const ext = path.extname(input.originalFilename).toLowerCase();
      if (ext === '.pdf') {
        fileBuffer = Buffer.from(`%PDF-1.4\n%MATIP Secure Test Document\n${input.title}\nUploaded by ${ctx.partyId}\n`);
      } else if (ext === '.png') {
        fileBuffer = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D]);
      } else {
        fileBuffer = Buffer.from(`MATIP Document: ${input.title}\nTimestamp: ${new Date().toISOString()}`);
      }
    }

    // Validate file
    this.validateFile(input.originalFilename, input.mimeType, fileBuffer);

    const safeFilename = this.sanitizeFilename(input.originalFilename);
    const storageKey = this.generateSecureStorageKey(safeFilename);
    const sha256Checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');

    // Store private binary
    this.repo.saveDocumentBlob(storageKey, fileBuffer);

    const documentId = `doc_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    const doc: DocumentRecord = {
      documentId,
      title: input.title.trim(),
      documentType: input.category,
      category: input.category,
      description: input.description?.trim(),
      linkedEntityTable: input.linkedEntityTable,
      linkedEntityId: input.linkedEntityId,
      originalFilename: safeFilename,
      mimeType: input.mimeType,
      fileSizeBytes: fileBuffer.length,
      storageKey,
      storageUri: `/api/v1/documents/${documentId}/download`,
      sha256Checksum,
      uploadedByPartyId: ctx.partyId,
      documentStatus: 'SUBMITTED',
      verificationStatus: 'PENDING',
      expirationDate: input.expirationDate,
      versionNumber: 1,
      rootDocumentId: documentId,
      organizationId: input.organizationId || ctx.organizationId,
      projectId: input.projectId || ctx.projectId,
      createdAt: now,
      updatedAt: now
    };

    this.repo.saveDocumentRecord(doc);

    // If linked to entity, save attachment relation as well
    if (input.linkedEntityTable && input.linkedEntityId) {
      this.repo.saveDocumentAttachment({
        attachmentId: `att_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
        documentId,
        entityTable: input.linkedEntityTable,
        entityId: input.linkedEntityId,
        attachedAt: now
      });
    }

    this.repo.recordAudit('Document.Uploaded', documentId, {
      title: doc.title,
      category: doc.category,
      sha256Checksum,
      uploadedByPartyId: ctx.partyId,
      linkedEntityTable: doc.linkedEntityTable,
      linkedEntityId: doc.linkedEntityId
    });

    return doc;
  }

  public getDocument(documentId: string, authContext: any): DocumentRecord {
    const doc = this.repo.getDocumentRecord(documentId);
    if (!doc) {
      throw new Error(`Document '${documentId}' not found.`);
    }

    this.assertDocumentAccess(doc, authContext);
    return doc;
  }

  public assertDocumentAccess(doc: DocumentRecord, authContext: any): void {
    const ctx = this.extractContext(authContext);

    // 1. Super Admin has unrestricted access
    if (ctx.roles.includes('MADOX_ADMIN')) return;

    // 2. Owner / Uploader
    if (doc.uploadedByPartyId === ctx.partyId) return;

    // 3. Linked to user's entity
    if (doc.linkedEntityId === ctx.partyId) return;

    // 4. Same Organization
    if (ctx.organizationId && doc.organizationId && ctx.organizationId === doc.organizationId) {
      return;
    }

    // 5. Compliance review staff (FIELD_OFFICER, PROGRAMME_MANAGER, CUSTOMER_CARE)
    if (ctx.roles.some(r => ['FIELD_OFFICER', 'PROGRAMME_MANAGER', 'CUSTOMER_CARE', 'FINANCIER'].includes(r))) {
      if (!doc.organizationId || (ctx.organizationId && doc.organizationId === ctx.organizationId)) {
        return;
      }
    }

    throw new Error(`Access denied: You are not authorized to view document '${doc.documentId}'.`);
  }

  public listDocuments(options: DocumentFilterOptions, authContext: any): DocumentRecord[] {
    const ctx = this.extractContext(authContext);
    let docs = this.repo.getAllDocumentRecords();

    // Enforce role isolation
    if (!ctx.roles.includes('MADOX_ADMIN')) {
      docs = docs.filter(doc => {
        if (doc.uploadedByPartyId === ctx.partyId) return true;
        if (doc.linkedEntityId === ctx.partyId) return true;
        if (ctx.organizationId && doc.organizationId === ctx.organizationId) return true;
        if (ctx.roles.some(r => ['FIELD_OFFICER', 'PROGRAMME_MANAGER', 'CUSTOMER_CARE', 'FINANCIER'].includes(r))) {
          return !doc.organizationId || doc.organizationId === ctx.organizationId;
        }
        return false;
      });
    }

    if (options.category) {
      docs = docs.filter(d => d.category === options.category);
    }

    if (options.status) {
      docs = docs.filter(d => d.documentStatus === options.status);
    }

    if (options.verificationStatus) {
      docs = docs.filter(d => d.verificationStatus === options.verificationStatus);
    }

    if (options.linkedEntityTable) {
      docs = docs.filter(d => d.linkedEntityTable === options.linkedEntityTable);
    }

    if (options.linkedEntityId) {
      docs = docs.filter(d => d.linkedEntityId === options.linkedEntityId);
    }

    if (options.organizationId) {
      docs = docs.filter(d => d.organizationId === options.organizationId);
    }

    if (options.uploadedByPartyId) {
      docs = docs.filter(d => d.uploadedByPartyId === options.uploadedByPartyId);
    }

    if (options.isExpired) {
      const now = new Date().toISOString();
      docs = docs.filter(d => d.expirationDate && d.expirationDate < now);
    }

    if (options.searchQuery?.trim()) {
      const q = options.searchQuery.toLowerCase().trim();
      docs = docs.filter(d =>
        d.title.toLowerCase().includes(q) ||
        d.originalFilename?.toLowerCase().includes(q) ||
        d.category?.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q)
      );
    }

    return docs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public reviewDocument(documentId: string, input: ReviewDocumentInput, authContext: any): DocumentRecord {
    const ctx = this.extractContext(authContext);
    if (!this.isComplianceReviewer(authContext)) {
      throw new Error('Unauthorized: Only authorized compliance officers or administrators can review documents.');
    }

    const doc = this.repo.getDocumentRecord(documentId);
    if (!doc) {
      throw new Error(`Document '${documentId}' not found.`);
    }

    if (doc.documentStatus === 'ARCHIVED') {
      throw new Error('Cannot review an archived document.');
    }

    const now = new Date().toISOString();

    if (input.decision === 'VERIFY') {
      doc.documentStatus = 'VERIFIED';
      doc.verificationStatus = 'VERIFIED';
      doc.reviewerPartyId = ctx.partyId;
      doc.reviewedAt = now;
      doc.reviewNotes = input.reviewNotes?.trim() || 'Verified successfully.';
      doc.rejectionReason = undefined;
      doc.updatedAt = now;
    } else if (input.decision === 'REJECT') {
      if (!input.rejectionReason?.trim()) {
        throw new Error('A rejection reason is strictly required when rejecting a document.');
      }
      doc.documentStatus = 'REJECTED';
      doc.verificationStatus = 'REJECTED';
      doc.reviewerPartyId = ctx.partyId;
      doc.reviewedAt = now;
      doc.rejectionReason = input.rejectionReason.trim();
      doc.reviewNotes = input.reviewNotes?.trim();
      doc.updatedAt = now;
    } else {
      throw new Error(`Invalid decision: '${input.decision}'. Must be 'VERIFY' or 'REJECT'.`);
    }

    this.repo.updateDocumentRecord(doc);
    this.repo.recordAudit('Document.Reviewed', doc.documentId, {
      decision: input.decision,
      reviewerPartyId: ctx.partyId,
      rejectionReason: doc.rejectionReason,
      reviewNotes: doc.reviewNotes
    });

    return doc;
  }

  public async createDocumentVersion(previousDocumentId: string, input: UploadDocumentInput, authContext: any): Promise<DocumentRecord> {
    const prevDoc = this.repo.getDocumentRecord(previousDocumentId);
    if (!prevDoc) {
      throw new Error(`Previous document '${previousDocumentId}' not found.`);
    }

    this.assertDocumentAccess(prevDoc, authContext);

    // Create new document version
    const newDoc = await this.uploadDocument(input, authContext);
    const newVersionNumber = (prevDoc.versionNumber || 1) + 1;

    newDoc.versionNumber = newVersionNumber;
    newDoc.previousVersionDocumentId = prevDoc.documentId;
    newDoc.rootDocumentId = prevDoc.rootDocumentId || prevDoc.documentId;
    newDoc.linkedEntityTable = prevDoc.linkedEntityTable || input.linkedEntityTable;
    newDoc.linkedEntityId = prevDoc.linkedEntityId || input.linkedEntityId;
    this.repo.updateDocumentRecord(newDoc);

    this.repo.recordAudit('Document.VersionCreated', newDoc.documentId, {
      previousVersionDocumentId: prevDoc.documentId,
      versionNumber: newVersionNumber,
      rootDocumentId: newDoc.rootDocumentId
    });

    return newDoc;
  }

  public getDocumentVersionHistory(documentId: string, authContext: any): DocumentRecord[] {
    const doc = this.getDocument(documentId, authContext);
    const allDocs = this.repo.getAllDocumentRecords();
    const rootId = doc.rootDocumentId || doc.documentId;
    return allDocs
      .filter(d => (d.rootDocumentId === rootId || d.documentId === rootId))
      .sort((a, b) => (a.versionNumber || 1) - (b.versionNumber || 1));
  }

  public archiveDocument(documentId: string, reason: string, authContext: any): DocumentRecord {
    const ctx = this.extractContext(authContext);
    if (!this.isAdmin(authContext)) {
      throw new Error('Unauthorized: Only administrators can archive documents.');
    }

    const doc = this.repo.getDocumentRecord(documentId);
    if (!doc) {
      throw new Error(`Document '${documentId}' not found.`);
    }

    doc.documentStatus = 'ARCHIVED';
    doc.reviewNotes = (doc.reviewNotes ? doc.reviewNotes + ' | ' : '') + `Archived: ${reason}`;
    doc.updatedAt = new Date().toISOString();

    this.repo.updateDocumentRecord(doc);
    this.repo.recordAudit('Document.Archived', doc.documentId, {
      archivedByPartyId: ctx.partyId,
      reason
    });

    return doc;
  }

  // ============================================================
  // SECURE DOWNLOAD TOKEN GENERATION & VERIFICATION
  // ============================================================

  public generateDownloadToken(documentId: string, authContext: any): { token: string; expiresAt: string } {
    const doc = this.repo.getDocumentRecord(documentId);
    if (!doc) throw new Error(`Document '${documentId}' not found.`);

    this.assertDocumentAccess(doc, authContext);
    const ctx = this.extractContext(authContext);

    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString(); // 15 mins
    const payload = `${documentId}:${ctx.partyId}:${expiresAt}`;
    const signature = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
    const token = Buffer.from(JSON.stringify({ documentId, partyId: ctx.partyId, expiresAt, signature })).toString('base64url');

    return { token, expiresAt };
  }

  public verifyDownloadToken(documentId: string, token: string): boolean {
    try {
      const decoded = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
      if (decoded.documentId !== documentId) return false;
      if (new Date(decoded.expiresAt).getTime() < Date.now()) return false;

      const payload = `${decoded.documentId}:${decoded.partyId}:${decoded.expiresAt}`;
      const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
      return crypto.timingSafeEqual(Buffer.from(decoded.signature, 'hex'), Buffer.from(expectedSig, 'hex'));
    } catch {
      return false;
    }
  }

  public getDocumentBinary(documentId: string, token?: string, authContext?: any): { record: DocumentRecord; buffer: Buffer } {
    const doc = this.repo.getDocumentRecord(documentId);
    if (!doc) throw new Error(`Document '${documentId}' not found.`);

    // If token provided, verify token; otherwise verify authContext
    if (token) {
      if (!this.verifyDownloadToken(documentId, token)) {
        throw new Error('Unauthorized or expired document download token.');
      }
    } else if (authContext) {
      this.assertDocumentAccess(doc, authContext);
    } else {
      throw new Error('Authentication or download token required.');
    }

    const buffer = doc.storageKey ? this.repo.getDocumentBlob(doc.storageKey) : undefined;
    if (!buffer) {
      // Generate standard fallback stream buffer from checksum
      const fallback = Buffer.from(`%PDF-1.4\n%MATIP AUTHORITATIVE RECORD ARCHIVE\nDocument: ${doc.title}\nID: ${doc.documentId}\nChecksum: ${doc.sha256Checksum}\n`);
      return { record: doc, buffer: fallback };
    }

    return { record: doc, buffer };
  }

  public getExpiringDocuments(withinDays?: number, authContext?: any): DocumentRecord[] {
    const resolvedDays =
      withinDays ??
      this.repo.getEffectiveConfigNumber(
        'notifications.expiry_reminder_lead_days',
        { organizationId: authContext?.organizationId },
        30
      );
    const docs = this.listDocuments({}, authContext);
    const now = Date.now();
    const threshold = now + resolvedDays * 24 * 60 * 60 * 1000;

    return docs.filter(d => {
      if (!d.expirationDate) return false;
      const exp = new Date(d.expirationDate).getTime();
      return exp >= now && exp <= threshold;
    });
  }

  // ============================================================
  // 3. COMPLIANCE MANAGEMENT
  // ============================================================

  public createComplianceRequirement(
    input: {
      name: string;
      description: string;
      applicableEntityType: any;
      requiredCategory: DocumentCategory;
      isMandatory: boolean;
      organizationId?: string;
      projectId?: string;
      responsibleTeam?: string;
      expirationGraceDays?: number;
    },
    authContext: any
  ): ComplianceRequirement {
    if (!this.isAdmin(authContext)) {
      throw new Error('Unauthorized: Only administrators can create compliance requirements.');
    }

    if (!input.name?.trim()) throw new Error('Requirement name is required.');
    if (!input.applicableEntityType) throw new Error('Applicable entity type is required.');
    if (!input.requiredCategory) throw new Error('Required document category is required.');

    const requirementId = `req_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    const req: ComplianceRequirement = {
      requirementId,
      name: input.name.trim(),
      description: input.description?.trim() || '',
      applicableEntityType: input.applicableEntityType,
      requiredCategory: input.requiredCategory,
      isMandatory: Boolean(input.isMandatory),
      organizationId: input.organizationId,
      projectId: input.projectId,
      responsibleTeam: input.responsibleTeam || 'COMPLIANCE_LEGAL',
      expirationGraceDays: input.expirationGraceDays || 0,
      createdAt: now,
      updatedAt: now
    };

    this.repo.saveComplianceRequirement(req);
    return req;
  }

  public listComplianceRequirements(options?: ComplianceFilterOptions, authContext?: any): ComplianceRequirement[] {
    let reqs = this.repo.getAllComplianceRequirements();
    if (options?.entityType) {
      reqs = reqs.filter(r => r.applicableEntityType === options.entityType);
    }
    if (options?.organizationId) {
      reqs = reqs.filter(r => !r.organizationId || r.organizationId === options.organizationId);
    }
    if (options?.projectId) {
      reqs = reqs.filter(r => !r.projectId || r.projectId === options.projectId);
    }
    if (options?.isMandatory !== undefined) {
      reqs = reqs.filter(r => r.isMandatory === options.isMandatory);
    }
    return reqs;
  }

  public assessEntityCompliance(entityType: string, entityId: string, authContext: any): ComplianceAssessment[] {
    // 1. Find all applicable requirements
    const requirements = this.listComplianceRequirements({ entityType: entityType as any }, authContext);

    // 2. Find all documents linked to this entity
    const allDocs = this.repo.getAllDocumentRecords().filter(d =>
      d.linkedEntityId === entityId ||
      d.uploadedByPartyId === entityId
    );

    const now = new Date().toISOString();
    const assessments: ComplianceAssessment[] = [];

    for (const req of requirements) {
      const matchingDocs = allDocs.filter(d => d.category === req.requiredCategory && d.documentStatus !== 'ARCHIVED');
      const assessmentId = `cmp_${entityType.toLowerCase()}_${entityId}_${req.requirementId}`;

      let status: any = 'MISSING';
      const evidenceDocIds: string[] = matchingDocs.map(d => d.documentId);
      const issues: string[] = [];

      if (matchingDocs.length === 0) {
        status = req.isMandatory ? 'MISSING' : 'NOT_REQUIRED';
        if (req.isMandatory) issues.push(`Missing mandatory evidence: ${req.name}`);
      } else {
        // Inspect latest document
        const latestDoc = matchingDocs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

        if (latestDoc.expirationDate && new Date(latestDoc.expirationDate).getTime() < Date.now()) {
          status = 'EXPIRED';
          issues.push(`Document '${latestDoc.title}' expired on ${latestDoc.expirationDate.split('T')[0]}.`);
        } else if (latestDoc.documentStatus === 'REJECTED') {
          status = 'NON_COMPLIANT';
          issues.push(`Document rejected: ${latestDoc.rejectionReason || 'Non-compliant with standard'}`);
        } else if (latestDoc.documentStatus === 'VERIFIED') {
          status = 'COMPLIANT';
        } else {
          status = 'UNDER_REVIEW';
        }
      }

      const assessment: ComplianceAssessment = {
        assessmentId,
        requirementId: req.requirementId,
        requirementName: req.name,
        entityType,
        entityId,
        status,
        isMandatory: req.isMandatory,
        evidenceDocumentIds: evidenceDocIds,
        outstandingIssues: issues.length > 0 ? issues : undefined,
        lastAssessedAt: now,
        createdAt: now,
        updatedAt: now
      };

      this.repo.saveComplianceAssessment(assessment);
      assessments.push(assessment);
    }

    return assessments;
  }

  public listComplianceIssues(filter?: ComplianceFilterOptions, authContext?: any): ComplianceAssessment[] {
    let assessments = this.repo.getAllComplianceAssessments();
    if (filter?.entityType) {
      assessments = assessments.filter(a => a.entityType === filter.entityType);
    }
    if (filter?.entityId) {
      assessments = assessments.filter(a => a.entityId === filter.entityId);
    }
    if (filter?.status) {
      assessments = assessments.filter(a => a.status === filter.status);
    } else {
      // Default to non-compliant, missing, and expired
      assessments = assessments.filter(a => ['MISSING', 'NON_COMPLIANT', 'EXPIRED', 'UNDER_REVIEW'].includes(a.status));
    }
    return assessments;
  }

  // ============================================================
  // 4. APPROVAL WORKFLOWS ENGINE
  // ============================================================

  public createApprovalRequest(input: CreateApprovalRequestInput, authContext: any): ApprovalRequest {
    const ctx = this.extractContext(authContext);
    if (!ctx.partyId) {
      throw new Error('Authentication required to submit approval request.');
    }

    if (!input.title?.trim()) throw new Error('Approval request title is required.');
    if (!input.requestType) throw new Error('Approval request type is required.');
    if (!input.linkedEntityTable || !input.linkedEntityId) {
      throw new Error('Linked business entity table and entity ID are required.');
    }

    // Find rule for this request type
    const rule = this.repo.getApprovalRule(input.requestType, input.organizationId || ctx.organizationId, input.projectId);
    const steps = rule ? rule.steps : [
      { stepIndex: 1, stepName: 'Administrative Review & Signoff', requiredRole: 'MADOX_ADMIN' as const, disallowSelfApproval: true }
    ];

    const requestId = `appr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();

    const request: ApprovalRequest = {
      requestId,
      requestType: input.requestType,
      title: input.title.trim(),
      description: input.description?.trim(),
      linkedEntityTable: input.linkedEntityTable,
      linkedEntityId: input.linkedEntityId,
      requestingPartyId: ctx.partyId,
      organizationId: input.organizationId || ctx.organizationId,
      projectId: input.projectId || ctx.projectId,
      status: 'SUBMITTED',
      currentStepIndex: 1,
      totalSteps: steps.length,
      assignedApproverRole: steps[0].requiredRole,
      supportingDocumentIds: input.supportingDocumentIds || [],
      reviewHistory: [
        {
          stepIndex: 1,
          actorPartyId: ctx.partyId,
          actorRole: ctx.roles[0] || 'REQUESTER',
          action: 'SUBMIT',
          notes: input.description || 'Request submitted for review.',
          timestamp: now
        }
      ],
      submissionDate: now,
      createdAt: now,
      updatedAt: now
    };

    this.repo.saveApprovalRequest(request);
    this.repo.recordAudit('Approval.Submitted', requestId, {
      requestType: request.requestType,
      title: request.title,
      requestingPartyId: request.requestingPartyId,
      linkedEntityTable: request.linkedEntityTable,
      linkedEntityId: request.linkedEntityId
    });

    return request;
  }

  private assertAuthenticated(ctx: { userId: string; partyId: string; roles: string[] }): void {
    if (!ctx.userId && !ctx.partyId && ctx.roles.length === 0) {
      throw new Error('Unauthorized: Authentication context is required for approval operations.');
    }
  }

  private canViewRequest(req: ApprovalRequest, ctx: { userId: string; partyId: string; roles: string[] }): boolean {
    if (ctx.roles.includes('MADOX_ADMIN')) return true;
    if (req.requestingPartyId && req.requestingPartyId === ctx.partyId) return true;
    if (req.assignedApproverPartyId && req.assignedApproverPartyId === ctx.partyId) return true;
    if (req.assignedApproverRole && ctx.roles.includes(req.assignedApproverRole as any)) return true;
    if (req.reviewHistory?.some(h => h.actorPartyId && h.actorPartyId === ctx.partyId)) return true;
    return false;
  }

  public getApprovalRequest(requestId: string, authContext: any): ApprovalRequest {
    const ctx = this.extractContext(authContext);
    this.assertAuthenticated(ctx);
    const req = this.repo.getApprovalRequest(requestId);
    if (!req) throw new Error(`Approval request '${requestId}' not found.`);
    if (!this.canViewRequest(req, ctx)) {
      throw new Error('Access Denied: You are not authorized to view this approval request.');
    }
    return req;
  }

  public listApprovalRequests(filter: ApprovalFilterOptions, authContext: any): ApprovalRequest[] {
    const ctx = this.extractContext(authContext);
    this.assertAuthenticated(ctx);
    let requests = this.repo.getAllApprovalRequests().filter(r => this.canViewRequest(r, ctx));

    // Tab-based queue filters (every tab remains scoped to requests the caller may view)
    if (filter.tab === 'my-requests') {
      requests = requests.filter(r => r.requestingPartyId === ctx.partyId);
    } else if (filter.tab === 'pending') {
      requests = requests.filter(r => {
        if (!['SUBMITTED', 'UNDER_REVIEW'].includes(r.status)) return false;
        // Explicit assignment is binding: only the assigned party may action the pending request.
        if (r.assignedApproverPartyId && r.assignedApproverPartyId !== ctx.partyId) return false;
        // Anti-self-approval: a requester never sees their own request in an actionable queue.
        if (r.requestingPartyId === ctx.partyId) return false;
        // Administrators retain oversight of pending requests that are not explicitly assigned to someone else.
        if (ctx.roles.includes('MADOX_ADMIN')) return true;
        // User holds the assigned role
        if (r.assignedApproverRole && ctx.roles.includes(r.assignedApproverRole as any)) return true;
        // Unassigned-role requests are actionable by the explicit assignee only
        return !!r.assignedApproverPartyId && r.assignedApproverPartyId === ctx.partyId;
      });
    } else if (filter.tab === 'rejected') {
      requests = requests.filter(r => ['REJECTED', 'RETURNED_FOR_CORRECTION'].includes(r.status));
    } else if (filter.tab === 'history') {
      requests = requests.filter(r => ['APPROVED', 'REJECTED', 'CANCELLED'].includes(r.status));
    }

    if (filter.requestType) {
      requests = requests.filter(r => r.requestType === filter.requestType);
    }

    if (filter.status) {
      requests = requests.filter(r => r.status === filter.status);
    }

    if (filter.linkedEntityTable) {
      requests = requests.filter(r => r.linkedEntityTable === filter.linkedEntityTable);
    }

    if (filter.linkedEntityId) {
      requests = requests.filter(r => r.linkedEntityId === filter.linkedEntityId);
    }

    return requests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public assignApprovalRequest(requestId: string, assignedPartyId: string, authContext: any): ApprovalRequest {
    const ctx = this.extractContext(authContext);
    if (!this.isAdmin(authContext)) {
      throw new Error('Unauthorized: Only administrators can assign approval requests.');
    }

    const req = this.repo.getApprovalRequest(requestId);
    if (!req) throw new Error(`Approval request '${requestId}' not found.`);

    req.assignedApproverPartyId = assignedPartyId;
    req.status = 'UNDER_REVIEW';
    req.updatedAt = new Date().toISOString();

    req.reviewHistory.push({
      stepIndex: req.currentStepIndex,
      actorPartyId: ctx.partyId,
      actorRole: ctx.roles[0],
      action: 'ASSIGN',
      notes: `Assigned to party ${assignedPartyId}`,
      timestamp: req.updatedAt
    });

    this.repo.saveApprovalRequest(req);
    this.repo.recordAudit('Approval.Assigned', req.requestId, { assignedPartyId });
    return req;
  }

  public processApprovalDecision(
    requestId: string,
    input: ProcessApprovalDecisionInput,
    authContext: any
  ): ApprovalRequest {
    const ctx = this.extractContext(authContext);
    this.assertAuthenticated(ctx);
    const req = this.repo.getApprovalRequest(requestId);
    if (!req) throw new Error(`Approval request '${requestId}' not found.`);

    if (!['SUBMITTED', 'UNDER_REVIEW'].includes(req.status)) {
      throw new Error(`Invalid state transition: Cannot decide on request with status '${req.status}'.`);
    }

    // 1. Anti-Self-Approval Enforcement (no exemption, including administrators)
    const rule = this.repo.getApprovalRule(req.requestType, req.organizationId, req.projectId);
    const currentStepDef = rule?.steps[req.currentStepIndex - 1];

    const disallowSelf = currentStepDef?.disallowSelfApproval !== false;
    if (disallowSelf && req.requestingPartyId && req.requestingPartyId === ctx.partyId) {
      throw new Error('Self-approval violation: You are not permitted to approve or reject your own request.');
    }

    // 2. Explicit assignee enforcement
    if (req.assignedApproverPartyId && req.assignedApproverPartyId !== ctx.partyId) {
      throw new Error('Unauthorized: This approval request is assigned to a different approver.');
    }

    // 2. Role Enforcement
    const requiredRole = currentStepDef?.requiredRole || req.assignedApproverRole;
    if (requiredRole && !ctx.roles.includes(requiredRole as any) && !ctx.roles.includes('MADOX_ADMIN')) {
      throw new Error(`Unauthorized: Role '${requiredRole}' or MADOX_ADMIN required for Step ${req.currentStepIndex} approval.`);
    }

    const now = new Date().toISOString();

    if (input.decision === 'APPROVE') {
      if (req.currentStepIndex < req.totalSteps) {
        // Multi-level intermediate approval
        req.currentStepIndex += 1;
        req.status = 'UNDER_REVIEW';
        if (rule && rule.steps[req.currentStepIndex - 1]) {
          req.assignedApproverRole = rule.steps[req.currentStepIndex - 1].requiredRole;
        }

        req.reviewHistory.push({
          stepIndex: req.currentStepIndex - 1,
          actorPartyId: ctx.partyId,
          actorRole: ctx.roles[0] || 'APPROVER',
          action: 'APPROVE',
          notes: input.notes || `Step ${req.currentStepIndex - 1} approved. Advanced to step ${req.currentStepIndex}.`,
          timestamp: now
        });
      } else {
        // Final Approval!
        req.status = 'APPROVED';
        req.decidedAt = now;
        req.decidedByPartyId = ctx.partyId;
        req.reviewNotes = input.notes || 'Approved successfully.';

        req.reviewHistory.push({
          stepIndex: req.currentStepIndex,
          actorPartyId: ctx.partyId,
          actorRole: ctx.roles[0] || 'APPROVER',
          action: 'APPROVE',
          notes: input.notes || 'Final approval granted.',
          timestamp: now
        });

        // Trigger backend action execution
        this.executeApprovedAction(req);
      }
    } else if (input.decision === 'REJECT') {
      if (!input.rejectionReason?.trim()) {
        throw new Error('A rejection reason is strictly required when rejecting an approval request.');
      }

      req.status = 'REJECTED';
      req.decidedAt = now;
      req.decidedByPartyId = ctx.partyId;
      req.rejectionReason = input.rejectionReason.trim();
      req.reviewNotes = input.notes?.trim();

      req.reviewHistory.push({
        stepIndex: req.currentStepIndex,
        actorPartyId: ctx.partyId,
        actorRole: ctx.roles[0] || 'APPROVER',
        action: 'REJECT',
        notes: `Rejected: ${input.rejectionReason}`,
        timestamp: now
      });
    } else if (input.decision === 'RETURN_FOR_CORRECTION') {
      const reason = input.rejectionReason || input.notes;
      if (!reason?.trim()) {
        throw new Error('Correction notes or reasons are required when returning a request.');
      }

      req.status = 'RETURNED_FOR_CORRECTION';
      req.rejectionReason = reason.trim();
      req.reviewNotes = input.notes?.trim();

      req.reviewHistory.push({
        stepIndex: req.currentStepIndex,
        actorPartyId: ctx.partyId,
        actorRole: ctx.roles[0] || 'APPROVER',
        action: 'RETURN_FOR_CORRECTION',
        notes: `Returned for correction: ${reason}`,
        timestamp: now
      });
    } else {
      throw new Error(`Invalid decision: '${input.decision}'.`);
    }

    req.updatedAt = now;
    this.repo.saveApprovalRequest(req);

    this.repo.recordAudit('Approval.Decided', req.requestId, {
      decision: input.decision,
      status: req.status,
      currentStepIndex: req.currentStepIndex,
      decidedByPartyId: ctx.partyId
    });

    return req;
  }

  public cancelApprovalRequest(requestId: string, reason: string, authContext: any): ApprovalRequest {
    const ctx = this.extractContext(authContext);
    const req = this.repo.getApprovalRequest(requestId);
    if (!req) throw new Error(`Approval request '${requestId}' not found.`);

    if (req.requestingPartyId !== ctx.partyId && !this.isAdmin(authContext)) {
      throw new Error('Unauthorized: Only the requester or an administrator can cancel this request.');
    }

    if (!['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RETURNED_FOR_CORRECTION'].includes(req.status)) {
      throw new Error(`Cannot cancel request with status '${req.status}'.`);
    }

    const now = new Date().toISOString();
    req.status = 'CANCELLED';
    req.reviewNotes = (req.reviewNotes ? req.reviewNotes + ' | ' : '') + `Cancelled: ${reason}`;
    req.updatedAt = now;

    req.reviewHistory.push({
      stepIndex: req.currentStepIndex,
      actorPartyId: ctx.partyId,
      actorRole: ctx.roles[0] || 'REQUESTER',
      action: 'CANCEL',
      notes: reason || 'Cancelled by requester.',
      timestamp: now
    });

    this.repo.saveApprovalRequest(req);
    this.repo.recordAudit('Approval.Cancelled', req.requestId, { reason, cancelledByPartyId: ctx.partyId });
    return req;
  }

  private executeApprovedAction(req: ApprovalRequest): void {
    // 1. Participant verification
    if (req.requestType === 'PARTICIPANT_VERIFICATION') {
      const participant = this.repo.getParticipant(req.linkedEntityId);
      if (participant) {
        participant.kycTier = 'TIER_3_BIOMETRIC_LEGAL';
        participant.isActive = true;
        this.repo.saveParticipant(participant);
      }
    }
    // 2. Organization verification
    else if (req.requestType === 'ORGANIZATION_VERIFICATION') {
      const org = this.repo.getOrganization(req.linkedEntityId);
      if (org) {
        org.isActive = true;
        this.repo.saveOrganization(org);
      }
    }
    // 3. Stock adjustment
    else if (req.requestType === 'STOCK_ADJUSTMENT') {
      const adj = this.repo.getStockAdjustment(req.linkedEntityId);
      if (adj) {
        adj.status = 'APPROVED';
        this.repo.saveStockAdjustment(adj);
      }
    }
    // 4. Financing application
    else if (req.requestType === 'FINANCING_APPLICATION') {
      const app = this.repo.getFinancingApplication(req.linkedEntityId);
      if (app) {
        app.status = 'APPROVED';
        this.repo.saveFinancingApplication(app);
      }
    }
  }

  // ============================================================
  // 5. QUEUE & METRICS DASHBOARD
  // ============================================================

  public getApprovalQueueMetrics(authContext: any): ApprovalQueueMetrics {
    const ctx = this.extractContext(authContext);
    const allReqs = this.repo.getAllApprovalRequests();
    const allDocs = this.repo.getAllDocumentRecords();
    const allAssessments = this.repo.getAllComplianceAssessments();

    const myPendingRequests = allReqs.filter(r =>
      r.requestingPartyId === ctx.partyId &&
      ['SUBMITTED', 'UNDER_REVIEW'].includes(r.status)
    ).length;

    const myPendingApprovals = allReqs.filter(r => {
      if (!['SUBMITTED', 'UNDER_REVIEW'].includes(r.status)) return false;
      if (ctx.roles.includes('MADOX_ADMIN')) return true;
      if (r.assignedApproverRole && ctx.roles.includes(r.assignedApproverRole as any)) {
        return r.requestingPartyId !== ctx.partyId;
      }
      return false;
    }).length;

    const documentsAwaitingReview = allDocs.filter(d =>
      ['SUBMITTED', 'UNDER_REVIEW'].includes(d.documentStatus || '')
    ).length;

    const complianceIssues = allAssessments.filter(a =>
      ['MISSING', 'NON_COMPLIANT', 'EXPIRED'].includes(a.status)
    ).length;

    const now = Date.now();
    const thirtyDaysAhead = now + 30 * 24 * 60 * 60 * 1000;
    const expiringDocuments = allDocs.filter(d => {
      if (!d.expirationDate) return false;
      const t = new Date(d.expirationDate).getTime();
      return t >= now && t <= thirtyDaysAhead;
    }).length;

    const rejectedOrReturned = allReqs.filter(r =>
      ['REJECTED', 'RETURNED_FOR_CORRECTION'].includes(r.status)
    ).length;

    const totalCompleted = allReqs.filter(r =>
      ['APPROVED', 'REJECTED', 'CANCELLED'].includes(r.status)
    ).length;

    return {
      myPendingRequests,
      myPendingApprovals,
      documentsAwaitingReview,
      complianceIssues,
      expiringDocuments,
      rejectedOrReturned,
      totalCompleted
    };
  }
}
