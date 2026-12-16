import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Priority, TicketStatus, type Priority as PriorityT } from '@helpdesk/shared'
import { ticketsApi } from '../../../api/ticketsApi'
import { useApi } from '../../../hooks/useApi'
import { useAuth } from '../../../hooks/useAuth'
import { PageHeader } from '../../../components/ui/PageHeader'
import { ErrorState } from '../../../components/ui/ErrorState'
import { EmptyState, Skeleton } from '../../../components/ui/kit'
import { TicketTable } from '../../../components/ticket/TicketTable'

type Tab = 'unassigned' | 'mine' | 'team'

export function QueuePage() {
  const { user } = useAuth()
  const [tab, setTab] = useState<Tab>('unassigned')
  const [search, setSearch] = useState('')
  const [priority, setPriority] = useState('')

  const key = `agent-queue:${search}:${priority}`
  const { data, error, isLoading } = useApi(key, () =>
    ticketsApi.list({
      limit: 100,
      sort: '-createdAt',
      search: search || undefined,
      priority: (priority || undefined) as PriorityT | undefined,
    }),
  )

  // The API has no assignee filter, so each tab narrows the team rows locally.
  const items = useMemo(() => {
    const all = data?.items ?? []
    if (tab === 'unassigned') return all.filter((t) => !t.assignee && t.status === TicketStatus.OPEN)
    if (tab === 'mine') return all.filter((t) => t.assignee === user?.id)
    return all
  }, [data, tab, user?.id])

  const counts = useMemo(() => {
    const all = data?.items ?? []
    return {
      unassigned: all.filter((t) => !t.assignee && t.status === TicketStatus.OPEN).length,
      mine: all.filter((t) => t.assignee === user?.id).length,
      team: all.length,
    }
  }, [data, user?.id])

  const tabs: { id: Tab; label: string }[] = [
    { id: 'unassigned', label: 'Unassigned' },
    { id: 'mine', label: 'Mine' },
    { id: 'team', label: 'My team' },
  ]

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-7 md:px-8">
      <PageHeader
        title="Agent queue"
        description="Work across your team's assigned and unassigned tickets."
        actions={
          <Link to="/team-queue" className="inline-flex items-center rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface">
            Team queue
          </Link>
        }
      />

      {/* Tab bar with live counts */}
      <div className="mb-4 inline-flex w-full rounded-card border border-line bg-card p-1 shadow-sm sm:w-fit">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`flex items-center gap-2 rounded-control px-3.5 py-2 text-sm font-bold transition ${
              tab === item.id ? 'bg-brand text-white shadow-sm' : 'text-ink-soft hover:bg-surface'
            }`}
          >
            {item.label}
            <span
              className={`rounded-full px-1.5 text-[11px] font-extrabold tabular-nums ${
                tab === item.id ? 'bg-white/25 text-white' : 'bg-brand-soft text-brand'
              }`}
            >
              {counts[item.id]}
            </span>
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-3 rounded-card border border-line bg-card p-3.5 shadow-sm sm:grid-cols-[minmax(0,1fr)_220px]">
        <input
          className="min-h-11 w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
          placeholder="Search ticket # or title..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="min-h-11 rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-semibold text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
        >
          <option value="">All priorities</option>
          {[Priority.LOW, Priority.MEDIUM, Priority.HIGH, Priority.URGENT].map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
      </div>

      {isLoading && <Skeleton rows={6} />}
      {error && <ErrorState message="Could not load the queue." />}
      {!isLoading && !error && items.length === 0 && (
        <EmptyState
          title="Nothing here yet"
          message="Tickets routed to your team will appear in this queue."
          action={
            <Link to="/tickets/new" className="inline-flex items-center rounded-control bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-hover">
              New request
            </Link>
          }
        />
      )}
      {items.length ? (
        <TicketTable tickets={items} sortKey="-createdAt" showSla />
      ) : null}
    </section>
  )
}
