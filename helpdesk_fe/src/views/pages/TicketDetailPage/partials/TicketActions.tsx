import { useState, type FormEvent } from 'react'
import { getAvailableActions, TicketStatus, type TicketAction } from '@helpdesk/shared'
import { ticketsApi } from '../../../../api/ticketsApi'
import type { TicketView } from '../../../../api/types'
import { useAuth } from '../../../../hooks/useAuth'
import { ConfirmDialog, useToast } from '../../../../components/ui/kit'
import { teamsApi } from '../../../../api/teamsApi'
import { useApi } from '../../../../hooks/useApi'
import { categoriesApi } from '../../../../api/categoriesApi'

// Conversation actions live in TicketConversation; close & reopen live in the
// dedicated rating card, so only the "side" actions render here.
const excludedActions: TicketAction[] = ['ask', 'answer', 'update', 'reply', 'note', 'close', 'reopen', 'rate']

const actionMeta: Record<
  Exclude<TicketAction, 'ask' | 'answer' | 'update' | 'reply' | 'note' | 'close' | 'reopen' | 'rate'>,
  { label: string; danger?: boolean; confirm?: string }
> = {
  approve: { label: 'Approve request', confirm: 'Approving starts the SLA clock and notifies the employee.' },
  reject: { label: 'Reject request', danger: true, confirm: 'Rejecting ends the ticket. The employee will see your comment.' },
  take: { label: 'Take ticket' },
  assign: { label: 'Assign to agent' },
  start: { label: 'Start work' },
  hold: { label: 'Put on hold' },
  resume: { label: 'Resume work' },
  resolve: { label: 'Resolve ticket' },
  changePriority: { label: 'Change priority' },
  changeCategory: { label: 'Change category' },
  cancel: { label: 'Cancel request', danger: true, confirm: 'Cancelling withdraws the request. This cannot be undone.' },
  override: { label: 'Admin override', danger: true, confirm: 'An admin override is recorded in the audit log.' },
}

type SideAction = keyof typeof actionMeta
const formActions: SideAction[] = ['approve', 'reject', 'assign', 'hold', 'resolve', 'cancel', 'changePriority', 'changeCategory', 'override']
const confirmable: SideAction[] = ['cancel', 'reject', 'override']

export function TicketActions({ ticket, refresh }: { ticket: TicketView; refresh: () => Promise<unknown> }) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [action, setAction] = useState<SideAction | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pendingBody, setPendingBody] = useState<Record<string, unknown>>({})
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const members = useApi(action === 'assign' ? `team-members:${ticket.team}` : null, () => teamsApi.members(ticket.team))
  const categories = useApi(action === 'changeCategory' ? 'ticket-categories' : null, categoriesApi.list)

  if (!user) return null
  const available = getAvailableActions(
    {
      requesterId: ticket.requester,
      teamId: ticket.team,
      assigneeId: ticket.assignee,
      approverId: ticket.approver,
      status: ticket.status,
      resolutionAt: ticket.resolution?.at,
    },
    { id: user.id, role: user.role, teamId: user.teamId },
  ).filter((item): item is SideAction => !excludedActions.includes(item))

  if (!available.length && !message && !error && !confirmOpen) return null

  async function run(target: SideAction, body?: Record<string, unknown>) {
    setError('')
    setMessage('')
    setIsSubmitting(true)
    try {
      if (target === 'changePriority') await ticketsApi.update(ticket.id, { priority: body?.priority, reason: body?.reason })
      else if (target === 'changeCategory') await ticketsApi.update(ticket.id, { categoryId: body?.categoryId, reason: body?.reason })
      else await ticketsApi.action(ticket.id, target, body)
      toast(`${actionMeta[target].label} completed`, 'success')
      setAction(null)
      await refresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Action failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!action) return
    const form = new FormData(event.currentTarget)
    const body: Record<string, unknown> = {}
    for (const [key, value] of form.entries()) body[key] = value
    if (confirmable.includes(action)) {
      setConfirmOpen(true)
      setPendingBody(body)
      setConfirmOpen(true)
      return
    }
    void run(action, body)
  }

  const needsForm = action && formActions.includes(action)
  const activeMeta = action ? actionMeta[action] : null

  return (
    <>
      <section className="rounded-card border border-line bg-card p-5 shadow-sm">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-ink-faint">Actions</h2>

        {available.length > 0 && (
          <div className="mt-3 grid gap-2">
            {available.map((item) => {
              const meta = actionMeta[item]
              const selected = action === item
              return (
                <button
                  key={item}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    setMessage('')
                    setError('')
                    if (formActions.includes(item)) {
                      setAction(selected ? null : item)
                    } else {
                      void run(item)
                    }
                  }}
                  className={
                    meta.danger
                      ? `inline-flex w-full items-center justify-between rounded-control border border-[#F3C2C5] bg-danger-soft px-4 py-2.5 text-sm font-bold text-danger transition hover:bg-[#F9DDE0] ${selected ? 'ring-2 ring-danger/40' : ''} disabled:opacity-55`
                      : `inline-flex w-full items-center justify-between rounded-control border px-4 py-2.5 text-sm font-bold transition ${
                          selected ? 'border-brand bg-brand-soft text-brand ring-2 ring-brand/25' : 'border-line-strong bg-card text-ink hover:bg-surface'
                        } disabled:opacity-55`
                  }
                >
                  {meta.label}
                  <span aria-hidden className="text-xs opacity-60">›</span>
                </button>
              )
            })}
          </div>
        )}

        {needsForm && activeMeta && (
          <form className="mt-4 grid gap-3 border-t border-line pt-4" onSubmit={submit}>
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm font-bold text-ink">{activeMeta.label}</strong>
              <button type="button" className="text-xs font-bold text-ink-soft hover:text-ink" onClick={() => setAction(null)}>
                Cancel
              </button>
            </div>
            {renderFields(action)}
            <div className="flex justify-end gap-2">
              <button type="button" className="rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm font-bold text-ink transition hover:bg-surface" onClick={() => setAction(null)}>
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className={`inline-flex items-center rounded-control px-3.5 py-2 text-sm font-bold text-white transition disabled:opacity-55 ${
                  activeMeta.danger ? 'bg-danger hover:bg-[#8E1B22]' : 'bg-brand hover:bg-brand-hover'
                }`}
              >
                {isSubmitting ? 'Saving…' : confirmable.includes(action!) ? 'Review' : 'Confirm'}
              </button>
            </div>
          </form>
        )}

        {message && <p className="mt-3 text-xs font-bold text-success" role="status">{message}</p>}
        {error && <p className="mt-3 text-xs font-bold text-danger" role="alert">{error}</p>}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title={action ? actionMeta[action].label : 'Confirm'}
        message={action ? actionMeta[action].confirm ?? 'Are you sure?' : ''}
        confirmLabel={action === 'cancel' ? 'Cancel request' : action === 'reject' ? 'Reject' : 'Override'}
        danger
        busy={isSubmitting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
          const body = pendingBody
          setPendingBody({})
          void run(action!, body)
        }}
      />
    </>
  )

  function renderFields(side: SideAction) {
    const field = 'min-h-11 w-full rounded-control border border-line-strong bg-card px-3.5 py-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15'
    const label = 'grid gap-1.5 text-xs font-bold text-ink'
    switch (side) {
      case 'approve':
        return <label className={label}><span>Comment (optional)</span><textarea className={`${field} min-h-[84px]`} name="comment" rows={3} /></label>
      case 'assign':
        return (
          <label className={label}>
            <span>Agent</span>
            <select className={field} name="agentId" required>
              <option value="">Select an agent</option>
              {members.data?.map((member) => <option key={member._id} value={member._id}>{member.name}</option>)}
            </select>
          </label>
        )
      case 'reject':
        return <label className={label}><span>Rejection comment (required)</span><textarea className={`${field} min-h-[84px]`} name="comment" rows={3} required /></label>
      case 'hold':
        return <label className={label}><span>Hold reason</span><textarea className={`${field} min-h-[84px]`} name="reason" rows={3} required /></label>
      case 'changePriority':
        return (
          <>
            <label className={label}>
              <span>Priority</span>
              <select className={field} name="priority" required>
                {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => <option key={p} value={p}>{p === 'URGENT' ? 'Critical' : p}</option>)}
              </select>
            </label>
            <label className={label}><span>Reason</span><textarea className={`${field} min-h-[72px]`} name="reason" rows={2} required /></label>
          </>
        )
      case 'changeCategory':
        return (
          <>
            <label className={label}>
              <span>Category</span>
              <select className={field} name="categoryId" required>
                <option value="">Select a category</option>
                {categories.data?.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
              </select>
            </label>
            <label className={label}><span>Reason</span><textarea className={`${field} min-h-[72px]`} name="reason" rows={2} required /></label>
          </>
        )
      case 'resolve':
        return (
          <>
            <label className={label}>
              <span>Resolution reason</span>
              <select className={field} name="reason" required>
                <option value="FIXED">Fixed</option>
                <option value="WORKAROUND">Workaround</option>
                <option value="INFORMATION_PROVIDED">Information provided</option>
                <option value="DUPLICATE">Duplicate</option>
                <option value="NOT_REPRODUCIBLE">Not reproducible</option>
              </select>
            </label>
            <label className={label}><span>Resolution note</span><textarea className={`${field} min-h-[84px]`} name="note" rows={3} required /></label>
          </>
        )
      case 'cancel':
        return <label className={label}><span>Reason</span><textarea className={`${field} min-h-[84px]`} name="reason" rows={3} required /></label>
      case 'override':
        return (
          <>
            <label className={label}>
              <span>Target status</span>
              <select className={field} name="status" required>
                {Object.values(TicketStatus)
                  .filter((status) => status !== TicketStatus.NEW)
                  .map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
              </select>
            </label>
            <label className={label}><span>Audit reason</span><textarea className={`${field} min-h-[72px]`} name="reason" rows={2} required /></label>
          </>
        )
      default:
        return null
    }
  }
}
