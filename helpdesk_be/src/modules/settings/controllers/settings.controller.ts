import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import {
  holidaySchema,
  officeSchema,
  Permission,
  settingsSlaSchema,
} from '@helpdesk/shared';
import { z } from 'zod';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import { SettingsService } from '../services/settings.service.js';

const officesSchema = z.array(officeSchema);
const officeNameSchema = z.string().trim().min(1).max(100);

@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  get() {
    return this.settings.get();
  }

  @Patch('sla')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  updateSla(@Body(new ZodValidationPipe(settingsSlaSchema)) body: Parameters<SettingsService['updateSla']>[0]) {
    return this.settings.updateSla(body);
  }

  @Patch('offices')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  updateOffices(@Body(new ZodValidationPipe(officesSchema)) body: Parameters<SettingsService['updateOffices']>[0]) {
    return this.settings.updateOffices(body);
  }

  @Delete('offices/:name')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  removeOffice(@Param('name', new ZodValidationPipe(officeNameSchema)) name: string) {
    return this.settings.removeOffice(name);
  }

  @Post('offices/:name/holidays')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  addHoliday(
    @Param('name', new ZodValidationPipe(officeNameSchema)) name: string,
    @Body(new ZodValidationPipe(holidaySchema)) body: { date: string },
  ) {
    return this.settings.addHoliday(name, body.date);
  }

  @Delete('offices/:name/holidays/:date')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  removeHoliday(
    @Param('name', new ZodValidationPipe(officeNameSchema)) name: string,
    @Param('date', new ZodValidationPipe(holidaySchema.shape.date)) date: string,
  ) {
    return this.settings.removeHoliday(name, date);
  }
}
