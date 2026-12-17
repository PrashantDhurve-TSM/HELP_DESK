import { Module } from '@nestjs/common';
import { TicketsModule } from '../tickets/tickets.module.js';
import { UsersModule } from '../users/users.module.js';
import { TeamsModule } from '../teams/teams.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { ApprovalLinkModule } from './approval-link.module.js';
import { ApprovalsController } from './controllers/approvals.controller.js';
import { ApprovalsService } from './services/approvals.service.js';

@Module({
  imports: [TicketsModule, UsersModule, TeamsModule, NotificationsModule, ApprovalLinkModule],
  controllers: [ApprovalsController],
  providers: [ApprovalsService],
})
export class ApprovalsModule {}
