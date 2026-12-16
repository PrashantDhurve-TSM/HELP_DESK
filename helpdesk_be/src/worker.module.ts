import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnvironment } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { UserLifecycleModule } from './common/services/user-lifecycle.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnvironment }),
    UserLifecycleModule,
    DatabaseModule,
    JobsModule,
  ],
})
export class WorkerModule {}
