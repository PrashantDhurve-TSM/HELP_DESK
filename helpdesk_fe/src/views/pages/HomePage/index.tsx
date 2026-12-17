import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Role } from '@helpdesk/shared'
import { dashboardApi } from '../../../api/dashboardApi'
import { useApi } from '../../../hooks/useApi'
import { useAuth } from '../../../hooks/useAuth'
import { ErrorState } from '../../../components/ui/ErrorState'
import { pageClass } from '../../../components/ui/styles'
import { TicketsPerDayChart } from '../../../components/dashboard/Kpis'
import { StarRating } from '../../../components/ui/kit'
import { statusSwatches } from '../../../constants/designSystem'
import type { TicketStatus as StatusT } from '@helpdesk/shared'
import type { DashboardStats } from '../../../api/dashboardApi'

/* ───────── Content ───────── */

const roleGuidance: Record<Role, { eyebrow: string; description: string }> = {
  [Role.EMPLOYEE]: { eyebrow: 'Requester workspace', description: 'Create a request, answer questions, and confirm or reopen the solution.' },
  [Role.TEAM_LEAD]: { eyebrow: 'Team Lead workspace', description: 'Approve requests, assign the right agent, and keep the team queue moving.' },
  [Role.AGENT]: { eyebrow: 'Agent workspace', description: 'Take ownership, keep the requester informed, and resolve with a clear note.' },
  [Role.ADMIN]: { eyebrow: 'Administrator workspace', description: 'Monitor every ticket, fix stuck cases, and record audited overrides.' },
  [Role.SYSTEM]: { eyebrow: 'System workspace', description: 'Automated routing, SLA clocks, notifications, and lifecycle events.' },
}

/* Per-status meaning; colours come from the single design-system source. */
const STATUS_HINTS: Record<string, string> = {
  OPEN: 'Submitted and waiting to be picked up.',
  PENDING_APPROVAL: 'Waiting for a Team Lead to approve or reject.',
  IN_PROGRESS: 'An agent is working on it.',
  WAITING_ON_REQUESTER: 'The team needs a reply from the requester.',
  RESOLVED: 'A solution was provided. Confirm it or reopen.',
  CLOSED: 'Finished. No further action needed.',
  REJECTED: 'Not approved by the Team Lead.',
  CANCELLED: 'Withdrawn by the requester.',
}

const getStatusHint = (status: string) => STATUS_HINTS[status] ?? 'Request status'

const swatchFor = (status: string) =>
  statusSwatches[status as StatusT] ?? statusSwatches.NEW

type Shortcut = { label: string; hint: string; to: string; icon: IconName }

const NOTIFICATIONS: Shortcut = { label: 'Notifications', hint: 'Updates on your tickets', to: '/notifications', icon: 'bell' }

const shortcuts: Record<Role, Shortcut[]> = {
  [Role.EMPLOYEE]: [
    { label: 'New request', hint: 'Tell us what you need', to: '/tickets/new', icon: 'plus' },
    { label: 'My tickets', hint: 'Track every request', to: '/tickets', icon: 'list' },
    NOTIFICATIONS,
  ],
  [Role.AGENT]: [
    { label: 'Open queue', hint: 'Pick up the next ticket', to: '/queue', icon: 'inbox' },
    { label: 'Team queue', hint: 'See what your team has', to: '/team-queue', icon: 'users' },
    NOTIFICATIONS,
  ],
  [Role.TEAM_LEAD]: [
    { label: 'Approvals', hint: 'Approve or reject requests', to: '/approvals', icon: 'shield' },
    { label: 'Team queue', hint: 'Keep the queue moving', to: '/team-queue', icon: 'users' },
    NOTIFICATIONS,
  ],
  [Role.ADMIN]: [
    { label: 'All tickets', hint: 'Every ticket in one list', to: '/all-tickets', icon: 'list' },
    { label: 'Reports', hint: 'Charts, KPIs and CSV export', to: '/reports', icon: 'grid' },
    NOTIFICATIONS,
  ],
  [Role.SYSTEM]: [
    { label: 'All tickets', hint: 'Every ticket in one list', to: '/all-tickets', icon: 'list' },
    { label: 'Reports', hint: 'Charts, KPIs and CSV export', to: '/reports', icon: 'grid' },
    NOTIFICATIONS,
  ],
}

/* Accent colours cycled across the metric cards */
const METRIC_ACCENTS = [
  'bg-[#F3EEFF] text-[#6D28D9]',
  'bg-[#E0F2FA] text-[#05658F]',
  'bg-[#E1F5E9] text-[#13713F]',
  'bg-[#FDF0D8] text-[#94530A]',
]

/* ───────── Icons ───────── */

const ICON_PATHS = {
  plus: 'M12 5v14M5 12h14',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  inbox: 'M4 13l2-7h12l2 7M4 13v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5M4 13h5l1 2h4l1-2h5',
  users: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM21 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8',
  bell: 'M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 19a2 2 0 0 0 4 0',
  shield: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9 12l2 2 4-4',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  alert: 'M12 4l9 16H3L12 4zM12 10v4M12 17v.01',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  chevron: 'M9 6l6 6-6 6',
  ticket: 'M5 5h14a1 1 0 0 1 1 1v3a2 2 0 0 0 0 4v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3a2 2 0 0 0 0-4V6a1 1 0 0 1 1-1zM14 5v14',
} as const

type IconName = keyof typeof ICON_PATHS

function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}

/* Pick a sensible icon from the metric's label, falling back to a chart */
function metricIcon(label: string): IconName {
  const text = label.toLowerCase()
  if (/overdue|breach|escalat|urgent/.test(text)) return 'alert'
  if (/resolv|closed|done|complete/.test(text)) return 'check'
  if (/progress|pending|waiting|approval|sla/.test(text)) return 'clock'
  if (/open|new|queue|assigned/.test(text)) return 'inbox'
  return 'chart'
}

/* ───────── Small components ───────── */

const cardClass = 'rounded-2xl border border-[#F0EEF6] bg-white shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)]'

function SectionHeading({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="text-lg font-extrabold tracking-tight text-[#1A1730] md:text-xl">{title}</h2>
      {action}
    </div>
  )
}

function StatusPill({ status }: { status: string }) {
  const swatch = swatchFor(status)
  const label = toSentenceCase(status)
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold"
      style={{ background: swatch.bg, color: swatch.fg }}
    >
      <span className="size-1.5 rounded-full" style={{ background: swatch.dot }} />
      {label}
    </span>
  )
}

function MetricCard({ label, value, index }: { label: string; value: ReactNode; index: number }) {
  return (
    <article className={`${cardClass} p-5 transition duration-300 hover:-translate-y-0.5 hover:border-[#DDD3FA] motion-reduce:transition-none motion-reduce:hover:translate-y-0`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-[#5B6481]">{label}</p>
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${METRIC_ACCENTS[index % METRIC_ACCENTS.length]}`}>
          <Icon name={metricIcon(label)} className="size-[18px]" />
        </span>
      </div>
      <strong className="mt-3 block text-3xl font-extrabold tracking-tight text-[#1A1730] tabular-nums">{value}</strong>
    </article>
  )
}

type RecentTicket = { id: string | number; title: string; number: string; status: string; updatedAt: string }

function TicketRow({ ticket }: { ticket: RecentTicket }) {
  const meta = swatchFor(ticket.status)
  return (
    <Link
      to={`/tickets/${ticket.id}`}
      className="group flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card border border-line bg-card p-4 shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)] outline-none transition duration-200 hover:border-[#A78BFA] hover:shadow-[0_16px_34px_-18px_rgba(109,40,217,.28)] focus-visible:ring-2 focus-visible:ring-brand sm:flex-nowrap"
    >
      <span
        className="grid size-10 shrink-0 place-items-center rounded-xl"
        style={{ background: meta.bg, color: meta.fg }}
      >
        <Icon name="ticket" className="size-[18px]" />
      </span>

      <span className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto">
        <strong className="block truncate text-[15px] font-bold text-[#1A1730]">{ticket.title}</strong>
        <small className="text-xs font-medium tabular-nums text-[#5B6481]">{ticket.number}</small>
      </span>

      <span className="flex w-full items-center justify-between gap-4 pl-14 sm:w-auto sm:justify-end sm:pl-0">
        <StatusPill status={ticket.status} />
        <span className="whitespace-nowrap text-sm text-[#5B6481] sm:w-24 sm:text-right">{formatRelativeTime(ticket.updatedAt)}</span>
      </span>

      <Icon name="chevron" className="hidden size-4 shrink-0 text-[#A5ACC4] transition group-hover:translate-x-0.5 group-hover:text-[#6D28D9] sm:block" />
    </Link>
  )
}

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-xl bg-[#ECE8F7] motion-reduce:animate-none ${className}`} />
}

/* ───────── Page ───────── */

export function HomePage() {
  const { user } = useAuth()
  const { data, error, isLoading } = useApi('dashboard-home', dashboardApi.home)
  // The old Dashboard page now lives here: stats feed the trends section below.
  const stats = useApi('dashboard-stats', () => dashboardApi.stats())

  const role = user?.role ?? Role.EMPLOYEE
  const primaryAction = getPrimaryAction(user?.role)
  const secondaryAction = getSecondaryAction(user?.role)
  const guidance = roleGuidance[role]
  const firstName = user?.name?.split(' ')[0]
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section className={pageClass}>
      {/* Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-[#3B1585] via-[#6D28D9] to-[#8B5CF6] p-7 text-white shadow-[0_24px_48px_-24px_rgba(109,40,217,.6)] md:p-10">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.12]"
          style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, #fff 1px, transparent 0)', backgroundSize: '22px 22px' }}
        />

        <div className="relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#EDE4FF] ring-1 ring-white/20">
              <span className="size-1.5 rounded-full bg-[#C4B5FD]" />
              {guidance.eyebrow}
            </span>
            <p className="mt-5 text-sm font-medium text-[#DDD0FF]">{today}</p>
            <h1 className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight md:text-4xl">
              {getGreeting()}{firstName ? `, ${firstName}` : ''}.
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#EDE4FF] md:text-base">{guidance.description}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to={primaryAction.to}
              className="group inline-flex items-center gap-2.5 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#3B1585] shadow-[0_8px_20px_-8px_rgba(0,0,0,.35)] outline-none transition hover:bg-[#F3EEFF] focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#6D28D9]"
            >
              {primaryAction.label}
              <Icon name="arrow" className="size-4 transition group-hover:translate-x-0.5" />
            </Link>
            <Link
              to={secondaryAction.to}
              className="inline-flex items-center rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-bold text-white outline-none backdrop-blur-sm transition hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white"
            >
              {secondaryAction.label}
            </Link>
          </div>
        </div>
      </div>

      {error && <div className="mt-5"><ErrorState message="Could not load your dashboard." /></div>}

      {/* Needs attention */}
      {data?.attention && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F59E0B]/30 bg-[#FDF0D8] p-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/70 text-[#94530A]">
              <Icon name="alert" className="size-5" />
            </span>
            <p className="min-w-0 text-[#94530A]">
              <span className="block text-[11px] font-extrabold uppercase tracking-[0.12em]">Needs your attention</span>
              <span className="mt-0.5 block truncate font-semibold">
                {data.attention.number}: {data.attention.title}
              </span>
            </p>
          </div>
          <Link
            to={`/tickets/${data.attention.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-bold text-white outline-none transition hover:bg-[#5B21B6] focus-visible:ring-2 focus-visible:ring-[#6D28D9] focus-visible:ring-offset-2"
          >
            Open ticket
            <Icon name="arrow" className="size-4" />
          </Link>
        </div>
      )}

      {/* Metrics */}
      {!error && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy={isLoading}>
          {isLoading &&
            Array.from({ length: 4 }, (_, i) => (
              <div key={i} className={`${cardClass} p-5`}>
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-4 h-8 w-16" />
              </div>
            ))}
          {data?.metrics.map((metric, index) => (
            <MetricCard key={metric.label} label={metric.label} value={metric.value} index={index} />
          ))}
        </div>
      )}

      {/* Trends (the old Dashboard, folded into home so there is one source of truth) */}
      {stats.data && (
        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <section className={`${cardClass} p-5`}>
            <SectionHeading title="Tickets created" />
            <TicketsPerDayChart data={stats.data} />
          </section>
          <TrendsPanel stats={stats.data} />
        </div>
      )}

      {/* Recent tickets + side rail */}
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-labelledby="recent-tickets">
          <SectionHeading
            title="Recent tickets"
            action={
              <Link className="inline-flex items-center gap-1.5 text-sm font-bold text-[#6D28D9] hover:text-[#5B21B6]" to={primaryAction.listTo}>
                View all <Icon name="arrow" className="size-4" />
              </Link>
            }
          />
          <span id="recent-tickets" className="sr-only">Recent tickets</span>

          {!error && isLoading && (
            <div className="grid gap-3">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className={`${cardClass} flex items-center gap-4 p-4`}>
                  <Skeleton className="size-10 shrink-0" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="mt-2 h-3 w-24" />
                  </div>
                  <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
                </div>
              ))}
            </div>
          )}

          {data && data.recentTickets.length > 0 && (
            <div className="grid gap-3">
              {data.recentTickets.map((ticket) => (
                <TicketRow key={ticket.id} ticket={ticket} />
              ))}
            </div>
          )}

          {data && data.recentTickets.length === 0 && (
            <div className={`${cardClass} grid place-items-center gap-3 p-10 text-center`}>
              <span className="grid size-12 place-items-center rounded-2xl bg-[#F3EEFF] text-[#6D28D9]">
                <Icon name="inbox" className="size-6" />
              </span>
              <div>
                <p className="font-bold text-[#1A1730]">No tickets yet</p>
                <p className="mt-1 text-sm text-[#5B6481]">When there is activity, your latest tickets will show up here.</p>
              </div>
              <Link
                to={primaryAction.to}
                className="mt-1 inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#5B21B6]"
              >
                {primaryAction.label}
              </Link>
            </div>
          )}
        </section>

        <aside className="grid content-start gap-6">
          {/* Shortcuts for this role */}
          <section aria-label="Shortcuts" className={`${cardClass} p-5`}>
            <h2 className="text-base font-extrabold tracking-tight text-[#1A1730]">Shortcuts</h2>
            <ul className="mt-3 grid gap-1.5">
              {shortcuts[role].map((item) => (
                <li key={item.to + item.label}>
                  <Link
                    to={item.to}
                    className="group flex items-center gap-3.5 rounded-xl p-2.5 outline-none transition hover:bg-[#F7F4FF] focus-visible:ring-2 focus-visible:ring-[#6D28D9]"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F3EEFF] text-[#6D28D9] transition group-hover:bg-[#6D28D9] group-hover:text-white">
                      <Icon name={item.icon} className="size-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-[#1A1730]">{item.label}</span>
                      <span className="block truncate text-xs text-[#5B6481]">{item.hint}</span>
                    </span>
                    <Icon name="chevron" className="size-4 shrink-0 text-[#A5ACC4] transition group-hover:translate-x-0.5 group-hover:text-[#6D28D9]" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {/* What each status means */}
          <section aria-label="Status guide" className={`${cardClass} p-5`}>
            <h2 className="text-base font-extrabold tracking-tight text-ink">Status guide</h2>
            <dl className="mt-3 grid gap-3">
              {Object.keys(STATUS_HINTS).map((key) => (
                <div key={key} className="grid gap-1">
                  <dt><StatusPill status={key} /></dt>
                  <dd className="text-xs leading-relaxed text-ink-soft">{getStatusHint(key)}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </section>
  )
}

/* ───────── Helpers ───────── */

// The SLA / rating / backlog trends panel, extracted so the Home component
// stays readable while reusing the /dashboard/stats numbers.
function TrendsPanel({ stats }: { stats: DashboardStats }) {
  const slaTotal = stats.sla.met + stats.sla.missed
  const maxBacklog = Math.max(1, ...stats.backlog.map((bucket) => bucket.count))
  return (
    <section className={`${cardClass} grid content-start gap-4 p-5`}>
      <div>
        <SectionHeading title="SLA performance" />
        <div className="mt-2 flex items-end gap-3">
          <strong className="text-3xl font-extrabold tabular-nums text-ink">{stats.sla.metPercent === null ? '—' : `${stats.sla.metPercent}%`}</strong>
          <p className="mb-1 text-xs font-semibold text-ink-soft">{stats.sla.met} met · {stats.sla.missed} missed · {stats.sla.open} open</p>
        </div>
        {slaTotal > 0 && (
          <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-danger-soft">
            <div className="bg-[#16A34A]" style={{ width: `${(stats.sla.met / slaTotal) * 100}%` }} />
            <div className="flex-1 bg-[#DC2626]" />
          </div>
        )}
      </div>
      <div className="border-t border-line-soft pt-4">
        <SectionHeading title="Requester rating" />
        <div className="mt-2 flex items-center gap-3">
          {stats.avgRating !== null ? <StarRating value={Math.round(stats.avgRating)} readOnly /> : null}
          {stats.avgRating !== null && <span className="text-sm font-extrabold tabular-nums text-ink">{stats.avgRating.toFixed(1)} / 5</span>}
          <span className="text-xs text-ink-faint">from {stats.ratedCount} closed tickets</span>
        </div>
      </div>
      <div className="border-t border-line-soft pt-4">
        <SectionHeading title="Backlog by age" />
        <div className="mt-2 grid gap-2">
          {stats.backlog.map((bucket) => (
            <div key={bucket.label} className="grid items-center gap-2">
              <span className="w-12 text-[10px] font-extrabold uppercase tracking-wide text-ink-soft">{bucket.label}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-line-soft">
                <div
                  className={`h-full rounded-full ${
                    bucket.label === '7+' ? 'bg-[#DC2626]' : bucket.label === '3-7d' ? 'bg-[#D97706]' : 'bg-[#6D28D9]'
                  }`}
                  style={{ width: `${(bucket.count / maxBacklog) * 100}%` }}
                />
              </div>
              <span className="w-6 text-right text-xs font-bold tabular-nums text-ink">{bucket.count}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function getPrimaryAction(role?: Role) {
  if (role === Role.EMPLOYEE) return { label: 'New request', to: '/tickets/new', listTo: '/tickets' }
  if (role === Role.AGENT) return { label: 'Open queue', to: '/queue', listTo: '/queue' }
  if (role === Role.TEAM_LEAD) return { label: 'Review approvals', to: '/approvals', listTo: '/team-queue' }
  return { label: 'View all tickets', to: '/all-tickets', listTo: '/all-tickets' }
}

function getSecondaryAction(role?: Role) {
  if (role === Role.EMPLOYEE) return { label: 'Browse help', to: '/notifications' }
  if (role === Role.AGENT) return { label: 'My team', to: '/team-queue' }
  if (role === Role.TEAM_LEAD) return { label: 'Team queue', to: '/team-queue' }
  return { label: 'Reports & export', to: '/reports' }
}

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function toSentenceCase(value: string): string {
  const text = value.replaceAll('_', ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function formatRelativeTime(value: string): string {
  const time = new Date(value).getTime()
  if (Number.isNaN(time)) return ''
  const minutes = Math.floor((Date.now() - time) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'Yesterday'
  return `${days} days ago`
}