import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  activeStatusSchema,
  objectIdSchema,
  paginationSchema,
  Permission,
  userCreateSchema,
  userUpdateSchema,
} from '@helpdesk/shared';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import { UsersService } from '../services/users.service.js';

@Controller('users')
@RequirePermissions(Permission.USER_MANAGE)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@Query(new ZodValidationPipe(paginationSchema)) query: { page: number; limit: number }) {
    return this.users.list(query.page, query.limit);
  }

  @Post()
  create(@Body(new ZodValidationPipe(userCreateSchema)) body: Parameters<UsersService['create']>[0]) {
    return this.users.create(body);
  }

  @Get(':id')
  get(@Param('id', new ZodValidationPipe(objectIdSchema)) id: string) {
    return this.users.get(id);
  }

  @Patch(':id')
  update(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(userUpdateSchema)) body: Parameters<UsersService['update']>[1],
  ) {
    return this.users.update(id, body);
  }

  @Patch(':id/status')
  setStatus(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(activeStatusSchema)) body: { isActive: boolean },
  ) {
    return this.users.setActive(id, body.isActive);
  }
}
