import { Injectable } from '@nestjs/common';
import {
  ErrorCode,
  NotificationType,
  Role,
  TicketStatus,
} from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import type { AuthenticatedUser as User } from '../../../common/types/authenticated-user.js';
import { TeamsRepository } from '../../teams/repositories/teams.repository.js';
import { UsersRepository } from '../../users/repositories/users.repository.js';
import { TicketsRepository } from '../../tickets/repositories/tickets.repository.js';
import { TicketWorkflowService } from '../../tickets/services/ticket-workflow.service.js';
import { NotificationsRepository } from '../../notifications/repositories/notifications.repository.js';
import { ApprovalLinkService, type ApprovalLinkToken } from '../approval-link.service.js';

@Injectable()
export class ApprovalsService {
  constructor(
    private readonly tickets: TicketsRepository,
    private readonly users: UsersRepository,
    private readonly teams: TeamsRepository,
    private readonly workflow: TicketWorkflowService,
    private readonly notifications: NotificationsRepository,
    private readonly links: ApprovalLinkService,
  ) {}

  async list(user: User, status = TicketStatus.PENDING_APPROVAL) {
    // A2: an Admin oversees every pending ticket, not just the ones they are
    // the approver of; a TL only sees the tickets they approve.
    const filter = user.role === Role.ADMIN ? { status } : { approver: user.id, status };
    const items = await this.tickets.list(filter, 1, 100, { createdAt: 1 });
    const userNames = await this.nameLookup(items.flatMap((ticket) => [ticket.requester, ticket.assignee]));
    const teamNames = await this.nameLookup(items.map((ticket) => ticket.team));
    // The UI links to /tickets/:id, so expose the string id and human labels.
    return items.map((ticket) => ({
      ...ticket,
      id: ticket._id.toString(),
      requesterName: userNames.get(ticket.requester) ?? 'Unknown requester',
      teamName: teamNames.get(ticket.team) ?? 'Unknown team',
    }));
  }

  /** Q5: the email/Teams link renders this — no auth required to look. */
  async linkInfo(token: string) {
    const parsed = this.verifyFor(token);
    const [ticket, notification] = await Promise.all([
      this.tickets.findById(parsed.ticket),
      this.notifications.findOne({ ticket: parsed.ticket, linkToken: parsed.tokenId, type: NotificationType.APPROVAL_REQUIRED }),
    ]);
    const usable =
      ticket !== null &&
      ticket.status === TicketStatus.PENDING_APPROVAL &&
      !notification?.linkUsedAt;
    return {
      usable,
      ticket: ticket
        ? { id: ticket._id.toString(), number: ticket.number, title: ticket.title, status: ticket.status, priority: ticket.priority }
        : null,
      reason: !ticket
        ? 'Ticket not found'
        : notification?.linkUsedAt
          ? 'This approval link has already been used'
          : ticket.status !== TicketStatus.PENDING_APPROVAL
            ? 'This ticket is no longer waiting for approval'
            : undefined,
    };
  }

  /** Q5: single-use decision — the link is verified, acted on, then burned. */
  async decide(token: string, action: 'approve' | 'reject', comment?: string) {
    const parsed = this.verifyFor(token);
    const [ticket, notification] = await Promise.all([
      this.tickets.findById(parsed.ticket),
      this.notifications.findOne({ ticket: parsed.ticket, linkToken: parsed.tokenId, type: NotificationType.APPROVAL_REQUIRED }),
    ]);
    if (!notification?.linkToken || notification.linkUsedAt) {
      throw new AppException(ErrorCode.CONFLICT, 'Approval link is already used or unknown', 409);
    }
    if (!ticket || ticket.status !== TicketStatus.PENDING_APPROVAL) {
      throw new AppException(ErrorCode.CONFLICT, 'Ticket is no longer pending approval', 409);
    }
    const actor = await this.users.findById(parsed.actor);
    if (!actor || !actor.isActive) {
      throw new AppException(ErrorCode.UNAUTHORIZED, 'The link holder cannot act on this approval', 401);
    }
    const user: User = {
      id: actor._id.toString(),
      role: actor.role,
      teamId: actor.team?.toString(),
    };
    if (user.role !== Role.ADMIN && ticket.approver !== user.id) {
      throw new AppException(ErrorCode.FORBIDDEN, 'You are not the approver for this ticket', 403);
    }
    const done =
      action === 'approve' ? await this.workflow.approve(user, ticket._id.toString(), comment) : await this.workflow.reject(user, ticket._id.toString(), comment ?? 'Rejected via approval link');
    // Burn the token only after a successful decision.
    await this.notifications.updateById(notification._id.toString(), { $set: { linkUsedAt: new Date() } });
    return done;
  }

  private verifyFor(token: string): ApprovalLinkToken {
    if (!token) {
      throw new AppException(ErrorCode.UNAUTHORIZED, 'Approval link is missing', 401);
    }
    return this.links.verify(token);
  }

  private async nameLookup(ids: (string | undefined)[]) {
    const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
    const users = await this.users.list({ _id: { $in: unique } }, 1, Math.max(unique.length, 1));
    const teams = await this.teams.listAll();
    // The lean classes don't declare _id, so the runtime id is read via unknown.
    const byId = new Map<string, string>();
    for (const user of users) {
      byId.set((user as unknown as { _id: { toString(): string } })._id.toString(), user.name);
    }
    for (const team of teams) {
      byId.set((team as unknown as { _id: { toString(): string } })._id.toString(), team.name);
    }
    return byId;
  }
}
