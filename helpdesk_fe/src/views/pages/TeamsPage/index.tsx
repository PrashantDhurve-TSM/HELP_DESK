import { useState, type FormEvent } from 'react'
import { Settings2, ShieldCheck, Users, UsersRound, X, UserPlus } from 'lucide-react'
import { teamsApi } from '../../../api/teamsApi'
import { usersApi } from '../../../api/usersApi'
import { useApi } from '../../../hooks/useApi'
import { useToast, Modal, ConfirmDialog, Skeleton } from '../../../components/ui/kit'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { cardClass, inputClass, pageClass, primaryButtonClass, secondaryButtonClass } from '../../../components/ui/styles'
import type { TeamView, UserView } from '../../../api/types'

export function TeamsPage() {
  const { toast } = useToast()
  const { data: teams, error, isLoading, mutate } = useApi('teams-all', teamsApi.listAll)
  const users = useApi('users-all', usersApi.list)
  const [editing, setEditing] = useState<TeamView | null>(null)
  const [deleting, setDeleting] = useState<TeamView | null>(null)
  const [creating, setCreating] = useState(false)

  const usersById = new Map((users.data?.items ?? []).map((user) => [user._id, user]))

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setCreating(true)
    try {
      await teamsApi.create({ name: form.get('name'), memberIds: [] })
      event.currentTarget.reset()
      toast('Team created', 'success')
      await mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not create team.', 'error')
    } finally {
      setCreating(false)
    }
  }

  async function toggleStatus(team: TeamView) {
    try {
      await teamsApi.setStatus(team._id, !team.isActive)
      toast(team.isActive ? 'Team parked — new tickets stop routing here' : 'Team reactivated', 'success')
      await mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update team.', 'error')
    }
  }

  async function remove() {
    if (!deleting) return
    try {
      await teamsApi.remove(deleting._id)
      toast(`Team "${deleting.name}" deleted`, 'success')
      setDeleting(null)
      await mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete team.', 'error')
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="Teams"
        description="Support teams: who leads, who picks up by default, and who is on the roster."
        actions={
          teams?.some((team) => !team.isActive) ? (
            <span className="rounded-full bg-warn-soft px-3 py-1 text-xs font-bold text-warn">
              {teams.filter((team) => !team.isActive).length} parked
            </span>
          ) : undefined
        }
      />

      <form className={`${cardClass} mb-5 grid gap-3`} onSubmit={createTeam}>
        <div className="flex items-center gap-2">
          <Settings2 size={18} className="text-brand" />
          <h2 className="text-base font-extrabold text-ink">New team</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <input className={inputClass} name="name" placeholder="Team name (e.g. IT Support)" required minLength={2} />
          <button className={primaryButtonClass} type="submit" disabled={creating}>
            {creating ? 'Creating…' : 'Create team'}
          </button>
        </div>
      </form>

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load teams." />}
      {!isLoading && !error && !teams?.length && <EmptyState title="No teams yet" message="Create the first team to route tickets to it." />}

      {teams?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {teams.map((team) => {
            const lead = usersById.get(team.lead ?? '')?.name ?? 'Unassigned'
            const assignee = usersById.get(team.defaultAssignee ?? '')?.name ?? '—'
            return (
              <article
                key={team._id}
                className={`grid content-start gap-3 rounded-card border p-5 shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)] transition duration-200 ${
                  team.isActive
                    ? 'border-line bg-card hover:-translate-y-0.5 hover:border-[#A78BFA]'
                    : 'border-line-soft bg-surface/60 opacity-80'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${team.isActive ? 'bg-brand-soft text-brand' : 'bg-muted-soft text-muted'}`}>
                    <UsersRound size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-extrabold text-ink">{team.name}</h3>
                    <p className="mt-0.5 flex items-center gap-1.5 text-xs font-bold text-ink-soft">
                      <Users size={13} /> {team.members.length} member{team.members.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                      team.isActive ? 'bg-success-soft text-success' : 'bg-muted-soft text-muted'
                    }`}
                  >
                    <span className={`size-1.5 rounded-full ${team.isActive ? 'bg-[#16A34A]' : 'bg-[#8A93AD]'}`} />
                    {team.isActive ? 'Active' : 'Parked'}
                  </span>
                </div>

                <dl className="grid gap-1.5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-soft">Lead (approves)</dt>
                    <dd className="flex items-center gap-1.5 font-bold text-ink">
                      <ShieldCheck size={14} className="text-brand" /> {lead}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-ink-soft">Default assignee</dt>
                    <dd className="font-bold text-ink">{assignee}</dd>
                  </div>
                </dl>

                <div className="mt-1 flex items-center gap-2 border-t border-line-soft pt-3">
                  <button className="inline-flex items-center gap-1.5 rounded-control border border-line-strong bg-card px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-surface" type="button" onClick={() => setEditing(team)}>
                    <Settings2 size={13} /> Manage
                  </button>
                  <button className={`inline-flex items-center gap-1.5 rounded-control px-3 py-1.5 text-xs font-bold transition ${team.isActive ? 'text-warn hover:bg-warn-soft' : 'text-success hover:bg-success-soft'}`} type="button" onClick={() => void toggleStatus(team)}>
                    {team.isActive ? 'Park team' : 'Reactivate'}
                  </button>
                  <button className="ml-auto text-xs font-bold text-danger transition hover:bg-danger-soft" type="button" onClick={() => setDeleting(team)}>
                    Delete
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      ) : null}

      {editing && (
        <TeamEditor team={editing} users={users.data?.items ?? []} onDone={async (message) => {
          setEditing(null)
          toast(message, 'success')
          await mutate()
        }} onClose={() => setEditing(null)} />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete team "${deleting?.name}"?`}
        message={
          deleting?.isActive
            ? 'This is the last step. A team with existing tickets cannot be deleted — park it instead, which keeps ticket history intact.'
            : 'Tickets that already reference this team block deletion; the request will fail with an explanation.'
        }
        confirmLabel="Delete team"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setDeleting(null)}
      />
    </section>
  )
}

// Per-team editor: lead + default-assignee pickers, roster management.
function TeamEditor({ team, users, onDone, onClose }: { team: TeamView; users: UserView[]; onDone: (message: string) => Promise<void> | void; onClose: () => void }) {
  const { toast } = useToast()
  const members = useApi(`team-members:${team._id}`, () => teamsApi.members(team._id))
  const [leadId, setLeadId] = useState(team.lead ?? '')
  const [assigneeId, setAssigneeId] = useState(team.defaultAssignee ?? '')
  const [webhookUrl, setWebhookUrl] = useState(team.webhookUrl ?? '')
  const [addingId, setAddingId] = useState('')
  const [busy, setBusy] = useState(false)
  const [name, setName] = useState(team.name)

  const activeUsers = users.filter((user) => user.isActive)
  const memberIdSet = new Set(members.data?.map((member) => member._id) ?? [])

  async function save() {
    setBusy(true)
    try {
      await teamsApi.update(team._id, {
        ...(name.trim() && name !== team.name ? { name: name.trim() } : {}),
        ...(leadId ? { leadId } : {}),
        ...(assigneeId ? { defaultAssigneeId: assigneeId } : {}),
        // Q8: empty string clears the team's channel back to the global webhook.
        webhookUrl: webhookUrl.trim(),
      })
      await onDone(`Team "${name.trim() || team.name}" saved`)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save team.', 'error')
      setBusy(false)
    }
  }

  async function addMember() {
    if (!addingId || memberIdSet.has(addingId)) return
    setBusy(true)
    try {
      await teamsApi.addMember(team._id, addingId)
      await members.mutate()
      setAddingId('')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not add member.', 'error')
    } finally {
      setBusy(false)
    }
  }

  async function removeMember(userId: string) {
    setBusy(true)
    try {
      await teamsApi.removeMember(team._id, userId)
      await members.mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not remove member.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const optionLabel = (userId?: string) => usersByIdName(userId, users)

  return (
    <Modal open onClose={onClose} title={`Manage ${team.name}`}>
      <div className="grid gap-4">
        <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
          Team name
          <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} minLength={2} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Team lead (approves requests)
            <select className={inputClass} value={leadId} onChange={(event) => setLeadId(event.target.value)}>
              <option value="">— none —</option>
              {activeUsers.map((user) => (
                <option key={user._id} value={user._id}>{user.name} ({user.role.replaceAll('_', ' ')})</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Default assignee (auto-picks-up on approval)
            <select className={inputClass} value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}>
              <option value="">— leave unassigned —</option>
              {activeUsers.map((user) => (
                <option key={user._id} value={user._id}>{user.name} ({user.role.replaceAll('_', ' ')})</option>
              ))}
            </select>
          </label>
        </div>
        <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
          Teams channel webhook (optional — leave blank to use the global channel)
          <input
            className={inputClass}
            placeholder="https://outlook.office.com/webhooks/…"
            value={webhookUrl}
            onChange={(event) => setWebhookUrl(event.target.value)}
          />
        </label>

        <div>
          <p className="mb-2 text-xs font-bold text-ink-soft">Roster ({members.data?.length ?? 0})</p>
          {members.isLoading && <Skeleton rows={2} height="h-8" />}
          {members.data?.length ? (
            <ul className="grid gap-1.5">
              {members.data.map((member) => (
                <li key={member._id} className="flex items-center justify-between gap-3 rounded-control border border-line-soft bg-surface/50 px-3 py-2 text-sm">
                  <span className="font-semibold text-ink">{member.name}</span>
                  <span className="flex items-center gap-2">
                    <span className="text-xs text-ink-faint">{member.role.replaceAll('_', ' ')}</span>
                    <button type="button" aria-label={`Remove ${member.name}`} className="text-danger transition hover:bg-danger-soft disabled:opacity-40" disabled={busy} onClick={() => void removeMember(member._id)}>
                      <X size={14} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          ) : !members.isLoading ? (
            <p className="text-xs text-ink-faint">No members yet.</p>
          ) : null}
          <div className="mt-2 flex gap-2">
            <select className={inputClass} value={addingId} onChange={(event) => setAddingId(event.target.value)} aria-label="Add member">
              <option value="">Add a member…</option>
              {activeUsers
                .filter((user) => !memberIdSet.has(user._id))
                .map((user) => (
                  <option key={user._id} value={user._id}>{user.name}</option>
                ))}
            </select>
            <button className={secondaryButtonClass} type="button" disabled={!addingId || busy} onClick={() => void addMember()}>
              <UserPlus size={15} /> Add
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
          <button className={secondaryButtonClass} type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className={primaryButtonClass} type="button" onClick={() => void save()} disabled={busy}>
            {busy ? 'Saving…' : 'Save team'}
          </button>
        </div>
        <p className="sr-only">{optionLabel(leadId)}</p>
      </div>
    </Modal>
  )
}

function usersByIdName(id: string | undefined, users: UserView[]) {
  return (id && users.find((user) => user._id === id)?.name) ?? ''
}
