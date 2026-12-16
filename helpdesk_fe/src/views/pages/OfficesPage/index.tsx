import { useState, type FormEvent } from 'react'
import { settingsApi } from '../../../api/settingsApi'
import { useApi } from '../../../hooks/useApi'
import { PageHeader } from '../../../components/ui/PageHeader'
import { LoadingState } from '../../../components/ui/LoadingState'
import { EmptyState } from '../../../components/ui/EmptyState'
import { ErrorState } from '../../../components/ui/ErrorState'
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

export function OfficesPage() {
  const { data, error, isLoading, mutate } = useApi('settings', settingsApi.get)
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  async function addOffice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!data) return
    const formElement = event.currentTarget
    const form = new FormData(formElement)
    setMessage('')
    setSaving(true)
    try {
      await settingsApi.updateOffices([
        ...data.offices,
        {
          name: String(form.get('name')),
          timeZone: String(form.get('timeZone')),
          workingDays: [1, 2, 3, 4, 5],
          startTime: '09:00',
          endTime: '18:00',
          holidays: [],
        },
      ])
      formElement.reset()
      setMessage('Office added')
      await mutate()
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={pageClass}>
      <PageHeader title="Offices" description="Configure working hours and time zones." />

      <form className={`${cardClass} mb-5 grid gap-3`} onSubmit={addOffice}>
        <h2 className="text-base font-extrabold text-[#1A1730]">Add office</h2>
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input className={inputClass} name="name" placeholder="Office name" required />
          <input className={inputClass} name="timeZone" placeholder="Time zone (e.g. Asia/Kolkata)" required />
          <button className={primaryButtonClass} type="submit" disabled={saving}>
            {saving ? 'Adding...' : 'Add office'}
          </button>
        </div>
        {message && <p className="text-xs font-bold text-[#13713F]">{message}</p>}
      </form>

      {isLoading && <LoadingState />}
      {error && <ErrorState message="Could not load offices." />}
      {!isLoading && !error && !data?.offices.length && <EmptyState message="No offices configured." />}

      {data?.offices.length ? (
        <div className={tableWrapClass}>
          <table className={tableClass}>
            <thead>
              <tr>
                {['Name', 'Time zone', 'Hours'].map((heading) => (
                  <th className={thClass} key={heading}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2F0F8]">
              {data.offices.map((office) => (
                <tr key={office.name} className="transition hover:bg-[#FAF9FE]">
                  <td className={`${tdClass} font-semibold`}>{office.name}</td>
                  <td className={`${tdClass} text-[#5B6481]`}>{office.timeZone}</td>
                  <td className={`${tdClass} tabular-nums text-[#5B6481]`}>
                    {office.startTime} - {office.endTime}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  )
}
