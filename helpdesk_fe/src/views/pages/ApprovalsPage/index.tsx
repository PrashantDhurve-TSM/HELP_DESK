import { useMemo, useState } from 'react'
import { Clock, ExternalLink, ShieldCheck, UserCheck } from 'lucide-react'
import { approvalsApi } from '../../../api/approvalsApi'
import { ticketsApi } from '../../../api/ticketsApi'
import { teamsApi } from '../../../api/teamsApi'
import { useApi } from '../../../hooks/useApi'
import { useToast, Modal } from '../../../components/ui/kit'
import { EmptyState, Skeleton } from '../../../components/ui/kit'
import { ErrorState } from '../../../components/ui/ErrorState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { StatusBadge } from '../../../components/ticket/StatusBadge'
import { PriorityBadge } from '../../../components/ticket/PriorityBadge'
import { inputClass, pageClass } from '../../../components/ui/styles'
import type { TicketView } from '../../../api/types'

export function ApprovalsPage() {
  const { data, error, isLoading, mutate } = useApi('approvals', approvalsApi.list)
  const { toast } = useToast()
  const [reviewing, setReviewing] = useState<TicketView | null>(null)
  const [rejecting, setRejecting] = useState<TicketView | null>(null)
  const [rejectComment, setRejectComment] = useState('')
  const [pendingId, setPendingId] = useState<string | null>(null)

  const oldestMs = useMemo(() => {
    if (!data?.length) return null
    const oldest = Math.min(...data.map((ticket) => createdAtMs(ticket)))
    return Number.isNaN(oldest) ? null : Math.max(0, Date.now() - oldest)
  }, [data])

  async function reject() {
    const ticket = rejecting
    if (!ticket || !rejectComment.trim()) return
    setPendingId(ticket.id)
    try {
      await ticketsApi.action(ticket.id, 'reject', { comment: rejectComment.trim() })
      toast('Request rejected', 'success')
      setRejecting(null)
      setRejectComment('')
      await mutate()
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : 'Rejection failed', 'error')
      setPendingId(null)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="Approvals"
        description="Review each request, see who asks and why, then approve and appoint the agent — or reject with a reason."
      />

      <div className="mb-5 flex flex-wrap items-center gap-3 rounded-card border border-[#F5C98A]/40 bg-warn-soft px-4 py-3 text-sm text-warn">
        <strong className="font-extrabold">
          {data?.length ?? 0} awaiting review
          {oldestMs !== null && <span className="font-semibold"> · longest waiting {formatAge(oldestMs)}</span>}
        </strong>
        <span className="text-warn/80">Approving starts the SLA clock — appoint an agent in the same step so the ticket never sits unassigned.</span>
      </div>

      {isLoading && <Skeleton rows={4} height="h-28" />}
      {error && <ErrorState message="Could not load approvals." />}
      {!isLoading && !error && !data?.length && (
        <EmptyState title="Inbox is clear" message="No approvals are waiting for you right now." />
      )}

      {data?.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.map((ticket) => (
            <article key={ticket.id} className="grid content-between gap-4 rounded-card border border-line bg-card p-5 shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A78BFA]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold tabular-nums text-brand">{ticket.number}</span>
                  <StatusBadge status={ticket.status} />
                  <PriorityBadge priority={ticket.priority} />
                  <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-muted-soft px-2.5 py-1 text-[11px] font-bold text-muted">
                    <Clock size={12} /> waiting {formatAge(Math.max(0, Date.now() - createdAtMs(ticket)))}
                  </span>
                </div>
                <h2 className="mt-2.5 text-base font-extrabold text-ink">{ticket.title}</h2>
                <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-ink-soft">{ticket.description}</p>
                <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-ink-faint">
                  <span><strong className="font-bold text-ink-soft">From</strong> {ticket.requesterName ?? ticket.requester}</span>
                  <span><strong className="font-bold text-ink-soft">Team</strong> {ticket.teamName ?? ticket.team}</span>
                  <span><strong className="font-bold text-ink-soft">Created</strong> {new Date(ticket.createdAt ?? Date.now()).toLocaleDateString()}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
                <button
                  type="button"
                  onClick={() => setReviewing(ticket)}
                  className="mr-auto inline-flex items-center gap-1.5 text-sm font-bold text-brand transition hover:text-brand-hover"
                >
                  <ExternalLink size={14} /> Review &amp; approve
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRejecting(ticket)
                    setRejectComment('')
                  }}
                  className="inline-flex items-center rounded-control border border-[#F3C2C5] bg-danger-soft px-3.5 py-2 text-sm font-bold text-danger transition hover:bg-[#F9DDE0]"
                >
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {/* Review popup: full detail + appoint-the-agent step, all in one place. */}
      {reviewing && (
        <ReviewAndApproveModal
          ticket={reviewing}
          onClose={() => setReviewing(null)}
          onDecided={async (message) => {
            setReviewing(null)
            toast(message, 'success')
            await mutate()
          }}
        />
      )}

      {/* Reject dialog — the required comment composer (edge case A1). */}
      {rejecting && (
        <Modal open onClose={() => pendingId === null && setRejecting(null)} title={`Reject ${rejecting.number}`}>
          <p className="text-sm text-ink-soft">A comment is required and the employee will see it. The ticket ends as Rejected.</p>
          <textarea
            className="mt-3 min-h-[96px] w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
            value={rejectComment}
            onChange={(event) => setRejectComment(event.target.value)}
            placeholder="Why is this being rejected?"
          />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setRejecting(null)} className="rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface">
              Cancel
            </button>
            <button
              type="button"
              disabled={pendingId !== null || !rejectComment.trim()}
              onClick={() => void reject()}
              className="rounded-control bg-danger px-4 py-2 text-sm font-bold text-white transition hover:bg-[#8E1B22] disabled:opacity-55"
            >
              {pendingId !== null ? 'Working…' : 'Reject request'}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}

/* ── Review & appoint modal (the new approval workflow) ───────────── */
function ReviewAndApproveModal({
  ticket,
  onClose,
  onDecided,
}: {
  ticket: TicketView
  onClose: () => void
  onDecided: (message: string) => Promise<void> | void
}) {
  const { toast } = useToast()
  const [agentId, setAgentId] = useState('')
  const [acting, setActing] = useState(false)
  const detail = useApi(`ticket:${ticket.id}`, () => ticketsApi.get(ticket.id))
  const teamMembers = useApi(`team-members:${ticket.team}`, () => teamsApi.members(ticket.team))

  // Only active agents / leads on this team can take the ticket.
  const candidates = useMemo(
    () => (teamMembers.data ?? []).filter((member) => member.role !== 'EMPLOYEE'),
    [teamMembers.data],
  )
  async function approveAndAppoint() {
    setActing(true)
    try {
      await ticketsApi.action(ticket.id, 'approve', { agentId: agentId || undefined })
      const appointed = candidates.find((member) => member._id === agentId)
      await onDecided(
        appointed
          ? `Approved and appointed to ${appointed.name}`
          : 'Approved — routed to the team queue / default assignee',
      )
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not approve the ticket.', 'error')
      setActing(false)
    }
  }

  return (
    <Modal open onClose={() => !acting && onClose()} title={`Review ${ticket.number}`}>
      <div className="grid gap-4">
        {/* What you're approving */}
        <div className="rounded-card border border-line-soft bg-surface/50 p-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
          <h3 className="mt-2 text-base font-extrabold text-ink">{ticket.title}</h3>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{ticket.description}</p>
          <p className="mt-3 text-xs font-medium text-ink-faint">
            Requester <strong className="font-bold text-ink-soft">{ticket.requesterName ?? ticket.requester}</strong>
            {detail.data?.category ? <> · Category <strong className="font-bold text-ink-soft">{String(detail.data.category).replaceAll('_', ' ')}</strong></> : null}
            {detail.data?.peopleAffected ? <> · Affects <strong className="font-bold text-ink-soft">{String(detail.data.peopleAffected).replaceAll('_', ' ')}</strong></> : null}
          </p>
        </div>

        {/* Appoint step */}
        <div>
          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink-soft">
            <UserCheck size={14} /> Appoint to (optional — otherwise the team's default assignee picks it up)
          </p>
          <select className={inputClass} value={agentId} onChange={(event) => setAgentId(event.target.value)} disabled={teamMembers.isLoading}>
            <option value="">
              Auto-assign (team's default assignee or first available agent)
            </option>
            {candidates.map((member) => (
              <option key={member._id} value={member._id}>
                {member.name} — {member.role.replaceAll('_', ' ')}
              </option>
            ))}
            {candidates.length === 0 && (
              <option value="" disabled>Team has no active agents yet</option>
            )}
          </select>
          {teamMembers.error && <p className="mt-1.5 text-xs font-bold text-danger">Could not load the team roster — you can still approve without appointing.</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
          <button type="button" className="rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface" onClick={onClose} disabled={acting}>
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-control bg-brand px-4 py-2 text-sm font-bold text-white shadow-[0_8px_18px_-8px_rgba(109,40,217,.7)] transition hover:bg-brand-hover disabled:opacity-55"
            disabled={acting}
            onClick={() => void approveAndAppoint()}
          >
            <ShieldCheck size={15} />
            {acting ? 'Approving…' : agentId ? 'Approve & appoint' : 'Approve'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

function createdAtMs(ticket: { createdAt?: string }): number {
  const value = Date.parse(ticket.createdAt ?? '')
  return Number.isNaN(value) ? Date.now() : value
}

function formatAge(ms: number): string {
  const hours = Math.floor(ms / 3_600_000)
  if (hours < 1) return `${Math.max(1, Math.floor(ms / 60_000))}m`
  if (hours < 24) return `${hours}h`
  return `${Math.floor(hours / 24)}d`
}
