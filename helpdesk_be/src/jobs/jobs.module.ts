import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { NotificationsModule } from '../modules/notifications/notifications.module.js';
import { SettingsModule } from '../modules/settings/settings.module.js';
import { TeamsModule } from '../modules/teams/teams.module.js';
import { TicketsModule } from '../modules/tickets/tickets.module.js';
import { AutoCloseJob } from './auto-close.job.js';
import { SlaCheckJob } from './sla-check.job.js';

@Module({
  imports: [ScheduleModule.forRoot(), NotificationsModule, SettingsModule, TeamsModule, TicketsModule],
  providers: [AutoCloseJob, SlaCheckJob],
})
export class JobsModule {}
