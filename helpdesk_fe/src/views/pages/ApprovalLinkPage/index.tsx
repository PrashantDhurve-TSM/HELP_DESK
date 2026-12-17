import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Check, X, ShieldCheck } from 'lucide-react'
import { approvalsApi } from '../../../api/approvalsApi'
import { useApi } from '../../../hooks/useApi'
import { useToast } from '../../../components/ui/kit'
import { StatusBadge } from '../../../components/ticket/StatusBadge'
import { PriorityBadge } from '../../../components/ticket/PriorityBadge'
import { primaryButtonClass, dangerButtonClass, secondaryButtonClass } from '../../../components/ui/styles'
import { useAuth } from '../../../hooks/useAuth'

// Q5: the signed single-use approval link renders here — no login required.
// The token is 15-minute-TTL and burned on the first decision.
export function ApprovalLinkPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const { user } = useAuth()
  const { toast } = useToast()
  const { data: info, error, isLoading } = useApi(token ? `approval-link:${token}` : null, () =>
    approvalsApi.linkInfo(token),
  )
  const [deciding, setDeciding] = useState<null | 'approve' | 'reject'>(null)
  const [comment, setComment] = useState('')

  const result = useMemo(() => (info ? info : null), [info])

  async function decide(action: 'approve' | 'reject') {
    if (!token) return
    setDeciding(action)
    try {
      await approvalsApi.linkDecide(token, action, action === 'reject' ? comment.trim() || undefined : comment.trim() || undefined)
      toast(action === 'approve' ? 'Approved — the SLA clock started' : 'Rejected', 'success')
      // Burn the page state so the link can't be replayed visually.
      setDeciding(null)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not complete this approval.', 'error')
      setDeciding(null)
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[#F6F6FB] px-4">
      <section className="w-full max-w-md rounded-card border border-line bg-card p-6 shadow-[0_24px_60px_-24px_rgba(26,23,48,.35)]">
        <div className="mb-4 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-[12px] bg-linear-to-br from-[#3B1585] to-[#6D28D9] text-white">
            <ShieldCheck size={20} />
          </span>
          <div>
            <h1 className="text-lg font-extrabold text-ink">Approval link</h1>
            <p className="text-xs font-semibold text-ink-soft">Single-use · expires 15 minutes after it was sent</p>
          </div>
        </div>

        {!token && (
          <p className="rounded-control border border-[#F3C2C5] bg-danger-soft px-3.5 py-3 text-sm font-semibold text-danger">
            No token found in the link.
          </p>
        )}
        {token && isLoading && <p className="text-sm text-ink-soft">Checking the link…</p>}
        {token && error && !result && (
          <p className="rounded-control border border-[#F3C2C5] bg-danger-soft px-3.5 py-3 text-sm font-semibold text-danger">
            Could not read the link. It may have expired — ask your team for a fresh one.
          </p>
        )}

        {result && !result.usable && (
          <div className="grid gap-3">
            <p className="rounded-control border border-line bg-surface px-3.5 py-3 text-sm font-semibold text-ink-soft">
              {result.reason ?? 'This link can no longer be used.'}
            </p>
            {result.ticket && (
              <Link to={`/tickets/${result.ticket.id}`} className={`${secondaryButtonClass} w-full`}>
                Open ticket {result.ticket.number}
              </Link>
            )}
          </div>
        )}

        {result?.usable && result.ticket && (
          <div className="grid gap-4">
            <div className="rounded-card border border-line-soft bg-surface/60 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold tabular-nums text-brand">{result.ticket.number}</span>
                <StatusBadge status={result.ticket.status as never} />
                <PriorityBadge priority={result.ticket.priority as never} />
              </div>
              <h2 className="mt-2 text-base font-extrabold text-ink">{result.ticket.title}</h2>
              <p className="mt-1 text-xs text-ink-soft">
                {user ? `You are acting as ${user.name}.` : 'You are opening this link from a device where you are not signed in — approving or rejecting requires the link holder to be the assigned approver or an admin.'}
              </p>
            </div>

            <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
              Comment {deciding === 'reject' ? '(required for rejection)' : '(optional)'}
              <textarea
                className="min-h-[80px] w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
                placeholder="Add context for the requester…"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
            </label>

            <div className="flex gap-2">
              <button className={`${dangerButtonClass} flex-1`} type="button" disabled={deciding !== null || !comment.trim()} onClick={() => void decide('reject')}>
                <X size={16} /> {deciding === 'reject' ? 'Rejecting…' : 'Reject'}
              </button>
              <button className={`${primaryButtonClass} flex-1`} type="button" disabled={deciding !== null} onClick={() => void decide('approve')}>
                <Check size={16} /> {deciding === 'approve' ? 'Approving…' : 'Approve'}
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
