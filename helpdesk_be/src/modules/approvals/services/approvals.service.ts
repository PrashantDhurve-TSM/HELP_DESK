import { Injectable } from '@nestjs/common';
import { TicketStatus } from '@helpdesk/shared';
import type { AuthenticatedUser as User } from '../../../common/types/authenticated-user.js';
import { TicketsRepository } from '../../tickets/repositories/tickets.repository.js';

@Injectable()
export class ApprovalsService {
  constructor(private readonly tickets: TicketsRepository) {}

  list(user: User, status = TicketStatus.PENDING_APPROVAL) {
    return this.tickets.list({ approver: user.id, status }, 1, 100, { createdAt: 1 });
  }
}
