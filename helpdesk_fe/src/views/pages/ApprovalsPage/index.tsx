import { useState } from 'react'
import { Link } from 'react-router-dom'
import { approvalsApi } from '../../../api/approvalsApi'
import { ticketsApi } from '../../../api/ticketsApi'
import { useApi } from '../../../hooks/useApi'
import { useToast } from '../../../components/ui/kit'
import { EmptyState, Skeleton } from '../../../components/ui/kit'
import { ErrorState } from '../../../components/ui/ErrorState'
import { PageHeader } from '../../../components/ui/PageHeader'
import { StatusBadge } from '../../../components/ticket/StatusBadge'
import { PriorityBadge } from '../../../components/ticket/PriorityBadge'

export function ApprovalsPage() {
  const { data, error, isLoading, mutate } = useApi('approvals', approvalsApi.list)
  const { toast } = useToast()
  const [rejectId, setRejectId] = useState<string | null>(null)
  const [rejectComment, setRejectComment] = useState('')
  const [pendingId, setPendingId] = useState<string | null>(null)

  async function approve(id: string) {
    setPendingId(id)
    try {
      await ticketsApi.action(id, 'approve')
      toast('Request approved — SLA clock started', 'success')
      await mutate()
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : 'Approval failed', 'error')
    } finally {
      setPendingId(null)
    }
  }

  async function reject() {
    const ticketId = rejectId
    if (!ticketId || !rejectComment.trim()) return
    setPendingId(ticketId)
    try {
      await ticketsApi.action(ticketId, 'reject', { comment: rejectComment.trim() })
      toast('Request rejected', 'success')
      setRejectId(null)
      setRejectComment('')
      await mutate()
    } catch (requestError) {
      toast(requestError instanceof Error ? requestError.message : 'Rejection failed', 'error')
      setPendingId(null)
    }
  }

  return (
    <section className="mx-auto max-w-[1280px] px-4 py-7 md:px-8">
      <PageHeader
        title="Approvals"
        description="Requests routed to you, sorted by how long they have waited."
        actions={
          <Link to="/team-queue" className="inline-flex items-center rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface">
            Team queue
          </Link>
        }
      />

      <div className="mb-5 flex items-center gap-3 rounded-card border border-[#F5C98A]/40 bg-warn-soft px-4 py-3 text-sm text-warn">
        <strong className="font-extrabold">{data?.length ?? 0} awaiting review.</strong>
        Approval starts the SLA clock; rejection ends the request.
      </div>

      {isLoading && <Skeleton rows={4} height="h-28" />}
      {error && <ErrorState message="Could not load approvals." />}
      {!isLoading && !error && !data?.length && (
        <EmptyState title="Inbox is clear" message="No approvals are pending for you." />
      )}

      {data?.length ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.map((ticket) => {
            const pending = pendingId === ticket.id
            return (
              <article key={ticket.id} className="flex flex-col justify-between rounded-card border border-line bg-card p-5 shadow-sm">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold tabular-nums text-brand">{ticket.number}</span>
                        <StatusBadge status={ticket.status} />
                      </div>
                      <h2 className="mt-1.5 text-base font-extrabold text-ink">{ticket.title}</h2>
                    </div>
                    <PriorityBadge priority={ticket.priority} />
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">{ticket.description}</p>
                  <p className="mt-3 text-xs font-medium text-ink-faint">
                    Requester {ticket.requester} · created {new Date(ticket.createdAt ?? Date.now()).toLocaleDateString()}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
                  <Link to={`/tickets/${ticket.id}`} className="mr-auto text-sm font-bold text-brand hover:text-brand-hover">
                    Review details
                  </Link>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setRejectId(ticket.id)
                      setRejectComment('')
                    }}
                    className="inline-flex items-center rounded-control border border-[#F3C2C5] bg-danger-soft px-3.5 py-2 text-sm font-bold text-danger transition hover:bg-[#F9DDE0] disabled:opacity-55"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => void approve(ticket.id)}
                    className="inline-flex items-center rounded-control bg-brand px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-hover disabled:opacity-55"
                  >
                    {pending ? 'Saving…' : 'Approve'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      ) : null}

      {/* Reject dialog — the required comment composer (edge case A1). */}
      {rejectId && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-label={`Reject ${rejectId}`}>
          <div className="fixed inset-0 bg-[#15132B]/45 backdrop-blur-[2px]" onClick={() => setRejectId(null)} aria-hidden />
          <div className="relative w-full max-w-md rounded-card border border-line bg-card p-5 shadow-2xl">
            <h2 className="text-base font-extrabold text-ink">Reject request</h2>
            <p className="mt-1.5 text-xs text-ink-soft">A comment is required and the employee will see it. The ticket ends as Rejected.</p>
            <textarea
              className="mt-3 min-h-[96px] w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
              value={rejectComment}
              onChange={(event) => setRejectComment(event.target.value)}
              placeholder="Why is this being rejected?"
              required
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setRejectId(null)} className="rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface">
                Cancel
              </button>
              <button
                type="button"
                disabled={pendingId !== null || !rejectComment.trim()}
                onClick={() => void reject()}
                className="rounded-control bg-danger px-4 py-2 text-sm font-bold text-white transition hover:bg-[#8E1B22] disabled:opacity-55"
              >
                {pendingId !== null ? 'Working…' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
