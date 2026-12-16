import { Module } from '@nestjs/common';
import { TicketsModule } from '../tickets/tickets.module.js';
import { ApprovalsController } from './controllers/approvals.controller.js';
import { ApprovalsService } from './services/approvals.service.js';

@Module({
  imports: [TicketsModule],
  controllers: [ApprovalsController],
  providers: [ApprovalsService],
})
export class ApprovalsModule {}
