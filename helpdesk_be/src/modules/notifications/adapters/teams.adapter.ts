import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TeamsAdapter {
  constructor(private readonly config: ConfigService) {}

  async send(message: string): Promise<void> {
    const url = this.config.get<string>('TEAMS_WEBHOOK_URL');
    if (!url) {
      return;
    }
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: message }),
    });
    if (!response.ok) {
      throw new Error(`Teams returned ${response.status}`);
    }
  }
}
