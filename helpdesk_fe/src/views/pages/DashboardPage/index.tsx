import { dashboardApi } from '../../../api/dashboardApi'
import { useApi } from '../../../hooks/useApi'
import { useAuth } from '../../../hooks/useAuth'
import { downloadBlob } from '../../../utils/downloadBlob'
import { statusSwatches } from '../../../constants/designSystem'
import type { TicketStatus as StatusT } from '@helpdesk/shared'
import { ErrorState } from '../../../components/ui/ErrorState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { Badge, EmptyState, MetricCard, Skeleton, useToast } from '../../../components/ui/kit'

export function DashboardPage() {
  const { data, error, isLoading } = useApi('dashboard', dashboardApi.get)
  const { user } = useAuth()
  const { toast } = useToast()

  async function exportCsv() {
    try {
      downloadBlob(await dashboardApi.csv(), 'helpdesk-tickets.csv')
      toast('CSV downloaded', 'success')
    } catch {
      toast('Download failed', 'error')
    }
  }

  const maxStatus = data ? Math.max(1, ...Object.values(data.byStatus)) : 1
  const maxWork = data ? Math.max(1, ...Object.values(data.workload)) : 1

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-7 md:px-8">
      <PageHeader
        title="Dashboard"
        description={`${user?.role?.replaceAll('_', ' ') ?? ''} · live ticket metrics for your scope.`}
        actions={
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-control bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-55"
            onClick={() => void exportCsv()}
          >
            <span aria-hidden>⬇</span> Download CSV
          </button>
        }
      />

      {isLoading && <Skeleton rows={2} height="h-24" />}
      {error && <ErrorState message="Could not load the dashboard." />}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <MetricCard label="Total tickets" value={data.total} hint="in your scope" tone="brand" />
            <MetricCard label="Open" value={data.open} hint="need attention" />
            <MetricCard label="Resolved" value={data.resolved} hint="awaiting close" tone="success" />
            <MetricCard label="Late" value={data.late} hint="past SLA" tone={data.late ? 'danger' : 'default'} />
          </div>

          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <section className="rounded-card border border-line bg-card p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-ink">Status distribution</h2>
              <div className="mt-4 grid gap-3">
                {Object.entries(data.byStatus).map(([status, count]) => {
                  const sw = statusSwatches[status as StatusT]
                  return (
                    <div key={status} className="grid items-center gap-2">
                      <div className="flex w-40 shrink-0 items-center justify-between">
                        <Badge swatch={sw} label={status.replaceAll('_', ' ')} dot={false} />
                        <span className="text-sm font-bold tabular-nums text-ink">{count}</span>
                      </div>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-line-soft">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${(count / maxStatus) * 100}%`, background: sw.dot }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            <section className="rounded-card border border-line bg-card p-5 shadow-sm">
              <h2 className="text-base font-extrabold text-ink">Agent workload</h2>
              {Object.keys(data.workload).length === 0 ? (
                <div className="mt-4">
                  <EmptyState title="No open assignments" message="Assigned tickets will show agent load here." />
                </div>
              ) : (
                <div className="mt-4 grid gap-3">
                  {Object.entries(data.workload).map(([agent, count]) => (
                    <div key={agent} className="grid items-center gap-2">
                      <div className="flex w-40 shrink-0 items-center justify-between">
                        <span className="truncate text-sm font-semibold text-ink">{agent}</span>
                        <span className="text-sm font-bold tabular-nums text-ink">{count}</span>
                      </div>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-line-soft">
                        <div
                          className="h-full rounded-full bg-brand transition-all duration-500"
                          style={{ width: `${(count / maxWork) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  )
}
