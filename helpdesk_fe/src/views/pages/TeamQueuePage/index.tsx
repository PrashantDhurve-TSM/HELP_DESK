import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { TicketStatus, type TicketStatus as StatusT } from '@helpdesk/shared'
import { ticketsApi } from '../../../api/ticketsApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { ErrorState } from '../../../components/ui/ErrorState'
import { EmptyState, Skeleton } from '../../../components/ui/kit'
import { TicketTable } from '../../../components/ticket/TicketTable'

export function TeamQueuePage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')

  const key = `team-queue:${search}:${status}`
  const { data, error, isLoading } = useApi(key, () =>
    ticketsApi.list({
      limit: 100,
      sort: '-createdAt',
      search: search || undefined,
      status: (status || undefined) as StatusT | undefined,
    }),
  )

  const lateCount = useMemo(
    () => data?.items.filter((ticket) => ticket.slaState === 'LATE').length ?? 0,
    [data],
  )

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-7 md:px-8">
      <PageHeader
        title="Team queue"
        description="Every ticket in your team's scope, with SLA state."
        badge={
          lateCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-soft px-3 py-1 text-xs font-bold text-danger">
              {lateCount} late
            </span>
          ) : undefined
        }
        actions={
          <Link to="/approvals" className="inline-flex items-center rounded-control bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-hover">
            Approvals
          </Link>
        }
      />

      <div className="mb-4 grid gap-3 rounded-card border border-line bg-card p-3.5 shadow-sm sm:grid-cols-[minmax(0,1fr)_220px]">
        <input
          className="min-h-11 w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
          placeholder="Search team tickets..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="min-h-11 rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {Object.values(TicketStatus).map((item) => (
            <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>
          ))}
        </select>
      </div>

      {isLoading && <Skeleton rows={6} />}
      {error && <ErrorState message="Could not load team tickets." />}
      {!isLoading && !error && !data?.items.length && (
        <EmptyState title="No team tickets found" message="Tickets routed to your team will appear here." />
      )}
      {data?.items.length ? <TicketTable tickets={data.items} sortKey="-createdAt" showSla /> : null}
    </section>
  )
}
