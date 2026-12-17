import { Injectable } from '@nestjs/common';
import {
  ErrorCode,
  EventType,
  NotificationType,
  ResolutionReason,
  Role,
  TicketStatus,
  canTransition,
  scopeFilter,
} from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import type { Ticket } from '../schemas/ticket.schema.js';
import { UsersRepository } from '../../users/repositories/users.repository.js';
import { TeamsRepository } from '../../teams/repositories/teams.repository.js';
import { NotificationService } from '../../notifications/services/notification.service.js';
import { SettingsService } from '../../settings/services/settings.service.js';
import { addWorkingMinutes, pauseResumeUpdate } from '../../../common/utils/slaCalculator.js';
import { TicketEventsRepository } from '../repositories/ticket-events.repository.js';
import { TicketsRepository } from '../repositories/tickets.repository.js';

@Injectable()
export class TicketWorkflowService {
  constructor(
    private readonly tickets: TicketsRepository,
    private readonly events: TicketEventsRepository,
    private readonly users: UsersRepository,
    private readonly teams: TeamsRepository,
    private readonly notifications: NotificationService,
    private readonly settings: SettingsService,
  ) {}

  async approve(user: AuthenticatedUser, id: string, comment?: string, agentId?: string) {
    const ticket = await this.assertAction(user, id, TicketStatus.PENDING_APPROVAL);
    this.assertApprover(user, ticket);
    const { firstReplyDueAt, solveDueAt } = await this.calculateDueDates(ticket.office, ticket.priority);
    // Q2/S1: the approver can appoint a same-team agent directly so the ticket
    // never sits unassigned once the SLA clock starts; otherwise the team's
    // default assignee is used.
    let assignee: string | undefined;
    if (agentId) {
      const agent = await this.users.findById(agentId);
      if (!agent || !agent.isActive || agent.team?.toString() !== ticket.team) {
        throw new AppException(ErrorCode.CONFLICT, 'Assigned agent must be active and on the ticket team', 409);
      }
      assignee = agentId;
    } else {
      assignee = await this.defaultAssigneeFor(ticket);
    }
    const updated = await this.transition(ticket, user, TicketStatus.OPEN, EventType.APPROVED, { slaStarted: true, comment, assignee }, {
      slaStartAt: new Date(),
      firstReplyDueAt,
      solveDueAt,
      ...(assignee ? { assignee } : {}),
    });
    this.notify(ticket.requester, NotificationType.APPROVED, id, `Ticket ${ticket.number} was approved`, ticket.team);
    if (assignee) {
      this.notify(assignee, NotificationType.ASSIGNED, id, `Ticket ${ticket.number} was assigned to you`, ticket.team);
    }
    return updated;
  }

  async reject(user: AuthenticatedUser, id: string, comment: string) {
    const ticket = await this.assertAction(user, id, TicketStatus.PENDING_APPROVAL);
    this.assertApprover(user, ticket);
    const updated = await this.transition(ticket, user, TicketStatus.REJECTED, EventType.REJECTED, { comment }, {
      rejectionComment: comment,
    });
    this.notify(ticket.requester, NotificationType.REJECTED, id, `Ticket ${ticket.number} was rejected`);
    return updated;
  }

  async assign(user: AuthenticatedUser, id: string, agentId: string) {
    if (user.role !== Role.TEAM_LEAD && user.role !== Role.ADMIN) {
      throw this.forbidden();
    }
    const ticket = await this.assertScoped(user, id);
    if (![TicketStatus.OPEN, TicketStatus.IN_PROGRESS].includes(ticket.status)) {
      throw new AppException(ErrorCode.CONFLICT, 'Ticket cannot be assigned in its current status', 409);
    }
    const agent = await this.users.findById(agentId);
    if (!agent || !agent.isActive || agent.team?.toString() !== ticket.team) {
      throw new AppException(ErrorCode.CONFLICT, 'Agent must be active and belong to the ticket team', 409);
    }
    const updated = await this.tickets.updateWithVersion(id, ticket.version, {
      $set: { assignee: agentId },
    });
    if (!updated) {
      throw new AppException(ErrorCode.CONFLICT, 'Already decided or the ticket changed; refresh and retry', 409);
    }
    await this.recordEvent(id, user.id, EventType.ASSIGNED, ticket.status, ticket.status, {
      assignee: agent.name,
    });
    this.notify(agentId, NotificationType.ASSIGNED, id, `Ticket ${ticket.number} was assigned to you`);
    return updated;
  }

  async take(user: AuthenticatedUser, id: string) {
    if (user.role !== Role.AGENT && user.role !== Role.TEAM_LEAD) {
      throw this.forbidden();
    }
    const ticket = await this.assertAction(user, id, TicketStatus.OPEN);
    if (ticket.assignee) {
      const assignee = await this.users.findById(ticket.assignee);
      throw new AppException(ErrorCode.CONFLICT, `Already assigned to ${assignee?.name ?? 'another agent'}`, 409);
    }
    const updated = await this.tickets.updateWithVersion(id, ticket.version, {
      $set: { assignee: user.id },
    });
    if (!updated) {
      throw new AppException(ErrorCode.CONFLICT, 'Already decided or the ticket changed; refresh and retry', 409);
    }
    await this.recordEvent(id, user.id, EventType.TAKEN, ticket.status, ticket.status, { assignee: user.id });
    const team = await this.teams.findById(ticket.team);
    if (team?.lead) {
      this.notify(team.lead, NotificationType.ASSIGNED, id, `Ticket ${ticket.number} was taken`);
    }
    return updated;
  }

  async start(user: AuthenticatedUser, id: string) {
    const ticket = await this.assertAction(user, id, TicketStatus.OPEN);
    this.assertAssignee(user, ticket);
    return this.transition(ticket, user, TicketStatus.IN_PROGRESS, EventType.STARTED, {});
  }

  async hold(user: AuthenticatedUser, id: string, reason: string) {
    const ticket = await this.assertAction(user, id, TicketStatus.IN_PROGRESS);
    this.assertAssignee(user, ticket);
    return this.transition(ticket, user, TicketStatus.ON_HOLD, EventType.HOLD, { reason }, { pausedAt: new Date() });
  }

  async resume(user: AuthenticatedUser, id: string) {
    const ticket = await this.assertAction(user, id, TicketStatus.ON_HOLD);
    this.assertAssignee(user, ticket);
    const { pauseMs, updates } = pauseResumeUpdate(ticket);
    return this.transition(ticket, user, TicketStatus.IN_PROGRESS, EventType.RESUMED, { pauseMs }, {
      ...updates,
    });
  }

  async resolve(user: AuthenticatedUser, id: string, reason: ResolutionReason, note: string) {
    const ticket = await this.assertAction(user, id, TicketStatus.IN_PROGRESS);
    this.assertAssignee(user, ticket);
    const updated = await this.transition(ticket, user, TicketStatus.RESOLVED, EventType.RESOLVED, { reason }, {
      resolution: { reason, note, at: new Date() },
      previousAssignee: ticket.assignee,
    });
    this.notify(ticket.requester, NotificationType.RESOLVED, id, `Ticket ${ticket.number} was resolved`);
    return updated;
  }

  async close(user: AuthenticatedUser, id: string, stars: number, comment?: string) {
    const ticket = await this.assertAction(user, id, TicketStatus.RESOLVED);
    if (ticket.requester !== user.id) {
      throw this.forbidden();
    }
    if (ticket.rating) {
      throw new AppException(ErrorCode.CONFLICT, 'Ticket was already rated', 409);
    }
    const updated = await this.transition(ticket, user, TicketStatus.CLOSED, EventType.CLOSED, { stars }, {
      rating: { stars, comment },
    });
    if (ticket.assignee) {
      this.notify(ticket.assignee, NotificationType.CLOSED, id, `Ticket ${ticket.number} was closed`);
    }
    return updated;
  }

  async reopen(user: AuthenticatedUser, id: string, reason: string) {
    const ticket = await this.assertScoped(user, id);
    if (ticket.requester !== user.id || !ticket.resolution) {
      throw this.forbidden();
    }
    if (ticket.status !== TicketStatus.RESOLVED && ticket.status !== TicketStatus.CLOSED) {
      throw new AppException(ErrorCode.CONFLICT, 'Ticket cannot be reopened', 409);
    }
    if (Date.now() - ticket.resolution.at.getTime() > 5 * 24 * 60 * 60 * 1000) {
      throw new AppException(ErrorCode.CONFLICT, 'Reopen window has expired', 409);
    }
    const previous = ticket.previousAssignee
      ? await this.users.findById(ticket.previousAssignee)
      : null;
    const assignee =
      previous?.isActive && previous.team?.toString() === ticket.team ? ticket.previousAssignee : undefined;
    const updated = await this.transition(ticket, user, TicketStatus.REOPENED, EventType.REOPENED, { reason }, {
      assignee,
      reopenCount: ticket.reopenCount + 1,
    });
    const resumed = await this.tickets.updateWithVersion(updated._id.toString(), updated.version, {
      $set: { status: TicketStatus.IN_PROGRESS },
    });
    if (!resumed) {
      throw new AppException(ErrorCode.CONFLICT, 'Already decided or the ticket changed; refresh and retry', 409);
    }
    await this.recordEvent(updated._id.toString(), user.id, EventType.REOPENED, TicketStatus.REOPENED, TicketStatus.IN_PROGRESS, {
      reason,
    });
    if (assignee) {
      this.notify(assignee, NotificationType.REOPENED, id, `Ticket ${ticket.number} was reopened`);
    }
    return resumed;
  }

  async cancel(user: AuthenticatedUser, id: string, reason: string) {
    const ticket = await this.assertScoped(user, id);
    if (ticket.requester !== user.id) {
      throw this.forbidden();
    }
    if ([TicketStatus.RESOLVED, TicketStatus.CLOSED, TicketStatus.REJECTED, TicketStatus.CANCELLED].includes(ticket.status)) {
      throw new AppException(ErrorCode.CONFLICT, 'Resolved tickets cannot be cancelled', 409);
    }
    return this.transition(ticket, user, TicketStatus.CANCELLED, EventType.CANCELLED, { reason });
  }

  async override(user: AuthenticatedUser, id: string, status: TicketStatus, reason: string) {
    if (user.role !== Role.ADMIN) {
      throw this.forbidden();
    }
    const ticket = await this.assertScoped(user, id);
    if (!canTransition(ticket.status, status, Role.ADMIN)) {
      throw new AppException(ErrorCode.CONFLICT, 'Invalid ticket transition', 409);
    }
    return this.transition(ticket, user, status, EventType.OVERRIDE, { reason }, {}, true);
  }

  async closeExpired(ticketId: string) {
    const ticket = await this.tickets.findById(ticketId);
    const system = await this.users.findOne({ role: Role.SYSTEM, isActive: true });
    if (!ticket || !system || ![TicketStatus.RESOLVED, TicketStatus.WAITING_ON_REQUESTER].includes(ticket.status)) {
      return null;
    }
    const waitDays = ticket.status === TicketStatus.RESOLVED ? 3 : 7;
    const startedAt = ticket.status === TicketStatus.RESOLVED ? ticket.resolution?.at : ticket.pausedAt;
    if (!startedAt || Date.now() - startedAt.getTime() < waitDays * 24 * 60 * 60 * 1000) {
      return null;
    }
    const updated = await this.tickets.updateWithVersion(ticketId, ticket.version, {
      $set: { status: TicketStatus.CLOSED },
    });
    if (updated) {
      await this.recordEvent(ticketId, system._id.toString(), EventType.CLOSED, ticket.status, TicketStatus.CLOSED, {
        reason: ticket.status === TicketStatus.RESOLVED ? 'Auto-close after three days' : 'Auto-close after seven waiting days',
      });
    }
    return updated;
  }

  private async transition(
    ticket: Ticket,
    user: AuthenticatedUser,
    to: TicketStatus,
    eventType: EventType,
    meta: Record<string, unknown>,
    updates: Record<string, unknown> = {},
    staffOnly = false,
  ) {
    if (!ticket || !canTransition(ticket.status, to, user.role)) {
      throw new AppException(ErrorCode.CONFLICT, 'Invalid ticket transition', 409);
    }
    const updated = await this.tickets.updateWithVersion(ticket._id.toString(), ticket.version, {
      $set: { status: to, ...updates },
    });
    if (!updated) {
      throw new AppException(ErrorCode.CONFLICT, 'Already decided or the ticket changed; refresh and retry', 409);
    }
    await this.recordEvent(ticket._id.toString(), user.id, eventType, ticket.status, to, meta, staffOnly);
    return updated;
  }

  private async assertAction(user: AuthenticatedUser, id: string, status: TicketStatus) {
    const ticket = await this.assertScoped(user, id);
    if (ticket.status !== status) {
      throw new AppException(ErrorCode.CONFLICT, `Ticket is not ${status}`, 409);
    }
    return ticket;
  }

  private async assertScoped(user: AuthenticatedUser, id: string) {
    const ticket = await this.tickets.findScoped({ _id: id, ...scopeFilter(user) });
    if (!ticket) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Ticket not found', 404);
    }
    return ticket;
  }

  private assertApprover(user: AuthenticatedUser, ticket: { approver?: string }) {
    if (user.role !== Role.ADMIN && ticket.approver !== user.id) {
      throw this.forbidden();
    }
  }

  private assertAssignee(user: AuthenticatedUser, ticket: { assignee?: string }) {
    if (ticket.assignee !== user.id && user.role !== Role.ADMIN) {
      throw this.forbidden();
    }
  }

  private forbidden(): AppException {
    return new AppException(ErrorCode.FORBIDDEN, 'Action is not permitted', 403);
  }

  private recordEvent(
    ticketId: string,
    actorId: string,
    type: EventType,
    from: TicketStatus,
    to: TicketStatus,
    meta: Record<string, unknown>,
    staffOnly = false,
  ) {
    return this.events.create({ ticket: ticketId, actor: actorId, type, from, to, meta, isStaffOnly: staffOnly });
  }

  private notify(recipientId: string, type: NotificationType, ticketId: string, message: string, teamId?: string): void {
    // teamId routes the Teams post to that team's channel (Q8).
    void this.notifications.notify(recipientId, type, ticketId, message, teamId).catch(() => undefined);
  }

  // S1: the team's default assignee takes a ticket on approval, but only
  // while they are active and still on that team.
  private async defaultAssigneeFor(ticket: { team: string; assignee?: string }): Promise<string | undefined> {
    if (ticket.assignee) return undefined;
    const team = await this.teams.findById(ticket.team);
    if (!team?.defaultAssignee) return undefined;
    const agent = await this.users.findById(team.defaultAssignee);
    return agent?.isActive && agent.team?.toString() === team._id.toString() ? agent._id.toString() : undefined;
  }

  private async calculateDueDates(officeName: string, priority: Ticket['priority']) {
    const settings = await this.settings.get();
    const rule = settings.slaRules.find((item) => item.priority === priority);
    const office = settings.offices.find((item) => item.name === officeName);
    const now = new Date();
    const firstReplyMinutes = rule?.firstReplyMinutes ?? 480;
    const solveMinutes = rule?.solveMinutes ?? 1440;
    return {
      firstReplyDueAt: office
        ? addWorkingMinutes(now, firstReplyMinutes, office)
        : new Date(now.getTime() + firstReplyMinutes * 60_000),
      solveDueAt: office
        ? addWorkingMinutes(now, solveMinutes, office)
        : new Date(now.getTime() + solveMinutes * 60_000),
    };
  }
}
