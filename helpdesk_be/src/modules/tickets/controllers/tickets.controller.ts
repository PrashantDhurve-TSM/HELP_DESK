import { Body, Controller, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  objectIdSchema,
  Permission,
  ticketCreateSchema,
  ticketListQuerySchema,
  ticketUpdateSchema,
} from '@helpdesk/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { TicketsService } from '../services/tickets.service.js';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly tickets: TicketsService) {}

  @Post()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @RequirePermissions(Permission.TICKET_CREATE)
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body(new ZodValidationPipe(ticketCreateSchema)) body: Parameters<TicketsService['create']>[1],
  ) {
    return this.tickets.create(user, body, idempotencyKey);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(ticketListQuerySchema)) query: Parameters<TicketsService['list']>[1],
  ) {
    return this.tickets.list(user, query);
  }

  @Get(':id')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
  ) {
    return this.tickets.get(user, id);
  }

  @Patch(':id')
  @RequirePermissions(Permission.TICKET_UPDATE)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(ticketUpdateSchema)) body: Parameters<TicketsService['update']>[2],
  ) {
    return this.tickets.update(user, id, body);
  }
}
