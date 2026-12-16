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
        slaRules: data.slaRules,
      })
      setMessage('SLA settings saved')
      await mutate()
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader title="SLA settings" description="Configure due-soon thresholds and response targets." />

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load settings." />}

      {data && (
        <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
          <form className={`${cardClass} grid content-start gap-4`} onSubmit={save}>
            <h2 className="text-base font-extrabold text-[#1A1730]">Threshold</h2>
            <label className="grid gap-1.5 text-sm font-bold text-[#1A1730]">
              Due soon percentage (%)
              <input
                className={inputClass}
                name="dueSoonPercent"
                type="number"
                min="1"
                max="99"
                defaultValue={data.dueSoonPercent}
              />
            </label>
            <button className={primaryButtonClass} type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save settings'}
            </button>
            {message && <p className="text-xs font-bold text-[#13713F]">{message}</p>}
          </form>

          <div className={tableWrapClass}>
            <table className={tableClass}>
              <thead>
                <tr>
                  {['Priority', 'First reply (minutes)', 'Solve (minutes)'].map((heading) => (
                    <th className={thClass} key={heading}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2F0F8]">
                {data.slaRules.map((rule) => (
                  <tr key={rule.priority} className="transition hover:bg-[#FAF9FE]">
                    <td className={tdClass}>
                      <PriorityBadge priority={rule.priority} />
                    </td>
                    <td className={`${tdClass} tabular-nums`}>{rule.firstReplyMinutes} min</td>
                    <td className={`${tdClass} tabular-nums`}>{rule.solveMinutes} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
