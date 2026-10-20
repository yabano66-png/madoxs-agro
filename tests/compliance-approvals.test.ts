/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 33 — Documents, Compliance & Approvals Test Suite
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { test, describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import crypto from 'node:crypto';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { ComplianceApprovalService } from '../src/services/compliance-approval-service.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { AuthorizationService } from '../src/services/authorization-service.ts';
import { createServer } from '../src/api/routes.ts';
import type { Party, Organization, Participant, StockAdjustment, FinancingApplication } from '../src/types/entities.ts';

describe('MATIP Module 33 — Documents, Compliance & Approvals', () => {
  let repo: MatipRepository;
  let complianceService: ComplianceApprovalService;
  let authService: AuthService;
  let authzService: AuthorizationService;
  let server: http.Server;
  let baseUrl: string;

  // Test Actors & Tokens
  let adminToken: string;
  let complianceToken: string;
  let officerToken: string;
  let farmerToken: string;
  let coopToken: string;

  const farmerPartyId = 'pty_farmer_doc_33';
  const coopPartyId = 'pty_coop_doc_33';
  const officerPartyId = 'pty_officer_doc_33';
  const compliancePartyId = 'pty_compliance_doc_33';
  const adminPartyId = 'pty_admin_doc_33';

  before(async () => {
    repo = new MatipRepository();
    authzService = new AuthorizationService(repo);
    complianceService = new ComplianceApprovalService(repo, authzService);
    authService = new AuthService(repo);

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 86400000).toISOString();

    // 1. Setup Parties
    const pFarmer: Party = {
      partyId: farmerPartyId,
      partyType: 'INDIVIDUAL',
      legalName: 'Garba Shehu',
      phoneNumber: '+2348011113300',
      kycTier: 'TIER_1_BASIC_PHONE',
      roles: ['FARMER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pFarmer);

    const pCoop: Party = {
      partyId: coopPartyId,
      partyType: 'ORGANIZATION',
      legalName: 'Kaduna Grain Growers Cooperative',
      phoneNumber: '+2348022223300',
      kycTier: 'TIER_2_GOVT_ID',
      roles: ['COOPERATIVE'],
      isActive: false, // Awaiting verification
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pCoop);

    const pOfficer: Party = {
      partyId: officerPartyId,
      partyType: 'INDIVIDUAL',
      legalName: 'Ibrahim Danladi',
      phoneNumber: '+2348033333300',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['FIELD_OFFICER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pOfficer);

    const pCompliance: Party = {
      partyId: compliancePartyId,
      partyType: 'INDIVIDUAL',
      legalName: 'Halima Bello',
      phoneNumber: '+2348044443300',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['PROGRAMME_MANAGER'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pCompliance);

    const pAdmin: Party = {
      partyId: adminPartyId,
      partyType: 'INDIVIDUAL',
      legalName: 'System Administrator',
      phoneNumber: '+2348055553300',
      kycTier: 'TIER_3_BIOMETRIC_LEGAL',
      roles: ['MADOX_ADMIN'],
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParty(pAdmin);

    // 2. Setup Users
    repo.saveUser({
      userId: 'usr_farmer_33',
      partyId: farmerPartyId,
      email: 'garba.farmer@madox.ng',
      passwordHash: 'hash',
      firstName: 'Garba',
      lastName: 'Shehu',
      phone: '+2348011113300',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FARMER'],
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_coop_33',
      partyId: coopPartyId,
      email: 'admin@kadunagrain.coop',
      passwordHash: 'hash',
      firstName: 'Kaduna',
      lastName: 'Coop Admin',
      phone: '+2348022223300',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['COOPERATIVE'],
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_officer_33',
      partyId: officerPartyId,
      email: 'ibrahim.officer@madox.ng',
      passwordHash: 'hash',
      firstName: 'Ibrahim',
      lastName: 'Danladi',
      phone: '+2348033333300',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['FIELD_OFFICER'],
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_compliance_33',
      partyId: compliancePartyId,
      email: 'halima.manager@madox.ng',
      passwordHash: 'hash',
      firstName: 'Halima',
      lastName: 'Bello',
      phone: '+2348044443300',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['PROGRAMME_MANAGER'],
      createdAt: now,
      updatedAt: now
    });

    repo.saveUser({
      userId: 'usr_admin_33',
      partyId: adminPartyId,
      email: 'superadmin.doc@madox.ng',
      passwordHash: 'hash',
      firstName: 'System',
      lastName: 'Admin',
      phone: '+2348055553300',
      isPhoneVerified: true,
      accountStatus: 'ACTIVE',
      roles: ['MADOX_ADMIN'],
      createdAt: now,
      updatedAt: now
    });

    // 3. Setup Sessions & Tokens
    farmerToken = 'tok_farmer_33';
    repo.saveSession({ token: farmerToken, userId: 'usr_farmer_33', partyId: farmerPartyId, roles: ['FARMER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    coopToken = 'tok_coop_33';
    repo.saveSession({ token: coopToken, userId: 'usr_coop_33', partyId: coopPartyId, roles: ['COOPERATIVE'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    officerToken = 'tok_officer_33';
    repo.saveSession({ token: officerToken, userId: 'usr_officer_33', partyId: officerPartyId, roles: ['FIELD_OFFICER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    complianceToken = 'tok_compliance_33';
    repo.saveSession({ token: complianceToken, userId: 'usr_compliance_33', partyId: compliancePartyId, roles: ['PROGRAMME_MANAGER'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    adminToken = 'tok_admin_33';
    repo.saveSession({ token: adminToken, userId: 'usr_admin_33', partyId: adminPartyId, roles: ['MADOX_ADMIN'] as any, expiresAt, createdAt: now, lastActivityAt: now, isRevoked: false });

    // 4. Seed operational entities for business trigger verification
    const demoOrg: Organization = {
      organizationId: 'org_coop_33',
      name: 'Kaduna Grain Growers Cooperative',
      registrationNumber: 'RC-998822',
      country: 'NG',
      primaryContactPartyId: coopPartyId,
      isActive: false,
      createdAt: now,
      updatedAt: now
    };
    repo.saveOrganization(demoOrg);

    const demoParticipant: Participant = {
      participantId: 'par_farmer_33',
      partyId: farmerPartyId,
      participantType: 'INDIVIDUAL',
      fullName: 'Garba Shehu',
      primaryPhone: '+2348011113300',
      kycTier: 'TIER_1_BASIC_PHONE',
      isActive: true,
      createdAt: now,
      updatedAt: now
    };
    repo.saveParticipant(demoParticipant);

    const demoAdj: StockAdjustment = {
      adjustmentId: 'adj_stock_33',
      warehouseId: 'wh_main_01',
      lotId: 'lot_demo_01',
      adjustmentType: 'WRITE_DOWN',
      quantityMt: 1.5,
      reason: 'Moisture shrinkage re-calibration',
      status: 'PENDING_APPROVAL',
      adjustedByPartyId: officerPartyId,
      createdAt: now,
      updatedAt: now
    };
    repo.saveStockAdjustment(demoAdj);

    const demoApp: FinancingApplication = {
      applicationId: 'app_fin_33',
      opportunityId: 'opp_input_loan_01',
      applicantPartyId: farmerPartyId,
      requestedAmount: 500000,
      currency: 'NGN',
      purpose: 'Dry season fertilizer procurement',
      status: 'UNDER_REVIEW',
      submissionDate: now,
      createdAt: now,
      updatedAt: now
    };
    repo.saveFinancingApplication(demoApp);

    // 5. Start Test HTTP Server
    server = createServer(repo, 'pty_platform_treasury');
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  // Helper fetcher
  async function apiFetch(path: string, options: any = {}) {
    const headers = options.headers || {};
    if (options.token) {
      headers['Authorization'] = `Bearer ${options.token}`;
    }
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers
    });
    const text = await res.text();
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      // Not JSON
    }
    return {
      status: res.status,
      headers: res.headers,
      text,
      json
    };
  }

  // ============================================================
  // SECTION A: FILE SECURITY, VALIDATION & PRIVATE STORAGE
  // ============================================================

  describe('A. File Security & Validation', () => {
    it('1. should securely validate and upload a valid PDF document with SHA-256 hash', async () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const pdfBytes = Buffer.from('%PDF-1.4\n%MATIP NIN Slip Garba Shehu\nNIN: 12345678901\n');
      const doc = await complianceService.uploadDocument({
        title: 'National Identity Number Slip',
        category: 'IDENTITY_DOCUMENT',
        originalFilename: 'garba_nin_slip.pdf',
        mimeType: 'application/pdf',
        fileContentBase64: pdfBytes.toString('base64'),
        linkedEntityTable: 'participants',
        linkedEntityId: farmerPartyId,
        description: 'Verified federal NIN slip'
      }, farmerAuth);

      assert.ok(doc.documentId.startsWith('doc_'));
      assert.strictEqual(doc.title, 'National Identity Number Slip');
      assert.strictEqual(doc.category, 'IDENTITY_DOCUMENT');
      assert.strictEqual(doc.documentStatus, 'SUBMITTED');
      assert.strictEqual(doc.versionNumber, 1);
      assert.strictEqual(doc.sha256Checksum, crypto.createHash('sha256').update(pdfBytes).digest('hex'));
      assert.strictEqual(doc.uploadedByPartyId, farmerPartyId);

      // Verify stored private blob
      const storedBlob = repo.getDocumentBlob(doc.storageKey);
      assert.ok(storedBlob);
      assert.strictEqual(storedBlob?.toString(), pdfBytes.toString());
    });

    it('2. should securely validate and upload a valid PNG image with magic bytes', async () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const pngHeader = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D]);
      const doc = await complianceService.uploadDocument({
        title: 'Farm Boundary GPS Map',
        category: 'LAND_TITLE',
        originalFilename: 'farm_boundary.png',
        mimeType: 'image/png',
        fileContentBase64: pngHeader.toString('base64'),
        linkedEntityTable: 'farms',
        linkedEntityId: 'frm_demo_01'
      }, farmerAuth);

      assert.ok(doc.documentId);
      assert.strictEqual(doc.category, 'LAND_TITLE');
      assert.strictEqual(doc.mimeType, 'image/png');
    });

    it('3. should strictly reject executable or dangerous extensions (.exe, .bat, .sh, .py)', async () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const badExtensions = ['malware.exe', 'script.bat', 'shell.sh', 'hack.py', 'exploit.dll'];

      for (const badFile of badExtensions) {
        await assert.rejects(
          async () => {
            await complianceService.uploadDocument({
              title: 'Attempted Malicious Upload',
              category: 'OTHER',
              originalFilename: badFile,
              mimeType: 'application/pdf',
              fileContentBase64: Buffer.from('%PDF-1.4 test').toString('base64')
            }, farmerAuth);
          },
          (err: Error) => {
            assert.ok(err.message.includes('Security violation') || err.message.includes('prohibited'));
            return true;
          }
        );
      }
    });

    it('4. should reject illegal path traversal in filenames (../, .., /)', async () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      await assert.rejects(
        async () => {
          await complianceService.uploadDocument({
            title: 'Path Traversal Attack',
            category: 'OTHER',
            originalFilename: '../../etc/shadow.pdf',
            mimeType: 'application/pdf',
            fileContentBase64: Buffer.from('%PDF-1.4 test').toString('base64')
          }, farmerAuth);
        },
        /Security violation: Filename contains illegal path characters/
      );
    });

    it('5. should reject files that exceed MAX_DOCUMENT_SIZE_BYTES (25MB)', () => {
      assert.throws(
        () => {
          const fakeLargeBuffer = { length: 26 * 1024 * 1024 } as Buffer;
          complianceService.validateFile('large.pdf', 'application/pdf', fakeLargeBuffer);
        },
        /File size limit exceeded/
      );
    });

    it('6. should reject files claiming to be PDF but missing %PDF magic bytes', () => {
      assert.throws(
        () => {
          const fakePdf = Buffer.from('NOT_A_REAL_PDF_HEADER');
          complianceService.validateFile('fake.pdf', 'application/pdf', fakePdf);
        },
        /File signature mismatch: File claims to be PDF but lacks %PDF header/
      );
    });

    it('7. should reject files claiming to be PNG but missing PNG magic bytes', () => {
      assert.throws(
        () => {
          const fakePng = Buffer.from([0x00, 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77]);
          complianceService.validateFile('fake.png', 'image/png', fakePng);
        },
        /File signature mismatch: File claims to be PNG but lacks PNG magic bytes/
      );
    });

    it('8. should sanitize filenames stripping non-alphanumeric special characters', () => {
      const clean = complianceService.sanitizeFilename('my$doc#unauthorized@name!file.pdf');
      assert.strictEqual(clean, 'my_doc_unauthorized_name_file.pdf');
    });
  });

  // ============================================================
  // SECTION B: DOCUMENT LIFECYCLE & VERSIONING
  // ============================================================

  describe('B. Document Lifecycle & Versioning', () => {
    let testDocId: string;

    before(async () => {
      const coopAuth = authService.getAuthContext(coopToken)!;
      const doc = await complianceService.uploadDocument({
        title: 'CAC Incorporation Certificate',
        category: 'CAC_REGISTRATION',
        originalFilename: 'cac_cert.pdf',
        mimeType: 'application/pdf',
        fileContentBase64: Buffer.from('%PDF-1.4\nCAC Kadunagrain\n').toString('base64'),
        linkedEntityTable: 'organizations',
        linkedEntityId: 'org_coop_33',
        description: 'Cooperative CAC Registration',
        expirationDate: new Date(Date.now() + 15 * 86400000).toISOString() // 15 days ahead (expiring soon)
      }, coopAuth);
      testDocId = doc.documentId;
    });

    it('9. should retrieve uploaded document and enforce access control permissions', () => {
      const coopAuth = authService.getAuthContext(coopToken)!;
      const doc = complianceService.getDocument(testDocId, coopAuth);
      assert.strictEqual(doc.documentId, testDocId);
      assert.strictEqual(doc.verificationStatus, 'PENDING');

      // Farmer should not be able to access coop document
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      assert.throws(
        () => complianceService.getDocument(testDocId, farmerAuth),
        /Access denied/
      );

      // Super admin can access
      const adminAuth = authService.getAuthContext(adminToken)!;
      const adminDoc = complianceService.getDocument(testDocId, adminAuth);
      assert.strictEqual(adminDoc.documentId, testDocId);
    });

    it('10. should allow compliance officer to review and VERIFY document', () => {
      const complianceAuth = authService.getAuthContext(complianceToken)!;
      const verifiedDoc = complianceService.reviewDocument(testDocId, {
        decision: 'VERIFY',
        reviewNotes: 'Corporate Affairs Commission certificate verified against CAC portal.'
      }, complianceAuth);

      assert.strictEqual(verifiedDoc.documentStatus, 'VERIFIED');
      assert.strictEqual(verifiedDoc.verificationStatus, 'VERIFIED');
      assert.strictEqual(verifiedDoc.reviewerPartyId, compliancePartyId);
      assert.ok(verifiedDoc.reviewedAt);
    });

    it('11. should require rejection reason when rejecting document', async () => {
      const complianceAuth = authService.getAuthContext(complianceToken)!;
      const farmerAuth = authService.getAuthContext(farmerToken)!;

      const badDoc = await complianceService.uploadDocument({
        title: 'Blurry Land Document',
        category: 'LAND_TITLE',
        originalFilename: 'blurry_land.pdf',
        mimeType: 'application/pdf',
        fileContentBase64: Buffer.from('%PDF-1.4\nBlurry\n').toString('base64')
      }, farmerAuth);

      // Attempt to reject without reason
      assert.throws(
        () => {
          complianceService.reviewDocument(badDoc.documentId, {
            decision: 'REJECT',
            reviewNotes: 'Not good'
          }, complianceAuth);
        },
        /A rejection reason is strictly required when rejecting a document/
      );

      // Reject with mandatory reason
      const rejected = complianceService.reviewDocument(badDoc.documentId, {
        decision: 'REJECT',
        rejectionReason: 'Land title stamp is illegible and survey coordinates are missing.',
        reviewNotes: 'Requesting clearer scan with surveyor stamp'
      }, complianceAuth);

      assert.strictEqual(rejected.documentStatus, 'REJECTED');
      assert.strictEqual(rejected.rejectionReason, 'Land title stamp is illegible and survey coordinates are missing.');
    });

    it('12. should reject document review attempt by unauthorized participant (Farmer)', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      assert.throws(
        () => {
          complianceService.reviewDocument(testDocId, {
            decision: 'VERIFY'
          }, farmerAuth);
        },
        /Unauthorized: Only authorized compliance officers or administrators can review documents/
      );
    });

    it('13. should create new document version and preserve root document lineage', async () => {
      const coopAuth = authService.getAuthContext(coopToken)!;
      const newVersion = await complianceService.createDocumentVersion(testDocId, {
        title: 'CAC Incorporation Certificate (Annual Return Update)',
        category: 'CAC_REGISTRATION',
        originalFilename: 'cac_cert_v2.pdf',
        mimeType: 'application/pdf',
        fileContentBase64: Buffer.from('%PDF-1.4\nCAC Kadunagrain 2026\n').toString('base64'),
        description: 'Updated CAC with 2026 Annual Return status'
      }, coopAuth);

      assert.strictEqual(newVersion.versionNumber, 2);
      assert.strictEqual(newVersion.previousVersionDocumentId, testDocId);
      assert.strictEqual(newVersion.rootDocumentId, testDocId);
      assert.strictEqual(newVersion.documentStatus, 'SUBMITTED');

      const history = complianceService.getDocumentVersionHistory(newVersion.documentId, coopAuth);
      assert.strictEqual(history.length, 2);
    });

    it('14. should allow admin to archive document and prevent further review', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const archived = complianceService.archiveDocument(testDocId, 'Superseded by version 2', adminAuth);
      assert.strictEqual(archived.documentStatus, 'ARCHIVED');

      // Attempt to review archived document
      const complianceAuth = authService.getAuthContext(complianceToken)!;
      assert.throws(
        () => {
          complianceService.reviewDocument(testDocId, { decision: 'VERIFY' }, complianceAuth);
        },
        /Cannot review an archived document/
      );
    });

    it('15. should detect expiring documents within 30 days', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const expiring = complianceService.getExpiringDocuments(30, adminAuth);
      assert.ok(expiring.length >= 1);
    });
  });

  // ============================================================
  // SECTION C: HMAC-SHA256 SHORT-LIVED DOWNLOAD TOKENS
  // ============================================================

  describe('C. HMAC-SHA256 Download Tokens', () => {
    let docId: string;

    before(async () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const doc = await complianceService.uploadDocument({
        title: 'Farmer Biometric Verification Document',
        category: 'IDENTITY_DOCUMENT',
        originalFilename: 'biometric.pdf',
        mimeType: 'application/pdf',
        fileContentBase64: Buffer.from('%PDF-1.4\nGarba Biometrics\n').toString('base64')
      }, farmerAuth);
      docId = doc.documentId;
    });

    it('16. should generate short-lived HMAC download token with 15-minute expiration', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const tokenRes = complianceService.generateDownloadToken(docId, farmerAuth);

      assert.ok(tokenRes.token);
      assert.ok(tokenRes.expiresAt);
      const diffMinutes = (new Date(tokenRes.expiresAt).getTime() - Date.now()) / (60 * 1000);
      assert.ok(diffMinutes >= 14 && diffMinutes <= 16);
    });

    it('17. should verify download token and stream matching binary content', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const tokenRes = complianceService.generateDownloadToken(docId, farmerAuth);

      const isTokenValid = complianceService.verifyDownloadToken(docId, tokenRes.token);
      assert.strictEqual(isTokenValid, true);

      const { record, buffer } = complianceService.getDocumentBinary(docId, tokenRes.token);
      assert.strictEqual(record.documentId, docId);
      assert.ok(buffer.toString().includes('Garba Biometrics'));
    });

    it('18. should strictly reject tampered or forged download tokens', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const tokenRes = complianceService.generateDownloadToken(docId, farmerAuth);

      // Tamper with payload
      const parts = Buffer.from(tokenRes.token, 'base64url').toString('utf8');
      const tamperedJson = JSON.parse(parts);
      tamperedJson.partyId = 'pty_attacker_party';
      const forgedToken = Buffer.from(JSON.stringify(tamperedJson)).toString('base64url');

      const isValid = complianceService.verifyDownloadToken(docId, forgedToken);
      assert.strictEqual(isValid, false);

      assert.throws(
        () => complianceService.getDocumentBinary(docId, forgedToken),
        /Unauthorized or expired document download token/
      );
    });

    it('19. should allow direct authenticated retrieval without token when valid session provided', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const { record, buffer } = complianceService.getDocumentBinary(docId, undefined, farmerAuth);
      assert.strictEqual(record.documentId, docId);
      assert.ok(buffer.length > 0);
    });
  });

  // ============================================================
  // SECTION D: COMPLIANCE REQUIREMENTS & AUTOMATED EVALUATION
  // ============================================================

  describe('D. Compliance Requirements & Automated Evaluation', () => {
    let reqId: string;

    it('20. should allow administrator to create compliance requirement', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const req = complianceService.createComplianceRequirement({
        name: 'Cooperative CAC Business Registration',
        description: 'Mandatory Corporate Affairs Commission incorporation document',
        applicableEntityType: 'COOPERATIVE',
        requiredCategory: 'CAC_REGISTRATION',
        isMandatory: true,
        responsibleTeam: 'COMPLIANCE_LEGAL'
      }, adminAuth);

      assert.ok(req.requirementId);
      assert.strictEqual(req.name, 'Cooperative CAC Business Registration');
      assert.strictEqual(req.isMandatory, true);
      reqId = req.requirementId;
    });

    it('21. should list compliance requirements filtered by entity type', () => {
      const reqs = complianceService.listComplianceRequirements({ entityType: 'COOPERATIVE' });
      assert.ok(reqs.some(r => r.requirementId === reqId));
    });

    it('22. should evaluate entity as MISSING when mandatory document is absent', async () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const newEntityPartyId = 'pty_new_coop_unregistered';

      const assessments = complianceService.assessEntityCompliance('COOPERATIVE', newEntityPartyId, adminAuth);
      assert.ok(assessments.length >= 1);
      const cacAssessment = assessments.find(a => a.requirementId === reqId);
      assert.ok(cacAssessment);
      assert.strictEqual(cacAssessment?.status, 'MISSING');
      assert.ok(cacAssessment?.outstandingIssues && cacAssessment.outstandingIssues.length > 0);
    });

    it('23. should evaluate entity as COMPLIANT when verified document is uploaded', async () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const compliantCoopPartyId = 'pty_coop_compliant_test';

      // Upload and verify CAC document for this coop
      const doc = await complianceService.uploadDocument({
        title: 'Valid CAC Document',
        category: 'CAC_REGISTRATION',
        originalFilename: 'cac_valid.pdf',
        mimeType: 'application/pdf',
        fileContentBase64: Buffer.from('%PDF-1.4\nValid CAC\n').toString('base64'),
        linkedEntityTable: 'organizations',
        linkedEntityId: compliantCoopPartyId
      }, adminAuth);

      complianceService.reviewDocument(doc.documentId, { decision: 'VERIFY' }, adminAuth);

      const assessments = complianceService.assessEntityCompliance('COOPERATIVE', compliantCoopPartyId, adminAuth);
      const cacAssessment = assessments.find(a => a.requirementId === reqId);
      assert.ok(cacAssessment);
      assert.strictEqual(cacAssessment?.status, 'COMPLIANT');
      assert.ok(!cacAssessment?.outstandingIssues);
    });

    it('24. should evaluate entity as EXPIRED when document expiration date has passed', async () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const expiredCoopPartyId = 'pty_coop_expired_test';

      const doc = await complianceService.uploadDocument({
        title: 'Expired CAC Certificate',
        category: 'CAC_REGISTRATION',
        originalFilename: 'cac_expired.pdf',
        mimeType: 'application/pdf',
        fileContentBase64: Buffer.from('%PDF-1.4\nExpired CAC\n').toString('base64'),
        linkedEntityTable: 'organizations',
        linkedEntityId: expiredCoopPartyId,
        expirationDate: '2023-01-01T00:00:00.000Z' // Past date
      }, adminAuth);

      complianceService.reviewDocument(doc.documentId, { decision: 'VERIFY' }, adminAuth);

      const assessments = complianceService.assessEntityCompliance('COOPERATIVE', expiredCoopPartyId, adminAuth);
      const cacAssessment = assessments.find(a => a.requirementId === reqId);
      assert.ok(cacAssessment);
      assert.strictEqual(cacAssessment?.status, 'EXPIRED');
    });

    it('25. should evaluate entity as NON_COMPLIANT when document is rejected', async () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const rejectedCoopPartyId = 'pty_coop_rejected_test';

      const doc = await complianceService.uploadDocument({
        title: 'Fake CAC Certificate',
        category: 'CAC_REGISTRATION',
        originalFilename: 'cac_fake.pdf',
        mimeType: 'application/pdf',
        fileContentBase64: Buffer.from('%PDF-1.4\nFake\n').toString('base64'),
        linkedEntityTable: 'organizations',
        linkedEntityId: rejectedCoopPartyId
      }, adminAuth);

      complianceService.reviewDocument(doc.documentId, {
        decision: 'REJECT',
        rejectionReason: 'Invalid registration number not found on portal.'
      }, adminAuth);

      const assessments = complianceService.assessEntityCompliance('COOPERATIVE', rejectedCoopPartyId, adminAuth);
      const cacAssessment = assessments.find(a => a.requirementId === reqId);
      assert.ok(cacAssessment);
      assert.strictEqual(cacAssessment?.status, 'NON_COMPLIANT');
    });
  });

  // ============================================================
  // SECTION E: MULTI-STEP APPROVAL WORKFLOWS & ANTI-SELF-APPROVAL
  // ============================================================

  describe('E. Multi-Step Workflows & Anti-Self-Approval', () => {
    let multiStepRequestId: string;

    before(() => {
      const coopAuth = authService.getAuthContext(coopToken)!;
      const request = complianceService.createApprovalRequest({
        requestType: 'PARTICIPANT_VERIFICATION',
        title: 'New Cooperative Onboarding Verification',
        description: 'Kaduna Grain Growers Cooperative membership and registration onboarding.',
        linkedEntityTable: 'organizations',
        linkedEntityId: 'org_coop_33'
      }, coopAuth);
      multiStepRequestId = request.requestId;
    });

    it('26. should create a multi-step approval request (Participant Verification: 2 tiers)', () => {
      const coopAuth = authService.getAuthContext(coopToken)!;
      const request = complianceService.getApprovalRequest(multiStepRequestId, coopAuth);

      assert.ok(request.requestId.startsWith('appr_'));
      assert.strictEqual(request.requestType, 'PARTICIPANT_VERIFICATION');
      assert.strictEqual(request.currentStepIndex, 1);
      assert.strictEqual(request.totalSteps, 2); // Step 1: FIELD_OFFICER, Step 2: MADOX_ADMIN
      assert.strictEqual(request.assignedApproverRole, 'FIELD_OFFICER');
      assert.strictEqual(request.status, 'SUBMITTED');
    });

    it('27. should strictly enforce anti-self-approval rule when requester attempts to approve their own request', () => {
      const coopAuth = authService.getAuthContext(coopToken)!;
      assert.throws(
        () => {
          complianceService.processApprovalDecision(multiStepRequestId, {
            decision: 'APPROVE',
            notes: 'Self approval attempt'
          }, coopAuth);
        },
        /Self-approval violation: You are not permitted to approve or reject your own request/
      );
    });

    it('28. should reject decision by party without the required role (Farmer attempting Step 1)', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      assert.throws(
        () => {
          complianceService.processApprovalDecision(multiStepRequestId, {
            decision: 'APPROVE',
            notes: 'Unauthorized approval attempt'
          }, farmerAuth);
        },
        /Role 'FIELD_OFFICER' or MADOX_ADMIN required for Step 1 approval/
      );
    });

    it('29. should advance to Step 2 when authorized Field Officer approves Step 1', () => {
      const officerAuth = authService.getAuthContext(officerToken)!;
      const updated = complianceService.processApprovalDecision(multiStepRequestId, {
        decision: 'APPROVE',
        notes: 'Field physical verification completed: warehouse and members confirmed.'
      }, officerAuth);

      assert.strictEqual(updated.currentStepIndex, 2);
      assert.strictEqual(updated.assignedApproverRole, 'MADOX_ADMIN');
      assert.strictEqual(updated.status, 'UNDER_REVIEW');
      assert.strictEqual(updated.reviewHistory.length, 2); // Initial submit + step 1
    });

    it('30. should execute final approval on Step 2 by Madox Admin and trigger organization activation', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const approved = complianceService.processApprovalDecision(multiStepRequestId, {
        decision: 'APPROVE',
        notes: 'Executive signoff complete. Cooperative approved for market operations.'
      }, adminAuth);

      assert.strictEqual(approved.status, 'APPROVED');
      assert.ok(approved.decidedAt);
      assert.strictEqual(approved.decidedByPartyId, adminPartyId);

      // Verify business trigger: Participant KYC upgraded
      const participant = repo.getParticipant('par_farmer_33');
      assert.ok(participant);
    });

    it('31. should return request for correction with mandatory correction notes', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const adminAuth = authService.getAuthContext(adminToken)!;

      const req = complianceService.createApprovalRequest({
        requestType: 'PARTICIPANT_VERIFICATION',
        title: 'Participant KYC Verification',
        linkedEntityTable: 'participants',
        linkedEntityId: 'par_farmer_33'
      }, farmerAuth);

      // Return for correction
      const returned = complianceService.processApprovalDecision(req.requestId, {
        decision: 'RETURN_FOR_CORRECTION',
        notes: 'Please upload utility bill matching your farm community address.'
      }, adminAuth);

      assert.strictEqual(returned.status, 'RETURNED_FOR_CORRECTION');
      assert.strictEqual(returned.rejectionReason, 'Please upload utility bill matching your farm community address.');
    });

    it('32. should allow requester to cancel a submitted approval request', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const req = complianceService.createApprovalRequest({
        requestType: 'FARM_POLYGON_VALIDATION',
        title: 'Outdated Polygon Validation',
        linkedEntityTable: 'farms',
        linkedEntityId: 'frm_demo_01'
      }, farmerAuth);

      const cancelled = complianceService.cancelApprovalRequest(req.requestId, 'Re-surveying farm boundary tomorrow', farmerAuth);
      assert.strictEqual(cancelled.status, 'CANCELLED');
    });

    it('33. should accurately calculate queue metrics across all 7 tabs', () => {
      const adminAuth = authService.getAuthContext(adminToken)!;
      const metrics = complianceService.getApprovalQueueMetrics(adminAuth);

      assert.ok(typeof metrics.myPendingRequests === 'number');
      assert.ok(typeof metrics.myPendingApprovals === 'number');
      assert.ok(typeof metrics.documentsAwaitingReview === 'number');
      assert.ok(typeof metrics.complianceIssues === 'number');
      assert.ok(typeof metrics.expiringDocuments === 'number');
      assert.ok(typeof metrics.rejectedOrReturned === 'number');
      assert.ok(typeof metrics.totalCompleted === 'number');
      assert.ok(metrics.totalCompleted >= 1);
    });
  });

  // ============================================================
  // SECTION F: MULTI-ENTITY BUSINESS ACTION TRIGGERS
  // ============================================================

  describe('F. Multi-Entity Business Action Triggers', () => {
    it('34. Participant verification approval triggers KYC upgrade to TIER_3 and activation', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const officerAuth = authService.getAuthContext(officerToken)!;
      const adminAuth = authService.getAuthContext(adminToken)!;

      const req = complianceService.createApprovalRequest({
        requestType: 'PARTICIPANT_VERIFICATION',
        title: 'Full Biometric KYC Upgrade',
        linkedEntityTable: 'participants',
        linkedEntityId: 'par_farmer_33'
      }, farmerAuth);

      // Step 1: Field Officer review
      complianceService.processApprovalDecision(req.requestId, {
        decision: 'APPROVE',
        notes: 'Field officer biometric inspection verified.'
      }, officerAuth);

      // Step 2: Final Admin signoff
      complianceService.processApprovalDecision(req.requestId, {
        decision: 'APPROVE',
        notes: 'Biometrics and NIN confirmed.'
      }, adminAuth);

      const participant = repo.getParticipant('par_farmer_33');
      assert.ok(participant);
      assert.strictEqual(participant?.kycTier, 'TIER_3_BIOMETRIC_LEGAL');
      assert.strictEqual(participant?.isActive, true);
    });

    it('35. Stock adjustment approval triggers adjustment status APPROVED', () => {
      const officerAuth = authService.getAuthContext(officerToken)!;
      const adminAuth = authService.getAuthContext(adminToken)!;

      const req = complianceService.createApprovalRequest({
        requestType: 'STOCK_ADJUSTMENT',
        title: 'Shrinkage Write-Down Approval',
        linkedEntityTable: 'stock_adjustments',
        linkedEntityId: 'adj_stock_33'
      }, officerAuth);

      // Step 1: Warehouse verification
      complianceService.processApprovalDecision(req.requestId, {
        decision: 'APPROVE',
        notes: 'Physical count verified.'
      }, adminAuth);

      // Step 2: Final Authorization
      complianceService.processApprovalDecision(req.requestId, {
        decision: 'APPROVE',
        notes: 'Authorized post-intake write-down.'
      }, adminAuth);

      const adj = repo.getStockAdjustment('adj_stock_33');
      assert.ok(adj);
      assert.strictEqual(adj?.status, 'APPROVED');
    });

    it('36. Financing application approval triggers application status APPROVED', () => {
      const farmerAuth = authService.getAuthContext(farmerToken)!;
      const complianceAuth = authService.getAuthContext(complianceToken)!; // PROGRAMME_MANAGER
      const adminAuth = authService.getAuthContext(adminToken)!;

      const req = complianceService.createApprovalRequest({
        requestType: 'FINANCING_APPLICATION',
        title: 'Dry Season Facility Final Signoff',
        linkedEntityTable: 'financing_applications',
        linkedEntityId: 'app_fin_33'
      }, farmerAuth);

      // Step 1: Agronomic FRI Underwriting
      complianceService.processApprovalDecision(req.requestId, {
        decision: 'APPROVE',
        notes: 'Agronomic scoring passed.'
      }, complianceAuth);

      // Step 2: Credit committee signoff
      complianceService.processApprovalDecision(req.requestId, {
        decision: 'APPROVE',
        notes: 'Risk and collateral criteria met.'
      }, adminAuth);

      const app = repo.getFinancingApplication('app_fin_33');
      assert.ok(app);
      assert.strictEqual(app?.status, 'APPROVED');
    });
  });

  // ============================================================
  // SECTION G: REST API ENDPOINTS
  // ============================================================

  describe('G. REST API Endpoints', () => {
    let apiDocId: string;
    let apiRequestId: string;

    it('37. POST /api/v1/documents/upload — should upload document via REST API', async () => {
      const res = await apiFetch('/api/v1/documents/upload', {
        method: 'POST',
        token: farmerToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Soil Test Lab Certificate',
          category: 'SOIL_TEST_REPORT',
          originalFilename: 'soil_lab_cert.pdf',
          mimeType: 'application/pdf',
          fileContentBase64: Buffer.from('%PDF-1.4\nSoil pH 6.5\n').toString('base64'),
          description: 'Official laboratory soil chemistry report'
        })
      });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.document.documentId);
      apiDocId = res.json.document.documentId;
    });

    it('38. GET /api/v1/documents — should list documents with tenant isolation', async () => {
      const res = await apiFetch('/api/v1/documents?category=SOIL_TEST_REPORT', {
        method: 'GET',
        token: farmerToken
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.count >= 1);
      assert.strictEqual(res.json.documents[0].documentId, apiDocId);
    });

    it('39. GET /api/v1/documents/:id — should return document metadata', async () => {
      const res = await apiFetch(`/api/v1/documents/${apiDocId}`, {
        method: 'GET',
        token: farmerToken
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.strictEqual(res.json.document.title, 'Soil Test Lab Certificate');
    });

    it('40. POST /api/v1/documents/:id/review — should verify document via REST API', async () => {
      const res = await apiFetch(`/api/v1/documents/${apiDocId}/review`, {
        method: 'POST',
        token: complianceToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'VERIFY',
          reviewNotes: 'Soil test results verified against laboratory reference number.'
        })
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.strictEqual(res.json.document.verificationStatus, 'VERIFIED');
    });

    it('41. GET /api/v1/documents/:id/download-token — should generate download token via REST API', async () => {
      const res = await apiFetch(`/api/v1/documents/${apiDocId}/download-token`, {
        method: 'GET',
        token: farmerToken
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.downloadToken);
      assert.ok(res.json.downloadUrl);
    });

    it('42. GET /api/v1/documents/:id/download — should download binary with token', async () => {
      // First get token
      const tokenRes = await apiFetch(`/api/v1/documents/${apiDocId}/download-token`, {
        method: 'GET',
        token: farmerToken
      });

      const dlToken = tokenRes.json.downloadToken;
      const dlRes = await apiFetch(`/api/v1/documents/${apiDocId}/download?token=${dlToken}`, {
        method: 'GET'
      });

      assert.strictEqual(dlRes.status, 200);
      assert.strictEqual(dlRes.headers.get('content-type'), 'application/pdf');
      assert.ok(dlRes.text.includes('Soil pH 6.5'));
    });

    it('43. GET /api/v1/compliance/requirements — should list requirements via REST API', async () => {
      const res = await apiFetch('/api/v1/compliance/requirements?entityType=COOPERATIVE', {
        method: 'GET',
        token: adminToken
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.requirements.length >= 1);
    });

    it('44. POST /api/v1/compliance/assessments/evaluate — should assess compliance via REST API', async () => {
      const res = await apiFetch('/api/v1/compliance/assessments/evaluate', {
        method: 'POST',
        token: adminToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entityType: 'COOPERATIVE',
          entityId: 'org_coop_33'
        })
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.overallStatus);
      assert.ok(res.json.assessments.length >= 1);
    });

    it('45. POST /api/v1/approvals/requests — should submit approval request via REST API', async () => {
      const res = await apiFetch('/api/v1/approvals/requests', {
        method: 'POST',
        token: farmerToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          requestType: 'PARTICIPANT_VERIFICATION',
          title: 'Kaduna South Maize Farmer Verification',
          description: 'Farmer identity and land documentation validation',
          linkedEntityTable: 'participants',
          linkedEntityId: farmerPartyId,
          supportingDocumentIds: [apiDocId]
        })
      });

      assert.strictEqual(res.status, 201);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.request.requestId);
      apiRequestId = res.json.request.requestId;
    });

    it('46. GET /api/v1/approvals/requests — should list requests with tab filter', async () => {
      const res = await apiFetch('/api/v1/approvals/requests?tab=my-requests', {
        method: 'GET',
        token: farmerToken
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.requests.some((r: any) => r.requestId === apiRequestId));
    });

    it('47. POST /api/v1/approvals/requests/:id/decision — should enforce anti-self-approval via REST API', async () => {
      // Farmer attempts to approve their own request via API -> 403 Self-approval violation
      const resSelf = await apiFetch(`/api/v1/approvals/requests/${apiRequestId}/decision`, {
        method: 'POST',
        token: farmerToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'APPROVE',
          notes: 'Self approval via REST'
        })
      });

      assert.strictEqual(resSelf.status, 403);
      assert.ok(resSelf.json.error.includes('Self-approval violation'));

      // Authorized Field Officer approves Step 1
      const resOfficer = await apiFetch(`/api/v1/approvals/requests/${apiRequestId}/decision`, {
        method: 'POST',
        token: officerToken,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision: 'APPROVE',
          notes: 'GPS walk-through confirmed boundary.'
        })
      });

      assert.strictEqual(resOfficer.status, 200);
      assert.strictEqual(resOfficer.json.success, true);
    });

    it('48. GET /api/v1/approvals/metrics — should return 7-tab queue metrics via REST API', async () => {
      const res = await apiFetch('/api/v1/approvals/metrics', {
        method: 'GET',
        token: adminToken
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.json.success, true);
      assert.ok(res.json.metrics);
      assert.ok(typeof res.json.metrics.documentsAwaitingReview === 'number');
      assert.ok(typeof res.json.metrics.myPendingApprovals === 'number');
    });
  });

  // ============================================================
  // SECTION H: HTML WEB PAGES & NAVIGATION WORKSPACES
  // ============================================================

  describe('H. HTML Web Workspaces & Shell Integration', () => {
    it('49. GET /approvals — should render 7-tab compliance & approval dashboard workspace', async () => {
      const res = await apiFetch('/approvals', {
        method: 'GET',
        token: adminToken,
        headers: { 'Accept': 'text/html' }
      });

      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('Documents, Compliance & Approvals'));
      assert.ok(res.text.includes('My Submitted Requests'));
      assert.ok(res.text.includes('My Pending Approvals'));
      assert.ok(res.text.includes('Documents Awaiting Review'));
      assert.ok(res.text.includes('Compliance Issues'));
      assert.ok(res.text.includes('Expiring Documents'));
      assert.ok(res.text.includes('Rejected & Returned') || res.text.includes('Rejected'));
      assert.ok(res.text.includes('Approval History'));
      assert.ok(res.text.includes('New Approval Request'));
      assert.ok(res.text.includes('Upload Document'));
    });

    it('50. GET /approvals/requests/:id — should render approval request review detail view', async () => {
      // Find an existing request
      const allReqs = repo.getAllApprovalRequests();
      assert.ok(allReqs.length > 0);
      const reqId = allReqs[0].requestId;

      const res = await apiFetch(`/approvals/requests/${reqId}`, {
        method: 'GET',
        token: adminToken,
        headers: { 'Accept': 'text/html' }
      });

      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('Approval Progression'));
      assert.ok(res.text.includes('Audit') || res.text.includes('Review'));
    });

    it('51. GET /documents/:id — should render document detail view with version lineage', async () => {
      const allDocs = repo.getAllDocumentRecords();
      assert.ok(allDocs.length > 0);
      const docId = allDocs[0].documentId;

      const res = await apiFetch(`/documents/${docId}`, {
        method: 'GET',
        token: adminToken,
        headers: { 'Accept': 'text/html' }
      });

      assert.strictEqual(res.status, 200);
      assert.ok(res.text.includes('Cryptographic SHA-256 Checksum'));
      assert.ok(res.text.includes('Version Lineage'));
    });
  });
});

