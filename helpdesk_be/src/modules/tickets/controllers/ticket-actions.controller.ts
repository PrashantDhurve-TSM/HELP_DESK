import { Body, Controller, Param, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  approvalSchema,
  assignmentSchema,
  holdSchema,
  objectIdSchema,
  overrideSchema,
  Permission,
  ratingSchema,
  rejectionSchema,
  resolutionSchema,
  reasonSchema,
} from '@helpdesk/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { TicketWorkflowService } from '../services/ticket-workflow.service.js';

@Controller('tickets/:id')
// Every route here mutates state; a tighter limit than the global 100/60s
// slows brute-force abuse of status transitions and rating races.
@Throttle({ default: { limit: 30, ttl: 60_000 } })
export class TicketActionsController {
  constructor(private readonly workflow: TicketWorkflowService) {}

  @Post('approve')
  @RequirePermissions(Permission.TICKET_APPROVE)
  approve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(approvalSchema)) body: { comment?: string; agentId?: string },
  ) {
    return this.workflow.approve(user, id, body.comment, body.agentId);
  }

  @Post('reject')
  @RequirePermissions(Permission.TICKET_APPROVE)
  reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(rejectionSchema)) body: { comment: string },
  ) {
    return this.workflow.reject(user, id, body.comment);
  }

  @Post('assign')
  @RequirePermissions(Permission.TICKET_ASSIGN)
  assign(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(assignmentSchema)) body: { agentId: string },
  ) {
    return this.workflow.assign(user, id, body.agentId);
  }

  @Post('take')
  @RequirePermissions(Permission.TICKET_TAKE)
  take(@CurrentUser() user: AuthenticatedUser, @Param('id', new ZodValidationPipe(objectIdSchema)) id: string) {
    return this.workflow.take(user, id);
  }

  @Post('start')
  @RequirePermissions(Permission.TICKET_UPDATE)
  start(@CurrentUser() user: AuthenticatedUser, @Param('id', new ZodValidationPipe(objectIdSchema)) id: string) {
    return this.workflow.start(user, id);
  }

  @Post('hold')
  @RequirePermissions(Permission.TICKET_UPDATE)
  hold(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(holdSchema)) body: { reason: string },
  ) {
    return this.workflow.hold(user, id, body.reason);
  }

  @Post('resume')
  @RequirePermissions(Permission.TICKET_UPDATE)
  resume(@CurrentUser() user: AuthenticatedUser, @Param('id', new ZodValidationPipe(objectIdSchema)) id: string) {
    return this.workflow.resume(user, id);
  }

  @Post('resolve')
  @RequirePermissions(Permission.TICKET_RESOLVE)
  resolve(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(resolutionSchema)) body: Parameters<TicketWorkflowService['resolve']>[2] extends never ? never : { reason: Parameters<TicketWorkflowService['resolve']>[2]; note: string },
  ) {
    return this.workflow.resolve(user, id, body.reason, body.note);
  }

  @Post('close')
  close(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(ratingSchema)) body: { stars: number; comment?: string },
  ) {
    return this.workflow.close(user, id, body.stars, body.comment);
  }

  @Post('reopen')
  reopen(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(reasonSchema)) body: { reason: string },
  ) {
    return this.workflow.reopen(user, id, body.reason);
  }

  @Post('cancel')
  cancel(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(reasonSchema)) body: { reason: string },
  ) {
    return this.workflow.cancel(user, id, body.reason);
  }

  @Post('override')
  @RequirePermissions(Permission.TICKET_UPDATE)
  override(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(overrideSchema)) body: Parameters<TicketWorkflowService['override']>[2] extends never ? never : { status: Parameters<TicketWorkflowService['override']>[2]; reason: string },
  ) {
    return this.workflow.override(user, id, body.status, body.reason);
  }
}
