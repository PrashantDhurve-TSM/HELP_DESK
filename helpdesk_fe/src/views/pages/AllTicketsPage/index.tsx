import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Priority, TicketStatus } from '@helpdesk/shared'
import { ticketsApi, type TicketQuery } from '../../../api/ticketsApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { cardClass, inputClass, pageClass, secondaryButtonClass } from '../../../components/ui/styles'
import { TicketTable } from '../../../components/ticket/TicketTable'

export function AllTicketsPage() {
  const [query, setQuery] = useState<TicketQuery>({ limit: 100, sort: '-createdAt' })
  const key = `all-tickets:${JSON.stringify(query)}`
  const { data, error, isLoading } = useApi(key, () => ticketsApi.list(query))

  const hasFilters = Boolean(query.search || query.status || query.priority)

  return (
    <section className={pageClass}>
      <PageHeader
        title="All tickets"
        description="Global ticket directory across all teams."
        actions={
          <Link to="/dashboard" className={secondaryButtonClass}>
            Dashboard
          </Link>
        }
      />

      <div className={`${cardClass} mb-5 p-4`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_1fr_1fr_1fr]">
          <input
            className={inputClass}
            placeholder="Search by ticket # or title..."
            value={query.search ?? ''}
            onChange={(event) => setQuery({ ...query, search: event.target.value })}
          />
          <select
            className={inputClass}
            value={query.status ?? ''}
            onChange={(event) => setQuery({ ...query, status: event.target.value || undefined })}
          >
            <option value="">All statuses</option>
            {Object.values(TicketStatus).map((status) => (
              <option key={status} value={status}>
                {status.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={query.priority ?? ''}
            onChange={(event) => setQuery({ ...query, priority: event.target.value || undefined })}
          >
            <option value="">All priorities</option>
            {Object.values(Priority).map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={query.sort}
            onChange={(event) => setQuery({ ...query, sort: event.target.value })}
          >
            <option value="-createdAt">Newest first</option>
            <option value="createdAt">Oldest first</option>
            <option value="-updatedAt">Recently updated</option>
          </select>
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-[#F2F0F8] pt-3 text-xs text-[#5B6481]">
            <span>Filtered results</span>
            <button
              type="button"
              onClick={() => setQuery({ limit: 100, sort: query.sort })}
              className="font-bold text-[#6D28D9] hover:text-[#5B21B6]"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load tickets." />}
      {!isLoading && !error && !data?.items.length && (
        <EmptyState
          title="No tickets found"
          message={hasFilters ? 'No tickets match your current filters.' : 'No tickets have been created yet.'}
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={() => setQuery({ limit: 100, sort: '-createdAt' })}
                className={secondaryButtonClass}
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      )}
      {data?.items.length ? <TicketTable tickets={data.items} /> : null}
    </section>
  )
}
