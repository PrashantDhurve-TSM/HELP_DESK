import { Injectable, Logger } from '@nestjs/common';
import { NotificationType } from '@helpdesk/shared';
import { UsersRepository } from '../../users/repositories/users.repository.js';
import { TeamsRepository } from '../../teams/repositories/teams.repository.js';
import { EmailAdapter } from '../adapters/email.adapter.js';
import { TeamsAdapter } from '../adapters/teams.adapter.js';
import { NotificationsRepository } from '../repositories/notifications.repository.js';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    private readonly notifications: NotificationsRepository,
    private readonly users: UsersRepository,
    private readonly teams: TeamsRepository,
    private readonly email: EmailAdapter,
    private readonly teamsAdapter: TeamsAdapter,
  ) {}

  // teamId (when supplied) routes the Teams post to that team's channel
  // webhook instead of the global one (Q8); linkToken stores the Q5
  // single-use approval token on the notification document.
  async notify(
    recipientId: string,
    type: NotificationType,
    ticketId: string | undefined,
    message: string,
    teamId?: string,
    linkToken?: string,
  ): Promise<void> {
    const notification = await this.notifications.create({
      recipient: recipientId,
      type,
      ticket: ticketId,
      message,
      isRead: false,
      channelStatus: [{ channel: 'in-app', status: 'sent', attempts: 1 }],
      ...(linkToken ? { linkToken } : {}),
    });
    const recipient = await this.users.findById(recipientId);
    if (!recipient || !recipient.isActive) {
      return;
    }
    const team = teamId ? await this.teams.findById(teamId) : null;
    await Promise.all([
      this.sendWithRetry('email', () => this.email.send(recipient.email, type, message), notification._id.toString()),
      this.sendWithRetry('teams', () => this.teamsAdapter.send(message, team?.webhookUrl), notification._id.toString()),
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
