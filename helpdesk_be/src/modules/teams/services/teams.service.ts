import { Injectable } from '@nestjs/common';
import { ErrorCode, type TeamCreateInput, type TeamUpdateInput } from '@helpdesk/shared';
import { AppException } from '../../../common/exceptions/AppException.js';
import { UsersRepository } from '../../users/repositories/users.repository.js';
import { TeamsRepository } from '../repositories/teams.repository.js';

@Injectable()
export class TeamsService {
  constructor(
    private readonly teams: TeamsRepository,
    private readonly users: UsersRepository,
  ) {}

  list() {
    return this.teams.listActive();
  }

  // Admin view for the management page: includes parked (inactive) teams.
  listAll() {
    return this.teams.listAll();
  }

  async members(id: string) {
    const team = await this.teams.findById(id);
    if (!team || !team.isActive) {
      throw this.notFound();
    }
    return this.users.listTeamMembers(id);
  }

  async create(input: TeamCreateInput) {
    await this.validateMembers(input.memberIds, input.leadId, input.defaultAssigneeId);
    return this.teams.create({
      name: input.name,
      lead: input.leadId,
      defaultAssignee: input.defaultAssigneeId,
      members: input.memberIds,
      // Q8: per-team Teams channel, falls back to the global webhook when empty.
      ...(input.webhookUrl ? { webhookUrl: input.webhookUrl } : {}),
    });
  }

  async update(id: string, input: Partial<TeamUpdateInput>) {
    await this.validateMembers(input.memberIds, input.leadId, input.defaultAssigneeId);
    const team = await this.teams.updateById(id, {
      $set: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.leadId ? { lead: input.leadId } : {}),
        ...(input.defaultAssigneeId ? { defaultAssignee: input.defaultAssigneeId } : {}),
        ...(input.memberIds ? { members: input.memberIds } : {}),
        // webhookUrl: explicit value (even empty = use global) is stored.
        ...(input.webhookUrl !== undefined ? { webhookUrl: input.webhookUrl || undefined } : {}),
        // Toggling status is the only way to park a team; its tickets keep routing.
        ...(typeof input.isActive === 'boolean' ? { isActive: input.isActive } : {}),
      },
    });
    if (!team) {
      throw this.notFound();
    }
    return team;
  }

  async addMember(teamId: string, userId: string) {
    await this.assertActiveUser(userId);
    const team = await this.teams.updateById(teamId, { $addToSet: { members: userId } });
    if (!team) {
      throw this.notFound();
    }
    return team;
  }

  async removeMember(teamId: string, userId: string) {
    const team = await this.teams.updateById(teamId, { $pull: { members: userId } });
    if (!team) {
      throw this.notFound();
    }
    return team;
  }

  // A team with existing tickets can only be parked, never deleted, so the
  // history behind those tickets keeps its route.
  async remove(teamId: string) {
    const ticketCount = await this.teams.countTickets(teamId);
    if (ticketCount > 0) {
      throw new AppException(ErrorCode.CONFLICT, 'Team has tickets; deactivate it instead', 409);
    }
    if (!(await this.teams.remove(teamId))) {
      throw this.notFound();
    }
  }

  private async validateMembers(memberIds?: string[], leadId?: string, assigneeId?: string) {
    const ids = [...new Set([...(memberIds ?? []), ...(leadId ? [leadId] : []), ...(assigneeId ? [assigneeId] : [])])];
    await Promise.all(ids.map((id) => this.assertActiveUser(id)));
  }

  private async assertActiveUser(id: string): Promise<void> {
    const user = await this.users.findById(id);
    if (!user || !user.isActive) {
      throw new AppException(ErrorCode.CONFLICT, 'Team member must be an active user', 409);
    }
  }

  private notFound(): AppException {
    return new AppException(ErrorCode.NOT_FOUND, 'Team not found', 404);
  }
}
