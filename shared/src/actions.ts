import { Role, TicketStatus } from './enums.js';

export interface TicketActionSubject {
  requesterId: string;
  teamId: string;
  assigneeId?: string;
  approverId?: string;
  status: TicketStatus;
  resolutionAt?: string;
}

export interface ActionUser {
  id: string;
  role: Role;
  teamId?: string;
}

export type TicketAction =
  | 'approve'
  | 'reject'
  | 'take'
  | 'assign'
  | 'start'
  | 'ask'
  | 'update'
  | 'hold'
  | 'resume'
  | 'resolve'
  | 'answer'
  | 'reply'
  | 'note'
  | 'changePriority'
  | 'changeCategory'
  | 'cancel'
  | 'close'
  | 'reopen'
  | 'override'
  | 'rate';

const reopenWindowMs = 5 * 24 * 60 * 60 * 1000;

export function getAvailableActions(ticket: TicketActionSubject, user: ActionUser): TicketAction[] {
  const actions: TicketAction[] = [];
  const isStaff = user.role === Role.AGENT || user.role === Role.TEAM_LEAD;
  const isTeamMember = isStaff && user.teamId === ticket.teamId;
  const isRequester = user.id === ticket.requesterId;
  const isAssignee = user.id === ticket.assigneeId;
  const isApprover = user.id === ticket.approverId;

  if (ticket.status === TicketStatus.PENDING_APPROVAL && isApprover) {
    actions.push('approve', 'reject');
  }
  if (ticket.status === TicketStatus.OPEN && !ticket.assigneeId && isTeamMember) {
    actions.push('take');
  }
  if ([TicketStatus.OPEN, TicketStatus.IN_PROGRESS].includes(ticket.status) && (user.role === Role.TEAM_LEAD || user.role === Role.ADMIN)) {
    actions.push('assign');
  }
  if (ticket.status === TicketStatus.OPEN && isAssignee) {
    actions.push('start');
  }
  if (ticket.status === TicketStatus.IN_PROGRESS && (isAssignee || (isTeamMember && (user.role === Role.TEAM_LEAD || user.role === Role.ADMIN)))) {
    actions.push('ask', 'update', 'note', 'hold', 'resolve', 'changePriority', 'changeCategory');
  }
  if (ticket.status === TicketStatus.WAITING_ON_REQUESTER && isRequester) {
    actions.push('answer');
  }
  if (ticket.status === TicketStatus.ON_HOLD && (isAssignee || (isTeamMember && user.role === Role.TEAM_LEAD))) {
    actions.push('resume');
  }
  if (
    [TicketStatus.NEW, TicketStatus.PENDING_APPROVAL, TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.WAITING_ON_REQUESTER, TicketStatus.ON_HOLD].includes(ticket.status)
    && isRequester
  ) {
    actions.push('cancel');
  }
  if (isRequester && ![TicketStatus.CLOSED, TicketStatus.CANCELLED, TicketStatus.REJECTED].includes(ticket.status)) {
    actions.push('reply');
  }
  if (ticket.status === TicketStatus.RESOLVED && isRequester) {
    actions.push('close', 'reopen');
  }
  if (ticket.status === TicketStatus.CLOSED && ticket.resolutionAt && isRequester) {
    if (Date.now() - Date.parse(ticket.resolutionAt) <= reopenWindowMs) {
      actions.push('reopen');
    }
  }
  if (user.role === Role.ADMIN && ticket.status !== TicketStatus.NEW) {
    actions.push('override');
  }
  return actions;
}
