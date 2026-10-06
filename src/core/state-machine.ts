/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Core Transaction & Operational State Machines
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { ProcurementTicketStatus, CropCycleStatus } from '../types/entities.ts';

export class InvalidStateTransitionError extends Error {
  constructor(entity: string, from: string, to: string) {
    super(`Invalid ${entity} transition from state '${from}' to '${to}'.`);
    this.name = 'InvalidStateTransitionError';
  }
}

export class ProcurementTicketStateMachine {
  private static readonly VALID_TRANSITIONS: Record<ProcurementTicketStatus, ProcurementTicketStatus[]> = {
    DRAFT: ['WEIGHED', 'CANCELED'],
    WEIGHED: ['GRADED', 'CANCELED'],
    GRADED: ['PRICED', 'REJECTED', 'CANCELED'],
    PRICED: ['COMMITTED', 'REJECTED', 'CANCELED'],
    COMMITTED: ['ESCROW_RESERVED', 'DISPUTED', 'CANCELED'],
    DISPUTED: ['COMMITTED', 'CANCELED'],
    ESCROW_RESERVED: ['DISBURSED', 'CANCELED'],
    DISBURSED: ['INTAKE_STORED'],
    INTAKE_STORED: [], // Terminal success
    REJECTED: [],      // Terminal rejection
    CANCELED: []       // Terminal cancellation
  };

  public static canTransition(current: ProcurementTicketStatus, next: ProcurementTicketStatus): boolean {
    const allowed = this.VALID_TRANSITIONS[current] || [];
    return allowed.includes(next);
  }

  public static transition(current: ProcurementTicketStatus, next: ProcurementTicketStatus): ProcurementTicketStatus {
    if (!this.canTransition(current, next)) {
      throw new InvalidStateTransitionError('ProcurementTicket', current, next);
    }
    return next;
  }
}

export class CropCycleStateMachine {
  private static readonly VALID_TRANSITIONS: Record<CropCycleStatus, CropCycleStatus[]> = {
    PLANNED: ['PLANTED', 'CROP_FAILURE'],
    PLANTED: ['VEGETATIVE', 'CROP_FAILURE'],
    VEGETATIVE: ['MATURING', 'CROP_FAILURE'],
    MATURING: ['HARVESTING', 'CROP_FAILURE'],
    HARVESTING: ['COMPLETED', 'CROP_FAILURE'],
    COMPLETED: [],
    CROP_FAILURE: []
  };

  public static canTransition(current: CropCycleStatus, next: CropCycleStatus): boolean {
    const allowed = this.VALID_TRANSITIONS[current] || [];
    return allowed.includes(next);
  }

  public static transition(current: CropCycleStatus, next: CropCycleStatus): CropCycleStatus {
    if (!this.canTransition(current, next)) {
      throw new InvalidStateTransitionError('CropCycle', current, next);
    }
    return next;
  }
}
