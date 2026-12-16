import { Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '@helpdesk/shared';
import { UsersRepository } from '../../users/repositories/users.repository.js';
import { EmailAdapter } from '../adapters/email.adapter.js';
import { TeamsAdapter } from '../adapters/teams.adapter.js';
import { NotificationsRepository } from '../repositories/notifications.repository.js';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly notifications: NotificationsRepository,
    private readonly users: UsersRepository,
    private readonly email: EmailAdapter,
    private readonly teams: TeamsAdapter,
  ) {}

  async notify(recipientId: string, type: NotificationType, ticketId: string, message: string): Promise<void> {
    const notification = await this.notifications.create({
      recipient: recipientId,
      type,
      ticket: ticketId,
      message,
      isRead: false,
      channelStatus: [{ channel: 'in-app', status: 'sent', attempts: 1 }],
    });
    const recipient = await this.users.findById(recipientId);
    if (!recipient) {
      return;
    }
    await Promise.all([
      this.sendWithRetry('email', () => this.email.send(recipient.email, type, message), notification._id.toString()),
      this.sendWithRetry('teams', () => this.teams.send(message), notification._id.toString()),
    ]);
  }

  private async sendWithRetry(channel: string, send: () => Promise<void>, notificationId: string): Promise<void> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        await send();
        await this.notifications.updateById(notificationId, {
          $push: { channelStatus: { channel, status: 'sent', attempts: attempt } },
        });
        return;
      } catch (error) {
        lastError = error;
      }
    }
    this.logger.error({ err: lastError, notificationId, channel }, 'Notification channel failed');
    await this.notifications.updateById(notificationId, {
      $push: { channelStatus: { channel, status: 'failed', attempts: 3, error: String(lastError) } },
    });
  }
}
