import { Injectable } from '@nestjs/common';
import { CommentType, ErrorCode, EventType, NotificationType, Role, TicketStatus, scopeFilter } from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { AttachmentsRepository } from '../../attachments/repositories/attachments.repository.js';
import type { Attachment } from '../../attachments/schemas/attachment.schema.js';
import { TicketEventsRepository } from '../../tickets/repositories/ticket-events.repository.js';
import { TicketsRepository } from '../../tickets/repositories/tickets.repository.js';
import type { Ticket } from '../../tickets/schemas/ticket.schema.js';
import { CommentsRepository } from '../repositories/comments.repository.js';
import { NotificationService } from '../../notifications/services/notification.service.js';

@Injectable()
export class CommentsService {
  constructor(
    private readonly comments: CommentsRepository,
    private readonly tickets: TicketsRepository,
    private readonly events: TicketEventsRepository,
    private readonly attachments: AttachmentsRepository,
    private readonly notifications: NotificationService,
  ) {}

  async update(user: AuthenticatedUser, ticketId: string, text: string, attachmentIds: string[]) {
    await this.assertStaffTicket(user, ticketId, TicketStatus.IN_PROGRESS);
    return this.create(ticketId, user.id, CommentType.UPDATE, text, attachmentIds);
  }

  async infoRequest(user: AuthenticatedUser, ticketId: string, text: string, attachmentIds: string[]) {
    const ticket = await this.assertStaffTicket(user, ticketId, TicketStatus.IN_PROGRESS);
    await this.pause(ticketId, ticket, user.id);
    const comment = await this.create(ticketId, user.id, CommentType.INFO_REQUEST, text, attachmentIds);
    this.notify(ticket.requester, NotificationType.INFO_REQUESTED, ticketId, `Ticket ${ticket.number} needs more information`);
    return comment;
  }

  async answer(user: AuthenticatedUser, ticketId: string, text: string, attachmentIds: string[]) {
    const ticket = await this.assertScoped(user, ticketId);
    if (ticket.requester !== user.id || ticket.status !== TicketStatus.WAITING_ON_REQUESTER) {
      throw this.forbidden();
    }

    await this.resume(ticketId, ticket, user.id);
    const comment = await this.create(ticketId, user.id, CommentType.ANSWER, text, attachmentIds);
    if (ticket.assignee) {
      this.notify(ticket.assignee, NotificationType.ANSWERED, ticketId, `Ticket ${ticket.number} has a reply`);
    }
    return comment;
  }

  async reply(user: AuthenticatedUser, ticketId: string, text: string, attachmentIds: string[]) {
    const ticket = await this.assertScoped(user, ticketId);
    if (ticket.requester !== user.id || [TicketStatus.CLOSED, TicketStatus.CANCELLED, TicketStatus.REJECTED].includes(ticket.status)) {
      throw this.forbidden();
    }
    const comment = await this.create(ticketId, user.id, CommentType.PUBLIC_REPLY, text, attachmentIds);
    if (ticket.assignee) {
      this.notify(ticket.assignee, NotificationType.ANSWERED, ticketId, `Ticket ${ticket.number} has a public reply`);
    }
    return comment;
  }

  async note(user: AuthenticatedUser, ticketId: string, text: string, attachmentIds: string[]) {
    await this.assertStaffTicket(user, ticketId);
    if (user.role === Role.EMPLOYEE) {
      throw this.forbidden();
    }
    return this.create(ticketId, user.id, CommentType.PRIVATE_NOTE, text, attachmentIds);
  }

  async list(user: AuthenticatedUser, ticketId: string) {
    await this.assertScoped(user, ticketId);
    const filter = user.role === Role.EMPLOYEE
      ? { ticket: ticketId, type: { $ne: CommentType.PRIVATE_NOTE } }
      : { ticket: ticketId };
    return this.comments.list(filter);
  }

  private async create(ticketId: string, author: string, type: CommentType, text: string, attachments: string[]) {
    await this.assertAttachments(ticketId, attachments);
    return this.comments.create({ ticket: ticketId, author, type, text, attachments });
  }

  // Only attachments that already belong to this ticket can be referenced, so
  // a user cannot attach files they cannot see to a comment they cannot edit.
  private async assertAttachments(ticketId: string, attachmentIds: string[]): Promise<void> {
    if (!attachmentIds.length) {
      return;
    }
    const found = await this.attachments.listForTicket(ticketId);
    const valid = new Set(found.map((item) => (item as Attachment & { _id: { toString(): string } })._id.toString()));
    if (attachmentIds.some((id) => !valid.has(id))) {
      throw new AppException(ErrorCode.VALIDATION_ERROR, 'Unknown attachment for this ticket', 400);
    }
  }

  private async pause(ticketId: string, ticket: Ticket, actor: string) {
    if (!ticket) return;
    const updated = await this.tickets.updateWithVersion(ticketId, ticket.version, {
      $set: { status: TicketStatus.WAITING_ON_REQUESTER, pausedAt: new Date() },
    });
    if (!updated) {
      throw new AppException(ErrorCode.CONFLICT, 'Ticket changed; refresh and retry', 409);
    }
    await this.events.create({
      ticket: ticketId,
      actor,
      type: EventType.INFO_REQUESTED,
      from: TicketStatus.IN_PROGRESS,
      to: TicketStatus.WAITING_ON_REQUESTER,
      meta: {},
      isStaffOnly: false,
    });
  }

  private async resume(ticketId: string, ticket: Ticket, actor: string) {
    if (!ticket) return;
    const pauseMs = ticket.pausedAt ? Date.now() - ticket.pausedAt.getTime() : 0;
    const updated = await this.tickets.updateWithVersion(ticketId, ticket.version, {
      $set: {
        status: TicketStatus.IN_PROGRESS,
        pausedAt: undefined,
        pausedTotalMs: ticket.pausedTotalMs + pauseMs,
        firstReplyDueAt: ticket.firstReplyDueAt ? new Date(ticket.firstReplyDueAt.getTime() + pauseMs) : undefined,
        solveDueAt: ticket.solveDueAt ? new Date(ticket.solveDueAt.getTime() + pauseMs) : undefined,
      },
    });
    if (!updated) {
      throw new AppException(ErrorCode.CONFLICT, 'Ticket changed; refresh and retry', 409);
    }
    await this.events.create({
      ticket: ticketId,
      actor,
      type: EventType.ANSWERED,
      from: TicketStatus.WAITING_ON_REQUESTER,
      to: TicketStatus.IN_PROGRESS,
      meta: { pauseMs },
      isStaffOnly: false,
    });
  }

  private async assertStaffTicket(user: AuthenticatedUser, ticketId: string, status?: TicketStatus) {
    const ticket = await this.assertScoped(user, ticketId);
    if (ticket.assignee !== user.id && user.role !== Role.ADMIN) {
      throw this.forbidden();
    }
    if (status && ticket.status !== status) {
      throw new AppException(ErrorCode.CONFLICT, `Ticket is not ${status}`, 409);
    }
    return ticket;
  }

  private async assertScoped(user: AuthenticatedUser, ticketId: string) {
    const ticket = await this.tickets.findScoped({ _id: ticketId, ...scopeFilter(user) });
    if (!ticket) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Ticket not found', 404);
    }
    return ticket;
  }

  private forbidden(): AppException {
    return new AppException(ErrorCode.FORBIDDEN, 'Action is not permitted', 403);
  }

  private notify(recipientId: string, type: NotificationType, ticketId: string, message: string): void {
    void this.notifications.notify(recipientId, type, ticketId, message).catch(() => undefined);
  }
}
