import { useEffect, useState, type FormEvent } from 'react'
import { Role, type Role as RoleT } from '@helpdesk/shared'
import { ChevronLeft, ChevronRight, Search, UserCog, UserPlus, X } from 'lucide-react'
import { usersApi, type UserQuery } from '../../../api/usersApi'
import { teamsApi } from '../../../api/teamsApi'
import { useApi } from '../../../hooks/useApi'
import { useToast, Modal, ConfirmDialog, Badge } from '../../../components/ui/kit'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import {
  cardClass,
  inputClass,
  pageClass,
  primaryButtonClass,
  secondaryButtonClass,
} from '../../../components/ui/styles'
import { roleSwatches } from '../../../constants/designSystem'
import type { UserView } from '../../../api/types'

const PAGE_SIZE = 10

export function UsersPage() {
  const { toast } = useToast()
  const [query, setQuery] = useState<UserQuery>({ page: 1, limit: PAGE_SIZE })
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<UserView | null>(null)
  const [toggling, setToggling] = useState<UserView | null>(null)

  // Debrief search keystrokes so the list query doesn't fire per character.
  const [searchInput, setSearchInput] = useState('')
  useEffect(() => {
    const handle = window.setTimeout(() => {
      setQuery((current) => ({ ...current, page: 1, search: searchInput.trim() || undefined }))
    }, 250)
    return () => window.clearTimeout(handle)
  }, [searchInput])

  const { data, error, isLoading, mutate } = useApi(
    `users:${JSON.stringify(query)}`,
    () => usersApi.list(query),
  )
  const teams = useApi('teams-active', teamsApi.list)

  const activeFilters = Boolean(query.search || query.role || typeof query.isActive === 'boolean')

  function setFilter(patch: Partial<UserQuery>) {
    setQuery((current) => ({ ...current, page: 1, ...patch, search: patch.search ?? undefined }))
  }

  async function setStatus(user: UserView, isActive: boolean) {
    setToggling(user)
    try {
      await usersApi.setActive(user._id, isActive)
      toast(isActive ? `${user.name} reactivated` : `${user.name} deactivated`, 'success')
      await mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update user status.', 'error')
    } finally {
      setToggling(null)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="Users"
        description="Everyone who can sign in to the portal — roles, teams and status."
        actions={
          <button className={primaryButtonClass} type="button" onClick={() => setCreating(true)}>
            <UserPlus size={16} /> New user
          </button>
        }
      />

      {/* Filter bar */}
      <div className={`${cardClass} mb-5 grid gap-3 p-4 sm:grid-cols-[minmax(0,1.4fr)_1fr_1fr_auto]`}>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8B91A7]" />
          <input
            className={`${inputClass} pl-10`}
            placeholder="Search name, email or department…"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
          />
        </div>
        <select
          className={inputClass}
          value={query.role ?? ''}
          onChange={(event) => setFilter({ role: (event.target.value || undefined) as RoleT | undefined })}
        >
          <option value="">All roles</option>
          {Object.values(Role)
            .filter((role) => role !== Role.SYSTEM)
            .map((role) => (
              <option key={role} value={role}>
                {role.replaceAll('_', ' ')}
              </option>
            ))}
        </select>
        <select
          className={inputClass}
          value={typeof query.isActive === 'boolean' ? String(query.isActive) : ''}
          onChange={(event) => setFilter({ isActive: event.target.value === '' ? undefined : event.target.value === 'true' })}
        >
          <option value="">Any status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        {activeFilters ? (
          <button
            className={`${secondaryButtonClass} whitespace-nowrap`}
            type="button"
            onClick={() => {
              setSearchInput('')
              setFilter({})
            }}
          >
            <X size={14} /> Clear
          </button>
        ) : null}
      </div>

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load users." />}
      {!isLoading && !error && !data?.items.length && (
        <EmptyState
          title="No users found"
          message={activeFilters ? 'Try clearing the filters above.' : 'Create the first user to get started.'}
        />
      )}

      {data?.items.length ? (
        <div className="overflow-x-auto rounded-card border border-line bg-card shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)]">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                {['User', 'Role', 'Team', 'Status', 'Actions'].map((heading) => (
                  <th
                    key={heading}
                    className="border-b border-line bg-surface/60 px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-ink-soft"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {data.items.map((user) => {
                const swatch = roleSwatches[user.role] ?? roleSwatches.EMPLOYEE
                return (
                  <tr key={user._id} className="transition hover:bg-brand-soft-2/50">
                    <td className="border-b border-line-soft px-5 py-3.5 align-middle">
                      <div className="flex items-center gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-linear-to-br from-[#F3EEFF] to-[#DDD6FE] text-xs font-extrabold text-[#5B21B6] ring-2 ring-[#6D28D9]/30">
                          {(user.name ?? 'U')
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((part) => part[0])
                            .join('')
                            .toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink">{user.name}</p>
                          <p className="truncate text-xs text-ink-soft">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="border-b border-line-soft px-5 py-3.5 align-middle">
                      <Badge swatch={swatch} label={user.role.replaceAll('_', ' ')} />
                    </td>
                    <td className="border-b border-line-soft px-5 py-3.5 text-sm text-ink-soft">
                      {teamName(user.team, teams.data)}
                    </td>
                    <td className="border-b border-line-soft px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                          user.isActive ? 'bg-success-soft text-success' : 'bg-muted-soft text-muted'
                        }`}
                      >
                        <span className={`size-1.5 rounded-full ${user.isActive ? 'bg-[#16A34A]' : 'bg-[#8A93AD]'}`} />
                        {user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="border-b border-line-soft px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          className="inline-flex items-center gap-1.5 rounded-control border border-line-strong bg-card px-2.5 py-1.5 text-xs font-bold text-ink transition hover:bg-surface"
                          type="button"
                          onClick={() => setEditing(user)}
                        >
                          <UserCog size={13} /> Edit
                        </button>
                        <button
                          className={`inline-flex items-center gap-1.5 rounded-control px-2.5 py-1.5 text-xs font-bold transition ${
                            user.isActive
                              ? 'border border-[#F3C2C5] bg-danger-soft text-danger hover:bg-[#F9DDE0]'
                              : 'border border-[#BFE5CB] bg-success-soft text-success hover:bg-[#D6EFD9]'
                          }`}
                          type="button"
                          disabled={Boolean(toggling)}
                          onClick={() => void setStatus(user, !user.isActive)}
                        >
                          {user.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {/* Pagination */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3.5">
            <span className="text-xs font-semibold text-ink-faint">
              Showing <span className="tabular-nums text-ink">{Math.max(0, (query.page ?? 1) - 1) * (query.limit ?? PAGE_SIZE) + 1}–{Math.min(data.meta.total, (query.page ?? 1) * (query.limit ?? PAGE_SIZE))}</span> of{' '}
              <span className="tabular-nums text-ink">{data.meta.total}</span> user{data.meta.total === 1 ? '' : 's'}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={(query.page ?? 1) <= 1}
                onClick={() => setQuery((current) => ({ ...current, page: Math.max(1, (current.page ?? 1) - 1) }))}
                className="grid size-8 place-items-center rounded-control border border-line-strong bg-card text-ink transition hover:bg-surface disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={15} />
              </button>
              {(() => {
                const totalPages = Math.max(1, Math.ceil(data.meta.total / (query.limit ?? PAGE_SIZE)))
                const current = query.page ?? 1
                const windowSize = 2
                const start = Math.max(1, current - windowSize)
                const end = Math.min(totalPages, current + windowSize)
                const items: (number | 'gap')[] = []
                if (start > 1) {
                  items.push(1)
                  if (start > 2) items.push('gap')
                }
                for (let page = start; page <= end; page += 1) items.push(page)
                if (end < totalPages) {
                  if (end < totalPages - 1) items.push('gap')
                  items.push(totalPages)
                }
                return items.map((page, index) =>
                  page === 'gap' ? (
                    <span key={`gap-${index}`} className="px-1 text-xs font-bold text-ink-faint">…</span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setQuery((current) => ({ ...current, page }))}
                      className={`grid size-8 place-items-center rounded-control text-sm font-bold tabular-nums transition ${
                        page === current
                          ? 'bg-brand text-white shadow-[0_6px_14px_-6px_rgba(109,40,217,.8)]'
                          : 'border border-line-strong bg-card text-ink hover:bg-surface'
                      }`}
                    >
                      {page}
                    </button>
                  ),
                )
              })()}
              <button
                type="button"
                disabled={(query.page ?? 1) * (query.limit ?? PAGE_SIZE) >= data.meta.total}
                onClick={() =>
                  setQuery((current) => ({
                    ...current,
                    page: Math.min(Math.max(1, Math.ceil(data.meta.total / (query.limit ?? PAGE_SIZE))), (current.page ?? 1) + 1),
                  }))
                }
                className="grid size-8 place-items-center rounded-control border border-line-strong bg-card text-ink transition hover:bg-surface disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {creating && (
        <UserModal
          title="Create user"
          onClose={() => setCreating(false)}
          onSaved={async (message) => {
            setCreating(false)
            toast(message, 'success')
            await mutate()
          }}
        />
      )}
      {editing && (
        <UserModal
          user={editing}
          title={`Edit ${editing.name}`}
          onClose={() => setEditing(null)}
          onSaved={async (message) => {
            setEditing(null)
            toast(message, 'success')
            await mutate()
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(toggling)}
        title={toggling?.isActive ? `Deactivate ${toggling?.name}?` : `Reactivate ${toggling?.name}?`}
        message={
          toggling?.isActive
            ? 'Their open tickets return to the team queue and they stop receiving notifications. You can reactivate them anytime.'
            : 'They will be able to sign in again and keep their role and team.'
        }
        confirmLabel={toggling?.isActive ? 'Deactivate' : 'Reactivate'}
        danger={Boolean(toggling?.isActive)}
        onConfirm={() => toggling && void setStatus(toggling, !toggling.isActive)}
        onCancel={() => setToggling(null)}
      />
    </section>
  )
}

function teamName(teamId?: string, teams?: { _id: string; name: string }[]): string {
  if (!teamId || !teams) return '—'
  return teams.find((team) => team._id === teamId)?.name ?? '—'
}

/* ── Create / edit modal (one form, both jobs) ────────────────────── */
function UserModal({
  title,
  user,
  onClose,
  onSaved,
}: {
  title: string
  user?: UserView
  onClose: () => void
  onSaved: (message: string) => Promise<void> | void
}) {
  const { toast } = useToast()
  const teams = useApi('teams-active', teamsApi.list)
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [role, setRole] = useState<RoleT>(user?.role ?? Role.EMPLOYEE)
  const [team, setTeam] = useState(user?.team ?? '')
  const [department, setDepartment] = useState(user?.department ?? '')
  const [office, setOffice] = useState(user?.office ?? '')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      if (user) {
        await usersApi.update(user._id, {
          name: name.trim(),
          role,
          teamId: team || undefined,
          department: department.trim() || undefined,
          office: office.trim() || undefined,
        })
        await onSaved(`User "${name.trim()}" updated`)
      } else {
        await usersApi.create({
          name: name.trim(),
          email: email.trim(),
          role,
          teamId: team || undefined,
          department: department.trim() || undefined,
          office: office.trim() || undefined,
        })
        await onSaved(`User "${name.trim()}" created`)
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save user.', 'error')
      setBusy(false)
    }
  }

  const field = inputClass
  return (
    <Modal open onClose={onClose} title={title}>
      <form className="grid gap-4" onSubmit={submit}>
        <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
          Full name
          <input className={field} value={name} onChange={(event) => setName(event.target.value)} required minLength={2} />
        </label>
        {!user && (
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Email
            <input className={field} type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </label>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Role
            <select className={field} value={role} onChange={(event) => setRole(event.target.value as RoleT)}>
              {Object.values(Role)
                .filter((r) => r !== Role.SYSTEM)
                .map((r) => (
                  <option key={r} value={r}>
                    {r.replaceAll('_', ' ')}
                  </option>
                ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Team
            <select className={field} value={team} onChange={(event) => setTeam(event.target.value)}>
              <option value="">— none —</option>
              {(teams.data ?? []).map((teamItem) => (
                <option key={teamItem._id} value={teamItem._id}>
                  {teamItem.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Department
            <input className={field} value={department} onChange={(event) => setDepartment(event.target.value)} />
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Office
            <input className={field} value={office} onChange={(event) => setOffice(event.target.value)} />
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
          <button className={secondaryButtonClass} type="button" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button className={primaryButtonClass} type="submit" disabled={busy}>
            {busy ? 'Saving…' : user ? 'Save changes' : 'Create user'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
