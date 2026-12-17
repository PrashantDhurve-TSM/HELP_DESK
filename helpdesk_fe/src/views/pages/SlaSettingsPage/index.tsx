import { useState, type FormEvent } from 'react'
import { settingsApi } from '../../../api/settingsApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { ErrorState } from '../../../components/ui/ErrorState'
import { PriorityBadge } from '../../../components/ticket/PriorityBadge'
import {
  cardClass,
  inputClass,
  pageClass,
  primaryButtonClass,
  tableClass,
  tableWrapClass,
  tdClass,
  thClass,
} from '../../../components/ui/styles'

// Working minutes per office day, so the "per day" target the Guide states can
// be read off the inputs.
const WORKING_MINUTES_PER_DAY = 8 * 60

function toDays(minutes: number): string {
  const days = minutes / WORKING_MINUTES_PER_DAY
  return Number.isInteger(days) ? `${days} day${days === 1 ? '' : 's'}` : `${(minutes / 60).toLocaleString()} h`
}

export function SlaSettingsPage() {
  const { data, error, isLoading, mutate } = useApi('settings', settingsApi.get)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!data) return
    const form = new FormData(event.currentTarget)
    setMessage('')
    setSaving(true)
    try {
      await settingsApi.updateSla({
        dueSoonPercent: Number(form.get('dueSoonPercent')),
        autoCloseWarnDays: Number(form.get('autoCloseWarnDays')) || undefined,
        slaRules: data.slaRules.map((rule) => ({
          priority: rule.priority,
          // Each row's inputs are named after the priority so the table doubles
          // as the admin SLA editor — Critical / High / Medium / Low lines.
          firstReplyMinutes: Number(form.get(`reply-${rule.priority}`)),
          solveMinutes: Number(form.get(`solve-${rule.priority}`)),
        })),
      })
      setMessage('SLA settings saved')
      await mutate()
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader
        title="SLA settings"
        description="Set how fast each priority must be replied to and solved. Deadlines are working minutes in office hours, counted from approval."
      />

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load settings." />}

      {data && (
        <form className="grid content-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]" onSubmit={save}>
          {/* Editable SLA table, one row per priority */}
          <div className={tableWrapClass}>
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Priority</th>
                  <th className={thClass}>First reply (minutes)</th>
                  <th className={thClass}>Solve within (minutes)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F0F8]">
                {data.slaRules.map((rule) => (
                  <tr key={rule.priority} className="transition hover:bg-[#FAF9FE]">
                    <td className={tdClass}>
                      <span className="flex flex-col items-start gap-1">
                        <PriorityBadge priority={rule.priority} />
                        <small className="text-[11px] text-[#8B91A7]">{toDays(rule.solveMinutes)} target</small>
                      </span>
                    </td>
                    <td className={`${tdClass} w-40`}>
                      <input
                        className={inputClass}
                        name={`reply-${rule.priority}`}
                        type="number"
                        min="1"
                        step="15"
                        defaultValue={rule.firstReplyMinutes}
                        required
                        aria-label={`${rule.priority} first reply minutes`}
                      />
                    </td>
                    <td className={`${tdClass} w-40`}>
                      <input
                        className={inputClass}
                        name={`solve-${rule.priority}`}
                        type="number"
                        min="1"
                        step="15"
                        defaultValue={rule.solveMinutes}
                        required
                        aria-label={`${rule.priority} solve minutes`}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Threshold + save */}
          <div className="grid content-start gap-4">
            <div className={`${cardClass} grid gap-4 content-start`}>
              <h2 className="text-base font-extrabold text-[#1A1730]">Due-soon threshold</h2>
              <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]">
                Mark as "due soon" within this % of the solve deadline
                <input
                  className={inputClass}
                  name="dueSoonPercent"
                  type="number"
                  min="1"
                  max="99"
                  defaultValue={data.dueSoonPercent}
                />
              </label>
              <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]">
                Warn waiting tickets this many days before the 7-day auto-close
                <input
                  className={inputClass}
                  name="autoCloseWarnDays"
                  type="number"
                  min="1"
                  max="6"
                  defaultValue={data.autoCloseWarnDays ?? 5}
                />
              </label>
            </div>
            <button className={primaryButtonClass} type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save SLA settings'}
            </button>
            {message && <p className="text-xs font-bold text-[#13713F]">{message}</p>}
            <p className="text-xs leading-relaxed text-[#5B6481]">
              Changes apply to tickets from the next approval onward. Existing deadlines stay
              untouched until a priority or team change recalculates them.
            </p>
          </div>
        </form>
      )}
    </section>
  )
}
