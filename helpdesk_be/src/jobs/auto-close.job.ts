import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { TicketStatus } from '@helpdesk/shared';
import { TicketsRepository } from '../modules/tickets/repositories/tickets.repository.js';
import { TicketWorkflowService } from '../modules/tickets/services/ticket-workflow.service.js';

@Injectable()
export class AutoCloseJob {
  private readonly logger = new Logger(AutoCloseJob.name);

  constructor(
    private readonly tickets: TicketsRepository,
    private readonly workflow: TicketWorkflowService,
  ) {}

  @Cron(CronExpression.EVERY_HOUR)
  async run(): Promise<void> {
    const tickets = await this.tickets.findByStatus([TicketStatus.RESOLVED, TicketStatus.WAITING_ON_REQUESTER]);
    await Promise.all(
      tickets.map((ticket) =>
        this.workflow.closeExpired(ticket._id.toString()).catch((error: unknown) => {
          this.logger.error({ err: error, ticketId: ticket._id.toString() }, 'Auto-close failed');
        }),
      ),
    );
  }
}
