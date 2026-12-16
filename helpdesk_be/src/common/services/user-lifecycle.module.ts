import { Global, Module } from '@nestjs/common';
import { UserLifecycleService } from './user-lifecycle.service.js';

@Global()
@Module({
  providers: [UserLifecycleService],
  exports: [UserLifecycleService],
})
export class UserLifecycleModule {}
