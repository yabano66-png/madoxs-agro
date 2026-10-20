import { test, describe } from 'node:test';
import assert from 'node:assert';
import { MatipRepository } from '../src/database/in-memory-store.ts';
import { OrganizationalProcurementService } from '../src/services/organizational-procurement-service.ts';
import type { AuthContext } from '../src/types/auth-profile-dashboard.ts';

describe('MATIP Module 21 — Procurement', () => {
  const repo = new MatipRepository();
  const procService = new OrganizationalProcurementService(repo);

  let orgContext: AuthContext;
  let supplierContext: AuthContext;
  
  let requirementId: string;
  let quotationId: string;
  let awardId: string;
  let orderId: string;

  test('setup test environment', () => {
    orgContext = {
      user: { userId: 'usr_org', personId: 'per_org', partyId: 'pty_org' } as any,
      party: { partyId: 'pty_org', legalName: 'Madox Agro' } as any,
      session: { token: 'tok_org', userId: 'usr_org', partyId: 'pty_org', roles: ['PROGRAMME_MANAGER'] } as any,
      roles: ['PROGRAMME_MANAGER'],
      organization: { organizationId: 'pty_org', role: 'EXECUTIVE' } as any
    };

    supplierContext = {
      user: { userId: 'usr_sup', personId: 'per_sup', partyId: 'pty_sup' } as any,
      party: { partyId: 'pty_sup', legalName: 'AgriCorp' } as any,
      session: { token: 'tok_sup', userId: 'usr_sup', partyId: 'pty_sup', roles: ['SUPPLIER'] } as any,
      roles: ['SUPPLIER'],
      organization: { organizationId: 'pty_sup', role: 'MANAGER' } as any
    };
  });

  test('A. should create a procurement requirement', () => {
    const req = procService.createRequirement(orgContext, {
      commodityCode: 'MZ_01',
      requiredQuantityMt: 500,
      targetDeliveryDate: '2027-01-01',
      deliveryLocation: 'Warehouse A'
    });

    assert.ok(req.requirementId);
    assert.strictEqual(req.status, 'SUBMITTED');
    assert.strictEqual(req.organizationId, 'pty_org');
    requirementId = req.requirementId;
  });

  test('B. should allow supplier to submit quotation against requirement', () => {
    const quo = procService.submitQuotation(supplierContext, requirementId, {
      quantityMt: 500,
      unitPrice: 200000,
      deliveryDate: '2026-12-30'
    });

    assert.ok(quo.quotationId);
    assert.strictEqual(quo.status, 'SUBMITTED');
    assert.strictEqual(quo.supplierPartyId, 'pty_sup');
    quotationId = quo.quotationId;

    // Requirement should move to SOURCING
    const reqMap = (repo as any).procurementRequirements;
    assert.strictEqual(reqMap.get(requirementId).status, 'SOURCING');
  });

  test('C. should award procurement and generate central order/payment intent', () => {
    const { award, order } = procService.awardProcurement(orgContext, requirementId, quotationId);
    
    assert.ok(award.awardId);
    assert.strictEqual(award.awardedQuantityMt, 500);
    assert.strictEqual(award.awardedTotalValue, 100000000); // 500 * 200,000
    
    assert.ok(order.orderId);
    assert.strictEqual(order.status, 'CONFIRMED');
    assert.strictEqual(order.buyerPartyId, 'pty_org');
    assert.strictEqual(order.sellerPartyId, 'pty_sup');
    
    awardId = award.awardId;
    orderId = order.orderId;

    // Validation updates
    const reqMap = (repo as any).procurementRequirements;
    assert.strictEqual(reqMap.get(requirementId).status, 'AWARDED');
    
    const quoMap = (repo as any).supplierQuotations;
    assert.strictEqual(quoMap.get(quotationId).status, 'ACCEPTED');
  });

  test('D. should prevent over-receiving', () => {
    assert.throws(() => {
      // Trying to receive 600 MT on a 500 MT award
      procService.receiveProcurement(orgContext, awardId, 600, 600, 0, 'wh_1');
    }, /Over-receiving is not permitted/);
  });

  test('E. should partially receive, creating Lot and updating Warehouse Inventory', () => {
    // Receive 300 MT, accept 280, reject 20
    const recv = procService.receiveProcurement(orgContext, awardId, 300, 280, 20, 'wh_1');
    
    assert.ok(recv.receivingId);
    assert.ok(recv.lotId); // Should generate lot
    assert.strictEqual(recv.acceptedQuantityMt, 280);
    assert.strictEqual(recv.rejectedQuantityMt, 20);

    // Requirement should be RECEIVING (not COMPLETED)
    const reqMap = (repo as any).procurementRequirements;
    assert.strictEqual(reqMap.get(requirementId).status, 'RECEIVING');

    // Lot should be in repository
    const lotMap = (repo as any).commodityLots;
    const lot = lotMap.get(recv.lotId);
    assert.ok(lot);
    assert.strictEqual(lot.lotStatus, 'RECEIVED');
    assert.strictEqual(lot.initialWeightKg, 280000); // 280 MT -> 280,000 Kg

    // Inventory should be updated
    const invMap = (repo as any).inventoryLedgers;
    const invValues = Array.from(invMap.values()) as any[];
    const entry = invValues.find(i => i.lotId === recv.lotId);
    assert.ok(entry);
    assert.strictEqual(entry.movementType, 'INTAKE');
    assert.strictEqual(entry.quantityDeltaKg, 280000);
  });

  test('F. should completely receive remaining and mark order DELIVERED', () => {
    // Receive remaining 220 MT (total 280 + 220 = 500)
    const recv = procService.receiveProcurement(orgContext, awardId, 220, 220, 0, 'wh_1');
    
    assert.strictEqual(recv.acceptedQuantityMt, 220);

    // Requirement should be COMPLETED
    const reqMap = (repo as any).procurementRequirements;
    assert.strictEqual(reqMap.get(requirementId).status, 'COMPLETED');

    // Central Order should be DELIVERED
    const orderMap = (repo as any).orders;
    assert.strictEqual(orderMap.get(orderId).status, 'DELIVERED');
  });

  test('G. should fetch procurement dashboard data correctly', () => {
    const data = procService.getDashboardData(orgContext);
    
    assert.strictEqual(data.requirements.length, 1);
    assert.strictEqual(data.awards.length, 1);
    assert.strictEqual(data.receiving.length, 2); // 2 receiving instances
    
    const totalReceived = data.receiving.reduce((sum: number, r: any) => sum + r.acceptedQuantityMt, 0);
    assert.strictEqual(totalReceived, 500); // 280 + 220
  });
});
