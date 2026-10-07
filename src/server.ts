/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Standalone Web & REST API HTTP Server
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import { MatipRepository } from './database/in-memory-store.ts';
import { createServer } from './api/routes.ts';
import { AuthService } from './services/auth-service.ts';
import type { Party, Farm, Wallet } from './types/entities.ts';

const repo = new MatipRepository();
const authService = new AuthService(repo);
const treasuryPartyId = 'pty_madox_treasury';
const port = parseInt(process.env.PORT || '3000', 10);

async function bootstrap() {
  console.log('='.repeat(78));
  console.log(' MADOX AGRICULTURAL TRANSACTION & INTELLIGENCE PLATFORM (MATIP)');
  console.log(' Starting Native Web & REST API Server (Modules 1–7)');
  console.log(' Company: Madox Consulting Ltd');
  console.log('='.repeat(78));

  // 1. Seed Treasury
  repo.saveParty({
    partyId: treasuryPartyId,
    partyType: 'ORGANIZATION',
    legalName: 'Madox Consulting Ltd Treasury',
    phoneNumber: '+2349167041994',
    kycTier: 'TIER_3_BIOMETRIC_LEGAL',
    roles: ['MADOX_ADMIN'],
    settlementAccount: {
      channel: 'BANK_TRANSFER',
      accountNumber: '0123456789',
      bankOrNetworkCode: '058',
      accountName: 'Madox Consulting Ltd Treasury'
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  // 2. Seed Official Madox Executive Administrator
  const execAdminReg = await authService.register({
    firstName: 'Madox',
    lastName: 'Consulting',
    email: 'Madoxconsult@gmail.com',
    phoneNumber: '+2349167041994',
    password: 'AdminPassword2026!',
    confirmPassword: 'AdminPassword2026!',
    initialRole: 'MADOX_ADMIN',
    termsAccepted: true
  }, { allowPrivileged: true });
  const execAdminOtp = repo.getLatestOtpForUser(execAdminReg.user.userId);
  if (execAdminOtp) authService.verifyOtp(execAdminReg.user.userId, execAdminOtp.code);

  // Seed Legacy admin@madox.com for backward compatibility
  const adminReg = await authService.register({
    firstName: 'System',
    lastName: 'Admin',
    email: 'admin@madox.com',
    phoneNumber: '+2348000000001',
    password: 'AdminPassword2026!',
    confirmPassword: 'AdminPassword2026!',
    initialRole: 'MADOX_ADMIN',
    termsAccepted: true
  }, { allowPrivileged: true });
  const adminOtp = repo.getLatestOtpForUser(adminReg.user.userId);
  if (adminOtp) authService.verifyOtp(adminReg.user.userId, adminOtp.code);

  // 3. Seed Demo Farmer User
  const farmerReg = await authService.register({
    firstName: 'Ibrahim',
    lastName: 'Bello',
    email: 'farmer@madox.com',
    phoneNumber: '+2348011223344',
    password: 'FarmerPassword2026!',
    confirmPassword: 'FarmerPassword2026!',
    initialRole: 'FARMER',
    termsAccepted: true
  });
  const farmerOtp = repo.getLatestOtpForUser(farmerReg.user.userId);
  if (farmerOtp) authService.verifyOtp(farmerReg.user.userId, farmerOtp.code);

  // Seed farm
  const farm: Farm = {
    farmId: 'frm_bello_soya_01',
    ownerPartyId: farmerReg.party.partyId,
    farmName: 'Bello Soya Estate Zaria',
    stateProvince: 'Kaduna',
    lgaDistrict: 'Zaria',
    boundaryCoordinates: [
      { lat: 11.085, lon: 7.712 },
      { lat: 11.091, lon: 7.712 },
      { lat: 11.091, lon: 7.720 },
      { lat: 11.085, lon: 7.720 }
    ],
    calculatedAreaHa: 5.2,
    createdAt: new Date().toISOString()
  };
  repo.saveFarm(farm);

  // Seed Farmer Digital Wallet
  const wallet: Wallet = {
    walletId: `wlt_${farmerReg.party.partyId}`,
    partyId: farmerReg.party.partyId,
    currency: 'NGN',
    availableBalance: 2450000,
    escrowLockedBalance: 750000,
    isFrozen: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  repo.saveWallet(wallet);

  // 4. Start HTTP Server
  const server = createServer(repo, treasuryPartyId);

  server.listen(port, '0.0.0.0', () => {
    console.log(`\n Server successfully listening on http://localhost:${port}`);
    console.log('\n Available Web Pages & Application Entry Points:');
    console.log(`  -> Public Landing Page   : http://localhost:${port}/`);
    console.log(`  -> Sign In (Login)       : http://localhost:${port}/login`);
    console.log(`  -> Register Account      : http://localhost:${port}/register`);
    console.log(`  -> Forgot Password       : http://localhost:${port}/forgot-password`);
    console.log(`  -> Reset Password        : http://localhost:${port}/reset-password`);
    console.log(`  -> Digital Wallet Panel  : http://localhost:${port}/wallet`);
    console.log(`  -> User Profile          : http://localhost:${port}/profile`);
    console.log(`  -> Role Dashboard        : http://localhost:${port}/dashboard`);
    console.log(`  -> REST API Health       : http://localhost:${port}/api/v1/health`);
    console.log('\n Default Demo Credentials:');
    console.log('  1. Official Executive Admin:');
    console.log('     Email    : Madoxconsult@gmail.com');
    console.log('     Phone    : 09167041994 (+2349167041994)');
    console.log('     Password : AdminPassword2026!');
    console.log('  2. Farmer Account:');
    console.log('     Email    : farmer@madox.com');
    console.log('     Password : FarmerPassword2026!');
    console.log('  3. System Admin:');
    console.log('     Email    : admin@madox.com');
    console.log('     Password : AdminPassword2026!');
    console.log('='.repeat(78) + '\n');
  });
}

bootstrap().catch(err => {
  console.error('Failed to start MATIP server:', err);
  process.exit(1);
});
