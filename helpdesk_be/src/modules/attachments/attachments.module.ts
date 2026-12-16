import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TicketsModule } from '../tickets/tickets.module.js';
import { AttachmentsController } from './controllers/attachments.controller.js';
import { AttachmentsRepository } from './repositories/attachments.repository.js';
import { Attachment, AttachmentSchema } from './schemas/attachment.schema.js';
import { AttachmentsService } from './services/attachments.service.js';
import { StorageService } from './storage.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Attachment.name, schema: AttachmentSchema }]),
    TicketsModule,
  ],
  controllers: [AttachmentsController],
  providers: [StorageService, AttachmentsRepository, AttachmentsService],
  exports: [StorageService, AttachmentsRepository],
})
export class AttachmentsModule {}
