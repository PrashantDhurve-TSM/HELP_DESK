import { Controller, Get, Res } from '@nestjs/common';
import { Permission } from '@helpdesk/shared';
import type { Response } from 'express';
import { CurrentUser } from '../../../common/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../../common/decorators/require-permissions.decorator.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { DashboardService } from '../services/dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('home')
  @RequirePermissions(Permission.TICKET_READ_OWN)
  home(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboard.home(user);
  }

  @Get()
  @RequirePermissions(Permission.DASHBOARD_TEAM)
  get(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboard.metrics(user);
  }

  // Q7: the Guide's dashboard aggregations — tickets/day, SLA-met %, backlog
  // by age, average rating. Scoped to the caller like the rest of the module.
  @Get('stats')
  @RequirePermissions(Permission.DASHBOARD_TEAM)
  stats(@CurrentUser() user: AuthenticatedUser) {
    return this.dashboard.stats(user);
  }

  @Get('export')
  @RequirePermissions(Permission.DASHBOARD_TEAM)
  async exportCsv(@CurrentUser() user: AuthenticatedUser, @Res({ passthrough: true }) response: Response) {
    response.setHeader('Content-Type', 'text/csv');
    response.setHeader('Content-Disposition', 'attachment; filename="tickets.csv"');
    return this.dashboard.csv(user);
  }
}
