import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { commentSchema, objectIdSchema, Permission, publicReplySchema } from '@helpdesk/shared';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { CommentsService } from '../services/comments.service.js';

@Controller('tickets/:id')
export class CommentsController {
  constructor(private readonly comments: CommentsService) {}

  @Post('updates')
  @RequirePermissions(Permission.TICKET_UPDATE)
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(commentSchema)) body: { text: string; attachmentIds: string[] },
  ) {
    return this.comments.update(user, id, body.text, body.attachmentIds);
  }

  @Post('info-requests')
  @RequirePermissions(Permission.TICKET_UPDATE)
  infoRequest(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(commentSchema)) body: { text: string; attachmentIds: string[] },
  ) {
    return this.comments.infoRequest(user, id, body.text, body.attachmentIds);
  }

  @Post('answer')
  answer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(commentSchema)) body: { text: string; attachmentIds: string[] },
  ) {
    return this.comments.answer(user, id, body.text, body.attachmentIds);
  }

  @Post('reply')
  reply(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(publicReplySchema)) body: { text: string; attachmentIds: string[] },
  ) {
    return this.comments.reply(user, id, body.text, body.attachmentIds);
  }

  @Post('notes')
  @RequirePermissions(Permission.NOTE_WRITE)
  note(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(commentSchema)) body: { text: string; attachmentIds: string[] },
  ) {
    return this.comments.note(user, id, body.text, body.attachmentIds);
  }

  @Get('comments')
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
  ) {
    return this.comments.list(user, id);
  }
}
