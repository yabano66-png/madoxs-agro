/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 32 — Centralized Customer Care & Support Ticketing Types
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import type { RoleCode } from './authorization.ts';

export type TicketStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'WAITING_FOR_REQUESTER'
  | 'WAITING_FOR_INTERNAL_TEAM'
  | 'ESCALATED'
  | 'RESOLVED'
  | 'CLOSED'
  | 'REOPENED';

export type TicketPriority =
  | 'LOW'
  | 'NORMAL'
  | 'HIGH'
  | 'URGENT';

export type TicketCategory =
  | 'ACCOUNT_LOGIN'
  | 'PROFILE_VERIFICATION'
  | 'FARMER_FARM_RECORDS'
  | 'FIELD_OPERATIONS'
  | 'MARKETPLACE_PROCUREMENT'
  | 'VENDOR_SUPPLIER_ISSUES'
  | 'BUYER_CUSTOMER_ISSUES'
  | 'ORDERS_DELIVERY'
  | 'WAREHOUSE_INVENTORY'
  | 'QUALITY_INSPECTION'
  | 'PAYMENT_ISSUES'
  | 'WALLET_ISSUES'
  | 'REFUNDS_RECONCILIATION'
  | 'FINANCING_GRANTS'
  | 'DOCUMENTS_COMPLIANCE'
  | 'TECHNICAL_PROBLEMS'
  | 'GENERAL_QUESTIONS'
  | 'COMPLAINTS_DISPUTES';

export type SupportTeam =
  | 'CUSTOMER_CARE'
  | 'FINANCE_SUPPORT'
  | 'LOGISTICS_SUPPORT'
  | 'QUALITY_SUPPORT'
  | 'FIELD_OPS_SUPPORT'
  | 'TECHNICAL_SUPPORT'
  | 'EXECUTIVE_MANAGEMENT';

export type RelatedEntityType =
  | 'ORDER'
  | 'PAYMENT'
  | 'REFUND'
  | 'SETTLEMENT'
  | 'FARMER'
  | 'FARM'
  | 'COMMODITY_LOT'
  | 'PROCUREMENT_TICKET'
  | 'WAREHOUSE'
  | 'DELIVERY'
  | 'FINANCING_APPLICATION'
  | 'DOCUMENT'
  | 'GENERAL';

export interface TicketAttachment {
  attachmentId: string;
  documentId?: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  fileSizeBytes?: number;
  uploadedByUserId: string;
  uploadedByName?: string;
  uploadedAt: string;
}

export interface TicketStatusTransition {
  transitionId: string;
  fromStatus: TicketStatus;
  toStatus: TicketStatus;
  changedByUserId: string;
  changedByName: string;
  changedByRole: string;
  reason?: string;
  timestamp: string;
}

export interface TicketEscalationRecord {
  escalationId: string;
  fromTeam?: SupportTeam;
  toTeam: SupportTeam;
  escalatedByUserId: string;
  escalatedByName: string;
  escalatedByRole: string;
  reason: string;
  previousPriority: TicketPriority;
  newPriority: TicketPriority;
  escalatedAt: string;
}

export interface TicketMessage {
  messageId: string;
  ticketId: string;
  senderUserId?: string;
  senderPartyId: string;
  senderName?: string;
  senderRole?: string;
  messageBody: string;
  isInternalNote?: boolean; // Confidential to support staff (defaults to false)
  attachments?: TicketAttachment[];
  sentAt: string;
}

export interface SupportTicket {
  ticketId: string;
  ticketNumber: string; // e.g. TIC-2026-1001
  raisedByPartyId: string;
  raisedByUserId?: string;
  raisedByEmail?: string;
  raisedByName?: string;
  requesterRole?: string;
  organizationId?: string;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  description?: string;
  ticketStatus: TicketStatus;
  assignedToPartyId?: string; // Backwards compatibility with Module 3
  assignedAgentUserId?: string;
  assignedAgentName?: string;
  assignedTeam?: SupportTeam;
  relatedEntityType?: RelatedEntityType;
  relatedEntityId?: string;
  relatedEntityReference?: string;
  attachments?: TicketAttachment[];
  statusHistory?: TicketStatusTransition[];
  escalationHistory?: TicketEscalationRecord[];
  resolutionNotes?: string;
  resolvedAt?: string;
  resolvedByUserId?: string;
  resolvedByName?: string;
  closedAt?: string;
  closedByUserId?: string;
  reopenedAt?: string;
  reopenReason?: string;
  reopenCount?: number;
  firstResponseAt?: string;
  lastMessageAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateTicketInput {
  category: TicketCategory;
  subject: string;
  description: string;
  priority?: TicketPriority;
  relatedEntityType?: RelatedEntityType;
  relatedEntityId?: string;
  relatedEntityReference?: string;
  attachments?: Array<{
    fileName: string;
    fileUrl: string;
    mimeType?: string;
    fileSizeBytes?: number;
  }>;
}

export interface AddTicketMessageInput {
  messageBody: string;
  isInternalNote?: boolean;
  attachments?: Array<{
    fileName: string;
    fileUrl: string;
    mimeType?: string;
    fileSizeBytes?: number;
  }>;
}

export interface AssignTicketInput {
  agentUserId?: string;
  agentName?: string;
  team?: SupportTeam;
  notes?: string;
}

export interface EscalateTicketInput {
  toTeam: SupportTeam;
  reason: string;
  priorityBump?: TicketPriority;
}

export interface UpdateTicketStatusInput {
  toStatus: TicketStatus;
  reason?: string;
}

export interface ResolveTicketInput {
  resolutionNotes: string;
}

export interface CloseTicketInput {
  notes?: string;
}

export interface ReopenTicketInput {
  reason: string;
}

export interface TicketFilterOptions {
  status?: TicketStatus;
  category?: TicketCategory;
  priority?: TicketPriority;
  assignedAgentUserId?: string;
  assignedTeam?: SupportTeam;
  requesterPartyId?: string;
  search?: string;
  unassignedOnly?: boolean;
  escalatedOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export interface CustomerCareDashboardMetrics {
  totalTickets: number;
  openTickets: number;
  assignedTickets: number;
  inProgressTickets: number;
  waitingRequesterTickets: number;
  waitingInternalTickets: number;
  escalatedTickets: number;
  resolvedTickets: number;
  closedTickets: number;
  reopenedTickets: number;
  highOrUrgentTickets: number;
  unassignedTickets: number;
  averageFirstResponseTimeMinutes: number;
  averageResolutionTimeHours: number;
  resolutionRatePct: number;
  byCategory: Record<string, number>;
  byPriority: Record<string, number>;
  byTeam: Record<string, number>;
  byStatus: Record<string, number>;
}

export interface TicketCategoryConfig {
  categoryKey: TicketCategory;
  label: string;
  description: string;
  defaultPriority: TicketPriority;
  defaultTeam: SupportTeam;
  permittedRoles?: RoleCode[];
  isActive: boolean;
}
