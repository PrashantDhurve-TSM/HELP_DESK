import type { Role } from '@helpdesk/shared';

export interface AuthenticatedUser {
  id: string;
  role: Role;
  teamId?: string;
}
