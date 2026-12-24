/**
 * Madox Agricultural Transaction & Intelligence Platform (MATIP)
 * Module 32 — Customer Care & Ticketing Service
 * (c) Madox Consulting Ltd. All Rights Reserved.
 */

import crypto from 'node:crypto';
import type { MatipRepository } from '../database/in-memory-store.ts';
import type { AuthorizationService } from './authorization-service.ts';
import type { AuthorizationContext } from '../types/authorization.ts';
import type {
  SupportTicket,
  TicketMessage,
  TicketStatus,
  TicketPriority,
  TicketCategory,
  SupportTeam,
  RelatedEntityType,
  TicketAttachment,
  TicketStatusTransition,
  TicketEscalationRecord,
  CreateTicketInput,
  AddTicketMessageInput,
  AssignTicketInput,
  EscalateTicketInput,
  UpdateTicketStatusInput,
  ResolveTicketInput,
  CloseTicketInput,
  ReopenTicketInput,
  TicketFilterOptions,
  CustomerCareDashboardMetrics,
  AgentWorkload,
  CategoryBreakdown
} from '../types/customer-care.ts';

export class CustomerCareService {
  private readonly repo: MatipRepository;
  private readonly authService: AuthorizationService;

  constructor(repo: MatipRepository, authService: AuthorizationService) {
    this.repo = repo;
    this.authService = authService;
  }

  // ============================================================
  // AUTHORIZATION & ROLE HELPERS
  // ============================================================

  public extractContext(authContext: any): { userId: string; partyId: string; roles: string[]; organizationId?: string } {
    const userId = authContext?.userId || authContext?.user?.userId || '';
    const partyId = authContext?.partyId || authContext?.party?.partyId || authContext?.user?.partyId || '';
    const roles = authContext?.roles || authContext?.user?.roles || [];
    const organizationId = authContext?.organizationId || authContext?.organization?.organizationId || undefined;
    return { userId, partyId, roles, organizationId };
  }

  public isStaff(authContext: any): boolean {
    const ctx = this.extractContext(authContext);
    return ctx.roles.includes('CUSTOMER_CARE') || ctx.roles.includes('MADOX_ADMIN');
  }

  public isAdmin(authContext: any): boolean {
    const ctx = this.extractContext(authContext);
    return ctx.roles.includes('MADOX_ADMIN');
  }

  private ensureAccess(authContext: any, ticket: SupportTicket): void {
    const ctx = this.extractContext(authContext);
    if (this.isStaff(ctx)) {
      return; // Staff can access any ticket
    }

    const isOwner = ticket.raisedByPartyId === ctx.partyId;
    const isSameOrg = Boolean(
      ctx.organizationId && ticket.organizationId && ctx.organizationId === ticket.organizationId
    );

    if (!isOwner && !isSameOrg) {
      throw new Error(`Unauthorized: User cannot access support ticket ${ticket.ticketNumber || ticket.ticketId}`);
    }
  }

  // ============================================================
  // ROUTING & SLA ENGINE
  // ============================================================

  public determineDefaultTeam(category: TicketCategory): SupportTeam {
    switch (category) {
      case 'PAYMENTS':
      case 'WALLET_INQUIRY':
      case 'FEE_COMMISSION_DISPUTE':
      case 'FINANCING_INQUIRY':
        return 'FINANCE_SUPPORT';

      case 'DELIVERY_LOGISTICS':
      case 'PROOF_OF_DELIVERY':
        return 'LOGISTICS_SUPPORT';

      case 'QUALITY_DISPUTE':
      case 'WAREHOUSE_RECEIPT':
        return 'QUALITY_OPERATIONS';

      case 'MARKETPLACE_ORDER':
      case 'CONTRACT_DISPUTE':
        return 'ORDER_FULFILLMENT';

      case 'SYSTEM_ACCESS_SECURITY':
      case 'TECHNICAL_GLITCH':
        return 'TECHNICAL_SUPPORT';

      case 'COMPLIANCE_KYC':
        return 'COMPLIANCE_LEGAL';

      case 'FARM_REGISTRATION':
      case 'ACCOUNT_PROFILE':
      case 'HARVEST_LOGGING':
      case 'COMMODITY_PRICING':
      case 'GENERAL_INQUIRY':
      case 'OTHER':
      default:
        return 'GENERAL_SUPPORT';
    }
  }

  public getSlaTargetHours(priority: TicketPriority, context?: { organizationId?: string; projectId?: string }): number {
    switch (priority) {
      case 'URGENT':
        // Consumes platform setting general.support_sla_critical_hours (default 4h).
        return this.repo.getEffectiveConfigNumber(
          'general.support_sla_critical_hours',
          { organizationId: context?.organizationId, projectId: context?.projectId },
          4
        );
      case 'HIGH':
        return 12;
      case 'NORMAL':
        return 48;
      case 'LOW':
        return 72;
      default:
        return 48;
    }
  }

  private generateTicketNumber(): string {
    const year = new Date().getFullYear();
    const count = this.repo.getAllSupportTickets().length + 1;
    return `TIC-${year}-${String(count).padStart(4, '0')}`;
  }

  private sendNotification(
    recipientPartyId: string,
    eventType: string,
    title: string,
    body: string,
    ticketId: string
  ): void {
    if (!recipientPartyId) return;
    if (typeof (this.repo as any).saveNotification === 'function') {
      (this.repo as any).saveNotification({
        notificationId: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        partyId: recipientPartyId,
        channel: 'IN_APP',
        priority: 'NORMAL',
        status: 'PENDING',
        isRead: false,
        eventType,
        title,
        body,
        metadata: { entityType: 'SUPPORT_TICKET', entityId: ticketId },
        createdAt: new Date().toISOString()
      });
    }
  }

  // ============================================================
  // TICKET CRUD & LIFECYCLE
  // ============================================================

  /**
   * Creates a new support ticket.
   */
  public createTicket(input: CreateTicketInput, authContext: any): SupportTicket {
    if (!input.subject || !input.subject.trim()) {
      throw new Error('Ticket subject is mandatory and cannot be empty.');
    }
    if (!input.description || !input.description.trim()) {
      throw new Error('Ticket description is mandatory and cannot be empty.');
    }
    if (!input.category) {
      throw new Error('Ticket category is mandatory.');
    }

    const ctx = this.extractContext(authContext);
    const now = new Date().toISOString();
    const ticketId = `tic_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const ticketNumber = this.generateTicketNumber();
    const priority = input.priority || 'NORMAL';
    const team = this.determineDefaultTeam(input.category);
    const slaHours = this.getSlaTargetHours(priority, {
      organizationId: ctx.organizationId,
      projectId: ctx.projectId
    });
    const slaDueAt = new Date(Date.now() + slaHours * 3600 * 1000).toISOString();

    // Look up requester user profile if available
    let requesterName = ctx.userId;
    let requesterEmail = `${ctx.userId}@platform.madox.ng`;
    const userAcc = this.repo.getUserAccount?.(ctx.userId) || this.repo.getUser?.(ctx.userId);
    if (userAcc) {
      requesterEmail = userAcc.email;
      requesterName = `${userAcc.firstName || ''} ${userAcc.lastName || ''}`.trim() || userAcc.email;
    }

    const attachments: TicketAttachment[] = (input.attachments || []).map(att => ({
      attachmentId: `att_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      fileName: att.fileName,
      fileUrl: att.fileUrl,
      mimeType: att.mimeType || 'application/octet-stream',
      fileSizeBytes: att.fileSizeBytes || 0,
      uploadedByUserId: ctx.userId,
      uploadedByName: requesterName,
      uploadedAt: now
    }));

    const initialTransition: TicketStatusTransition = {
      transitionId: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      fromStatus: 'OPEN',
      toStatus: 'OPEN',
      changedByUserId: ctx.userId,
      changedByName: requesterName,
      changedByRole: ctx.roles[0] || 'USER',
      reason: 'Ticket created',
      timestamp: now
    };

    const ticket: SupportTicket = {
      ticketId,
      ticketNumber,
      raisedByPartyId: ctx.partyId,
      raisedByUserId: ctx.userId,
      raisedByEmail: requesterEmail,
      raisedByName: requesterName,
      requesterRole: ctx.roles[0] || 'USER',
      organizationId: ctx.organizationId,
      category: input.category,
      priority,
      subject: input.subject.trim(),
      description: input.description.trim(),
      ticketStatus: 'OPEN',
      assignedTeam: team,
      relatedEntityType: input.relatedEntityType,
      relatedEntityId: input.relatedEntityId,
      relatedEntityReference: input.relatedEntityReference,
      attachments,
      statusHistory: [initialTransition],
      escalationHistory: [],
      reopenCount: 0,
      lastMessageAt: now,
      createdAt: now,
      updatedAt: now
    };

    // Save ticket in authoritative repository
    this.repo.saveSupportTicket(ticket);

    // Save initial message from requester
    const initialMessage: TicketMessage = {
      messageId: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      ticketId,
      senderUserId: ctx.userId,
      senderPartyId: ctx.partyId,
      senderName: requesterName,
      senderRole: ctx.roles[0] || 'USER',
      messageBody: input.description.trim(),
      isInternalNote: false,
      attachments,
      sentAt: now
    };
    this.repo.saveTicketMessage(initialMessage);

    // Dispatch notification
    this.sendNotification(
      ctx.partyId,
      'SUPPORT_TICKET_CREATED',
      `Ticket Received: ${ticketNumber}`,
      `Your support ticket "${ticket.subject}" has been received and assigned to ${team.replace('_', ' ')}. Priority: ${priority}.`,
      ticketId
    );

    return ticket;
  }

  /**
   * Retrieves ticket details and associated messages.
   * STRICT SECURITY: Requester can NEVER see messages where isInternalNote === true!
   */
  public getTicketById(
    ticketId: string,
    authContext: any
  ): { ticket: SupportTicket; messages: TicketMessage[] } {
    const ticket = this.repo.getSupportTicket(ticketId);
    if (!ticket) {
      throw new Error(`Ticket with ID ${ticketId} not found.`);
    }

    this.ensureAccess(authContext, ticket);

    const isStaffUser = this.isStaff(authContext);
    const allMessages = this.repo.getTicketMessages(ticketId);

    // STRICT PRIVACY LEAK PROTECTION:
    // If not staff, filter out internal notes completely!
    const filteredMessages = isStaffUser
      ? allMessages
      : allMessages.filter(m => !m.isInternalNote);

    return {
      ticket,
      messages: filteredMessages
    };
  }

  /**
   * Lists tickets based on filters and caller authorization.
   * Non-staff users are strictly limited to tickets they own or their organization owns.
   */
  public listTickets(filters: TicketFilterOptions = {}, authContext: any): SupportTicket[] {
    const effectiveFilters: TicketFilterOptions = { ...filters };
    const ctx = this.extractContext(authContext);

    if (!this.isStaff(ctx)) {
      // Non-staff: constrain to their party ID
      effectiveFilters.requesterPartyId = ctx.partyId;
    }

    const results = this.repo.listSupportTickets(effectiveFilters);
    // Sort newest first
    return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  /**
   * Adds a public reply or internal note to a ticket.
   */
  public addTicketMessage(input: AddTicketMessageInput, authContext: any): TicketMessage {
    const ticket = this.repo.getSupportTicket(input.ticketId);
    if (!ticket) {
      throw new Error(`Ticket with ID ${input.ticketId} not found.`);
    }

    this.ensureAccess(authContext, ticket);

    if (ticket.ticketStatus === 'CLOSED') {
      throw new Error(`Cannot add messages to a closed ticket. Please reopen the ticket first.`);
    }

    if (!input.messageBody || !input.messageBody.trim()) {
      throw new Error('Message body cannot be empty.');
    }

    const ctx = this.extractContext(authContext);
    const isStaffUser = this.isStaff(ctx);

    // INTERNAL NOTE CHECK: Only authorized support staff can create internal notes
    const isInternalNote = Boolean(input.isInternalNote);
    if (isInternalNote && !isStaffUser) {
      throw new Error('Unauthorized: Non-staff users cannot create internal notes.');
    }

    const now = new Date().toISOString();
    let senderName = ctx.userId;
    const userAcc = this.repo.getUserAccount?.(ctx.userId) || this.repo.getUser?.(ctx.userId);
    if (userAcc) {
      senderName = `${userAcc.firstName || ''} ${userAcc.lastName || ''}`.trim() || userAcc.email;
    }

    const attachments: TicketAttachment[] = (input.attachments || []).map(att => ({
      attachmentId: `att_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      fileName: att.fileName,
      fileUrl: att.fileUrl,
      mimeType: att.mimeType || 'application/octet-stream',
      fileSizeBytes: att.fileSizeBytes || 0,
      uploadedByUserId: ctx.userId,
      uploadedByName: senderName,
      uploadedAt: now
    }));

    const message: TicketMessage = {
      messageId: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      ticketId: ticket.ticketId,
      senderUserId: ctx.userId,
      senderPartyId: ctx.partyId,
      senderName,
      senderRole: ctx.roles[0] || 'USER',
      messageBody: input.messageBody.trim(),
      isInternalNote,
      attachments,
      sentAt: now
    };

    this.repo.saveTicketMessage(message);

    // Status auto-transition logic:
    // 1. If staff responds publicly and it was the first staff response, record firstResponseAt.
    if (isStaffUser && !isInternalNote && !ticket.firstResponseAt) {
      ticket.firstResponseAt = now;
    }

    // 2. If requester replies and ticket was WAITING_FOR_REQUESTER, move back to IN_PROGRESS!
    if (!isStaffUser && ticket.ticketStatus === 'WAITING_FOR_REQUESTER') {
      const transition: TicketStatusTransition = {
        transitionId: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        fromStatus: ticket.ticketStatus,
        toStatus: 'IN_PROGRESS',
        changedByUserId: ctx.userId,
        changedByName: senderName,
        changedByRole: ctx.roles[0] || 'USER',
        reason: 'Requester responded to support inquiry',
        timestamp: now
      };
      ticket.ticketStatus = 'IN_PROGRESS';
      ticket.statusHistory = [...(ticket.statusHistory || []), transition];
    }

    ticket.lastMessageAt = now;
    ticket.updatedAt = now;
    this.repo.updateSupportTicket(ticket);

    // Dispatch notifications:
    // If staff public reply -> notify requester
    if (isStaffUser && !isInternalNote) {
      this.sendNotification(
        ticket.raisedByPartyId,
        'SUPPORT_TICKET_REPLIED',
        `Update on Ticket ${ticket.ticketNumber}`,
        `Support agent ${senderName} replied: "${input.messageBody.trim().slice(0, 100)}..."`,
        ticket.ticketId
      );
    } else if (!isStaffUser) {
      // Requester reply -> notify assigned agent if any
      if (ticket.assignedAgentUserId) {
        this.sendNotification(
          ticket.assignedAgentUserId,
          'SUPPORT_TICKET_CUSTOMER_REPLIED',
          `Customer Reply: ${ticket.ticketNumber}`,
          `Customer ${senderName} replied to ticket: "${input.messageBody.trim().slice(0, 100)}..."`,
          ticket.ticketId
        );
      }
    }

    return message;
  }

  /**
   * Assigns a ticket to a staff member and/or support team.
   * Requires CUSTOMER_CARE or MADOX_ADMIN.
   */
  public assignTicket(input: AssignTicketInput, authContext: any): SupportTicket {
    const ctx = this.extractContext(authContext);
    if (!this.isStaff(ctx)) {
      throw new Error('Unauthorized: Only support staff or administrators can assign tickets.');
    }

    const ticket = this.repo.getSupportTicket(input.ticketId);
    if (!ticket) {
      throw new Error(`Ticket with ID ${input.ticketId} not found.`);
    }

    const now = new Date().toISOString();
    let assignerName = ctx.userId;
    const userAcc = this.repo.getUserAccount?.(ctx.userId) || this.repo.getUser?.(ctx.userId);
    if (userAcc) {
      assignerName = `${userAcc.firstName || ''} ${userAcc.lastName || ''}`.trim() || userAcc.email;
    }

    const prevAgent = ticket.assignedAgentName || 'Unassigned';
    ticket.assignedAgentUserId = input.agentUserId;
    ticket.assignedAgentName = input.agentName || input.agentUserId;

    if (input.team) {
      ticket.assignedTeam = input.team;
    }

    const oldStatus = ticket.ticketStatus;
    if (ticket.ticketStatus === 'OPEN') {
      ticket.ticketStatus = 'ASSIGNED';
    }

    const transition: TicketStatusTransition = {
      transitionId: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      fromStatus: oldStatus,
      toStatus: ticket.ticketStatus,
      changedByUserId: ctx.userId,
      changedByName: assignerName,
      changedByRole: ctx.roles[0] || 'CUSTOMER_CARE',
      reason: `Reassigned from ${prevAgent} to ${ticket.assignedAgentName}${input.note ? `. ${input.note}` : ''}`,
      timestamp: now
    };
    ticket.statusHistory = [...(ticket.statusHistory || []), transition];
    ticket.updatedAt = now;

    this.repo.updateSupportTicket(ticket);

    // Save internal note logging the assignment
    this.repo.saveTicketMessage({
      messageId: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      ticketId: ticket.ticketId,
      senderUserId: ctx.userId,
      senderPartyId: ctx.partyId,
      senderName: assignerName,
      senderRole: ctx.roles[0] || 'CUSTOMER_CARE',
      messageBody: `Ticket assigned to ${ticket.assignedAgentName} (${ticket.assignedTeam || 'Team'}). ${input.note || ''}`.trim(),
      isInternalNote: true,
      sentAt: now
    });

    // Notify assigned agent
    this.sendNotification(
      input.agentUserId,
      'SUPPORT_TICKET_ASSIGNED',
      `Ticket Assigned: ${ticket.ticketNumber}`,
      `You were assigned support ticket "${ticket.subject}" by ${assignerName}.`,
      ticket.ticketId
    );

    return ticket;
  }

  /**
   * Escalates a ticket to another team and/or higher priority.
   * Requires CUSTOMER_CARE or MADOX_ADMIN.
   */
  public escalateTicket(input: EscalateTicketInput, authContext: any): SupportTicket {
    const ctx = this.extractContext(authContext);
    if (!this.isStaff(ctx)) {
      throw new Error('Unauthorized: Only support staff or administrators can escalate tickets.');
    }
    if (!input.reason || !input.reason.trim()) {
      throw new Error('An escalation reason is mandatory.');
    }

    const ticket = this.repo.getSupportTicket(input.ticketId);
    if (!ticket) {
      throw new Error(`Ticket with ID ${input.ticketId} not found.`);
    }

    const now = new Date().toISOString();
    let escalaterName = ctx.userId;
    const userAcc = this.repo.getUserAccount?.(ctx.userId) || this.repo.getUser?.(ctx.userId);
    if (userAcc) {
      escalaterName = `${userAcc.firstName || ''} ${userAcc.lastName || ''}`.trim() || userAcc.email;
    }

    const prevPriority = ticket.priority;
    const newPriority = input.priority || (prevPriority === 'NORMAL' ? 'HIGH' : 'URGENT');
    const prevTeam = ticket.assignedTeam;

    const escalationRecord: TicketEscalationRecord = {
      escalationId: `esc_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      fromTeam: prevTeam,
      toTeam: input.team,
      escalatedByUserId: ctx.userId,
      escalatedByName: escalaterName,
      escalatedByRole: ctx.roles[0] || 'CUSTOMER_CARE',
      reason: input.reason.trim(),
      previousPriority: prevPriority,
      newPriority,
      escalatedAt: now
    };

    ticket.escalationHistory = [...(ticket.escalationHistory || []), escalationRecord];
    ticket.priority = newPriority;
    ticket.assignedTeam = input.team;

    const oldStatus = ticket.ticketStatus;
    ticket.ticketStatus = 'ESCALATED';

    const transition: TicketStatusTransition = {
      transitionId: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      fromStatus: oldStatus,
      toStatus: 'ESCALATED',
      changedByUserId: ctx.userId,
      changedByName: escalaterName,
      changedByRole: ctx.roles[0] || 'CUSTOMER_CARE',
      reason: `Escalated to ${input.team}: ${input.reason.trim()}`,
      timestamp: now
    };
    ticket.statusHistory = [...(ticket.statusHistory || []), transition];
    ticket.updatedAt = now;

    this.repo.updateSupportTicket(ticket);

    // Save internal note documenting escalation
    this.repo.saveTicketMessage({
      messageId: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      ticketId: ticket.ticketId,
      senderUserId: ctx.userId,
      senderPartyId: ctx.partyId,
      senderName: escalaterName,
      senderRole: ctx.roles[0] || 'CUSTOMER_CARE',
      messageBody: `[ESCALATION] Escalated from ${prevTeam || 'Team'} to ${input.team}. Priority changed from ${prevPriority} to ${newPriority}. Reason: ${input.reason.trim()}`,
      isInternalNote: true,
      sentAt: now
    });

    return ticket;
  }

  /**
   * Updates ticket status with transition validation.
   */
  public updateTicketStatus(input: UpdateTicketStatusInput, authContext: any): SupportTicket {
    const ticket = this.repo.getSupportTicket(input.ticketId);
    if (!ticket) {
      throw new Error(`Ticket with ID ${input.ticketId} not found.`);
    }

    this.ensureAccess(authContext, ticket);

    const ctx = this.extractContext(authContext);
    const isStaffUser = this.isStaff(ctx);

    // Non-staff permission check:
    // Requesters can only close their own resolved ticket or reopen a resolved/closed ticket.
    if (!isStaffUser) {
      const allowedRequesterTransitions = ['CLOSED', 'REOPENED'];
      if (!allowedRequesterTransitions.includes(input.newStatus)) {
        throw new Error(`Unauthorized: Non-staff users cannot change status to ${input.newStatus}.`);
      }
    }

    if (ticket.ticketStatus === input.newStatus) {
      return ticket; // No change needed
    }

    const now = new Date().toISOString();
    let actorName = ctx.userId;
    const userAcc = this.repo.getUserAccount?.(ctx.userId) || this.repo.getUser?.(ctx.userId);
    if (userAcc) {
      actorName = `${userAcc.firstName || ''} ${userAcc.lastName || ''}`.trim() || userAcc.email;
    }

    const oldStatus = ticket.ticketStatus;
    ticket.ticketStatus = input.newStatus;

    if (input.newStatus === 'RESOLVED') {
      ticket.resolvedAt = now;
      ticket.resolvedByUserId = ctx.userId;
      ticket.resolvedByName = actorName;
    } else if (input.newStatus === 'CLOSED') {
      ticket.closedAt = now;
      ticket.closedByUserId = ctx.userId;
    } else if (input.newStatus === 'REOPENED') {
      ticket.reopenedAt = now;
      ticket.reopenReason = input.reason || 'Ticket reopened by user';
      ticket.reopenCount = (ticket.reopenCount || 0) + 1;
    }

    const transition: TicketStatusTransition = {
      transitionId: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      fromStatus: oldStatus,
      toStatus: input.newStatus,
      changedByUserId: ctx.userId,
      changedByName: actorName,
      changedByRole: ctx.roles[0] || 'USER',
      reason: input.reason || `Status updated to ${input.newStatus}`,
      timestamp: now
    };
    ticket.statusHistory = [...(ticket.statusHistory || []), transition];
    ticket.updatedAt = now;

    this.repo.updateSupportTicket(ticket);

    // Notify requester if status changed by staff
    if (isStaffUser) {
      this.sendNotification(
        ticket.raisedByPartyId,
        'SUPPORT_TICKET_STATUS_CHANGED',
        `Ticket ${ticket.ticketNumber} Status: ${input.newStatus}`,
        `Your ticket status is now ${input.newStatus.replace(/_/g, ' ')}. ${input.reason ? `Note: ${input.reason}` : ''}`,
        ticket.ticketId
      );
    }

    return ticket;
  }

  /**
   * Resolves a ticket with mandatory resolution summary.
   * Requires CUSTOMER_CARE or MADOX_ADMIN.
   */
  public resolveTicket(input: ResolveTicketInput, authContext: any): SupportTicket {
    const ctx = this.extractContext(authContext);
    if (!this.isStaff(ctx)) {
      throw new Error('Unauthorized: Only support staff or administrators can resolve tickets.');
    }
    if (!input.resolutionNotes || !input.resolutionNotes.trim()) {
      throw new Error('Resolution notes are required when marking a ticket as resolved.');
    }

    const ticket = this.repo.getSupportTicket(input.ticketId);
    if (!ticket) {
      throw new Error(`Ticket with ID ${input.ticketId} not found.`);
    }

    const now = new Date().toISOString();
    let resolverName = ctx.userId;
    const userAcc = this.repo.getUserAccount?.(ctx.userId) || this.repo.getUser?.(ctx.userId);
    if (userAcc) {
      resolverName = `${userAcc.firstName || ''} ${userAcc.lastName || ''}`.trim() || userAcc.email;
    }

    ticket.resolutionNotes = input.resolutionNotes.trim();
    ticket.resolvedAt = now;
    ticket.resolvedByUserId = ctx.userId;
    ticket.resolvedByName = resolverName;

    const oldStatus = ticket.ticketStatus;
    ticket.ticketStatus = 'RESOLVED';

    const transition: TicketStatusTransition = {
      transitionId: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      fromStatus: oldStatus,
      toStatus: 'RESOLVED',
      changedByUserId: ctx.userId,
      changedByName: resolverName,
      changedByRole: ctx.roles[0] || 'CUSTOMER_CARE',
      reason: input.resolutionNotes.trim(),
      timestamp: now
    };
    ticket.statusHistory = [...(ticket.statusHistory || []), transition];
    ticket.updatedAt = now;

    this.repo.updateSupportTicket(ticket);

    // Save public resolution message visible to requester
    this.repo.saveTicketMessage({
      messageId: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      ticketId: ticket.ticketId,
      senderUserId: ctx.userId,
      senderPartyId: ctx.partyId,
      senderName: resolverName,
      senderRole: ctx.roles[0] || 'CUSTOMER_CARE',
      messageBody: `[RESOLVED] Issue Resolution: ${input.resolutionNotes.trim()}`,
      isInternalNote: false,
      sentAt: now
    });

    // Notify requester
    this.sendNotification(
      ticket.raisedByPartyId,
      'SUPPORT_TICKET_RESOLVED',
      `Ticket Resolved: ${ticket.ticketNumber}`,
      `Your support ticket "${ticket.subject}" has been marked as resolved: ${input.resolutionNotes.trim().slice(0, 100)}...`,
      ticket.ticketId
    );

    return ticket;
  }

  /**
   * Closes a ticket. Can be performed by requester or staff.
   */
  public closeTicket(input: CloseTicketInput, authContext: any): SupportTicket {
    const ticket = this.repo.getSupportTicket(input.ticketId);
    if (!ticket) {
      throw new Error(`Ticket with ID ${input.ticketId} not found.`);
    }

    this.ensureAccess(authContext, ticket);

    const ctx = this.extractContext(authContext);
    const now = new Date().toISOString();
    let closerName = ctx.userId;
    const userAcc = this.repo.getUserAccount?.(ctx.userId) || this.repo.getUser?.(ctx.userId);
    if (userAcc) {
      closerName = `${userAcc.firstName || ''} ${userAcc.lastName || ''}`.trim() || userAcc.email;
    }

    const oldStatus = ticket.ticketStatus;
    ticket.ticketStatus = 'CLOSED';
    ticket.closedAt = now;
    ticket.closedByUserId = ctx.userId;

    const transition: TicketStatusTransition = {
      transitionId: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      fromStatus: oldStatus,
      toStatus: 'CLOSED',
      changedByUserId: ctx.userId,
      changedByName: closerName,
      changedByRole: ctx.roles[0] || 'USER',
      reason: input.feedback || 'Ticket closed.',
      timestamp: now
    };
    ticket.statusHistory = [...(ticket.statusHistory || []), transition];
    ticket.updatedAt = now;

    this.repo.updateSupportTicket(ticket);

    return ticket;
  }

  /**
   * Reopens a ticket. Can be performed by requester or staff.
   * Requires non-empty reason.
   */
  public reopenTicket(input: ReopenTicketInput, authContext: any): SupportTicket {
    const ticket = this.repo.getSupportTicket(input.ticketId);
    if (!ticket) {
      throw new Error(`Ticket with ID ${input.ticketId} not found.`);
    }

    this.ensureAccess(authContext, ticket);

    if (ticket.ticketStatus !== 'RESOLVED' && ticket.ticketStatus !== 'CLOSED') {
      throw new Error(`Only RESOLVED or CLOSED tickets can be reopened. Current status: ${ticket.ticketStatus}`);
    }

    if (!input.reason || !input.reason.trim()) {
      throw new Error('A reason is mandatory to reopen a ticket.');
    }

    const ctx = this.extractContext(authContext);
    const now = new Date().toISOString();
    let reopenerName = ctx.userId;
    const userAcc = this.repo.getUserAccount?.(ctx.userId) || this.repo.getUser?.(ctx.userId);
    if (userAcc) {
      reopenerName = `${userAcc.firstName || ''} ${userAcc.lastName || ''}`.trim() || userAcc.email;
    }

    const oldStatus = ticket.ticketStatus;
    ticket.ticketStatus = 'REOPENED';
    ticket.reopenedAt = now;
    ticket.reopenReason = input.reason.trim();
    ticket.reopenCount = (ticket.reopenCount || 0) + 1;

    const transition: TicketStatusTransition = {
      transitionId: `tr_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
      fromStatus: oldStatus,
      toStatus: 'REOPENED',
      changedByUserId: ctx.userId,
      changedByName: reopenerName,
      changedByRole: ctx.roles[0] || 'USER',
      reason: input.reason.trim(),
      timestamp: now
    };
    ticket.statusHistory = [...(ticket.statusHistory || []), transition];
    ticket.updatedAt = now;

    this.repo.updateSupportTicket(ticket);

    // Save message documenting reopening
    this.repo.saveTicketMessage({
      messageId: `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      ticketId: ticket.ticketId,
      senderUserId: ctx.userId,
      senderPartyId: ctx.partyId,
      senderName: reopenerName,
      senderRole: ctx.roles[0] || 'USER',
      messageBody: `[REOPENED] Reason: ${input.reason.trim()}`,
      isInternalNote: false,
      sentAt: now
    });

    // Notify assigned agent or staff
    if (ticket.assignedAgentUserId) {
      this.sendNotification(
        ticket.assignedAgentUserId,
        'SUPPORT_TICKET_REOPENED',
        `Ticket Reopened: ${ticket.ticketNumber}`,
        `${reopenerName} reopened ticket "${ticket.subject}". Reason: ${input.reason.trim()}`,
        ticket.ticketId
      );
    }

    return ticket;
  }

  // ============================================================
  // DASHBOARD & ANALYTICS METRICS
  // ============================================================

  public getDashboardMetrics(authContext?: any): CustomerCareDashboardMetrics {
    const allTickets = this.repo.getAllSupportTickets();

    const openStatuses: TicketStatus[] = [
      'OPEN',
      'ASSIGNED',
      'IN_PROGRESS',
      'WAITING_FOR_INTERNAL_TEAM',
      'ESCALATED',
      'REOPENED'
    ];

    const openTickets = allTickets.filter(t => openStatuses.includes(t.ticketStatus)).length;
    const waitingRequesterTickets = allTickets.filter(t => t.ticketStatus === 'WAITING_FOR_REQUESTER').length;
    const escalatedTickets = allTickets.filter(t => t.ticketStatus === 'ESCALATED').length;
    const resolvedTickets = allTickets.filter(t => t.ticketStatus === 'RESOLVED').length;
    const closedTickets = allTickets.filter(t => t.ticketStatus === 'CLOSED').length;
    const highUrgentTickets = allTickets.filter(
      t => (t.priority === 'HIGH' || t.priority === 'URGENT') && openStatuses.includes(t.ticketStatus)
    ).length;

    // Calculate resolution times
    const resolvedOrClosed = allTickets.filter(t => t.resolvedAt);
    let totalResolutionHours = 0;
    for (const t of resolvedOrClosed) {
      const start = new Date(t.createdAt).getTime();
      const end = new Date(t.resolvedAt!).getTime();
      totalResolutionHours += Math.max(0, (end - start) / (1000 * 3600));
    }
    const avgResolutionTimeHours =
      resolvedOrClosed.length > 0 ? Math.round((totalResolutionHours / resolvedOrClosed.length) * 10) / 10 : 0;

    // Calculate first response times
    const respondedTickets = allTickets.filter(t => t.firstResponseAt);
    let totalFirstResponseMinutes = 0;
    for (const t of respondedTickets) {
      const start = new Date(t.createdAt).getTime();
      const end = new Date(t.firstResponseAt!).getTime();
      totalFirstResponseMinutes += Math.max(0, (end - start) / (1000 * 60));
    }
    const avgFirstResponseMinutes =
      respondedTickets.length > 0
        ? Math.round((totalFirstResponseMinutes / respondedTickets.length) * 10) / 10
        : 0;

    // Reopen rate
    const reopenedCount = allTickets.filter(t => (t.reopenCount || 0) > 0).length;
    const reopenRatePct =
      allTickets.length > 0 ? Math.round((reopenedCount / allTickets.length) * 1000) / 10 : 0;

    // Category breakdown
    const categoryMap = new Map<TicketCategory, { count: number; resolvedCount: number }>();
    for (const t of allTickets) {
      const cat = (t.category || 'OTHER') as TicketCategory;
      const cur = categoryMap.get(cat) || { count: 0, resolvedCount: 0 };
      cur.count++;
      if (t.ticketStatus === 'RESOLVED' || t.ticketStatus === 'CLOSED') {
        cur.resolvedCount++;
      }
      categoryMap.set(cat, cur);
    }
    const categoryBreakdown: CategoryBreakdown[] = Array.from(categoryMap.entries()).map(
      ([category, val]) => ({
        category,
        count: val.count,
        percentage: allTickets.length > 0 ? Math.round((val.count / allTickets.length) * 100) : 0,
        resolvedCount: val.resolvedCount
      })
    );

    // Team breakdown
    const teamBreakdown: Record<string, number> = {};
    for (const t of allTickets) {
      const team = t.assignedTeam || 'UNASSIGNED';
      teamBreakdown[team] = (teamBreakdown[team] || 0) + 1;
    }

    // Status breakdown
    const statusBreakdown: Record<string, number> = {};
    for (const t of allTickets) {
      const st = t.ticketStatus || 'OPEN';
      statusBreakdown[st] = (statusBreakdown[st] || 0) + 1;
    }

    // Agent workload
    const agentMap = new Map<string, { agentName: string; activeTickets: number; resolvedTickets: number }>();
    for (const t of allTickets) {
      if (t.assignedAgentUserId) {
        const agentId = t.assignedAgentUserId;
        const cur = agentMap.get(agentId) || {
          agentName: t.assignedAgentName || agentId,
          activeTickets: 0,
          resolvedTickets: 0
        };
        if (openStatuses.includes(t.ticketStatus)) {
          cur.activeTickets++;
        } else if (t.ticketStatus === 'RESOLVED' || t.ticketStatus === 'CLOSED') {
          cur.resolvedTickets++;
        }
        agentMap.set(agentId, cur);
      }
    }
    const agentWorkload: AgentWorkload[] = Array.from(agentMap.entries()).map(([agentUserId, val]) => ({
      agentUserId,
      agentName: val.agentName,
      activeTickets: val.activeTickets,
      resolvedTickets: val.resolvedTickets,
      avgResolutionHours: avgResolutionTimeHours
    }));

    return {
      totalTickets: allTickets.length,
      openTickets,
      waitingRequesterTickets,
      escalatedTickets,
      resolvedTickets,
      closedTickets,
      highUrgentTickets,
      avgResolutionTimeHours,
      avgFirstResponseMinutes,
      reopenRatePct,
      categoryBreakdown,
      teamBreakdown,
      statusBreakdown,
      agentWorkload
    };
  }

  // ============================================================
  // AUTHORITATIVE RELATED ENTITY LOOKUP
  // ============================================================

  /**
   * Retrieves summary data for a related operational entity so support agents
   * have authoritative context without switching tools or panels.
   */
  public getRelatedEntitySummary(
    entityType?: RelatedEntityType,
    entityId?: string
  ): { entityType?: RelatedEntityType; entityId?: string; exists: boolean; summary?: Record<string, any> } {
    if (!entityType || !entityId) {
      return { exists: false };
    }

    try {
      switch (entityType) {
        case 'ORDER': {
          const order = this.repo.getOrder?.(entityId);
          if (!order) return { entityType, entityId, exists: false };
          return {
            entityType,
            entityId,
            exists: true,
            summary: {
              orderNumber: order.orderNumber,
              status: order.orderStatus,
              totalAmountNgn: order.totalAmount,
              buyerPartyId: order.buyerPartyId,
              sellerPartyId: order.sellerPartyId,
              createdAt: order.createdAt
            }
          };
        }

        case 'PAYMENT': {
          const pi = this.repo.getPaymentIntent?.(entityId);
          if (pi) {
            return {
              entityType,
              entityId,
              exists: true,
              summary: {
                paymentIntentId: pi.intentId || (pi as any).paymentIntentId || entityId,
                amount: pi.amount,
                currency: pi.currency,
                status: pi.status,
                paymentMethod: pi.paymentMethod,
                createdAt: pi.createdAt
              }
            };
          }
          const tx = this.repo.getPaymentTransaction?.(entityId);
          if (tx) {
            return {
              entityType,
              entityId,
              exists: true,
              summary: {
                transactionId: tx.transactionId,
                amount: tx.amount,
                status: tx.status,
                providerTransactionRef: tx.providerTransactionRef,
                createdAt: tx.createdAt
              }
            };
          }
          return { entityType, entityId, exists: false };
        }

        case 'COMMODITY_LOT': {
          const lot = this.repo.getCommodityLot?.(entityId);
          if (!lot) return { entityType, entityId, exists: false };
          return {
            entityType,
            entityId,
            exists: true,
            summary: {
              lotNumber: lot.lotNumber,
              commodityCode: lot.commodityCode,
              quantityMt: lot.quantityMt,
              grade: lot.grade,
              warehouseId: lot.warehouseId,
              status: lot.status
            }
          };
        }

        case 'PROCUREMENT_TICKET': {
          const pt = this.repo.getProcurementTicket?.(entityId);
          if (!pt) return { entityType, entityId, exists: false };
          return {
            entityType,
            entityId,
            exists: true,
            summary: {
              ticketNumber: pt.ticketNumber,
              commodityCode: pt.commodityCode,
              netWeightKg: pt.netWeightKg,
              settlementAmountNgn: pt.settlementAmountNgn,
              status: pt.status
            }
          };
        }

        case 'WAREHOUSE': {
          const wh = this.repo.getWarehouse?.(entityId);
          if (!wh) return { entityType, entityId, exists: false };
          return {
            entityType,
            entityId,
            exists: true,
            summary: {
              warehouseCode: wh.warehouseCode,
              warehouseName: wh.warehouseName,
              stateProvince: wh.stateProvince,
              storageType: wh.storageType,
              isActive: wh.isActive
            }
          };
        }

        case 'DELIVERY': {
          const waybill = this.repo.getWaybill?.(entityId);
          if (!waybill) return { entityType, entityId, exists: false };
          return {
            entityType,
            entityId,
            exists: true,
            summary: {
              waybillNumber: waybill.waybillNumber,
              status: waybill.status,
              carrierName: waybill.carrierName,
              dispatchDate: waybill.dispatchDate,
              deliveryDate: waybill.deliveryDate
            }
          };
        }

        case 'FINANCING_APPLICATION': {
          const app = this.repo.getFinancingApplication?.(entityId);
          if (!app) return { entityType, entityId, exists: false };
          return {
            entityType,
            entityId,
            exists: true,
            summary: {
              applicationNumber: app.applicationNumber,
              programTitle: app.opportunityTitle,
              requestedAmount: app.requestedAmount,
              status: app.status,
              applicantName: app.applicantName
            }
          };
        }

        default:
          return { entityType, entityId, exists: false };
      }
    } catch {
      return { entityType, entityId, exists: false };
    }
  }
}
