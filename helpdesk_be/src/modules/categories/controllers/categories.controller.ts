import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import {
  activeStatusSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  objectIdSchema,
  Permission,
} from '@helpdesk/shared';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import { CategoriesService } from '../services/categories.service.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  list() {
    return this.categories.list();
  }

  // The admin management page also shows parked categories so they can be
  // re-activated or deleted.
  @Get('all')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  listAll() {
    return this.categories.listAll();
  }

  @Post()
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  create(@Body(new ZodValidationPipe(categoryCreateSchema)) body: Parameters<CategoriesService['create']>[0]) {
    return this.categories.create(body);
  }

  @Patch(':id')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  update(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(categoryUpdateSchema)) body: Parameters<CategoriesService['update']>[1],
  ) {
    return this.categories.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  remove(@Param('id', new ZodValidationPipe(objectIdSchema)) id: string) {
    return this.categories.remove(id);
  }

  @Patch(':id/status')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  setStatus(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(activeStatusSchema)) body: { isActive: boolean },
  ) {
    return this.categories.update(id, { isActive: body.isActive });
  }
}
