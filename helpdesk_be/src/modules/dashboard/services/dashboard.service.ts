import { Injectable } from '@nestjs/common';
import { Role, SlaState, TicketStatus, scopeFilter } from '@helpdesk/shared';
import { escapeCsvCell } from '../../../common/utils/csv.js';
import type { AuthenticatedUser } from '../../../common/types/authenticated-user.js';
import { TicketsRepository } from '../../tickets/repositories/tickets.repository.js';

const OPEN_STATUSES = [
  TicketStatus.NEW,
  TicketStatus.PENDING_APPROVAL,
  TicketStatus.OPEN,
  TicketStatus.IN_PROGRESS,
  TicketStatus.WAITING_ON_REQUESTER,
  TicketStatus.ON_HOLD,
  TicketStatus.REOPENED,
];
const TERMINAL_STATUSES = [TicketStatus.RESOLVED, TicketStatus.CLOSED];

@Injectable()
export class DashboardService {
  constructor(private readonly tickets: TicketsRepository) {}

  // C-Q5: counts come from one aggregation pass instead of an in-memory scan
  // of up to 10k documents.
  async metrics(user: AuthenticatedUser) {
    const scope = scopeFilter(user) as Record<string, unknown>;
    const [statusRows, workloadRows, totals] = await Promise.all([
      this.tickets.aggregate([
        { $match: scope },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      this.tickets.aggregate([
        { $match: { ...scope, status: { $in: OPEN_STATUSES }, assignee: { $ne: null } } },
        { $group: { _id: '$assignee', count: { $sum: 1 } } },
      ]),
      this.tickets.aggregate([
        { $match: scope },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            open: { $sum: { $cond: [{ $in: ['$status', OPEN_STATUSES] }, 1, 0] } },
            resolved: { $sum: { $cond: [{ $eq: ['$status', TicketStatus.RESOLVED] }, 1, 0] } },
            late: { $sum: { $cond: [{ $eq: ['$slaState', SlaState.LATE] }, 1, 0] } },
          },
        },
      ]),
    ]);
    const statusCounts = new Map(statusRows.map((row) => [row._id as string, row.count as number]));
    const workload = Object.fromEntries(workloadRows.map((row) => [String(row._id), row.count as number]));
    const [totalsRow] = totals;
    const byStatus = Object.fromEntries(
      Object.values(TicketStatus).map((status) => [status, statusCounts.get(status) ?? 0]),
    );
    return {
      total: totalsRow?.total ?? 0,
      open: totalsRow?.open ?? 0,
      resolved: totalsRow?.resolved ?? 0,
      late: totalsRow?.late ?? 0,
      byStatus,
      workload,
    };
  }

  // Q7: the Guide's admin dashboard aggregations, computed server-side so the
  // UI never fetches the whole ticket collection to count things (C-Q5).
  async stats(user: AuthenticatedUser) {
    const scope: Record<string, unknown> = { ...(scopeFilter(user) as Record<string, unknown>) };
    const openStatuses = [
      TicketStatus.NEW,
      TicketStatus.PENDING_APPROVAL,
      TicketStatus.OPEN,
      TicketStatus.IN_PROGRESS,
      TicketStatus.WAITING_ON_REQUESTER,
      TicketStatus.ON_HOLD,
      TicketStatus.REOPENED,
    ];
    const terminal = [TicketStatus.RESOLVED, TicketStatus.CLOSED];
    const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

    const [
      createdPerDay,
      backlogByAge,
      slaBuckets,
      ratings,
      totals,
    ] = await Promise.all([
      // createdPerDay: one document per day, last 14 days, UTC.
      this.tickets.aggregate([
        { $match: { ...scope, createdAt: { $gte: fourteenDaysAgo } } },
        {
          $group: {
            _id: {
              y: { $year: '$createdAt' },
              m: { $month: '$createdAt' },
              d: { $dayOfMonth: '$createdAt' },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      // backlogByAge: open tickets grouped by whole-day age; JS buckets below.
      this.tickets.aggregate([
        { $match: { ...scope, status: { $in: openStatuses } } },
        {
          $group: {
            _id: {
              $floor: { $divide: [{ $subtract: [new Date(), '$createdAt'] }, 24 * 60 * 60 * 1000] },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      // slaBuckets: for tickets with a solve deadline, met vs missed vs open.
      this.tickets.aggregate([
        { $match: { ...scope, solveDueAt: { $ne: null } } },
        {
          $project: {
            state: {
              $switch: {
                branches: [
                  {
                    // Terminal and finished before (or at) the deadline -> met.
                    case: {
                      $and: [
                        { $in: ['$status', terminal] },
                        { $lte: [{ $ifNull: ['$resolution.at', '$updatedAt'] }, '$solveDueAt'] },
                      ],
                    },
                    then: 'met',
                  },
                  {
                    // Terminal and past the deadline -> missed.
                    case: { $and: [{ $in: ['$status', terminal] }] },
                    then: 'missed',
                  },
                ],
                default: 'open',
              },
            },
          },
        },
        { $group: { _id: '$state', count: { $sum: 1 } } },
      ]),
      // avgRating over rated tickets.
      this.tickets.aggregate([
        { $match: { ...scope, 'rating.stars': { $ne: null } } },
        { $group: { _id: null, avg: { $avg: '$rating.stars' }, count: { $sum: 1 } } },
      ]),
      // headline totals (open + resolved) in one cheap group pass.
      this.tickets.aggregate([
        { $match: scope },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            open: { $sum: { $cond: [{ $in: ['$status', openStatuses] }, 1, 0] } },
            resolved: { $sum: { $cond: [{ $in: ['$status', terminal] }, 1, 0] } },
            late: { $sum: { $cond: [{ $eq: ['$slaState', 'LATE'] }, 1, 0] } },
          },
        },
      ]),
    ]);

    // Bucket labels keep a fixed order and fill missing days with zero.
    const dayCounts = new Map<string, number>(
      createdPerDay.map((row) => {
        const dayId = row._id as { y: string | number; m: string | number; d: string | number };
        return [`${dayId.y}-${dayId.m}-${dayId.d}`, row.count as number];
      }),
    );
    const ticketsPerDay: { date: string; created: number }[] = [];
    for (let i = 13; i >= 0; i -= 1) {
      const stamp = new Date(Date.now() - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      ticketsPerDay.push({ date: stamp, created: dayCounts.get(stamp) ?? 0 });
    }

    // Backlog buckets: 0-1d / 1-3d / 3-7d / 7+ from the age-days groups.
    const backlogOrder = ['0-1d', '1-3d', '3-7d', '7+'];
    const bucketCount = (label: string): number => {
      const ranges: Record<string, (age: number) => boolean> = {
        '0-1d': (age) => age < 1,
        '1-3d': (age) => age >= 1 && age < 3,
        '3-7d': (age) => age >= 3 && age < 7,
        '7+': (age) => age >= 7,
      };
      return backlogByAge.reduce(
        (sum, row) => sum + (ranges[label](Number(row._id)) ? (row.count as number) : 0),
        0,
      );
    };
    const backlog = backlogOrder.map((label) => ({ label, count: bucketCount(label) }));

    const slaMap = new Map(slaBuckets.map((row) => [row._id as string, row.count as number]));
    const slaMet = slaMap.get('met') ?? 0;
    const slaMissed = slaMap.get('missed') ?? 0;
    const slaOpen = slaMap.get('open') ?? 0;
    const ratedCount = slaMet + slaMissed;

    const [totalsRow] = totals;
    const [ratingRow] = ratings;

    return {
      total: totalsRow?.total ?? 0,
      open: totalsRow?.open ?? 0,
      resolved: totalsRow?.resolved ?? 0,
      late: totalsRow?.late ?? 0,
      ticketsPerDay,
      backlog,
      sla: {
        met: slaMet,
        missed: slaMissed,
        open: slaOpen,
        metPercent: ratedCount ? Math.round((slaMet / ratedCount) * 100) : null,
      },
      avgRating: ratingRow?.count ? Number((ratingRow.avg as number).toFixed(2)) : null,
      ratedCount: ratingRow?.count ?? 0,
    };
  }

  // C-Q5: the home strip is four counts + five recents; each is a targeted
  // query instead of a 10k-document scan.
  async home(user: AuthenticatedUser) {
    const scope = scopeFilter(user) as Record<string, unknown>;
    const isEmployee = user.role === Role.EMPLOYEE;
    // C-Q5: four targeted counts + the attention ticket + five recents, each a
    // single query instead of one 10k-document scan.
    const [waitingOnMe, recent] = await Promise.all([
      isEmployee
        ? this.tickets.findScoped({ requester: user.id, status: TicketStatus.WAITING_ON_REQUESTER })
        : (await this.tickets.findScoped({ ...scope, status: TicketStatus.WAITING_ON_REQUESTER, assignee: user.id })) ??
          this.tickets.findScoped({ ...scope, status: TicketStatus.OPEN, assignee: null }),
      this.tickets.list(scope, 1, 5, { updatedAt: -1 }),
    ]);
    const metrics = isEmployee
      ? [
          { label: 'Open', count: { ...scope, status: { $in: OPEN_STATUSES } } },
          { label: 'Waiting on me', count: { ...scope, status: TicketStatus.WAITING_ON_REQUESTER } },
          { label: 'Pending approval', count: { ...scope, status: TicketStatus.PENDING_APPROVAL } },
          { label: 'Resolved', count: { ...scope, status: TicketStatus.RESOLVED } },
        ]
      : [
          { label: 'Open', count: { ...scope, status: { $in: OPEN_STATUSES } } },
          { label: 'Assigned to me', count: { ...scope, assignee: user.id } },
          { label: 'Unassigned', count: { ...scope, status: TicketStatus.OPEN, assignee: null } },
          { label: 'Late', count: { ...scope, slaState: SlaState.LATE } },
        ];
    const metricValues = await Promise.all(
      metrics.map((item) =>
        this.tickets.count(item.count as Record<string, unknown>).then((value) => ({ label: item.label, value })),
      ),
    );    const attention = waitingOnMe
      ? {
          id: waitingOnMe._id.toString(),
          number: waitingOnMe.number,
          title: waitingOnMe.title,
          status: waitingOnMe.status,
        }
      : null;
    return {
      metrics: metricValues,
      attention,
      recentTickets: recent.map((ticket) => ({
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
