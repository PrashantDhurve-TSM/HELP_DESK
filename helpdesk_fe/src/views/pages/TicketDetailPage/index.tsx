import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAvailableActions, Role, TicketStatus } from '@helpdesk/shared'
import { ticketsApi } from '../../../api/ticketsApi'
import { useApi } from '../../../hooks/useApi'
import { useAuth } from '../../../hooks/useAuth'
import { useToast } from '../../../components/ui/kit'
import { Skeleton, SlaBadge, Stepper, StarRating, EmptyState } from '../../../components/ui/kit'
import { TicketActions } from './partials/TicketActions'
import { TicketConversation } from './partials/TicketConversation'
import { StatusBadge } from '../../../components/ticket/StatusBadge'
import { PriorityBadge } from '../../../components/ticket/PriorityBadge'
import { downloadBlob } from '../../../utils/downloadBlob'
import { statusSwatches } from '../../../constants/designSystem'
import type { TicketView } from '../../../api/types'

// Map each status onto the 4-step workflow the spec asks to visualise.
function stepperStep(status: TicketStatus): number {
  switch (status) {
    case TicketStatus.NEW:
    case TicketStatus.PENDING_APPROVAL:
      return 0
    case TicketStatus.OPEN:
    case TicketStatus.IN_PROGRESS:
    case TicketStatus.ON_HOLD:
    case TicketStatus.WAITING_ON_REQUESTER:
    case TicketStatus.REOPENED:
      return 1
    case TicketStatus.RESOLVED:
      return 2
    case TicketStatus.CLOSED:
    case TicketStatus.CANCELLED:
    case TicketStatus.REJECTED:
      return 3
  }
}

const STEPS = ['Created', 'In progress', 'Resolved', 'Closed']

export function TicketDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: ticket, error, isLoading, mutate } = useApi(id ? `ticket:${id}` : null, () =>
    ticketsApi.get(id!),
  )
  const comments = useApi(id ? `comments:${id}` : null, () => ticketsApi.comments(id!))
  const attachments = useApi(id ? `attachments:${id}` : null, () => ticketsApi.attachments(id!))

  if (isLoading) {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-7 md:px-8">
        <Skeleton rows={5} />
      </section>
    )
  }
  // Inline failure with retry — this used to throw into the route boundary,
  // which is why "Review details" looked like the whole app fell back.
  if (error) {
    return (
      <section className="mx-auto grid min-h-[60vh] max-w-[1280px] place-items-center px-4 py-7 md:px-8">
        <div className="grid gap-3 rounded-card border border-[#F3C2C5] bg-danger-soft p-6 text-center">
          <p className="text-sm font-extrabold text-danger">This ticket could not be loaded</p>
          <p className="max-w-md text-sm text-ink-soft">
            {error instanceof Error ? error.message : 'The ticket may have been removed, or your role cannot see it. Reload and try again — if it keeps failing, your session may have expired.'}
          </p>
          <button
            type="button"
            className="inline-flex items-center rounded-control bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-hover"
            onClick={() => void mutate()}
          >
            Reload ticket
          </button>
        </div>
      </section>
    )
  }
  if (!ticket) {
    return (
      <section className="mx-auto max-w-[1280px] px-4 py-7 md:px-8">
        <EmptyState title="Ticket not found" message="It may have been closed, or you do not have access." />
      </section>
    )
  }

  const staff = user?.role !== Role.EMPLOYEE
  const isPaused = [TicketStatus.WAITING_ON_REQUESTER, TicketStatus.ON_HOLD].includes(ticket.status)

  async function refreshAll() {
    await Promise.all([mutate(), comments.mutate()])
  }

  async function download(fileId: string, name: string) {
    try {
      downloadBlob(await ticketsApi.downloadAttachment(fileId), name)
    } catch {
      toast('Download failed', 'error')
    }
  }
  
  return (
    <section className="mx-auto max-w-[1280px] px-4 py-7 md:px-8">
      {/* Header: number, status, priority, SLA */}
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold tabular-nums text-brand">{ticket.number}</span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <SlaBadge state={ticket.slaState} paused={isPaused} />
            {ticket.reopenCount > 0 && (
              <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-extrabold text-brand">
                Reopened ×{ticket.reopenCount}
              </span>
            )}
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink md:text-[30px]">{ticket.title}</h1>
          <p className="mt-0.5 text-sm font-medium text-ink-soft">
            {staff
              ? `Requester ${ticket.requesterName ?? 'Unknown'} · ${ticket.categoryName ?? 'Unknown category'} · ${ticket.teamName ?? 'Unknown team'}`
              : `Your request · ${ticket.categoryName ?? 'Unknown category'} · handled by ${ticket.teamName ?? 'Unknown team'}`}
          </p>
        </div>
        <Link
          to={backLink(user?.role).to}
          className="inline-flex items-center rounded-control border border-line-strong bg-card px-4 py-2 text-sm font-bold text-ink transition hover:bg-surface"
        >
          {backLink(user?.role).label}
        </Link>
      </header>

      {/* 4-step workflow progress */}
      <div className="mb-6 rounded-card border border-line bg-card px-5 py-4 shadow-sm">
        <Stepper steps={STEPS} current={stepperStep(ticket.status)} />
      </div>

      {/* Role-aware "what happens next" so every role reads the same page differently */}
      <WhatHappensNext ticket={ticket} role={user?.role} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left: main content */}
        <div className="grid content-start gap-5">
          {ticket.resolution && (
            <section className="rounded-card border border-line bg-card p-5 shadow-sm">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-faint">Resolution</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {formatSentence(ticket.resolution.reason)}: {ticket.resolution.note}
              </p>
            </section>
          )}

          {ticket.rejectionComment && (
            <section className="rounded-card border border-[#F3C2C5] bg-danger-soft p-5">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-danger">Rejection reason</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">{ticket.rejectionComment}</p>
            </section>
          )}
            
          <RatingAndReopen ticket={ticket} refresh={refreshAll} />

          <TicketConversation ticket={ticket} comments={comments.data} isLoading={comments.isLoading} error={comments.error} refresh={refreshAll} />

          <section className="rounded-card border border-line bg-card p-5 shadow-sm">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-faint">Description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink">{ticket.description}</p>
            {ticket.answers?.length ? (
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                {ticket.answers.map((answer) => (
                  <div key={answer.key} className="rounded-control border border-line-soft bg-surface/50 px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-ink-faint">{answer.key.replaceAll('_', ' ')}</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-ink">{answer.answer || '—'}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </section>

          <section className="rounded-card border border-line bg-card p-5 shadow-sm">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-faint">Attachments</h2>
            {attachments.isLoading && <div className="mt-3"><Skeleton rows={2} height="h-9" /></div>}
            {attachments.data?.length ? (
              <div className="mt-3 grid gap-2">
                {attachments.data.map((attachment) => (
                  <button
                    key={attachment._id}
                    type="button"
                    onClick={() => void download(attachment._id, attachment.fileName)}
                    className="flex w-full items-center justify-between rounded-control border border-line-soft px-4 py-2.5 text-left transition hover:border-brand hover:bg-brand-soft-2"
                  >
                    <span className="truncate text-sm font-semibold text-ink">{attachment.fileName}</span>
                    <span className="ml-3 shrink-0 text-xs text-ink-faint">{Math.max(1, Math.round(attachment.size / 1024))} KB</span>
                  </button>
                ))}
              </div>
            ) : (
              !attachments.isLoading && <p className="mt-2 text-sm text-ink-soft">No files attached.</p>
            )}
          </section>
        </div>

        {/* Right rail */}
        <aside className="grid content-start gap-5">
          <section className="rounded-card border border-line bg-card p-5 shadow-sm">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-faint">Details</h2>
            <dl className="mt-3 divide-y divide-line-soft text-sm">
              <Row label="Requester"><span className="font-semibold text-ink">{ticket.requesterName ?? 'Unknown requester'}</span></Row>
              <Row label="Priority"><PriorityBadge priority={ticket.priority} /></Row>
              <Row label="Category"><span className="font-semibold text-ink">{ticket.categoryName ?? String(ticket.category).replaceAll('_', ' ')}</span></Row>
              <Row label="Team"><span className="font-semibold text-ink">{ticket.teamName ?? 'Unknown team'}</span></Row>
              <Row label="Assignee"><span className="font-semibold text-ink">{ticket.assigneeName ?? 'Unassigned'}</span></Row>
              <Row label="People affected"><span className="capitalize font-semibold text-ink">{formatTicketValue(ticket.peopleAffected)}</span></Row>
              <Row label="Can still work"><span className="font-semibold text-ink">{formatTicketValue(ticket.canStillWork)}</span></Row>
              {ticket.pausedAt && isPaused && (
                <Row label="Waiting since"><span className="font-semibold tabular-nums text-ink">{formatAge(ticket.pausedAt)}</span></Row>
              )}
              {ticket.solveDueAt && (
                <Row label="Solve due"><span className="font-semibold tabular-nums text-ink">{new Date(ticket.solveDueAt).toLocaleString()}</span></Row>
              )}
              {ticket.resolution && (
                <Row label="Resolved"><span className="font-semibold tabular-nums text-ink">{new Date(ticket.resolution.at).toLocaleString()}</span></Row>
              )}
            </dl>

            {ticket.rating && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-faint">Rating</p>
                <div className="mt-1.5"><StarRating value={ticket.rating.stars} readOnly size={18} /></div>
                {ticket.rating.comment && <p className="mt-1.5 text-sm text-ink-soft">{ticket.rating.comment}</p>}
              </div>
            )}
          </section>

          <TicketActions ticket={ticket} refresh={refreshAll} />

          <section className="rounded-card border border-line bg-card p-5 shadow-sm">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-faint">Timeline</h2>
            <ol className="mt-3 space-y-3 border-l-2 border-line pl-4 text-sm">
              {ticket.events.map((event, index) => (
                <li key={`${event.type}-${index}`} className="relative">
                  <span className="absolute -left-[21.5px] top-1 size-2.5 rounded-full ring-4 ring-card" style={{ background: (statusSwatches[event.to as TicketStatus] ?? statusSwatches.NEW).dot }} />
                  <span className="font-semibold text-ink">{formatEventLabel(event.type)}</span>
                  {event.from && (
                    <span className="mt-0.5 block text-xs text-ink-faint">
                      {formatSentence(event.from)} → {formatSentence(event.to ?? '')}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </section>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-ink-soft">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

// The employee's rating/reopen flow: one card after resolution, driven by
// getAvailableActions so staff never see it and employees cannot act twice.
function RatingAndReopen({ ticket, refresh }: { ticket: TicketView; refresh: () => Promise<unknown> }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [stars, setStars] = useState(0)
  const [closeComment, setCloseComment] = useState('')
  const [closing, setClosing] = useState(false)
  const [reopening, setReopening] = useState(false)
  const [reopenReason, setReopenReason] = useState('')

  if (!user) return null
  const actions = getAvailableActions(
    {
      requesterId: ticket.requester,
      teamId: ticket.team,
      assigneeId: ticket.assignee,
      approverId: ticket.approver,
      status: ticket.status,
      resolutionAt: ticket.resolution?.at,
    },
    { id: user.id, role: user.role, teamId: user.teamId },
  )
  const canClose = actions.includes('close')
  const canReopen = actions.includes('reopen')
  if (!canClose && !canReopen) return null

  const autoCloseDays = getRemainingCloseDays(ticket.resolution?.at)

  async function submitClose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (stars < 1) return
    setClosing(true)
    try {
      await ticketsApi.action(ticket.id, 'close', { stars, comment: closeComment.trim() || undefined })
      toast('Ticket closed — thank you for the rating', 'success')
      await refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not close ticket.', 'error')
    } finally {
      setClosing(false)
    }
  }

  async function submitReopen(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reopenReason.trim()) return
    setReopening(true)
    try {
      await ticketsApi.action(ticket.id, 'reopen', { reason: reopenReason.trim() })
      toast('Ticket reopened', 'success')
      await refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not reopen ticket.', 'error')
    } finally {
      setReopening(false)
    }
  }

  const field = 'min-h-11 w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15'

  return (
    <>
      {canClose && (
        <section className="rounded-card border border-line bg-card p-5 shadow-sm">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-faint">How did we do?</h2>
          <div className="mt-2 flex items-center gap-3">
            <StarRating value={stars} onChange={setStars} />
            {stars < 1 && <span className="text-xs font-semibold text-ink-faint">Pick a rating before closing</span>}
          </div>
          <form className="mt-3 grid gap-3" onSubmit={submitClose}>
            <textarea className={`${field} min-h-[84px]`} placeholder="Comment (optional)" value={closeComment} onChange={(event) => setCloseComment(event.target.value)} />
            {autoCloseDays !== null && (
              <p className="text-xs text-ink-soft">Closes automatically in {autoCloseDays} day{autoCloseDays === 1 ? '' : 's'} if no rating is given.</p>
            )}
            <div>
              <button type="submit" disabled={closing || stars < 1} className="inline-flex items-center rounded-control bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-55">
                {closing ? 'Saving…' : 'Rate and close'}
              </button>
            </div>
          </form>
        </section>
      )}

      {canReopen && (
        <section className="rounded-card border border-line bg-card p-5 shadow-sm">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-faint">Not fixed yet?</h2>
          <form className="mt-2 grid gap-3" onSubmit={submitReopen}>
            <label className="grid gap-1.5 text-xs font-bold text-ink">
              <span>Why does this need another look?</span>
              <textarea className={`${field} min-h-[84px]`} value={reopenReason} onChange={(event) => setReopenReason(event.target.value)} required />
            </label>
            <button type="submit" disabled={reopening} className="inline-flex items-center rounded-control border border-line-strong bg-card px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-surface disabled:opacity-55">
              {reopening ? 'Reopening…' : 'Reopen ticket'}
            </button>
          </form>
        </section>
      )}
    </>
  )
}

function formatAge(value: string): string {
  const ms = Date.now() - Date.parse(value)
  if (Number.isNaN(ms) || ms < 0) return 'just now'
  const hours = Math.floor(ms / 3_600_000)
  if (hours < 24) return `${Math.max(1, hours)}h ago`
  const days = Math.floor(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

function getRemainingCloseDays(resolutionAt?: string): number | null {
  if (!resolutionAt) return null
  const resolvedMs = Date.parse(resolutionAt)
  if (Number.isNaN(resolvedMs)) return null
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000
  return Math.max(1, Math.ceil((resolvedMs + threeDaysMs - Date.now()) / (24 * 60 * 60 * 1000)))
}

/* Role-aware "what happens next" banner: the same ticket reads differently
   for a requester vs an agent vs a lead vs an admin, so the page is easy to
   follow no matter who opens it. */
function WhatHappensNext({ ticket, role }: { ticket: TicketView; role?: Role }) {
  const message = buildRoleMessage(role, ticket)
  if (!message) return null
  const tone = message.tone
  const toneClasses: Record<string, string> = {
    info: 'border-[#BBD3F0] bg-info-soft text-info',
    success: 'border-[#BFE5CB] bg-success-soft text-success',
    warn: 'border-[#F5C98A]/40 bg-warn-soft text-warn',
    danger: 'border-[#F3C2C5] bg-danger-soft text-danger',
    brand: 'border-[#DDD3FA] bg-brand-soft text-brand',
  }
  return (
    <div className={`mb-5 flex items-start gap-3 rounded-card border p-4 text-sm font-semibold shadow-sm ${toneClasses[tone] ?? toneClasses.info}`}>
      <span className="rounded-lg bg-white/60 px-2 py-1 text-[11px] font-extrabold uppercase tracking-wide">{message.label}</span>
      <p className="flex-1 leading-relaxed">{message.text}</p>
    </div>
  )
}

function buildRoleMessage(role: Role | undefined, ticket: TicketView): { label: string; text: string; tone: string } | null {
  const isEmployee = role === Role.EMPLOYEE
  const isLead = role === Role.TEAM_LEAD
  const isAgent = role === Role.AGENT
  const isAdmin = role === Role.ADMIN
  switch (ticket.status) {
    case TicketStatus.PENDING_APPROVAL:
      if (isLead || isAdmin) return { label: 'Your action', text: 'Approve it to start the SLA clock (and appoint an agent in the same step), or reject it with a reason the requester will see.', tone: 'warn' }
      if (isEmployee) return { label: 'Waiting on the team lead', text: 'A team lead is reviewing this request. Approval starts the service-level clock; they will also see it in their Approvals inbox.', tone: 'info' }
      return { label: 'Waiting on the team lead', text: 'This request is queued for approval before work can start.', tone: 'info' }
    case TicketStatus.OPEN:
      if (isAgent) return { label: 'Your action', text: 'Pick this up: take the ticket (or your lead assigns you), then start work.', tone: 'brand' }
      if (isLead) return { label: 'Your action', text: 'Assign it to one of your agents, or take it yourself, so the SLA clock is being worked.', tone: 'brand' }
      if (isAdmin) return { label: 'In the team queue', text: 'Open and unassigned — it will be picked up by the owning team, or you can assign/override it here.', tone: 'info' }
      if (isEmployee) return { label: 'In the queue', text: 'The team has picked it up and an agent will start working on it soon.', tone: 'success' }
      return null
    case TicketStatus.IN_PROGRESS:
      if (isEmployee) return { label: 'Being worked', text: 'An agent is actively working on this. You will be notified when it needs your input or when it is resolved.', tone: 'success' }
      if (isAgent || isLead) return { label: 'In progress', text: 'Update the requester, ask a question (which pauses the SLA clock), put it on hold, or resolve it.', tone: 'info' }
      return { label: 'In progress', text: 'The assigned agent is working on this ticket.', tone: 'info' }
    case TicketStatus.WAITING_ON_REQUESTER:
      if (isEmployee) return { label: 'Your action', text: 'The team asked a question — answer it to resume work and keep the SLA clock fair.', tone: 'warn' }
      return { label: 'Paused for input', text: `Waiting on the requester${ticket.assigneeName ? ` · ${ticket.assigneeName} is waiting for the answer` : ''}. The SLA clock is paused.`, tone: 'warn' }
    case TicketStatus.ON_HOLD:
      if (isEmployee) return { label: 'On hold', text: 'The team paused this ticket. It will resume when they need nothing more from you.', tone: 'info' }
      return { label: 'On hold', text: `Paused${ticket.assigneeName ? ` by ${ticket.assigneeName}` : ''} — resume when ready.`, tone: 'info' }
    case TicketStatus.RESOLVED:
      if (isEmployee) return { label: 'Your action', text: 'Looks solved? Rate it and close. Not fixed? You can reopen it for up to 5 days.', tone: 'success' }
      return { label: 'Awaiting your confirmation', text: 'Marked solved by the team — the requester will rate it, after which it closes automatically in 3 days.', tone: 'success' }
    case TicketStatus.CLOSED:
      if (isEmployee) return { label: 'Complete', text: 'This request is closed. If it was wrong, you can reopen it within 5 days of resolution.', tone: 'info' }
      return { label: 'Complete', text: 'This ticket is closed and rated.', tone: 'info' }
    case TicketStatus.REOPENED:
      return { label: 'Reopened', text: 'The requester reopened this within the 5-day window — it is back in progress.', tone: 'warn' }
    case TicketStatus.CANCELLED:
      return { label: 'Cancelled', text: 'The requester withdrew this request before it was resolved.', tone: 'info' }
    case TicketStatus.REJECTED:
      if (isEmployee) return { label: 'Rejected', text: 'The team lead rejected this request. The reason is shown above; raise a new request if you need help.', tone: 'danger' }
      return { label: 'Rejected', text: 'This request was rejected at approval.', tone: 'danger' }
    case TicketStatus.NEW:
      return { label: 'New', text: 'Just created — routing to the team is in progress.', tone: 'info' }
    default:
      return null
  }
}

function backLink(role?: Role) {
  if (role === Role.EMPLOYEE) return { label: 'Back to my tickets', to: '/tickets' }
  if (role === Role.AGENT) return { label: 'Back to queue', to: '/queue' }
  if (role === Role.TEAM_LEAD) return { label: 'Back to team queue', to: '/team-queue' }
  return { label: 'Back to all tickets', to: '/all-tickets' }
}

function formatSentence(value: string): string {
  const text = value.replaceAll('_', ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function formatTicketValue(value: unknown): string {
  if (Array.isArray(value)) {
    return value.map(formatTicketValue).filter((item) => item !== '—').join(', ') || '—'
  }
  if (typeof value === 'string') return value.replaceAll('_', ' ')
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return '—'
}

function formatEventLabel(type: string): string {
  const labels: Record<string, string> = {
    CREATED: 'Request created',
    APPROVED: 'Approved',
    REJECTED: 'Rejected',
    ASSIGNED: 'Assigned',
    TAKEN: 'Taken by agent',
    STARTED: 'Work started',
    INFO_REQUESTED: 'Question asked',
    ANSWERED: 'Answered',
    HOLD: 'Put on hold',
    RESUMED: 'Resumed',
    RESOLVED: 'Resolved',
    CLOSED: 'Closed',
    REOPENED: 'Reopened',
    CANCELLED: 'Cancelled',
    PRIORITY_CHANGED: 'Priority changed',
    CATEGORY_CHANGED: 'Category changed',
    OVERRIDE: 'Admin override',
  }
  return labels[type] ?? formatSentence(type)
}

export type { TicketView }
