import { Role } from './enums.js';

export enum Permission {
  TICKET_CREATE = 'TICKET_CREATE',
  TICKET_READ_OWN = 'TICKET_READ_OWN',
  TICKET_READ_TEAM = 'TICKET_READ_TEAM',
  TICKET_READ_ALL = 'TICKET_READ_ALL',
  TICKET_APPROVE = 'TICKET_APPROVE',
  TICKET_ASSIGN = 'TICKET_ASSIGN',
  TICKET_TAKE = 'TICKET_TAKE',
  TICKET_UPDATE = 'TICKET_UPDATE',
  TICKET_RESOLVE = 'TICKET_RESOLVE',
  NOTE_WRITE = 'NOTE_WRITE',
  DASHBOARD_TEAM = 'DASHBOARD_TEAM',
  DASHBOARD_ALL = 'DASHBOARD_ALL',
  USER_MANAGE = 'USER_MANAGE',
  TEAM_MANAGE = 'TEAM_MANAGE',
  SETTINGS_MANAGE = 'SETTINGS_MANAGE',
}

const employeePermissions = [
  Permission.TICKET_CREATE,
  Permission.TICKET_READ_OWN,
] as const;

const agentPermissions = [
  ...employeePermissions,
  Permission.TICKET_READ_TEAM,
  Permission.TICKET_TAKE,
  Permission.TICKET_UPDATE,
  Permission.TICKET_RESOLVE,
  Permission.NOTE_WRITE,
  Permission.DASHBOARD_TEAM,
] as const;

export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  [Role.EMPLOYEE]: employeePermissions,
  [Role.AGENT]: agentPermissions,
  [Role.TEAM_LEAD]: [
    ...agentPermissions,
    Permission.TICKET_APPROVE,
    Permission.TICKET_ASSIGN,
  ],
  [Role.ADMIN]: Object.values(Permission),
  [Role.SYSTEM]: [],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
