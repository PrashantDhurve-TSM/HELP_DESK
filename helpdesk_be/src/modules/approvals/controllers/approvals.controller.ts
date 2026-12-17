import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Permission, TicketStatus } from '@helpdesk/shared';
import { z } from 'zod';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { Public } from '../../../common/decorators/public.decorator.js';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { ApprovalsService } from '../services/approvals.service.js';
import { AppException } from '../../../common/exceptions/AppException.js';

const tokenSchema = z.string().trim().min(10).max(4000);
const decisionSchema = z.object({
  token: tokenSchema,
  action: z.enum(['approve', 'reject']),
  comment: z.string().trim().min(3).max(2000).optional(),
});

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

  // Q5: the signed email link. The JWT is the auth — no login needed, so the
  // route is public but the token is 15m-TTL and single-use.
  @Get('link')
  @Public()
  linkInfo(@Query('token', new ZodValidationPipe(tokenSchema)) token: string) {
    return this.approvals.linkInfo(token);
  }

  @Post('link')
  @Public()
  decide(@Body(new ZodValidationPipe(decisionSchema)) body: { token: string; action: 'approve' | 'reject'; comment?: string }) {
    return this.approvals.decide(body.token, body.action, body.comment);
  }
}
