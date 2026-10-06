import { describe, it, before } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { AuthService } from '../src/services/auth-service.ts';
import { DashboardService } from '../src/services/dashboard-service.ts';

describe('MATIP Role-Based User Dashboards (Section 8)', () => {
  const repo = new MatipRepository();
  const authService = new AuthService(repo);
  const dashboardService = new DashboardService(repo);

  let farmerUserId: string;
  let aggregatorUserId: string;
  let adminUserId: string;

  before(async () => {
    // 1. Farmer Account
    const regFarmer = await authService.register({
      firstName: 'Fatima',
      lastName: 'Garba',
      phoneNumber: '+2348077778888',
      email: 'fatima.garba@example.com',
      password: 'Password123!',
      country: 'Nigeria',
      state: 'Kaduna',
      city: 'Giwa',
      initialRole: 'FARMER'
    });
    farmerUserId = regFarmer.user.userId;

    // 2. Aggregator Account
    const regAgg = await authService.register({
      firstName: 'Musa',
      lastName: 'Yaro',
      phoneNumber: '+2348033334444',
      email: 'musa.yaro@example.com',
      password: 'Password123!',
      country: 'Nigeria',
      state: 'Kaduna',
      city: 'Zaria',
      initialRole: 'AGGREGATOR'
    });
    aggregatorUserId = regAgg.user.userId;

    // 3. Admin Account
    const regAdmin = await authService.register({
      firstName: 'Madox',
      lastName: 'SuperAdmin',
      phoneNumber: '+2348000001111',
      email: 'admin@madoxconsulting.com',
      password: 'Password123!',
      country: 'Nigeria',
      state: 'FCT',
      city: 'Abuja',
      initialRole: 'MADOX_ADMIN'
    });
    adminUserId = regAdmin.user.userId;
  });

  it('should generate a specialized FARMER dashboard with farmland, yields, and FRI metrics', () => {
    const dashboard = dashboardService.getDashboard(farmerUserId);
    assert.strictEqual(dashboard.persona, 'FARMER');
    assert.strictEqual(dashboard.primaryRole, 'FARMER');
    assert.ok(dashboard.metrics.length >= 4);
    assert.ok(dashboard.metrics.some(m => m.title.includes('Farmland')));
    assert.ok(dashboard.actionItems.length >= 2);
  });

  it('should generate a specialized PROCUREMENT dashboard for an Aggregator', () => {
    const dashboard = dashboardService.getDashboard(aggregatorUserId);
    assert.strictEqual(dashboard.persona, 'PROCUREMENT');
    assert.strictEqual(dashboard.primaryRole, 'AGGREGATOR');
    assert.ok(dashboard.metrics.some(m => m.title.includes('Daily Aggregated Volume')));
    assert.ok(dashboard.actionItems.some(a => a.label.includes('Weighbridge')));
  });

  it('should generate a specialized ADMIN dashboard with platform health and audit metrics', () => {
    const dashboard = dashboardService.getDashboard(adminUserId);
    assert.strictEqual(dashboard.persona, 'ADMIN');
    assert.strictEqual(dashboard.primaryRole, 'MADOX_ADMIN');
    assert.ok(dashboard.metrics.some(m => m.title.includes('Audit Journal Blocks')));
    assert.ok(dashboard.actionItems.some(a => a.label.includes('Audit Journal Integrity')));
  });
});
