import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import {
  activeStatusSchema,
  objectIdSchema,
  Permission,
  teamCreateSchema,
  teamMemberSchema,
  teamUpdateSchema,
} from '@helpdesk/shared';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import { ZodValidationPipe } from '../../../common/pipes/zod-validation.pipe.js';
import { TeamsService } from '../services/teams.service.js';

@Controller('teams')
export class TeamsController {
  constructor(private readonly teams: TeamsService) {}

  @Get()
  @RequirePermissions(Permission.TICKET_READ_TEAM)
  list() {
    return this.teams.list();
  }

  // The admin management page also shows parked teams so they can be
  // re-activated or deleted.
  @Get('all')
  @RequirePermissions(Permission.TEAM_MANAGE)
  listAll() {
    return this.teams.listAll();
  }

  @Post()
  @RequirePermissions(Permission.TEAM_MANAGE)
  create(@Body(new ZodValidationPipe(teamCreateSchema)) body: Parameters<TeamsService['create']>[0]) {
    return this.teams.create(body);
  }

  @Patch(':id')
  @RequirePermissions(Permission.TEAM_MANAGE)
  update(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(teamUpdateSchema)) body: Parameters<TeamsService['update']>[1],
  ) {
    return this.teams.update(id, body);
  }

  @Delete(':id')
  @RequirePermissions(Permission.TEAM_MANAGE)
  remove(@Param('id', new ZodValidationPipe(objectIdSchema)) id: string) {
    return this.teams.remove(id);
  }

  @Patch(':id/status')
  @RequirePermissions(Permission.TEAM_MANAGE)
  setStatus(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(activeStatusSchema)) body: { isActive: boolean },
  ) {
    return this.teams.update(id, { isActive: body.isActive });
  }

  @Post(':id/members')
  @RequirePermissions(Permission.TEAM_MANAGE)
  addMember(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Body(new ZodValidationPipe(teamMemberSchema)) body: { userId: string },
  ) {
    return this.teams.addMember(id, body.userId);
  }

  @Get(':id/members')
  @RequirePermissions(Permission.TICKET_ASSIGN)
  members(@Param('id', new ZodValidationPipe(objectIdSchema)) id: string) {
    return this.teams.members(id);
  }

  @Patch(':id/members/:userId')
  @RequirePermissions(Permission.TEAM_MANAGE)
  removeMember(
    @Param('id', new ZodValidationPipe(objectIdSchema)) id: string,
    @Param('userId', new ZodValidationPipe(objectIdSchema)) userId: string,
  ) {
    return this.teams.removeMember(id, userId);
  }
}
