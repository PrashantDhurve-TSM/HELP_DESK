import { useState, type FormEvent } from 'react'
import { Building2, Clock, Plus, Trash2 } from 'lucide-react'
import { settingsApi } from '../../../api/settingsApi'
import { useApi } from '../../../hooks/useApi'
import { useToast, Modal, ConfirmDialog, Badge } from '../../../components/ui/kit'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { inputClass, pageClass, primaryButtonClass, secondaryButtonClass } from '../../../components/ui/styles'
import type { SettingsView } from '../../../api/types'

type Office = SettingsView['offices'][number]

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function OfficesPage() {
  const { data, error, isLoading, mutate } = useApi('settings', settingsApi.get)
  const { toast } = useToast()
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Office | null>(null)
  const [deleting, setDeleting] = useState<Office | null>(null)
  const offices = data?.offices ?? []

  async function removeOffice() {
    if (!deleting) return
    try {
      await settingsApi.removeOffice(deleting.name)
      toast(`Office "${deleting.name}" removed`, 'success')
      setDeleting(null)
      await mutate()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not remove office.', 'error')
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="Offices"
        description="Where the clock runs: time zone, working days and hours decide every SLA deadline."
        actions={
          <button className={primaryButtonClass} type="button" onClick={() => setAdding(true)}>
            <Plus size={16} /> Add office
          </button>
        }
      />

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load offices." />}
      {!isLoading && !error && !offices.length && (
        <EmptyState title="No offices configured" message="Add one — new tickets fall back to the first office for their SLA clock." />
      )}

      {offices.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {offices.map((office) => (
            <article key={office.name} className="grid content-start gap-4 rounded-card border border-line bg-card p-5 shadow-[0_12px_30px_-18px_rgba(26,23,48,.16)] transition duration-200 hover:-translate-y-0.5 hover:border-[#A78BFA]">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Building2 size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-base font-extrabold text-ink">{office.name}</h3>
                  <p className="text-xs font-semibold text-ink-soft">{office.timeZone}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-info-soft px-2.5 py-1 text-[11px] font-bold text-info">
                  <Clock size={12} /> {office.startTime} – {office.endTime}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-warn-soft px-2.5 py-1 text-[11px] font-bold text-warn">
                  {office.workingDays.length} day{office.workingDays.length === 1 ? '' : 's'}/week
                </span>
              </div>

              <div className="flex items-center gap-1">
                {DAY_NAMES.map((label, index) => {
                  const on = office.workingDays.includes(index)
                  return (
                    <span
                      key={label}
                      className={`grid h-7 w-7 place-items-center rounded-lg text-[10px] font-extrabold ${
                        on ? 'bg-brand text-white' : 'bg-line-soft text-ink-faint'
                      }`}
                    >
                      {label[0]}
                    </span>
                  )
                })}
              </div>

              {office.holidays.length ? (
                <div>
                  <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-ink-soft">
                    Holidays ({office.holidays.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {office.holidays.map((date) => (
                      <span key={date} className="rounded-full bg-danger-soft px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-danger">
                        {date}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="flex items-center gap-2 border-t border-line-soft pt-3">
                <button className="inline-flex items-center gap-1.5 rounded-control border border-line-strong bg-card px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-surface" type="button" onClick={() => setEditing(office)}>
                  Edit
                </button>
                <button className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-danger transition hover:bg-danger-soft" type="button" onClick={() => setDeleting(office)}>
                  <Trash2 size={13} /> Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {adding && (
        <OfficeForm
          title="Add office"
          onClose={() => setAdding(false)}
          onSaved={async (message) => {
            setAdding(false)
            toast(message, 'success')
            await mutate()
          }}
        />
      )}
      {editing && (
        <OfficeForm
          office={editing}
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
        open={Boolean(deleting)}
        title={`Remove office "${deleting?.name}"?`}
        message="Existing tickets keep the office they recorded; the office just stops being a routing target and drops off new profiles."
        confirmLabel="Remove office"
        danger
        onConfirm={() => void removeOffice()}
        onCancel={() => setDeleting(null)}
      />
    </section>
  )
}

/* ── Add / edit office modal ─────────────────────────────────────── */
function OfficeForm({
  title,
  office,
  onClose,
  onSaved,
}: {
  title: string
  office?: Office
  onClose: () => void
  onSaved: (message: string) => Promise<void> | void
}) {
  const { toast } = useToast()
  const { data: settings } = useApi('settings', settingsApi.get)
  const [name, setName] = useState(office?.name ?? '')
  const [timeZone, setTimeZone] = useState(office?.timeZone ?? 'Asia/Kolkata')
  const [startTime, setStartTime] = useState(office?.startTime ?? '09:00')
  const [endTime, setEndTime] = useState(office?.endTime ?? '18:00')
  const [workingDays, setWorkingDays] = useState<Set<number>>(new Set(office?.workingDays ?? [1, 2, 3, 4, 5]))
  const [busy, setBusy] = useState(false)

  function toggleDay(index: number) {
    setWorkingDays((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    try {
      const offices: Office[] = [...(settings?.offices ?? [])]
      const nextOffice: Office = {
        name: name.trim(),
        timeZone,
        startTime,
        endTime,
        workingDays: [...workingDays].sort((a, b) => a - b),
        holidays: office?.holidays ?? [],
      }
      if (office) {
        nextOffice.holidays = office.holidays
        const index = offices.findIndex((item) => item.name === office.name)
        offices[index] = nextOffice
      } else {
        offices.push(nextOffice)
      }
      await settingsApi.updateOffices(offices)
      await onSaved(`Office "${nextOffice.name}" saved`)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save office.', 'error')
      setBusy(false)
    }
  }

  return (
    <Modal open onClose={onClose} title={title}>
      <form className="grid gap-4" onSubmit={save}>
        <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
          Office name
          <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} required minLength={2} disabled={Boolean(office)} />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Time zone
            <select className={inputClass} value={timeZone} onChange={(event) => setTimeZone(event.target.value)}>
              {['Asia/Kolkata', 'UTC', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Los_Angeles'].map((zone) => (
                <option key={zone} value={zone}>{zone}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            Start
            <input className={inputClass} type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} required />
          </label>
          <label className="grid gap-1.5 text-xs font-bold text-ink-soft">
            End
            <input className={inputClass} type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} required />
          </label>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-bold text-ink-soft">Working days</p>
          <div className="flex gap-1.5">
            {DAY_NAMES.map((label, index) => {
              const on = workingDays.has(index)
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggleDay(index)}
                  className={`grid h-9 w-9 place-items-center rounded-lg text-[11px] font-extrabold transition ${
                    on ? 'bg-brand text-white shadow-[0_6px_14px_-6px_rgba(109,40,217,.8)]' : 'border border-line-strong text-ink-soft hover:bg-surface'
                  }`}
                >
                  {label[0]}
                </button>
              )
            })}
          </div>
        </div>

        {office && office.holidays.length ? (
          <div>
            <p className="mb-1.5 text-xs font-bold text-ink-soft">Holidays</p>
            <div className="flex flex-wrap gap-1.5">
              {office.holidays.map((date) => (
                <Badge key={date} swatch={{ bg: '#FDE8E9', fg: '#B4232A', dot: '#DC2626' }} label={date} />
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
          <button className={secondaryButtonClass} type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className={primaryButtonClass} type="submit" disabled={busy}>
            {busy ? 'Saving…' : 'Save office'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
