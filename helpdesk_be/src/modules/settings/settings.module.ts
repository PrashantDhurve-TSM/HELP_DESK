import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SettingsController } from './controllers/settings.controller.js';
import { SettingsRepository } from './repositories/settings.repository.js';
import { Settings, SettingsSchema } from './schemas/settings.schema.js';
import { SettingsService } from './services/settings.service.js';

@Module({
  imports: [MongooseModule.forFeature([{ name: Settings.name, schema: SettingsSchema }])],
  controllers: [SettingsController],
  providers: [SettingsRepository, SettingsService],
  exports: [SettingsRepository, SettingsService],
})
export class SettingsModule {}
