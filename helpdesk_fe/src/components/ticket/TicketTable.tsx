import { Link } from 'react-router-dom'
import { SlaState, type SlaState as SlaStateT } from '@helpdesk/shared'
import type { TicketView } from '../../api/types'
import { statusSwatches, prioritySwatches } from '../../constants/designSystem'
import { StatusBadge } from './StatusBadge'
import { PriorityBadge } from './PriorityBadge'
import { Badge, DataTable, SlaBadge, type Column } from '../ui/kit'

interface TicketTableProps {
  tickets: TicketView[]
  /** When provided the table becomes sortable (server-driven columns). */
  sortKey?: string
  sortDir?: 'asc' | 'desc'
  onSort?: (key: string, dir: 'asc' | 'desc') => void
  page?: number
  pages?: number
  onPage?: (page: number) => void
  /** Staff queues surface SLA state; employee "my tickets" does not. */
  showSla?: boolean
}

const columns: Column<TicketView>[] = [
  {
    key: 'number',
    header: 'Ticket',
    sortValue: (t) => t.number,
    render: (t) => (
      <Link to={`/tickets/${t.id}`} className="whitespace-nowrap font-bold tabular-nums text-brand hover:text-brand-hover">
        {t.number}
      </Link>
    ),
  },
  {
    key: 'title',
    header: 'Title',
    sortValue: (t) => t.title,
    render: (t) => (
      <Link to={`/tickets/${t.id}`} className="block max-w-[340px] truncate font-semibold text-ink hover:text-brand">
        {t.title}
      </Link>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    sortValue: (t) => t.status,
    render: (t) => <StatusBadge status={t.status} />,
  },
  {
    key: 'priority',
    header: 'Priority',
    sortValue: (t) => t.priority,
    render: (t) => <PriorityBadge priority={t.priority} />,
  },
  {
    key: 'sla',
    header: 'SLA',
    render: (t) => <SlaBadge state={t.slaState as SlaStateT | undefined} paused={isPaused(t)} />,
  },
  {
    // R5: surface the reopen count to TLs in the queue views.
    key: 'reopens',
    header: 'Reopens',
    render: (t) =>
      t.reopenCount > 0 ? (
        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-extrabold tabular-nums text-brand" title={`${t.reopenCount} reopen(s)`}>
          ×{t.reopenCount}
        </span>
      ) : (
        <span className="text-xs text-ink-faint">—</span>
      ),
  },
  {
    key: 'assignee',
    header: 'Assignee',
    render: (t) => <span className="text-sm text-ink-soft">{t.assignee ?? 'Unassigned'}</span>,
  },
]

function isPaused(t: TicketView): boolean {
  return t.status === 'WAITING_ON_REQUESTER' || t.status === 'ON_HOLD'
}

function isLate(t: TicketView): boolean {
  return t.slaState === SlaState.LATE
}

export function TicketTable({
  tickets,
  sortKey,
  sortDir,
  onSort,
  page,
  pages,
  onPage,
  showSla = false,
}: TicketTableProps) {
  const active = showSla
    ? columns
    : columns.filter((column) => column.key !== 'sla')

  return (
    <DataTable
      columns={active}
      rows={tickets}
      rowKey={(t) => t.id}
      sortKey={sortKey}
      sortDir={sortDir}
      onSort={onSort}
      page={page ?? 1}
      pages={pages ?? 1}
      onPage={(p) => onPage?.(p)}
      rowClassName={(t) => (isLate(t) ? 'bg-danger-soft/40' : '')}
    />
  )
}

// Re-export for pages that also want the status swatches.
export { statusSwatches, prioritySwatches }
export { Badge }
