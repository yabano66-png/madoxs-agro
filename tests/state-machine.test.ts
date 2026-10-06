import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  ProcurementTicketStateMachine,
  CropCycleStateMachine,
  InvalidStateTransitionError
} from '../src/core/state-machine.ts';

describe('Operational Finite State Machines', () => {
  it('should allow valid transitions through the procurement lifecycle', () => {
    let status = ProcurementTicketStateMachine.transition('DRAFT', 'WEIGHED');
    assert.strictEqual(status, 'WEIGHED');

    status = ProcurementTicketStateMachine.transition(status, 'GRADED');
    assert.strictEqual(status, 'GRADED');

    status = ProcurementTicketStateMachine.transition(status, 'PRICED');
    assert.strictEqual(status, 'PRICED');

    status = ProcurementTicketStateMachine.transition(status, 'COMMITTED');
    assert.strictEqual(status, 'COMMITTED');

    status = ProcurementTicketStateMachine.transition(status, 'ESCROW_RESERVED');
    assert.strictEqual(status, 'ESCROW_RESERVED');

    status = ProcurementTicketStateMachine.transition(status, 'DISBURSED');
    assert.strictEqual(status, 'DISBURSED');

    status = ProcurementTicketStateMachine.transition(status, 'INTAKE_STORED');
    assert.strictEqual(status, 'INTAKE_STORED');
  });

  it('should throw InvalidStateTransitionError on illegal skips or rollbacks', () => {
    assert.throws(() => {
      // Cannot skip directly from DRAFT to DISBURSED
      ProcurementTicketStateMachine.transition('DRAFT', 'DISBURSED');
    }, InvalidStateTransitionError);

    assert.throws(() => {
      // Cannot rollback from DISBURSED back to DRAFT
      ProcurementTicketStateMachine.transition('DISBURSED', 'DRAFT');
    }, InvalidStateTransitionError);
  });

  it('should govern crop cycle transitions correctly', () => {
    let cycle = CropCycleStateMachine.transition('PLANNED', 'PLANTED');
    cycle = CropCycleStateMachine.transition(cycle, 'VEGETATIVE');
    cycle = CropCycleStateMachine.transition(cycle, 'MATURING');
    cycle = CropCycleStateMachine.transition(cycle, 'HARVESTING');
    cycle = CropCycleStateMachine.transition(cycle, 'COMPLETED');
    assert.strictEqual(cycle, 'COMPLETED');
  });
});
