import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationType, SlaState, TicketStatus } from '@helpdesk/shared';
import { calculateSlaState } from '../common/utils/slaCalculator.js';
import { NotificationService } from '../modules/notifications/services/notification.service.js';
import { SettingsService } from '../modules/settings/services/settings.service.js';
import { TeamsRepository } from '../modules/teams/repositories/teams.repository.js';
import { TicketsRepository } from '../modules/tickets/repositories/tickets.repository.js';

@Injectable()
export class SlaCheckJob {
  private readonly logger = new Logger(SlaCheckJob.name);

  constructor(
    private readonly tickets: TicketsRepository,
    private readonly settings: SettingsService,
    private readonly teams: TeamsRepository,
    private readonly notifications: NotificationService,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES)
  async run(): Promise<void> {
    const settings = await this.settings.get();
    const tickets = await this.tickets.findByStatus([
      TicketStatus.NEW,
      TicketStatus.PENDING_APPROVAL,
      TicketStatus.OPEN,
      TicketStatus.IN_PROGRESS,
    ]);

    await Promise.all(tickets.map((ticket) => this.check(ticket, settings.dueSoonPercent)));
  }

  private async check(ticket: Awaited<ReturnType<TicketsRepository['findByStatus']>>[number], dueSoonPercent: number) {
    const dueAt = ticket.solveDueAt;
    if (!dueAt) {
      return;
    }
    const state = calculateSlaState(dueAt, new Date(), dueSoonPercent);
    if (state === ticket.slaState || state === SlaState.ON_TRACK) {
      return;
    }
    await this.tickets.updateWithVersion(ticket._id.toString(), ticket.version, { $set: { slaState: state } });
    const team = await this.teams.findById(ticket.team);
    if (!team?.lead) {
      return;
    }
    const type = state === SlaState.LATE ? NotificationType.SLA_LATE : NotificationType.SLA_DUE_SOON;
    void this.notifications.notify(team.lead, type, ticket._id.toString(), `Ticket ${ticket.number} is ${state.toLowerCase()}`).catch(
      (error: unknown) => this.logger.error({ err: error }, 'SLA notification failed'),
    );
  }
}
