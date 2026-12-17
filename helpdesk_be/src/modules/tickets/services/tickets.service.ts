import { Injectable } from '@nestjs/common';
import {
  ErrorCode,
  EventType,
  NotificationType,
  Priority,
  Role,
  TicketStatus,
  scopeFilter,
  type TicketCreateInput,
  type TicketListQuery,
} from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { CategoriesRepository } from '../../categories/repositories/categories.repository.js';
import { SettingsService } from '../../settings/services/settings.service.js';
import { TeamsRepository } from '../../teams/repositories/teams.repository.js';
import { UsersRepository } from '../../users/repositories/users.repository.js';
import { NotificationService } from '../../notifications/services/notification.service.js';
import { ApprovalLinkService, newTokenId } from '../../approvals/approval-link.service.js';
import { UserLifecycleService } from '../../../common/services/user-lifecycle.service.js';
import { addWorkingMinutes, calculateSlaState } from '../../../common/utils/slaCalculator.js';
import { escapeRegExp } from '../../../common/utils/text.js';
import { toTicketView } from '../mappers/ticket.mapper.js';
import { CounterRepository } from '../repositories/counter.repository.js';
import { TicketEventsRepository } from '../repositories/ticket-events.repository.js';
import { TicketsRepository } from '../repositories/tickets.repository.js';

@Injectable()
export class TicketsService {
  constructor(
    private readonly tickets: TicketsRepository,
    private readonly events: TicketEventsRepository,
    private readonly counters: CounterRepository,
    private readonly categories: CategoriesRepository,
    private readonly teams: TeamsRepository,
    private readonly users: UsersRepository,
    private readonly settings: SettingsService,
    private readonly notifications: NotificationService,
    private readonly links: ApprovalLinkService,
    lifecycle: UserLifecycleService,
  ) {
    lifecycle.onDeactivated((agentId) => this.releaseAgentTickets(agentId));
  }

  async create(user: AuthenticatedUser, input: TicketCreateInput, idempotencyKey?: string) {
    if (idempotencyKey) {
      const existing = await this.tickets.findOne({ idempotencyKey, requester: user.id });
      if (existing) {
        return this.get(user, existing._id.toString());
      }
    }

    const category = await this.categories.findById(input.categoryId);
    if (!category || !category.isActive) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Category not found', 404);
    }
    const team = await this.teams.findById(category.defaultTeam.toString());
    const requester = await this.users.findById(user.id);
    if (!requester) {
      throw new AppException(ErrorCode.UNAUTHORIZED, 'Requester not found', 401);
    }

    const settings = await this.settings.get();
    let office = requester.office ?? settings.offices[0]?.name;
    if (!office) {
      // C5: routing silently fell back — an admin must fix the profile/office config.
      office = 'Default office';
      void this.adminAlert(
        `Ticket creation fell back to "Default office" because no office is configured and ${requester.name} has no office profile. Set an office for the user or add one under Settings → Offices.`,
      ).catch(() => undefined);
    }

    // Q1/C6: a category without an active team no longer blocks creation — the
    // ticket routes to an admin so it is visible and can be re-assigned, and
    // an admin alert explains the broken config.
    let approver: string;
    let teamId: string;
    if (team && team.isActive) {
      approver = await this.resolveApprover(team.lead, user.id);
      teamId = team._id.toString();
    } else {
      const admin = await this.users.findOne({ role: Role.ADMIN, isActive: true });
      if (!admin) {
        throw new AppException(ErrorCode.CONFLICT, 'No active team or administrator is available; contact IT', 409);
      }
      approver = admin._id.toString();
      // Keep the team association when one exists; otherwise the ticket is
      // anchored to the admin so it is at least visible and re-assignable.
      teamId = team?._id.toString() ?? admin.team?.toString() ?? admin._id.toString();
      void this.adminAlert(
        `"${category.name}" has no active team — the new ticket was routed to you instead. Assign a default team to the category under Settings → Categories.`,
      ).catch(() => undefined);
    }
    const counter = await this.counters.next('ticket');
    const ticket = await this.tickets.create({
      number: `HD-${counter.value}`,
      ...input,
      category: input.categoryId,
      requester: user.id,
      team: teamId,
      office,
      approver,
      status: TicketStatus.NEW,
      priority: Priority.MEDIUM,
      idempotencyKey,
      version: 0,
    });

    const routed = await this.tickets.updateWithVersion(ticket._id.toString(), 0, {
      $set: { status: TicketStatus.PENDING_APPROVAL },
    });
    if (!routed) {
      throw new AppException(ErrorCode.CONFLICT, 'Ticket routing failed; retry', 409);
    }
    await this.events.create({
      ticket: ticket._id.toString(),
      actor: user.id,
      type: EventType.CREATED,
      from: TicketStatus.NEW,
      to: TicketStatus.PENDING_APPROVAL,
      meta: { category: category.name, team: team?.name ?? 'no active team' },
      isStaffOnly: false,
    });
    const linkTokenId = newTokenId();
    const teamWebhook = team?.isActive ? team._id.toString() : undefined;
    const approvalLink = this.links.toLink(
      this.links.sign({ ticket: ticket._id.toString(), tokenId: linkTokenId, actor: approver }),
    );
    // Q5: the email/Teams message carries the signed single-use approval link.
    void this.notifications.notify(
      approver,
      NotificationType.APPROVAL_REQUIRED,
      ticket._id.toString(),
      `Ticket ${ticket.number} is waiting for approval. Approve from this link: ${approvalLink}`,
      teamWebhook,
      linkTokenId,
    ).catch(() => undefined);
    return this.get(user, ticket._id.toString());
  }

  async list(user: AuthenticatedUser, query: TicketListQuery) {
    const filter = scopeFilter(user);
    // The search string is regex-escaped so it matches literally and cannot
    // build a pathological pattern in the $regex engine.
    const escaped = query.search ? escapeRegExp(query.search) : undefined;
    const search = escaped
      ? { $or: [
          { number: { $regex: escaped, $options: 'i' } },
          { title: { $regex: escaped, $options: 'i' } },
        ] }
      : {};
    const criteria = {
      ...filter,
      ...search,
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.category ? { category: query.category } : {}),
    };
    const sortField = query.sort.replace('-', '');
    const direction = query.sort.startsWith('-') ? -1 : 1;
    const [items, total] = await Promise.all([
      this.tickets.list(criteria, query.page, query.limit, { [sortField]: direction }),
      this.tickets.count(criteria),
    ]);
    return {
      items: items.map((ticket) => ({ ...ticket, id: ticket._id.toString() })),
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  async get(user: AuthenticatedUser, id: string) {
    const ticket = await this.tickets.findScoped({ _id: id, ...scopeFilter(user) });
    if (!ticket) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Ticket not found', 404);
    }
    const events = await this.events.listForTicket(id);
    const view = toTicketView(ticket as unknown as Record<string, unknown>, user, events);
    // Role-aware detail page wants human names, not raw ids (same pattern as
    // the approvals inbox).
    const nameIds = [...new Set([ticket.requester, ticket.assignee, ticket.approver].filter(Boolean))];
    const users = await this.users.list({ _id: { $in: nameIds } }, 1, Math.max(nameIds.length, 1));
    const team = await this.teams.findById(ticket.team);
    const category = await this.categories.findById(ticket.category);
    const names = new Map<string, string>();
    for (const entry of users) {
      names.set((entry as unknown as { _id: { toString(): string } })._id.toString(), entry.name);
    }
    return {
      ...view,
      requesterName: names.get(ticket.requester) ?? 'Unknown requester',
      assigneeName: ticket.assignee ? names.get(ticket.assignee) : undefined,
      approverName: ticket.approver ? names.get(ticket.approver) : undefined,
      teamName: team?.name ?? 'Unknown team',
      categoryName: category?.name ?? 'Unknown category',
    };
  }

  async update(user: AuthenticatedUser, id: string, input: { priority?: Priority; categoryId?: string; reason?: string }) {
    const ticket = await this.assertScoped(user, id);
    const updates: Record<string, unknown> = {};
    if (input.priority) {
      const settings = await this.settings.get();
      const rule = settings.slaRules.find((item) => item.priority === input.priority);
      if (rule) {
        const office = settings.offices.find((item) => item.name === ticket.office);
        const start = ticket.slaStartAt ?? new Date();
        updates.firstReplyDueAt = office ? addWorkingMinutes(start, rule.firstReplyMinutes, office) : new Date(start.getTime() + rule.firstReplyMinutes * 60_000);
        updates.solveDueAt = office ? addWorkingMinutes(start, rule.solveMinutes, office) : new Date(start.getTime() + rule.solveMinutes * 60_000);
        updates.slaState = calculateSlaState(updates.solveDueAt as Date, new Date(), settings.dueSoonPercent);
      }
      updates.priority = input.priority;
    }
    if (input.categoryId) {
      const category = await this.categories.findById(input.categoryId);
      if (!category || !category.isActive) {
        throw new AppException(ErrorCode.NOT_FOUND, 'Category not found', 404);
      }
      const team = await this.teams.findById(category.defaultTeam.toString());
      if (!team) {
        throw new AppException(ErrorCode.CONFLICT, 'Category has no team', 409);
      }
      updates.category = input.categoryId;
      if (team._id.toString() !== ticket.team) {
        updates.team = team._id.toString();
        updates.assignee = undefined;
        updates.status = TicketStatus.OPEN;
      }
    }
    const updated = await this.tickets.updateWithVersion(id, ticket.version, { $set: updates });
    if (!updated) {
      throw new AppException(ErrorCode.CONFLICT, 'Already decided or the ticket changed; refresh and retry', 409);
    }
    await this.events.create({
      ticket: id,
      actor: user.id,
      type: input.categoryId ? EventType.CATEGORY_CHANGED : EventType.PRIORITY_CHANGED,
      from: ticket.status,
      to: updated.status,
      meta: { reason: input.reason },
      isStaffOnly: false,
    });
    return this.get(user, id);
  }

  async releaseAgentTickets(agentId: string): Promise<void> {
    const tickets = await this.tickets.releaseAssignee(agentId);
    await Promise.all(tickets.map(async (ticket) => {
      await this.events.create({
        ticket: ticket._id.toString(),
        actor: agentId,
        type: EventType.ASSIGNED,
        from: ticket.status,
        to: ticket.status,
        meta: { reason: 'Agent deactivated' },
        isStaffOnly: true,
      });
      const team = await this.teams.findById(ticket.team);
      if (team?.lead) {
        void this.notifications.notify(
          team.lead,
          NotificationType.ASSIGNED,
          ticket._id.toString(),
          `Ticket ${ticket.number} returned to the team queue`,
        ).catch(() => undefined);
      }
    }));
  }

  // C5/C6: every active admin gets the routing-config alert so the broken
  // fallback is fixed instead of silently accumulating.
  private async adminAlert(message: string): Promise<void> {
    const admins = await this.users.list({ role: Role.ADMIN, isActive: true }, 1, 50);
    await Promise.all(
      admins.map((admin) =>
        this.notifications.notify((admin as unknown as { _id: { toString(): string } })._id.toString(), NotificationType.ADMIN_ALERT, undefined, message),
      ),
    );
  }

  private async resolveApprover(teamLead: string | undefined, requesterId: string): Promise<string> {
    if (teamLead && teamLead !== requesterId) {
      const lead = await this.users.findById(teamLead);
      if (lead?.isActive) {
        return teamLead;
      }
    }
    const admin = await this.users.findOne({ role: Role.ADMIN, isActive: true });
    if (!admin) {
      throw new AppException(ErrorCode.CONFLICT, 'No active administrator is available', 409);
    }
    return admin._id.toString();
  }

  private async assertScoped(user: AuthenticatedUser, id: string) {
    const ticket = await this.tickets.findScoped({ _id: id, ...scopeFilter(user) });
    if (!ticket) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Ticket not found', 404);
    }
    return ticket;
  }
}
