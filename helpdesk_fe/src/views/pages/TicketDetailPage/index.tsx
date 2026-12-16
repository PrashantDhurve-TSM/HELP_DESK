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
  if (error || !ticket) {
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
            {staff ? `Requester ${ticket.requester} · Team ${ticket.team}` : `Your request · Team ${ticket.team}`}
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
              <Row label="Category"><span className="font-semibold text-ink">{ticket.category}</span></Row>
              <Row label="Assignee"><span className="font-semibold text-ink">{ticket.assignee ?? 'Unassigned'}</span></Row>
              <Row label="People affected"><span className="capitalize font-semibold text-ink">{ticket.peopleAffected.replaceAll('_', ' ')}</span></Row>
              <Row label="Can still work"><span className="font-semibold text-ink">{String(ticket.canStillWork).replaceAll('_', ' ')}</span></Row>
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
  const [stars, setStars] = useState(5)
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
          <div className="mt-2"><StarRating value={stars} onChange={setStars} /></div>
          <form className="mt-3 grid gap-3" onSubmit={submitClose}>
            <textarea className={`${field} min-h-[84px]`} placeholder="Comment (optional)" value={closeComment} onChange={(event) => setCloseComment(event.target.value)} />
            {autoCloseDays !== null && (
              <p className="text-xs text-ink-soft">Closes automatically in {autoCloseDays} day{autoCloseDays === 1 ? '' : 's'} if no rating is given.</p>
            )}
            <div>
              <button type="submit" disabled={closing} className="inline-flex items-center rounded-control bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-55">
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

function getRemainingCloseDays(resolutionAt?: string): number | null {
  if (!resolutionAt) return null
  const resolvedMs = Date.parse(resolutionAt)
  if (Number.isNaN(resolvedMs)) return null
  const threeDaysMs = 3 * 24 * 60 * 60 * 1000
  return Math.max(1, Math.ceil((resolvedMs + threeDaysMs - Date.now()) / (24 * 60 * 60 * 1000)))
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
