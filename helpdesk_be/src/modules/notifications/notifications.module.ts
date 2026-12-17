import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UsersModule } from '../users/users.module.js';
import { TeamsModule } from '../teams/teams.module.js';
import { EmailAdapter } from './adapters/email.adapter.js';
import { TeamsAdapter } from './adapters/teams.adapter.js';
import { NotificationsController } from './controllers/notifications.controller.js';
import { NotificationsRepository } from './repositories/notifications.repository.js';
import { Notification, NotificationSchema } from './schemas/notification.schema.js';
import { NotificationService } from './services/notification.service.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Notification.name, schema: NotificationSchema }]),
    UsersModule,
    TeamsModule,
  ],
  controllers: [NotificationsController],
  providers: [NotificationsRepository, NotificationService, EmailAdapter, TeamsAdapter],
  exports: [NotificationsRepository, NotificationService],
})
export class NotificationsModule {}
