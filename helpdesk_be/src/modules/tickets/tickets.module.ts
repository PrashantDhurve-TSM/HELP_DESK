import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CategoriesModule } from '../categories/categories.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { TeamsModule } from '../teams/teams.module.js';
import { UsersModule } from '../users/users.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ApprovalLinkModule } from '../approvals/approval-link.module.js';
import { TicketsController } from './controllers/tickets.controller.js';
import { CounterRepository } from './repositories/counter.repository.js';
import { TicketEventsRepository } from './repositories/ticket-events.repository.js';
import { TicketsRepository } from './repositories/tickets.repository.js';
import { Counter, CounterSchema } from './schemas/counter.schema.js';
import { TicketEvent, TicketEventSchema } from './schemas/ticket-event.schema.js';
import { Ticket, TicketSchema } from './schemas/ticket.schema.js';
import { TicketsService } from './services/tickets.service.js';
import { TicketWorkflowService } from './services/ticket-workflow.service.js';
import { TicketActionsController } from './controllers/ticket-actions.controller.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Ticket.name, schema: TicketSchema },
      { name: TicketEvent.name, schema: TicketEventSchema },
      { name: Counter.name, schema: CounterSchema },
    ]),
    CategoriesModule,
    SettingsModule,
    TeamsModule,
    UsersModule,
    NotificationsModule,
    ApprovalLinkModule,
  ],
  controllers: [TicketsController, TicketActionsController],
  providers: [TicketsRepository, TicketEventsRepository, CounterRepository, TicketsService, TicketWorkflowService],
  exports: [TicketsRepository, TicketEventsRepository, TicketsService, TicketWorkflowService],
})
export class TicketsModule {}
