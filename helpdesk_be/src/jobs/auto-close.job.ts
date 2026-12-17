import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { NotificationType, TicketStatus } from '@helpdesk/shared';
import { TicketsRepository } from '../modules/tickets/repositories/tickets.repository.js';
import { TicketWorkflowService } from '../modules/tickets/services/ticket-workflow.service.js';
import { SettingsService } from '../modules/settings/services/settings.service.js';
import { NotificationService } from '../modules/notifications/services/notification.service.js';

@Injectable()
export class AutoCloseJob {
  private readonly logger = new Logger(AutoCloseJob.name);

  constructor(
    private readonly tickets: TicketsRepository,
    private readonly workflow: TicketWorkflowService,
    private readonly settings: SettingsService,
    private readonly notifications: NotificationService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async run(): Promise<void> {
    const settings = await this.settings.get();
    const tickets = await this.tickets.findByStatus([TicketStatus.RESOLVED, TicketStatus.WAITING_ON_REQUESTER]);
    await Promise.all(
      tickets.map((ticket) =>
        this.workflow.closeExpired(ticket._id.toString()).catch((error: unknown) => {
          this.logger.error({ err: error, ticketId: ticket._id.toString() }, 'Auto-close failed');
        }),
      ),
    );
    // Q6/W1: before the 7-day waiting auto-close, warn the requester once,
    // N days ahead (N is admin-configurable in settings, default 5 -> day 2).
    for (const ticket of tickets) {
      if (ticket.status !== TicketStatus.WAITING_ON_REQUESTER || !ticket.pausedAt || ticket.autoCloseWarnAt) {
        continue;
      }
      const waitDays = 7;
      const warnDays = Math.min(settings.autoCloseWarnDays, waitDays);
      const ageDays = (Date.now() - ticket.pausedAt.getTime()) / (24 * 60 * 60 * 1000);
      if (ageDays < waitDays - warnDays) {
        continue;
      }
      const marked = await this.tickets.setAutoCloseWarnAt(ticket._id.toString());
      if (!marked) continue;
      void this.notifications
        .notify(
          ticket.requester,
          NotificationType.AUTO_CLOSE_WARNING,
          ticket._id.toString(),
          `Ticket ${ticket.number} will auto-close if it stays waiting. Reply or reopen to keep it open.`,
        )
        .catch(() => undefined);
    }
  }
}
