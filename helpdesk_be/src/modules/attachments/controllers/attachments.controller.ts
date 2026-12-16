import {
  Controller,
  Get,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Post,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { FilesInterceptor } from '@nestjs/platform-express';
import { objectIdSchema, Permission } from '@helpdesk/shared';
import type { Response } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { AttachmentsService } from '../services/attachments.service.js';

@Controller()
// Upload endpoints can be abused to fill storage, so limit them below the
// global rate.
@Throttle({ default: { limit: 20, ttl: 60_000 } })
export class AttachmentsController {
  constructor(private readonly attachments: AttachmentsService) {}

  @Post('tickets/:id/attachments')
  @RequirePermissions(Permission.TICKET_CREATE)
  @UseInterceptors(FilesInterceptor('files', 5, { limits: { fileSize: 10 * 1024 * 1024 } }))
  upload(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @UploadedFiles(new ParseFilePipe({ validators: [new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 })] }))
    files: Express.Multer.File[],
  ) {
    return this.attachments.upload(user, id, files);
  }

  @Get('tickets/:id/attachments')
  @RequirePermissions(Permission.TICKET_READ_OWN)
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
  ) {
    return this.attachments.list(user, id);
  }

  @Get('attachments/:id')
  @RequirePermissions(Permission.TICKET_READ_OWN)
  async download(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.attachments.download(user, id);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Type', result.attachment.mimeType);
    // RFC 5981 filename* keeps the header injection-free even for odd names.
    const encodedName = encodeURIComponent(result.safeFileName);
    response.setHeader('Content-Disposition', `attachment; filename="download"; filename*=UTF-8''${encodedName}`);
    return result.buffer;
  }
}
