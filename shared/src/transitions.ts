import { Role, TicketStatus } from './enums.js';

export interface TransitionRule {
  from: TicketStatus;
  to: TicketStatus;
  roles: readonly Role[];
  rule: string;
}

export const TICKET_TRANSITIONS: readonly TransitionRule[] = [
  { from: TicketStatus.NEW, to: TicketStatus.PENDING_APPROVAL, roles: [Role.SYSTEM], rule: 'CREATE' },
  { from: TicketStatus.PENDING_APPROVAL, to: TicketStatus.OPEN, roles: [Role.TEAM_LEAD, Role.ADMIN], rule: 'APPROVE' },
  { from: TicketStatus.PENDING_APPROVAL, to: TicketStatus.REJECTED, roles: [Role.TEAM_LEAD, Role.ADMIN], rule: 'REJECT' },
  { from: TicketStatus.PENDING_APPROVAL, to: TicketStatus.CANCELLED, roles: [Role.EMPLOYEE, Role.ADMIN], rule: 'CANCEL' },
  { from: TicketStatus.OPEN, to: TicketStatus.CANCELLED, roles: [Role.EMPLOYEE, Role.ADMIN], rule: 'CANCEL' },
  { from: TicketStatus.IN_PROGRESS, to: TicketStatus.CANCELLED, roles: [Role.EMPLOYEE, Role.ADMIN], rule: 'CANCEL' },
  { from: TicketStatus.WAITING_ON_REQUESTER, to: TicketStatus.CANCELLED, roles: [Role.EMPLOYEE, Role.ADMIN], rule: 'CANCEL' },
  { from: TicketStatus.ON_HOLD, to: TicketStatus.CANCELLED, roles: [Role.EMPLOYEE, Role.ADMIN], rule: 'CANCEL' },
  { from: TicketStatus.OPEN, to: TicketStatus.IN_PROGRESS, roles: [Role.AGENT, Role.TEAM_LEAD, Role.ADMIN], rule: 'START' },
  { from: TicketStatus.IN_PROGRESS, to: TicketStatus.WAITING_ON_REQUESTER, roles: [Role.AGENT, Role.TEAM_LEAD, Role.ADMIN], rule: 'INFO_REQUEST' },
  { from: TicketStatus.WAITING_ON_REQUESTER, to: TicketStatus.IN_PROGRESS, roles: [Role.AGENT, Role.TEAM_LEAD, Role.EMPLOYEE, Role.ADMIN], rule: 'ANSWER' },
  { from: TicketStatus.IN_PROGRESS, to: TicketStatus.ON_HOLD, roles: [Role.AGENT, Role.TEAM_LEAD, Role.ADMIN], rule: 'HOLD' },
  { from: TicketStatus.ON_HOLD, to: TicketStatus.IN_PROGRESS, roles: [Role.AGENT, Role.TEAM_LEAD, Role.ADMIN], rule: 'RESUME' },
  { from: TicketStatus.IN_PROGRESS, to: TicketStatus.RESOLVED, roles: [Role.AGENT, Role.TEAM_LEAD, Role.ADMIN], rule: 'RESOLVE' },
  { from: TicketStatus.RESOLVED, to: TicketStatus.CLOSED, roles: [Role.EMPLOYEE, Role.ADMIN], rule: 'CLOSE' },
  { from: TicketStatus.RESOLVED, to: TicketStatus.REOPENED, roles: [Role.EMPLOYEE, Role.ADMIN], rule: 'REOPEN' },
  { from: TicketStatus.CLOSED, to: TicketStatus.REOPENED, roles: [Role.EMPLOYEE, Role.ADMIN], rule: 'REOPEN' },
  { from: TicketStatus.REOPENED, to: TicketStatus.IN_PROGRESS, roles: [Role.EMPLOYEE, Role.SYSTEM, Role.ADMIN], rule: 'REOPEN_COMPLETE' },
];

export function canTransition(from: TicketStatus, to: TicketStatus, role: Role): boolean {
  return TICKET_TRANSITIONS.some(
    (transition) => transition.from === from && transition.to === to && transition.roles.includes(role),
  );
}
