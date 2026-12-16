import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Priority, TicketStatus, type Priority as PriorityT, type TicketStatus as StatusT } from '@helpdesk/shared'
import { ticketsApi, type TicketQuery } from '../../../api/ticketsApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { ErrorState } from '../../../components/ui/ErrorState'
import { EmptyState, Skeleton } from '../../../components/ui/kit'
import { TicketTable } from '../../../components/ticket/TicketTable'

type Tab = 'open' | 'waiting' | 'closed'

const closedStatuses: StatusT[] = [TicketStatus.CLOSED, TicketStatus.CANCELLED, TicketStatus.REJECTED]

export function TicketsPage() {
  const [tab, setTab] = useState<Tab>('open')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')

  // The list API is requester-scoped server-side, so tabs are client filters.
  const query: TicketQuery = {
    page: 1,
    limit: 100,
    sort: '-updatedAt',
    search: search || undefined,
    priority: (priority || undefined) as PriorityT | undefined,
    status: (status || undefined) as StatusT | undefined,
  }
  const key = `my-tickets:${tab}:${JSON.stringify(query)}`
  const { data, error, isLoading } = useApi(key, () => ticketsApi.list(query))

  const items = useMemo(() => {
    const all = data?.items ?? []
    if (tab === 'waiting') return all.filter((t) => t.status === TicketStatus.WAITING_ON_REQUESTER)
    if (tab === 'closed') return all.filter((t) => closedStatuses.includes(t.status))
    return all.filter((t) => !closedStatuses.includes(t.status))
  }, [data, tab])

  const tabs: { id: Tab; label: string }[] = [
    { id: 'open', label: 'Open' },
    { id: 'waiting', label: 'Waiting on me' },
    { id: 'closed', label: 'Closed' },
  ]

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-7 md:px-8">
      <PageHeader
        title="My tickets"
        description="Search and track your support requests."
        actions={
          <Link to="/tickets/new" className="inline-flex items-center rounded-control bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-hover">
            + New request
          </Link>
        }
      />

      <div className="mb-4 inline-flex w-full rounded-card border border-line bg-card p-1 shadow-sm sm:w-fit">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-control px-3.5 py-2 text-sm font-bold transition ${
              tab === item.id ? 'bg-brand text-white shadow-sm' : 'text-ink-soft hover:bg-surface'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mb-4 grid gap-3 rounded-card border border-line bg-card p-3.5 shadow-sm sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr]">
        <input
          className="min-h-11 w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
          placeholder="Search by ticket # or title..."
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

      {isLoading && <Skeleton rows={5} />}
      {error && <ErrorState message="Could not load your tickets." />}
      {!isLoading && !error && items.length === 0 && (
        <EmptyState
          title="You have no tickets yet"
          message={tab === 'waiting' ? 'No questions are waiting on your answer.' : 'Raise a request and it will show up here.'}
          action={
            <Link to="/tickets/new" className="inline-flex items-center rounded-control bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-hover">
              New request
            </Link>
          }
        />
      )}
      {items.length ? <TicketTable tickets={items} sortKey="-updatedAt" /> : null}
    </section>
  )
}
