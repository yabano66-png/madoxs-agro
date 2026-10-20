/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Standalone Web & REST API HTTP Server
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { MatipRepository } from './database/in-memory-store.ts';
import { createServer } from './api/routes.ts';
import { AuthService } from './services/auth-service.ts';
import type { Party, Farm, Wallet, RoleCode } from './types/entities.ts';

const repo = new MatipRepository();
const authService = new AuthService(repo);
const treasuryPartyId = 'pty_madox_treasury';
const port = parseInt(process.env.PORT || '3000', 10);

async function seedVerifiedAccount(input: {
  firstName: string;
  middleName?: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  password: string;
  role: RoleCode;
  accountType?: 'PERSONAL' | 'VENDOR' | 'ORGANIZATION';
  extraRoles?: RoleCode[];
}) {
  const existingUser = repo.getUserByEmail(input.email);
  if (existingUser) {
    existingUser.accountStatus = 'ACTIVE';
    existingUser.onboardingCompleted = true;
    existingUser.onboardingStep = 'COMPLETED';
    existingUser.failedLoginAttempts = 0;
    existingUser.lockedUntil = null;
    if (input.accountType && !existingUser.accountType) {
      existingUser.accountType = input.accountType;
    }
    repo.saveUser(existingUser);
    const existingParty = repo.getParty(existingUser.partyId);
    if (existingParty) {
      if (input.extraRoles && input.extraRoles.length > 0) {
        existingParty.roles = Array.from(new Set([input.role, ...input.extraRoles]));
      } else {
        existingParty.roles = [input.role];
      }
      existingParty.kycStatus = 'VERIFIED';
      repo.saveParty(existingParty);
      return { user: existingUser, party: existingParty };
    }
  }

  const reg = await authService.register(
    {
      firstName: input.firstName,
      middleName: input.middleName,
      lastName: input.lastName,
      email: input.email,
      phoneNumber: input.phoneNumber,
      password: input.password,
      confirmPassword: input.password,
      initialRole: input.role,
      accountType: input.accountType,
      termsAccepted: true
    },
    { allowPrivileged: true }
  );
  const otp = repo.getLatestOtpForUser(reg.user.userId);
  if (otp) authService.verifyOtp(reg.user.userId, otp.code);

  const user = repo.getUser(reg.user.userId);
  if (user) {
    user.accountStatus = 'ACTIVE';
    user.onboardingCompleted = true;
    user.onboardingStep = 'COMPLETED';
    if (input.accountType) {
      user.accountType = input.accountType;
    }
    if (!user.identityVerification?.verified) {
      user.identityVerification = {
        verified: true,
        method: 'NIN',
        idNumber: '11223344556',
        verifiedAt: new Date().toISOString()
      };
    }
    repo.saveUser(user);
  }

  const party = repo.getParty(reg.party.partyId);
  if (party) {
    if (input.extraRoles && input.extraRoles.length > 0) {
      party.roles = Array.from(new Set([input.role, ...input.extraRoles]));
    }
    party.kycStatus = 'VERIFIED';
    party.settlementAccounts = [
      {
        accountType: 'BANK',
        bankOrNetworkCode: '058',
        accountNumber: '0123456789',
        accountName: `${input.firstName} ${input.lastName}`,
        currency: 'NGN',
        isPrimary: true
      }
    ];
    repo.saveParty(party);
  }
  return reg;
}

async function bootstrap() {
  console.log('='.repeat(78));
  console.log(' MADOX AGRICULTURAL TRANSACTION & INTELLIGENCE PLATFORM (MATIP)');
  console.log(' Starting Native Web & REST API Server (Modules 1–41)');
  console.log(' Company: Madox Consulting Ltd');
  console.log('='.repeat(78));

  // 0. Enable runtime persistence first so any registered accounts & sessions are loaded before seeding
  repo.enableRuntimePersistence();

  // 1. Seed Treasury
  repo.saveParty({
    partyId: treasuryPartyId,
    partyType: 'ORGANIZATION',
    legalName: 'Madox Consulting Ltd Treasury',
    phoneNumber: '+2349167041994',
    kycTier: 'TIER_3_BIOMETRIC_LEGAL',
    roles: ['MADOX_ADMIN'],
    isActive: true,
    settlementAccount: {
      channel: 'BANK_TRANSFER',
      accountNumber: '0123456789',
      bankOrNetworkCode: '058',
      accountName: 'Madox Consulting Ltd Treasury'
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  // 2. Seed Official Madox Executive Administrator, User Primary Account & System Admin
  await seedVerifiedAccount({
    firstName: 'Madox',
    lastName: 'Consulting',
    email: 'Madoxconsult@gmail.com',
    phoneNumber: '+2349167041994',
    password: 'AdminPassword2026!',
    role: 'MADOX_ADMIN'
  });

  const adminReg = await seedVerifiedAccount({
    firstName: 'System',
    lastName: 'Admin',
    email: 'admin@madox.com',
    phoneNumber: '+2348000000001',
    password: 'AdminPassword2026!',
    role: 'MADOX_ADMIN',
    accountType: 'PERSONAL'
  });

  // 3. Seed Demo Accounts for All 15 Role Personas
  const farmerReg = await seedVerifiedAccount({
    firstName: 'Ibrahim',
    lastName: 'Bello',
    email: 'farmer@madox.com',
    phoneNumber: '+2348011223344',
    password: 'FarmerPassword2026!',
    role: 'FARMER',
    accountType: 'VENDOR'
  });

  const orgAdminReg = await seedVerifiedAccount({
    firstName: 'Amina',
    lastName: 'Danladi',
    email: 'orgadmin@madox.com',
    phoneNumber: '+2348022000002',
    password: 'RolePassword2026!',
    role: 'ORGANIZATION_ADMIN',
    accountType: 'ORGANIZATION',
    extraRoles: ['COOPERATIVE']
  });
  if (repo.getAllOrganizations().length === 0) {
    await authService.createOrganizationOnboarding(orgAdminReg.user.userId, {
      legalName: 'Zaria Progressive Farmers Cooperative',
      orgType: 'COOPERATIVE',
      registrationNumber: 'COOP-KD-2026-01',
      country: 'Nigeria',
      stateProvince: 'Kaduna'
    });
  }

  const coopOrg = repo.getAllOrganizations()[0];
  const coopOrgId = coopOrg?.organizationId || 'org_01';

  const programmeReg = await seedVerifiedAccount({
    firstName: 'Chinedu',
    lastName: 'Okafor',
    email: 'programme@madox.com',
    phoneNumber: '+2348022000003',
    password: 'RolePassword2026!',
    role: 'PROGRAMME_MANAGER',
    accountType: 'PERSONAL'
  });

  const fieldOfficerReg = await seedVerifiedAccount({
    firstName: 'Sani',
    lastName: 'Lawal',
    email: 'field@madox.com',
    phoneNumber: '+2348022000004',
    password: 'RolePassword2026!',
    role: 'FIELD_OFFICER',
    accountType: 'PERSONAL'
  });
  repo.assignStaffRole(fieldOfficerReg.user.userId, 'FIELD_OFFICER', adminReg.user.userId, { department: 'Agronomy & Field Operations' });

  const vendorReg = await seedVerifiedAccount({
    firstName: 'Grace',
    lastName: 'Adeyemi',
    email: 'vendor@madox.com',
    phoneNumber: '+2348022000005',
    password: 'RolePassword2026!',
    role: 'SUPPLIER',
    accountType: 'VENDOR'
  });

  const buyerReg = await seedVerifiedAccount({
    firstName: 'Tunde',
    lastName: 'Bakare',
    email: 'buyer@madox.com',
    phoneNumber: '+2348022000006',
    password: 'RolePassword2026!',
    role: 'BUYER',
    accountType: 'PERSONAL'
  });

  const aggregatorReg = await seedVerifiedAccount({
    firstName: 'Musa',
    lastName: 'Garba',
    email: 'aggregator@madox.com',
    phoneNumber: '+2348022000007',
    password: 'RolePassword2026!',
    role: 'AGGREGATOR',
    extraRoles: ['PROCUREMENT_OFFICER']
  });

  const warehouseReg = await seedVerifiedAccount({
    firstName: 'Bala',
    lastName: 'Usman',
    email: 'warehouse@madox.com',
    phoneNumber: '+2348022000008',
    password: 'RolePassword2026!',
    role: 'WAREHOUSEMAN',
    accountType: 'PERSONAL'
  });
  repo.assignStaffRole(warehouseReg.user.userId, 'WAREHOUSEMAN', adminReg.user.userId, { department: 'Storage, Silos & Physical Inventory' });

  const qualityReg = await seedVerifiedAccount({
    firstName: 'Halima',
    lastName: 'Suleiman',
    email: 'quality@madox.com',
    phoneNumber: '+2348022000009',
    password: 'RolePassword2026!',
    role: 'QUALITY_INSPECTOR',
    accountType: 'PERSONAL'
  });
  repo.assignStaffRole(qualityReg.user.userId, 'QUALITY_INSPECTOR', adminReg.user.userId, { department: 'Centralized Quality & Grading' });

  const logisticsReg = await seedVerifiedAccount({
    firstName: 'Emeka',
    lastName: 'Nwosu',
    email: 'logistics@madox.com',
    phoneNumber: '+2348022000010',
    password: 'RolePassword2026!',
    role: 'TRANSPORTER',
    accountType: 'PERSONAL'
  });
  repo.assignStaffRole(logisticsReg.user.userId, 'TRANSPORTER', adminReg.user.userId, { department: 'Logistics & Haulage Fleet' });

  const financeReg = await seedVerifiedAccount({
    firstName: 'Zainab',
    lastName: 'Abubakar',
    email: 'finance@madox.com',
    phoneNumber: '+2348022000011',
    password: 'RolePassword2026!',
    role: 'FINANCIER',
    accountType: 'PERSONAL'
  });
  repo.assignStaffRole(financeReg.user.userId, 'FINANCIER', adminReg.user.userId, { department: 'Treasury & Settlement Clearing' });

  const supportReg = await seedVerifiedAccount({
    firstName: 'Ngozi',
    lastName: 'Eze',
    email: 'support@madox.com',
    phoneNumber: '+2348022000012',
    password: 'RolePassword2026!',
    role: 'CUSTOMER_CARE',
    accountType: 'PERSONAL'
  });
  repo.assignStaffRole(supportReg.user.userId, 'CUSTOMER_CARE', adminReg.user.userId, { department: 'Customer Experience & Dispute Resolution' });

  await seedVerifiedAccount({
    firstName: 'Danjuma',
    lastName: 'Bello',
    email: 'compliance@madox.com',
    phoneNumber: '+2348022000013',
    password: 'RolePassword2026!',
    role: 'COMPLIANCE_OFFICER'
  });

  await seedVerifiedAccount({
    firstName: 'Folake',
    lastName: 'Williams',
    email: 'analyst@madox.com',
    phoneNumber: '+2348022000014',
    password: 'RolePassword2026!',
    role: 'ANALYST'
  });

  // Link operational staff to the cooperative organization
  for (const reg of [orgAdminReg, programmeReg, fieldOfficerReg, aggregatorReg, warehouseReg]) {
    const u = repo.getUser(reg.user.userId);
    if (u) {
      u.organizationId = coopOrgId;
      repo.saveUser(u);
    }
    const p = repo.getParty(reg.party.partyId);
    if (p) {
      p.parentOrganizationId = coopOrgId;
      repo.saveParty(p);
    }
  }

  // Seed Commodity Masters
  repo.saveCommodityMaster({
    commodityCode: 'SOYBEANS',
    commonName: 'Yellow Soybeans',
    scientificName: 'Glycine max',
    category: 'OILSEED',
    standardUnit: 'MT',
    standardBagWeightKg: 100,
    maxMoisturePercent: 12,
    maxForeignMatterPercent: 2,
    isActive: true,
    createdAt: new Date().toISOString()
  });
  repo.saveCommodityMaster({
    commodityCode: 'MAIZE',
    commonName: 'White Maize',
    scientificName: 'Zea mays',
    category: 'GRAIN',
    standardUnit: 'MT',
    standardBagWeightKg: 100,
    maxMoisturePercent: 13.5,
    maxForeignMatterPercent: 1.5,
    isActive: true,
    createdAt: new Date().toISOString()
  });

  // Seed Project, Participant & Field Officer
  const projectId = 'prj_zaria_soya_2026';
  repo.saveProject({
    projectId,
    organizationId: coopOrgId,
    projectCode: 'ZARIA-SOYA-2026',
    projectName: 'Zaria Wet-Season Soybean Outgrower Programme 2026',
    projectType: 'OUTGROWER_SCHEME',
    commodityFocus: ['SOYBEANS', 'MAIZE'],
    startDate: '2026-04-01',
    endDate: '2026-12-31',
    status: 'ACTIVE',
    managerUserId: programmeReg.user.userId,
    targetParticipantsCount: 250,
    targetHectares: 750,
    targetVolumeMt: 2250,
    targetBudget: 85000000,
    currency: 'NGN',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: orgAdminReg.user.userId
  });

  const participantId = 'part_bello_01';
  repo.saveParticipant({
    participantId,
    partyId: farmerReg.party.partyId,
    participantCode: 'FARM-KD-2026-001',
    primaryOrganizationId: coopOrgId,
    participantType: 'SMALLHOLDER_FARMER',
    farmingExperienceYears: 11,
    primaryCrops: ['SOYBEANS', 'MAIZE'],
    householdSize: 6,
    literacyLevel: 'SECONDARY',
    hasSmartphone: true,
    preferredLanguage: 'Hausa',
    kycTier: 'TIER_2',
    verificationStatus: 'VERIFIED',
    creditRating: 'GOOD',
    financingReadinessScore: 84,
    status: 'ACTIVE',
    createdByUserId: orgAdminReg.user.userId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  repo.saveFieldOfficer({
    officerId: `fo_${fieldOfficerReg.user.userId}`,
    userId: fieldOfficerReg.user.userId,
    partyId: fieldOfficerReg.party.partyId,
    assignedOrganizationId: coopOrgId,
    status: 'ACTIVE',
    specialization: 'AGRONOMY',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  // Seed Farm, Field & Crop Cycle for Farmer account
  const farm: Farm = {
    farmId: 'frm_bello_soya_01',
    ownerPartyId: farmerReg.party.partyId,
    participantId,
    organizationId: coopOrgId,
    projectId,
    farmCode: 'FRM-ZAR-001',
    farmName: 'Bello Soya Estate Zaria',
    country: 'Nigeria',
    stateProvince: 'Kaduna',
    lgaDistrict: 'Zaria',
    wardCommunity: 'Giwa',
    boundaryCoordinates: [
      { lat: 11.085, lon: 7.712 },
      { lat: 11.091, lon: 7.712 },
      { lat: 11.091, lon: 7.720 },
      { lat: 11.085, lon: 7.720 }
    ],
    totalAreaHectares: 5.2,
    cultivatedAreaHectares: 4.5,
    calculatedAreaHa: 5.2,
    ownershipType: 'CUSTOMARY',
    soilType: 'LOAMY',
    irrigationType: 'RAINFED',
    status: 'ACTIVE',
    verificationStatus: 'VERIFIED',
    primaryCropType: 'SOYBEANS',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  repo.saveFarm(farm);

  repo.saveField({
    fieldId: 'fld_bello_north_01',
    farmId: farm.farmId,
    fieldCode: 'FLD-01',
    fieldName: 'North Block A',
    areaHectares: 4.5,
    calculatedAreaHa: 4.5,
    soilType: 'LOAMY',
    irrigationType: 'RAINFED',
    status: 'IN_CULTIVATION',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  repo.saveCropCycle({
    cropCycleId: 'cc_bello_soya_2026',
    farmId: farm.farmId,
    fieldId: 'fld_bello_north_01',
    participantId,
    organizationId: coopOrgId,
    projectId,
    commodityCode: 'SOYBEANS',
    seasonName: '2026 Wet Season',
    plantingDate: '2026-06-10',
    expectedHarvestDate: '2026-10-25',
    plantedAreaHa: 4.5,
    expectedYieldPerHaMt: 2.2,
    expectedTotalProductionMt: 9.9,
    actualTotalProductionMt: 0,
    yieldVarianceMt: -9.9,
    status: 'GROWING',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  const visitId = 'vis_zaria_01';
  repo.saveFieldVisit({
    visitId,
    officerId: `fo_${fieldOfficerReg.user.userId}`,
    projectId,
    participantId,
    farmId: farm.farmId,
    fieldId: 'fld_bello_north_01',
    cropCycleId: 'cc_bello_soya_2026',
    visitPurpose: 'ROUTINE_INSPECTION',
    summaryFindings: 'Vegetative growth is optimal. Canopy density uniform across Block A; soil moisture healthy.',
    geoPoint: { lat: 11.088, lon: 7.716 },
    status: 'COMPLETED',
    scheduledDate: '2026-10-14',
    startedAt: '2026-10-14T09:00:00Z',
    completedAt: '2026-10-14T11:30:00Z',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  repo.saveFieldObservation({
    observationId: 'obs_01',
    visitId,
    cropCycleId: 'cc_bello_soya_2026',
    observationType: 'CROP_HEALTH',
    severity: 'LOW',
    description: 'Canopy density uniform across Block A; no signs of rust or pod borer infestation.',
    createdAt: new Date().toISOString()
  });

  repo.saveFieldMeasurement({
    measurementId: 'meas_01',
    visitId,
    cropCycleId: 'cc_bello_soya_2026',
    metricType: 'MOISTURE_LEVEL',
    value: 12.8,
    unit: '%',
    createdAt: new Date().toISOString()
  });

  // Seed Notification Delivery Audit Logs (Module 35)
  repo.saveNotificationDeliveryLog({
    deliveryId: 'ndl_001_otp',
    notificationId: 'notif_001',
    recipientPartyId: farmerReg.party.partyId,
    channel: 'SMS',
    destinationMasked: '+234 802 *** 0001',
    templateCode: 'OTP_SECURITY_CODE',
    status: 'DELIVERED',
    attemptCount: 1,
    maxRetries: 3,
    providerName: 'MADOX_SMS_GATEWAY',
    providerMessageId: 'sms_msg_982471',
    providerResponseCode: '200_DELIVERED',
    sentAt: '2026-10-14T08:00:00Z',
    deliveredAt: '2026-10-14T08:00:04Z',
    createdAt: '2026-10-14T08:00:00Z',
    updatedAt: '2026-10-14T08:00:04Z'
  });

  repo.saveNotificationDeliveryLog({
    deliveryId: 'ndl_002_escrow',
    notificationId: 'notif_002',
    recipientPartyId: adminReg.party.partyId,
    channel: 'EMAIL',
    destinationMasked: 'admin@***.com',
    templateCode: 'ESCROW_FUNDED_CONFIRMATION',
    status: 'DELIVERED',
    attemptCount: 1,
    maxRetries: 3,
    providerName: 'MADOX_SMTP_GATEWAY',
    providerMessageId: 'smtp_tx_8812904',
    providerResponseCode: '250_OK',
    sentAt: '2026-10-14T09:15:00Z',
    deliveredAt: '2026-10-14T09:15:02Z',
    createdAt: '2026-10-14T09:15:00Z',
    updatedAt: '2026-10-14T09:15:02Z'
  });

  repo.saveNotificationDeliveryLog({
    deliveryId: 'ndl_003_lot_qc',
    notificationId: 'notif_003',
    recipientPartyId: buyerReg.party.partyId,
    channel: 'IN_APP',
    destinationMasked: 'In-App Notification Feed',
    templateCode: 'LOT_QC_CERTIFIED',
    status: 'DELIVERED',
    attemptCount: 1,
    maxRetries: 3,
    providerName: 'MADOX_IN_APP',
    providerMessageId: 'feed_evt_33910',
    sentAt: '2026-10-14T10:00:00Z',
    deliveredAt: '2026-10-14T10:00:00Z',
    createdAt: '2026-10-14T10:00:00Z',
    updatedAt: '2026-10-14T10:00:00Z'
  });

  repo.saveNotificationDeliveryLog({
    deliveryId: 'ndl_004_payout',
    notificationId: 'notif_004',
    recipientPartyId: vendorReg.party.partyId,
    channel: 'SMS',
    destinationMasked: '+234 802 *** 0005',
    templateCode: 'WITHDRAWAL_PAYOUT_INITIATED',
    status: 'SENT',
    attemptCount: 1,
    maxRetries: 3,
    providerName: 'SUDO_AFRICA_SMS',
    providerMessageId: 'sudo_sms_44812',
    sentAt: '2026-10-14T11:45:00Z',
    createdAt: '2026-10-14T11:45:00Z',
    updatedAt: '2026-10-14T11:45:00Z'
  });

  // Seed initial Admin Broadcast Notification matching reference design
  const oneDayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  for (const p of repo.getAllParties()) {
    repo.saveNotification({
      notificationId: `notif_admin_broadcast_${p.partyId}`,
      recipientPartyId: p.partyId,
      category: 'PLATFORM_ANNOUNCEMENT',
      eventType: 'SYSTEM_ANNOUNCEMENT',
      priority: 'NORMAL',
      title: 'Share on Facebook and Instagram',
      message: 'You can share your product listings on Farmzy with your Friends on Facebook and Instagram to attract more buyers.',
      destinationRoute: '/marketplace',
      isRead: false,
      isAnnouncement: true,
      channels: ['IN_APP'],
      deliveryStatus: 'DELIVERED',
      createdAt: oneDayAgo
    });
  }

  // Seed Warehouses, Certified Lot & Marketplace Listing
  const wh1Id = 'wh_zaria_01';
  const wh2Id = 'wh_kano_02';
  repo.saveWarehouse({
    warehouseId: wh1Id,
    warehouseCode: 'WH-KD-ZAR-01',
    warehouseName: 'Zaria Central Silo & Aggregation Hub',
    warehouseType: 'CENTRAL_DEPOT',
    operatorPartyId: coopOrg?.partyId || coopOrgId,
    organizationId: coopOrgId,
    country: 'Nigeria',
    stateProvince: 'Kaduna',
    lgaDistrict: 'Zaria',
    address: 'KM 8 Zaria-Kano Expressway',
    totalCapacityKg: 1000000,
    utilizedCapacityKg: 60000,
    supportedCommodities: ['SOYBEANS', 'MAIZE'],
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });
  repo.saveWarehouse({
    warehouseId: wh2Id,
    warehouseCode: 'WH-KN-02',
    warehouseName: 'Kano Dawanau Grain Terminal',
    warehouseType: 'REGIONAL_HUB',
    operatorPartyId: coopOrg?.partyId || coopOrgId,
    organizationId: coopOrgId,
    country: 'Nigeria',
    stateProvince: 'Kano',
    lgaDistrict: 'Dawakin Tofa',
    address: 'Dawanau International Grain Market',
    totalCapacityKg: 1500000,
    utilizedCapacityKg: 0,
    supportedCommodities: ['SOYBEANS', 'MAIZE'],
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  const seedLotId = 'lot_soya_zaria_2026_01';
  repo.saveCommodityLot({
    lotId: seedLotId,
    lotCode: 'LOT-SOYA-2026-001',
    commodityCode: 'SOYBEANS',
    organizationId: coopOrgId,
    harvestDate: '2026-10-05',
    initialWeightKg: 60000,
    currentAvailableWeightKg: 60000,
    qualityGrade: 'GRADE_1',
    moisturePercentage: 10.6,
    lotStatus: 'CERTIFIED',
    currentWarehouseId: wh1Id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  repo.recordInventoryMovement({
    entryId: 'inv_seed_soya_001',
    warehouseId: wh1Id,
    lotId: seedLotId,
    commodityCode: 'SOYBEANS',
    movementType: 'INTAKE',
    quantityDeltaKg: 60000,
    runningBalanceKg: 60000,
    ownerPartyId: vendorReg.party.partyId,
    referenceType: 'RECEIVING',
    referenceId: 'rcv_seed_001',
    reason: 'Initial certified lot intake',
    userId: warehouseReg.user.userId,
    recordedAt: new Date().toISOString()
  });

  if (!(repo as any).marketplaceListings) (repo as any).marketplaceListings = new Map();
  (repo as any).marketplaceListings.set('lst_soya_zaria_01', {
    listingId: 'lst_soya_zaria_01',
    vendorPartyId: vendorReg.party.partyId,
    sellerPartyId: vendorReg.party.partyId,
    organizationId: coopOrgId,
    lotId: seedLotId,
    commodityCode: 'SOYBEANS',
    listingType: 'COMMODITY',
    qualityGrade: 'GRADE_1',
    availableQuantityMt: 40,
    minOrderQuantityMt: 2,
    unitPrice: 480000,
    currency: 'NGN',
    deliveryTerms: 'EX_WAREHOUSE',
    warehouseId: wh1Id,
    stateProvince: 'Kaduna',
    status: 'ACTIVE',
    expiresAt: '2026-12-31T23:59:59Z',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  // Seed Farmer Digital Wallet (authentic zero-initialized balance; never fabricate balances)
  const wallet: Wallet = {
    walletId: `wlt_${farmerReg.party.partyId}`,
    partyId: farmerReg.party.partyId,
    currency: 'NGN',
    availableBalance: 0,
    escrowLockedBalance: 0,
    reservedWithdrawalBalance: 0,
    isFrozen: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  repo.saveWallet(wallet);

  // 3b. Flush runtime persistence so seeded and registered users & sessions survive refreshes and restarts
  repo.flushRuntimePersistence();

  // 4. Start HTTP Server
  const server = createServer(repo, treasuryPartyId);

  server.listen(port, '0.0.0.0', () => {
    console.log(`\n Server successfully listening on http://localhost:${port}`);
    console.log('\n Available Web Pages & Application Entry Points:');
    console.log(`  -> Public Landing Page   : http://localhost:${port}/`);
    console.log(`  -> Sign In (Login)       : http://localhost:${port}/login`);
    console.log(`  -> Register Account      : http://localhost:${port}/register`);
    console.log(`  -> Role Dashboard        : http://localhost:${port}/dashboard`);
    console.log(`  -> System Health Page    : http://localhost:${port}/health`);
    console.log(`  -> REST API Health       : http://localhost:${port}/api/v1/health`);
    console.log('\n Seeded Role Accounts (Password: RolePassword2026! except Admin/Farmer):');
    console.log('  - Super Admin      : admin@madox.com (AdminPassword2026!)');
    console.log('  - Farmer           : farmer@madox.com (FarmerPassword2026!)');
    console.log('  - Org Admin        : orgadmin@madox.com');
    console.log('  - Programme Mgr    : programme@madox.com');
    console.log('  - Field Officer    : field@madox.com');
    console.log('  - Vendor/Supplier  : vendor@madox.com');
    console.log('  - Buyer/Offtaker   : buyer@madox.com');
    console.log('  - Aggregator       : aggregator@madox.com');
    console.log('  - Warehouse Mgr    : warehouse@madox.com');
    console.log('  - Quality Insp     : quality@madox.com');
    console.log('  - Logistics        : logistics@madox.com');
    console.log('  - Finance Officer  : finance@madox.com');
    console.log('  - Customer Care    : support@madox.com');
    console.log('  - Compliance Off   : compliance@madox.com');
    console.log('  - Executive Analyst: analyst@madox.com');
    console.log('='.repeat(78) + '\n');
  });
}

bootstrap().catch(err => {
  console.error('Failed to start MATIP server:', err);
  process.exit(1);
});
