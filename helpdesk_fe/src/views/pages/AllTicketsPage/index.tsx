import { useEffect, useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw, Search, X } from 'lucide-react'
import { Priority, TicketStatus } from '@helpdesk/shared'
import { ticketsApi, type TicketQuery } from '../../../api/ticketsApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { DashboardKpis } from '../../../components/dashboard/Kpis'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { cardClass, inputClass, pageClass } from '../../../components/ui/styles'
import { TicketTable } from '../../../components/ticket/TicketTable'

const PAGE_SIZE = 10

export function AllTicketsPage() {
  const [query, setQuery] = useState<TicketQuery>({ page: 1, limit: PAGE_SIZE, sort: '-createdAt' })
  const [searchInput, setSearchInput] = useState('')

  // Debrief search keystrokes so each typed character is not its own request.
  useEffect(() => {
    const handle = window.setTimeout(() => {
      setQuery((current) => ({ ...current, page: 1, search: searchInput.trim() || undefined }))
    }, 300)
    return () => window.clearTimeout(handle)
  }, [searchInput])

  const key = `all-tickets:${JSON.stringify(query)}`
  const { data, error, isLoading } = useApi(key, () => ticketsApi.list(query))

  const total = data?.meta.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / (query.limit ?? PAGE_SIZE)))
  const hasFilters = Boolean(query.search || query.status || query.priority)

  const rangeStart = total === 0 ? 0 : ((query.page ?? 1) - 1) * (query.limit ?? PAGE_SIZE) + 1
  const rangeEnd = Math.min(total, (query.page ?? 1) * (query.limit ?? PAGE_SIZE))

  // Windowed page numbers: 1 … around current … last, so it never renders 900 buttons.
  const pages = useMemo(() => {
    const current = query.page ?? 1
    const windowSize = 2
    const start = Math.max(1, current - windowSize)
    const end = Math.min(totalPages, current + windowSize)
    const result: (number | 'gap')[] = []
    if (start > 1) {
      result.push(1)
      if (start > 2) result.push('gap')
    }
    for (let page = start; page <= end; page += 1) result.push(page)
    if (end < totalPages) {
      if (end < totalPages - 1) result.push('gap')
      result.push(totalPages)
    }
    return result
  }, [query.page, totalPages])

  function setFilter(patch: Partial<TicketQuery>) {
    setQuery((current) => ({ ...current, page: 1, ...patch, search: patch.search ?? undefined }))
  }

  function clearFilters() {
    setSearchInput('')
    setQuery((current) => ({ page: 1, limit: PAGE_SIZE, sort: current.sort ?? '-createdAt' }))
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="All tickets"
        description="Global ticket directory across all teams."
      />

      {/* Dashboard KPIs pinned to the top of the directory */}
      <DashboardKpis />

      {/* Filter bar */}
      <div className={`${cardClass} mb-5 p-4`}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_1fr_1fr_1fr_auto]">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B91A7]" />
            <input
              className={`${inputClass} pl-10`}
              placeholder="Search by ticket # or title…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </div>
          <select
            className={inputClass}
            value={query.status ?? ''}
            onChange={(event) => setFilter({ status: (event.target.value || undefined) as TicketQuery['status'] })}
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
            onChange={(event) => setFilter({ priority: (event.target.value || undefined) as TicketQuery['priority'] })}
          >
            <option value="">All priorities</option>
            {Object.values(Priority).map((priority) => (
              <option key={priority} value={priority}>
                {priority === Priority.URGENT ? 'Critical' : priority}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={query.sort}
            onChange={(event) => setQuery((current) => ({ ...current, page: 1, sort: event.target.value as TicketQuery['sort'] }))}
          >
            <option value="-createdAt">Newest first</option>
            <option value="createdAt">Oldest first</option>
            <option value="-updatedAt">Recently updated</option>
            <option value="updatedAt">Least recently updated</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface"
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>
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
                onClick={clearFilters}
                className="inline-flex items-center rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface"
              >
                <RotateCcw size={14} /> Clear filters
              </button>
            ) : undefined
          }
        />
      )}

      {data?.items.length ? (
        <>
          <TicketTable tickets={data.items} />

          {/* Pagination footer */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-semibold text-ink-faint">
              Showing <span className="tabular-nums text-ink">{rangeStart}–{rangeEnd}</span> of{' '}
              <span className="tabular-nums text-ink">{total}</span> ticket{total === 1 ? '' : 's'}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={(query.page ?? 1) <= 1}
                onClick={() => setQuery((current) => ({ ...current, page: Math.max(1, (current.page ?? 1) - 1) }))}
                className="grid size-9 place-items-center rounded-control border border-line-strong bg-card text-ink transition hover:bg-surface disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={16} />
              </button>
              {pages.map((page, index) =>
                page === 'gap' ? (
                  <span key={`gap-${index}`} className="px-1 text-xs font-bold text-ink-faint">…</span>
                ) : (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setQuery((current) => ({ ...current, page }))}
                    className={`grid size-9 place-items-center rounded-control text-sm font-bold tabular-nums transition ${
                      page === (query.page ?? 1)
                        ? 'bg-brand text-white shadow-[0_6px_14px_-6px_rgba(109,40,217,.8)]'
                        : 'border border-line-strong bg-card text-ink hover:bg-surface'
                    }`}
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                type="button"
                disabled={(query.page ?? 1) >= totalPages}
                onClick={() => setQuery((current) => ({ ...current, page: Math.min(totalPages, (current.page ?? 1) + 1) }))}
                className="grid size-9 place-items-center rounded-control border border-line-strong bg-card text-ink transition hover:bg-surface disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}
