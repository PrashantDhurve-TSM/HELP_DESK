import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import { notificationQuerySchema, notificationReadSchema } from '@helpdesk/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { NotificationsRepository } from '../repositories/notifications.repository.js';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsRepository) {}

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(notificationQuerySchema)) query: { page: number; limit: number; unreadOnly?: boolean },
  ) {
    const filter = {
      recipient: user.id,
      ...(query.unreadOnly ? { isRead: false } : {}),
    };
    return this.notifications.list(filter, query.page, query.limit);
  }

  @Patch('read')
  read(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(notificationReadSchema)) body: { ids: string[] },
  ) {
    return this.notifications.markRead(body.ids, user.id);
  }
}
