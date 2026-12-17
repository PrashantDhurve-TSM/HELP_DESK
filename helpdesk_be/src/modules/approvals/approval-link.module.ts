import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ApprovalLinkService } from './approval-link.service.js';

// Standalone so both NotificationsModule (signs links on approval requests)
// and ApprovalsModule (verifies + acts on them) can use it without a cycle.
@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      }),
    }),
  ],
  providers: [ApprovalLinkService],
  exports: [ApprovalLinkService],
})
export class ApprovalLinkModule {}
