import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TeamsAdapter {
  private readonly logger = new Logger(TeamsAdapter.name);

  constructor(private readonly config: ConfigService) {}

  // Q8: post to a specific team's channel when given; otherwise fall back to
  // the single global TEAMS_WEBHOOK_URL (legacy behaviour).
  async send(message: string, teamWebhookUrl?: string): Promise<void> {
    const url = teamWebhookUrl ?? this.config.get<string>('TEAMS_WEBHOOK_URL');
    if (!url) {
      return;
    }
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: message }),
    });
    if (!response.ok) {
      this.logger.warn({ status: response.status, channel: teamWebhookUrl ? 'team' : 'global' }, 'Teams webhook returned non-OK');
      throw new Error(`Teams returned ${response.status}`);
    }
  }
}
