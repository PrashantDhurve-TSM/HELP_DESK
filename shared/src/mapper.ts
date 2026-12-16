import { CommentType, Role } from './enums.js';

export interface TicketCommentView {
  type: CommentType;
  [key: string]: unknown;
}

export interface TicketEventView {
  isStaffOnly: boolean;
  [key: string]: unknown;
}

export interface TicketViewSource {
  comments?: readonly TicketCommentView[];
  events?: readonly TicketEventView[];
}

export function toTicketView<T extends TicketViewSource>(ticket: T, role: Role): T {
  if (role !== Role.EMPLOYEE) {
    return ticket;
  }

  return {
    ...ticket,
    comments: ticket.comments?.filter((comment) => comment.type !== CommentType.PRIVATE_NOTE),
    events: ticket.events?.filter((event) => !event.isStaffOnly),
  };
}
