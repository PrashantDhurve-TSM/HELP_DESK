import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TicketsModule } from '../tickets/tickets.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AttachmentsModule } from '../attachments/attachments.module.js';
import { CommentsController } from './controllers/comments.controller.js';
import { CommentsRepository } from './repositories/comments.repository.js';
import { Comment, CommentSchema } from './schemas/comment.schema.js';
import { CommentsService } from './services/comments.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Comment.name, schema: CommentSchema }]),
    TicketsModule,
    NotificationsModule,
    AttachmentsModule,
  ],
  controllers: [CommentsController],
  providers: [CommentsRepository, CommentsService],
})
export class CommentsModule {}
