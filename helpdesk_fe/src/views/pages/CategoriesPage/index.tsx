import { useState, type FormEvent } from 'react'
import { Plus, Settings2, Tags, Trash2, X } from 'lucide-react'
import { categoriesApi } from '../../../api/categoriesApi'
import { teamsApi } from '../../../api/teamsApi'
import { useApi } from '../../../hooks/useApi'
import { useToast, Modal, ConfirmDialog } from '../../../components/ui/kit'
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
import type { CategoryView, TeamView } from '../../../api/types'

export function CategoriesPage() {
  const { toast } = useToast()
  const { data: categories, error, isLoading, mutate } = useApi('categories-all', categoriesApi.listAll)
  const teams = useApi('teams-active', teamsApi.list)
  const [editing, setEditing] = useState<CategoryView | null>(null)
  const [deleting, setDeleting] = useState<CategoryView | null>(null)
  const [creating, setCreating] = useState(false)

  const teamName = new Map((teams.data ?? []).map((team) => [team._id, team.name]))

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setCreating(true)
    try {
      await categoriesApi.create({
        name: form.get('name'),
        description: form.get('description')?.toString() || undefined,
        defaultTeam: form.get('defaultTeam'),
      })
      event.currentTarget.reset()
      toast('Category created', 'success')
      await mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not create category.', 'error')
    } finally {
      setCreating(false)
    }
  }

  async function toggleStatus(category: CategoryView) {
    try {
      await categoriesApi.setStatus(category._id, !category.isActive)
      toast(category.isActive ? 'Category parked — new requests stop routing here' : 'Category reactivated', 'success')
      await mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update category.', 'error')
    }
  }

  async function remove() {
    if (!deleting) return
    try {
      await categoriesApi.remove(deleting._id)
      toast(`Category "${deleting.name}" deleted`, 'success')
      setDeleting(null)
      await mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete category.', 'error')
      setDeleting(null)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="Categories"
        description="Ticket routing: each category carries a default team and its own intake questions."
        actions={
          categories?.some((category) => !category.isActive) ? (
            <span className="rounded-full bg-warn-soft px-3 py-1 text-xs font-bold text-warn">
              {categories.filter((category) => !category.isActive).length} parked
            </span>
          ) : undefined
        }
      />

      <form className={`${cardClass} mb-5 grid gap-3`} onSubmit={createCategory}>
        <div className="flex items-center gap-2">
          <Plus size={18} className="text-brand" />
          <h2 className="text-base font-extrabold text-ink">New category</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_220px_auto]">
          <input className={inputClass} name="name" placeholder="Name (e.g. Printing)" required minLength={2} />
          <input className={inputClass} name="description" placeholder="Description (optional)" />
          <select className={inputClass} name="defaultTeam" required>
            <option value="" disabled>Routes to team…</option>
            {(teams.data ?? []).map((team) => (
              <option key={team._id} value={team._id}>{team.name}</option>
            ))}
          </select>
          <button className={primaryButtonClass} type="submit" disabled={creating}>
            {creating ? 'Creating…' : 'Create'}
          </button>
        </div>
      </form>

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load categories." />}
      {!isLoading && !error && !categories?.length && <EmptyState title="No categories yet" message="Create one to start routing tickets." />}

      {categories?.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <article
              key={category._id}
              className={`grid content-start gap-3 rounded-card border p-5 shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)] transition duration-200 ${
                category.isActive
                  ? 'border-line bg-card hover:-translate-y-0.5 hover:border-[#A78BFA]'
                  : 'border-line-soft bg-surface/60 opacity-80'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${category.isActive ? 'bg-brand-soft text-brand' : 'bg-muted-soft text-muted'}`}>
                  <Tags size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-extrabold text-ink">{category.name}</h3>
                  <p className="mt-0.5 text-xs font-mono text-ink-faint">/{category.slug}</p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                    category.isActive ? 'bg-success-soft text-success' : 'bg-muted-soft text-muted'
                  }`}
                >
                  <span className={`size-1.5 rounded-full ${category.isActive ? 'bg-[#16A34A]' : 'bg-[#8A93AD]'}`} />
                  {category.isActive ? 'Active' : 'Parked'}
                </span>
              </div>

              <div className="grid gap-1.5 text-sm">
                {category.description && <p className="line-clamp-2 text-ink-soft">{category.description}</p>}
                <p className="text-xs font-bold text-ink-soft">
                  Routes to{' '}
                  <span className="text-brand">{teamName.get(category.defaultTeam) ?? 'unknown team'}</span>
                </p>
                <p className="text-xs text-ink-faint">{category.extraQuestions.length} intake question{category.extraQuestions.length === 1 ? '' : 's'}</p>
              </div>

              <div className="mt-1 flex items-center gap-2 border-t border-line-soft pt-3">
                <button className="inline-flex items-center gap-1.5 rounded-control border border-line-strong bg-card px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-surface" type="button" onClick={() => setEditing(category)}>
                  <Settings2 size={13} /> Manage
                </button>
                <button className={`text-xs font-bold transition ${category.isActive ? 'text-warn hover:bg-warn-soft' : 'text-success hover:bg-success-soft'}`} type="button" onClick={() => void toggleStatus(category)}>
                  {category.isActive ? 'Park' : 'Reactivate'}
                </button>
                <button className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-danger transition hover:bg-danger-soft" type="button" onClick={() => setDeleting(category)}>
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {editing && (
        <CategoryEditor
          category={editing}
          teams={teams.data ?? []}
          onDone={async (message) => {
            setEditing(null)
            toast(message, 'success')
            await mutate()
          }}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete category "${deleting?.name}"?`}
        message="Categories that already have tickets cannot be deleted — park them instead so ticket history keeps its routing."
        confirmLabel="Delete category"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setDeleting(null)}
      />
    </section>
  )
}

// Per-category editor: routing team + intake questions (add / remove rows).
function CategoryEditor({
  category,
  teams,
  onDone,
  onClose,
}: {
  category: CategoryView
  teams: TeamView[]
  onDone: (message: string) => Promise<void> | void
  onClose: () => void
}) {
  const { toast } = useToast()
  const [name, setName] = useState(category.name)
  const [description, setDescription] = useState(category.description ?? '')
  const [defaultTeam, setDefaultTeam] = useState(category.defaultTeam ?? '')
  const [questions, setQuestions] = useState(category.extraQuestions.map((item) => ({ ...item })))
  const [newKey, setNewKey] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [newRequired, setNewRequired] = useState(false)
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      await categoriesApi.update(category._id, {
        ...(name.trim() && name !== category.name ? { name: name.trim() } : {}),
        description,
        ...(defaultTeam ? { defaultTeam } : {}),
        extraQuestions: questions.filter((item) => item.label.trim()),
      })
      await onDone(`Category "${name.trim() || category.name}" saved`)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save category.', 'error')
      setBusy(false)
    }
  }

  function addQuestion() {
    if (!newKey.trim() || !newLabel.trim()) return
    setQuestions((current) => [
      ...current,
      { key: newKey.trim().toLowerCase().replaceAll(' ', '-'), label: newLabel.trim(), required: newRequired },
    ])
    setNewKey('')
    setNewLabel('')
    setNewRequired(false)
  }

  return (
    <Modal open onClose={onClose} title={`Manage ${category.name}`}>
      <div className="grid gap-4">
        <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
          Category name
          <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} minLength={2} />
        </label>
        <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
          Description
          <input className={inputClass} value={description} onChange={(event) => setDescription(event.target.value)} />
        </label>
        <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
          Routes to team
          <select className={inputClass} value={defaultTeam} onChange={(event) => setDefaultTeam(event.target.value)}>
            {(teams ?? []).map((team) => (
              <option key={team._id} value={team._id}>{team.name}</option>
            ))}
          </select>
        </label>

        <div>
          <p className="mb-2 text-xs font-bold text-ink-soft">Intake questions ({questions.length})</p>
          {questions.length ? (
            <ul className="grid gap-1.5">
              {questions.map((question, index) => (
                <li key={`${question.key}-${index}`} className="flex items-center gap-3 rounded-control border border-line-soft bg-surface/50 px-3 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate font-semibold text-ink">{question.label}</span>
                  <code className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">{question.key}</code>
                  {question.required && <span className="text-[10px] font-extrabold text-danger">required</span>}
                  <button
                    type="button"
                    aria-label={`Remove question ${question.label}`}
                    className="text-danger transition hover:bg-danger-soft disabled:opacity-40"
                    disabled={busy}
                    onClick={() => setQuestions((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    <X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-ink-faint">No intake questions.</p>
          )}
          <div className="mt-2 grid gap-2">
            <div className="grid grid-cols-[1fr_1fr_auto] gap-2">
              <input className={inputClass} placeholder="Key (field id)" value={newKey} onChange={(event) => setNewKey(event.target.value)} />
              <input className={inputClass} placeholder="Label shown to requester" value={newLabel} onChange={(event) => setNewLabel(event.target.value)} />
              <label className="grid place-items-center gap-1 rounded-control border border-line-strong px-3 text-[10px] font-bold text-ink-soft">
                <input type="checkbox" className="accent-[#6D28D9]" checked={newRequired} onChange={(event) => setNewRequired(event.target.checked)} />
                required
              </label>
            </div>
            <button className={`${secondaryButtonClass} self-start`} type="button" disabled={!newKey.trim() || !newLabel.trim()} onClick={addQuestion}>
              <Plus size={14} /> Add question
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
          <button className={secondaryButtonClass} type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className={primaryButtonClass} type="button" onClick={() => void save()} disabled={busy}>
            {busy ? 'Saving…' : 'Save category'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
