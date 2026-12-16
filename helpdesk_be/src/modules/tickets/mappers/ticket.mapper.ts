import { Role, type TicketStatus } from '@helpdesk/shared';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import type { TicketEvent } from '../schemas/ticket-event.schema.js';

export interface TicketView {
  id: string;
  number: string;
  status: TicketStatus;
  events: TicketEvent[];
  [key: string]: unknown;
}

export function toTicketView(ticket: Record<string, unknown>, user: AuthenticatedUser, events: TicketEvent[]): TicketView {
  const visibleEvents = user.role === Role.EMPLOYEE ? events.filter((event) => !event.isStaffOnly) : events;
  return {
    ...ticket,
    id: String(ticket._id),
    events: visibleEvents,
  } as TicketView;
}
