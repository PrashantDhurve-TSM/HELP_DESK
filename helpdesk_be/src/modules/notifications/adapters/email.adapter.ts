import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';

@Injectable()
export class EmailAdapter {
  constructor(private readonly config: ConfigService) {}

  async send(to: string, subject: string, message: string): Promise<void> {
    const host = this.config.get<string>('SMTP_HOST');
    if (!host) {
      return;
    }
    const transporter = nodemailer.createTransport({
      host,
      port: this.config.get<number>('SMTP_PORT'),
      secure: this.config.get<number>('SMTP_PORT') === 465,
      auth: this.config.get('SMTP_USER')
        ? { user: this.config.get('SMTP_USER'), pass: this.config.get('SMTP_PASSWORD') }
        : undefined,
    });
    await transporter.sendMail({
      from: this.config.getOrThrow<string>('SMTP_FROM'),
      to,
      subject,
      text: message,
    });
  }
}
