import { Injectable } from '@nestjs/common';
import { Role, SlaState, TicketStatus, scopeFilter } from '@helpdesk/shared';
import { escapeCsvCell } from '../../../common/utils/csv.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { TicketsRepository } from '../../tickets/repositories/tickets.repository.js';

@Injectable()
export class DashboardService {
  constructor(private readonly tickets: TicketsRepository) {}

  async metrics(user: AuthenticatedUser) {
    const filter = scopeFilter(user);
    const items = await this.tickets.list(filter, 1, 10000);
    const byStatus = Object.fromEntries(
      Object.values(TicketStatus).map((status) => [status, items.filter((ticket) => ticket.status === status).length]),
    );
    return {
      total: items.length,
      open: items.filter((ticket) => ![TicketStatus.CLOSED, TicketStatus.CANCELLED, TicketStatus.REJECTED].includes(ticket.status)).length,
      resolved: items.filter((ticket) => ticket.status === TicketStatus.RESOLVED).length,
      late: items.filter((ticket) => ticket.slaState === SlaState.LATE).length,
      byStatus,
      workload: items.reduce<Record<string, number>>((result, ticket) => {
        if (ticket.assignee) {
          result[ticket.assignee] = (result[ticket.assignee] ?? 0) + 1;
        }
        return result;
      }, {}),
    };
  }

  async home(user: AuthenticatedUser) {
    const items = await this.tickets.list(scopeFilter(user), 1, 10000, { updatedAt: -1 });
    const pendingApproval = items.filter((ticket) => ticket.status === TicketStatus.PENDING_APPROVAL);
    const unassigned = items.filter((ticket) => ticket.status === TicketStatus.OPEN && !ticket.assignee);
    const assignedToMe = items.filter((ticket) => ticket.assignee === user.id);
    const waitingOnRequester = items.filter((ticket) => ticket.status === TicketStatus.WAITING_ON_REQUESTER);
    const open = items.filter((ticket) =>
      ![TicketStatus.CLOSED, TicketStatus.CANCELLED, TicketStatus.REJECTED].includes(ticket.status),
    );
    const late = items.filter((ticket) => ticket.slaState === SlaState.LATE);
    const isEmployee = user.role === Role.EMPLOYEE;
    const attention = isEmployee
      ? waitingOnRequester[0]
      : assignedToMe.find((ticket) => ticket.status === TicketStatus.WAITING_ON_REQUESTER) ?? unassigned[0];

    return {
      metrics: isEmployee
        ? [
            { label: 'Open', value: open.length },
            { label: 'Waiting on me', value: waitingOnRequester.length },
            { label: 'Pending approval', value: pendingApproval.length },
            { label: 'Resolved', value: items.filter((ticket) => ticket.status === TicketStatus.RESOLVED).length },
          ]
        : [
            { label: 'Open', value: open.length },
            { label: 'Assigned to me', value: assignedToMe.length },
            { label: 'Unassigned', value: unassigned.length },
            { label: 'Late', value: late.length },
          ],
      attention: attention
        ? {
            id: attention._id.toString(),
            number: attention.number,
            title: attention.title,
            status: attention.status,
          }
        : null,
      recentTickets: items.slice(0, 5).map((ticket) => ({
        id: ticket._id.toString(),
        number: ticket.number,
        title: ticket.title,
        status: ticket.status,
        priority: ticket.priority,
        assignee: ticket.assignee,
        updatedAt: ticket.updatedAt,
      })),
    };
  }

  async csv(user: AuthenticatedUser): Promise<string> {
    const items = await this.tickets.list(scopeFilter(user), 1, 10000);
    const rows = items.map((ticket) => [
      ticket.number,
      ticket.title,
      ticket.status,
      ticket.priority,
      ticket.requester,
      ticket.assignee ?? '',
      ticket.solveDueAt?.toISOString() ?? '',
    ]);
    // Cells are escaped so values like "+cmd|..." cannot become spreadsheet
    // formulas when the file is opened in Excel or Google Sheets.
    return [
      'number,title,status,priority,requester,assignee,dueAt',
      ...rows.map((row) => row.map(escapeCsvCell).join(',')),
    ].join('\n');
  }

}
