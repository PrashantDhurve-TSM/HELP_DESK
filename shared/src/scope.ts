import { Role } from './enums.js';

export interface ScopeUser {
  id: string;
  role: Role;
  teamId?: string;
}

export type TicketScopeFilter =
  | { requester: string }
  | { team: string }
  | Record<string, never>;

export function scopeFilter(user: ScopeUser): TicketScopeFilter {
  if (user.role === Role.EMPLOYEE) {
    return { requester: user.id };
  }
  if (user.role === Role.AGENT || user.role === Role.TEAM_LEAD) {
    return user.teamId ? { team: user.teamId } : {};
  }
  return {};
}
