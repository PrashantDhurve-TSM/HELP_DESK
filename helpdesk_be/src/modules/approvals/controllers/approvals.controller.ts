import { Controller, Get, Query } from '@nestjs/common';
import { Permission, TicketStatus } from '@helpdesk/shared';
import { z } from 'zod';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { ApprovalsService } from '../services/approvals.service.js';

@Controller('approvals')
export class ApprovalsController {
  constructor(private readonly approvals: ApprovalsService) {}

  @Get()
  @RequirePermissions(Permission.TICKET_APPROVE)
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(z.object({
      status: z.nativeEnum(TicketStatus).default(TicketStatus.PENDING_APPROVAL),
    }))) query: { status: TicketStatus },
  ) {
    return this.approvals.list(user, query.status);
  }
}
