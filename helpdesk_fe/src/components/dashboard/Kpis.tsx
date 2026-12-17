import { TrendingUp, Users, Star, Timer, Inbox, AlertTriangle } from 'lucide-react'
import { dashboardApi, type DashboardStats } from '../../api/dashboardApi'
import { useApi } from '../../hooks/useApi'
import { MetricCard, Skeleton } from '../ui/kit'

// The single source of the admin KPIs (Q7 /dashboard/stats). Shown as a slim
// strip on the ticket-directory pages and expanded into the full Dashboard.
export function DashboardKpis() {
  const { data, error, isLoading } = useApi('dashboard-stats', () => dashboardApi.stats())

  if (isLoading && !data) {
    return (
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Skeleton rows={1} height="h-20" />
        <Skeleton rows={1} height="h-20" />
        <Skeleton rows={1} height="h-20" />
        <Skeleton rows={1} height="h-20" />
        <Skeleton rows={1} height="h-20" />
      </div>
    )
  }
  if (error || !data) return null
  return <KpiRow stats={data} />
}

// The row itself, reusable by any page that already has the numbers.
export function KpiRow({ stats }: { stats: DashboardStats }) {
  return (
    <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
      <MetricCard label="Open" value={stats.open} hint="in progress now" tone="brand" icon={<Inbox size={16} />} />
      <MetricCard label="Resolved" value={stats.resolved} hint="awaiting close" tone="success" icon={<TrendingUp size={16} />} />
      <MetricCard label="Late" value={stats.late} hint="past SLA" tone={stats.late ? 'danger' : 'default'} icon={<AlertTriangle size={16} />} />
      <MetricCard
        label="SLA met"
        value={stats.sla.metPercent === null ? '—' : `${stats.sla.metPercent}%`}
        hint={`${stats.sla.met} of ${stats.sla.met + stats.sla.missed} closed on time`}
        tone={stats.sla.metPercent !== null && stats.sla.metPercent < 70 ? 'warn' : 'default'}
        icon={<Timer size={16} />}
      />
      <MetricCard
        label="Avg rating"
        value={stats.avgRating === null ? '—' : `${stats.avgRating.toFixed(1)}`}
        hint={`${stats.ratedCount} rating${stats.ratedCount === 1 ? '' : 's'}`}
        tone="warn"
        icon={<Star size={16} />}
      />
    </div>
  )
}

// Compact tickets-per-day bar, reused on the dashboard.
export function TicketsPerDayChart({ data }: { data: DashboardStats }) {
  const max = Math.max(1, ...data.ticketsPerDay.map((point) => point.created))
  return (
    <div>
      <div className="flex h-32 items-end gap-1.5">
        {data.ticketsPerDay.map((point) => (
          <div key={point.date} className="group relative flex-1">
            <div
              className="w-full rounded-t-md bg-linear-to-t from-[#6D28D9] to-[#8B5CF6] transition-all duration-300 group-hover:from-[#5B21B6] group-hover:to-[#7C3AED]"
              style={{ height: `${Math.max(4, (point.created / max) * 100)}%` }}
              title={`${point.date}: ${point.created}`}
            />
            <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white opacity-0 transition group-hover:opacity-100">
              {point.created}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-bold uppercase tracking-wide text-ink-faint">
        <span>{data.ticketsPerDay[0]?.date ?? ''}</span>
        <span>Created tickets · last 14 days</span>
        <span>{data.ticketsPerDay[data.ticketsPerDay.length - 1]?.date ?? ''}</span>
      </div>
    </div>
  )
}

export { Users }
