import { Injectable } from '@nestjs/common';
import { ErrorCode, scopeFilter } from '@helpdesk/shared';
import { sanitizeFileName } from '../../../common/utils/fileName.js';
import { AppException } from '../../../common/exceptions/AppException.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { validateUpload } from '../../../common/utils/fileType.js';
import { TicketsRepository } from '../../tickets/repositories/tickets.repository.js';
import { AttachmentsRepository } from '../repositories/attachments.repository.js';
import { StorageService } from '../storage.service.js';

@Injectable()
export class AttachmentsService {
  constructor(
    private readonly attachments: AttachmentsRepository,
    private readonly tickets: TicketsRepository,
    private readonly storage: StorageService,
  ) {}

  async upload(user: AuthenticatedUser, ticketId: string, files: Express.Multer.File[]) {
    await this.assertTicket(user, ticketId);
    return Promise.all(files.map((file) => this.save(user.id, ticketId, file)));
  }

  async list(user: AuthenticatedUser, ticketId: string) {
    await this.assertTicket(user, ticketId);
    return this.attachments.listForTicket(ticketId);
  }

  async download(user: AuthenticatedUser, id: string) {
    const attachment = await this.attachments.findById(id);
    if (!attachment) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Attachment not found', 404);
    }
    await this.assertTicket(user, attachment.ticket);
    return {
      attachment,
      // Control characters are stripped and the name is RFC 5981 percent-encoded
      // so a stored file name cannot inject extra response headers.
      safeFileName: sanitizeFileName(attachment.fileName),
      buffer: await this.storage.read(attachment.storageKey),
    };
  }

  private async save(userId: string, ticketId: string, file: Express.Multer.File) {
    if (file.size > 10 * 1024 * 1024) {
      throw new AppException(ErrorCode.VALIDATION_ERROR, 'Attachment exceeds 10 MB', 400);
    }
    let mimeType: string;
    try {
      mimeType = await validateUpload(file.buffer);
    } catch {
      throw new AppException(ErrorCode.VALIDATION_ERROR, 'Unsupported attachment type', 400);
    }
    const storageKey = await this.storage.save(file.buffer, mimeType);
    return this.attachments.create({
      ticket: ticketId,
      uploadedBy: userId,
      fileName: sanitizeFileName(file.originalname),
      size: file.size,
      mimeType,
      storageKey,
    });
  }

  private async assertTicket(user: AuthenticatedUser, ticketId: string) {
    const ticket = await this.tickets.findScoped({ _id: ticketId, ...scopeFilter(user) });
    if (!ticket) {
      throw new AppException(ErrorCode.NOT_FOUND, 'Ticket not found', 404);
    }
  }
}
