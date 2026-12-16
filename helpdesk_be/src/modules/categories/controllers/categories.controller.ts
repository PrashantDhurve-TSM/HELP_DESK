import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { categoryUpdateSchema, objectIdSchema, Permission } from '@helpdesk/shared';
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

  @Patch(':id')
  @RequirePermissions(Permission.SETTINGS_MANAGE)
  update(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(categoryUpdateSchema)) body: Record<string, unknown>,
  ) {
    return this.categories.update(id, body);
  }
}
